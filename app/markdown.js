// A small Markdown renderer (no outside libraries, so nothing can break or
// disappear in the future). Supports: headings, paragraphs, **bold**,
// *italic*, `code`, links, images, bullet and numbered lists (nested by
// indenting), code blocks, > boxes (notes, tips, equations), tables, --- rules, and plain HTML lines
// such as <details> / <summary> for hidden answers.

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  // Keep simple inline HTML tags (kbd, br, sub, sup, span) but escape everything else.
  const tags = [];
  s = s.replace(/<\/?(kbd|br|sub|sup|span|b|i|em|strong)(\s[^>]*)?\/?>/gi, (t) => { tags.push(t); return `\u0001${tags.length - 1}\u0001`; });
  s = esc(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2">');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, href) => {
    const ext = /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '';
    return `<a href="${href}"${ext}>${t}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>');
  s = s.replace(/(^|\W)_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>');
  s = s.replace(/\u0001(\d+)\u0001/g, (_, i) => tags[i]);
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[i])}</code>`);
  return s;
}

// Boxes made with > lines: [title, symbol]
const BOXES = { note: ['Note', 'i'], tip: ['Tip', 'i'], warning: ['Warning', '!'], equation: ['Equation', '='] };

export function renderMarkdown(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  const isBlank = (l) => !l || !l.trim();

  while (i < lines.length) {
    const line = lines[i];
    if (isBlank(line)) { i++; continue; }

    // fenced code
    let m = /^```(.*)$/.exec(line);
    if (m) {
      const buf = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`);
      continue;
    }
    // raw HTML line
    if (/^\s*<\/?(details|summary|div|p|figure|figcaption|table|img|br|hr)[\s>\/]/i.test(line)) {
      // allow markdown inline inside <summary>..</summary> on the same line
      out.push(line.replace(/<summary>(.*)<\/summary>/i, (_, t) => `<summary>${inline(t)}</summary>`));
      i++;
      continue;
    }
    // heading
    if ((m = /^(#{1,6})\s+(.*)$/.exec(line))) {
      const lvl = m[1].length;
      const id = m[2].toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
      out.push(`<h${lvl} id="${id}">${inline(m[2])}</h${lvl}>`);
      i++;
      continue;
    }
    // horizontal rule
    if (/^\s*(---|\*\*\*)\s*$/.test(line)) { out.push('<hr>'); i++; continue; }
    // blockquote
    if (/^\s*>/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''));
      // The first line may give the kind of box and a title: > [!TIP] My title
      const [, kind, title] = /^\s*\[!(\w+)\]\s*(.*)$/.exec(buf[0]) || [];
      if (kind) buf.shift();
      const type = BOXES[(kind || '').toLowerCase()] ? kind.toLowerCase() : 'note';
      const [name, symbol] = BOXES[type];
      // Every line of an equation box stays on its own line.
      const body = type === 'equation' ? buf.filter((l) => l.trim()).map((l) => `<p>${inline(l)}</p>`).join('') : renderMarkdown(buf.join('\n'));
      out.push(`<div class="box ${type}"><p class="box-title"><span class="box-icon" aria-hidden="true">${symbol}</span>${title ? inline(title) : name}</p><div class="box-body">${body}</div></div>`);
      continue;
    }
    // table
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()));
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      out.push(`<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
        .join('')}</tbody></table>`);
      continue;
    }
    // list
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      const res = renderList(lines, i);
      out.push(res.html);
      i = res.next;
      continue;
    }
    // paragraph
    const buf = [];
    while (i < lines.length && !isBlank(lines[i]) && !/^(#{1,6}\s|```|\s*>|\s*([-*+]|\d+[.)])\s+|\s*<\/?(details|summary|div)|\s*\|.*\|\s*$)/i.test(lines[i])) buf.push(lines[i++].trim());
    if (!buf.length) { out.push(`<p>${inline(lines[i++])}</p>`); continue; }
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return out.join('\n');
}

function indentOf(l) { return /^(\s*)/.exec(l)[1].replace(/\t/g, '    ').length; }

function renderList(lines, start) {
  const base = indentOf(lines[start]);
  const ordered = /^\s*\d+[.)]/.test(lines[start]);
  const items = [];
  let i = start;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) {
      // blank line: continue the list only if the next line is a list item or indented
      const nx = lines[i + 1];
      if (nx && (indentOf(nx) > base || new RegExp(`^\\s{${base}}([-*+]|\\d+[.)])\\s`).test(nx))) { i++; continue; }
      break;
    }
    const ind = indentOf(l);
    const m = /^\s*([-*+]|\d+[.)])\s+(.*)$/.exec(l);
    if (m && ind === base) { items.push({ text: [m[2]], sub: [] }); i++; continue; }
    if (ind > base && items.length) {
      // nested content
      // (a list, code, a hidden answer, a box, or anything after an empty line)
      if (/^\s*([-*+]\s|\d+[.)]\s|```|>|<\/?(details|div)\b)/i.test(l) || !lines[i - 1].trim()) {
        const block = [];
        while (i < lines.length && (indentOf(lines[i]) > base || !lines[i].trim())) {
          if (!lines[i].trim() && !(lines[i + 1] && indentOf(lines[i + 1]) > base)) break;
          block.push(lines[i].slice(Math.min(ind, indentOf(lines[i]))));
          i++;
        }
        items[items.length - 1].sub.push(renderMarkdown(block.join('\n')));
      } else {
        items[items.length - 1].text.push(l.trim());
        i++;
      }
      continue;
    }
    break;
  }
  const tag = ordered ? 'ol' : 'ul';
  const html = `<${tag}>${items.map((it) => `<li>${inline(it.text.join(' '))}${it.sub.join('')}</li>`).join('')}</${tag}>`;
  return { html, next: i };
}
