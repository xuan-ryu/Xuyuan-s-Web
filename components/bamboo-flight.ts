// The flight path is in viewport pixels. The destination follows a moving joint.
import { type Point, type Rig, type Seat, clamp } from "./bamboo-rig";
import { createBirdPaint } from "./bamboo-bird";

export function createFlight(hit: HTMLDivElement, rig: Rig, screen: (seat: Seat) => Point) {
  const paint = createBirdPaint();
  let w = 1,
    h = 1;
  let seat: Seat | null = null,
    aim: Seat | null = null,
    gaze: Point | null = null;
  let linger = 0,
    look = 0;
  const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
  let pos = { x: 0, y: 0 },
    origin = pos,
    via: Point | null = null;
  let elapsed = 0,
    duration = 0,
    rest = 0,
    face = 1,
    turning = 0,
    leaving = false,
    hop = false,
    scale = 1;
  function launch(dest: Seat, seconds: number, point: Point | null = null) {
    origin = pos;
    elapsed = 0;
    duration = seconds;
    via = point;
    seat = dest;
    const dx = (via ?? screen(dest)).x - pos.x;
    if (Math.abs(dx) > 14 && Math.sign(dx) === face) turning = 0.27;
  }
  return {
    paint,
    get moving() {
      return paint.visible && (elapsed < duration || rest < 0.48 || paint.fold > 0.01);
    },
    resize(width: number, height: number) {
      w = width;
      h = height;
      scale = clamp(Math.min(width / 1160, height / 670), 0.81, 1.55);
    },
    get seat() {
      return elapsed >= duration ? seat : null;
    },
    enter(dest: Seat) {
      pos = { x: w * 0.87, y: -120 };
      paint.visible = true;
      hop = leaving = false;
      launch(dest, 1.62);
    },
    aim(target: Seat | null, cursor: Point | null) {
      if (!cursor || !gaze || Math.hypot(cursor.x - gaze.x, cursor.y - gaze.y) > 4) linger = 0;
      aim = target;
      gaze = cursor;
    },
    fly(target: Seat, cursor: Point) {
      if (leaving || !paint.visible) return;
      const p = screen(target);
      aim = null;
      hop = false;
      gaze = cursor;
      launch(
        target,
        clamp(0.56 + Math.hypot(cursor.x - pos.x, cursor.y - pos.y) / 910, 0.63, 1.35),
        Math.hypot(p.x - cursor.x, p.y - cursor.y) > 35 ? cursor : null,
      );
    },
    leave(width: number) {
      if (!seat) return;
      leaving = true;
      hop = false;
      launch(seat, 1.2, { x: width * 0.15, y: -160 });
    },
    tick(dt: number, time: number, held: boolean) {
      if (!seat) return;
      linger += dt;
      if (elapsed >= duration && !held && !leaving && aim && rest > 0.91 && linger > 0.62) {
        const target = screen(aim);
        const dx = target.x - pos.x;
        if (Math.abs(dx) > 82 * scale) {
          let next = aim;
          if (Math.abs(dx) > 106 * scale) {
            const x = pos.x + Math.sign(dx) * 71 * scale;
            let best = Infinity;
            for (const s of rig.seats) {
              if (s.bone > 9 || s.bone < 1) continue;
              const p = screen(s),
                d = Math.abs(p.x - x);
              if (d < best) {
                best = d;
                next = s;
              }
            }
          }
          const nextPoint = screen(next);
          const span = Math.hypot(nextPoint.x - pos.x, nextPoint.y - pos.y);
          hop = span < 118 * scale;
          launch(next, hop ? 0.43 : clamp(0.47 + span / 650, 0.65, 1.24));
        }
      }
      const lastTurn = turning;
      turning = Math.max(0, turning - dt);
      if (lastTurn > 0.135 && turning <= 0.135) face = -face;
      const dest = via ?? screen(seat);
      if (elapsed < duration) {
        elapsed = Math.min(duration, elapsed + dt);
        const t = elapsed / duration;
        const u = hop ? t : origin.y < 0 ? 1 - (1 - t) ** 1.68 : ease(t);
        const lift = hop ? 22 : origin.y < 0 ? 26 : 73;
        pos = {
          x:
            origin.x +
            (dest.x - origin.x) * u +
            (origin.y < 0 ? 68 * scale * Math.sin(Math.PI * u) : 0),
          y: origin.y + (dest.y - origin.y) * u - 4 * t * (1 - t) * lift * scale,
        };
        if (elapsed >= duration) {
          if (leaving) {
            paint.visible = false;
            hit.style.display = "none";
            return;
          }
          if (via) {
            launch(seat, 0.74);
          } else {
            rest = 0;
            if (!held) rig.land(seat, hop ? 0.14 : 0.25);
          }
        }
      } else {
        if (leaving) return;
        pos = dest;
        rest += dt;
      }
      const air = elapsed < duration;
      const focus = gaze ? clamp((pos.y - gaze.y - 40 * scale) / 370, -0.5, 0.38) : 0;
      look += (focus - look) * (1 - Math.exp(-dt * 4.8));
      const tilt = rig.slope(seat) * face;
      const remaining = duration - elapsed;
      const landing = !via && air ? 1 - ease(remaining / 0.4) : 0;
      const extension =
        air && !hop
          ? (origin.y < 0 ? 1 : ease(elapsed / 0.15)) * (via ? 1 : ease(remaining / 0.225))
          : 0;
      const settle = air ? 0 : Math.exp(-rest * 9) * 0.81;
      const pressure = held ? 0.94 : Math.max(settle, 0.45 * Math.sin((Math.PI * turning) / 0.27));
      hit.style.display = "block";
      hit.style.transform = `translate3d(${pos.x}px,${pos.y}px,0) scale(${scale * face},${scale})`;
      paint.x = pos.x / w;
      paint.y = pos.y / h;
      paint.aspect = w / h;
      paint.scale = scale / w;
      paint.face = face * (1 - 0.31 * Math.sin((Math.PI * turning) / 0.27));
      paint.paint(dt, time, look, (tilt * Math.PI) / 180, extension, landing, pressure);
    },
  };
}
