---
title: Plan, then react
description: follow a plan through a maze while avoiding surprise obstacles
book: Chapter 15 (hybrid control)
time-limit: 240
sensors: gps, goal, grid, ir, bumper
check: reach-goal 0.3
check: max-collisions 2
---

A **deliberative** planner is smart but slow, and it is only as good as its map. A **reactive** controller is fast but short-sighted. **Hybrid control** combines the two: a planner makes the big plan, and a reactive layer watches the sensors and deals with surprises. When the surprise is big enough, the reactive layer asks the planner to **replan**.

In this maze, the robot's map (`robot.grid`) is out of date: someone has put **boxes (brown, with dashed outlines) in some corridors**. They are not on the map. The shortest planned path runs straight into one.

## What is provided

The starter code already contains the two pieces you wrote in [[13-deliberative/grid-path-planning.md]]:

- `plan_path(grid, start, goal)` — breadth-first search, and
- a turn – go – turn controller that follows the path.

Run it: the robot plans a path, drives into a box, and gets stuck.

## Your task

Add the **reactive layer** and **replanning**:

1. While driving forward, watch `robot.ir.front` (range in meters from the front of the robot).
2. If something is close (say under 0.4 m), work out which grid cell it is in. The obstacle is `robot.ir.front + 0.17` meters ahead of the robot's center (0.17 m is the robot's radius). Add about 0.1 m more, so the point you check is safely *inside* the obstacle rather than on its edge.
3. If the map says that cell is open (`"."`), the map is wrong! Mark the cell as blocked in your own copy of the map (`my_grid`), and call `replan(robot)`.
4. If the map already shows a wall there, everything is as expected — carry on.

Strings in Python cannot be changed one letter at a time, so `my_grid` is stored as a list of lists of characters. `my_grid[row][col] = "#"` works.

## Think about it

- Your planner now *learns* about the world as it drives. What would happen if the box was removed again later?
- Replanning every step would also work, but would cost a lot of computation on a big map. When is it worth replanning?
- What if a *person* walked in front of the robot for a moment? Should the robot mark that cell as blocked forever? How could the reactive layer tell a person from a box?

```map
#################
#>    #   x     #
# ### # ### ### #
# #       #   # #
# # ##### # # # #
#   #   x   #  G#
#################
```

```python starter
def setup(robot):
    robot.memory.my_grid = [list(row) for row in robot.grid]
    replan(robot)


def replan(robot):
    start = robot.cell_of(robot.position)
    goal = robot.cell_of(robot.goal)
    robot.memory.path = plan_path(robot.memory.my_grid, start, goal)
    robot.memory.next_cell = 0
    show_path([robot.cell_center(cell) for cell in robot.memory.path])
    print("new plan with", len(robot.memory.path), "cells")


def step(robot):
    memory = robot.memory  # a shorter name for it
    if memory.next_cell >= len(memory.path):
        robot.stop()
        return
    p = robot.position
    target = robot.cell_center(memory.path[memory.next_cell])
    if distance(p, target) < 0.1:
        memory.next_cell = memory.next_cell + 1
        return
    turn = wrap_angle(angle_to(p, target) - p.heading)
    if abs(turn) > 10:
        robot.drive(0, clamp(turn * 3, -90, 90))  # turn toward the next cell
    else:
        # TODO: the reactive layer. Is there something close in front of us
        #   that is not on the map? If so, mark its cell in memory.my_grid and replan.
        robot.drive(0.25, turn * 2)  # go


# Breadth-first search (from the grid planning exercise).
def plan_path(grid, start, goal):
    came_from = {start: None}
    queue = [start]
    while queue:
        cell = queue.pop(0)
        if cell == goal:
            break
        row, col = cell
        for neighbor in [(row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)]:
            r, c = neighbor
            if grid[r][c] == "." and neighbor not in came_from:
                came_from[neighbor] = cell
                queue.append(neighbor)
    if goal not in came_from:
        print("no path to the goal!")
        return []
    result = []
    cell = goal
    while cell is not None:
        result.append(cell)
        cell = came_from[cell]
    result.reverse()
    return result
```
