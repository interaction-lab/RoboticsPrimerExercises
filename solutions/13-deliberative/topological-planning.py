def setup(robot):
    robot.memory.next_place = 0  # index of the place we are driving to
    robot.memory.route = plan_route(robot.graph, "A", "G")
    show_path([robot.places[name] for name in robot.memory.route])


def plan_route(graph, start, goal):
    came_from = {start: None}
    queue = [start]
    while queue:
        place = queue.pop(0)
        if place == goal:
            break
        for neighbor in graph[place]:
            if neighbor not in came_from:
                came_from[neighbor] = place
                queue.append(neighbor)
    result = []
    place = goal
    while place is not None:
        result.append(place)
        place = came_from[place]
    result.reverse()
    return result


def step(robot):
    if robot.memory.next_place >= len(robot.memory.route):
        robot.stop()
    elif drive_to(robot, robot.places[robot.memory.route[robot.memory.next_place]]):
        robot.memory.next_place += 1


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
