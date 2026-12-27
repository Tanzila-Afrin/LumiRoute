<div align="center">

# 🚗💡 LumiRoute

### The shortest route isn't always the one a robot can see.

A browser-based 3D simulation of a warehouse robot car that weighs **light** as well as **distance** when planning its path.

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white)
![Planner](https://img.shields.io/badge/Planner-A*-38e8c6)
![Build](https://img.shields.io/badge/Build_step-none-2f6fed)

**[Open the live demo](https://tanzila-afrin.github.io/LumiRoute/)**

<img src="docs/night.png" alt="Night view of LumiRoute showing the robot, routes, and map" width="90%">

</div>

---

## 💭 Why

A camera-guided robot struggles when it cannot see. LumiRoute asks a simple question:
**is it worth driving a little further to stay in the light?**

In the default night warehouse:

| | 🟠 Shortest route | 🟢 Light-aware route |
|---|:---:|:---:|
| Length | 38.0 m | 41.0 m |
| Average light | 72% | 90% |
| Distance in the dark | 16% | **0%** |

About 8% more driving keeps the robot out of the dark. This is one layout in a simplified
simulation, so treat it as an example rather than a general result.

## ✨ Features

- 🧭 **Two planners side by side:** shortest path and light-aware path
- 🌗 **Day and night** with lamps, shadows and automatic headlights
- 🚘 **Car-like driving** with steering, braking and reverse, or autopilot
- 📦 **Live replanning** when you drop a crate, switch a lamp or move the goal
- 🗺️ **Map view** showing the light values the planner uses
- 🎥 **Three cameras:** chase, robot and free orbit
- 🔊 **Sounds** generated in code: motor, horn, reverse beep and bumps
- 📊 **CSV export** of the drive for your own analysis

## 📸 Screenshots

<div align="center">
<img src="docs/night.png" alt="LumiRoute at night, with the robot, shortest route, light-aware route, and map" width="90%">
</div>

The screenshot shows the chase camera, automatic headlights, orange shortest route,
green light-aware route, and the top-down light map.

## 🎬 Demo video

<div align="center">
<video src="docs/demo.webm" controls muted width="90%">
  <a href="docs/demo.webm">Watch the LumiRoute demo</a>
</video>
</div>

[Watch the demo directly](docs/demo.webm)

## 🚀 Getting started

No installation or build step is required. Open [`index.html`](index.html) directly,
or serve the project locally:

```bash
python -m http.server 4173
```

Then visit `http://localhost:4173`. An internet connection is needed to load Three.js
from the jsDelivr CDN.

```bash
node --test test.mjs   # run the planner tests
```

## 🌐 Live demo

The project is designed for GitHub Pages:

**[https://tanzila-afrin.github.io/LumiRoute/](https://tanzila-afrin.github.io/LumiRoute/)**

To enable it on GitHub, open **Settings → Pages**, select **Deploy from a branch**,
and choose the repository's default branch with `/ (root)` as the folder.

## 🎮 Controls

| Action | Key |
|---|---|
| Drive, steer, reverse | `W` `A` `S` `D` or arrow keys (on-screen arrows on phones) |
| Brake | `Space` |
| Day / night | `N` |
| Headlights | `H` |
| Change camera | `C` |
| Swap main view and map | `M` |
| Horn / mute | `F` / `B` |

Click the floor or map to set a goal, drop a crate or switch a lamp.
If it runs slowly, set **Graphics** to **Low**.

## 🧠 How it works

```mermaid
flowchart LR
    A[Warehouse layout<br>racks, crates, lamps] --> B[Light map]
    A --> C[Blocked cells]
    B --> D[A* planner]
    C --> D
    D --> E[Robot follows route]
    E -->|something changes| A
```

The floor is a 60 × 40 grid of 0.5 m cells. Lamp light fades with distance and is blocked
by shelves. A* searches in eight directions, with obstacles enlarged to leave room for the robot:

```
step cost = distance × (1 + penalty × darkness)
```

With `penalty = 0` this is an ordinary shortest path. Raising it makes the robot more
willing to take a detour through lit areas.

## 📁 Project structure

| File | Purpose |
|---|---|
| `index.html` | 3D scene, driving, controls and interface |
| `planner.js` | Warehouse generator, light model and A* |
| `sound.js` | Synthesised sound effects |
| `test.mjs` | Planner tests |
| `docs/` | Screenshots used in this README |

## ⚠️ Limitations

- Lighting and driving physics are simplified and not physically accurate.
- There is no physical robot and no AI detection: obstacle positions come from the simulation.
- Headlights are visual only and do not change the planned route.
- By day the two routes are nearly the same, because everything is lit.

## 🔭 Possible next steps

- Test many warehouse layouts and report average results
- Let headlights affect the planner's light model
- Add a VR view with WebXR

## 🙏 Credits

Inspired by Azizul Abedin Azmi's ARES Rover Lab (path planning with replanning).
Built with [Three.js](https://threejs.org/) and AI assistance.
