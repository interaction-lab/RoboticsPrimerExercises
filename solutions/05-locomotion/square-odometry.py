def setup(robot):
    robot.memory.leg = 0
    robot.memory.leg_start = robot.odometry


def step(robot):
    memory = robot.memory  # a shorter name for it
    odo = robot.odometry
    if memory.leg >= 8:
        robot.stop()
        return

    if memory.leg % 2 == 0:
        d = distance(odo, memory.leg_start)
        finished = d >= 1
        robot.drive(0.08 if d > 0.85 else 0.2, 0)
    else:
        turned = wrap_angle(odo.heading - memory.leg_start.heading)
        finished = turned >= 89.5
        robot.drive(0, 10 if turned > 75 else 45)

    if finished:
        memory.leg += 1
        memory.leg_start = odo
        robot.stop()
