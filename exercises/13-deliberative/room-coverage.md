---
title: Room coverage
description: use a robot vacuum to clean the whole floor
book: Chapters 15 and 19 (hybrid control, navigation — coverage)
time-limit: 420
sensors: bumper, ir, odometry
check: coverage 0.6
---

A robot vacuum cleaner does not need to go *to* anywhere — it needs to go **everywhere**. This is called **coverage**: making sure the robot's body passes over every part of the floor. Coverage is one of the few navigation tasks that robots really do in millions of homes.

Every bit of floor the robot has driven over turns blue on the map. The **Stats** tab shows the percentage covered.

## The robot

This robot is like a simple vacuum cleaner: it has **no map** and **no GPS**. It has:

- bumpers: `robot.bumper.left`, `robot.bumper.right`
- infrared range sensors: `robot.ir.front`, `robot.ir.front_left`, `robot.ir.front_right`, `robot.ir.left`, `robot.ir.right` (0.1 to 0.8 m)
- odometry: `robot.odometry` (which drifts)

Bumping into furniture is allowed here — vacuum cleaners do it all the time.

## Your task

Clean at least **60%** of the floor within 7 minutes. Here are three classic strategies. Try at least two and compare them!

1. **Random bounce.** Drive straight. When you bump into something (or the IR sees something close), back up a little, turn by a *random* angle, and drive straight again. Surprisingly simple, and surprisingly good. Early robot vacuums worked like this.
2. **Spiral.** Drive in a circle that slowly gets bigger: keep the speed fixed and slowly decrease the turning rate. When you hit something, switch to random bounce for a while, then start a new spiral.
3. **Back and forth** (also called *boustrophedon*, "the way an ox plows a field"). Drive straight to a wall, shift sideways by one robot width, and drive back. This needs good odometry to stay parallel — try it and see what goes wrong.

Remember: `step` runs 10 times per second, so "back up for 1 second" means "back up for the next 10 steps". Use `robot.memory` to remember what you are doing:

```python
robot.memory.mode = "forward"
robot.memory.mode_until = 0   # time when the current maneuver ends
```

## Think about it

- Watch the blue area grow. Why does random bounce get slower and slower at finding new floor?
- Which strategy leaves gaps near walls and in corners? Which one is best for a room full of chair legs?
- Modern vacuums build a map of your home. What would a map let them do better? (This is *hybrid* control: planning with a map plus reacting to bumps.)

```map
##################
#                #
#     o          #
#                #
#          o     #
#                #
#  >             #
#                #
##################
```

```python starter
def setup(robot):
    robot.memory.mode = "forward"
    robot.memory.mode_until = 0


def step(robot):
    # This only drives straight. Add bump handling and a coverage strategy!
    if robot.memory.mode == "forward":
        robot.drive(0.3, 0)
    # TODO: when robot.bumper.left or robot.bumper.right is pressed,
    #   set robot.memory.mode to "backup" for a short time, then "turn" by a random
    #   amount, then go back to "forward".
```
