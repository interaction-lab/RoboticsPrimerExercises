def setup(robot):
    robot.memory.turn_direction = 0


def goal_direction(robot):
    turn = clamp(2 * robot.goal.bearing, -90, 90)
    robot.request(0.3, turn, 0, "goal direction")


def linear_safety(robot):
    ir = robot.ir
    near = min(ir.front, ir.front_left + 0.1, ir.front_right + 0.1)
    if near < 0.4:
        robot.request(0, None, -5, "linear safety")
    elif near < 0.7:
        robot.request(near - 0.35, None, -5, "linear safety (slow)")


def angular_safety(robot):
    ir = robot.ir
    if ir.front < 0.5 or ir.front_left < 0.35 or ir.front_right < 0.35:
        if robot.memory.turn_direction == 0:
            robot.memory.turn_direction = 1 if ir.front_left + ir.left > ir.front_right + ir.right else -1
        robot.request(None, 80 * robot.memory.turn_direction, -5, "angular safety")
    else:
        robot.memory.turn_direction = 0
        # keep a little distance from things beside us while passing them
        if ir.left < 0.2:
            robot.request(None, -30, -3, "side safety")
        if ir.right < 0.2:
            robot.request(None, 30, -3, "side safety")


def step(robot):
    goal_direction(robot)
    linear_safety(robot)
    angular_safety(robot)
