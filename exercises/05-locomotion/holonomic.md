---
title: Parking a holonomic robot
description: park a robot that can drive sideways
book: Chapter 5 (degrees of freedom, holonomic and non-holonomic)
time-limit: 60
robot: holonomic
check: park 0.15 10
check: no-collisions
---

A robot moving on a flat floor has **three degrees of freedom (DOF)**: its *x* position, its *y* position and its heading. A robot is **holonomic** if it can control all of its DOF directly. A holonomic robot can, for example, slide sideways without turning first. Robots with special "omni" or "mecanum" wheels can do this.

In this exercise **the robot is holonomic**. Besides `robot.drive`, it has:

```python
robot.drive_holonomic(forward, sideways, turn)
# forward and sideways in m/s (sideways: positive = left), turn in degrees/s
```

## Your task

Park the robot in the space between the two pillars (on the green target), **facing the same way it started** (to the right).

The parking space is 1 m to the robot's **left**. You can use:

- `robot.goal.distance` — how far away the target is,
- `robot.goal.bearing` — the angle to the target, measured from straight ahead (positive = left).

1. Use `drive_holonomic` to slide sideways toward the goal.
2. Slow down as you get close, and stop on the target.

*Hint:* to go toward the goal, move forward by `distance × cos(bearing)` and sideways by `distance × sin(bearing)`. `math.cos` and `math.sin` need radians, so use `math.cos(math.radians(bearing))`.

## Think about it

- How many separate movements did your robot need?
- Now try the **non-holonomic** exercise (next), where the robot cannot slide sideways. How many movements does it need there?
- Why are most robots (and all cars) non-holonomic, even though holonomic robots are easier to control?

```map
#############
#           #
#   o G o   #
#           #
#     >     #
#           #
#############
```

```python starter
def step(robot):
    g = robot.goal
    print("goal distance", g.distance, "bearing", g.bearing)

    # TODO: slide toward the goal and stop on it.
    robot.drive_holonomic(0, 0, 0)
```
