# The Robotics Primer Workbook

Coding exercises for **_The Robotics Primer_** by Maja J. Matarić (MIT Press), running entirely in a web browser. You can acccess the interactive webpage at [https://interaction-lab.github.io/RoboticsPrimerExercises/](https://interaction-lab.github.io/RoboticsPrimerExercises/)

Readers open a web page, read the instructions, edit a short Python program, press **Run**, and watch a simulated robot. The programs are written in **Python**, which is interpreted right in the page. A list of goals beside the simulator turns green when the exercise is solved.

The exercises are adapted from:

- the original **Robotics Primer Workbook** wiki (USC Interaction Lab, ~2007), written for the iRobot Create. It is [archived on the Wayback Machine](https://web.archive.org/web/20151024153131/http://roboticsprimer.sourceforge.net/wiki/index.php/Main_Page), and its code is on [SourceForge](https://sourceforge.net/projects/roboticsprimer/);
- **Tom Groechel's Unity workbook** ([github.com/tgroechel/RoboticsPrimerWorkbook](https://github.com/tgroechel/RoboticsPrimerWorkbook)): the PID pendulum, grid path planning, and k-means exercises.

The hardware exercises (IR and sonar calibration, CMUcam blob tracking, the SICK laser, Stage swarms) now run on a simulated robot with the same sensors, including their quirks: a non-linear IR sensor, sonar that misses slanted walls, and odometry that drifts over time. While simulated robots are easy to share over the internet, physically building the robot and implementing code can teach you so much more. You should use these simulated exercises as a start, then go forth and implement these ideas on physical hardware. 

---

## For readers of the book

Open the website and start with **Hello, Robot!**. Your code will be saved in your browser automatically. You can also use the **Download** button to save a copy to your computer.

## Running it on your own computer

The website and simulator are plain HTML and JavaScript files. Browsers only load them from a web server, not by double-clicking `index.html`, so start a small server first:

```bash
cd RoboticsPrimer
python3 -m http.server 8000
```

Then open <http://localhost:8000> in Chrome, Edge, Firefox or Safari. (Any static web server works.)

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

## Publishing on GitHub Pages

1. Put the contents of this folder at the top of a GitHub repository.
   Include the two hidden items, `.nojekyll` and `.github`. **Without `.nojekyll` the exercises won't load**, because GitHub turns the `.md` files into web pages. (`git push` includes them; when dragging files onto github.com, first press ⌘+Shift+. in Finder to see them.)
2. On GitHub go to **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and press **Save**.
3. After a minute the site is live at [https://interaction-lab.github.io/RoboticsPrimerExercises/](https://interaction-lab.github.io/RoboticsPrimerExercises/).

## Changing or adding exercises

Each exercise is **one text file** in `exercises/`. The file holds the instructions, the map (drawn with letters), the goals, and the starter code. See **[CONTRIBUTING.md](CONTRIBUTING.md)** for a step-by-step guide to editing on github.com.

## What's in the folder

```
index.html, exercise.html   the two web pages
exercises/catalog.md        the front page: title, chapters and list of exercises
exercises/<chapter>/*.md    one file per exercise
solutions/<chapter>/*.py    reference solutions (used by the test; for instructors)
app/                        the website code: simulator, drawing, editor
app/sim/                    the robot simulator (also used by the test)
app/sim/python.js           connects Python programs to the simulator
app/python/                 the Python interpreter (MicroPython 1.29, see below)
tests/run-all.mjs           the automatic exercise checker
tests/stamp.mjs             run this after changing files in app/ (see CONTRIBUTING.md)
```

There are no build steps. The one outside library is [MicroPython](https://micropython.org), a small version of Python that runs in the browser. Its two files are included in `app/python/` (from the npm package `@micropython/micropython-webassembly-pyscript` 1.29.0-6, MIT license). Nothing has to be downloaded from other websites, so the workbook keeps working as long as the files are hosted somewhere.

> **Note for instructors:** the reference solutions in `solutions/` are public if the repository is public. To keep them private, move that folder to a private repository; the website does not use it.

## Credits

- *The Robotics Primer*, Maja J. Matarić, MIT Press, 2007.
- Original workbook: USC Interaction Lab, with support from iRobot and Microsoft Robotics Studio.
- Unity workbook: Thomas Groechel.
- This web version: Nathan Dennler.
