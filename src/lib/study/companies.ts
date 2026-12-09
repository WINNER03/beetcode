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

export const COMPANY_NAMES = Object.keys(COMPANIES);
