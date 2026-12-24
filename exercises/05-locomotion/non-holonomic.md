---
title: Parking a non-holonomic robot
description: park a robot that cannot drive sideways
book: Chapter 5 (degrees of freedom, holonomic and non-holonomic)
time-limit: 90
check: park 0.15 10
check: no-collisions
---

This is the same parking space as in the previous exercise, but now the robot has ordinary wheels, like the iRobot Create. It can drive forward and backward and it can turn, but it **cannot slide sideways**. It still has three degrees of freedom (*x*, *y*, heading), but it can control only two of them directly (forward speed and turning speed). Such a robot is **non-holonomic**.

You can use `robot.position` (`x`, `y`, `heading`), `robot.goal` (`distance`, `bearing`) and `robot.drive(speed, turn)`.

## Your task

Park on the green target, between the pillars, **facing the same way you started** (heading 0°, to the right).

Plan the maneuver as a sequence of separate moves (turn, drive, turn…) and keep track of which move you are doing in `robot.memory`, like you did when driving a square.

## Bonus: park like a car

A differential-drive robot like this one can turn in place. A car cannot: it can only turn while it is moving. Change your program so that the robot never turns while standing still — it must always be driving forward or backward at least 0.1 m/s while it turns. This is **parallel parking**. How many moves do you need now?

## Think about it

- Compare the number of moves with the holonomic robot.
- Which of the robot's three degrees of freedom is it unable to control directly?
- Why do you think car designers accept that cars are non-holonomic?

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
def setup(robot):
    robot.memory.move = 0  # which part of the maneuver we are doing


def step(robot):
    p = robot.position

    if robot.memory.move == 0:
        # TODO: turn to face the parking space (heading 90 is "up").
        robot.drive(0, 0)
    # TODO: add more moves: drive into the space, then turn back to heading 0.
```
