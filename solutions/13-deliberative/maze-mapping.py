def setup(robot):
    robot.memory.turning = 0  # 0 = driving straight, otherwise the turn speed we are using


def step(robot):
    update_map(robot)
    explore(robot)


def update_map(robot):
    p = robot.position
    for i in range(0, 181, 5):
        reading = robot.laser[i]
        a = math.radians(p.heading + (i - 90))
        d = 0
        while d < reading - 0.05:
            occupancy.set_free(p.x + d * math.cos(a), p.y + d * math.sin(a))
            d += 0.05
        if reading < 7.9:
            occupancy.set_occupied(p.x + reading * math.cos(a), p.y + reading * math.sin(a))


def explore(robot):
    front = min(robot.laser[50:131])  # closest thing ahead (-40 to +40 degrees)
    if robot.memory.turning != 0:
        robot.drive(0, robot.memory.turning)  # keep turning ...
        if front > 1.2 and random.random() < 0.15:
            robot.memory.turning = 0  # ... until the way is clear
    elif front < 0.5:
        robot.memory.turning = random.choice([70, -70])  # blocked: pick a random way to turn
        robot.drive(0, robot.memory.turning)
    else:
        robot.drive(0.3, 0)  # drive straight
