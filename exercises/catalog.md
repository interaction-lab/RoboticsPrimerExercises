# The Robotics Primer Workbook

> Hands-on coding exercises for *The Robotics Primer* by Maja J. Matarić (MIT Press). These exercises are designed to accompany the book, and they should run directly in your browser!

Each exercise matches one or more chapters of *The Robotics Primer*. Start with **Hello, Robot!** — it explains how the robot is programmed. After that, the chapters can be done in any order.

## Getting Started
- [Hello, Robot!](00-getting-started/hello-robot.md)
- [Robot API cheat sheet](00-getting-started/cheat-sheet.md)

## Robot Components (Chapters 3–4)
- [Sensors, effectors and actuators](03-robot-components/sensor-space.md)

## Locomotion (Chapters 5–6)
- [Drive in a square](05-locomotion/square-odometry.md)
- [Path following](05-locomotion/line-following.md)
- [Homing](05-locomotion/homing.md)
- [Teleoperation](05-locomotion/teleoperation.md)
- [Parking a holonomic robot](05-locomotion/holonomic.md)
- [Parking a non-holonomic robot](05-locomotion/non-holonomic.md)

## Sensors (Chapters 7–9)
- [Sensors and levels of processing](07-sensors/levels-of-processing.md)
- [Infrared sensor: calibration and obstacle avoidance](07-sensors/infrared.md)
- [Sonar sensor: calibration and obstacle avoidance](07-sensors/sonar.md)
- [Infrared and sonar: multisensor wall following](07-sensors/ir-sonar-wall-following.md)
- [Laser range finder: obstacle avoidance](07-sensors/laser-avoidance.md)
- [Laser range finder: follow another robot](07-sensors/laser-following.md)
- [Camera: color blob tracking](07-sensors/blob-tracking.md)
- [Camera and sonar: person following](07-sensors/person-following.md)

## Feedback Control (Chapter 10)
- [Proportional (P) control](10-feedback-control/p-control.md)
- [Proportional-derivative (PD) control](10-feedback-control/pd-control.md)
- [PID control](10-feedback-control/pid-control.md)
- [Balancing an inverted pendulum](10-feedback-control/pendulum.md)

## Deliberative Control and Navigation (Chapters 13 and 19)
- [Path planning on a grid map](13-deliberative/grid-path-planning.md)
- [Topological path planning](13-deliberative/topological-planning.md)
- [Building a map](13-deliberative/maze-mapping.md)

## Reactive Control (Chapter 14)
- [Safety and obstacle avoidance](14-reactive/obstacle-avoidance.md)
- [Wall following](14-reactive/wall-following.md)

## Hybrid Control (Chapter 15)
- [Plan, then react](15-hybrid/plan-and-react.md)
- [Room coverage](13-deliberative/room-coverage.md)

## Behavior-Based Control (Chapters 16–17)
- [Go to a goal while avoiding obstacles](16-behavior-based/goal-and-avoid.md)
- [Wall following, revisited](16-behavior-based/wall-following-behaviors.md)

## Emergent Behavior (Chapter 18)
- [Braitenberg vehicles](18-emergent/braitenberg.md)
- [Flocking](16-behavior-based/flocking.md)

## Group Robotics (Chapter 20)
- [Aggregation](20-group/aggregation.md)
- [Dispersion](20-group/dispersion.md)
- [Predator and prey](20-group/predator-prey.md)
- [Herding](20-group/herding.md)
- [Formations](20-group/formations.md)

## Learning (Chapter 21)
- [Learning to follow a line](21-learning/learn-line-following.md)
- [Learning to stop before obstacles](21-learning/learn-to-stop.md)
- [k-means clustering](21-learning/kmeans.md)

---

Based on the original Robotics Primer Workbook (USC Interaction Lab, 2007) and Tom Groechel's Unity workbook. Exercises are plain text files in the `exercises/` folder. See the [README](README.md) to add or change one.
