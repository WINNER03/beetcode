// Narrated walkthrough video at the top of a Learn lesson.
export default function LessonVideo({ src, title, label }: { src: string; title: string; label: string }) {
  return (
    <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-300">
        <span className="h-2 w-2 rounded-full bg-rose-500" aria-hidden />
        {label}
      </h2>
      <div className="aspect-video overflow-hidden rounded-xl bg-zinc-950">
        <video
          src={src}
          controls
          preload="metadata"
          playsInline
          className="h-full w-full"
          aria-label={`${label}: ${title}`}
        />
      </div>
    </section>
  );
}
