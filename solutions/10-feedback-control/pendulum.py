# Set the sliders to: kp=0.6 kd=0.08 ki=0.5


def setup(pendulum):
    pendulum.memory.total = 0


def step(pendulum):
    # read the gains from the sliders
    kp = sliders.kp
    kd = sliders.kd
    ki = sliders.ki

    error = wrap_angle(pendulum.target - pendulum.angle)
    if abs(error) < 30:
        pendulum.memory.total = clamp(pendulum.memory.total + error * pendulum.dt, -20, 20)
    pendulum.set_torque(kp * error - kd * pendulum.velocity + ki * pendulum.memory.total)
