// Only exposed bamboo captures a drag. Elsewhere touch scroll remains native.
import { clamp, createRig, framing, type Point, type Seat } from "./bamboo-rig";
import { createFlight } from "./bamboo-flight";

export function bambooInteraction(
  root: HTMLElement,
  birdTarget: HTMLDivElement,
  hit: SVGPathElement,
) {
  const rig = createRig();
  let visited = false;
  let w = 1,
    h = 1,
    frame = framing(w, h),
    open = false,
    dark = false,
    age = -1;
  let press: { id: number; start: Point; lever: number; distance: number } | null = null;
  const stage = root.parentElement!;
  function screen(p: Seat) {
    const { x, y } = rig.position(p);
    return { x: ((x / 1689 - frame[0]) * w) / frame[2], y: ((y / 834 - frame[1]) * h) / frame[3] };
  }
  const bird = createFlight(birdTarget, rig, screen);
  const main = rig.seats.filter((s) => s.bone <= 9);
  function nearest(p: Point, onTrunk = false, grabbing = false) {
    let best = Infinity,
      result = main[0];
    for (const s of onTrunk ? main : rig.seats) {
      const { x, y } = screen(s);
      if (!grabbing && (x < 47 || x > w - 47 || y < Math.min(150, h * 0.24) || y > h - 36))
        continue;
      const d = (x - p.x) ** 2 + (onTrunk ? 0 : (y - p.y) ** 2);
      if (d < best) {
        result = s;
        best = d;
      }
    }
    return result;
  }
  function local(e: PointerEvent) {
    return { x: e.clientX, y: e.clientY - root.getBoundingClientRect().top };
  }
  function down(e: PointerEvent) {
    if (!open || press || age >= 0 || e.button !== 0 || (e.target as Element).closest("a,button"))
      return;
    const start = local(e);
    const perch = birdTarget.contains(e.target as Node) ? bird.seat : null;
    const s = perch ?? nearest(start, false, true);
    const { x, y } = screen(s);
    const grab = perch || Math.hypot(x - start.x, y - start.y) < 29;
    press = { id: e.pointerId, start, distance: 0, lever: grab ? rig.load(s) : 0 };
    if (grab) {
      root.setPointerCapture(e.pointerId);
      root.style.cursor = "grabbing";
      bird.aim(null, start);
    }
  }
  function move(e: PointerEvent) {
    if (!open || age >= 0) return;
    const p = local(e);
    if (press) {
      if (press.id === e.pointerId) press.distance = Math.max(0, p.y - press.start.y);
    } else if (e.pointerType !== "touch") bird.aim(nearest(p, true), p);
  }
  function cancel() {
    if (press && root.hasPointerCapture(press.id)) root.releasePointerCapture(press.id);
    press = null;
    root.style.removeProperty("cursor");
  }
  function up(e: PointerEvent) {
    if (!press || press.id !== e.pointerId) return;
    const p = local(e);
    if (press.lever && p.y - press.start.y > clamp(0.092 * h, 44, 92)) {
      bird.leave(w);
      birdTarget.style.pointerEvents = "none";
      age = 0;
      hit.style.pointerEvents = "none";
    } else if (Math.hypot(p.x - press.start.x, p.y - press.start.y) < 8) {
      bird.fly(nearest(p), p);
    }
    cancel();
  }
  function leave() {
    if (!press?.lever) {
      cancel();
      bird.aim(null, null);
    }
  }
  function night(next: boolean) {
    if (dark === next) return;
    dark = next;
    stage.toggleAttribute("data-nav-dark", dark);
    root.style.color = dark ? "#fff" : "";
    window.dispatchEvent(new Event("xuyuan:nav-resample"));
  }
  function reset() {
    cancel();
    bird.aim(null, null);
    birdTarget.style.pointerEvents = "none";
    rig.reset();
    age = -1;
    open = false;
    night(false);
    hit.style.pointerEvents = "none";
  }
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  root.addEventListener("pointerdown", down, options);
  root.addEventListener("pointermove", move, options);
  root.addEventListener("pointerup", up, options);
  root.addEventListener("pointerleave", leave, options);
  root.addEventListener("pointercancel", cancel, options);
  window.addEventListener("blur", cancel, options);
  return {
    paint: bird.paint,
    get moving() {
      return bird.moving || !!press || (age >= 0 && age < 2);
    },
    transforms: rig.transforms,
    reset,
    dispose() {
      listeners.abort();
      reset();
    },
    resize(width: number, height: number) {
      if (w === width && h === height) return;
      cancel();
      bird.resize(width, height);
      w = width;
      h = height;
      frame = framing(w, h);
      let path = "";
      for (const s of rig.seats) {
        if (Math.round(s.u * 24) % 4) continue;
        const p = screen(s);
        path += (s.u ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1);
      }
      hit.setAttribute("d", path);
    },
    tick(enabled: boolean, dt: number, time: number) {
      if (!enabled) {
        if (open) reset();
        if (visited && bird.paint.visible) {
          rig.step(dt, null);
          bird.tick(dt, time, false);
        }
        return 0;
      }
      if (!open) {
        open = true;
        hit.style.pointerEvents = "stroke";
        if (!visited) bird.enter(nearest({ x: 0.69 * w, y: 0 }, true));
        visited = true;
        birdTarget.style.pointerEvents = "auto";
      }
      const angle = press?.lever
        ? clamp((press.distance * 834 * frame[3]) / h / press.lever, 0, 0.33)
        : null;
      rig.step(dt, angle);
      bird.tick(dt, time, angle !== null);
      if (age < 0) return 0;
      age += dt;
      const wave = clamp((age - 0.54) / 1.34);
      night(wave > 0.34);
      return wave;
    },
  };
}
