import type { Category, Lesson } from "./types";
import { basicStructures, advancedStructures } from "./data-structures";
import { basicSearch, advancedSearch, sorting } from "./algorithms";
import { patterns, mathProblems, otherProblems } from "./patterns";

export type { Category, Lesson } from "./types";

const bigO: Lesson = {
  slug: "big-o",
  title: "Time & Space Complexity",
  important: true,
  summary: "Big-O in one page: the seven classes you must recognize instantly.",
  idea: [
    "Big-O describes how the work (time) or memory (space) **grows** as the input size n grows. Drop constants and smaller terms: `3n² + 5n + 2` is **O(n²)**. Interviewers expect it for every solution you write.",
    "From best to worst: **O(1) → O(log n) → O(n) → O(n log n) → O(n²) → O(2ⁿ) → O(n!)**. For n = 1,000,000: log n ≈ 20, n log n ≈ 20 million, n² = 10¹² (too slow).",
    "**Read it off the code**: a lookup `map.get(key)` or `arr[i]` is O(1). Halving the range each step (`n → n/2 → n/4…`) is O(log n). One loop over the input is O(n). Sorting is O(n log n). Two nested loops over the input is O(n²). Include-or-skip each element is O(2ⁿ). Generating all orderings is O(n!).",
    "**Space**: count the extra memory you allocate. A few variables or pointers is O(1). A hashmap, set, array, queue, or recursion depth proportional to n is O(n). Recursion on a balanced tree is O(log n). An n × n grid or DP table is O(n²).",
    "**Use constraints as a hint**: n ≤ 10 → O(n!) is OK; n ≤ 20 → O(2ⁿ); n ≤ 500 → O(n³); n ≤ 5,000 → O(n²); n ≤ 10⁶ → O(n log n) or O(n); n up to 10⁹ → O(log n) or O(1).",
  ],
  when: [
    "Every interview answer: state time and space before you're asked.",
    "Choosing an approach from the constraints (see the table of n limits above).",
    "Spotting hidden costs: `x in list`, `list.pop(0)`, string concatenation in a loop and slicing are all O(n).",
  ],
  complexity: [
    ["O(1): constant", "map.get(key), arr[i], push/pop", "a few variables"],
    ["O(log n): logarithmic", "binary search, heap push/pop", "balanced-tree recursion"],
    ["O(n): linear", "one pass, BFS/DFS on n nodes", "hashmap / set / array of n"],
    ["O(n log n): linearithmic", "sorting, merge sort, n heap ops", "merge sort buffer"],
    ["O(n²): quadratic", "nested loops, comparing all pairs", "n × n grid / DP table"],
    ["O(2ⁿ): exponential", "subsets, include-or-skip backtracking", "-"],
    ["O(n!): factorial", "all permutations", "-"],
  ],
  python: String.raw`import bisect


def constant(arr, d, key):            # O(1)
    return arr[0], d.get(key)


def logarithmic(sorted_nums, x):      # O(log n): n -> n/2 -> n/4 ...
    return bisect.bisect_left(sorted_nums, x)


def linear(nums):                     # O(n): one pass
    total = 0
    for x in nums:
        total += x
    return total


def linearithmic(nums):               # O(n log n): sorting
    return sorted(nums)


def quadratic(nums):                  # O(n^2): every pair
    pairs = 0
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            pairs += 1
    return pairs


def exponential(nums):                # O(2^n): include or skip each element
    if not nums:
        return [[]]
    rest = exponential(nums[1:])
    return rest + [[nums[0]] + s for s in rest]


def factorial_time(nums):             # O(n!): every ordering
    if len(nums) <= 1:
        return [nums]
    return [[x] + p for i, x in enumerate(nums)
            for p in factorial_time(nums[:i] + nums[i + 1:])]


nums = [3, 1, 2]
print(constant(nums, {"a": 1}, "a"), logarithmic([1, 2, 3], 2), linear(nums))  # (3, 1) 1 6
print(linearithmic(nums), quadratic(nums))                                     # [1, 2, 3] 3
print(len(exponential(nums)), len(factorial_time(nums)))                       # 8 6`,
  js: String.raw`const constant = (arr, map, key) => [arr[0], map.get(key)]; // O(1)

function logarithmic(sorted, x) { // O(log n): n -> n/2 -> n/4 ...
  let lo = 0, hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < x) lo = mid + 1; else hi = mid;
  }
  return lo;
}

function linear(nums) { // O(n): one pass
  let total = 0;
  for (let i = 0; i < nums.length; i++) total += nums[i];
  return total;
}

const linearithmic = (nums) => [...nums].sort((a, b) => a - b); // O(n log n)

function quadratic(nums) { // O(n^2): every pair
  let pairs = 0;
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++) pairs++;
  return pairs;
}

function exponential(nums) { // O(2^n): include or skip
  if (!nums.length) return [[]];
  const rest = exponential(nums.slice(1));
  return [...rest, ...rest.map((s) => [nums[0], ...s])];
}

function factorialTime(nums) { // O(n!): every ordering
  if (nums.length <= 1) return [nums];
  return nums.flatMap((x, i) =>
    factorialTime([...nums.slice(0, i), ...nums.slice(i + 1)]).map((p) => [x, ...p]));
}

const nums = [3, 1, 2];
console.log(constant(nums, new Map([["a", 1]]), "a"), logarithmic([1, 2, 3], 2), linear(nums)); // [3, 1] 1 6
console.log(linearithmic(nums), quadratic(nums));                     // [1, 2, 3] 3
console.log(exponential(nums).length, factorialTime(nums).length);    // 8 6`,
  pitfalls: [
    "O(n + m) is not O(n) when the two inputs have unrelated sizes; keep both.",
    "Recursion uses stack space: a recursive DFS is O(h) space even with no explicit data structure.",
    "Amortized O(1) (dynamic array append) is still O(1) on average, but a single call can be O(n).",
  ],
};

export const CATEGORIES: Category[] = [
  { id: "complexity", title: "Complexity", blurb: "The yardstick for every solution. Start here.", lessons: [bigO] },
  { id: "basic-structures", title: "Basic Data Structures", blurb: "Know how they work, when to use them, and how to build them.", lessons: basicStructures },
  { id: "advanced-structures", title: "Advanced Data Structures", blurb: "Built from the basic ones, and the key to fast solutions.", lessons: advancedStructures },
  { id: "basic-search", title: "Searching & Traversal", blurb: "How trees, graphs and sorted data are explored.", lessons: basicSearch },
  { id: "advanced-search", title: "Advanced Searching", blurb: "In order of how often they come up.", lessons: advancedSearch },
  { id: "sorting", title: "Sorting Algorithms", blurb: "Be able to write each of these from memory.", lessons: sorting },
  { id: "patterns", title: "Common Patterns", blurb: "Reusable approaches that crack whole families of problems.", lessons: patterns },
  { id: "math", title: "Math-Based Problems", blurb: "Counting, ordering and choosing.", lessons: mathProblems },
  { id: "other", title: "Other Common Problems", blurb: "Classics that test careful, low-level coding.", lessons: otherProblems },
];

export const LESSONS: Lesson[] = CATEGORIES.flatMap((c) => c.lessons);

export function findLesson(slug: string) {
  const i = LESSONS.findIndex((l) => l.slug === slug);
  if (i === -1) return null;
  return {
    lesson: LESSONS[i],
    category: CATEGORIES.find((c) => c.lessons.includes(LESSONS[i]))!,
    prev: LESSONS[i - 1] ?? null,
    next: LESSONS[i + 1] ?? null,
  };
}
