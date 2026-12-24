---
title: Laser range finder: follow another robot
description: find the leader by its reflective tape and keep your distance
book: Chapters 8, 9 and 20
time-limit: 120
sensors: laser, bumper
mover-speed: 0.2
check: follow-target 0.45 1.3 0.75 8
check: no-collisions
---

When robots work in a team, each robot needs to know where its teammates are. A neat trick from the original workbook: put **reflective tape** on every robot. A laser not only measures distance, it also measures how strongly the beam was reflected (its **intensity**). Reflective tape sends the beam back almost perfectly, so teammates are easy to pick out.

The silver robot with the white ring is the **leader**. It is wrapped in reflective tape and drives around the room on its own. Your robot has the laser from the previous exercise, plus:

- `robot.laser_intensity` — a list of 181 numbers, the same directions as `robot.laser`. A value is `1` where that beam hit the leader's reflective tape, and `0` everywhere else.

## Your task

Follow the leader. Stay between **0.45 m and 1.3 m** from it (measured center to center) for most of the run, and never bump into anything — including the leader!

1. Find the indices where `robot.laser_intensity[i] == 1`. The middle of them tells you the **direction** of the leader (remember: index `i` means angle `i - 90`).
2. `robot.laser` at those indices tells you the **distance** to the leader.
3. Turn toward the leader, and set your speed according to how far away it is: drive faster when it is far away, slow down and stop when it is close.
4. What should the robot do when it cannot see the leader at all?

## Think about it

- You have just written a **feedback controller** — the next chapter is all about these.
- What happens if the leader disappears behind the pillar?
- In the original exercise, a person drove the leader with a joystick. How would you make the follower robust to a leader that suddenly turns or stops?

```map
##################
#                #
#  1          2  #
#                #
#  K      o      #
#  >             #
#  4          3  #
#                #
##################
```

```python starter
def step(robot):
    seen = []  # indices where the leader's tape was detected
    for i in range(181):
        if robot.laser_intensity[i] == 1:
            seen.append(i)

    if len(seen) == 0:
        robot.stop()  # TODO: search for the leader
        return

    # TODO: work out the angle and distance to the leader, then follow it.
    robot.stop()
```
