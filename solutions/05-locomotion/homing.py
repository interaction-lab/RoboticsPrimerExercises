def step(robot):
    left = robot.light.left
    right = robot.light.right
    total = left + right
    if total < 4:
        robot.drive(0, 60)  # can't see it: search
    elif total > 120:
        robot.stop()  # very bright: arrived
    else:
        turn = clamp(160 * (left - right) / total, -90, 90)
        robot.drive(0.25, turn)
