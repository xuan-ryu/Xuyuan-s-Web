// Project the same curved culms as the vertex shader. Each joint inherits
// its parent's rigid rotation, so the lengths between nodes stay constant.
import { bambooBranches } from "./bamboo-branches";

export type Point = { x: number; y: number };
export type Seat = Point & { bone: number; u: number };
export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));
export function framing(width: number, height: number) {
  const aspect = width / height;
  const w = clamp(0.54 * aspect, 0.36, 1),
    h = Math.min(1, 2.04 / aspect);
  const mix = clamp((aspect - 0.48) / 0.87);
  const x = (0.604 - 0.029 * mix * mix * (3 - 2 * mix)) * (1 - w);
  return [x, (1 - h) * 0.5, w, h] as const;
}

export function createRig() {
  const nodes = bambooBranches();
  const transforms = new Float32Array(4 * nodes.length);
  const seats: Seat[] = [];
  const bends = new Float32Array(nodes.length);
  const joints = nodes.map((n, bone) => {
    const parent = nodes[n.parent] ?? n;
    const dx = n.x - parent.x,
      dy = n.y - parent.y;
    const arc = (n.bow * 4) / (Math.hypot(dx, dy) || 1);
    function project(t: number) {
      const d = 1 + 0.4 * (parent.depth + (n.depth - parent.depth) * t - 0.24);
      return {
        x: 844.5 + (parent.x + dx * t - dy * arc * t * (1 - t) - 844.5) / d,
        y: 417 + (parent.y + dy * t + dx * arc * t * (1 - t) - 417) / d,
      };
    }
    const base = project(0),
      tip = project(1);
    if (!n.leaf && n.parent >= 0) {
      for (let i = 0; i <= 24; i++) seats.push({ ...project(i / 24), bone, u: i / 24 });
    }
    return { base, tip, angle: 0, parent: n.parent, leaf: n.leaf };
  });
  let amount = 0,
    velocity = 0;
  function transform(p: Point, bone: number) {
    const i = bone * 4;
    return {
      x: p.x * transforms[i] - p.y * transforms[i + 1] + transforms[i + 2],
      y: p.x * transforms[i + 1] + p.y * transforms[i] + transforms[i + 3],
    };
  }
  function position(p: Seat) {
    return transform(p, p.bone);
  }
  function load(p: Seat) {
    // More rotation at joints closer to the applied force. A short reach
    // limits travel near the base and keeps the root planted.
    bends.fill(0);
    let weight = 1,
      total = 0;
    for (let i = p.bone; nodes[i].parent >= 0; i = nodes[i].parent) {
      bends[i] = weight * Math.sign(p.x - joints[i].base.x);
      total += weight;
      weight *= 0.76;
    }
    let lever = 0;
    for (let i = 0; i < bends.length; i++) {
      bends[i] /= total;
      lever += (p.x - joints[i].base.x) * bends[i];
    }
    return Math.max(230, lever);
  }
  function step(dt: number, target: number | null) {
    const steps = Math.ceil(dt * 120);
    for (let k = 0; k < steps; k++) {
      const h = dt / steps;
      const acceleration =
        target === null ? -178 * amount - 13 * velocity : 920 * (target - amount) - 56 * velocity;
      velocity += acceleration * h;
      amount += velocity * h;
    }
    for (let i = 0; i < joints.length; i++) {
      const n = joints[i],
        j = 4 * i;
      const angle = (n.angle = (joints[n.parent]?.angle ?? 0) + amount * bends[i]);
      const c = Math.cos(angle),
        s = Math.sin(angle);
      const pivot = n.parent < 0 ? n.base : transform(n.base, n.parent);
      transforms[j] = c;
      transforms[j + 1] = s;
      transforms[j + 2] = pivot.x - c * n.base.x + s * n.base.y;
      transforms[j + 3] = pivot.y - s * n.base.x - c * n.base.y;
    }
  }
  step(0, null);
  function slope(p: Seat) {
    const { base, tip, angle } = joints[p.bone];
    return clamp(
      ((Math.atan((tip.y - base.y) / (tip.x - base.x || 0.01)) + angle) * 180) / Math.PI,
      -55,
      55,
    );
  }
  return {
    transforms,
    seats,
    position,
    load,
    step,
    slope,
    land(p: Seat, force: number) {
      if (Math.abs(amount) > 0.015) return;
      load(p);
      velocity = force;
    },
    reset() {
      amount = velocity = 0;
      step(0, null);
    },
  };
}
export type Rig = ReturnType<typeof createRig>;
