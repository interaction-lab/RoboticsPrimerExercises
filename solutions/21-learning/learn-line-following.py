ACTIONS = [60, 0, -60]
alpha = 0.3
gamma = 0.8


def setup(robot):
    robot.memory.Q = [[0, 0, 0] for s in range(8)]
    robot.memory.epsilon = 0.3  # how often to try a random action
    robot.memory.last_state = None
    robot.memory.last_action = None


def get_state(robot):
    f = robot.floor
    return f.left * 4 + f.center * 2 + f.right


def choose_action(robot, state):
    memory = robot.memory  # a shorter name for it
    if random.random() < memory.epsilon:
        return random.randint(0, 2)
    q = memory.Q[state]
    return q.index(max(q))


def reward(robot):
    f = robot.floor
    if f.center:
        return 1
    if not f.left and not f.right:
        return -1
    return 0


def step(robot):
    memory = robot.memory  # a shorter name for it
    state = get_state(robot)
    if memory.last_state is not None:
        Q, s, a = memory.Q, memory.last_state, memory.last_action
        r = reward(robot)
        Q[s][a] += alpha * (r + gamma * max(Q[state]) - Q[s][a])
    action = choose_action(robot, state)
    robot.drive(0.15, ACTIONS[action])
    memory.last_state = state
    memory.last_action = action


def on_episode_end(robot, result):
    memory = robot.memory  # a shorter name for it
    plot("episode length (s)", result.duration)
    if not result.success and memory.last_state is not None:
        Q, s, a = memory.Q, memory.last_state, memory.last_action
        Q[s][a] += alpha * (-10 - Q[s][a])
    memory.last_state = None
    memory.epsilon = max(0.02, memory.epsilon * 0.9)
