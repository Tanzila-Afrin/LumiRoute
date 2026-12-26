// Grid world and A* planner. A plain script, so the page also works when opened by double-clicking.
(() => {
const W = 60, H = 40, CELL = 0.5, RANGE = 14;      // 30 m x 20 m; lamp range in cells

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const id = (x, y) => y * W + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

function makeWorld(seed) {
  const rnd = random(seed), wall = new Uint8Array(W * H);
  for (let x = 9; x < W - 8; x += 9) {                  // shelf rows with gaps to drive through
    const gaps = [3 + Math.floor(rnd() * 12), 22 + Math.floor(rnd() * 12)];
    for (let y = 4; y < H - 4; y++) {
      if (gaps.some(g => y >= g && y < g + 5)) continue;
      wall[id(x, y)] = wall[id(x + 1, y)] = 1;
    }
  }
  const lamps = [];
  for (const x of [4, 22, 40, 55])
    for (const y of [6, 20, 33])
      if (rnd() < 0.7) lamps.push({ x, y: y + Math.floor(rnd() * 3) - 1, on: true });
  return { wall, lamps, start: { x: 2, y: 2 }, goal: { x: W - 3, y: H - 3 } };
}

function visible(wall, x0, y0, x1, y1) {                // shelves cast shadows
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
  for (let i = 1; i < steps; i++) {
    const x = Math.round(x0 + (x1 - x0) * i / steps), y = Math.round(y0 + (y1 - y0) * i / steps);
    if ((x !== x1 || y !== y1) && wall[id(x, y)]) return false;
  }
  return true;
}

// Light level 0..1 in every cell (a simplified model, not physical photometry)
function lightMap({ wall, lamps }, ambient = 0.04) {
  const light = new Float32Array(W * H).fill(ambient);
  for (const lamp of lamps) {
    if (!lamp.on) continue;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const d = Math.hypot(x - lamp.x, y - lamp.y);
        if (d < RANGE && visible(wall, lamp.x, lamp.y, x, y))
          light[id(x, y)] = Math.min(1, light[id(x, y)] + (1 - d / RANGE) * 1.2);
      }
  }
  return light;
}

// Cells the robot centre may not enter: obstacles grown by one cell for the robot's width
function blockedCells(wall) {
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!wall[id(x, y)]) continue;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          if (inside(x + dx, y + dy)) out[id(x + dx, y + dy)] = 1;
    }
  return out;
}

// 8-connected A*. darkPenalty = 0 gives the shortest route.
function plan(blocked, light, start, goal, darkPenalty = 0) {
  if (blocked[id(goal.x, goal.y)]) return null;
  const cost = new Float64Array(W * H).fill(Infinity), from = new Int32Array(W * H).fill(-1);
  const done = new Uint8Array(W * H), heap = [];
  const h = (x, y) => {
    const dx = Math.abs(x - goal.x), dy = Math.abs(y - goal.y);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  const push = (f, n) => {
    let i = heap.push([f, n]) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]]; i = p;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        let c = 2 * i + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
        if (heap[i][0] <= heap[c][0]) break;
        [heap[i], heap[c]] = [heap[c], heap[i]]; i = c;
      }
    }
    return top[1];
  };
  cost[id(start.x, start.y)] = 0;
  push(h(start.x, start.y), id(start.x, start.y));
  while (heap.length) {
    const n = pop();
    if (done[n]) continue;
    done[n] = 1;
    const x = n % W, y = (n / W) | 0;
    if (x === goal.x && y === goal.y) {
      const path = [];
      for (let c = n; c >= 0; c = from[c]) path.push({ x: c % W, y: (c / W) | 0 });
      return path.reverse();
    }
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if ((!dx && !dy) || !inside(nx, ny) || blocked[id(nx, ny)]) continue;
        if (dx && dy && (blocked[id(x, ny)] || blocked[id(nx, y)])) continue;   // no corner cutting
        const m = id(nx, ny);
        const next = cost[n] + Math.hypot(dx, dy) * (1 + darkPenalty * (1 - light[m]));
        if (next < cost[m]) { cost[m] = next; from[m] = n; push(next + h(nx, ny), m); }
      }
  }
  return null;
}

function measure(path, light) {
  if (!path) return null;
  let length = 0, sum = 0, dark = 0;
  path.forEach((p, i) => {
    if (i) length += Math.hypot(p.x - path[i - 1].x, p.y - path[i - 1].y) * CELL;
    sum += light[id(p.x, p.y)];
    if (light[id(p.x, p.y)] < 0.3) dark++;
  });
  return { length, light: sum / path.length, dark: dark / path.length };
}

globalThis.Planner = { W, H, CELL, RANGE, random, id, inside, makeWorld, lightMap, blockedCells, plan, measure };
})();
