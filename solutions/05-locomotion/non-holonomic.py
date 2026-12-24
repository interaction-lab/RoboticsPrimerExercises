def setup(robot):
    robot.memory.move = 0


def turn_to(robot, target):
    error = wrap_angle(target - robot.position.heading)
    robot.drive(0, clamp(3 * error, -60, 60))
    return abs(error) < 1


def step(robot):
    if robot.memory.move == 0:
        if turn_to(robot, 90):
            robot.memory.move = 1
    elif robot.memory.move == 1:
        d = robot.goal.y - robot.position.y
        robot.drive(clamp(d, -0.2, 0.2), 0)
        if abs(d) < 0.02:
            robot.memory.move = 2
    elif robot.memory.move == 2:
        if turn_to(robot, 0):
            robot.memory.move = 3
    else:
        robot.stop()
