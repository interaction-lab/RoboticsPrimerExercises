---
title: Predator and prey
description: catch a robot that tried to escape
book: Chapter 20 (Group Robotics)
time-limit: 120
sensors: camera, neighbors, ir, bumper
check: catch 0.45
---

Robots do not always cooperate. In this exercise one robot — the **predator** (red, team `"A"`) — tries to catch another — the **prey** (blue, team `"B"`) — which tries to escape.

This exercise works best with two people or two teams: one programs the predator, the other the prey. Then play several rounds. After each round, each side improves its robot to beat the other's latest strategy. This kind of "arms race" is how many animal behaviors evolved.

## Rules of the game

- Both robots run the same program; use `robot.team` to tell them apart (`"A"` = predator, `"B"` = prey).
- **The prey is slower**: it may drive at most **0.3 m/s**. The predator may use the full 0.5 m/s.
- The predator wins when it gets within 0.45 m of the prey (center to center — that's almost touching).
- The prey wins if it is not caught within two minutes.

## Sensors

- `robot.camera.blobs`: the predator looks **red** and the prey **blue** to the camera (`x` from −1 at the left to +1 at the right of the picture; `size` bigger when closer).
- `robot.neighbors`: an all-around sensor: the `team`, `distance` and `bearing` of the other robot when it is within 3 m.
- `robot.ir` and `robot.bumper` for walls and pillars.

## Your task

The starter code already contains a simple prey that runs away from the predator. Write the predator, so that it catches the prey. Then, if you are working with someone else, swap roles and improve the prey!

Ideas for the predator: turn in place until you see a blue blob, then drive straight at it at full speed. What if you lose sight of it? What if it hides behind a pillar?

## Think about it

- What strategies did each side try? Which worked best?
- Can a slower prey escape a faster predator forever in a closed room? What helps it?
- Many animals use tricks such as sudden turns ("juking"). Could your prey do that? Could your predator predict where the prey is going instead of chasing where it is?

```map
######################
#                    #
#  >                 #
#                    #
#      o       o     #
#                    #
#          o      S  #
#                    #
#     o         o    #
#                    #
######################
```

```python starter
def predator(robot):
    # TODO: find the blue prey with robot.camera.blobs and chase it.
    robot.drive(0, 45)


def prey(robot):
    ir = robot.ir
    hunters = [n for n in robot.neighbors if n.team == "A"]
    if ir.front < 0.4 or ir.front_left < 0.3 or ir.front_right < 0.3:
        robot.drive(0, 90 if ir.front_left > ir.front_right else -90)  # obstacle ahead: turn
    elif hunters and hunters[0].distance < 2:
        # run away: turn so the hunter is behind us (bearing near 180)
        bearing = hunters[0].bearing
        turn = -90 if bearing > 0 else 90
        robot.drive(0.3, 0 if abs(bearing) > 150 else turn)
    else:
        robot.drive(0.15, 0)  # wander


def step(robot):
    if robot.team == "A":
        predator(robot)
    else:
        prey(robot)
```
