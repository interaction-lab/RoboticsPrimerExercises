def setup(robot):
    robot.memory.last_side = 1  # which side the prey was last seen on


def predator(robot):
    ir = robot.ir
    targets = [b for b in robot.camera.blobs if b.color == "blue"]
    if targets:
        target = targets[0]
        robot.memory.last_side = 1 if target.x < 0 else -1
        blocked = ir.front < 0.35 or ir.front_left < 0.25 or ir.front_right < 0.25
        if blocked and target.size < 0.4:
            # obstacle between us and the prey: go round it
            robot.drive(0.1, 90 if ir.front_left > ir.front_right else -90)
        else:
            robot.drive(0.5, clamp(-120 * target.x, -120, 120))
    elif ir.front < 0.5 or ir.front_left < 0.35 or ir.front_right < 0.35:
        robot.drive(0, 90 if ir.front_left > ir.front_right else -90)
    else:
        robot.drive(0.35, 35 * robot.memory.last_side)  # search: sweep around the room in wide circles


def prey(robot):
    ir = robot.ir
    hunters = [n for n in robot.neighbors if n.team == "A"]
    if ir.front < 0.4 or ir.front_left < 0.3 or ir.front_right < 0.3:
        robot.drive(0, 90 if ir.front_left > ir.front_right else -90)  # obstacle ahead: turn
    elif hunters and hunters[0].distance < 2:
        # run away: turn so the hunter is behind us (bearing near 180)
        bearing = hunters[0].bearing
        turn = -90 if bearing > 0 else 90
        robot.drive(0.3, 0 if abs(bearing) > 150 else turn)
    else:
        robot.drive(0.15, 0)  # wander


def step(robot):
    if robot.team == "A":
        predator(robot)
    else:
        prey(robot)
