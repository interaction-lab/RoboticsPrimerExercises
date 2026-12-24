---
title: Balancing an inverted pendulum
description: keep a pendulum upright in a steady wind
book: Chapter 10 (Feedback Control)
world: pendulum
time-limit: 30
start-angle: 0
target-angle: 180
wind: 4
max-torque: 20
slider: kp 0 3 0.3 0.05
slider: kd 0 0.5 0 0.01
slider: ki 0 2 0 0.05
check: pendulum-upright 1 3
---

*This exercise is adapted from Tom Groechel's Unity version of the Robotics Primer Workbook.*

A pendulum hangs from a motor. Your controller must swing it up and **balance it upright** — like balancing a broom on your hand. Upright is unstable: the tiniest error and gravity makes it fall. On top of that, a steady **wind** keeps pushing the pendulum to one side.

## The pendulum

| | |
|---|---|
| `pendulum.angle` | current angle in degrees: **0 = hanging down, 180 = straight up** |
| `pendulum.velocity` | how fast the angle is changing, in degrees per second |
| `pendulum.target` | the angle you want (180) |
| `pendulum.set_torque(t)` | how hard the motor twists, from −20 to 20 |
| `pendulum.memory` | a place to keep your own values between steps |
| `pendulum.dt` | time between calls to `step` (0.02 s — this controller runs 50 times per second) |

The angle and target are plotted for you automatically. Press **Poke!** to give the pendulum a shove.

## Your task

Write a PID controller, one term at a time. Use the sliders to tune it while it runs.

1. **P**: `error = wrap_angle(pendulum.target - pendulum.angle)` and `torque = kp * error`. With only P, the pendulum swings around the top and never settles.
2. **D**: add `- kd * pendulum.velocity` (the velocity *is* the rate of change of the angle). This damps the swinging. The pendulum should now stand up — but slightly tilted, because of the wind.
3. **I**: add up the error over time (`pendulum.memory.total += error * pendulum.dt`, starting from 0 in `setup`) and add `ki * pendulum.memory.total`. This removes the tilt.

Tune one gain at a time. The goal is met when the pendulum stays within 1° of upright for 3 seconds.

## Tips

- Start with P alone until the pendulum swings up and oscillates around the top, then add D, then I.
- The motor is strong enough to lift the pendulum straight up, so you do not need to swing it back and forth.
- `wrap_angle` makes sure an error of 350° is treated as −10°.

## Think about it

- Why does a P-only controller keep oscillating?
- What does each gain *feel* like when it is too large?
- Without wind, would you need the I term at all?
- How is balancing a pendulum like keeping a robot a fixed distance from a wall?

```python starter
def setup(pendulum):
    pass  # TODO: for the I term, start the total at 0: pendulum.memory.total = 0


def step(pendulum):
    # read the gains from the sliders, so you can tune them while it runs
    kp = sliders.kp
    kd = sliders.kd
    ki = sliders.ki

    error = wrap_angle(pendulum.target - pendulum.angle)

    # P term
    torque = kp * error
    # TODO: D term (use kd and pendulum.velocity)
    # TODO: I term (use ki, and add up the error over time in pendulum.memory.total)

    pendulum.set_torque(torque)
```
