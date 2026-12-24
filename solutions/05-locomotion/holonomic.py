def step(robot):
    g = robot.goal
    speed = min(0.3, g.distance)
    b = math.radians(g.bearing)
    robot.drive_holonomic(speed * math.cos(b), speed * math.sin(b), -robot.position.heading)
