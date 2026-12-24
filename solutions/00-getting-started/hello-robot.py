def step(robot):
    if robot.time < 10:
        robot.drive(0.2, 0)
    else:
        robot.stop()
