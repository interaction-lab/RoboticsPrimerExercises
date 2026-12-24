// Runs the student's Python code with MicroPython (see app/python/), and
// connects it to the JavaScript simulator. Two rules keep this simple:
//   - values cross between Python and JavaScript as JSON text or plain numbers,
//   - errors never cross as exceptions; they are returned as text.

import { loadMicroPython } from '../python/micropython.mjs?v=79d76439';

let mp = null;       // the Python interpreter
let pyCall = null;   // the Python functions defined at the end of RUNTIME
let pyLoad = null;
let pyReset = null;
let host = null;     // what the program that is running now may use
let nextId = 1;

export class StudentError extends Error {
  constructor(message, line = null, kind = 'runtime') {
    super(message instanceof Error ? message.message : message);
    this.line = line;
    this.kind = kind;
  }
}

/** Load Python. Must finish before createSimulation() is used. */
export async function initPython() {
  if (mp) return;
  const m = await loadMicroPython({ url: new URL('../python/micropython.wasm?v=79d76439', import.meta.url).href, heapsize: 1024 * 1024, linebuffer: true });
  m.registerJsModule('_host', {
    get: (name) => attempt(() => JSON.stringify(host.get(name) ?? null)),
    act: (name, args) => attempt(() => JSON.stringify(host.act(name, JSON.parse(args)) ?? null)),
    drive: (v, w) => { host.act('drive', [v, w]); return ''; },
    mark: (x, y, full) => { host.act(full ? 'setOccupied' : 'setFree', [x, y]); return ''; },
    print: (s) => { host.print(s); return ''; },
    plot: (name, v) => { host.plot(name, v); return ''; },
    slider: (name) => { const v = host.sliders[name]; return v === undefined ? null : v; },
    slider_names: () => Object.keys(host.sliders).join(', '),
    random: () => host.rng(),
  });
  m.runPython(RUNTIME);
  pyCall = m.globals.get('_call');
  pyLoad = m.globals.get('_load');
  pyReset = m.globals.get('_reset');
  mp = m;
}

function attempt(fn) {
  try { return fn(); } catch (e) { return '!' + e.message; }
}

/** Forget the programs of the previous run. */
export function resetPrograms() {
  if (!mp) throw new Error('Python is not loaded yet: call initPython() first.');
  pyReset();
}

/**
 * Load a student program. `kind` is 'robot', 'pendulum' or 'kmeans'.
 * `h` offers: get(name), act(name, args), print, plot, sliders, rng.
 * Returns an object with one JavaScript function per Python function.
 */
export function compile(code, kind, h) {
  const id = nextId++;
  const names = run(h, code, () => pyLoad(id, code, kind));
  const program = {};
  for (const name of names) program[name] = (...args) => run(h, code, () => pyCall(id, name, args.length ? JSON.stringify(args) : ''));
  return program;
}

function run(h, code, fn) {
  const before = host;
  host = h;
  let out;
  try {
    out = fn();
  } catch (e) {
    mp = null; // Python itself crashed, so start a fresh one next time
    throw new StudentError(/stack|recursion|out of bounds/i.test(e.message)
      ? 'Your code used too much memory. Does a function keep calling itself?'
      : 'Python stopped unexpectedly: ' + e.message);
  } finally {
    host = before;
  }
  if (out === '') return null;
  const r = JSON.parse(out);
  if (r && r.error) throw explain(r, code);
  return r.value;
}

/** Python crashed and has to be loaded again with initPython(). */
export const pythonNeedsReload = () => mp === null;

// ------------------------------------------------------------ friendly errors
function explain({ error, message, line, globals }, code) {
  const lines = code.split('\n');
  const text = (line && lines[line - 1]) || '';
  if (error === 'SyntaxError' || error === 'IndentationError') return explainSyntax(error, message, line, lines);
  let msg = message, hint = '';
  let m;
  if (error === 'SensorError') return new StudentError(message, line);
  if (/referenced before assignment/.test(message)) {
    const name = (text.replace(/(["']).*?\1/g, '').match(/[A-Za-z_]\w*/g) || []).find((w) => globals.includes(w));
    const who = /^def step\(\s*(\w+)/m.exec(code)?.[1];
    msg = name ? `"${name}" has no value yet inside this function` : message;
    hint = name
      ? (who ? `To remember a value between steps, keep it in ${who}.memory: write "${who}.memory.${name}" instead, and give it a starting value in setup(${who}).`
        : `To change a variable that was created outside the function, write "global ${name}" as the first line of the function.`)
      : 'Give the variable a value before you use it.';
  } else if ((m = /name '(\w+)' isn't defined/.exec(message))) {
    msg = `"${m[1]}" is not defined`;
    const py = { true: 'True', false: 'False', null: 'None', undefined: 'None', Math: 'math', log: 'print' }[m[1]];
    hint = py ? `In Python this is written "${py}".` : 'Check the spelling, and make sure it gets a value before it is used.';
  } else if (error === 'ZeroDivisionError') msg = 'you divided by zero';
  else if (/'NoneType' object/.test(message)) hint = 'Something here is None, which means "nothing". For example, robot.goal is None when there is no goal.';
  else if (error === 'IndexError') hint = 'The list is shorter than you expected. Remember that the first item is number 0.';
  else if ((m = /unsupported types for __(\w+)__: '(\w+)', '(\w+)'/.exec(message))) msg = `you cannot combine these two kinds of value: ${m[2]} and ${m[3]}`;
  else if (error === 'ImportError') hint = 'Only modules that are part of this workbook can be used, such as math and random (they are already imported).';
  else if (error === 'MemoryError') hint = 'Is a list growing without end?';
  else if (/recursion/.test(message)) { msg = 'too many functions are calling each other'; hint = 'Does a function keep calling itself?'; }
  return new StudentError(`${error}: ${msg}.${hint ? ' ' + hint : ''}`.replace(/\.\./g, '.'), line);
}

function explainSyntax(error, message, line, lines) {
  const strip = (l) => l.replace(/(["'])(?:\\.|(?!\1).)*\1/g, '""').replace(/#.*$/, '').trimEnd();
  const open = unclosedBracket(lines);
  let hint = '';
  // Python sometimes notices a mistake one line late, so look at the previous line too.
  const prevNo = (() => { for (let i = (line || 1) - 2; i >= 0; i--) if (strip(lines[i]).trim()) return i + 1; return null; })();
  const cur = strip(lines[(line || 1) - 1] || ''), prev = prevNo ? strip(lines[prevNo - 1]) : '';
  const indent = (l) => /^\s*/.exec(l)[0].length;
  const needsColon = (l) => /^\s*(def|if|elif|else|for|while|class|try|except|with)\b/.test(l) && !/:/.test(l.replace(/\[[^\]]*\]|\{[^}]*\}/g, '')) && l.trim() !== '';
  if (/^\s*(let|const|var|function)\b|&&|\|\||;\s*$|\{\s*$|^\s*\}|^\s*\/\//.test(cur)) hint = 'This looks like JavaScript. The workbook now uses Python: see the API cheat sheet.';
  else if (needsColon(cur)) hint = 'This line needs a colon ":" at the end.';
  else if (open && !needsColon(prev)) { line = open.line; hint = `The "${open.ch}" on this line is never closed.`; }
  else if (/:$/.test(prev) && indent(cur) <= indent(prev)) hint = `The line after "${prev.trim()}" must start further to the right (4 spaces).`;
  else if (error === 'IndentationError') hint = 'The spaces at the start of this line do not match the lines around it.';
  else if (/^\s*(if|elif|while)\b[^=!<>]*[^=!<>]=[^=]/.test(cur)) hint = 'To compare two values, use "==" (two equals signs).';
  else if (/^\s*print\s+[^(\s]/.test(cur)) hint = 'print needs brackets: print("hello")';
  else if (/^\s*else\s+if\b/.test(cur)) hint = 'In Python, "else if" is written "elif".';
  else if (needsColon(prev)) { line = prevNo; hint = 'This line needs a colon ":" at the end.'; }
  else hint = 'Check for a missing bracket, quote or colon on this line or the one before it.';
  return new StudentError(`Your code has a typing (syntax) error. ${hint}`, line, 'syntax');
}

function unclosedBracket(lines) {
  const stack = [];
  let quote = '';
  const text = lines.join('\n');
  let line = 1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\n') { line++; if (quote.length === 1) quote = ''; continue; }
    if (quote) {
      if (c === '\\') i++;
      else if (text.startsWith(quote, i)) { i += quote.length - 1; quote = ''; }
    } else if (c === '#') { while (i + 1 < text.length && text[i + 1] !== '\n') i++; }
    else if (c === '"' || c === "'") { quote = text.startsWith(c.repeat(3), i) ? c.repeat(3) : c; i += quote.length - 1; }
    else if ('([{'.includes(c)) stack.push({ ch: c, line });
    else if (')]}'.includes(c)) stack.pop();
  }
  return stack.pop() || null;
}

// ------------------------------------------------------------ the Python side
const RUNTIME = String.raw`
import sys, io, gc, json, _host
import math as _cmath
from collections import namedtuple

class SensorError(Exception): pass

Point = namedtuple('Point', ['x', 'y'])
Cell = namedtuple('Cell', ['row', 'col'])
Line = namedtuple('Line', ['slope', 'intercept'])
Pose = namedtuple('Pose', ['x', 'y', 'heading'])
Bumper = namedtuple('Bumper', ['left', 'right'])
IR = namedtuple('IR', ['front', 'front_left', 'front_right', 'left', 'right', 'back'])
Sonar = namedtuple('Sonar', ['front', 'left', 'right'])
Light = namedtuple('Light', ['left', 'right'])
Floor = namedtuple('Floor', ['left', 'center', 'right'])
Goal = namedtuple('Goal', ['x', 'y', 'distance', 'bearing'])
Neighbor = namedtuple('Neighbor', ['id', 'team', 'distance', 'bearing', 'heading'])
Blob = namedtuple('Blob', ['color', 'x', 'size'])
Camera = namedtuple('Camera', ['blobs'])
Keys = namedtuple('Keys', ['up', 'down', 'left', 'right', 'space', 'w', 'a', 's', 'd'])
Result = namedtuple('Result', ['number', 'success', 'reason', 'duration', 'on_line_fraction'])

def _plain(v):
    # Turn a value into something json can write.
    if v is None or isinstance(v, (bool, int, str)): return v
    if isinstance(v, float): return v if v - v == 0 else 'nan'
    if isinstance(v, dict): return {str(k): _plain(x) for k, x in v.items()}
    try: return [_plain(x) for x in v]
    except TypeError: return str(v)

def _reply(s):
    if s[0] == '!': raise SensorError(s[1:])
    return json.loads(s)

def _get(name): return _reply(_host.get(name))
def _act(name, *args): return _reply(_host.act(name, json.dumps(_plain(args))))

def _number(v, what):
    if isinstance(v, (int, float)): return v
    raise TypeError('%s must be a number, not %s' % (what, 'None' if v is None else type(v).__name__))

def _maybe(v, what): return None if v is None else _number(v, what)

# robot.memory: whatever the reader wants to remember between steps.
class Memory:
    def __init__(self, owner): self._owner = owner
    def __getattr__(self, name):
        if name[0] == '_': raise AttributeError(name)
        raise SensorError('There is nothing called "%s" in memory yet. Give it a starting value in setup, for example: %s.memory.%s = 0' % (name, self._owner, name))

class Robot:
    def __init__(self):
        self._seen = {}
        self._memory = Memory('robot')
    memory = property(lambda self: self._memory)
    def _sense(self, name, make):
        seen = self._seen
        if name not in seen:
            v = _get(name)
            seen[name] = None if v is None else make(v)
        return seen[name]

    def drive(self, speed, turn=0): _host.drive(_number(speed, 'speed'), _number(turn, 'turn'))
    def stop(self): _host.drive(0, 0)
    def set_wheels(self, left, right): _act('setWheels', _number(left, 'left'), _number(right, 'right'))
    def drive_holonomic(self, forward, sideways, turn=0): _act('driveHolonomic', _number(forward, 'forward'), _number(sideways, 'sideways'), _number(turn, 'turn'))
    def request(self, speed, turn, priority=0, name=''): _act('request', _maybe(speed, 'speed'), _maybe(turn, 'turn'), _number(priority, 'priority'), str(name))
    def end_episode(self, success=False): _act('endEpisode', bool(success))
    def cell_of(self, x, y=None): return Cell(*_act('cellOf', *(_xy(x) if y is None else (x, y))))
    def cell_center(self, row, col=None): return Point(*_act('cellCenter', *(row if col is None else (row, col))))

    bumper = property(lambda self: self._sense('bumper', lambda v: Bumper(*v)))
    ir = property(lambda self: self._sense('ir', lambda v: IR(*v)))
    ir_raw = property(lambda self: self._sense('irRaw', lambda v: IR(*v)))
    sonar = property(lambda self: self._sense('sonar', lambda v: Sonar(*v)))
    sonar_raw = property(lambda self: self._sense('sonarRaw', lambda v: Sonar(*v)))
    laser = property(lambda self: self._sense('laser', list))
    laser_intensity = property(lambda self: self._sense('laserIntensity', list))
    camera = property(lambda self: self._sense('camera', lambda v: Camera([Blob(*b) for b in v])))
    light = property(lambda self: self._sense('light', lambda v: Light(*v)))
    floor = property(lambda self: self._sense('floor', lambda v: Floor(*v)))
    odometry = property(lambda self: self._sense('odometry', lambda v: Pose(*v)))
    position = property(lambda self: self._sense('position', lambda v: Pose(*v)))
    goal = property(lambda self: self._sense('goal', lambda v: Goal(*v)))
    neighbors = property(lambda self: self._sense('neighbors', lambda v: [Neighbor(*n) for n in v]))
    grid = property(lambda self: self._sense('grid', list))
    places = property(lambda self: self._sense('places', lambda v: {k: Point(*p) for k, p in v.items()}))
    graph = property(lambda self: self._sense('graph', dict))
    keys = property(lambda self: self._sense('keys', lambda v: Keys(*v)))
    cell_size = property(lambda self: self._sense('cellSize', float))
    speed = property(lambda self: self._sense('speed', float))
    time = property(lambda self: self._sense('time', float))
    dt = property(lambda self: self._sense('dt', float))
    id = property(lambda self: self._sense('id', int))
    team = property(lambda self: self._sense('team', str))
    episode = property(lambda self: self._sense('episode', int))

class Pendulum:
    def __init__(self): self._memory = Memory('pendulum')
    memory = property(lambda self: self._memory)
    angle = property(lambda self: _get('angle'))
    velocity = property(lambda self: _get('velocity'))
    target = property(lambda self: _get('target'))
    max_torque = property(lambda self: _get('maxTorque'))
    time = property(lambda self: _get('time'))
    dt = property(lambda self: _get('dt'))
    def set_torque(self, torque): _act('setTorque', _number(torque, 'torque'))

class _Sliders:
    def __getattr__(self, name):
        v = _host.slider(name)
        if v is None: raise SensorError('There is no slider called "%s" in this exercise. Sliders: %s' % (name, _host.slider_names() or 'none'))
        return v

class _Occupancy:
    def set_free(self, x, y): _host.mark(_number(x, 'x'), _number(y, 'y'), False)
    def set_occupied(self, x, y): _host.mark(_number(x, 'x'), _number(y, 'y'), True)
    def get(self, x, y): return _act('getCell', x, y)

# math and random as in ordinary Python. Random numbers come from the
# simulator, so that a run can be repeated exactly with the same seed.
class _Module: pass
_math = _Module()
for _n in dir(_cmath):
    if _n[0] != '_': setattr(_math, _n, getattr(_cmath, _n))
_math.hypot = lambda *v: _cmath.sqrt(sum(x * x for x in v))
_math.dist = lambda a, b: _cmath.sqrt(sum((p - q) ** 2 for p, q in zip(a, b)))

_random = _Module()
def _randint(a, b): return a + int(_host.random() * (b - a + 1))
def _shuffle(v):
    for i in range(len(v) - 1, 0, -1):
        j = _randint(0, i)
        v[i], v[j] = v[j], v[i]
def _sample(v, k):
    v = list(v)
    if k > len(v): raise ValueError('sample is larger than the list')
    _shuffle(v)
    return v[:k]
def _choice(v):
    if not len(v): raise IndexError('cannot choose from an empty list')
    return v[_randint(0, len(v) - 1)]
_random.random = lambda: _host.random()
_random.uniform = lambda a, b: a + (b - a) * _host.random()
_random.randint = _randint
_random.choice = _choice
_random.shuffle = _shuffle
_random.sample = _sample
_random.gauss = lambda mu=0, sigma=1: mu + sigma * _cmath.sqrt(-2 * _cmath.log(1 - _host.random())) * _cmath.cos(2 * _cmath.pi * _host.random())
sys.modules['math'] = _math
sys.modules['random'] = _random

def _xy(p):
    if isinstance(p, dict): return p['x'], p['y']
    try: return p.x, p.y
    except AttributeError: return p[0], p[1]

def _print(*values, sep=' ', end='\n', file=None): _host.print(sep.join([str(v) for v in values]))
def _plot(name, value): _host.plot(str(name), _number(value, 'value'))
def _clamp(value, low, high): return low if value < low else high if value > high else value
def _wrap_angle(angle): return (angle + 180) % 360 - 180
def _distance(a, b):
    (ax, ay), (bx, by) = _xy(a), _xy(b)
    return _cmath.sqrt((ax - bx) ** 2 + (ay - by) ** 2)
def _angle_to(a, b):
    (ax, ay), (bx, by) = _xy(a), _xy(b)
    return _cmath.degrees(_cmath.atan2(by - ay, bx - ax))
def _mean(values):
    values = list(values)
    return sum(values) / len(values) if values else 0
def _fit_line(xs, ys):
    mx, my = _mean(xs), _mean(ys)
    top = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    bottom = sum((x - mx) ** 2 for x in xs)
    slope = top / bottom if bottom else 0
    return Line(slope, my - slope * mx)
def _show_path(points, color=None): _act('showPath', [_xy(p) for p in points], color)
def _highlight_cells(cells, color=None): _act('highlightCells', [(c[0], c[1]) for c in cells], color)

_COMMON = {'print': _print, 'plot': _plot, 'sliders': _Sliders(), 'clamp': _clamp, 'wrap_angle': _wrap_angle,
           'distance': _distance, 'angle_to': _angle_to, 'mean': _mean, 'fit_line': _fit_line,
           'math': _math, 'random': _random, 'Point': Point}
_ROBOT = {'show_path': _show_path, 'highlight_cells': _highlight_cells, 'occupancy': _Occupancy(), 'Cell': Cell}
_programs = {}

def _failure(e, ns):
    s = io.StringIO()
    sys.print_exception(e, s)
    line = None
    for row in s.getvalue().split('\n'):
        if row.strip().startswith('File "your code", line '):
            line = int(row.split('line ')[1].split(',')[0])
    return json.dumps({'error': type(e).__name__, 'message': str(e.args[0]) if e.args else str(e), 'line': line,
                       'globals': [k for k in ns if k not in _COMMON and k not in _ROBOT]})

def _reset():
    _programs.clear()
    gc.collect()

def _load(pid, code, kind):
    ns = {'__name__': '__main__'}
    ns.update(_COMMON)
    me = None
    if kind == 'robot':
        me = Robot()
        ns.update(_ROBOT)
        ns['IR_SAMPLE_DATA'] = [tuple(p) for p in _get('irSampleData')]
    elif kind == 'pendulum': me = Pendulum()
    given = dict(ns)
    try: exec(compile(code, 'your code', 'exec'), ns)
    except BaseException as e: return _failure(e, ns)
    _programs[pid] = (ns, me)
    return json.dumps({'value': [k for k, v in ns.items() if callable(v) and given.get(k) is not v]})

def _argument(a):
    if isinstance(a, dict):
        if 'points' in a: return [Point(*p) for p in a['points']]
        if 'result' in a: return Result(*a['result'])
    return a

def _call(pid, name, args):
    ns, me = _programs[pid]
    try:
        values = [_argument(a) for a in json.loads(args)] if args else []
        if name in ('step', 'setup', 'on_episode_end'):
            if isinstance(me, Robot): me._seen.clear()
            values.insert(0, me)
        elif name == 'sonar_to_meters': values.insert(0, me)
        out = ns[name](*values)
        return '' if out is None else json.dumps({'value': _plain(out)})
    except BaseException as e: return _failure(e, ns)
`;
