def setup(robot):
    robot.memory.last_x = 0


def step(robot):
    greens = [b for b in robot.camera.blobs if b.color == "green"]
    if not greens:
        robot.drive(0, -90 if robot.memory.last_x > 0 else 90)  # lost it: look where we last saw it
        return
    robot.memory.last_x = greens[0].x
    robot.drive(0, clamp(-150 * robot.memory.last_x, -150, 150))
