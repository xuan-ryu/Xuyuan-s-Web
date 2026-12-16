// Sample the culms and blades in their rest pose. Each point retains its
// parent, local surface direction and atlas coordinate for the entire motion.
import { bambooBranches } from "./bamboo-branches";

// Atlas rectangles centred at each petiole, before leaf roll.
const blades = [
  [32, 164, 731],
  [795, 164, 722],
  [24, 412, 742],
  [800, 421, 716],
  [24, 661, 736],
  [792, 657, 726],
  [29, 894, 730],
  [791, 894, 732],
];

export const stride = 14;
export function createWind(width: number, height: number, pitch: number, crop: readonly number[]) {
  const nodes = bambooBranches();
  const sx = width / (1689 * crop[2] * pitch),
    sy = height / (834 * crop[3] * pitch);
  const points: number[] = [];
  for (const [i, n] of nodes.entries()) {
    if (n.parent < 0) continue;
    const start = nodes[n.parent];
    const phase = i * 2.39996;
    const atlas = blades[(i * 5 + Math.floor(i / 8)) % 8];
    const dx = n.x - start.x,
      dy = n.y - start.y;
    const length = Math.hypot(dx, dy);
    const nx = -dy / length,
      ny = dx / length;
    const tone = n.density * (1.07 - 0.29 * n.depth);
    const twist = Math.cos(phase * 0.81);
    const d0 = 1 + 0.4 * (start.depth - 0.24),
      d1 = 1 + 0.4 * (n.depth - 0.24);
    const ex = ((n.x - 844.5) / d1 - (start.x - 844.5) / d0) * sx;
    const ey = ((n.y - 417) / d1 - (start.y - 417) / d0) * sy;
    const reach = Math.hypot(ex, ey);
    const rows = Math.max(1, Math.round(reach));
    // Project the spacing perpendicular to the cane, even on a tall crop.
    const across = Math.abs(nx * sx * ey - ny * sy * ex) / Math.max(1, reach);
    for (let j = 0; j < rows; j++) {
      const t = (j + 0.5) / rows;
      const arc = 4 * n.bow * t * (1 - t) * (n.leaf ? 1 + 0.43 * (0.48 - t) : 1);
      const x = start.x + dx * t + nx * arc;
      const y = start.y + dy * t + ny * arc;
      const z = 480 * (start.depth + (n.depth - start.depth) * t);
      const roll = 0.54 * Math.sin(phase) + 0.83 * twist * (t - 0.4);
      const node = Math.exp(-Math.pow((t - 0.948) * 26, 2));
      const radius = n.leaf
        ? n.base * 0.85
        : Math.max(1.48, 0.5 * (n.base + (n.tip - n.base) * t)) *
          (1 - 0.055 * Math.sin(t * Math.PI) + 0.22 * node);
      const span = ((2 * radius * across) / (d0 + (d1 - d0) * t)) * (n.leaf ? Math.cos(roll) : 1);
      const columns = Math.max(1, Math.round(span));
      for (let k = 0; k < columns; k++) {
        const zig = columns === 1 ? 0 : ((j % 2) - 0.5) * 0.44;
        const s = (2 * (k + 0.5 + zig)) / columns - 1;
        const fold = 0.55 * Math.abs(s) - 0.165 * s * s;
        const angle = n.leaf ? roll + Math.atan(0.55 * Math.tanh(s * 8) - 0.33 * s) : Math.asin(s);
        const side = n.leaf ? s * Math.cos(roll) - fold * Math.sin(roll) : s;
        const depth = n.leaf ? s * Math.sin(roll) + fold * Math.cos(roll) : -Math.cos(angle);
        points.push(
          x + nx * side * radius,
          y + ny * side * radius,
          z + depth * radius,
          n.leaf ? tone : -tone,
          t,
          s,
          (atlas[0] + atlas[2] * t) / 1536,
          (atlas[1] + 96 * s) / 1024,
          nx * Math.sin(angle),
          ny * Math.sin(angle),
          Math.cos(angle),
          start.x,
          start.y,
          i,
        );
      }
    }
  }
  return new Float32Array(points);
}
