import Link from "next/link";
import CodeTabs from "@/components/CodeTabs";
import { BUILTINS, CONSTRAINTS, TEMPLATES, TRIGGERS } from "@/lib/study/cheatsheets";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.study.cheatSheets} · Beetcode` };
}

const anchor = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default async function CheatSheets() {
  const { t } = await getI18n();
  const c = t.study.cheatPage;
  const th = "px-4 py-2 font-medium";

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-rose-500">{c.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold">{c.title}</h1>
        <p className="mt-3 text-zinc-400">{c.intro}</p>
        {t.learn.contentNote && <p className="mt-2 text-sm text-zinc-500">{t.learn.contentNote}</p>}
        <Link href="/learn/big-o" className="mt-3 inline-block text-sm text-rose-400 hover:text-rose-300">{c.bigO}</Link>
      </header>

      <nav className="mt-8 flex flex-wrap gap-2 text-sm">
        {[["constraints", c.constraints], ["triggers", c.triggers], ["templates", c.templates], ["builtins", c.builtins]].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-zinc-300 hover:border-zinc-600">{label}</a>
        ))}
      </nav>

      <section id="constraints" className="mt-10 scroll-mt-20">
        <h2 className="text-xl font-semibold">{c.constraints}</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr><th className={th}>{c.inputSize}</th><th className={th}>{c.target}</th><th className={th}>{c.typical}</th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {CONSTRAINTS.map(([n, big, how]) => (
                <tr key={n}>
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-zinc-200">{n}</td>
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-rose-300">{big}</td>
                  <td className="px-4 py-2 text-zinc-300">{how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="triggers" className="mt-10 scroll-mt-20">
        <h2 className="text-xl font-semibold">{c.triggers}</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr><th className={th}>{c.clue}</th><th className={th}>{c.tryThis}</th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {TRIGGERS.map(([clue, pattern, href]) => (
                <tr key={clue}>
                  <td className="px-4 py-2 text-zinc-300">{clue}</td>
                  <td className="px-4 py-2">
                    <Link href={href} className="font-medium text-rose-300 hover:text-rose-200">{pattern}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="templates" className="mt-10 scroll-mt-20">
        <h2 className="text-xl font-semibold">{c.templates}</h2>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {TEMPLATES.map((tpl) => (
            <a key={tpl.title} href={`#${anchor(tpl.title)}`} className="rounded bg-zinc-800 px-2 py-1 text-zinc-300 hover:bg-zinc-700">{tpl.title.split(" (")[0]}</a>
          ))}
        </div>
        {TEMPLATES.map((tpl) => (
          <article key={tpl.title} id={anchor(tpl.title)} className="mt-8 scroll-mt-20">
            <h3 className="font-semibold">{tpl.title}</h3>
            <p className="mt-1 text-sm text-zinc-400">{tpl.note}</p>
            <div className="mt-3"><CodeTabs python={tpl.python} js={tpl.js} /></div>
          </article>
        ))}
      </section>

      <section id="builtins" className="mt-10 scroll-mt-20">
        <h2 className="text-xl font-semibold">{c.builtins}</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr><th className={th}>{c.task}</th><th className={th}>Python</th><th className={th}>JavaScript</th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {BUILTINS.map(([task, py, js]) => (
                <tr key={task}>
                  <td className="whitespace-nowrap px-4 py-2 text-zinc-300">{task}</td>
                  <td className="px-4 py-2 font-mono text-[13px] text-zinc-200">{py}</td>
                  <td className="px-4 py-2 font-mono text-[13px] text-zinc-200">{js}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
