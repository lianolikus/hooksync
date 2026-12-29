"""HookYarn's local pattern, counter and signal model. Runs in CPython or Skulpt."""


def advance(row, stitch, targets, change, automatic):
    """Return one-based row, new stitch and completion, preserving manual edge stops."""
    target = targets[row - 1]
    value = max(0, stitch + change)
    if automatic and target and value >= target:
        if row == len(targets):
            return [row, target, True]
        return [row + 1, 0, False]
    return [row, min(value, target) if target else value, False]


def expand(groups):
    """Unroll consecutive, identical pattern rows into independently editable rows."""
    rows = []
    for group in groups:
        count = int(group.get('count') or 0)
        repeat = int(group.get('repeat', 1))
        instruction = str(group.get('instruction') or '').strip()
        if not instruction or count < 0 or count > 5000 or repeat < 1:
            return []
        if repeat + len(rows) > 600:
            return []
        for _ in range(repeat):
            step = {'count': count, 'instruction': instruction}
            for key in ['page', 'seconds']:
                position = int(group.get(key, 0) or 0)
                if position > 0:
                    step[key] = position
            rows.append(step)
    return rows


def pace(intervals, base):
    """Median recent inter-stitch time ignores pauses and double triggers."""
    usable = sorted([t for t in intervals[-12:] if 0.38 < t < 15])
    if len(usable) < 2:
        return base
    seconds = usable[len(usable) // 2]
    return round(max(0.65, min(1.45, base * (2.4 / seconds) ** 0.23)), 2)


def distance(a, b):
    return sum([(x - y) ** 2 for x, y in zip(a, b)]) ** 0.5


def train(quiet, slots):
    """Learn sound prototypes and environmental negatives from labelled FFT windows.

    Feature zero is log signal strength (dB), followed by normalized band energies.
    Learn one peak per gesture to avoid treating the ensuing drag as a second stitch.
    """
    if len(quiet) < 8 or len(slots) < 4:
        return []
    by_power = sorted(quiet, key=lambda x: x[0])
    floor = by_power[int(len(by_power) * 0.9)][0]
    peaks = [max(s, key=lambda x: x[0]) for s in slots if s]
    usable = [p for p in peaks if p[0] > floor + 5 and p[0] > -93]
    if len(usable) < 3:
        return []
    positives = [p[1:] for p in usable]
    negatives = [q[1:] for q in by_power[-8:]]
    nearest = []
    for i, a in enumerate(positives):
        nearest.append(min([distance(a, b) for j, b in enumerate(positives) if j != i]))
    radius = max(0.13, min(0.58, sorted(nearest)[len(nearest) // 2] * 1.65 + 0.045))
    signal = sorted([p[0] for p in usable])[len(usable) // 2]
    return [floor + max(4, (signal - floor) * 0.44), positives, negatives, radius]


def matches(model, sample, sensitivity):
    """Nearest-neighbour classification with a rejection radius for unfamiliar noise."""
    if not model or sample[0] < model[0] - sensitivity * 4:
        return False
    bands = sample[1:]
    yes = min([distance(bands, p) for p in model[1]])
    no = min([distance(bands, q) for q in model[2]])
    return yes <= model[3] * (1 + sensitivity * 0.2) and yes < no + 0.08
