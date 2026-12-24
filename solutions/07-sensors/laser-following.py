def setup(robot):
    robot.memory.last_angle = 0


def step(robot):
    seen = [i for i in range(181) if robot.laser_intensity[i] == 1]
    if not seen:
        robot.drive(0, 60 if robot.memory.last_angle >= 0 else -60)
        return
    robot.memory.last_angle = seen[len(seen) // 2] - 90
    distance_to_leader = min(robot.laser[i] for i in seen) + 0.17  # add the leader's radius
    speed = clamp(0.6 * (distance_to_leader - 0.75), -0.1, 0.4)
    robot.drive(speed, clamp(2.5 * robot.memory.last_angle, -120, 120))
