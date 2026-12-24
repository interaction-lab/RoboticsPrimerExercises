# ---------------- the sheep (do not change) ----------------
def sheep(robot):
    ir = robot.ir
    dogs = [n for n in robot.neighbors if n.team == "A" and n.distance < 1.5]
    flock = [n for n in robot.neighbors if n.team == "B"]
    if ir.front < 0.3 or ir.front_left < 0.25 or ir.front_right < 0.25:
        robot.drive(0, 90 if ir.front_left > ir.front_right else -90)
    elif dogs:
        # run away from the dogs
        x = -sum(math.cos(math.radians(d.bearing)) for d in dogs)
        y = -sum(math.sin(math.radians(d.bearing)) for d in dogs)
        away = math.degrees(math.atan2(y, x))
        robot.drive(0.25 if abs(away) < 60 else 0.05, clamp(3 * away, -120, 120))
    elif flock:
        # stay close to the other sheep
        x = mean(s.distance * math.cos(math.radians(s.bearing)) for s in flock)
        y = mean(s.distance * math.sin(math.radians(s.bearing)) for s in flock)
        toward = math.degrees(math.atan2(y, x))
        if math.hypot(x, y) > 0.9:
            robot.drive(0.1 if abs(toward) < 45 else 0, clamp(2 * toward, -60, 60))
        else:
            robot.stop()
    else:
        robot.stop()


# ---------------- the dogs ----------------
def dog(robot):
    p = robot.position
    g = robot.goal
    flock = [n for n in robot.neighbors if n.team == "B"]
    if not flock:
        robot.stop()
        return

    # 1. center of the flock, in map coordinates
    cx = mean(p.x + n.distance * math.cos(math.radians(p.heading + n.bearing)) for n in flock)
    cy = mean(p.y + n.distance * math.sin(math.radians(p.heading + n.bearing)) for n in flock)

    # 2. a spot behind the flock, away from the goal; each dog gets its own spot
    length = math.hypot(cx - g.x, cy - g.y) or 1
    ux = (cx - g.x) / length
    uy = (cy - g.y) / length
    my_index = len([n for n in robot.neighbors if n.team == "A" and n.id < robot.id])
    side = (my_index - 1) * 0.9  # -0.9, 0, +0.9 for the three dogs
    behind = 1.6
    spot_x = cx + ux * behind - uy * side
    spot_y = cy + uy * behind + ux * side

    # 3. drive to the spot; if the flock is in the way, swing wide around it
    how_far_behind = (p.x - cx) * ux + (p.y - cy) * uy  # above 0: already behind the flock
    if how_far_behind < 0.5 and distance(p, (cx, cy)) < 2.8:
        # go sideways first: pick the side of the flock I am on
        s = 1 if (p.x - cx) * -uy + (p.y - cy) * ux >= 0 else -1
        spot_x = cx - uy * s * 2.2 + ux * 0.8
        spot_y = cy + ux * s * 2.2 + uy * 0.8
    d = distance(p, (spot_x, spot_y))
    turn = wrap_angle(angle_to(p, (spot_x, spot_y)) - p.heading)

    # 4. behind the flock: walk slowly toward its center (and so toward the goal)
    if how_far_behind > 1.0 and d < 0.5:
        push = wrap_angle(angle_to(p, (cx - uy * side, cy + ux * side)) - p.heading)
        robot.drive(0.12 if abs(push) < 40 else 0, clamp(2 * push, -90, 90))
    elif robot.ir.front < 0.3 and d > 0.4:
        robot.drive(0, 90)
    else:
        robot.drive(min(0.4, d) if abs(turn) < 45 else 0.02, clamp(2.5 * turn, -120, 120))


def step(robot):
    if robot.team == "B":
        sheep(robot)
    else:
        dog(robot)
