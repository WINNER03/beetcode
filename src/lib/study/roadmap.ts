import type { Localized } from "@/lib/i18n/config";

/** One topic on the roadmap. Every problem belongs to exactly one topic (checked by scripts/check-study.mjs). */
export type RoadmapNode = {
  id: string;
  title: Localized;
  /** Position on the roadmap grid: column (0–4, fractions allowed) and row */
  x: number;
  y: number;
  /** Topics to learn first: drawn as arrows into this one */
  after: string[];
  /** Learn lessons that teach this topic */
  lessons: string[];
  /** Problem slugs, easiest first */
  problems: string[];
};

export const ROADMAP: RoadmapNode[] = [
  {
    id: "arrays-hashing", title: { en: "Arrays & Hashing", fr: "Tableaux et hachage" }, x: 2, y: 0, after: [],
    lessons: ["big-o", "array", "hashmap", "set"],
    problems: ["two-sum", "contains-duplicate", "valid-anagram", "valid-word", "verifying-an-alien-dictionary", "group-anagrams", "top-k-frequent-elements", "longest-consecutive-sequence", "find-duplicate-file-in-system"],
  },
  {
    id: "two-pointers", title: { en: "Two Pointers", fr: "Deux pointeurs" }, x: 1, y: 1, after: ["arrays-hashing"],
    lessons: ["two-pointers"],
    problems: ["valid-palindrome", "valid-palindrome-ii", "remove-duplicates-from-sorted-array", "merge-sorted-array", "valid-word-abbreviation", "one-edit-distance", "3sum", "container-with-most-water", "trapping-rain-water"],
  },
  {
    id: "stack", title: { en: "Stack & Queue", fr: "Pile et file" }, x: 3, y: 1, after: ["arrays-hashing"],
    lessons: ["stack", "queue"],
    problems: ["valid-parentheses", "implement-stack-using-queues", "implement-queue-using-stacks", "minimum-remove-to-make-valid-parentheses", "simplify-path", "daily-temperatures", "132-pattern"],
  },
  {
    id: "binary-search", title: { en: "Binary Search", fr: "Recherche binaire" }, x: 0.5, y: 2, after: ["two-pointers"],
    lessons: ["binary-search"],
    problems: ["binary-search", "search-in-rotated-sorted-array", "find-the-duplicate-number", "random-pick-with-weight", "median-of-two-sorted-arrays"],
  },
  {
    id: "sliding-window", title: { en: "Sliding Window", fr: "Fenêtre glissante" }, x: 1.5, y: 2, after: ["two-pointers"],
    lessons: ["sliding-window"],
    problems: ["longest-substring-without-repeating-characters", "find-all-anagrams-in-a-string", "longest-subarray-of-1s-after-deleting-one-element", "minimum-window-substring", "sliding-window-maximum"],
  },
  {
    id: "linked-list", title: { en: "Linked List", fr: "Liste chaînée" }, x: 2.5, y: 2, after: ["two-pointers"],
    lessons: ["linked-list", "lru-cache"],
    problems: ["reverse-linked-list", "linked-list-cycle", "palindrome-linked-list", "linked-list-cycle-ii", "remove-nth-node-from-end-of-list", "add-two-numbers", "copy-list-with-random-pointer", "insert-into-a-sorted-circular-linked-list", "lru-cache"],
  },
  {
    id: "trees", title: { en: "Trees", fr: "Arbres" }, x: 1.5, y: 3, after: ["binary-search", "linked-list"],
    lessons: ["tree", "recursion", "dfs", "bfs"],
    problems: ["invert-binary-tree", "maximum-depth-of-binary-tree", "same-tree", "symmetric-tree", "subtree-of-another-tree", "diameter-of-binary-tree", "balanced-binary-tree", "binary-tree-level-order-traversal", "binary-tree-right-side-view", "lowest-common-ancestor-of-a-binary-tree", "path-sum-iii", "copy-binary-tree-with-random-pointer", "serialize-and-deserialize-binary-tree", "binary-tree-maximum-path-sum"],
  },
  {
    id: "tries", title: { en: "Tries", fr: "Tries" }, x: 0, y: 4, after: ["trees"],
    lessons: ["trie"],
    problems: ["implement-trie-prefix-tree", "word-search-ii"],
  },
  {
    id: "bst", title: { en: "Binary Search Trees", fr: "Arbres binaires de recherche" }, x: 1, y: 4, after: ["trees"],
    lessons: ["binary-search-tree"],
    problems: ["closest-binary-search-tree-value", "kth-smallest-element-in-a-bst", "validate-binary-search-tree", "bst-average-less-than-k"],
  },
  {
    id: "heap", title: { en: "Heap / Priority Queue", fr: "Tas / file de priorité" }, x: 2, y: 4, after: ["trees"],
    lessons: ["heap", "quick-select"],
    problems: ["kth-largest-element-in-an-array", "kth-largest-from-k-sorted-lists", "merge-k-sorted-lists", "find-median-from-data-stream"],
  },
  {
    id: "backtracking", title: { en: "Backtracking", fr: "Retour sur trace" }, x: 3, y: 4, after: ["trees"],
    lessons: ["backtracking", "permutations", "combinations", "power-set"],
    problems: ["subsets", "combination-sum", "letter-combinations-of-a-phone-number", "word-search", "n-queens", "sudoku-solver"],
  },
  {
    id: "intervals", title: { en: "Intervals", fr: "Intervalles" }, x: 1.5, y: 5, after: ["heap"],
    lessons: [],
    problems: ["meeting-rooms", "merge-intervals", "insert-interval", "meeting-rooms-ii"],
  },
  {
    id: "graphs", title: { en: "Graphs", fr: "Graphes" }, x: 3, y: 5, after: ["backtracking"],
    lessons: ["graph", "bfs", "dfs", "topological-sort", "disjoint-set"],
    problems: ["number-of-islands", "clone-graph", "rotting-oranges", "pacific-atlantic-water-flow", "number-of-connected-components-in-an-undirected-graph", "shortest-path-in-binary-matrix", "course-schedule", "course-schedule-ii", "accounts-merge", "word-ladder", "alien-dictionary", "making-a-large-island", "shortest-distance-from-all-buildings"],
  },
  {
    id: "dp", title: { en: "Dynamic Programming", fr: "Programmation dynamique" }, x: 4, y: 5, after: ["backtracking"],
    lessons: ["recursion"],
    problems: ["house-robber", "maximum-product-subarray", "longest-palindromic-substring"],
  },
  {
    id: "shortest-paths", title: { en: "Shortest Paths", fr: "Plus courts chemins" }, x: 2.5, y: 6, after: ["heap", "graphs"],
    lessons: ["dijkstra", "bellman-ford", "a-star"],
    problems: ["network-delay-time", "cheapest-flights-within-k-stops"],
  },
  {
    id: "math-matrix", title: { en: "Matrix, Math & Sorting", fr: "Matrices, maths et tri" }, x: 4, y: 6, after: ["dp"],
    lessons: ["bit-manipulation", "merge-sort", "quick-sort"],
    problems: ["spiral-matrix", "rotate-image", "divide-two-integers", "sort-an-array"],
  },
];

/** Problem slug -> roadmap topic id */
export const TOPIC_OF: Record<string, string> = Object.fromEntries(
  ROADMAP.flatMap((n) => n.problems.map((slug) => [slug, n.id])),
);

/** Every problem in roadmap order: the "All problems" list and the default study order */
export const ROADMAP_ORDER: string[] = ROADMAP.flatMap((n) => n.problems);
