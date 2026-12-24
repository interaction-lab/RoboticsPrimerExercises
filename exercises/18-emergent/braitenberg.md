---
title: Braitenberg vehicles
description: simple robots that show fear, aggression, and love
book: Chapter 18 (Emergent Behavior); see also Valentino Braitenberg, "Vehicles" (1984)
time-limit: 60
sensors: light, bumper
add-lights: true
---

In his book *Vehicles*, the neuroscientist Valentino Braitenberg imagined very simple robots: two light sensors, two wheels, and wires connecting them. No program, no memory, no plan. Yet people watching these vehicles describe them as **afraid**, **aggressive** or **in love**. The behavior *emerges* from the wiring and the environment.

Our robot has two light sensors, `robot.light.left` and `robot.light.right`, pointing 40° to each side. A sensor reads a larger number the closer and more directly it faces the light (about 0.5 in the dark, up to around 100 right next to the light).

Instead of `drive`, set each wheel's speed directly:

```python
robot.set_wheels(left_speed, right_speed)  # meters per second, up to 0.5
```

A wheel that spins faster than the other makes the robot turn *toward the slower side*.

## Vehicle 2a: "Fear"

Connect each sensor to the wheel **on the same side**: the brighter the light on the left, the faster the left wheel turns. Try it (this is what the starter code does). What does the robot do when it sees the light? Does it look afraid?

## Vehicle 2b: "Aggression"

Now **cross** the wires: the left sensor drives the right wheel and the right sensor drives the left wheel. Now what happens? How is it different from "Fear"?

## Vehicle 3a: "Love"

**Uncross** the wires again, so each sensor drives the wheel on its own side, but make them **inhibitory**: more light makes a wheel go *slower*, for example `speed = 0.4 - 0.01 * light` (keep it from going below zero with `clamp`). Describe this vehicle's behavior.

## Think about it

- Which words would you use to describe each vehicle? Is the robot *really* afraid?
- Where is the "fear" in the code? This is what roboticists mean by **emergent behavior**: behavior that is not written anywhere explicitly, but appears from the interaction of a simple system with its environment.
- What would happen with two lights? **Click an empty spot on the map** to add a light, then press **Run**. (Click a light to remove it.) Try each vehicle with the lights close together and far apart.

```map
####################
#                  #
#                  #
#            L     #
#                  #
#                  #
#                  #
# >                #
#                  #
####################
```

```python starter
# Vehicle 2a, "fear": each sensor drives the wheel on its own side.
def step(robot):
    left = robot.light.left
    right = robot.light.right
    k = 0.02  # how strongly light drives the wheels
    robot.set_wheels(0.05 + k * left, 0.05 + k * right)
```
