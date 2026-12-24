TARGET = 0.3


def setup(robot):
    robot.memory.lost = 0


def step(robot):
    right = robot.ir.right
    front_right = robot.ir.front_right
    if robot.sonar.front < 0.45 or front_right < 0.25:
        robot.drive(0, 70)  # inside corner or wall ahead: turn left
        return
    if right >= 0.79 and front_right >= 0.79:
        robot.memory.lost += 1  # no wall on the right: outside corner
        robot.drive(0.15, -50 if robot.memory.lost > 3 else 0)
        return
    robot.memory.lost = 0
    wall_distance = min(right, front_right * 0.7071 + 0.05)
    robot.drive(0.22, clamp(150 * (TARGET - wall_distance), -60, 60))
