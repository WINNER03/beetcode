// Companies where each problem (or a close variation) is commonly reported by candidates.
// Gathered from public interview reports: an indication, not official data from these companies.
export const COMPANIES: Record<string, string[]> = {
  Meta: [
    "two-sum", "valid-palindrome", "valid-palindrome-ii", "valid-word-abbreviation", "verifying-an-alien-dictionary",
    "minimum-remove-to-make-valid-parentheses", "simplify-path", "merge-intervals", "meeting-rooms-ii",
    "binary-tree-right-side-view", "lowest-common-ancestor-of-a-binary-tree", "diameter-of-binary-tree",
    "closest-binary-search-tree-value", "bst-average-less-than-k", "copy-binary-tree-with-random-pointer",
    "random-pick-with-weight", "insert-into-a-sorted-circular-linked-list", "copy-list-with-random-pointer",
    "kth-largest-element-in-an-array", "kth-largest-from-k-sorted-lists", "top-k-frequent-elements",
    "shortest-distance-from-all-buildings", "making-a-large-island", "accounts-merge", "alien-dictionary",
    "find-duplicate-file-in-system", "valid-word", "merge-sorted-array", "sliding-window-maximum",
    "path-sum-iii", "132-pattern", "one-edit-distance",
  ],
  Google: [
    "two-sum", "median-of-two-sorted-arrays", "trapping-rain-water", "longest-substring-without-repeating-characters",
    "longest-consecutive-sequence", "minimum-window-substring", "number-of-islands", "word-ladder", "alien-dictionary",
    "course-schedule", "course-schedule-ii", "network-delay-time", "cheapest-flights-within-k-stops", "sudoku-solver",
    "n-queens", "find-median-from-data-stream", "making-a-large-island", "merge-intervals", "insert-interval",
    "one-edit-distance", "word-search-ii", "serialize-and-deserialize-binary-tree", "random-pick-with-weight",
    "shortest-path-in-binary-matrix",
  ],
  Amazon: [
    "two-sum", "lru-cache", "number-of-islands", "rotting-oranges", "merge-k-sorted-lists", "trapping-rain-water",
    "top-k-frequent-elements", "group-anagrams", "merge-intervals", "meeting-rooms-ii", "word-ladder",
    "course-schedule", "copy-list-with-random-pointer", "add-two-numbers", "kth-largest-element-in-an-array",
    "valid-parentheses", "minimum-window-substring", "binary-tree-level-order-traversal", "find-median-from-data-stream",
    "daily-temperatures", "longest-palindromic-substring", "3sum", "search-in-rotated-sorted-array", "accounts-merge",
    "word-search", "letter-combinations-of-a-phone-number", "pacific-atlantic-water-flow",
  ],
  Microsoft: [
    "reverse-linked-list", "valid-parentheses", "lru-cache", "spiral-matrix", "rotate-image",
    "serialize-and-deserialize-binary-tree", "lowest-common-ancestor-of-a-binary-tree", "validate-binary-search-tree",
    "merge-k-sorted-lists", "add-two-numbers", "longest-palindromic-substring", "container-with-most-water",
    "number-of-islands", "clone-graph", "implement-trie-prefix-tree", "word-search", "3sum",
    "binary-tree-level-order-traversal", "sort-an-array", "divide-two-integers", "symmetric-tree", "same-tree",
  ],
  Apple: [
    "two-sum", "contains-duplicate", "valid-anagram", "group-anagrams", "valid-palindrome", "lru-cache",
    "merge-intervals", "reverse-linked-list", "number-of-islands", "maximum-depth-of-binary-tree", "house-robber",
    "maximum-product-subarray", "spiral-matrix", "rotate-image",
  ],
  Bloomberg: [
    "two-sum", "valid-parentheses", "lru-cache", "merge-intervals", "minimum-remove-to-make-valid-parentheses",
    "simplify-path", "daily-temperatures", "insert-interval", "number-of-islands", "implement-queue-using-stacks",
    "implement-stack-using-queues", "add-two-numbers", "copy-list-with-random-pointer",
    "remove-duplicates-from-sorted-array", "find-the-duplicate-number", "binary-tree-right-side-view",
  ],
};

// Problems reported for a company in a recent period, most frequent first (the order candidates
// report them). Like the company lists above, these are an indication from public reports, not
// official data. A slug that Beetcode does not have yet is simply not shown. Database, shell and
// pandas problems are left out, because Beetcode runs Python, JavaScript, Java and C++ only.
export type Period = "30d" | "3m" | "6m";
export const PERIODS: Period[] = ["30d", "3m", "6m"];

export const COMPANY_PERIODS: Record<string, Partial<Record<Period, string[]>>> = {
  Meta: {
    "30d": [
      "two-sum", "valid-parentheses", "buildings-with-an-ocean-view", "valid-word-abbreviation",
      "kth-largest-element-in-an-array", "resulting-string-after-adjacent-removals", "valid-palindrome",
      "top-k-frequent-elements", "median-of-two-sorted-arrays",
      "check-if-an-original-string-exists-given-two-encoded-strings", "climbing-stairs", "simplify-path",
    ],
    "3m": [
      "two-sum", "add-two-numbers", "longest-substring-without-repeating-characters", "median-of-two-sorted-arrays",
      "longest-palindromic-substring", "3sum", "valid-parentheses", "remove-duplicates-from-sorted-array",
      "next-permutation", "find-first-and-last-position-of-element-in-sorted-array", "best-time-to-buy-and-sell-stock",
      "valid-palindrome", "move-zeroes", "merge-two-sorted-lists", "container-with-most-water", "palindrome-number",
      "trapping-rain-water", "subsets", "binary-search", "single-number", "power-of-two", "lru-cache",
      "diameter-of-binary-tree", "valid-sudoku", "fruit-into-baskets", "zigzag-conversion", "isomorphic-strings",
      "spiral-matrix", "number-of-islands", "binary-tree-preorder-traversal", "reverse-string", "merge-sorted-array",
      "shortest-subarray-with-sum-at-least-k", "minimum-add-to-make-parentheses-valid", "remove-invalid-parentheses",
      "minimum-insertions-to-balance-a-parentheses-string", "jump-game", "remove-duplicates-from-sorted-array-ii",
      "add-binary", "intersection-of-two-arrays", "top-k-frequent-elements", "goat-latin", "basic-calculator-ii",
      "check-if-array-is-sorted-and-rotated", "sqrtx", "single-number-ii", "remove-element", "valid-word-abbreviation",
      "minimum-operations-to-make-elements-within-k-subarrays-equal", "find-the-distance-value-between-two-arrays",
      "count-zero-request-servers", "longest-strictly-increasing-or-strictly-decreasing-subarray", "count-primes",
      "symmetric-tree", "non-overlapping-intervals", "number-of-sub-arrays-with-odd-sum",
      "kth-largest-element-in-an-array", "longest-consecutive-sequence", "maximum-total-damage-with-spell-casting",
      "minimum-number-of-changes-to-make-binary-string-beautiful", "add-two-integers", "buildings-with-an-ocean-view",
      "top-k-frequent-words", "lowest-common-ancestor-of-a-binary-tree", "sliding-window-median",
      "search-insert-position", "reverse-integer", "add-strings", "subarray-sum-equals-k",
      "resulting-string-after-adjacent-removals", "gas-station", "contains-duplicate", "simplify-path",
      "linked-list-cycle", "ransom-note", "shortest-path-in-binary-matrix", "subtree-of-another-tree", "path-sum",
      "shuffle-the-array", "valid-anagram", "possible-bipartition", "concatenation-of-array", "roman-to-integer",
      "largest-rectangle-in-histogram", "check-if-an-original-string-exists-given-two-encoded-strings",
      "best-time-to-buy-and-sell-stock-ii", "is-subsequence", "daily-temperatures", "climbing-stairs",
      "minimum-cost-for-tickets", "minimum-swaps-to-sort-by-digit-sum", "group-anagrams",
    ],
    "6m": [
      "two-sum", "add-two-numbers", "longest-substring-without-repeating-characters", "longest-palindromic-substring",
      "reverse-integer", "palindrome-number", "container-with-most-water", "regular-expression-matching",
      "roman-to-integer", "longest-common-prefix", "3sum", "3sum-closest", "remove-nth-node-from-end-of-list",
      "valid-parentheses", "merge-two-sorted-lists", "generate-parentheses", "merge-k-sorted-lists",
      "remove-duplicates-from-sorted-array", "remove-element", "find-the-index-of-the-first-occurrence-in-a-string",
      "next-permutation", "search-in-rotated-sorted-array", "find-first-and-last-position-of-element-in-sorted-array",
      "trapping-rain-water", "rotate-image", "group-anagrams", "powx-n", "maximum-subarray", "spiral-matrix",
      "jump-game", "merge-intervals", "unique-paths", "plus-one", "sqrtx", "climbing-stairs",
      "minimum-window-substring", "subsets", "search-a-2d-matrix", "merge-sorted-array",
      "validate-binary-search-tree", "median-of-two-sorted-arrays", "pascals-triangle",
      "best-time-to-buy-and-sell-stock", "valid-palindrome", "longest-consecutive-sequence",
      "sum-root-to-leaf-numbers", "palindrome-partitioning", "single-number", "lru-cache", "find-peak-element",
      "two-sum-ii-input-array-is-sorted", "majority-element", "rotate-array", "house-robber",
      "binary-tree-right-side-view", "number-of-islands", "reverse-linked-list", "course-schedule",
      "kth-largest-element-in-an-array", "contains-duplicate", "contains-duplicate-ii", "power-of-two",
      "product-of-array-except-self", "valid-anagram", "move-zeroes", "top-k-frequent-elements", "add-strings",
      "longest-repeating-character-replacement", "next-greater-element-i", "contiguous-array",
      "diameter-of-binary-tree", "subarray-sum-equals-k", "can-place-flowers", "asteroid-collision",
      "squares-of-a-sorted-array", "interval-list-intersections", "vertical-order-traversal-of-a-binary-tree",
      "max-consecutive-ones-iii", "shortest-path-in-binary-matrix", "minimum-remove-to-make-valid-parentheses",
      "binary-search", "middle-of-the-linked-list", "reverse-string", "max-consecutive-ones",
      "koko-eating-bananas", "best-time-to-buy-and-sell-stock-ii", "longest-valid-parentheses", "integer-to-roman",
      "search-insert-position", "sliding-window-maximum", "happy-number", "valid-parenthesis-string", "n-queens",
      "combination-sum", "rotting-oranges", "single-element-in-a-sorted-array", "longest-increasing-subsequence",
      "intersection-of-two-arrays", "balanced-binary-tree", "coin-change", "maximum-product-subarray",
      "first-bad-version", "maximum-average-subarray-i", "integer-break", "symmetric-tree", "set-mismatch",
      "check-if-array-is-sorted-and-rotated", "concatenation-of-array", "fibonacci-number",
      "evaluate-reverse-polish-notation", "daily-temperatures", "combinations", "subarray-product-less-than-k",
      "linked-list-cycle", "edit-distance", "minimum-size-subarray-sum", "remove-duplicates-from-sorted-array-ii",
      "rotate-string", "fruit-into-baskets", "valid-sudoku", "count-good-numbers", "search-a-2d-matrix-ii",
      "surrounded-regions", "merge-strings-alternately", "kids-with-the-greatest-number-of-candies", "decode-string",
      "find-the-smallest-divisor-given-a-threshold", "sort-colors", "binary-tree-inorder-traversal",
      "burst-balloons", "number-of-substrings-containing-all-three-characters", "sort-an-array",
      "online-stock-span", "first-unique-character-in-a-string", "subsets-ii", "largest-number",
      "rank-transform-of-an-array", "serialize-and-deserialize-binary-tree", "sequential-digits", "is-subsequence",
      "cheapest-flights-within-k-stops", "triangle", "permutation-sequence", "linked-list-cycle-ii",
      "maximum-length-substring-with-two-occurrences", "minimum-cost-to-move-chips-to-the-same-position",
      "maximize-active-section-with-trade-i", "count-and-say", "add-two-integers", "implement-trie-prefix-tree",
      "reverse-words-in-a-string", "binary-tree-level-order-traversal", "running-sum-of-1d-array",
      "subarray-sums-divisible-by-k", "reverse-vowels-of-a-string", "remove-linked-list-elements",
      "reverse-nodes-in-k-group", "smallest-palindromic-rearrangement-i", "smallest-palindromic-rearrangement-ii",
      "distinct-subsequences", "stone-game", "perfect-squares", "permutation-in-string", "house-robber-ii",
      "ransom-note", "range-sum-query-immutable", "smallest-divisible-digit-product-ii",
      "find-the-lexicographically-smallest-valid-sequence", "predict-the-winner", "missing-number", "add-binary",
      "find-the-largest-almost-missing-integer", "string-to-integer-atoi", "continuous-subarray-sum",
      "cinema-seat-allocation", "stone-game-ii", "delete-node-in-a-linked-list", "sum-of-square-numbers",
      "remove-outermost-parentheses", "make-lexicographically-smallest-array-by-swapping-elements",
      "construct-uniform-parity-array-i", "unique-binary-search-trees", "unique-paths-ii", "group-shifted-strings",
      "minimum-number-of-days-to-make-m-bouquets", "task-scheduler", "nim-game",
      "frequency-of-the-most-frequent-element", "image-overlap", "count-commas-in-range",
      "maximum-number-of-non-overlapping-palindrome-substrings",
      "find-two-non-overlapping-sub-arrays-each-with-target-sum", "zigzag-conversion",
      "find-missing-and-repeated-values", "isomorphic-strings", "greatest-common-divisor-of-strings",
      "count-primes", "candy", "maximum-profit-in-job-scheduling", "arranging-coins",
      "binary-tree-preorder-traversal", "maximum-nesting-depth-of-the-parentheses", "maximum-gap",
      "score-of-parentheses", "shortest-subarray-with-sum-at-least-k", "minimum-add-to-make-parentheses-valid",
      "binary-tree-zigzag-level-order-traversal", "remove-invalid-parentheses",
      "minimum-insertions-to-balance-a-parentheses-string", "time-needed-to-buy-tickets",
      "maximum-alternating-sum-of-squares", "maximize-sum-of-squares-of-digits", "boats-to-save-people",
      "goat-latin", "lexicographical-numbers", "basic-calculator-ii", "minimum-operations-to-sort-a-string",
      "split-array-largest-sum", "valid-word-abbreviation", "number-of-digit-one", "count-days-spent-together",
      "range-sum-query-2d-immutable", "non-overlapping-intervals", "single-number-ii",
      "remove-duplicates-from-sorted-list", "find-median-from-data-stream",
      "capacity-to-ship-packages-within-d-days", "wildcard-matching", "simplify-path",
      "minimum-operations-to-make-elements-within-k-subarrays-equal", "permutations",
      "find-the-distance-value-between-two-arrays", "count-zero-request-servers",
      "guess-number-higher-or-lower-ii", "longest-strictly-increasing-or-strictly-decreasing-subarray",
      "number-of-sub-arrays-with-odd-sum", "maximum-total-damage-with-spell-casting",
      "minimum-number-of-changes-to-make-binary-string-beautiful", "unique-binary-search-trees-ii", "decode-ways",
      "nested-list-weight-sum", "buildings-with-an-ocean-view", "maximum-number-of-items-from-sale-i",
      "unique-number-of-occurrences", "top-k-frequent-words", "lowest-common-ancestor-of-a-binary-tree",
      "sliding-window-median", "resulting-string-after-adjacent-removals", "gas-station",
      "nearest-exit-from-entrance-in-maze", "sum-of-left-leaves", "subtree-of-another-tree",
      "kth-missing-positive-number", "shuffle-the-array", "path-sum", "4sum", "largest-rectangle-in-histogram",
      "min-stack", "possible-bipartition", "toeplitz-matrix", "find-if-path-exists-in-graph",
      "minimum-swaps-to-sort-by-digit-sum", "check-if-an-original-string-exists-given-two-encoded-strings",
      "jewels-and-stones", "minimum-cost-for-tickets", "best-time-to-buy-and-sell-stock-iii",
    ],
  },
};

// A company's all-time list also includes everything from its recent periods
for (const [name, periods] of Object.entries(COMPANY_PERIODS)) {
  const all = new Set(COMPANIES[name] ?? []);
  for (const list of Object.values(periods)) for (const slug of list ?? []) all.add(slug);
  COMPANIES[name] = [...all];
}

export const COMPANY_NAMES = Object.keys(COMPANIES);

// When the period lists were last refreshed (YYYY-MM-DD)
export const COMPANY_UPDATED: Record<string, string> = { Meta: "2026-12-23" };

export const companySlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const findCompany = (slug: string) => COMPANY_NAMES.find((n) => companySlug(n) === slug) ?? null;
