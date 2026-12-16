// Ambient background behind every page: a slow slideshow of 20 sharp code close-up photos (free Unsplash images
// in public/bg) that pan and crossfade, under a theme-coloured scrim, with drifting beet-coloured
// glows on top. Pure CSS (see .beet-bg in globals.css), no JavaScript; with reduced motion it shows
// one still photo.
const SLIDES = 20; // keep in step with the beet-slide keyframes in globals.css
const SECONDS = 7; // each photo's turn

export default function BackgroundFX() {
  return (
    <div className="beet-bg" aria-hidden="true">
      {Array.from({ length: SLIDES }, (_, i) => (
        <div key={i} className="beet-slide" style={{ backgroundImage: `url(/bg/slide-${i + 1}.webp)`, animationDelay: `${i * SECONDS}s` }} />
      ))}
      <div className="beet-scrim" />
      <div className="beet-bg-grid" />
      <div className="beet-blob beet-blob-1" />
      <div className="beet-blob beet-blob-2" />
      <div className="beet-blob beet-blob-3" />
    </div>
  );
}
