def cruise(robot):
    robot.request(0.2, 0, 10, "cruise")


def wall_attraction(robot):
    ir = robot.ir
    if ir.right > 0.6 and ir.front_right > 0.7:
        robot.request(0.12, -55, 5, "wall attraction (corner)")
    elif ir.right > 0.4:
        robot.request(None, -20, 5, "wall attraction")


def wall_alignment(robot):
    ir = robot.ir
    if ir.right > 0.6:
        return  # no wall to line up with
    if ir.right < 0.2:
        robot.request(None, 30, 2, "too close")
        return
    expected = 1.41 * ir.right
    difference = ir.front_right - expected  # below 0: nose turned toward the wall
    robot.request(None, clamp(-100 * difference, -40, 40), 3, "wall alignment")


def corner_turning(robot):
    ir = robot.ir
    if ir.front < 0.35 or ir.front_right < 0.25:
        robot.request(0, 60, -5, "corner turning")


def step(robot):
    cruise(robot)
    wall_attraction(robot)
    wall_alignment(robot)
    corner_turning(robot)
