---
title: Path planning on a grid map
description: plan with breadth-first search, then follow the plan
book: Chapters 13 and 19 (deliberative control, navigation)
time-limit: 180
sensors: gps, goal, grid
check: reach-goal 0.3
check: no-collisions
---

A **deliberative** robot *thinks before it acts*: it uses a map to plan a whole route to the goal, and only then starts driving. In this exercise the robot is given a map of a maze (an **occupancy grid**), plans a path through it, and then follows that path.

This exercise combines two parts:

1. **Planning** — find a list of grid cells that leads from the robot's cell to the goal's cell.
2. **Executing the plan** — drive from cell center to cell center using a simple *turn – go – turn* controller.

## What the robot knows

| | |
|---|---|
| `robot.grid` | the map, a list of strings. `robot.grid[row][col]` is `'#'` (wall) or `'.'` (open). Row 0 is the **top** row. |
| `robot.position` | `x`, `y` and `heading` — where the robot is right now (like GPS) |
| `robot.goal` | `x`, `y`, `distance` and `bearing` — where the goal is |
| `robot.cell_of(x, y)` | which `(row, col)` cell a position is in |
| `robot.cell_center(row, col)` | the `(x, y)` center of a cell |

## Part 1: plan with breadth-first search

**Breadth-first search (BFS)** explores the map like a ripple spreading out in a pond: first all cells one step from the start, then all cells two steps away, and so on. The first time the ripple reaches the goal, it has found a shortest path.

```text
queue  = [start]
came_from[start] = "nothing"
while the queue is not empty:
    cell = take the first cell out of the queue
    if cell is the goal: stop
    for each neighbor (up, down, left, right) of cell:
        if the neighbor is open and we have not seen it before:
            came_from[neighbor] = cell
            add the neighbor to the end of the queue
```

To get the path, start at the goal and follow `came_from` backward to the start (this is called **backtracking**), then reverse the list.

Fill in `plan_path()` in the starter code. When it works, `show_path()` draws your plan on the map as a dotted purple line, even before the robot moves.

## Part 2: turn – go – turn

Now follow the plan one cell at a time. For the next cell center on the path:

- If you are close to it (within about 0.1 m), move on to the next cell.
- Otherwise, if the robot is not pointing at it (more than about 10°), **turn** in place toward it.
- Otherwise, **drive** forward (you can still steer a little).

`angle_to(robot.position, target)` gives the direction to the target, and `wrap_angle(direction - robot.position.heading)` tells you how far to turn (positive = turn left).

## Think about it

- BFS finds a path with the fewest cells. Is that always the fastest path for a real robot? (Think about how many turns it makes.)
- Depth-first search uses a *stack* instead of a *queue*. Try it: is its path still the shortest?
- What would happen if the map was wrong — for example if someone moved a box into the corridor? (You will deal with this in the *Hybrid Control* exercise.)
- This exercise follows Tom Groechel's Unity version of the workbook (manual and autonomous path planning).

```map
###############
#>  #     #   #
# # # ### # # #
# #   #     # #
# ##### ##### #
#     #     # #
### # # ### # #
#   #   #   #G#
###############
```

```python starter
def setup(robot):
    robot.memory.next_cell = 0  # index of the cell we are driving to
    start = robot.cell_of(robot.position)
    goal = robot.cell_of(robot.goal)
    robot.memory.path = plan_path(robot.grid, start, goal)
    print("planned", len(robot.memory.path), "cells")
    show_path([robot.cell_center(cell) for cell in robot.memory.path])


# Return a list of cells [(row, col), ...] from start to goal.
def plan_path(grid, start, goal):
    came_from = {start: None}
    queue = [start]

    # TODO 1: breadth-first search.
    #   Take cells out of the front of the queue (queue.pop(0)),
    #   look at the 4 neighbors, and add open, unseen ones to the queue.
    #   A cell is open if grid[row][col] == "."

    # TODO 2: backtrack from the goal to the start using came_from,
    #   then reverse the list.
    return [start]


def step(robot):
    if robot.memory.next_cell >= len(robot.memory.path):
        robot.stop()
        return
    target = robot.cell_center(robot.memory.path[robot.memory.next_cell])

    # TODO 3: turn - go - turn toward target.
    #   When the robot is close to target, add 1 to robot.memory.next_cell.
    robot.stop()
```
