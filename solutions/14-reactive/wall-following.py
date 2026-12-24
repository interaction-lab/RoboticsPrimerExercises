desired = 0.3


def step(robot):
    ir = robot.ir
    if ir.front < 0.35 or ir.front_right < 0.25:
        robot.drive(0, 60)  # inside corner: turn left on the spot
    elif ir.right > 0.6 and ir.front_right > 0.7:
        robot.drive(0.12, -55)  # outside corner: arc right around it
    else:
        error = clamp(ir.right - desired, -0.2, 0.2)
        robot.drive(0.2, clamp(-150 * error, -40, 40))
