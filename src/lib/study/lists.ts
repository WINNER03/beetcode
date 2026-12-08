import type { Localized } from "@/lib/i18n/config";
import { ROADMAP_ORDER } from "./roadmap";

export type StudyList = {
  slug: string;
  title: Localized;
  blurb: Localized;
  /** Problem slugs. Shown grouped by roadmap topic, in roadmap order. */
  problems: string[];
};

// The 30 problems that cover every core pattern once: a one-week crash plan
const BEET_30 = [
  "two-sum", "contains-duplicate", "valid-anagram", "group-anagrams", "top-k-frequent-elements",
  "valid-palindrome", "3sum", "container-with-most-water",
  "valid-parentheses", "daily-temperatures",
  "longest-substring-without-repeating-characters",
  "binary-search", "search-in-rotated-sorted-array",
  "reverse-linked-list", "linked-list-cycle", "lru-cache",
  "invert-binary-tree", "maximum-depth-of-binary-tree", "binary-tree-level-order-traversal",
  "validate-binary-search-tree", "lowest-common-ancestor-of-a-binary-tree",
  "implement-trie-prefix-tree",
  "kth-largest-element-in-an-array", "merge-k-sorted-lists",
  "subsets", "combination-sum",
  "number-of-islands", "course-schedule",
  "house-robber", "merge-intervals",
];

// Beet 75 = everything except these 25 (narrower variations and niche extras)
const NOT_IN_75 = new Set([
  "implement-stack-using-queues", "implement-queue-using-stacks", "valid-word", "valid-word-abbreviation",
  "find-duplicate-file-in-system", "one-edit-distance", "remove-duplicates-from-sorted-array", "132-pattern",
  "simplify-path", "longest-subarray-of-1s-after-deleting-one-element", "random-pick-with-weight",
  "insert-into-a-sorted-circular-linked-list", "copy-binary-tree-with-random-pointer",
  "closest-binary-search-tree-value", "bst-average-less-than-k", "kth-largest-from-k-sorted-lists",
  "shortest-distance-from-all-buildings", "making-a-large-island", "sudoku-solver", "n-queens",
  "divide-two-integers", "sort-an-array", "symmetric-tree", "path-sum-iii", "cheapest-flights-within-k-stops",
]);

export const STUDY_LISTS: StudyList[] = [
  {
    slug: "beet-30",
    title: { en: "Beet 30", fr: "Beet 30" },
    blurb: {
      en: "Interview in a week? One or two problems per core pattern, nothing extra.",
      fr: "Un entretien dans une semaine ? Un ou deux problèmes par schéma essentiel, rien de plus.",
    },
    problems: BEET_30,
  },
  {
    slug: "beet-75",
    title: { en: "Beet 75", fr: "Beet 75" },
    blurb: {
      en: "The essential set: every pattern with enough repetition to make it stick.",
      fr: "L'ensemble essentiel : chaque schéma, avec assez de répétition pour qu'il reste.",
    },
    problems: ROADMAP_ORDER.filter((s) => !NOT_IN_75.has(s)),
  },
  {
    slug: "beet-100",
    title: { en: "Beet 100", fr: "Beet 100" },
    blurb: {
      en: "Every problem on Beetcode, in roadmap order, including the tricky variations.",
      fr: "Tous les problèmes de Beetcode, dans l'ordre de la feuille de route, variantes comprises.",
    },
    problems: ROADMAP_ORDER,
  },
];

export const findList = (slug: string) => STUDY_LISTS.find((l) => l.slug === slug) ?? null;
