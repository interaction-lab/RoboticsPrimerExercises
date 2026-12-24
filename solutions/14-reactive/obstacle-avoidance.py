def setup(robot):
    robot.memory.turning = False
    robot.memory.turn_direction = 1  # remember which way we are turning, so we don't dither in corners


def step(robot):
    ir = robot.ir
    blocked = ir.front < 0.45 or ir.front_left < 0.3 or ir.front_right < 0.3
    if robot.bumper.left or robot.bumper.right:
        robot.drive(-0.1, -90 if robot.bumper.left else 90)
    elif blocked:
        if not robot.memory.turning:
            # choose a direction once, when the turn starts
            robot.memory.turn_direction = 1 if ir.front_left + ir.left > ir.front_right + ir.right else -1
            robot.memory.turning = True
        robot.drive(0, 90 * robot.memory.turn_direction)
    else:
        robot.memory.turning = False
        if ir.left < 0.2:
            robot.drive(0.2, -30)
        elif ir.right < 0.2:
            robot.drive(0.2, 30)
        else:
            robot.drive(0.3, 0)
