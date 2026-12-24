---
title: Infrared and sonar: multisensor wall following
description: combine two kinds of range sensors to stay close to a wall
book: Chapters 8, 9 and 14
time-limit: 150
sensors: ir, sonar, bumper
check: wall-band right 0.1 0.6 0.65 8
check: no-collisions
---

**Wall following** means moving along a wall while keeping roughly the same distance from it. Imagine walking with your right hand touching a wall: as long as your hand never leaves the wall, you follow it all the way round. The robot should do the same, but without touching.

In the original workbook, students mounted the calibrated IR and sonar sensors from the previous two exercises on the robot. In this exercise the sensors are already calibrated, so they give distances in meters:

- `robot.ir.right`, `robot.ir.front_right`, `robot.ir.front` (and the others): 0.1 m to 0.8 m. If nothing is in range, they read 0.8.
- `robot.sonar.front`, `robot.sonar.left`, `robot.sonar.right`: 0.03 m to 4 m.

## Your task

Follow the wall on the robot's **right**, staying between 0.1 m and 0.6 m away from it (measured from the robot's side), for most of the run. Never touch a wall.

Work in stages, as the original workbook suggests:

1. Start with a simple **straight wall**: steer left when the wall is too close and right when it is too far.
2. Handle **inside corners** (a wall straight ahead): turn left.
3. Handle **outside corners** (the wall on your right suddenly ends): turn right, around the corner.

Think about where the sensors point, and which sensor will notice each situation first. You will need to tune the numbers — with so few sensors, that is normal!

## Think about it

- Why is following the wall on one side (always the right) easier than following whichever wall is nearest?
- Which situations did your robot find hardest?
- Would this work on a curved wall? What about a wall made of chair legs?

```map
####################
#                  #
#                  #
#                  #
#         ###      #
#         ###      #
#                  #
# >                #
#                  #
#####       ########
#####       ########
####################
```

```python starter
TARGET = 0.3  # how far from the wall we want to be (meters)


def step(robot):
    right = robot.ir.right
    front = robot.sonar.front

    # TODO: keep the right-hand wall at about TARGET meters.
    # TODO: turn left at inside corners, right at outside corners.
    robot.drive(0.2, 0)
```
