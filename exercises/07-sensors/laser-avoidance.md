---
title: Laser range finder: obstacle avoidance
description: steer smoothly through a cluttered room
book: Chapters 8 and 9
time-limit: 120
sensors: laser, bumper
check: no-collisions
check: travel 12
---

A **laser range finder** sweeps a laser beam across the scene and measures the distance to whatever the beam hits, in many directions. Compared with sonar and infrared it is far more precise, has a much longer range, does not suffer from specular reflection, and sees a wide field of view. That is why lasers are so popular in research — even though they are expensive, heavy and power-hungry. In the original workbook the laser (a SICK LMS 200) was also simulated, because it was too heavy and costly for the Create!

Our robot's laser covers **180 degrees** in front of it, one reading per degree:

| | |
|---|---|
| `robot.laser` | a list of 181 distances in meters (up to 8 m) |
| `robot.laser[0]` | pointing straight to the robot's **right** (−90°) |
| `robot.laser[90]` | pointing **straight ahead** |
| `robot.laser[180]` | pointing straight to the **left** (+90°) |

So `robot.laser[i]` looks in the direction `i - 90` degrees.

## Your task

Drive around the cluttered room — at least 12 m — without touching anything. Instead of stopping and turning, the robot should **smoothly change direction** before it reaches an obstacle.

Ideas:

- Look at a slice of readings in front of the robot (say from index 60 to 120) and find the smallest one. If it is small, slow down.
- Find the direction with the **most free space** and steer toward it.
- Or push away from close obstacles: obstacles on the left push the robot to the right, and the other way around.

`min(list)` gives the smallest number in a list, and `list[a:b]` gives the items from index `a` up to (not including) `b`.

## Think about it

- With 181 readings, the robot has a lot more information than with one IR sensor. What new problems does that create?
- Can your robot get trapped in a corner or a dead end? How would you get it out?

```map
######################
#                    #
#  >     o      o    #
#                    #
#     o      o       #
#           ###   o  #
#   o       ###      #
#       o         o  #
#                    #
#  o     o    o      #
#                    #
######################
```

```python starter
def step(robot):
    ahead = robot.laser[60:121]  # readings from -30 to +30 degrees
    closest = min(ahead)

    # TODO: slow down and steer away smoothly before hitting things.
    robot.drive(0.3, 0)
```
