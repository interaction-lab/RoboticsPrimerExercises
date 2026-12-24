N_STATES = 7
SPEEDS = [0, 0.1, 0.3]
alpha = 0.3
gamma = 0.9


def setup(robot):
    robot.memory.Q = [[0, 0, 0] for s in range(N_STATES)]
    robot.memory.epsilon = 0.3  # how often to try a random action
    robot.memory.last_state = None
    robot.memory.last_action = None


def get_state(robot):
    d = robot.sonar.front
    bins = [0.3, 0.5, 0.7, 1.0, 1.5, 2.5]
    return len([b for b in bins if d >= b])


def choose_action(robot, state):
    memory = robot.memory  # a shorter name for it
    if random.random() < memory.epsilon:
        return random.randint(0, 2)
    q = memory.Q[state]
    return q.index(max(q))


def step(robot):
    memory = robot.memory  # a shorter name for it
    state = get_state(robot)
    if memory.last_state is not None:
        Q, s, a = memory.Q, memory.last_state, memory.last_action
        r = -0.1
        Q[s][a] += alpha * (r + gamma * max(Q[state]) - Q[s][a])
    action = choose_action(robot, state)
    robot.drive(SPEEDS[action], 0)
    memory.last_state = state
    memory.last_action = action


def on_episode_end(robot, result):
    memory = robot.memory  # a shorter name for it
    if memory.last_state is not None:
        Q, s, a = memory.Q, memory.last_state, memory.last_action
        r = 10 if result.success else -10
        Q[s][a] += alpha * (r - Q[s][a])
    memory.last_state = None
    memory.epsilon = max(0.02, memory.epsilon * 0.95)
