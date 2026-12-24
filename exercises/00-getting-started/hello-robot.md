---
title: Hello, Robot!
description: drive to a target and stop
time-limit: 30
check: stop-at-goal 0.35
check: no-collisions
---

Welcome! In this first exercise you will make a simulated robot drive to a target and stop.

## How the robot is programmed

Your program is a function called `step`. The simulator calls it **10 times every second**.
Each time, your code can look at the robot's sensors and decide how it should move:

```python
def step(robot):
    robot.drive(0.2, 0)   # forward at 0.2 meters per second, turning 0 degrees per second
```

All exercises on this site use **Python**. In Python, the indentation at the start of the each line are important. The indentation on the second line shows that the line belongs to `step`. The editor will automatically add them for you.

- `robot.drive(speed, turn)` — `speed` is in meters per second (up to 0.5).
  `turn` is in degrees per second; positive numbers turn **left**, negative numbers turn **right**.
- `robot.stop()` stops the robot.
- `robot.time` is the number of seconds since the start.

## Your task

The green target is **2 meters** in front of the robot. Make the robot drive to the target and **stop on it**.

1. Press **▶ Run** to try the starter code. The robot drives forward forever and bumps into the wall.
2. Change the code so the robot stops after it has gone 2 meters.
   *Hint:* at 0.2 m/s, how many seconds does it take to go 2 m?
3. Press **▶ Run** again. When every goal on the right has a green check mark, you are done!

## Think about it

- Try different speeds. Does the robot always stop in exactly the same place? Why might a real robot stop in a slightly different place every time?
- This way of controlling a robot — "drive for a fixed amount of time" — is called *open-loop* control, because the robot never checks where it actually is. You will meet better ways soon.

```map
##########
#        #
# >   G  #
#        #
##########
```

```python starter
def step(robot):
    robot.drive(0.2, 0)
```
