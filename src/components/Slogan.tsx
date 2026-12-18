// Beetcode's slogan. It stays in English in every language, like the name.
export const SLOGAN = ["Code.", "Compete.", "Conquer."];

export default function Slogan({ className = "" }: { className?: string }) {
  return (
    <p className={`font-extrabold tracking-tight ${className}`}>
      <span className="bg-gradient-to-r from-rose-400 via-rose-600 to-fuchsia-600 bg-clip-text text-transparent">
        {SLOGAN.join(" ")}
      </span>
    </p>
  );
}
