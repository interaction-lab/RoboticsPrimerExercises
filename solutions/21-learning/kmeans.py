def init_means(points, k):
    return random.sample(points, k)


def assign_points(points, means):
    result = []
    for p in points:
        distances = [distance(p, m) for m in means]
        result.append(distances.index(min(distances)))
    return result


def update_means(points, assignment, k):
    means = []
    for j in range(k):
        members = [p for p, a in zip(points, assignment) if a == j]
        if members:
            means.append((mean(p.x for p in members), mean(p.y for p in members)))
        else:
            means.append(random.choice(points))
    return means
