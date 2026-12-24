---
title: Proportional-derivative (PD) control
description: hold a steady distance without weaving
book: Chapter 10 (Feedback Control)
time-limit: 60
sensors: sonar, bumper
slider: kp 0 100 20 1
slider: kd 0 400 0 5
check: wall-band right 0.4 0.6 0.7 20
check: no-collisions
---

Now the sonar points **to the side**, as it would for wall following. The robot starts about 1 m from a long wall on its right. It must drive along the wall, move in to **0.5 m** from it, and stay there.

## Step 1: proportional steering

Drive forward at a constant speed and steer with a proportional controller:

> [!EQUATION]
> error = (distance to the wall) − 0.5
> turn = − K<sub>p</sub> × error

(Negative turn = turn right, toward the wall, when the robot is too far away.)
Set `kd` to 0 and try it. You will probably see the robot **oscillate**: it swings past 0.5 m, turns back, swings past again...

The problem is that by the time the error is zero, the robot is already pointing toward the wall, so it overshoots.

## Step 2: add the derivative

A **derivative** term looks at how fast the error is changing — a prediction of the near future:

> [!EQUATION]
> change = (error − previous error) / robot.dt
> turn = − K<sub>p</sub> × error − K<sub>d</sub> × change

If the robot is rushing toward the wall, the error is shrinking quickly, so the D term steers it away *before* it overshoots. It acts like a damper.

Use `robot.memory.previous_error` to remember the error from the previous step.

> [!NOTE] Why is the error clamped?
> The starter code limits the error to ±0.3 m. Without this, the robot would turn to face the wall when it is far away — and then its side sonar would point *along* the wall and see nothing! Limiting the error keeps the robot approaching at a gentle angle. Use the **kp** and **kd** sliders to tune your controller while it runs, and watch the **Plot** tab.

The goal is met if the robot stays 0.4–0.6 m from the wall for 70% of the time after the first 20 seconds.

## Think about it

- How effective is the PD controller? How does it compare with P alone?
- What happens if `kd` is far too big? Why?
- Sonar readings are noisy. What does noise do to the derivative term?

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
    robot.memory.previous_error = 0


def step(robot):
    # Stop before the end of the wall.
    if robot.sonar.front < 0.5:
        robot.stop()
        return
    error = clamp(robot.sonar.right - desired, -0.3, 0.3)
    plot("error", error)

    # TODO: compute how fast the error is changing (use robot.memory.previous_error and robot.dt)
    # TODO: turn = -sliders.kp * error - sliders.kd * change
    turn = 0

    robot.memory.previous_error = error
    robot.drive(0.2, clamp(turn, -90, 90))
```
