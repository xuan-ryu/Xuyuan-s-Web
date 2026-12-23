// Rest pose in the original 1689 × 834 composition. Each child starts at its
// parent's tip. Positive bow bends clockwise from the branch direction.
export type Joint = {
  parent: number;
  x: number;
  y: number;
  base: number;
  tip: number;
  bow: number;
  density: number;
  leaf: boolean;
  depth: number;
};

export function bambooBranches() {
  const joints: Joint[] = [];
  function stem(
    parent: number,
    x: number,
    y: number,
    tip: number,
    bow = 0,
    density = 0.96,
    depth = joints[parent]?.depth ?? 0.12,
  ) {
    const base = joints[parent]?.tip ?? tip;
    return (
      joints.push({
        parent,
        x,
        y,
        base: Math.min(base, tip * 1.45),
        tip,
        bow,
        density,
        leaf: false,
        depth,
      }) - 1
    );
  }
  function blade(parent: number, x: number, y: number, width: number, bow: number, density = 0.93) {
    const depth = Math.max(
      0,
      Math.min(1, joints[parent].depth + 0.13 * Math.sin(x * 0.036 + y * 0.04)),
    );
    joints.push({ parent, x, y, base: width, tip: 0, bow, density, depth, leaf: true });
  }

  // Main cane and the first two forks.
  const root = stem(-1, 226, 936, 36);
  const a = stem(root, 371, 735, 26, -3);
  const b = stem(a, 493, 572, 19, -4);
  const c = stem(b, 589, 467, 13, -3, 0.96, 0.17);
  const d = stem(c, 723, 387, 9, -7);
  const e = stem(d, 882, 315, 6, -5, 0.96, 0.26);
  const f = stem(e, 1025, 257, 4, -3);
  const g = stem(f, 1168, 207, 3, -3, 0.96, 0.32);
  const h = stem(g, 1297, 152, 2.6, 4);
  const k = stem(h, 1428, 33, 2.1, 15, 0.96, 0.42);
  const top = stem(k, 1488, -18, 1.6, 2);

  // A separate culm enters from the lower left, clear of the main stem.
  const leftRoot = stem(-1, 213, 1010, 19, 0, 0.88, 0.38);
  const leftHeel = stem(leftRoot, 179, 766, 12, 5, 0.88);
  const leftFork = stem(leftHeel, 126, 632, 7, 3, 0.85);
  const leftTip = stem(leftFork, 68, 555, 3, 6, 0.84);
  blade(leftTip, -68, 537, 24, 13, 0.84);
  blade(leftTip, 39, 449, 17, -5, 0.65);
  blade(leftTip, -30, 667, 22, 19, 0.79);

  const j = stem(b, 390, 526, 5, 6);
  const j2 = stem(j, 327, 503, 2.4, 3);
  blade(j2, 242, 555, 25, 16, 0.81);
  blade(j2, 180, 461, 17, 9, 0.69);
  const loose = stem(j, 347, 503, 2.9, -3);
  blade(loose, 374, 369, 28, -9);
  blade(loose, 430, 407, 18, -6, 0.56);
  blade(j2, 291, 622, 24, 8, 0.78);
  blade(j, 348, 672, 33, -13, 0.78);
  blade(j, 428, 611, 17, -15, 0.92);
  blade(b, 542, 692, 22, -16);
  const lower = stem(c, 590, 546, 4, -6);
  blade(lower, 602, 680, 28, 9);
  blade(lower, 701, 618, 18, -12, 0.79);
  blade(lower, 686, 567, 13, -5, 0.91);

  // Near spray, split down either side of the central pane.
  const fork = stem(c, 552, 430, 4, 2);
  blade(fork, 613, 286, 29, -6);
  blade(fork, 678, 335, 17, -13, 0.78);
  blade(fork, 621, 559, 23, 12, 0.87);
  blade(fork, 498, 337, 14, -13, 0.54);
  const near = stem(c, 641, 470, 3, 1);
  blade(near, 778, 562, 28, 12);
  blade(near, 723, 486, 18, -9, 0.79);
  const cane = stem(d, 662, 376, 3, 3);
  const pair = stem(cane, 627, 378, 1.8, 2);
  blade(pair, 580, 510, 22, 9, 0.69);
  blade(pair, 690, 302, 13, -6, 0.69);
  const up = stem(d, 762, 304, 2.7, 3, 0.88, 0.49);
  blade(up, 827, 198, 20, -6, 0.77);
  blade(up, 649, 373, 27, 9, 0.98);
  blade(up, 628, 292, 14, 9, 0.54);
  blade(up, 853, 374, 18, -13, 0.76);
  const down = stem(d, 813, 353, 3, -2, 0.96, 0.05);
  blade(down, 795, 549, 36, 16, 0.99);
  blade(down, 942, 547, 30, 8);
  blade(down, 903, 424, 22, -9, 0.86);
  blade(down, 723, 507, 20, 24, 0.57);
  const center = stem(e, 907, 277, 3, 1);
  blade(center, 1027, 165, 28, -8, 0.99);
  blade(center, 793, 335, 23, 7, 0.91);
  blade(e, 978, 401, 15, 6, 0.87);

  // Overhanging branches on the right.
  const droop = stem(f, 1000, 294, 2.7, 4);
  blade(droop, 991, 444, 26, 17);
  blade(droop, 1104, 433, 22, -13, 0.89);
  blade(droop, 928, 388, 16, 12, 0.71);
  const spray = stem(g, 1132, 229, 2, 3);
  blade(spray, 1166, 344, 25, -9);
  blade(spray, 1034, 326, 19, 16, 0.76);
  blade(spray, 1224, 301, 17, -10, 0.78);
  const spray2 = stem(h, 1242, 193, 3, 2);
  blade(spray2, 1293, 416, 32, -26, 0.98);
  blade(spray2, 1139, 236, 17, 11, 0.61);
  blade(spray2, 1205, 415, 28, 7, 0.72);
  blade(h, 1196, 75, 21, -6, 0.59);
  const end = stem(h, 1337, 235, 2.5, -6, 0.96, 0.19);
  const fan = stem(end, 1433, 273, 1.7, -4);
  blade(end, 1391, 488, 37, -24);
  blade(end, 1298, 378, 20, 13, 0.7);
  blade(fan, 1604, 321, 15, -5, 0.9);
  blade(fan, 1548, 426, 17, -19);
  blade(fan, 1486, 482, 16, -20, 0.83);
  blade(fan, 1544, 311, 9, 4, 0.63);
  blade(k, 1455, 126, 17, -7, 0.87);
  blade(k, 1312, 138, 19, -17, 0.85);
  blade(top, 1482, 96, 24, -13);
  blade(top, 1624, 53, 25, -26, 0.78);

  // A more distant shoot has a separate root and wind lag.
  const far = stem(-1, 703, 1060, 12, 0, 0.61, 0.97);
  const heel = stem(far, 757, 899, 10, -3, 0.75);
  const far1 = stem(heel, 810, 707, 8, -3, 0.72);
  const far2 = stem(far1, 919, 584, 5, -7, 0.6);
  const far3 = stem(far2, 1021, 471, 2.8, -4, 0.55);
  const far4 = stem(far3, 1058, 416, 1.6, 7, 0.55);
  blade(far1, 938, 631, 13, -18, 0.58);
  blade(far1, 876, 577, 15, -3, 0.65);
  blade(far1, 874, 802, 16, -8, 0.47);
  blade(far2, 912, 457, 14, 17, 0.42);
  blade(far2, 992, 644, 15, -12, 0.48);
  blade(far3, 1120, 401, 17, 8, 0.62);
  blade(far4, 1089, 313, 17, -10, 0.59);
  blade(far4, 1148, 359, 14, -12, 0.51);

  blade(leftFork, 17, 693, 26, 24, 0.87);
  blade(leftFork, 83, 769, 22, 13, 0.82);
  blade(leftFork, 95, 508, 17, -11, 0.72);
  blade(leftHeel, 7, 865, 30, 24, 0.81);
  blade(leftHeel, 42, 749, 19, 11, 0.74);

  // The shorter counterpoint also has its own root and load path.
  const shortRoot = stem(-1, 702, 1073, 15, 0, 0.86, 0.62);
  const shortHeel = stem(shortRoot, 644, 865, 9, 3, 0.83);
  const shortFork = stem(shortHeel, 590, 783, 5, 6, 0.84);
  const shortTip = stem(shortFork, 508, 746, 2.5, 4, 0.8);
  blade(shortTip, 375, 814, 18, 20, 0.76);
  blade(shortTip, 410, 730, 15, 8, 0.72);
  blade(shortFork, 403, 880, 29, 27, 0.91);
  blade(shortFork, 543, 922, 21, 8, 0.7);
  blade(shortHeel, 512, 1037, 24, 22, 0.83);
  blade(shortHeel, 705, 761, 15, -7, 0.64);
  return joints;
}
