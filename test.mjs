import test from "node:test";
import assert from "node:assert/strict";
import "./planner.js";
const { makeWorld, lightMap, blockedCells, plan, measure, id } = globalThis.Planner;

const setup = seed => { const w = makeWorld(seed); return { w, light: lightMap(w), blocked: blockedCells(w.wall) }; };

test("same seed gives the same warehouse", () => assert.deepEqual(makeWorld(5), makeWorld(5)));

test("routes exist and never enter blocked cells", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const { w, light, blocked } = setup(seed);
    for (const penalty of [0, 3]) {
      const path = plan(blocked, light, w.start, w.goal, penalty);
      assert.ok(path, `no path for seed ${seed}`);
      assert.ok(path.every(p => !blocked[id(p.x, p.y)]));
    }
  }
});

test("light-aware route is never shorter and never costs more darkness", () => {
  const darkness = (p, light) => p.slice(1).reduce((s, c, i) =>
    s + Math.hypot(c.x - p[i].x, c.y - p[i].y) * (1 - light[id(c.x, c.y)]), 0);
  for (let seed = 1; seed <= 30; seed++) {
    const { w, light, blocked } = setup(seed);
    const a = plan(blocked, light, w.start, w.goal, 0), b = plan(blocked, light, w.start, w.goal, 3);
    assert.ok(measure(b, light).length >= measure(a, light).length - 1e-6);
    assert.ok(darkness(b, light) <= darkness(a, light) + 1e-6);
  }
});

test("replanned route avoids a new crate", () => {
  const { w, light } = setup(3);
  const first = plan(blockedCells(w.wall), light, w.start, w.goal, 3);
  const mid = first[first.length >> 1];
  w.wall[id(mid.x, mid.y)] = 1;
  const blocked = blockedCells(w.wall);
  const second = plan(blocked, light, w.start, w.goal, 3);
  assert.ok(second && second.every(p => !blocked[id(p.x, p.y)]));
});
