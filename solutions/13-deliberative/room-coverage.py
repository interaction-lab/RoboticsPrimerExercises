# Spiral first, then random bounce.


def setup(robot):
    robot.memory.mode = "spiral"
    robot.memory.mode_until = 0
    robot.memory.turn_rate = 0


def step(robot):
    memory = robot.memory  # a shorter name for it
    t = robot.time
    blocked = (robot.bumper.left or robot.bumper.right or robot.ir.front < 0.2
               or robot.ir.front_left < 0.15 or robot.ir.front_right < 0.15)
    if memory.mode in ("forward", "spiral") and blocked:
        memory.mode = "backup"
        memory.mode_until = t + 0.6

    if memory.mode == "backup":
        robot.drive(-0.15, 0)
        if t >= memory.mode_until:
            memory.mode = "turn"
            memory.turn_rate = random.choice([90, -90])
            memory.mode_until = t + random.uniform(0.5, 2.0)
    elif memory.mode == "turn":
        robot.drive(0, memory.turn_rate)
        if t >= memory.mode_until:
            memory.mode = "forward"
    elif memory.mode == "spiral":
        robot.drive(0.4, max(10, 120 / (1 + t * 0.15)))
    else:
        robot.drive(0.45, 0)
