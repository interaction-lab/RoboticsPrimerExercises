# Reference solution for testing: instead of keys, follow a list of waypoints.
# (The keyboard version from the instructions is in the comment at the bottom.)
route = [(1.25, 1.25), (3.75, 1.25), (3.75, 3.25), (7.25, 3.25),
         (7.25, 2.25), (5.75, 2.25), (5.75, 1.25), (7.75, 1.25)]


def setup(robot):
    robot.memory.i = 0  # which waypoint we are driving to


def step(robot):
    if robot.memory.i >= len(route):
        robot.stop()
        return
    p = robot.position
    target = route[robot.memory.i]
    d = distance(p, target)
    if d < 0.1:
        robot.memory.i += 1
        return
    error = wrap_angle(angle_to(p, target) - p.heading)
    if abs(error) > 10:
        robot.drive(0, clamp(3 * error, -90, 90))
    else:
        robot.drive(min(0.3, d), 2 * error)


# Keyboard version:
#
# def step(robot):
#     speed = 0
#     turn = 0
#     if robot.keys.up:
#         speed = 0.3
#     if robot.keys.down:
#         speed = -0.3
#     if robot.keys.left:
#         turn = 90
#     if robot.keys.right:
#         turn = -90
#     robot.drive(speed, turn)
