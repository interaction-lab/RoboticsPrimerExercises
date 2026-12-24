# Move away from every robot that is too close; stop when nobody is close.
def step(robot):
    close = [n for n in robot.neighbors if n.distance < 1.7]
    if not close:
        robot.stop()
        return
    # Add up arrows pointing AWAY from each close robot (closer robots count more).
    x = 0
    y = 0
    for n in close:
        x -= math.cos(math.radians(n.bearing)) / n.distance
        y -= math.sin(math.radians(n.bearing)) / n.distance
    away = math.degrees(math.atan2(y, x))  # direction to go, relative to my heading
    if robot.ir.front < 0.4 and abs(away) < 60:
        robot.drive(0, 90 if away >= 0 else -90)  # wall in the way: keep turning
    elif abs(away) > 30:
        robot.drive(0, clamp(3 * away, -90, 90))  # turn to face away first
    else:
        robot.drive(0.3, 2 * away)
