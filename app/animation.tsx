"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createScene } from "./scene";
import { STAR_AT } from "./tree";

export function Animation({ en, children }: { en: boolean; children: ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const controls = useRef<{ toggle: () => void; restart: () => void } | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const toggleLabel = en
    ? (isPaused ? "Resume" : "Pause")
    : (isPaused ? "Tęsti" : "Pristabdyti");
  const restartLabel = en ? "Restart" : "Paleisti iš naujo";

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const scene = createScene(canvas, en);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let paused = reduced.matches;
    let time = paused ? 19.5 : 1.65;
    let last = performance.now();
    let request = 0;
    const syncFooter = () => canvas.toggleAttribute("data-growing", !paused && time < STAR_AT);

    function frame(now: number) {
      // Draw at 30 fps independently of display refresh. Avoid fast-forwarding
      // when returning to a tab that was suspended by the browser.
      const dt = now - last;
      if (dt >= 1000 / 30 - 1) {
        const rate = time < 12 ? 2 : 1;
        const growing = time < STAR_AT;
        time += rate * Math.min(.1, dt / 1000);
        if (growing && time >= STAR_AT) syncFooter();
        last = now;
        scene.draw(time);
      }
      request = requestAnimationFrame(frame);
    }

    function sync() {
      cancelAnimationFrame(request);
      setIsPaused(paused);
      syncFooter();
      scene.draw(time);
      last = performance.now();
      if (!paused && !document.hidden) request = requestAnimationFrame(frame);
    }
    function resize() {
      scene.resize();
      scene.draw(time);
    }
    function motion() {
      paused = reduced.matches;
      if (paused) time = Math.max(time, 19.5);
      sync();
    }
    function toggle() {
      paused = !paused;
      sync();
    }
    function restart() {
      time = 0;
      paused = false;
      sync();
    }
    function keys(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || event.repeat) return;
      if (event.code === "Space") {
        // A focused button already receives a native click on Space.
        if (event.target instanceof HTMLButtonElement) return;
        toggle();
      } else if (event.code === "KeyR") {
        restart();
      } else if (event.code === "ArrowRight") {
        time = Math.max(time, 17.5);
        sync();
      } else return;
      event.preventDefault();
    }

    controls.current = { toggle, restart };
    scene.resize();
    sync();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("keydown", keys);
    reduced.addEventListener("change", motion);
    return () => {
      controls.current = null;
      cancelAnimationFrame(request);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      document.removeEventListener("keydown", keys);
      reduced.removeEventListener("change", motion);
    };
  }, [en]);

  return (
    <>
      <canvas ref={ref} role="img" data-growing=""
        aria-label={en
          ? "VU SA MIF wishes you a Merry Christmas! A white cat steals a present from a spinning ASCII tree. Space pauses or resumes. R restarts."
          : "VU SA MIF linki linksmų Kalėdų! Baltas katinas nugvelbia dovaną iš po besisukančios ASCII eglutės. Tarpas sustabdo arba pratęsia animaciją. R pradeda iš naujo."}
      />
      <header>
        {children}
        <div className="controls" role="group" aria-label={en ? "Playback" : "Animacijos valdymas"}>
          <button type="button" aria-label={toggleLabel} aria-keyshortcuts="Space"
            title={toggleLabel + (en ? " (Space)" : " (Tarpas)")}
            onClick={() => controls.current?.toggle()}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              {isPaused ?
                <path d="M6 4a1 1 0 0 1 1.5-.86l13 8a1 1 0 0 1 0 1.72l-13 8A1 1 0 0 1 6 20Z" /> :
                <>
                  <rect x="5.5" y="4" width="4.5" height="16" rx="1" />
                  <rect x="14" y="4" width="4.5" height="16" rx="1" />
                </>}
            </svg>
          </button>
          <button type="button" aria-label={restartLabel} aria-keyshortcuts="R"
            title={restartLabel + " (R)"} onClick={() => controls.current?.restart()}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 4v6h6M3 10a9 9 0 1 1 2.3 8.1" />
            </svg>
          </button>
        </div>
      </header>
    </>
  );
}
