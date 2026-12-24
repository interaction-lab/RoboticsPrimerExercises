---
title: Camera and sonar: person following
description: follow a moving person at a safe distance
book: Chapters 8 and 9
time-limit: 120
sensors: camera, sonar, bumper
person-color: green
mover-speed: 0.22
check: follow-target 0.6 1.6 0.7 8
check: no-collisions
---

Following a person is surprisingly hard. A laser or a stereo camera could find a person's legs, but the original workbook kept things simpler: the person carries a **colored marker** that the camera can track, and a **sonar** measures how far away they are. The two sensors work together:

- the **camera** tells the robot which **direction** the person is in (`robot.camera.blobs`, see the previous exercise),
- the **front sonar** tells the robot how **far** away the person is (`robot.sonar.front`, in meters).

## Your task

Follow the person with the **green** marker as they walk around the room. Stay between 0.6 m and 1.6 m from them (center to center) for most of the run, and never bump into them or anything else.

Tackle the problem in steps, as the original workbook suggests:

1. Make sure the robot reliably detects the green marker (log it).
2. Turn the robot so that it keeps the marker in the center of the picture — you did this in the previous exercise.
3. Use the sonar to decide whether to drive **forward** (the person is far) or **stop** or even **back up** (the person is too close).
4. Put it all together.

*Hint:* the sonar only measures distance straight ahead, so its reading is only about the person when the robot is facing them.

## Think about it

- What should the robot do when the person walks out of view?
- What would happen if someone else in the room also carried a green marker?
- Real person-following robots (shopping carts, luggage, camera robots) use more sensors than this. Which ones, and why?

```map
####################
#                  #
#  1           2   #
#                  #
#     P            #
#     >            #
#                  #
#  4           3   #
#                  #
####################
```

```python starter
def step(robot):
    marker = None
    for b in robot.camera.blobs:
        if b.color == "green":
            marker = b

    if marker is not None:
        print("marker x", marker.x, "sonar", robot.sonar.front)

    # TODO: turn toward the marker, and use the sonar to keep a good distance.
    robot.stop()
```
