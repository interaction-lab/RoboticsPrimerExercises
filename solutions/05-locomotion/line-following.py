def setup(robot):
    robot.memory.last_side = 1  # 1 = left, -1 = right


def step(robot):
    f = robot.floor
    if f.left:
        robot.memory.last_side = 1
    if f.right:
        robot.memory.last_side = -1
    if f.left and not f.right:
        robot.drive(0.08, 60)
    elif f.right and not f.left:
        robot.drive(0.08, -60)
    elif f.center:
        robot.drive(0.15, 0)
    else:
        robot.drive(0.02, 90 * robot.memory.last_side)
