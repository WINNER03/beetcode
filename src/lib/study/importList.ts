// Reads a pasted company list into problem slugs, in order. It accepts what a question list page looks
// like when copied ("1. Two Sum" followed by acceptance, difficulty and "New" / "↑5" lines, which are
// ignored), one problem link per line (".../problems/two-sum/"), or one slug per line ("two-sum").
// Pure: no network, so it runs in the admin page and in unit tests.

export type ImportedItem = { n: number | null; title: string; slug: string; onBeetcode: boolean };
export type ImportResult = { items: ImportedItem[]; duplicates: number };

// "Pow(x, n)" -> "powx-n", "Pascal's Triangle" -> "pascals-triangle", "Two Sum II - Input Array Is Sorted" -> "two-sum-ii-input-array-is-sorted"
export function slugify(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/[\s-]+/g, "-");
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
// Lines that are not problems: acceptance rates, difficulty, rank changes, badges, headers
const NOISE = /^(\d+(\.\d+)?\s*%|easy|med(ium)?\.?|hard|new|premium|↑\s*\d+|↓\s*\d+|[-–—]+|#|title|acceptance|difficulty|frequency)$/i;

export function parseCompanyList(text: string, problems: { slug: string; title: string }[]): ImportResult {
  const bySlug = new Map(problems.map((p) => [p.slug, p]));
  const byTitle = new Map(problems.map((p) => [norm(p.title), p]));
  const items: ImportedItem[] = [];
  const seen = new Set<string>();
  let duplicates = 0;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || NOISE.test(line)) continue;

    let n: number | null = null;
    let title = "";
    let slug = "";
    const link = line.match(/\/problems\/([a-z0-9-]+)/i);
    const numbered = line.match(/^(\d{1,5})\s*[.)]\s+(.+)$/);
    if (link) {
      slug = link[1].toLowerCase();
      title = bySlug.get(slug)?.title ?? slug;
    } else if (numbered) {
      n = Number(numbered[1]);
      // "Two Sum   58.3%   Easy" copied as one line: keep only the title
      title = numbered[2].replace(/\s+\d+(\.\d+)?\s*%.*$/, "").replace(/\s+(Easy|Med\.?|Medium|Hard)\s*$/i, "").trim();
      slug = byTitle.get(norm(title))?.slug ?? slugify(title);
    } else if (/^[a-z0-9]+(-[a-z0-9]+)+$/.test(line) || bySlug.has(line)) {
      slug = line;
      title = bySlug.get(slug)?.title ?? slug;
    } else {
      continue; // any other text
    }
    if (!slug) continue;
    if (seen.has(slug)) { duplicates++; continue; }
    seen.add(slug);
    items.push({ n, title, slug, onBeetcode: bySlug.has(slug) });
  }
  return { items, duplicates };
}
