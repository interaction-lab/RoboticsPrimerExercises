---
title: Teleoperation
description: drive by hand, with and without a map
book: Chapters 5 and 6 (teleoperation is introduced in Chapter 2)
time-limit: 180
check: reach-goal 0.35
check: max-collisions 3
---

In **teleoperation** a human controls the robot from a distance, so all the "intelligence" comes from the person. It sounds easy. This exercise shows why it is not.

The keyboard is available to your code as `robot.keys`: for example `robot.keys.up` is `True` while the up-arrow key is held down. The keys you can use are `up`, `down`, `left`, `right`, `space`, `w`, `a`, `s` and `d`.

## Part 1: Write the remote control

The starter code only drives forward. Finish it so that:

- **up** drives forward and **down** drives backward,
- **left** and **right** turn the robot in place (or while driving — your choice),
- with no keys pressed, the robot stops.

Press **▶ Run**, and use the **arrow keys** to drive the robot through the maze to the green goal. Try not to bump into the walls (three bumps are allowed).

## Part 2: Drive without seeing the map

Real teleoperators usually cannot see the robot from above. They only see what the robot's sensors report. Check **Robot's-eye view** under the picture: now you only see what the robot's laser sees. Drive through the maze again. How does it feel? How much longer does it take?

## Part 3: Add a time delay

Signals to a faraway robot take time to arrive. A robot on Mars receives commands many minutes after they are sent! Change your code so that the robot obeys the keys **one second late**.

*Hint:* keep a list of the last commands. Each step, add the newest command to the end with `commands.append(...)`, and when the list is longer than 10 entries (10 steps = 1 second), take the oldest one out with `commands.pop(0)` and use it.

## Think about it

- Which was hardest: the delay, the robot's-eye view, or both together?
- What could you add to the robot (sensors, or simple automatic behaviors) to make the teleoperator's job easier? This idea is called *shared control* or *supervised autonomy*.

```map
##################
#>   #           #
#    #   ####    #
#    #   #       #
#    #   #   #####
#        #     G #
#        #       #
##################
```

```python starter
# Press Run, and use the arrow keys to drive the robot.
def step(robot):
    speed = 0
    turn = 0

    if robot.keys.up:
        speed = 0.3
    # TODO: down should drive backward.
    # TODO: left and right should turn (positive turn = left).

    robot.drive(speed, turn)
```
