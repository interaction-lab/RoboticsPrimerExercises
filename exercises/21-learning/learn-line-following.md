---
title: Learning to follow a line
description: learn from rewards to stay on a line
book: Chapter 21 (learning — reinforcement learning)
time-limit: 1800
sensors: floor
episode-type: line
episode-length: 120
check: learned-episodes 5
---

In the [[05-locomotion/line-following.md]] exercise you wrote the rules for following a line yourself. This time the robot will **learn** the rules on its own, by trial and error, using **reinforcement learning**.

The idea is just like training a pet: the robot tries actions, and after each one it receives a **reward** — a number that says how good the result was. Over many tries it learns which action is best in each situation.

## Episodes

Learning happens in **episodes** (attempts). An episode ends when:

- the robot **loses the line** (a failure),
- it follows the line all the way to the **green goal** (a success), or
- **2 minutes** pass before it gets there (a failure).

Then the robot is put back at the start (pointing in a slightly random direction) and a new episode begins. **`robot.memory` keeps its values between episodes** — that is how the robot remembers what it learned. If you define a function `on_episode_end(robot, result)`, it is called at the end of each episode; `result.success` says whether the robot made it.

Press **Run** and set the speed to **50×**: learning takes many episodes!

## Q-learning

The robot keeps a table with a row for every possible **state** and a column for every possible **action** (Figure 21.1 in the book). All entries start at 0. Each time the robot tries a **state-action combination**, it updates that entry, `Q[state][action]`. (In the code, the table is `robot.memory.Q`.) In the book's words, the entry's value "grows if good things happen and shrinks if bad things happen" (*The Robotics Primer*, p. 258). The complete table is called a **control policy**: reactive rules that tell the robot what to do in each state.

- **State** (*s*): the situation the robot is in, as its sensors see it. With `left`, `center` and `right` each 0 or 1 there are 8 possible states. The starter code turns them into a number from 0 to 7.
- **Action** (*a*): something the robot can do in a state. Here 0 = turn left, 1 = go straight, 2 = turn right.
- **Reward** (*r*): feedback on how the last state-action combination turned out. A positive number is a **reward**; a negative number is a **punishment**.
- ***ε*** (`epsilon`): how often the robot tries a random action instead of the best one it knows. It sets the balance of **exploration vs. exploitation**: trying things out to learn more, or using what has already been learned.

**Learning:** after doing action *a* in state *s*, getting reward *r* and arriving in state *s′*, update:

> [!EQUATION]
> `Q[s][a] = Q[s][a] + α × ( r + γ × max(Q[s′]) − Q[s][a] )`

- ***s′***: the new state, which the robot is in after the action.
- ***α*** (`alpha`, e.g. 0.3), the **learning rate**: how much the robot's experience updates the Q-value. With a value of 0, the robot learns nothing, and with a value of 1, the robot replaces its previous estimate with the new estimate.
- ***γ*** (`gamma`, e.g. 0.8), the **discount factor**: how much the robot values future rewards relative to immediate rewards. With a value of 0, the robot only cares about immediate rewards. As γ approaches 1, the robot places greater importance on the long-term consequences of its actions.

When an episode **ends** there is no next state, so you may leave out the *γ* part:

> [!EQUATION]
> `Q[s][a] = Q[s][a] + α × ( r − Q[s][a] )`

## Your task

1. Write `reward(robot)`: for example **+1** when the center sensor sees the line, **−1** when no sensor sees it, and 0 otherwise.
2. Fill in the Q-learning update in `step`.
3. Give a big negative reward (for example −10) when an episode fails. `on_episode_end` is a good place for that: use the end-of-episode update with the last state and action.

The exercise is complete when the robot reaches the green goal in **5 episodes in a row**. Watch the **Plot** tab: it graphs how long each episode lasted.

> [!NOTE]
> If your solution is correct, the robot should show visible improvement within **5 episodes**: it follows the line much farther than on its first try, and often reaches the goal. If it doesn't, check your reward and your Q-learning updates.

## Think about it

- What happens if *ε* is 0 from the very start? What if it stays at 0.5 forever?
- The robot is only rewarded or punished *after* acting. Losing the line is the result of several bad actions in a row, not just the last one. This is the **delayed reward** problem. How does *γ* help with it?
- How many episodes did learning take? How long would that be with a real robot that a person has to carry back to the start each time?
- Print the final Q table with `print(Q)`. Can you read the rules the robot learned? Are they the same as yours from the path-following exercise?

```map
########################
#                      #
#    ===               #
#   =   =        ==G=  #
#  =     =      =      #
#  =      =    =       #
#  ^       ====        #
#  =                   #
#                      #
########################
```

```python starter
ACTIONS = [60, 0, -60]  # turn rates: left, straight, right
alpha = 0.3  # learning rate
gamma = 0.8  # how much the future matters


def setup(robot):
    robot.memory.Q = [[0, 0, 0] for s in range(8)]  # Q[state][action]: how good we expect each action to be
    robot.memory.epsilon = 0.3  # how often to try a random action
    robot.memory.last_state = None
    robot.memory.last_action = None


def get_state(robot):
    f = robot.floor
    return f.left * 4 + f.center * 2 + f.right  # a number 0..7


def choose_action(robot, state):
    memory = robot.memory  # a shorter name for it
    if random.random() < memory.epsilon:
        return random.randint(0, 2)  # explore
    q = memory.Q[state]
    return q.index(max(q))  # exploit: best action


def reward(robot):
    # TODO: +1 if the center sensor sees the line, -1 if no sensor does, else 0.
    return 0


def step(robot):
    memory = robot.memory  # a shorter name for it
    state = get_state(robot)

    if memory.last_state is not None:
        r = reward(robot)
        # TODO: Q-learning update of memory.Q[memory.last_state][memory.last_action], using r and state.

    action = choose_action(robot, state)
    robot.drive(0.15, ACTIONS[action])
    memory.last_state = state
    memory.last_action = action


def on_episode_end(robot, result):
    memory = robot.memory  # a shorter name for it
    plot("episode length (s)", result.duration)
    # TODO: if the episode failed, punish the last action.
    memory.last_state = None
    memory.epsilon = max(0.02, memory.epsilon * 0.9)  # explore less as we learn more
```
