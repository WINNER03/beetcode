"use client";

import { useI18n } from "@/lib/i18n/client";
import { useLessonProgress } from "@/lib/study/useLessonProgress";

/** "Mark lesson complete" toggle at the end of a lesson; counts toward every course that includes it */
export default function LessonCompleteButton({ id }: { id: string }) {
  const { t } = useI18n();
  const { done, ready, toggle } = useLessonProgress();
  const complete = done.has(id);
  if (!ready) return <div className="h-10" />;

  return (
    <button
      onClick={() => toggle(id)}
      aria-pressed={complete}
      className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
        complete
          ? "border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
          : "bg-rose-600 text-white hover:bg-rose-500"
      }`}
    >
      {complete ? t.study.courses.completed : t.study.courses.markComplete}
    </button>
  );
}
