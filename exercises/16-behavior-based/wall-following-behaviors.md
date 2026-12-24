---
title: Wall following, revisited
description: combine simple behaviors to follow walls
book: Chapters 16–17 (Behavior-Based Control, Behavior Coordination)
time-limit: 120
sensors: bumper, ir
check: wall-band right 0.15 0.5 0.6 5
check: travel 15
check: no-collisions
---

This is the same goal as the reactive [wall-following exercise](exercise.html?ex=14-reactive%2Fwall-following.md) — follow the wall on the robot's right around the room — but now you will build the controller from **separate behaviors** that are combined by priority, as in the [previous exercise](exercise.html?ex=16-behavior-based%2Fgoal-and-avoid.md).

Remember: `robot.request(speed, turn, priority, "name")`; use `None` for "no opinion"; the **lowest priority number wins**.

## The behaviors

There is more than one way to split up wall following. Here is one, based on the original Robotics Primer Workbook:

1. **Cruise** (done): drive forward. Lowest importance (priority 10).
2. **Wall attraction**: when there is no wall close on the right, turn right toward where the wall should be, while still moving forward. This also takes the robot around outside corners.
3. **Wall alignment**: uses *two* sensors on the right side, `robot.ir.front_right` (45°) and `robot.ir.right` (90°). If the front-right reading is *shorter* than you would expect for a parallel wall, the robot is turned toward the wall and should turn away (left); if it is *longer*, the robot is turned away and should turn toward it. (For a wall exactly parallel, `front_right` ≈ 1.41 × `right`.) Also turn away if the wall is very close.
4. **Corner turning**: when there is a wall in front, stop and turn left (never toward the side that already has a wall). This one is the most urgent.

Give each behavior a priority so that the most important one wins when they disagree.

## Think about it

- Which priority order did you choose, and why?
- Compare this controller with your reactive one. Which was easier to write? Easier to debug? Easier to change into a *left*-wall follower?
- Watch the "winning behavior" in the Sensors tab as the robot goes around a corner. Does the overall wall-following behavior "live" in any single function? This is an example of behavior **emerging** from simpler parts.

```map
######################
#                    #
#                    #
#        ####        #
#        ####        #
#           #        #
#####       #        #
#   #                #
#   #                #
#      >             #
#                    #
######################
```

```python starter
def cruise(robot):
    robot.request(0.2, 0, 10, "cruise")


def wall_attraction(robot):
    # TODO: if no wall is close on the right, turn right (keep moving forward)
    pass


def wall_alignment(robot):
    # TODO: compare robot.ir.front_right with 1.41 * robot.ir.right
    #   and turn to line up with the wall
    pass


def corner_turning(robot):
    # TODO: if there is a wall in front, stop and turn left
    pass


def step(robot):
    cruise(robot)
    wall_attraction(robot)
    wall_alignment(robot)
    corner_turning(robot)
```
