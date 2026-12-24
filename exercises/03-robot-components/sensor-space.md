---
title: Sensors, effectors and actuators
description: drive the robot by hand and explore its sensor space
book: Chapters 3 and 4
time-limit: 900
---

A robot gathers information about itself and its environment with **sensors**, and changes the world with **effectors**, which are moved by **actuators**. In this exercise you will drive the simulated robot by hand and study what it can sense and how it moves.

The simulated robot is modeled on the **iRobot Create**, the robot used in the original workbook: a round robot with two driven wheels, a front bumper split into a left and a right half, and room for add-on sensors.

## Drive the robot

1. Press **▶ Run**.
2. Use the **arrow keys** to drive the robot.
3. Open the **Sensors** tab below the picture and watch how the numbers change as you drive around, bump into walls, and drive over the dark tape.

You do not need to change the code for this exercise, but feel free to read it: it turns key presses into wheel speeds.

## Exercise 1: Sensors and sensor space

1. List each of the robot's sensors. (The [cheat sheet](exercise.html?ex=00-getting-started%2Fcheat-sheet.md) lists them all; this robot uses the bumper, the infrared sensors, the floor sensors and the wheel odometry.)
2. Define the robot's **sensor space**: for each sensor, what does it perceive, and what is the range of possible readings?
3. Now imagine a sonar sensor is added to the robot. What is the new sensor space?

<details>
<summary>Suggested answers</summary>

1. Bumper (left and right halves), six infrared range sensors, three floor sensors, and wheel encoders (odometry). The real Create also has cliff sensors, wheel-drop sensors, a wall sensor, buttons and a battery monitor.
2. Bumper: two on/off values (4 combinations). Each IR sensor: a distance from 0.1 m to 0.8 m. Each floor sensor: dark (1) or light (0). Odometry: an estimated x, y position and heading, which can take any value. The sensor space is *every combination* of all these readings at once — it is very large.
3. It gains one more dimension: a sonar distance from 0.03 m to 4 m. Every old combination can now occur with every sonar reading, so the sensor space gets much bigger.

</details>

## Exercise 2: Effectors and actuators

1. Describe the difference between an effector and an actuator.
2. List the robot's actuators and effectors.
3. How many **degrees of freedom** (DOF) does the robot have? How many of them can it control directly?

<details>
<summary>Suggested answers</summary>

1. An **effector** is the part of the robot that acts on the environment (a wheel, a gripper, a leg). An **actuator** is the mechanism that makes the effector move (a motor, a muscle, a piston).
2. Actuators: two electric motors, one per wheel. Effectors: the two wheels. (The real Create also has a speaker and LEDs.)
3. A robot moving on a flat floor has 3 DOF: its *x* and *y* position and its heading. The robot can directly control only 2 of them (forward speed and turning speed), because its wheels cannot slide sideways. Try driving it exactly one robot-width to the left without moving forward or backward — you will see why. (The holonomic exercise in the Locomotion chapter returns to this.)

</details>

## Think about it

- Which sensors tell the robot about the **world**, and which tell it about **itself**?
- Drive along a wall with the robot almost touching it. Which IR readings change? Could the robot tell the difference between a wall and a pillar using only these sensors?

```map
##################
#                #
#   >      o     #
#                #
#   ======       #
#        =   ##  #
#        =   ##  #
#                #
##################
```

```python starter
# Press Run, and use the arrow keys to drive the robot.
def step(robot):
    speed = 0
    turn = 0
    if robot.keys.up:
        speed = 0.3
    if robot.keys.down:
        speed = -0.2
    if robot.keys.left:
        turn = 90
    if robot.keys.right:
        turn = -90
    robot.drive(speed, turn)

    # Reading the sensors makes them appear in the Sensors tab.
    robot.ir
    robot.floor
    robot.odometry
```
