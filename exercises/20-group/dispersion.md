---
title: Dispersion
description: spread robots apart
book: Chapter 20 (Group Robotics)
time-limit: 120
sensors: camera, neighbors, bumper, ir
check: disperse 1.5 3
---

**Dispersion** is the opposite of aggregation: the robots start bunched together and must spread out, so that every robot ends up more than 1.5 m from all the others. Robots that need to cover an area — to search, to monitor, or to keep out of each other's way — need this behavior.

As in the [aggregation exercise](exercise.html?ex=20-group%2Faggregation.md), every robot runs its own copy of your code and sees the others as red blobs in `robot.camera.blobs` (`x` from −1 at the left to +1 at the right; `size` bigger when closer: about 0.16 at 2 m, 0.2 at 1.6 m, 0.32 at 1 m). The robots also have IR sensors (`robot.ir.front` and friends) to avoid the walls.

The camera only looks forward, so this time the robots also have a second, all-around sensor (in the original workbook this was a *fiducial finder*, a sensor that detects markers on other robots in every direction): `robot.neighbors` lists every robot within 3 m, closest first, each with a `distance` (m) and a `bearing` (degrees, positive = to my left).

## The algorithm

The original workbook suggested rules like these:

1. If robots are in view (and close), turn away from them.
2. If no robots are in view, drive forward.

Try them with the camera first. You will probably find that robots bump into each other from behind, or that two robots can stop close together without seeing each other. Then improve your controller with `robot.neighbors`, for example:

1. If a wall is close in front (`robot.ir.front`), turn away from it.
2. If any robot is closer than about 1.7 m, work out which direction points *away* from the close robots, turn that way and drive.
3. If nobody is close, stop.

The goal is met when every pair of robots is more than 1.5 m apart for 3 seconds.

## Think about it

- How similar is your code to your aggregation code? Opposite tasks often have very similar solutions.
- The camera only looks forward. Could a robot be too close to another one without knowing it? How much did the all-around sensor help?
- Should the robots ever stop? What happens if they keep moving?

```map
########################
#                      #
#                      #
#                      #
#                      #
#                      #
#         R R          #
#         R R          #
#         R R          #
#                      #
#                      #
#                      #
#                      #
########################
```

```python starter
def step(robot):
    blobs = robot.camera.blobs
    neighbors = robot.neighbors
    # TODO: avoid walls with robot.ir.front
    # TODO: if a robot is in view and close, turn away from it
    # TODO: otherwise drive forward
    robot.drive(0, 30)
```
