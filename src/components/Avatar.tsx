// Round profile picture, falling back to the first letter of the user's name or email.
export default function Avatar({ src, initial, size = 32 }: { src: string | null; initial: string; size?: number }) {
  const style = { width: size, height: size };
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote Supabase/GitHub URLs, already small
      <img src={src} alt="" style={style} className="shrink-0 rounded-full bg-zinc-800 object-cover" />
    );
  }
  return (
    <span
      style={{ ...style, fontSize: size * 0.45 }}
      className="flex shrink-0 select-none items-center justify-center rounded-full bg-rose-600 font-semibold text-white"
      aria-hidden
    >
      {initial}
    </span>
  );
}
