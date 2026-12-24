---
title: PID control
description: follow a wall with a robot that has a slight pull to one side
book: Chapter 10 (Feedback Control)
time-limit: 80
sensors: sonar, bumper
wheel-bias: 0.03
slider: kp 0 100 20 1
slider: kd 0 400 100 5
slider: ki 0 20 0 0.5
check: wall-band right 0.45 0.55 0.7 30
check: no-collisions
---

This is the same wall-following task as the PD exercise, with one difference: this robot's **right wheel is a little faster than its left wheel**. Real robots are never perfectly balanced — wheels wear differently, motors differ, the floor slopes.

1. Copy your PD controller from the previous exercise into the editor (or use the starter code, which is a working PD controller).
2. Run it. The robot follows the wall, but it settles **too far away**. The robot keeps drifting left, and the P term only pushes back when there is already some error. This leftover error is called **steady-state error**.

## Adding the integral

An **integral** term adds up the error over time — it remembers the past:

> [!EQUATION]
> sum = sum + error × robot.dt
> turn = − K<sub>p</sub> × error − K<sub>d</sub> × change − K<sub>i</sub> × sum

As long as there is *any* error, the sum keeps growing, so the I term pushes harder and harder until the error is gone. It learns how much extra turning is needed to cancel the drift.

Add an integral term and tune `ki` with its slider (start small!). The goal now asks for a tighter band: 0.45–0.55 m, for 70% of the time after the first 30 seconds.

## Think about it

- How does the PID controller compare to the P and PD controllers?
- What happens if `ki` is too large? (Look for slow, large swings.)
- At the start the robot is far from the wall for a long time, so the sum grows very large. This is called **integral windup**. One fix is to limit the sum with `clamp`. Try it.

```map
##############################
#                            #
#                            #
#                            #
#                            #
# >                          #
#                            #
#                            #
##############################
```

```python starter
desired = 0.5


def setup(robot):
    robot.memory.previous_error = None
    # TODO: also give the total of the errors a starting value


def step(robot):
    if robot.sonar.front < 0.5:
        robot.stop()
        return
    error = clamp(robot.sonar.right - desired, -0.3, 0.3)
    plot("error", error)
    if robot.memory.previous_error is None:
        change = 0
    else:
        change = (error - robot.memory.previous_error) / robot.dt
    robot.memory.previous_error = error

    # TODO: add up the error over time and add an integral term
    turn = -sliders.kp * error - sliders.kd * change
    robot.drive(0.2, clamp(turn, -90, 90))
```
