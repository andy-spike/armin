import random, math


def cr(P, n=14):
    if len(P) == 2:
        P = [P[0], ((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2), P[1]]
    Q = (
        [(2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1])]
        + P
        + [(2 * P[-1][0] - P[-2][0], 2 * P[-1][1] - P[-2][1])]
    )
    o = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1 : i + 3]
        for k in range(n):
            t = k / n
            o.append(
                tuple(
                    0.5
                    * (
                        2 * b[j]
                        + (c[j] - a[j]) * t
                        + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
                        + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t**3
                    )
                    for j in (0, 1)
                )
            )
    return o + [P[-1]]


def sm(r, n, step):
    k = [r.uniform(-1, 1) for _ in range(n // step + 3)]
    return [k[i // step] * (1 - (i % step) / step) + k[i // step + 1] * ((i % step) / step) for i in range(n)]


IN = "#141414"


def shape(P, c=IN, seed=0, wob=1.6, n=8, attr=""):
    r = random.Random(seed * 31 + int(P[0][0]))
    k = len(P)
    o = []
    for i in range(k):
        a, b, e, d = P[i - 1], P[i], P[(i + 1) % k], P[(i + 2) % k]
        for s in range(n):
            t = s / n
            o.append(
                tuple(
                    0.5
                    * (
                        2 * b[j]
                        + (e[j] - a[j]) * t
                        + (2 * a[j] - 5 * b[j] + 4 * e[j] - d[j]) * t * t
                        + (3 * b[j] - a[j] - 3 * e[j] + d[j]) * t**3
                    )
                    + r.uniform(-wob, wob) * 0.35
                    for j in (0, 1)
                )
            )
    return f'<path fill="{c}" {attr} d="M' + "L".join(f"{x:.1f} {y:.1f}" for x, y in o) + 'Z"/>'


def ell(cx, cy, rx, ry, n=10, a0=0):
    return [
        (cx + rx * math.cos(a0 + 6.2832 * i / n), cy + ry * math.sin(a0 + 6.2832 * i / n)) for i in range(n)
    ]
