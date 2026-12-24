---
title: Learning to stop before obstacles
description: learn from rewards to stop close to a wall
book: Chapter 21 (learning — reinforcement learning)
time-limit: 900
sensors: sonar, bumper
episode-type: stop
episode-length: 25
episode-jitter: 10
check: learned-episodes 5
---

This exercise builds on [[21-learning/learn-line-following.md]]. A sonar sensor on the front of the robot measures the distance to the wall ahead. The robot must **learn** to drive toward the wall and **stop close to it — without crashing**.

## Episodes

Each episode the robot starts at a random place on the left, facing the wall on the right. The episode ends when:

- the robot **crashes** into the wall — failure,
- the robot **stops** (stays still for 1 second) **more than 0.7 m** from the wall — failure (too timid!),
- the robot **stops within 0.7 m** of the wall — **success**,
- 25 seconds pass — failure.

As before, `robot.memory` keeps its values between episodes, and `on_episode_end(robot, result)` is called after each one.

## Designing the learning problem

The hardest part of reinforcement learning is often not the learning rule — it is choosing the **states**, **actions** and **rewards**.

- **States.** The sonar gives a number like 1.734 m. A Q table needs a small number of states, so we **discretize**: put the distance into "bins". The starter code uses the bins *under 0.3 m*, *0.3–0.5*, *0.5–0.7*, *0.7–1.0*, *1.0–1.5*, *1.5–2.5* and *over 2.5 m*: 7 states.
- **Actions.** Three speeds: 0 = stop, 1 = slow (0.1 m/s), 2 = fast (0.3 m/s).
- **Rewards.** This is up to you! Some ideas:
  - a small **negative** reward every step (for example −0.1), so that dawdling is bad,
  - a large **negative** reward (−10) for crashing,
  - a large **positive** reward (+10) for stopping in the right place,
  - a negative reward for stopping too far away.

  The end-of-episode rewards are best given in `on_episode_end`, using `result.success`.

## The Q-learning update

This is the same update as in the last exercise, [[21-learning/learn-line-following.md]], which explains each part:

> [!EQUATION]
> `Q[s][a] = Q[s][a] + α × ( r + γ × max(Q[s′]) − Q[s][a] )`

In the starter code, *Q* is `memory.Q`, *s* is `memory.last_state`, *a* is `memory.last_action`, *s′* is `state`, *α* is `alpha` and *γ* is `gamma`. The reward *r* is yours to choose.

When an episode **ends** there is no next state, so in `on_episode_end` leave out the *γ* part:

> [!EQUATION]
> `Q[s][a] = Q[s][a] + α × ( r − Q[s][a] )`

## Your task

Choose the rewards and write both Q-learning updates, one in `step` and one in `on_episode_end`, so that the robot succeeds in **5 episodes in a row**. Set the speed to **50×**.

## Think about it

- Why does a **fast** action at 0.3–0.5 m lead to a crash a little later, not right away? How does the robot learn that "fast when close" is bad, if the crash happens a few steps later?
- What happens to learning if you make the bins much finer (say 20 bins)? Much coarser (2 bins)?
- What happens if the only reward is +10 for success and nothing else? How long does it take to find a success by pure chance?
- The original workbook ran this exercise on a real iRobot Create with a sonar. Why might learning be harder on a real robot?

```map
###########
#         #
# >       #
#   >     #
#  >      #
#    >    #
#>        #
#         #
###########
```

```python starter
N_STATES = 7
SPEEDS = [0, 0.1, 0.3]  # stop, slow, fast

alpha = 0.3
gamma = 0.9


def setup(robot):
    robot.memory.Q = [[0, 0, 0] for s in range(N_STATES)]  # Q[state][action]: how good we expect each action to be
    robot.memory.epsilon = 0.3  # how often to try a random action
    robot.memory.last_state = None
    robot.memory.last_action = None


def get_state(robot):
    d = robot.sonar.front
    bins = [0.3, 0.5, 0.7, 1.0, 1.5, 2.5]
    s = 0
    while s < len(bins) and d >= bins[s]:
        s = s + 1
    return s  # 0 (very close) .. 6 (far away)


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
        pass  # TODO: choose a reward for this step and update memory.Q[memory.last_state][memory.last_action].
    action = choose_action(robot, state)
    robot.drive(SPEEDS[action], 0)
    memory.last_state = state
    memory.last_action = action


def on_episode_end(robot, result):
    memory = robot.memory  # a shorter name for it
    print("episode", result.number, "success:" if result.success else "failed:", result.reason)
    # TODO: a big reward or punishment for how the episode ended.
    memory.last_state = None
    memory.epsilon = max(0.02, memory.epsilon * 0.95)
```
