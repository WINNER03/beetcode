// Ambient background behind every page: slow-drifting beet-coloured glows over a faint grid.
// Pure CSS (see .beet-bg in globals.css), no JavaScript; it stops moving for people who ask for
// reduced motion.
export default function BackgroundFX() {
  return (
    <div className="beet-bg" aria-hidden="true">
      <div className="beet-bg-grid" />
      <div className="beet-blob beet-blob-1" />
      <div className="beet-blob beet-blob-2" />
      <div className="beet-blob beet-blob-3" />
    </div>
  );
}
