def setup(robot):
    robot.memory.total = 0
    robot.memory.count = 0
    robot.memory.factor = 1
    robot.memory.turn_direction = 0  # 0 = not turning in place, 1 = left, -1 = right
    robot.memory.extra = 0  # keep turning a little longer so the robot's sides clear corners


def sonar_to_meters(robot, raw):
    return raw / robot.memory.factor


def step(robot):
    memory = robot.memory  # a shorter name for it
    if robot.time < 2:
        robot.stop()
        memory.total += robot.sonar_raw.front
        memory.count += 1
        memory.factor = memory.total / memory.count / 0.33
        return

    front = sonar_to_meters(robot, robot.sonar_raw.front)
    left = sonar_to_meters(robot, robot.sonar_raw.left)
    right = sonar_to_meters(robot, robot.sonar_raw.right)
    if memory.turn_direction != 0:  # keep turning until the way is clear
        robot.drive(0, 90 * memory.turn_direction)
        if front > 1.0:
            memory.extra += 1
        if memory.extra >= 5:
            memory.turn_direction = 0
            memory.extra = 0
    elif front < 0.45:
        memory.turn_direction = 1 if left > right else -1
        robot.stop()
    elif front < 1.0:  # getting close: curve away smoothly
        robot.drive(0.15, 60 if left > right else -60)
    else:
        turn = 0
        if left < 0.4:
            turn -= 40
        if right < 0.4:
            turn += 40
        robot.drive(0.25, turn)
