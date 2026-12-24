def setup(robot):
    robot.memory.last_x = 0


def step(robot):
    markers = [b for b in robot.camera.blobs if b.color == "green"]
    if not markers:
        robot.drive(0, -90 if robot.memory.last_x > 0 else 90)
        return
    robot.memory.last_x = markers[0].x
    turn = clamp(-150 * robot.memory.last_x, -150, 150)
    speed = 0
    if abs(robot.memory.last_x) < 0.3:  # facing the person: keep a good distance
        speed = clamp(0.8 * (robot.sonar.front - 0.6), -0.15, 0.4)
    robot.drive(speed, turn)
