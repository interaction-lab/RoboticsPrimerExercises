def safety(robot):
    ir = robot.ir
    if ir.front < 0.6 or ir.front_left < 0.5 or ir.front_right < 0.5:
        turn = 90 if ir.front_left + ir.left > ir.front_right + ir.right else -90
        robot.request(0.05, turn, -10, "safety")


def wander(robot):
    robot.request(0.25, 0, 10, "wander")


def separation(robot):
    if not robot.neighbors:
        return
    n = robot.neighbors[0]
    if n.distance < 0.6:
        # turn away from the closest robot; slow down if it is in front
        turn = -60 if n.bearing > 0 else 60
        speed = 0.1 if abs(n.bearing) < 60 else 0.25
        robot.request(speed, turn, -5, "separation")


def alignment(robot):
    if not robot.neighbors:
        return
    # average heading as a vector, so that +170 and -170 average to 180
    x, y = 1, 0  # include myself (heading 0)
    for n in robot.neighbors:
        x += math.cos(math.radians(n.heading))
        y += math.sin(math.radians(n.heading))
    average = math.degrees(math.atan2(y, x))
    robot.request(None, clamp(2 * average, -60, 60), 2, "alignment")


def cohesion(robot):
    ns = robot.neighbors
    if not ns:
        return
    # the center of the group, as seen from this robot
    x = mean(n.distance * math.cos(math.radians(n.bearing)) for n in ns)
    y = mean(n.distance * math.sin(math.radians(n.bearing)) for n in ns)
    if math.hypot(x, y) > 1.0:
        bearing = math.degrees(math.atan2(y, x))
        speed = 0.3 if abs(bearing) < 90 else 0.15
        robot.request(speed, clamp(1.5 * bearing, -60, 60), 1, "cohesion")


def step(robot):
    safety(robot)
    separation(robot)
    cohesion(robot)
    alignment(robot)
    wander(robot)
