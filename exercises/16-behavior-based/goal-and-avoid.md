---
title: Go to a goal while avoiding obstacles
description: select behaviors based on their priority
book: Chapters 16–17 (Behavior-Based Control, Behavior Coordination)
time-limit: 120
sensors: bumper, ir, goal
check: reach-goal 0.35
check: no-collisions
---

In the reactive-control exercise you wrote one big set of if-then rules. **Behavior-based control** organizes a controller differently: as a collection of separate **behaviors**, each responsible for one part of the job. Each behavior looks at the sensors and *requests* an action. An **arbiter** then decides which requests win.

This time the robot has a task: drive to the green goal on the other side of the room, while never touching any obstacle on the way.

## Requests and priorities

Instead of `robot.drive`, each behavior calls

```python
robot.request(speed, turn, priority, "name")
```

- Use `None` for `speed` or `turn` if the behavior has no opinion about it.
- The **lowest priority number wins**, separately for speed and for turn. So a safety behavior that uses priority −5 beats a goal behavior with priority 0.
- A behavior that has nothing to say simply makes no request.

The **Sensors** tab shows which behavior won each step ("winning behavior").

## The behaviors

The starter code contains three behavior functions. One works already; you write the other two.

1. **Goal direction** (done): drive forward and turn toward the goal. `robot.goal.bearing` is the angle to the goal (positive = to the left). Priority 0.
2. **Linear safety**: the robot must never drive into something in front of it. When `robot.ir.front` is closer than a safety distance, request speed 0. (Extra touch: slow down as the obstacle gets closer.) Priority −5.
3. **Angular safety**: when there is an obstacle ahead, turn toward the side — left or right — whose obstacles are farthest away. Priority −5.

Call all three behaviors from `step`. The arbiter does the rest.

## Think about it

- Why should the safety behaviors have a better (lower) priority than the goal behavior?
- Could the robot get stuck forever? Try moving obstacles around in your head. What shape of obstacle would trap it?
- How is this different from writing one big `if` / `elif` / `else` chain? What is easier to change or reuse?

```map
####################
#                  #
#               G  #
#    o     #       #
#          #  o    #
# >    o   #       #
#              o   #
#    o        #    #
#             #    #
#                  #
####################
```

```python starter
def goal_direction(robot):
    turn = clamp(2 * robot.goal.bearing, -90, 90)
    robot.request(0.3, turn, 0, "goal direction")


def linear_safety(robot):
    # TODO: if something is close in front, request a speed of 0 with priority -5
    pass


def angular_safety(robot):
    # TODO: if something is ahead, turn toward the more open side (priority -5)
    pass


def step(robot):
    goal_direction(robot)
    linear_safety(robot)
    angular_safety(robot)
```
