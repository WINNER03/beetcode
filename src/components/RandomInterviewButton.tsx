"use client";

import { useRouter } from "next/navigation";

// Opens a random problem from the list, with the interviewer tab already selected.
export default function RandomInterviewButton({ slugs, label }: { slugs: string[]; label: string }) {
  const router = useRouter();
  return (
    <button
      disabled={!slugs.length}
      onClick={() => router.push(`/problems/${slugs[Math.floor(Math.random() * slugs.length)]}?tab=interview`)}
      className="mt-4 rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-rose-600/20 transition-all hover:-translate-y-0.5 hover:bg-rose-500 disabled:opacity-50"
    >
      {label}
    </button>
  );
}
