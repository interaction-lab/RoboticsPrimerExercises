---
title: Homing
description: steer the robot toward a light beacon
book: Chapters 5, 6 and 8
time-limit: 90
sensors: light, bumper
check: reach-light 0.6
check: no-collisions
---

In **homing**, a robot moves toward a beacon that it can easily sense, and stops just before it. Unlike path following, there is no fixed path: the robot simply keeps heading toward the beacon. Many animals home this way, toward light, smell or sound.

In the original workbook the beacon was a lamp and the robot had two photoresistors. Our robot has two **light sensors**, one pointing 40° to the left and one pointing 40° to the right:

- `robot.light.left` — brightness seen by the left sensor
- `robot.light.right` — brightness seen by the right sensor

The readings get bigger when the robot is closer to the light and when a sensor points more directly at it. In the dark they are close to 0.5.

The robot starts facing a **random** direction each time you run it.

## Your task

Drive to the light (the yellow glow) and stop close to it, without bumping into anything.

1. Run the starter code and watch the **Sensors** tab. Turn the robot by hand in your head: which sensor reads more when the light is on the robot's left?
2. Steer toward the brighter side. A smooth way to do this is to turn by an amount **proportional** to the difference `left - right`.
3. What if the robot is facing away from the light, so both sensors read almost nothing? Make it turn in place until it sees the light.
4. Stop when the light is very bright (you are close).

## Think about it

- What happens if you steer *away* from the brighter side? (You will meet this idea again in the Braitenberg vehicles exercise.)
- What would happen with two lights in the room?
- Can the robot tell how *far* the light is, or only which *direction*?

```map
################
#              #
#   R          #
#              #
#              #
#          L   #
#              #
################
```

```python starter
def step(robot):
    left = robot.light.left
    right = robot.light.right
    print("left", left, "right", right)

    # TODO: steer toward the brighter side, and stop when close.
    robot.drive(0.2, 0)
```
