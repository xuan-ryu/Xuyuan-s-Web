"use client";

// The canvas only covers the static painting after a successful draw.
// One clock for wind and transmitted light, suspended while offscreen or paused.
import { useEffect, useRef, useState } from "react";
import { subscribeScrollFrame } from "@/lib/scroll-behavior";
import { bambooInteraction } from "./bamboo-interaction";
import { createGlass } from "./bamboo-glass";
import styles from "./bamboo.module.css";

export function BambooLight({ lite }: { lite: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bird = useRef<HTMLDivElement>(null);
  const hit = useRef<SVGPathElement>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const stop = useRef<(value: boolean) => void>(() => {});

  useEffect(() => {
    const canvas = ref.current!;
    const root = canvas.parentElement!.parentElement!;
    const stage = root.parentElement!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (lite) return;
    const leaves = new Image();
    const scene = bambooInteraction(root, bird.current!, hit.current!);

    let glass: ReturnType<typeof createGlass>;
    let visible = false,
      frozen = false,
      frame = 0,
      last = 0,
      time = 0;
    let progress = 0,
      pitch = 3,
      dirty = false;
    function scroll() {
      if (!glass || !visible || document.hidden) return;
      const range = stage.offsetHeight - root.offsetHeight;
      const offset = -stage.getBoundingClientRect().top;
      const next = range > 0 ? Math.min(1, Math.max(0, offset / (range * 0.68))) : 0;
      if (next === progress) return;
      progress = next;
      root.style.setProperty("--name-opacity", String(1 - Math.min(1, progress / 0.22)));
      dirty = true;
      if (frozen) paint();
    }
    function paint(dt = 0) {
      const wave = scene.tick(progress === 1, dt, time);
      glass?.draw(time, progress, pitch, scene.transforms, wave, scene.paint);
      dirty = false;
    }
    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      const fps = scene.moving ? 60 : 30;
      if (now - last < 1000 / fps - 1) {
        if (dirty) paint();
        return;
      }
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      time += dt;
      paint(dt);
    }
    function sync() {
      cancelAnimationFrame(frame);
      scroll();
      if (!glass || frozen || !visible || document.hidden) {
        return;
      }
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    stop.current = (value) => {
      frozen = value;
      sync();
    };
    function resize() {
      const w = root.clientWidth,
        h = root.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(1600000 / (w * h)));
      pitch = Math.max(3, Math.round(3 * scale));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      scene.resize(w, h);
      scroll();
      paint();
    }
    function reset() {
      glass?.dispose();
      glass = undefined;
      scene.reset();
      canvas.hidden = true;
      progress = 0;
      root.style.removeProperty("--name-opacity");
      setReady(false);
      sync();
    }
    function start() {
      if (reduced.matches) return reset();
      if (!leaves.src) {
        leaves.src = "/media/home/bamboo-blades.webp";
        return;
      }
      if (glass || !leaves.naturalWidth) return;
      glass = createGlass(canvas, leaves);
      if (!glass) return;
      resize();
      canvas.hidden = false;
      setReady(true);
      sync();
    }
    const lost = (event: Event) => {
      event.preventDefault();
      reset();
    };
    const view = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio > 0.001;
        sync();
      },
      { threshold: 0.001 },
    );
    const bounds = new ResizeObserver(resize);
    bounds.observe(root);
    view.observe(root);
    const unsubscribe = subscribeScrollFrame(scroll);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", start);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", start);
    leaves.onload = start;
    start();
    return () => {
      leaves.onload = null;
      unsubscribe();
      scene.dispose();

      cancelAnimationFrame(frame);
      glass?.dispose();
      bounds.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", start);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", start);
    };
  }, [lite]);

  return (
    <>
      <div className={styles.art} aria-hidden>
        {!ready && (
          <div className={styles.glass}>
            <i />
            <i />
            <i />
            <i />
          </div>
        )}
        <canvas ref={ref} hidden />
        <svg className={styles.hits} data-lenis-prevent-touch>
          <path ref={hit} fill="none" stroke="transparent" strokeWidth="40" />
        </svg>
        <div className={styles.bird} ref={bird} data-lenis-prevent-touch />
      </div>
      {ready && (
        <button
          type="button"
          className={styles.pause}
          aria-label={paused ? "Play bamboo animation" : "Pause bamboo animation"}
          onClick={() => {
            stop.current(!paused);
            setPaused(!paused);
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
            <path d={paused ? "M4 2l10 6-10 6z" : "M4 2h2v12H4zm6 0h2v12h-2z"} />
          </svg>
        </button>
      )}
    </>
  );
}
