import type { Dock } from "./data.ts";
export type Move = {
  origin: number;
  destination: number;
  bikes: number;
  metres: number;
  shortage: number;
};
type Edge = { to: number; cost: number; cap: number; reverse: number };
export function distance(a: Dock, b: Dock) {
  const r = Math.PI / 180;
  const h =
    Math.sin(((a.lat! - b.lat!) * r) / 2) ** 2 +
    Math.cos(a.lat! * r) *
      Math.cos(b.lat! * r) *
      Math.sin(((a.lon! - b.lon!) * r) / 2) ** 2;
  return Math.round(12742000 * Math.asin(Math.sqrt(h)));
}
// Successive shortest paths on the residual graph. Reverse edges let later
// augmentations reassign stock rather than committing to a greedy first match.
export function optimise(
  docks: Dock[],
  fill: number,
  radius: number,
  budget: number,
  change: number,
  capacity: number,
) {
  const g: Edge[][] = Array.from({ length: docks.length + 2 }, () => []);
  const add = (i: number, j: number, cap: number, cost: number) => {
    const f = { to: j, cost, cap, reverse: g[j].length };
    g[j].push({ to: i, cost: -cost, cap: 0, reverse: g[i].length });
    g[i].push(f);
    return f;
  };
  const supply: number[] = [],
    need: number[] = [];
  const balance = docks.map((d, i) => {
    if (!d.capacity || !d.lat) return 0;
    const cap = capacity || d.capacity,
      start = Math.round((cap * fill) / 100);
    const deficit =
      Math.max(0, Math.round((d.outbound - d.inbound) * (1 + change / 100))) -
      start;
    if (deficit > 0) {
      need.push(i);
      add(i + 2, 1, Math.min(cap - start, deficit), 0);
    }
    if (deficit < -2) {
      supply.push(i);
      add(0, i + 2, -deficit - 2, 0);
    }
    return deficit;
  });
  const links: { i: number; j: number; f: Edge }[] = [];
  for (const i of supply)
    for (const j of need) {
      const dist = distance(docks[i], docks[j]);
      if (dist <= radius * 1000)
        links.push({ i, j, f: add(i + 2, j + 2, budget, dist) });
    }
  let sent = 0;
  while (sent < budget) {
    const dist = g.map(() => Infinity),
      queue = [0],
      prev: number[] = [],
      edges: Edge[] = [],
      inQ = new Set(queue);
    dist[0] = 0;
    for (let k = 0; k < queue.length; k++) {
      const u = queue[k];
      inQ.delete(u);
      for (const e of g[u]) {
        if (e.cap <= 0 || dist[u] + e.cost >= dist[e.to]) continue;
        dist[e.to] = dist[u] + e.cost;
        prev[e.to] = u;
        edges[e.to] = e;
        if (!inQ.has(e.to)) {
          queue.push(e.to);
          inQ.add(e.to);
        }
      }
    }
    if (!edges[1]) break;
    let push = budget - sent;
    for (let u = 1; u !== 0; u = prev[u]) push = Math.min(push, edges[u].cap);
    for (let u = 1; u !== 0; u = prev[u]) {
      const e = edges[u];
      e.cap -= push;
      g[u][e.reverse].cap += push;
    }
    sent += push;
  }
  const moves: Move[] = links
    .map(({ i, j, f }) => ({
      origin: docks[i].id,
      destination: docks[j].id,
      metres: f.cost,
      bikes: g[f.to][f.reverse].cap,
      shortage: balance[j],
    }))
    .filter((m) => m.bikes)
    .sort((a, b) => b.shortage - a.shortage);
  const before = need.reduce((a, i) => a + balance[i], 0);
  return {
    before,
    after: before - sent,
    moves,
    bikeKm: moves.reduce((a, m) => a + m.metres * m.bikes, 0) / 1000,
    balance,
  };
}
