// Ambient background behind every page: a slow slideshow of coding photos (free Unsplash images
// in public/bg) that pan and crossfade, under a theme-coloured scrim, with drifting beet-coloured
// glows on top. Pure CSS (see .beet-bg in globals.css), no JavaScript; with reduced motion it shows
// one still photo.
const SLIDES = 6;

export default function BackgroundFX() {
  return (
    <div className="beet-bg" aria-hidden="true">
      {Array.from({ length: SLIDES }, (_, i) => (
        <div key={i} className="beet-slide" style={{ backgroundImage: `url(/bg/slide-${i + 1}.webp)`, animationDelay: `${i * 8}s` }} />
      ))}
      <div className="beet-scrim" />
      <div className="beet-bg-grid" />
      <div className="beet-blob beet-blob-1" />
      <div className="beet-blob beet-blob-2" />
      <div className="beet-blob beet-blob-3" />
    </div>
  );
}
