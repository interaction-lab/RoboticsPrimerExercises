# An echelon (diagonal line) formation behind a leader.
def step(robot):
    smaller = [n for n in robot.neighbors if n.id < robot.id]
    if not smaller:
        robot.drive(0.15, 0)  # I am the leader
        return
    leader = min(smaller, key=lambda n: n.id)
    k = len(smaller)  # my place in the formation: 1, 2, 3, 4
    back = 0.8 * k
    side = -0.8 * k  # to the leader's right

    # leader position and slot position, in my own frame
    b = math.radians(leader.bearing)
    h = math.radians(leader.heading)
    leader_x = leader.distance * math.cos(b)
    leader_y = leader.distance * math.sin(b)
    slot_x = leader_x - back * math.cos(h) - side * math.sin(h)
    slot_y = leader_y - back * math.sin(h) + side * math.cos(h)

    angle = math.degrees(math.atan2(slot_y, max(slot_x, 0.3)))
    speed = clamp(0.15 + 0.6 * slot_x, 0, 0.4)
    turn = clamp(2 * angle + 0.5 * leader.heading, -90, 90)
    robot.drive(speed, turn)
