K = 4
fit = fit_line([raw for cm, raw in IR_SAMPLE_DATA], [1 / (cm + K) for cm, raw in IR_SAMPLE_DATA])


def setup(robot):
    robot.memory.turning = False


def ir_to_meters(raw):
    range_cm = 1 / (fit.slope * raw + fit.intercept) - K
    return clamp(range_cm, 10, 80) / 100


def step(robot):
    r = robot.ir_raw
    front = min(ir_to_meters(r.front), ir_to_meters(r.front_left) + 0.05, ir_to_meters(r.front_right) + 0.05)
    if robot.memory.turning:
        robot.drive(0, 90)
        if front > 0.6:
            robot.memory.turning = False
    elif front < 0.35:
        robot.memory.turning = True
        robot.stop()
    else:
        robot.drive(0.25, 0)
