---
title: Proportional (P) control
description: stop 50 cm from a wall
book: Chapter 10 (Feedback Control)
time-limit: 40
sensors: sonar, bumper
slider: kp 0 3 0.5 0.05
check: stop-at-distance 0.5 0.05
check: no-collisions
---

A **feedback controller** keeps comparing where the robot *is* with where it *wants to be*, and uses the difference — the **error** — to decide what to do. A thermostat works the same way.

In this exercise the robot starts about 2.5 m from a wall, with its sonar facing forward. Your job is to drive toward the wall and **stop 0.5 m in front of it**.

## Proportional control

The simplest feedback controller is **proportional**: the robot's action is the error multiplied by a constant gain, *K*<sub>p</sub>:

> [!EQUATION]
> error = (distance to the wall) − (desired distance)
> speed = K<sub>p</sub> × error

When the robot is far away the error is big, so it drives fast. As it gets closer the error shrinks and the robot slows down. If it overshoots, the error becomes negative and the robot backs up.

## Your task

1. Read the front sonar with `robot.sonar.front` (meters).
2. Compute the error and the speed `sliders.kp * error`. The gain comes from the **kp slider** on the right, so you can change it while the robot runs.
3. Limit the speed to what the robot can do with `clamp(speed, -0.5, 0.5)`, then `robot.drive(speed, 0)`.
4. Use `plot("distance", robot.sonar.front)` to graph the distance.

The goal is met when the robot has stopped within 5 cm of 0.5 m.

## Think about it

- Try a small gain (0.1) and a large gain (3). What changes? Which one gets there fastest? Does either one overshoot?
- The robot's motors take a moment to speed up and slow down. How does that affect large gains?
- Does the robot ever stop *exactly* at 0.5 m? Why does it get slower and slower near the end?

```map
##############
#            #
#  >         #
#            #
##############
```

```python starter
desired = 0.5  # meters from the wall


def step(robot):
    d = robot.sonar.front
    plot("distance", d)

    # TODO: compute the error (how far are we from where we want to be?)
    # TODO: speed = sliders.kp * error, limited to between -0.5 and 0.5
    robot.drive(0.1, 0)
```
