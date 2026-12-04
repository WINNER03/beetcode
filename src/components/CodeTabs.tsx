"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/client";

const LANGS = [
  { id: "python", label: "Python" },
  { id: "js", label: "JavaScript" },
] as const;

type Lang = (typeof LANGS)[number]["id"];
const KEY = "beet-learn-lang";

export default function CodeTabs({ python, js }: { python: string; js: string }) {
  const { t } = useI18n();
  const [lang, setLang] = useState<Lang>("python");
  const [copied, setCopied] = useState(false);

  // Remember the reader's language across lessons
  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved === "python" || saved === "js") setLang(saved);
  }, []);

  const pick = (l: Lang) => {
    setLang(l);
    localStorage.setItem(KEY, l);
  };

  const code = lang === "python" ? python : js;

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
      <div className="flex items-center justify-between border-b border-zinc-800 px-2">
        <div className="flex" role="tablist">
          {LANGS.map((l) => (
            <button
              key={l.id}
              role="tab"
              aria-selected={lang === l.id}
              onClick={() => pick(l.id)}
              className={`border-b-2 px-3 py-2 text-sm font-medium ${
                lang === l.id ? "border-rose-500 text-zinc-100" : "border-transparent text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <button onClick={copy} className="rounded-md px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100">
          {copied ? t.learn.copied : t.learn.copy}
        </button>
      </div>
      <pre className="max-h-[640px] overflow-auto p-4 text-[13px] leading-relaxed text-zinc-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}
