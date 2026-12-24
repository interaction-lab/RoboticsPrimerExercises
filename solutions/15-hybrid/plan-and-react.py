def setup(robot):
    robot.memory.blocked = []  # surprise obstacles found so far
    robot.memory.my_grid = [list(row) for row in robot.grid]
    replan(robot)


def replan(robot):
    robot.memory.path = plan_path(robot.memory.my_grid, robot.cell_of(robot.position), robot.cell_of(robot.goal))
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
        memory.next_cell += 1
        return
    turn = wrap_angle(angle_to(p, target) - p.heading)
    if abs(turn) > 10:
        robot.drive(0, clamp(turn * 3, -90, 90))  # turn toward the next cell
        return
    if robot.ir.front < 0.4:
        d = robot.ir.front + 0.17 + 0.1  # a little way *into* the obstacle
        a = math.radians(p.heading)
        cell = robot.cell_of(p.x + d * math.cos(a), p.y + d * math.sin(a))
        if memory.my_grid[cell.row][cell.col] == ".":
            memory.my_grid[cell.row][cell.col] = "#"
            memory.blocked.append(cell)
            highlight_cells(memory.blocked, "rgba(141,110,99,0.5)")
            replan(robot)
            robot.stop()
            return
    robot.drive(0.25, turn * 2)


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
