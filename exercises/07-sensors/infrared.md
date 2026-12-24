---
title: Infrared sensor: calibration and obstacle avoidance
description: turn raw readings into distances, then avoid obstacles
book: Chapters 8 and 9
time-limit: 120
sensors: irraw, bumper
slider: k 0 10 1 0.5
check: ir-calibration 3
check: no-collisions
check: travel 6
---

An **infrared (IR) range sensor** sends out a beam of invisible light and measures where the reflection lands. The original workbook used the **Sharp GP2D12** sensor, which works from about 10 cm to 80 cm. Our simulated robot has the same sensor, pointing straight ahead (`front`), plus some more around its body (`front_left`, `front_right`, `left`, `right`, `back`).

There is a catch: the sensor does not report a distance. It reports a **raw number** (from the sensor's voltage), `robot.ir_raw.front`, and the relationship between the raw number and the distance is **not a straight line**. Before the robot can use the sensor, you must **calibrate** it.

## Part 1: Calibration

There are three ways to turn a raw reading into a distance:

1. a **lookup table** of raw readings and distances,
2. **linearizing**: finding a way to plot the data so that it becomes a straight line, and using the equation of that line,
3. fitting a complicated curve.

*Which would you choose, and why?*

We will linearize, as in the original workbook. Sharp's data sheet shows that if you plot the raw value **V** against **1 / (R + k)**, where **R** is the range in centimeters and **k** is a small constant, you get an almost straight line:

> [!EQUATION]
> 1 / (R + k) = m × V + b

which means

> [!EQUATION]
> R = 1 / (m × V + b) − k

Students in the original workbook measured a real sensor at 36 distances. Their data is available to your code as `IR_SAMPLE_DATA`: a list of `(range in cm, raw value)` pairs, for example `(10, 519.9)`.

Your job:

1. Write a function `ir_to_meters(raw)` that turns a raw reading into a distance **in meters**.
2. Inside it, use `fit_line(xs, ys)` to fit the straight line: `xs` are the raw values *V*, and `ys` are `1 / (R + k)`. Its result has a `.slope` and an `.intercept`, which are *m* and *b*.
3. Use the **k slider** to try different values of *k*. The goal "Your ir_to_meters() is accurate…" turns green when your function is accurate to within 3 cm. A good *k* is usually less than 7.

> [!TIP]
> The starter code already loops over the data for you. Print things with `print(...)` to see what is going on.

## Part 2: Obstacle avoidance

The Create was designed to be harmless when it bumps into things, but now we will treat every collision as **very bad**. Use your calibrated sensor to:

- drive forward,
- stop before hitting an obstacle,
- turn (roughly 90 degrees) until the way ahead is clear,
- and carry on.

Drive at least 6 m without touching anything. One sensor looking straight ahead has a very narrow view, so you may also use `robot.ir_raw.front_left` and `robot.ir_raw.front_right`.

## Think about it

- Why is it important to measure carefully when collecting calibration data?
- What happens if an obstacle is closer than 10 cm? (Look at the data: the raw value stops changing in a useful way.)
- The original Command Module could not use decimal numbers. How would you compute the range using whole numbers only?

```map
################
#              #
#  >      o    #
#              #
#     o        #
#          o   #
#    o         #
#              #
################
```

```python starter
# Part 1: calibration --------------------------------------------
def ir_to_meters(raw):
    k = sliders.k
    xs = []  # raw values V
    ys = []  # 1 / (R + k)
    for range_cm, v in IR_SAMPLE_DATA:
        xs.append(v)
        ys.append(1 / (range_cm + k))
    # TODO: fit a line through (xs, ys) with fit_line, then use the
    # slope and intercept to turn raw into a range in centimeters.
    range_cm = 0
    return range_cm / 100  # meters


# Part 2: obstacle avoidance --------------------------------------
def step(robot):
    front = ir_to_meters(robot.ir_raw.front)
    # TODO: stop and turn when something is close in front.
    robot.drive(0.2, 0)
```
