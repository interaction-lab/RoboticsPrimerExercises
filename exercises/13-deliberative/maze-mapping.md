---
title: Building a map
description: make an occupancy grid using a laser
book: Chapter 19 (navigation and mapping)
time-limit: 300
sensors: laser, gps, bumper
check: map-quality 0.7 0.9
check: no-collisions
---

Navigation is not only about planning paths on a map somebody gave you. Often the robot has to **make the map itself**. In this exercise the robot drives around an unknown building and builds an **occupancy grid**: a map made of small squares (10 cm × 10 cm), each marked *free*, *occupied*, or *unknown*.

## Localization and mapping

Making a map is tricky when the robot is not sure where it is: wheels slip, so odometry drifts (remember the square exercise?). Real robots solve both problems at the same time — this is called **SLAM** (Simultaneous Localization And Mapping). To keep things simple, here the robot knows its true position (`robot.position`), so we can focus on the mapping part.

## The two parts of mapping

1. **Mapping.** For each laser beam: if the beam hit something, the square where it hit is **occupied**. Every square *between* the robot and the hit point must be **free** — otherwise the beam could not have passed through it.
2. **Exploration.** The robot must move around so that it sees the whole building. Exploration code that follows the right-hand wall is already written for you.

## Your task

Fill in `update_map(robot)`:

- The laser beam with index `i` points at angle `i - 90` degrees relative to the robot (so `robot.laser[90]` points straight ahead).
- The direction of the beam on the map is `robot.position.heading + (i - 90)` degrees.
- A point at distance `d` along a beam is at
  `x = robot.position.x + d * math.cos(math.radians(direction))` and
  `y = robot.position.y + d * math.sin(math.radians(direction))`.
- Walk along the beam in small steps (for example every 0.05 m) and call `occupancy.set_free(x, y)`.
- If the beam hit something (range less than 8 m, the laser's maximum), call `occupancy.set_occupied(x, y)` at the end point.

You do not need to use all 181 beams every step — every 5th beam is plenty. Your map appears on the picture as you build it: green is free, dark red is occupied.

## Think about it

- Try adding noise to the position you use (for example `robot.position.x + random.uniform(-0.1, 0.1)`). What happens to the map? This is why SLAM is needed.
- The exploration code follows walls. Which parts of a building would a wall-follower never visit? Can you think of a better exploration strategy? (One idea from the original workbook: keep a list of free squares next to *unknown* squares — called **frontiers** — and drive to the closest one.)
- A grid with 10 cm squares for a 100 m × 100 m building needs one million squares. What could you do to save memory?

```map
#######################
#      #              #
#      #     o        #
#                     #
#                     #
#      ####   #########
#      #              #
#                     #
#                o    #
#>     #              #
#######################
```

```python starter
def setup(robot):
    robot.memory.turning = 0  # 0 = driving straight, otherwise the turn speed we are using


def step(robot):
    update_map(robot)
    explore(robot)


# ---------- Your code: mapping ----------
def update_map(robot):
    p = robot.position
    for i in range(0, 181, 5):
        reading = robot.laser[i]
        direction = p.heading + (i - 90)
        # TODO: mark the squares along the beam as free,
        #       and the end of the beam as occupied (if it hit something).


# ---------- Provided: exploration by wandering and turning away from walls ----------
def explore(robot):
    front = min(robot.laser[50:131])  # closest thing ahead (-40 to +40 degrees)
    if robot.memory.turning != 0:
        robot.drive(0, robot.memory.turning)  # keep turning ...
        if front > 1.2 and random.random() < 0.15:
            robot.memory.turning = 0  # ... until the way is clear
    elif front < 0.5:
        robot.memory.turning = random.choice([70, -70])  # blocked: pick a random way to turn
        robot.drive(0, robot.memory.turning)
    else:
        robot.drive(0.3, 0)  # drive straight
```
