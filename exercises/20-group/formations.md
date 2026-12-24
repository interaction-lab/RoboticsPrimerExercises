---
title: Formations
description: move robots as a structured group
book: Chapter 20 (Group Robotics)
time-limit: 120
sensors: neighbors, ir, bumper
neighbor-range: 6
check: group-travel 6
check: flock 0.9 1.5 5
check: no-collisions
---

Geese fly in a V, soldiers march in rows, and robot teams often need to move in a particular shape: a **line** to sweep a field, a **wedge** to push through a crowd, a **column** to get through a narrow door. In this exercise five robots must travel across the room together **in a formation of your choice**.

Every robot runs its own copy of your code. `robot.neighbors` tells each robot where the others are: each one has an `id`, `distance`, `bearing` and `heading` (bearing and heading in degrees, relative to the robot itself; positive = to the left).

## A leader and followers

One simple way to make a formation:

1. **Choose a leader.** For example, the robot with the smallest `id` that can see no robot with a smaller `id`. The leader just drives forward slowly.
2. **Give every follower a slot** relative to the leader. For a wedge (a V), robot number *k* could sit `0.8 * row` behind the leader and `0.8 * row` to the left or right, where `row = math.ceil(k / 2)`. For an **echelon** (a diagonal line, like half a V), robot *k* sits `0.8 * k` behind and `0.8 * k` to the right. For a line abreast, everyone is level with the leader, spaced out sideways. The robots start out roughly in an echelon.
3. **Each follower drives toward its slot.** The leader's position in *my* view is `(d·cos(bearing), d·sin(bearing))`. Because the leader may be facing a different way (`heading`), a slot at (back, side) in the leader's view is at
   `x = Lx − back·cos(h) − side·sin(h)` and `y = Ly − back·sin(h) + side·cos(h)` in mine (with `h` in radians). Steer toward that point; drive a bit faster when it is ahead of you and slower when it is behind.

The goal is met when the group has moved at least 6 m, all robots stay within 1.5 m (on average) of the group's center and head the same way for 5 seconds, with no collisions. The shape itself is up to you — look at the screen to check it!

The original Robotics Primer Workbook suggested an even simpler leaderless rule set: *wander while avoiding obstacles; half of the robots keep the others on their left, half keep them on their right*. What shape do you think that would make? Try it too.

## Think about it

- What happens when the leader turns? Do followers on the inside and outside of the turn need to drive at different speeds?
- What should happen if a robot loses sight of the leader?
- How would you switch from a wedge to a line while moving?

```map
################################
#                              #
#          >                   #
#                              #
#        >                     #
#                              #
#      >                       #
#                              #
#    >                         #
#                              #
#  >                           #
#                              #
################################
```

```python starter
def step(robot):
    others = robot.neighbors
    # TODO: decide whether I am the leader
    # TODO: leader: drive slowly forward
    # TODO: followers: find the leader in robot.neighbors and drive to my slot
    robot.stop()
```
