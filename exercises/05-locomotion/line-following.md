---
title: Path following
description: follow a dark line using floor sensors
book: Chapters 5 and 6 (and light sensors in Chapter 8)
time-limit: 150
sensors: floor, bumper
check: reach-goal 0.35
check: no-collisions
---

Instead of relying on odometry, a robot can follow a path that is marked in the world. In the original workbook, students built a holder for **photoresistors** (light sensors whose resistance changes with brightness) and used them to follow a strip of dark tape on a light floor.

Our robot has three downward-facing floor sensors at its front:

| Sensor | Reads 1 when… |
|---|---|
| `robot.floor.left` | the left sensor is over dark tape |
| `robot.floor.center` | the middle sensor is over dark tape |
| `robot.floor.right` | the right sensor is over dark tape |

The sensors are close together: when the robot is centered on the line, only the **center** sensor sees it.

## Your task

Follow the dark line from the start to the green goal at its end. The robot does **not** know where the goal is — it has to follow the line to get there. Don't bump into anything.

1. Run the starter code. The robot drives straight and leaves the line at the first corner.
2. Add rules for the other sensors: if the **left** sensor sees the line, the line is to the left, so turn left. If the **right** sensor sees it, turn right.
3. What should the robot do when **no** sensor sees the line? (This happens at sharp corners.) Hint: remember, in `robot.memory`, which side the line was seen on last.

## Think about it

- What happens if the robot drives faster? Why?
- What happens with only *one* floor sensor? With two?
- Real photoresistors give a number, not just 0 or 1, and the number changes with the room lighting. How would that make the problem harder?

```map
##################
#                #
# =>=====        #
#       =  ===G= #
#       =  =     #
#       =  =     #
#       ====     #
#                #
##################
```

```python starter
def step(robot):
    f = robot.floor

    if f.center == 1:
        robot.drive(0.15, 0)  # on the line: go straight
    else:
        robot.drive(0.15, 0)  # TODO: what should happen here?

    # TODO: use f.left and f.right to steer back onto the line.
```
