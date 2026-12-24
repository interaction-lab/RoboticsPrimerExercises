---
title: Topological path planning
description: plan a path using a graph of important locations
book: Chapters 13 and 19 (deliberative control, navigation)
time-limit: 150
sensors: gps, goal, grid
check: reach-goal 0.3
check: no-collisions
---

In the last exercise the map was a detailed grid of cells. People rarely give directions that way! Instead we say *"go to the corner shop, turn left, walk to the post office"*. That is a **topological map**: a list of **places** (landmarks) and which places are directly connected by a **road**.

On the map on the right, the purple letters **A**–**F** are places, and the dashed purple lines are the roads between them. The goal **G** is a place too. Driving straight along a road never hits a wall.

## What the robot knows

| | |
|---|---|
| `robot.places` | the position of every place, e.g. `robot.places["A"]` has an `x` and a `y` |
| `robot.graph` | which places are connected, e.g. `robot.graph["A"]` is `["B", "D"]` |
| `robot.position` | where the robot is now |

The robot starts right next to place **A**.

## Your task

1. Write `plan_route(graph, start, goal)`. It should return a list of place names, like `["A", "B", "E", "G"]`. Use **breadth-first search** again — it works on any graph, not just grids! The only difference is that the neighbors of a place come from `graph[place]` instead of up/down/left/right.
2. Drive from place to place along the route. A working `drive_to()` function (turn – go – turn) is provided for you.

## Think about it

- The route with the **fewest places** is not always the **shortest distance**. Look at the roads: can you find a case where BFS picks a longer drive? How could you fix this? (Look up *Dijkstra's algorithm*: it stores the length of each road.)
- A topological map is much smaller than a grid map. What information does it leave out?
- How could a real robot recognize that it has arrived at a place, without GPS?

```map
#################
#               #
#>A     B     C #
#               #
######## ##### ##
######## ##### ##
#               #
# D     E     F #
#               #
## ##############
## ##############
# G             #
#################
```

```graph
A - B - C
B - E
C - F
D - E - F
D - G
```

```python starter
def setup(robot):
    robot.memory.next_place = 0  # index of the place we are driving to
    robot.memory.route = plan_route(robot.graph, "A", "G")
    print("route:", " -> ".join(robot.memory.route))
    show_path([robot.places[name] for name in robot.memory.route])


# Return a list of place names from start to goal, e.g. ["A", "B", "E", "G"].
def plan_route(graph, start, goal):
    # TODO: breadth-first search over the graph.
    #   The neighbors of a place p are graph[p] (a list of names).
    #   Remember where you came from, then backtrack from goal.
    return [start]


def step(robot):
    if robot.memory.next_place >= len(robot.memory.route):
        robot.stop()
        return
    arrived = drive_to(robot, robot.places[robot.memory.route[robot.memory.next_place]])
    if arrived:
        print("reached", robot.memory.route[robot.memory.next_place])
        robot.memory.next_place = robot.memory.next_place + 1


# Turn - go - turn. Returns True when the robot is at the target.
def drive_to(robot, target):
    p = robot.position
    if distance(p, target) < 0.1:
        robot.stop()
        return True
    turn = wrap_angle(angle_to(p, target) - p.heading)
    if abs(turn) > 10:
        robot.drive(0, clamp(turn * 3, -90, 90))
    else:
        robot.drive(0.3, turn * 2)
    return False
```
