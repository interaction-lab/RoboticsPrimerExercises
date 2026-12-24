# For developers editing the workbook

You do **not** need to know how to program to fix a typo, reword instructions, change a map, or adjust a goal. Each exercise is defined by an .md file, which you can edit through a text editor and push to this repository. You can also edit directly on github, but it is often easier to test your changes locally before pushing.

## Editing on github.com

1. Open the repository on github.com and go to the `exercises` folder, then the chapter folder.
2. Click the exercise file (for example `05-locomotion/line-following.md`).
3. Click the **pencil icon** ("Edit this file") at the top right.
4. Make your change. Use the **Preview** tab to see how the instructions will look.
5. Click **Commit changes…**, write a short note about what you changed, and commit.
6. GitHub automatically re-checks every exercise (a yellow dot, then a green ✔ or a red ✘ next to your change on the repository's front page). A red ✘ means an exercise no longer works. Click it to see which one and why.
7. About a minute later the change is live on the website.

## Changing the home page

**The title and description in an exercise's box** are the `title:` and `description:` lines at the top of that exercise's own file. The title is also the heading of the exercise page. Leave the description empty if you don't want one.

Everything else is in `exercises/catalog.md`:

- `# ...` is a big title, and the line starting with `>` is the text under it.
- The next paragraph is the introduction box.
- `## ...` starts a chapter. Its name is also shown at the top of its exercises' pages. A line of plain text below it becomes the chapter's description.
- `- [Title](folder/file.md)` is one exercise box. The website shows the `title:` from the exercise's file, so the title here is only a label for you. List each exercise only once.
- Everything after the `---` line is the text at the bottom of the page.

## What an exercise file looks like

~~~~text
---
title: Path following
description: follow a dark line with floor sensors
book: Chapters 5–6
time-limit: 90
sensors: floor, bumper
check: travel 6
check: no-collisions
slider: speed 0.05 0.4 0.2
---

Instructions written in Markdown: **bold**, *italic*, `code`, lists, tables, links, images ...

<details><summary>Show a suggested answer</summary>

Hidden answers go between these two lines.

</details>

```map
############
#  >=====  #
#  =    =  #
#  ======  #
############
```

```python starter
def step(robot):
    pass  # the code students start with
```
~~~~

The file has three parts:

1. **Settings**, between the two `---` lines: one `name: value` per line.
2. **Instructions**: everything else, in [Markdown](https://www.markdownguide.org/basic-syntax/).
3. Two special blocks: the **map** (fenced with ```` ```map ````) and the **starter code** (fenced with ```` ```python starter ````). Students don't see these as text. The map becomes the world, and the starter code goes into the editor.

## Mentioning another exercise

Write the file's path in double brackets, such as `[[05-locomotion/homing.md]]`. Readers see a link with that exercise's current title, so it stays right if you rename it.

## Notes, tips and equations

Start each line with `>` to put text in a colored box with a title:

```text
> [!NOTE]
> Something worth knowing.

> [!EQUATION]
> change = (error − previous error) / robot.dt
> turn = − K<sub>p</sub> × error − K<sub>d</sub> × change
```

The kinds are `NOTE`, `TIP`, `WARNING` and `EQUATION` (which keeps each line separate). To use your own title, write it after the kind: `> [!NOTE] Why is the error clamped?`

## Drawing maps

Each character is one square, normally 0.5 m wide (change it with `cell:`). The robot is about 0.34 m across.

| Character | Meaning |
|---|---|
| `#` | wall |
| space or `.` | open floor |
| `>` `<` `^` `v` | robot starting position, facing right / left / up / down |
| `R` | robot facing a random direction (use several for a swarm) |
| `S` | a robot of the second team (blue), e.g. prey or sheep |
| `G` | the goal (green target) |
| `A`–`F` | named places for topological maps |
| `L` | light beacon |
| `o` | pillar the robot knows about (it appears on `robot.grid`) |
| `x` | pillar the robot does **not** know about |
| `=` | dark tape on the floor |
| `r` `g` `b` `y` | small red / green / blue / yellow post (seen by the camera) |
| `P` | a person with a colored marker, walking through the waypoints |
| `K` | a leader robot with a reflective marker, driving through the waypoints |
| `1`–`9` | waypoints for `P` / `K`, visited in order and then repeated |

## Settings

| Setting | Meaning | Default |
|---|---|---|
| `title` | the exercise's name, on its page and on the home page | — |
| `description` | the short text in the exercise's box on the home page | none |
| `book` | which chapters of the book it goes with | — |
| `time-limit` | seconds of simulated time per run | 60 |
| `cell` | width of one map square, in meters | 0.5 |
| `sensors` | which sensors the robot has, e.g. `ir, bumper`. Leave it out to allow all. Names: `bumper, ir, irraw, sonar, sonarraw, laser, camera, light, floor, odometry, gps, goal, neighbors, grid` | all |
| `robot` | `holonomic` gives a robot that can drive sideways | normal |
| `wheel-bias` | e.g. `0.05`: the right wheel turns 5% faster and the left 5% slower, so the robot drifts | 0 |
| `command-delay` | seconds before a drive command takes effect (as in remote teleoperation) | 0 |
| `noise` | sensor noise multiplier (0 = perfect sensors) | 1 |
| `odometry-error` | how wrong the wheel encoders are | 0.03 |
| `add-lights` | `true` lets readers click the map to add or remove lights | false |
| `show-odometry` | `true` draws where the robot *thinks* it went (orange dashes) | false |
| `mover-speed` | speed of the person / leader robot, m/s | 0.25 |
| `mover` | `keyboard` lets students drive the person / leader with W A S D | waypoints |
| `person-color` | color of the person's marker | green |
| `neighbor-range` | how far `robot.neighbors` can see, in meters | 3 |
| `episode-type` | learning exercises: `line` or `stop` (see the learning chapter) | — |
| `episode-length` | learning exercises: seconds per episode. With `episode-type: line` and a goal `G` on the map, this is the time allowed to reach the goal; without a goal, the robot succeeds by following the line for this long | 30 |
| `world` | `pendulum` or `kmeans` for the two non-robot playgrounds | map |
| `slider` | adds a slider students can drag while the robot runs: `slider: name min max start [step]`. The code reads it as `sliders.name`. May appear several times. | — |
| `check` | a goal (see below). May appear several times. | — |

## Goals (`check:` lines)

Goals appear in the list beside the simulator and turn green when met. The numbers after a goal's name are optional; the defaults are in brackets.

An exercise turns green on the home page once all its goals are met. An exercise without goals turns green after a finished run, or after one minute of simulated time if its runs are longer.

| Goal | Meaning |
|---|---|
| `reach-goal [radius 0.35]` | reach the green goal |
| `stop-at-goal [radius 0.35]` | stop on the goal |
| `no-collisions [walls]` | never bump into anything (add `walls` to ignore robot-to-robot bumps) |
| `max-collisions [3]` | bump at most this many times |
| `travel [5]` | drive at least this many meters |
| `survive [60]` | keep going for this many seconds |
| `stop-at-distance [0.5] [tolerance 0.05]` | stop this far in front of an obstacle |
| `wall-band side min max fraction [after 5]` | e.g. `wall-band right 0.3 0.7 0.7`: stay 0.3–0.7 m from the wall on the right for 70% of the time (`side` can be `left`, `right` or `either`) |
| `face-target [15°] [fraction 0.7]` | keep the person / leader in front of the robot |
| `follow-target min max fraction` | stay at this distance from the person / leader |
| `return-home [radius 0.5] [min meters 4]` | drive somewhere and come back to the start |
| `park [radius 0.15] [heading tolerance 10°]` | stop on the goal facing the starting direction |
| `coverage [0.6]` | robot vacuum: clean this fraction of the floor |
| `map-quality [explored 0.6] [accuracy 0.9]` | the mapping exercise |
| `reach-light [0.6]` | get close to a light beacon |
| `aggregate [0.8 m] [hold 3 s]` / `disperse [1.5 m] [3 s]` / `flock` / `group-travel [4 m]` | group behaviors |
| `catch [0.45]` / `herd [radius 1.5] [hold 2]` | predator–prey and herding |
| `ir-calibration [3 cm]` / `sonar-calibration [2 cm]` | checks the student's calibration function |
| `learned-episodes [5]` | learning exercises: succeed this many episodes in a row |
| `pendulum-upright [3°] [hold 3 s]` | inverted pendulum |
| `kmeans-converged` / `kmeans-init-from-points` | k-means |

An exercise with no `check:` lines is open-ended: students experiment and answer questions.

## Adding a new exercise

1. Copy an existing exercise file that is similar, give it a new name, and change it.
2. Add a line for it to `exercises/catalog.md`, under the right chapter:
   `- [Title](chapter-folder/file-name.md)`
   The title and short description shown there come from the `title:` and `description:` lines in your file.
3. If the exercise has goals, add a working solution as `solutions/chapter-folder/file-name.py`. The automatic check refuses exercises that have goals but no solution, so that nobody publishes an exercise that can't be solved. If the solution needs certain slider values, put them in its first line, such as `# Set the sliders to: kp=0.6 kd=0.08 ki=0.5`. If you can't program, ask someone to add the solution, or leave out the `check:` lines.

## Trying a change before publishing

Run the site on your computer (see the README), open the exercise, and press **▶ Run**. Your own saved code is used, so press **Restore starter code** to see what students will see. To see the solution run, paste the file from `solutions/` into the editor.

Useful address options:

- `exercise.html?ex=05-locomotion/homing.md&autorun=1` starts the run immediately (handy for demos).
- `&seed=7` makes the "random" parts (noise, start directions) the same every time.

## Testing the exercises

```bash
node tests/run-all.mjs          # all exercises
node tests/run-all.mjs 07-      # only the sensor chapter
```

For every exercise in `exercises/catalog.md`, the test:

1. reads the exercise file and checks its map and goals,
2. runs the starter code to make sure it doesn't crash,
3. runs the reference solution from `solutions/` on three random seeds and checks that every goal passes.

You need [Node.js](https://nodejs.org) 20 or newer (only for this check, not for the website). The same test also runs automatically on GitHub after every change (`.github/workflows/test.yml`).

## For programmers

- **After changing anything in `app/`, run `node tests/stamp.mjs`.** It gives the scripts a new version number so that browsers don't keep using their old copies. The automatic check reminds you if you forget. (Editing exercises doesn't need this.)
- `app/sim/robot-sim.js`: robot physics and sensors. `app/sim/world.js`: maps and geometry. `app/sim/checks.js`: goals. `app/sim/pendulum-sim.js` and `app/sim/kmeans-sim.js`: the two other playgrounds.
- The simulator runs in a Web Worker (`app/sim/worker.js`). A student's endless loop then can't freeze the page; it is stopped after 3 seconds.
- The same simulator code runs in Node for `tests/run-all.mjs`, so a new feature can be tested without a browser.
- Students write Python, which runs in MicroPython (`app/python/`). `app/sim/python.js` connects it to the simulator, defines what students can use, and turns Python errors into friendly messages.
- To add a robot command or sensor, add it to `makeApi` in `app/sim/robot-sim.js` and to `class Robot` in `app/sim/python.js`, then to the editor's suggestions in `app/complete.js` (the test checks this) and the cheat sheet.
- To add a goal, add an entry to `CHECKS` in `app/sim/checks.js`, then document it in the table above.
