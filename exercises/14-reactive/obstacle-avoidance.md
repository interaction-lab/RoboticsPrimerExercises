---
title: Safety and obstacle avoidance
description: wander around without crashing into obstacles
book: Chapter 14 (Reactive Control) and Chapter 11 (Avoiding Collisions)
time-limit: 90
sensors: bumper, ir
check: survive 60
check: travel 8
check: no-collisions
---

**Reactive controllers** connect sensing directly to action: *if I sense this, I do that*. They have no memory and make no plans, so they react very quickly. That makes them perfect for the most important job any mobile robot has: **not crashing**.

The iRobot Create was designed to bump harmlessly into things. In this exercise we pretend that every bump is a disaster. The robot has a ring of short-range infrared (IR) sensors that see obstacles *before* it touches them:

| Sensor | Points |
|---|---|
| `robot.ir.front` | straight ahead |
| `robot.ir.front_left`, `robot.ir.front_right` | 45° to the left / right |
| `robot.ir.left`, `robot.ir.right` | 90° to the left / right |
| `robot.ir.back` | behind |

Each reading is a distance between 0.1 and 0.8 m; 0.8 means "nothing in range". It also still has its bumpers (`robot.bumper.left`, `robot.bumper.right`) as a last line of defense.

## Your task

Make the robot **wander around the room for 60 seconds, driving at least 8 m, without ever touching anything.**

A good way to think about it is as a set of rules, checked in order:

1. If something is very close in front → stop moving forward and turn toward the side that has more space.
2. Else if something is close on the front-left → veer right (and the other way around).
3. Otherwise → drive forward.

The starter code only does rule 3. Add the others.

## Think about it

- What distance thresholds work well? What happens if they are too small? Too big?
- Can your robot get stuck in a corner, turning left, then right, then left...? How could you prevent that?
- The order of your rules matters. Why?
- A purely reactive robot has no memory. Is that a problem here?

```map
##################
#                #
#   o        o   #
#        #       #
#  >     #    o  #
#        ####    #
#   o            #
#           o    #
#     ###        #
#  o       o     #
#                #
##################
```

```python starter
def step(robot):
    ir = robot.ir

    # TODO: rule 1 - something close in front: turn toward the more open side
    # TODO: rule 2 - something on the front-left or front-right: veer away

    # rule 3 - nothing in the way: drive forward
    robot.drive(0.3, 0)
```
