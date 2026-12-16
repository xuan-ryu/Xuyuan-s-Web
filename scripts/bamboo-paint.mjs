// Export a sharp rest pose for browsers without WebGL. Run with Node 22.18+.
// The static poster and the live rig share the same joint coordinates.
import sharp from "sharp";
import { bambooBranches } from "../components/bamboo-branches.ts";

const tree = bambooBranches();
const paths = tree.map(({ parent, x, y, base, tip, bow, density, leaf, depth }) => {
  if (parent < 0) return "";
  const start = tree[parent];
  const dx = x - start.x,
    dy = y - start.y;
  const length = Math.hypot(dx, dy);
  const edges = [[], []];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const r = leaf
      ? base * 0.5 * Math.sin(t * Math.PI) * (1.21 - 0.49 * t)
      : Math.max(1.62, (base + (tip - base) * t) * 0.5);
    for (const side of [0, 1]) {
      const distance = (bow * 4 * t * (1 - t) + r * (2 * side - 1)) / length;
      const px = start.x + dx * t - dy * distance;
      const py = start.y + dy * t + dx * distance;
      const scale = 1 / (1 + 0.4 * (start.depth + (depth - start.depth) * t - 0.24));
      const u = 844.5 + (px - 844.5) * scale;
      const v = 417 + (py - 417) * scale;
      edges[side].push(u.toFixed(1) + "," + v.toFixed(1));
    }
  }
  return `<polygon opacity="${density * (0.91 - 0.23 * depth)}" points="${[...edges[0], ...edges[1].reverse()].join(" ")}"/>`;
});
const source = `<svg xmlns="http://www.w3.org/2000/svg" width="1689" height="834">
<rect width="100%" height="100%" fill="white"/>${paths.join("")}</svg>`;
await sharp(Buffer.from(source)).webp({ quality: 94 }).toFile("public/media/home/bamboo.webp");
