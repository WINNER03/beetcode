"use client";

// Ambient background behind every page: a slow slideshow of 20 sharp code close-up photos (free Unsplash
// images in public/bg) under a theme-coloured scrim, with drifting beet-coloured glows on top.
//
// Only two photo layers exist. The next photo is loaded first, then fades in ON TOP of the current one,
// which stays fully visible underneath, so the page never dips to black between photos (the old pure-CSS
// version crossfaded 20 stacked layers, which blinked every few seconds and overloaded weaker GPUs).
// The slideshow pauses while the tab is hidden, and with reduced motion it shows one still photo.
import { useEffect, useRef, useState } from "react";

const SLIDES = 20;
const SHOW_MS = 9000; // each photo's turn
const FADE_MS = 1800;
const url = (i: number) => `/bg/slide-${i + 1}.webp`;

type Layer = { slide: number; shown: boolean; key: number };

export default function BackgroundFX() {
  const [layers, setLayers] = useState<Layer[]>([
    { slide: 0, shown: true, key: 0 },
    { slide: 1, shown: false, key: 0 },
  ]);
  const [front, setFront] = useState(0);
  const state = useRef({ layers, front });
  state.current = { layers, front };

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let alive = true;
    const id = setInterval(() => {
      if (document.hidden) return;
      const { layers: ls, front: f } = state.current;
      const back = 1 - f;
      const next = (ls[f].slide + 1) % SLIDES;
      const img = new Image();
      img.onload = () => {
        if (!alive) return;
        // 1. Put the next photo on the back layer, invisible and underneath the current one
        setLayers((cur) => cur.map((l, i) => (i === back ? { slide: next, shown: false, key: l.key + 1 } : l)));
        // 2. On the next frames, bring it to the front and fade it in over the current photo
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (!alive) return;
          setFront(back);
          setLayers((cur) => cur.map((l, i) => (i === back ? { ...l, shown: true } : l)));
        }));
      };
      img.src = url(next);
    }, SHOW_MS);
    return () => { alive = false; clearInterval(id); };
  }, []);

  return (
    <div className="beet-bg" aria-hidden="true">
      {/* isolate: the layers' z-index only orders the two photos, never above the scrim and glows */}
      <div className="absolute inset-0 isolate">
      {layers.map((l, i) => (
        <div
          key={`${i}-${l.key}`}
          className="beet-slide beet-pan"
          style={{
            backgroundImage: `url(${url(l.slide)})`,
            zIndex: i === front ? 1 : 0,
            opacity: l.shown ? 1 : 0,
            transition: i === front ? `opacity ${FADE_MS}ms ease-in-out` : "none",
          }}
        />
      ))}
      </div>
      <div className="beet-scrim" />
      <div className="beet-bg-grid" />
      <div className="beet-blob beet-blob-1" />
      <div className="beet-blob beet-blob-2" />
      <div className="beet-blob beet-blob-3" />
    </div>
  );
}
