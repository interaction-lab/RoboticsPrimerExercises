---
title: Sensors and levels of processing
description: compare simple and complex sensors
book: Chapters 7, 8 and 9
time-limit: 900
---

This exercise has no code to write (the playground on the right is there for you to explore). It is about thinking carefully about the kinds of sensors a robot has.

Some sensors are very simple, like a bump switch: it is either pressed or not. Others, like cameras, produce huge amounts of data that need a lot of **processing** before the robot can use them. Which sensors a robot has depends on its task, how much power and computation it has, and how much weight it can carry.

Press **▶ Run**, use the **arrow keys** to drive the robot, and look at the **Sensors** tab to see what each sensor reports.

## Questions

1. Describe the difference between an **exteroceptive** and a **proprioceptive** sensor.

   <details>
   <summary>Suggested answer</summary>

   An exteroceptive sensor measures something about the outside world (a distance to a wall, light, a color). A proprioceptive sensor measures something about the robot itself (how far its wheels have turned, its battery level, the angle of a joint).

   </details>

2. Make a table of this robot's sensors (bumper, infrared, sonar, laser, camera, light sensors, floor sensors, odometry). For each one, say whether it is exteroceptive or proprioceptive.

   <details>
   <summary>Suggested answer</summary>

   Exteroceptive: bumper, infrared, sonar, laser, camera, light sensors, floor sensors. Proprioceptive: odometry (wheel encoders). Notice that the bumper senses contact with the world, even though it is mounted on the robot.

   </details>

3. Put the sensors in order, from the one that needs the **least** processing to turn its signal into something useful, to the one that needs the **most**.

   <details>
   <summary>Suggested answer</summary>

   One reasonable order: bumper (a switch: on or off) → floor sensors and light sensors (one brightness value each) → infrared (a voltage that must be converted into a distance; see the next exercise) → sonar (an echo time that must be converted, and that can be fooled by slanted walls) → odometry (wheel counts that must be added up over time into a position) → laser (hundreds of distances that must be interpreted together) → camera (millions of pixels; finding a colored blob, a person or a wall in them is a hard problem). Other orders can be defended — the important thing is your reasoning.

   </details>

4. The robot needs to know whether it is about to drive off a staircase. Which kind of sensor would you add, and why?

```map
##################
#                #
#  r      o      #
#        =====L  #
#  >     =       #
#        =    b  #
#        =====   #
#                #
##################
```

```python starter
# Press Run, use the arrow keys to drive the robot, and watch the Sensors tab.
def step(robot):
    speed = 0
    turn = 0
    if robot.keys.up:
        speed = 0.3
    if robot.keys.down:
        speed = -0.3
    if robot.keys.left:
        turn = 90
    if robot.keys.right:
        turn = -90
    robot.drive(speed, turn)

    # Reading sensors makes them show up in the Sensors tab:
    robot.ir, robot.sonar, robot.light, robot.floor, robot.odometry, robot.camera, robot.laser
```
