"""Morning planning scenario. Integer min-cost max-flow, costs in bike-metres."""

from math import asin, cos, floor, radians, sin, sqrt

import networkx as nx


def metres(a, b):
    x, y = radians(a["lat"]), radians(b["lat"])
    h = (
        sin((x - y) / 2) ** 2
        + cos(x) * cos(y) * sin(radians(a["lon"] - b["lon"]) / 2) ** 2
    )
    return round(12742000 * asin(sqrt(h)))


def simulate(base, change, loss, unit):
    projected = round(base * (1 + change / 100))
    capacity = round(base * (1 - loss / 100))
    return dict(
        baseline=base,
        simulated=projected,
        delta=projected - base,
        capacity=capacity,
        extraUnits=max(0, -((capacity - projected) // unit)),
    )


def allocate(docks, fill=35, radius=3, budget=100, change=0, capacity=0):
    g = nx.DiGraph()
    g.add_edge("root", "stock", capacity=budget, weight=0)
    g.add_node("sink")
    demand = {}
    supply = {}
    for d in docks:
        if not d.get("capacity") or "lat" not in d:
            continue
        cap = capacity or d["capacity"]
        start = floor(cap * fill / 100 + 0.5)
        target = max(
            0, floor((d["outbound"] - d["inbound"]) * (1 + change / 100) + 0.5)
        )
        if target > start:
            demand[d["id"]] = (d, target - start)
            g.add_edge(d["id"], "sink", capacity=min(cap, target) - start, weight=0)
        elif start > target + 2:
            supply[d["id"]] = (d, start - target - 2)
            g.add_edge("stock", d["id"], capacity=start - target - 2, weight=0)
    for i, (a, n) in supply.items():
        for j, (b, k) in demand.items():
            dist = metres(a, b)
            if dist <= 1000 * radius:
                g.add_edge(i, j, capacity=min(n, k), weight=dist)
    flow = nx.max_flow_min_cost(g, "root", "sink")
    moves = [
        dict(
            origin=i,
            destination=j,
            bikes=n,
            metres=g[i][j]["weight"],
            shortage=demand[j][1],
        )
        for i in supply
        for j, n in flow[i].items()
        if n
    ]
    moves.sort(key=lambda x: -x["shortage"])
    need = sum(n for _, n in demand.values())
    return dict(
        before=need,
        after=need - sum(r["bikes"] for r in moves),
        moves=moves,
        bikeKm=sum(r["bikes"] * r["metres"] for r in moves) / 1000,
    )
