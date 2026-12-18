import { Poppins } from "next/font/google";

// The "beetcode" wordmark from the logo: heavy, rounded, lowercase. It takes the text colour,
// so it is light on the dark theme and dark on the light theme.
const poppins = Poppins({ subsets: ["latin"], weight: "800", display: "swap" });

export default function Wordmark({ className = "" }: { className?: string }) {
  return <span className={`${poppins.className} lowercase tracking-tight ${className}`}>beetcode</span>;
}
