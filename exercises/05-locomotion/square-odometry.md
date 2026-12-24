---
title: Drive in a square
description: see how odometry drifts as the robot moves
book: Chapters 5 and 6
time-limit: 120
show-odometry: true
sensors: bumper, odometry
check: return-home 0.6 3.5
---

Most mobile robots have motors with **wheel encoders**, which count how far each wheel has turned. From these counts the robot can estimate how far it has driven and how much it has turned. This estimate is called **odometry**, and computing a position from it is called **dead reckoning**.

But wheels slip and are never exactly the size the robot thinks they are, so odometry slowly drifts away from the truth. In this exercise you will see how much.

## Part 1: Drive a square

Write a program that drives the robot around a **square with 1 m sides** and stops where it started.

Use the robot's odometry to decide when to turn and when to stop:

- `robot.odometry.x`, `robot.odometry.y` — how far the robot *thinks* it has moved since the start, in meters.
- `robot.odometry.heading` — which way the robot *thinks* it is facing, in degrees (it starts at 0).

A good way to structure the program is as a list of **legs**: drive 1 m, turn 90°, drive 1 m, turn 90°, … Remember in `robot.memory` which leg you are on, and where the robot was when that leg began.

> [!TIP]
> `step` runs 10 times a second, so you cannot "wait" inside it. Instead, each time `step` runs, check whether the current leg is finished, and if so move on to the next one. `robot.memory.leg` and `robot.memory.leg_start` remember where you are between steps. (The [[00-getting-started/cheat-sheet.md]] explains `robot.memory`.)

On the map, the **blue line** is where the robot really went and the **dashed orange line** is where its odometry thinks it went.

## Part 2: Measure the odometry error

Run your program several times (press **⟲ Restart**, then **▶ Run**). Each run the wheels are slightly different, just like on a real robot.

- When the robot stops, how far is it from where it started? (See the goal's text on the right.)
- How far does odometry *think* it is from the start?
- What are some sources of this error on a real robot?

<details>
<summary>Suggested answer</summary>

The wheels are not exactly the same size (or not the size the program assumes), the wheels slip — especially when speeding up, slowing down and turning — the floor may be uneven, and the encoders only count whole ticks. Small heading errors are the worst: an error of a few degrees in a turn sends every later leg off in the wrong direction, so the position error keeps growing.

</details>

## Part 3: Bonus

- Change your program to drive a **rectangle** (2 m by 1 m).
- Drive a **circle**. (Hint: what happens if you drive forward and turn at the same time, at a constant rate?)
- Drive a **figure-eight**.

## Think about it

- Does driving more slowly make the square more accurate? Try it.
- Why do the errors get worse the longer the robot drives?

```map
############
#          #
#          #
#          #
#          #
#  >       #
#          #
############
```

```python starter
# Drive a 1 m square using odometry.
def setup(robot):
    robot.memory.leg = 0  # which part of the square we are on (0 to 7)
    robot.memory.leg_start = robot.odometry  # odometry reading when this leg began


def step(robot):
    memory = robot.memory  # a shorter name for it
    odo = robot.odometry

    if memory.leg % 2 == 0:
        # An even leg: drive straight.
        robot.drive(0.2, 0)
        # TODO: when the robot has gone 1 m since memory.leg_start, go to the next leg:
        #   memory.leg = memory.leg + 1
        #   memory.leg_start = odo
    else:
        # An odd leg: turn left 90 degrees.
        robot.drive(0, 45)
        # TODO: when the heading has changed by 90 degrees, go to the next leg.
        # wrap_angle(odo.heading - memory.leg_start.heading) gives the change in degrees.

    # TODO: after 8 legs (4 sides and 4 turns), stop.
```
