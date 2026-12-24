---
title: Aggregation
description: gather robots into a group
book: Chapter 20 (Group Robotics)
time-limit: 150
sensors: camera, bumper, ir
check: aggregate 0.8 3
---

**Aggregation** means gathering together into one group. Many animals do it — penguins huddling for warmth, for example — and it is one of the basic building blocks of group behavior. In this exercise six robots start scattered around a room and must gather into a single bunch.

**Every robot runs its own copy of your code**, and the robots cannot talk to each other. Each one can only see the others with its camera.

## The camera

`robot.camera.blobs` is a list of the colored things the camera can see (it has a 60° field of view). The other robots look like **red** blobs. Each blob has:

- `x`: where it is in the picture, from −1 (left edge) through 0 (center) to +1 (right edge)
- `size`: how much of the picture it fills (bigger = closer). A robot 2 m away has a size of about 0.16; at 1 m about 0.32; at 0.5 m about 0.63.

The list is sorted with the biggest (closest) blob first.

## The algorithm

The original Robotics Primer Workbook used this very simple controller:

1. If you can see no blobs, turn to the right (look around).
2. If a blob is on the left of the picture, turn left and move forward.
3. If a blob is on the right of the picture, turn right and move forward.

Add one more rule so the robots don't just push each other around forever: if the blob is very big (the other robot is right in front of you), stop.

The goal is met when the robots' average distance from the center of the group stays below 0.8 m for 3 seconds.

## Think about it

- Do all the robots always end up in *one* group, or sometimes in two or three? Why?
- Each robot only heads for the robot it sees *first*. How could you make the robots more likely to form a single group?
- Compare this exercise with the next one, dispersion. The two tasks are opposites — how different is the code?

```map
####################
#                  #
#  R          R    #
#                  #
#        R         #
#                  #
#    R             #
#              R   #
#         R        #
#                  #
####################
```

```python starter
def step(robot):
    blobs = robot.camera.blobs

    if len(blobs) == 0:
        # 1. no robot in sight: turn right to look around
        robot.drive(0, -45)
        return
    b = blobs[0]  # the biggest (closest) robot we can see
    # TODO: 2. blob on the left (b.x < 0): turn left and move forward
    # TODO: 3. blob on the right (b.x > 0): turn right and move forward
    # TODO: stop when the blob is very big
    robot.stop()
```
