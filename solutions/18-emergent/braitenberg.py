# Vehicle 2b, "aggression": crossed excitatory connections.
def step(robot):
    left = robot.light.left
    right = robot.light.right
    k = 0.02
    robot.set_wheels(0.05 + k * right, 0.05 + k * left)
