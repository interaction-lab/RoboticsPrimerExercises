def setup(robot):
    robot.memory.escape_direction = 0


def closest(laser, first, last):
    return min(laser[max(0, first):last + 1])


def step(robot):
    laser = robot.laser
    front = closest(laser, 55, 125)
    if robot.memory.escape_direction != 0:  # boxed in: turn on the spot until clear
        robot.drive(0, 90 * robot.memory.escape_direction)
        if front > 1.0:
            robot.memory.escape_direction = 0
        return
    if front < 0.35:
        robot.memory.escape_direction = 1 if sum(laser[91:]) > sum(laser[:90]) else -1
        robot.stop()
        return
    # Steer toward the most open direction, preferring straight ahead.
    best = max(range(20, 161, 5), key=lambda i: min(closest(laser, i - 15, i + 15), 3) - abs(i - 90) * 0.01)
    robot.drive(clamp((front - 0.3) * 0.4, 0.08, 0.3), clamp((best - 90) * 3, -120, 120))
