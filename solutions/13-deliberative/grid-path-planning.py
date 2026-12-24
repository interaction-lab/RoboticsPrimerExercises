def setup(robot):
    robot.memory.next_cell = 0  # index of the cell we are driving to
    start = robot.cell_of(robot.position)
    goal = robot.cell_of(robot.goal)
    robot.memory.path = plan_path(robot.grid, start, goal)
    show_path([robot.cell_center(cell) for cell in robot.memory.path])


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
    result = []
    cell = goal
    while cell is not None:
        result.append(cell)
        cell = came_from[cell]
    result.reverse()
    return result


def step(robot):
    if robot.memory.next_cell >= len(robot.memory.path):
        robot.stop()
        return
    p = robot.position
    target = robot.cell_center(robot.memory.path[robot.memory.next_cell])
    if distance(p, target) < 0.1:
        robot.memory.next_cell += 1
        return
    error = wrap_angle(angle_to(p, target) - p.heading)
    if abs(error) > 10:
        robot.drive(0, clamp(error * 3, -90, 90))
    else:
        robot.drive(0.25, error * 2)
