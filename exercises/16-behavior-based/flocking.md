---
title: Flocking
description: get a herd of robots to move together
book: Chapters 16–18 and 20 (Behavior Coordination, Emergent Behavior, Group Robotics)
time-limit: 240
sensors: bumper, ir, neighbors
neighbor-range: 3
check: flock 0.8 2 5
check: max-collisions 6
---

Birds in a flock, fish in a school and sheep in a herd move together without a leader telling everyone what to do. Each animal follows a few simple local rules, and the group behavior **emerges** from them. In this exercise you will program a swarm of eight robots to flock.

**Every robot runs its own copy of your code.** Each one also has its own `robot.memory`. `robot.id` tells you which robot is running (0–7), but a good flocking controller treats every robot the same.

## Sensing the others

`robot.neighbors` is a list of the robots within 3 m, closest first. Each one has:

| | |
|---|---|
| `distance` | how far away it is (m) |
| `bearing` | the direction to it, in degrees (positive = to my left) |
| `heading` | which way it is facing, relative to me (0 = same direction as me) |

The robots also have IR sensors (`robot.ir.front`, etc.) and bumpers to avoid walls.

## The rules

Use behaviors and priorities (`robot.request`) as in the earlier behavior-based exercises. The classic flocking rules are:

1. **Safety**: don't hit walls (highest priority).
2. **Separation**: if another robot is too close, turn away from it.
3. **Alignment**: turn to face the same way as your neighbors (use the average of their `heading`s).
4. **Cohesion**: if you are drifting away from the group, turn toward your neighbors (use their `bearing`s).
5. **Wander**: if you can't see anyone, drive forward and look around.

The goal is met when all eight robots stay close together (on average within 2 m of the center of the group) and are lined up (the "alignment" score above 80%) for 5 seconds, with no more than 6 bumps.

## Think about it

- Which rules are needed? Try turning each one off. What happens without alignment? Without cohesion?
- Is there a leader in your flock? Where is "the flock" in your code?
- The original Robotics Primer Workbook built flocking from the behaviors *wander*, *linear safety*, *angular safety* and *move toward robots*. Is alignment necessary if robots can only see each other's positions?

```map
##############################
#                            #
#                            #
#    R         R             #
#                       R    #
#           R                #
#                            #
#   R               R        #
#                            #
#              R             #
#        R                   #
#                            #
#                            #
##############################
```

```python starter
def safety(robot):
    ir = robot.ir
    if ir.front < 0.5 or ir.front_left < 0.4 or ir.front_right < 0.4:
        if ir.front_left > ir.front_right:
            turn = 90
        else:
            turn = -90
        robot.request(0.05, turn, -10, "safety")


def wander(robot):
    robot.request(0.25, 0, 10, "wander")


def separation(robot):
    pass  # TODO: replace this line with your code


def alignment(robot):
    pass  # TODO


def cohesion(robot):
    pass  # TODO


def step(robot):
    safety(robot)
    separation(robot)
    alignment(robot)
    cohesion(robot)
    wander(robot)
```
