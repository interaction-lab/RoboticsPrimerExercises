# Set the sliders to: kp=20 kd=100
desired = 0.5


def setup(robot):
    robot.memory.previous_error = None


def step(robot):
    if robot.sonar.front < 0.5:
        robot.stop()
        return
    error = clamp(robot.sonar.right - desired, -0.3, 0.3)
    plot("error", error)
    change = 0 if robot.memory.previous_error is None else (error - robot.memory.previous_error) / robot.dt
    robot.memory.previous_error = error
    turn = -sliders.kp * error - sliders.kd * change
    robot.drive(0.2, clamp(turn, -90, 90))
