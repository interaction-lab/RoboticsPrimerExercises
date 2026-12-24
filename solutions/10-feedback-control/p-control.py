desired = 0.5


def step(robot):
    d = robot.sonar.front
    plot("distance", d)
    error = d - desired
    speed = clamp(sliders.kp * error, -0.5, 0.5)
    if abs(error) < 0.015:
        speed = 0
    robot.drive(speed, 0)
