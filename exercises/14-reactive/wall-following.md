---
title: Wall following
description: follow the walls around a room using simple rules
book: Chapter 14 (Reactive Control)
time-limit: 120
sensors: bumper, ir
check: wall-band right 0.15 0.5 0.6 5
check: travel 15
check: no-collisions
---

Wall following is one of the most useful reactive behaviors. A robot that keeps a wall on one side can explore a building, get out of many mazes, and find its way around obstacles. Think of touching a wall with your right hand and walking so that your hand never leaves the wall — the robot does the same, but **without touching**.

The robot has the same ring of IR sensors as in the obstacle-avoidance exercise (`robot.ir.front`, `front_left`, `front_right`, `left`, `right`, `back`; each 0.1–0.8 m).

## Your task

Follow the wall on the robot's **right** all the way around the room, staying 0.15–0.5 m from it, without bumping into anything. The room has three kinds of situations:

1. **Straight wall** — steer a little left if the wall is too close, a little right if it is too far.
2. **Inside (concave) corner** — a wall appears in front. Turn left until the front is clear.
3. **Outside (convex) corner** — the wall on the right suddenly disappears. Turn right (while still moving forward) to go around the corner.

Write one rule for each situation. Which one should be checked first?

## Think about it

- Which sensors did you use? Could you follow walls with only `ir.right` and `ir.front`?
- What happens at an outside corner if the robot turns too sharply? Too gently?
- How would you change your code to follow the **left** wall instead?
- This controller has no memory and no map, yet it can get the robot around the whole room. This is a good example of how much reactive control can achieve.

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
desired = 0.3  # meters from the right wall


def step(robot):
    ir = robot.ir

    # TODO: inside corner - wall ahead: turn left in place
    # TODO: outside corner - no wall on the right any more: turn right while moving

    # straight wall: steer to keep ir.right near the desired distance
    error = ir.right - desired
    robot.drive(0.2, 0)  # TODO: use the error to choose the turn
```
