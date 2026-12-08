import type { Locale, Localized } from "@/lib/i18n/config";
import type { CourseView } from "@/components/CourseProgress";
import { findLesson } from "@/lib/learn";
import { findDesignLesson } from "@/lib/system-design";

export type CourseModule = { title: Localized; items: string[] };

/**
 * A course is an ordered path through existing lessons.
 * Items are Learn lesson slugs, or "sd:<slug>" for System Design lessons.
 * Completion is stored per item id in program_checklist under program "learn", so never rename an item.
 */
export type Course = {
  slug: string;
  title: Localized;
  level: Localized;
  blurb: Localized;
  modules: CourseModule[];
};

export const COURSES: Course[] = [
  {
    slug: "dsa-beginners",
    title: { en: "Data Structures & Algorithms for Beginners", fr: "Structures de données et algorithmes pour débutants" },
    level: { en: "Beginner", fr: "Débutant" },
    blurb: {
      en: "From Big-O to your first patterns: the structures every solution is built from, how to search them and how to sort.",
      fr: "De la complexité à vos premiers schémas : les structures de base, comment les parcourir et comment trier.",
    },
    modules: [
      { title: { en: "Measuring code", fr: "Mesurer le code" }, items: ["big-o"] },
      { title: { en: "Core data structures", fr: "Structures de base" }, items: ["array", "set", "hashmap", "linked-list", "stack", "queue", "tree", "graph"] },
      { title: { en: "Searching & traversal", fr: "Recherche et parcours" }, items: ["binary-search", "bfs", "dfs"] },
      { title: { en: "Sorting", fr: "Tri" }, items: ["merge-sort", "quick-sort", "counting-sort"] },
      { title: { en: "First patterns", fr: "Premiers schémas" }, items: ["recursion", "two-pointers", "sliding-window"] },
    ],
  },
  {
    slug: "advanced-algorithms",
    title: { en: "Advanced Algorithms", fr: "Algorithmes avancés" },
    level: { en: "Advanced", fr: "Avancé" },
    blurb: {
      en: "Heaps, tries and union-find, shortest paths, backtracking and the math behind counting problems.",
      fr: "Tas, tries et union-find, plus courts chemins, retour sur trace et les maths du dénombrement.",
    },
    modules: [
      { title: { en: "Advanced data structures", fr: "Structures avancées" }, items: ["heap", "binary-search-tree", "trie", "disjoint-set", "lru-cache", "skip-list"] },
      { title: { en: "Graph algorithms", fr: "Algorithmes de graphes" }, items: ["topological-sort", "dijkstra", "bellman-ford", "a-star"] },
      { title: { en: "Problem-solving patterns", fr: "Schémas de résolution" }, items: ["backtracking", "divide-and-conquer", "quick-select", "bit-manipulation", "reservoir-sampling"] },
      { title: { en: "Counting & combinatorics", fr: "Dénombrement" }, items: ["permutations", "combinations", "factorial", "power-set"] },
      { title: { en: "Careful low-level coding", fr: "Code bas niveau" }, items: ["string-to-integer", "integer-to-string", "big-number-addition", "arithmetic-without-operators"] },
    ],
  },
  {
    slug: "system-design-beginners",
    title: { en: "System Design for Beginners", fr: "Conception de systèmes pour débutants" },
    level: { en: "Beginner", fr: "Débutant" },
    blurb: {
      en: "How the design round works, the numbers to know, and a full walkthrough of a real system.",
      fr: "Le déroulé de l'entretien, les ordres de grandeur à connaître et l'étude complète d'un vrai système.",
    },
    modules: [
      { title: { en: "The interview", fr: "L'entretien" }, items: ["sd:interview-framework"] },
      { title: { en: "Sizing a system", fr: "Dimensionner un système" }, items: ["sd:estimation"] },
      { title: { en: "Case study", fr: "Étude de cas" }, items: ["sd:chat-app"] },
    ],
  },
];

export const findCourse = (slug: string) => COURSES.find((c) => c.slug === slug) ?? null;

export const courseItems = (c: Course) => c.modules.flatMap((m) => m.items);

/** Title and link for a course item */
export function itemInfo(id: string): { title: string; href: string; summary: string } {
  if (id.startsWith("sd:")) {
    const found = findDesignLesson(id.slice(3));
    if (!found) throw new Error(`Unknown system design lesson ${id}`);
    return { title: found.lesson.title, href: `/system-design/${found.lesson.slug}`, summary: found.lesson.summary };
  }
  const found = findLesson(id);
  if (!found) throw new Error(`Unknown lesson ${id}`);
  return { title: found.lesson.title, href: `/learn/${id}`, summary: found.lesson.summary };
}

/** Plain, translated data for the client course components (keeps lesson bodies out of the browser bundle) */
export const courseView = (c: Course, locale: Locale): CourseView => ({
  slug: c.slug,
  title: c.title[locale],
  level: c.level[locale],
  blurb: c.blurb[locale],
  modules: c.modules.map((m) => ({ title: m.title[locale], items: m.items.map((id) => ({ id, ...itemInfo(id) })) })),
});

/** Courses that include a given item, for the "part of" link on a lesson page */
export const coursesWith = (id: string) => COURSES.filter((c) => courseItems(c).includes(id));
