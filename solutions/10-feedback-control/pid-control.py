# Set the sliders to: kp=20 kd=100 ki=4
desired = 0.5


def setup(robot):
    robot.memory.previous_error = None
    robot.memory.total = 0


def step(robot):
    if robot.sonar.front < 0.5:
        robot.stop()
        return
    error = clamp(robot.sonar.right - desired, -0.3, 0.3)
    plot("error", error)
    change = 0 if robot.memory.previous_error is None else (error - robot.memory.previous_error) / robot.dt
    robot.memory.previous_error = error
    if abs(error) < 0.2:  # only add up small errors (avoids windup)
        robot.memory.total = clamp(robot.memory.total + error * robot.dt, -1, 1)
    turn = -sliders.kp * error - sliders.kd * change - sliders.ki * robot.memory.total
    robot.drive(0.2, clamp(turn, -90, 90))
