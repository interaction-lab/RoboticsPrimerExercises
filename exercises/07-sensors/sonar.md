---
title: Sonar sensor: calibration and obstacle avoidance
description: convert raw readings, then curve smoothly around obstacles
book: Chapters 8 and 9
time-limit: 120
cell: 0.2
sensors: sonarraw, bumper
check: sonar-calibration 5
check: no-collisions
check: travel 8
---

**Sonar** works like an echo. The sensor sends out a short "chirp" of ultrasound and measures how long it takes for the echo to come back. The longer the time, the farther away the object. The original workbook used the **Devantech SRF05** sonar, which works from about 3 cm to 4 m.

Our robot has three sonars, pointing forward, left and right. The raw reading is the **echo time in microseconds**:

- `robot.sonar_raw.front`, `robot.sonar_raw.left`, `robot.sonar_raw.right`

Sonar has a much longer range and a wider beam than infrared, but it has a weakness: sound bounces off smooth, slanted surfaces like a ball off a wall, and the echo may never come back. This is called **specular reflection**. Watch out for it!

## Part 1: Calibration

Converting an echo time into a distance only needs one number, a **factor**:

> [!EQUATION]
> range = raw value / factor

The original workbook measured the factor like this, and so will you:

1. At the start, the robot's front sonar is exactly **0.33 m** from the wall in front of it.
2. For the first 2 seconds, keep the robot still and **add up** the front readings. Count how many you added.
3. Compute the average, then the factor is `average / 0.33`. Keep it in `robot.memory.factor`.
4. Write a function `sonar_to_meters(robot, raw)` that returns `raw / robot.memory.factor`.

The goal "Your sonar_to_meters() is accurate…" is checked when the run ends.

## Part 2: Obstacle avoidance

Now turn around and explore the room without touching anything. This is like the infrared exercise, but because the sonar sees much farther, you can do better than "stop, turn 90°, go":
**adjust your turning speed** so that the robot keeps moving forward while it curves away from obstacles. Use the left and right sonars to decide which way to turn.

## Think about it

- Why do we average many readings instead of using just one?
- Sound travels at about 343 m/s. The echo travels to the wall *and back*. Use this to work out the factor on paper. Does it match your measurement?
- Drive the robot toward a wall at a shallow angle and watch the front reading. When does specular reflection happen?

```map
###################################
#                                 #
#                                 #
#                                 #
#                            ##   #
#           ##               ##   #
#           ##                    #
#                                 #
#                     ##          #
#                     ##          #
#  <                              #
#                             ##  #
#                             ##  #
#                                 #
#              ##                 #
#              ##          ##     #
#                          ##     #
#                                 #
#                                 #
###################################
```

```python starter
def setup(robot):
    robot.memory.total = 0
    robot.memory.count = 0
    robot.memory.factor = 1


def sonar_to_meters(robot, raw):
    return raw / robot.memory.factor


def step(robot):
    memory = robot.memory  # a shorter name for it
    if robot.time < 2:
        # Part 1: stand still and collect readings.
        robot.stop()
        memory.total = memory.total + robot.sonar_raw.front
        memory.count = memory.count + 1
        # TODO: compute memory.factor from the average reading.
        return

    # Part 2: obstacle avoidance.
    front = sonar_to_meters(robot, robot.sonar_raw.front)
    # TODO: turn around first, then explore without bumping into anything.
    robot.drive(0.2, 0)
```
