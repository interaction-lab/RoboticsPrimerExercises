---
title: k-means clustering
description: use unsupervised learning to cluster points
book: Chapter 21 (learning — unsupervised learning)
world: kmeans
time-limit: 30
true-clusters: 4
points-per-cluster: 30
round-time: 0.5
slider: k 1 8 3 1
check: kmeans-init-from-points
check: kmeans-converged
---

Not all learning needs rewards or a teacher. In **unsupervised learning**, the robot looks at a pile of data and finds structure in it by itself. A classic example is **clustering**: grouping data points that are close together.

Imagine a robot that has recorded where it found charging stations, or where people tend to stand in a room. Clustering turns hundreds of measurements into a handful of "places".

The picture on the right shows the data points (gray). **k-means** finds *k* groups (clusters). Each cluster has a **mean** (its center), drawn as a big colored ✕.

## The algorithm

1. **Initialize**: put the *k* means somewhere.
2. **Assign**: put every point in the cluster whose mean is **closest** to it.
3. **Update**: move every mean to the **average position** of the points in its cluster.
4. Repeat steps 2 and 3 until nothing changes any more.

The playground calls your functions and runs one round (assign + update) every half second, so you can watch the means move. When the clusters stop changing, the run ends and your answer is checked.

## Your task

Write three functions:

- `init_means(points, k)` — return a list of *k* means. The starter code puts them at random positions. Change it so that **each mean starts on a randomly chosen data point** (and try not to pick the same point twice).
- `assign_points(points, means)` — return a list with one number per point: the index (0 to k−1) of the closest mean. `distance(a, b)` helps.
- `update_means(points, assignment, k)` — return the new list of *k* means: for each cluster, the average `x` and average `y` of its points. If a cluster has no points, leave that mean somewhere sensible (for example on a random point).

Every point `p` has a `p.x` and a `p.y`; so does every mean. Make a new one with `Point(x, y)`.

Change *k* with the slider, then press **Run** again.

## Think about it

- Which *k* fits this data best? Watch the **total error** in the Plot tab (the sum of squared distances from each point to its mean). What happens to the error as *k* grows? Why can't we just choose the *k* with the smallest error?
- Run with the same *k* several times. Do you always get the same clusters? Why not? Is starting on random data points better or worse than random positions?
- How would *you* choose *k* for data you have never seen before?

*This exercise is a port of the k-means exercise in Tom Groechel's Unity Robotics Primer workbook.*

```python starter
# points: a list of points, each with .x and .y between 0 and 10

def init_means(points, k):
    # Starts each mean at a random position.
    # TODO: start each mean on a randomly chosen data point instead.
    means = []
    for j in range(k):
        means.append(Point(random.uniform(0, 10), random.uniform(0, 10)))
    return means


def assign_points(points, means):
    # TODO: for each point, find the index of the closest mean.
    return [0 for p in points]


def update_means(points, assignment, k):
    # TODO: move each mean to the average of the points assigned to it.
    means = []
    for j in range(k):
        means.append(Point(5, 5))
    return means
```
