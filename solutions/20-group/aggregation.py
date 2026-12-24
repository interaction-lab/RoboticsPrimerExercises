# Head for the middle of all the robots in view, so that bigger groups attract
# more strongly than single robots. A pair of robots that only see each other
# keeps looking around for a bigger group.
def step(robot):
    blobs = robot.camera.blobs
    if not blobs:
        robot.drive(0, -45)
        return
    if blobs[0].size > 0.6 or robot.bumper.left or robot.bumper.right:
        if len(blobs) >= 2:
            robot.stop()  # part of a group: stay
        else:
            robot.drive(0, -30)  # only one other robot here: look for more
        return
    average_x = mean(b.x for b in blobs)
    robot.drive(0.25, -60 * average_x)
