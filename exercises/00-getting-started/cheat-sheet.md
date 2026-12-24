---
title: Robot API cheat sheet
description: a listing of the sensors and commands used throughout these exercises
time-limit: 600
---

This page lists everything your code can use. The playground on the right has every sensor switched on: press **▶ Run**, use the **arrow keys** to drive the robot, and watch the **Sensors** tab.

You can open this list from any exercise with the **API cheat sheet** button.

## Your program

Your programs are written in **Python**.

```python
def setup(robot):         # optional: runs once at the start
    robot.memory.count = 0

def step(robot):          # runs 10 times per second
    robot.memory.count = robot.memory.count + 1
```

Ordinary variables inside a function are forgotten when it ends. To **remember** something from one step to the next, keep it in `robot.memory` under any name you like, and give it a starting value in `setup`. In longer programs you can write `memory = robot.memory` at the top of a function and then use the shorter `memory.count`.

Values that never change, such as `TARGET = 0.3`, can go at the top of the file, outside the functions.

## Units and directions

- Distances are in **meters**, speeds in **meters per second**, time in **seconds**.
- Angles are in **degrees**. **Positive angles are to the left** (counter-clockwise); negative angles are to the right.
- On the map, *x* grows to the right and *y* grows upward. Heading 0° points right (east), 90° points up (north).

## Moving

| Command | What it does |
|---|---|
| `robot.drive(speed, turn)` | `speed` in m/s (max 0.5, negative = backward); `turn` in degrees/second (max 180, positive = left) |
| `robot.set_wheels(left, right)` | set each wheel's speed in m/s directly |
| `robot.stop()` | stop |
| `robot.drive_holonomic(forward, sideways, turn)` | only on the holonomic robot; `sideways` positive = left |
| `robot.request(speed, turn, priority, "name")` | behavior-based control: ask for a speed and/or turn (use `None` for "no opinion"). The request with the **lowest** priority number wins. |

## Sensors

Some exercises switch sensors off. If you use a sensor that the exercise's robot does not have, you will see an error that lists which sensors you *can* use.

| Sensor | What you get |
|---|---|
| `robot.bumper.left`, `robot.bumper.right` | `True` while that side of the bumper is pressed |
| `robot.ir.front` (also `front_left`, `front_right`, `left`, `right`, `back`) | infrared range in meters, 0.1 to 0.8 |
| `robot.ir_raw.front` (same names) | the raw, *uncalibrated* infrared reading (a number around 80–520) |
| `robot.sonar.front` (also `left`, `right`) | sonar range in meters, 0.03 to 4. Beware of slanted walls! |
| `robot.sonar_raw.front` | raw sonar echo time in microseconds |
| `robot.laser` | 181 ranges in meters (max 8). `robot.laser[0]` points right, `[90]` straight ahead, `[180]` left |
| `robot.laser_intensity` | 181 values, `1` where the beam hit a reflective marker |
| `robot.camera.blobs` | list of colored things in view, biggest first. Each has a `color`, `x` and `size`. `x` is −1 at the left edge, 0 in the center, +1 at the right edge |
| `robot.light.left`, `robot.light.right` | brightness from two light sensors pointing 40° left and right |
| `robot.floor.left`, `.center`, `.right` | `1` over dark tape, `0` over the light floor |
| `robot.odometry` | `x`, `y`, `heading`: where the wheels *think* the robot is, relative to its start (drifts!) |
| `robot.position` | `x`, `y`, `heading`: the robot's true position on the map (like GPS) |
| `robot.goal` | `x`, `y`, `distance`, `bearing` of the green goal; `bearing` is the angle to turn to face it |
| `robot.neighbors` | list of other robots nearby, closest first. Each has an `id`, `team`, `distance`, `bearing` and `heading` |
| `robot.grid` | the map as a list of strings: `"#"` blocked, `"."` open. `robot.grid[row][col]` |
| `robot.cell_of(x, y)`, `robot.cell_center(row, col)`, `robot.cell_size` | convert between map positions `(x, y)` and grid cells `(row, col)` |
| `robot.places["A"]`, `robot.graph["A"]` | named places and the roads between them (topological maps) |
| `robot.keys.up` (also `down`, `left`, `right`, `space`, `w`, `a`, `s`, `d`) | `True` while that key is held down |
| `robot.memory` | your own values, remembered between steps |
| `robot.time`, `robot.dt`, `robot.speed`, `robot.id`, `robot.team` | time since start, time per step (0.1 s), current speed, robot number, team (`"A"` or `"B"`) |

## Helpers

| Helper | What it does |
|---|---|
| `print(a, b, ...)` | print to the **Console** tab |
| `plot("name", value)` | graph a value over time in the **Plot** tab |
| `sliders.name` | the value of a slider (in exercises that have sliders) |
| `clamp(v, lo, hi)` | keep `v` between `lo` and `hi` |
| `wrap_angle(a)` | turn any angle into the range −180 to 180 |
| `angle_to(from, to)` | direction (degrees) from point `from` to point `to` |
| `distance(a, b)` | distance between two points |
| `fit_line(xs, ys)` | least-squares straight line: the result has a `.slope` and an `.intercept` |
| `mean(list)` | average of a list of numbers |
| `show_path(points)` | draw a list of points, such as `[(1, 2), (3, 4)]`, on the map |
| `highlight_cells(cells)` | shade a list of `(row, col)` grid cells on the map |
| `occupancy.set_free(x, y)`, `occupancy.set_occupied(x, y)`, `occupancy.get(x, y)` | draw your own map (used in the mapping exercise) |

## Useful parts of Python

`math` and `random` are ready to use, so you don't need to import them.

| Python | What it does |
|---|---|
| `max(a, b)`, `min(a, b)` | the larger / smaller of two numbers |
| `max(list)`, `min(list)` | the largest / smallest number in a list, e.g. `min(robot.laser)` |
| `abs(x)`, `round(x, 2)` | without the minus sign; rounded to 2 decimals |
| `len(list)`, `sum(list)` | how many items; all of them added up |
| `list[0]`, `list[-1]`, `list[a:b]` | first item, last item, items `a` up to (not including) `b` |
| `list.append(x)`, `list.pop(0)` | add to the end; take out the first |
| `math.sin(r)`, `math.cos(r)`, `math.atan2(y, x)` | these use **radians** |
| `math.radians(d)`, `math.degrees(r)` | convert degrees to radians and back |
| `math.hypot(x, y)`, `math.sqrt(x)`, `math.pi` | length of the arrow (x, y), square root, π |
| `random.random()` | a random number from 0 to 1 |
| `random.uniform(a, b)`, `random.randint(a, b)` | a random number / whole number from `a` to `b` |
| `random.choice(list)` | one random item |

```python
if robot.ir.front < 0.3:             # decisions: note the colon and the indentation
    robot.drive(0, 90)
elif robot.ir.left < 0.2 and robot.time > 5:
    robot.drive(0.2, -30)
else:
    robot.drive(0.2, 0)

for n in robot.neighbors:            # repeat for each item in a list
    print(n.id, n.distance)

for i in range(181):                 # i = 0, 1, 2 ... 180
    if robot.laser[i] < 0.5:
        print("something close at", i - 90, "degrees")

near = [n for n in robot.neighbors if n.distance < 1]   # pick items from a list
```

To check whether two values are equal, use `==`. A single `=` stores a value. "Nothing" is written `None`; test for it with `if x is None:`.

`step` is called over and over, so never wait inside it with a `while` loop. Instead, remember what you are doing in `robot.memory` and check it again next step.

## Pendulum exercise

This exercise has a pendulum instead of a robot. `step(pendulum)` runs 50 times per second.

| Command | What it does |
|---|---|
| `pendulum.angle` | current angle in degrees: 0 = hanging down, 180 = straight up |
| `pendulum.velocity` | how fast the angle is changing, in degrees per second |
| `pendulum.target` | the angle you want |
| `pendulum.set_torque(t)` | how hard the motor twists, from `-pendulum.max_torque` to `pendulum.max_torque` |
| `pendulum.memory` | your own values, remembered between steps |
| `pendulum.time`, `pendulum.dt` | time since the start, and time per step (0.02 s) |

`print`, `plot`, `sliders`, `clamp`, `wrap_angle`, `math` and `random` work here too.

## k-means exercise

This exercise has data points instead of a robot. Every point `p` has a `p.x` and a `p.y`, from 0 to 10. Make a new point with `Point(x, y)`. You write three functions:

| Function | What it must return |
|---|---|
| `init_means(points, k)` | a list of `k` starting means |
| `assign_points(points, means)` | one number per point: the index of its closest mean |
| `update_means(points, assignment, k)` | the new list of `k` means |

`print`, `plot`, `sliders`, `clamp`, `distance`, `mean`, `math` and `random` work here too.

```map
##################
#                #
#  r      o      #
#        ===== L #
#  >     =       #
#        =   G   #
#    b   =====   #
#                #
##################
```

```python starter
# Press Run, use the arrow keys to drive the robot, and watch the Sensors tab.
def step(robot):
    speed = 0
    turn = 0
    if robot.keys.up:
        speed = 0.3
    if robot.keys.down:
        speed = -0.3
    if robot.keys.left:
        turn = 90
    if robot.keys.right:
        turn = -90
    robot.drive(speed, turn)

    # Read some sensors so that they show up in the Sensors tab:
    robot.ir, robot.sonar, robot.light, robot.floor, robot.odometry, robot.camera, robot.goal
```
