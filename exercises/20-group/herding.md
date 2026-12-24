---
title: Herding
description: push a group of robots with another robot
book: Chapters 18 and 20 (Emergent Behavior, Group Robotics)
time-limit: 240
sensors: neighbors, gps, goal, ir, bumper
neighbor-range: 10
check: herd 1.5 2
---

This exercise uses **two groups of robots**. The blue robots are **sheep**: they like to stay together, and they run away from anything that comes too close. The red robots are **sheepdogs**. Your job is to program the dogs so that together they herd every sheep to the green goal.

The sheep's program is already written (the `sheep` function in the starter code). **Do not change it** — that would be cheating! You write the `dog` function.

## What the dogs can sense

| | |
|---|---|
| `robot.neighbors` | every robot within 10 m: each has an `id`, `team`, `distance`, `bearing` and `heading`. Sheep have `team == "B"`, dogs `team == "A"` |
| `robot.position` | the dog's own `x`, `y` and `heading` on the map |
| `robot.goal` | `x`, `y`, `distance` and `bearing` of the goal |
| `robot.ir`, `robot.bumper` | for walls |

To turn a neighbor's `distance` and `bearing` into a position on the map:

```python
p = robot.position
a = math.radians(p.heading + n.bearing)
sheep_x = p.x + n.distance * math.cos(a)
sheep_y = p.y + n.distance * math.sin(a)
```

## A strategy

Real sheepdogs work by getting **behind** the flock — on the side opposite to where the flock should go — and then walking toward it, so the sheep move away from the dog, toward the goal.

1. Work out the center of the flock (the average sheep position).
2. Work out the point behind the flock: start at the center and go about 1.5 m further *away from* the goal.
3. Drive to that point, going *around* the flock rather than through it (otherwise you scatter the sheep the wrong way).
4. Once behind the flock, walk slowly toward the flock's center, pushing it toward the goal.

With several dogs, give each one a slightly different spot behind the flock, so they push from a wide front instead of all bumping into each other. (Robot numbers are given out in reading order on the map, so the dogs are not simply 0, 1 and 2. One trick: count how many dogs in `robot.neighbors` have a smaller `id` than you.)

The goal is met when all the sheep are within 1.5 m of the goal for 2 seconds.

## Think about it

- What happens if a dog walks straight at the flock from the wrong side?
- How many dogs are needed? Try a version of your code where only robot 0 works and the others stay still.
- The sheep only follow two simple rules. Does the flock as a whole look like it "decides" where to go? This is an example of emergent group behavior.

```map
##############################
#                            #
#                            #
#                            #
#  R                         #
#             S              #
#           S   S         G  #
#  R          S              #
#            S               #
#  R                         #
#                            #
#                            #
#                            #
##############################
```

```python starter
# ---------------- the sheep (do not change) ----------------
def sheep(robot):
    ir = robot.ir
    dogs = [n for n in robot.neighbors if n.team == "A" and n.distance < 1.5]
    flock = [n for n in robot.neighbors if n.team == "B"]
    if ir.front < 0.3 or ir.front_left < 0.25 or ir.front_right < 0.25:
        robot.drive(0, 90 if ir.front_left > ir.front_right else -90)
    elif dogs:
        # run away from the dogs
        x = -sum(math.cos(math.radians(d.bearing)) for d in dogs)
        y = -sum(math.sin(math.radians(d.bearing)) for d in dogs)
        away = math.degrees(math.atan2(y, x))
        robot.drive(0.25 if abs(away) < 60 else 0.05, clamp(3 * away, -120, 120))
    elif flock:
        # stay close to the other sheep
        x = mean(s.distance * math.cos(math.radians(s.bearing)) for s in flock)
        y = mean(s.distance * math.sin(math.radians(s.bearing)) for s in flock)
        toward = math.degrees(math.atan2(y, x))
        if math.hypot(x, y) > 0.9:
            robot.drive(0.1 if abs(toward) < 45 else 0, clamp(2 * toward, -60, 60))
        else:
            robot.stop()
    else:
        robot.stop()


# ---------------- the dogs (your code) ----------------
def dog(robot):
    # TODO: find the center of the flock, get behind it, and push it toward the goal.
    robot.stop()


def step(robot):
    if robot.team == "B":
        sheep(robot)
    else:
        dog(robot)
```
