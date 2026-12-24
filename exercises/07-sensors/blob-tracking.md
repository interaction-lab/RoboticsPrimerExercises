---
title: Camera: color blob tracking
description: turn to keep a colored target in the center of the picture
book: Chapters 8 and 9
time-limit: 90
sensors: camera, bumper
person-color: green
mover-speed: 0.3
check: face-target 15 0.7 3
---

Cameras give a robot a huge amount of information — color, texture, movement, and even 3D shape with two cameras — but getting that information out of the pixels takes a lot of computation. The original workbook used the **CMU Cam 2**, a small camera that does one kind of processing in hardware: it finds **color blobs**, regions of the image with a chosen color, and reports where they are.

Our robot's camera works the same way. It looks straight ahead with a 60° field of view and reports every colored thing it can see:

```python
robot.camera.blobs   # for example: [Blob(color="green", x=-0.4, size=0.12), Blob(color="red", x=0.7, size=0.03)]
robot.camera.blobs[0].color   # the color of the first blob
```

- `color` — `"red"`, `"green"`, `"blue"` or `"yellow"`.
- `x` — where the blob is in the picture: **−1 at the left edge, 0 in the center, +1 at the right edge**.
- `size` — how much of the picture's width the blob fills (bigger when it is closer).

The blobs are sorted with the biggest first.

## Part 1: Blob detection

Run the starter code and watch the **Console** and **Sensors** tabs. A person carrying a **green** marker walks around the robot. There are also some colored posts in the room. Which numbers change as the person moves?

## Part 2: Lights and colors (questions)

On a real robot, color tracking is fussy. The original workbook asked students to hold squares of colored paper in front of the camera under different lighting.

- Why must the tracked color be one that does not appear elsewhere in the room?
- How might dim light or bright sunlight change the colors the camera sees?

<details>
<summary>Suggested answer</summary>

If the color appears in the background, the camera reports blobs there too, and the robot may follow the wrong thing. Lighting changes the measured color of everything: in dim light colors become dark and noisy and hard to tell apart; in sunlight they become washed out, and shiny surfaces reflect white glare. Bright, saturated colors that are rare in the environment (like fluorescent pink or green) usually work best.

</details>

## Part 3: Color tracking

Write a controller that **turns the robot in place** so that it keeps facing the green marker. The goal is met if the person is within 15° of straight ahead for most of the run.

- Find the green blob in the list (ignore the other colors).
- If it is to the right of center (`x > 0`), turn right; if it is to the left, turn left. Turning by an amount proportional to `x` gives smooth tracking.
- If the marker leaves the picture, turn toward the side where you saw it last.

## Think about it

- What happens if you turn too slowly? Too quickly?
- The camera tells you the *direction* to the blob. Can it tell you the *distance*? (Look at `size`.)

```map
##################
#                #
#  r    1   2    #
#                #
#    8       3   #
#        >       #
#    7  P    4   #
#                #
#  b    6   5  y #
#                #
##################
```

```python starter
def step(robot):
    for b in robot.camera.blobs:
        print(b.color, "x =", b.x, "size =", b.size)

    # TODO: find the green blob and turn to keep it in the center.
    robot.stop()
```
