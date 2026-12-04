import type { Lesson } from "./types";

export const patterns: Lesson[] = [
  {
    slug: "recursion",
    title: "Recursion",
    important: true,
    summary: "A function that solves a problem by calling itself on a smaller piece.",
    idea: [
      "Every recursive function has two parts: a **base case** that answers the smallest input directly, and a **recursive case** that shrinks the problem and trusts the call to solve the smaller piece. If the input doesn't shrink toward the base case, it never stops.",
      "Each call gets its own frame on the **call stack**, so recursion uses O(depth) memory. Python's default limit is about 1000 frames; JS overflows somewhere around 10,000.",
      "When the same subproblem is solved many times (Fibonacci, grid paths), cache results in a hashmap: **memoization**. That turns exponential recursion into polynomial **dynamic programming**.",
      "How to think: write down what the function *returns* for a given input, assume it works for smaller inputs (the 'leap of faith'), and only build the current step.",
    ],
    when: [
      "Trees and graphs (DFS), nested structures (JSON, nested lists).",
      "Divide & conquer: merge sort, quick sort, binary search.",
      "Backtracking: permutations, subsets, N-Queens.",
      "Top-down dynamic programming with memoization.",
    ],
    complexity: [
      ["Time", "(# of calls) × (work per call)", "-"],
      ["Space", "-", "O(max depth)"],
      ["Naive Fibonacci", "O(2ⁿ)", "O(n)"],
      ["Memoized Fibonacci", "O(n)", "O(n)"],
    ],
    python: String.raw`from functools import lru_cache


def factorial(n):
    if n <= 1:                      # base case
        return 1
    return n * factorial(n - 1)     # smaller problem


def fib_naive(n):                   # O(2^n): recomputes the same values
    return n if n < 2 else fib_naive(n - 1) + fib_naive(n - 2)


@lru_cache(maxsize=None)            # memoization -> O(n)
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)


def flatten(nested):                # recursion over nested structure
    out = []
    for x in nested:
        if isinstance(x, list):
            out.extend(flatten(x))
        else:
            out.append(x)
    return out


def power(x, n):                    # fast exponent: O(log n) calls
    if n == 0:
        return 1
    half = power(x, n // 2)
    return half * half * (x if n % 2 else 1)


print(factorial(5), fib_naive(10), fib(50))   # 120 55 12586269025
print(flatten([1, [2, [3, 4]], 5]))           # [1, 2, 3, 4, 5]
print(power(2, 10))                           # 1024`,
    js: String.raw`function factorial(n) {
  if (n <= 1) return 1;          // base case
  return n * factorial(n - 1);   // smaller problem
}

const fibNaive = (n) => (n < 2 ? n : fibNaive(n - 1) + fibNaive(n - 2)); // O(2^n)

function fib(n, memo = new Map()) { // memoization -> O(n)
  if (n < 2) return n;
  if (!memo.has(n)) memo.set(n, fib(n - 1, memo) + fib(n - 2, memo));
  return memo.get(n);
}

const flatten = (nested) => nested.flatMap((x) => (Array.isArray(x) ? flatten(x) : [x]));

function power(x, n) { // fast exponent: O(log n) calls
  if (n === 0) return 1;
  const half = power(x, Math.floor(n / 2));
  return half * half * (n % 2 ? x : 1);
}

console.log(factorial(5), fibNaive(10), fib(50)); // 120 55 12586269025
console.log(flatten([1, [2, [3, 4]], 5]));        // [1, 2, 3, 4, 5]
console.log(power(2, 10));                        // 1024`,
    pitfalls: [
      "Missing or unreachable base case → infinite recursion / stack overflow.",
      "Default mutable arguments in Python (`def f(x, memo={})`) are shared between calls.",
      "Recursion depth = memory. Deep inputs may need an iterative rewrite.",
    ],
    practice: ["recursion", "dynamic-programming"],
  },
  {
    slug: "backtracking",
    title: "Backtracking",
    important: true,
    summary: "Build a solution step by step; undo the last choice when it leads nowhere.",
    idea: [
      "Backtracking is DFS over a **tree of choices**. At each step you **choose** an option, **explore** recursively, then **un-choose** (undo) it so the next option starts from a clean state.",
      "The template: `if complete: record a copy; for each option: if valid: choose → recurse → undo`. Almost every 'generate all…' problem fits it.",
      "Speed comes from **pruning**: stop exploring as soon as a partial solution can't work (sum already too big, queen already attacked, prefix not in the trie). Sorting the input first often enables pruning and duplicate skipping.",
      "Typical cost is exponential: O(2ⁿ) for subsets, O(n!) for permutations, times the cost of copying each answer.",
    ],
    when: [
      "\"Return all\" combinations, subsets, permutations, partitions.",
      "Constraint puzzles: N-Queens, Sudoku, word search.",
      "Small inputs (n ≤ ~20) are a strong hint.",
    ],
    complexity: [
      ["Subsets", "O(n · 2ⁿ)", "O(n) recursion"],
      ["Permutations", "O(n · n!)", "O(n)"],
      ["N-Queens", "O(n!)", "O(n)"],
    ],
    python: String.raw`def combination_sum(candidates, target):   # reuse allowed
    candidates.sort()
    out, path = [], []

    def go(start, remaining):
        if remaining == 0:
            out.append(path[:])              # record a COPY
            return
        for i in range(start, len(candidates)):
            c = candidates[i]
            if c > remaining:                # prune: sorted, so the rest are bigger
                break
            path.append(c)                   # choose
            go(i, remaining - c)             # explore (i: same number allowed again)
            path.pop()                       # un-choose

    go(0, target)
    return out


def solve_n_queens(n):
    cols, diag, anti = set(), set(), set()
    board, count = [], 0

    def place(r):
        nonlocal count
        if r == n:
            count += 1
            return
        for c in range(n):
            if c in cols or r - c in diag or r + c in anti:
                continue                     # attacked: prune
            cols.add(c); diag.add(r - c); anti.add(r + c)
            place(r + 1)
            cols.remove(c); diag.remove(r - c); anti.remove(r + c)

    place(0)
    return count


print(combination_sum([2, 3, 6, 7], 7))      # [[2, 2, 3], [7]]
print(solve_n_queens(4), solve_n_queens(8))  # 2 92`,
    js: String.raw`function combinationSum(candidates, target) { // reuse allowed
  candidates.sort((a, b) => a - b);
  const out = [], path = [];
  const go = (start, remaining) => {
    if (remaining === 0) { out.push([...path]); return; } // record a COPY
    for (let i = start; i < candidates.length; i++) {
      const c = candidates[i];
      if (c > remaining) break; // prune: sorted, so the rest are bigger
      path.push(c);             // choose
      go(i, remaining - c);     // explore
      path.pop();               // un-choose
    }
  };
  go(0, target);
  return out;
}

function nQueens(n) {
  const cols = new Set(), diag = new Set(), anti = new Set();
  let count = 0;
  const place = (r) => {
    if (r === n) { count++; return; }
    for (let c = 0; c < n; c++) {
      if (cols.has(c) || diag.has(r - c) || anti.has(r + c)) continue; // prune
      cols.add(c); diag.add(r - c); anti.add(r + c);
      place(r + 1);
      cols.delete(c); diag.delete(r - c); anti.delete(r + c);
    }
  };
  place(0);
  return count;
}

console.log(combinationSum([2, 3, 6, 7], 7)); // [[2, 2, 3], [7]]
console.log(nQueens(4), nQueens(8));          // 2 92`,
    pitfalls: [
      "Appending `path` itself instead of a copy: every answer ends up as the same (empty) list.",
      "Forgetting to undo the choice leaks state into sibling branches.",
      "Duplicates in input: sort, then skip `nums[i] == nums[i-1]` when `i > start`.",
    ],
    practice: ["backtracking"],
  },
  {
    slug: "two-pointers",
    title: "Two Pointers",
    summary: "Two indices moving through the data replace a nested loop: O(n²) → O(n).",
    idea: [
      "Instead of checking every pair with two nested loops, keep two indices and move them based on what you see. Each pointer moves at most n times, so it's **O(n)**.",
      "**Opposite ends** (on sorted data): `lo` at the start, `hi` at the end. If the sum is too small, move `lo` right; too big, move `hi` left. Used for pair sums, 3Sum, container with most water, palindromes.",
      "**Same direction** (read/write or slow/fast): a fast pointer scans, a slow pointer marks where the next kept element goes. Used for removing duplicates, moving zeros, partitioning, and cycle detection in linked lists.",
    ],
    when: [
      "Sorted array + pair/triplet condition.",
      "In-place array edits with O(1) extra space.",
      "Palindromes, reversing, merging two sorted arrays.",
    ],
    complexity: [
      ["One pass", "O(n)", "O(1)"],
      ["3Sum (sort + two pointers)", "O(n²)", "O(1) extra"],
    ],
    python: String.raw`def pair_sum_sorted(nums, target):        # opposite ends
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        s = nums[lo] + nums[hi]
        if s == target:
            return [lo, hi]
        if s < target:
            lo += 1
        else:
            hi -= 1
    return []


def three_sum(nums):
    nums.sort()
    out = []
    for i in range(len(nums) - 2):
        if i and nums[i] == nums[i - 1]:      # skip duplicate anchors
            continue
        lo, hi = i + 1, len(nums) - 1
        while lo < hi:
            s = nums[i] + nums[lo] + nums[hi]
            if s < 0:
                lo += 1
            elif s > 0:
                hi -= 1
            else:
                out.append([nums[i], nums[lo], nums[hi]])
                lo += 1
                while lo < hi and nums[lo] == nums[lo - 1]:
                    lo += 1
    return out


def remove_duplicates(nums):               # same direction: slow writes, fast reads
    slow = 0
    for fast in range(len(nums)):
        if fast == 0 or nums[fast] != nums[fast - 1]:
            nums[slow] = nums[fast]
            slow += 1
    return slow


def is_palindrome(s):
    s = [c.lower() for c in s if c.isalnum()]
    lo, hi = 0, len(s) - 1
    while lo < hi:
        if s[lo] != s[hi]:
            return False
        lo, hi = lo + 1, hi - 1
    return True


print(pair_sum_sorted([1, 3, 4, 6, 9], 10))       # [0, 4]
print(three_sum([-1, 0, 1, 2, -1, -4]))           # [[-1, -1, 2], [-1, 0, 1]]
a = [1, 1, 2, 3, 3]
print(remove_duplicates(a), a[:3])                # 3 [1, 2, 3]
print(is_palindrome("A man, a plan, a canal: Panama"))  # True`,
    js: String.raw`function pairSumSorted(nums, target) { // opposite ends
  let lo = 0, hi = nums.length - 1;
  while (lo < hi) {
    const s = nums[lo] + nums[hi];
    if (s === target) return [lo, hi];
    if (s < target) lo++; else hi--;
  }
  return [];
}

function threeSum(nums) {
  nums.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (i && nums[i] === nums[i - 1]) continue; // skip duplicate anchors
    let lo = i + 1, hi = nums.length - 1;
    while (lo < hi) {
      const s = nums[i] + nums[lo] + nums[hi];
      if (s < 0) lo++;
      else if (s > 0) hi--;
      else {
        out.push([nums[i], nums[lo], nums[hi]]);
        lo++;
        while (lo < hi && nums[lo] === nums[lo - 1]) lo++;
      }
    }
  }
  return out;
}

function removeDuplicates(nums) { // same direction: slow writes, fast reads
  let slow = 0;
  for (let fast = 0; fast < nums.length; fast++) {
    if (fast === 0 || nums[fast] !== nums[fast - 1]) nums[slow++] = nums[fast];
  }
  return slow;
}

console.log(pairSumSorted([1, 3, 4, 6, 9], 10));  // [0, 4]
console.log(threeSum([-1, 0, 1, 2, -1, -4]));     // [[-1, -1, 2], [-1, 0, 1]]
const a = [1, 1, 2, 3, 3];
console.log(removeDuplicates(a), a.slice(0, 3));  // 3 [1, 2, 3]`,
    pitfalls: [
      "Opposite-end pointers need **sorted** data (or a monotonic property) to know which side to move.",
      "Skip duplicates after a match, or 3Sum returns repeated triplets.",
    ],
    practice: ["two-pointers"],
  },
  {
    slug: "sliding-window",
    title: "Sliding Window",
    summary: "Track a contiguous range that grows on the right and shrinks on the left.",
    idea: [
      "For problems about **contiguous** subarrays or substrings, keep a window `[left, right]`. Extend `right` one step at a time; when the window breaks the rule, move `left` forward until it's valid again. Each index enters and leaves once: **O(n)**.",
      "**Fixed size k**: add `nums[right]`, remove `nums[right - k]`. **Variable size**: shrink with a `while` loop while the window is invalid, then update the best answer.",
      "Keep window state in O(1)-updatable form: a running sum, a hashmap of counts, or a 'number of distinct characters' counter.",
    ],
    when: [
      "\"Longest / shortest substring or subarray such that...\".",
      "Max sum of k consecutive elements, averages, anagrams in a string.",
      "Minimum window containing all characters.",
    ],
    complexity: [
      ["Window pass", "O(n)", "O(k) or O(alphabet)"],
    ],
    python: String.raw`def max_sum_k(nums, k):                      # fixed size
    window = sum(nums[:k])
    best = window
    for right in range(k, len(nums)):
        window += nums[right] - nums[right - k]
        best = max(best, window)
    return best


def longest_unique_substring(s):              # variable size
    last = {}
    left = best = 0
    for right, ch in enumerate(s):
        if ch in last and last[ch] >= left:
            left = last[ch] + 1                # jump past the repeat
        last[ch] = right
        best = max(best, right - left + 1)
    return best


def min_subarray_len(target, nums):           # shortest window with sum >= target
    left = total = 0
    best = float("inf")
    for right, x in enumerate(nums):
        total += x
        while total >= target:                 # valid: try to shrink
            best = min(best, right - left + 1)
            total -= nums[left]
            left += 1
    return 0 if best == float("inf") else best


print(max_sum_k([2, 1, 5, 1, 3, 2], 3))           # 9
print(longest_unique_substring("abcabcbb"))       # 3
print(min_subarray_len(7, [2, 3, 1, 2, 4, 3]))    # 2`,
    js: String.raw`function maxSumK(nums, k) { // fixed size
  let window = nums.slice(0, k).reduce((a, b) => a + b, 0), best = window;
  for (let right = k; right < nums.length; right++) {
    window += nums[right] - nums[right - k];
    best = Math.max(best, window);
  }
  return best;
}

function longestUniqueSubstring(s) { // variable size
  const last = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (last.has(ch) && last.get(ch) >= left) left = last.get(ch) + 1; // jump past repeat
    last.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}

function minSubarrayLen(target, nums) { // shortest window with sum >= target
  let left = 0, total = 0, best = Infinity;
  nums.forEach((x, right) => {
    total += x;
    while (total >= target) { // valid: try to shrink
      best = Math.min(best, right - left + 1);
      total -= nums[left++];
    }
  });
  return best === Infinity ? 0 : best;
}

console.log(maxSumK([2, 1, 5, 1, 3, 2], 3));        // 9
console.log(longestUniqueSubstring("abcabcbb"));    // 3
console.log(minSubarrayLen(7, [2, 3, 1, 2, 4, 3])); // 2`,
    pitfalls: [
      "Shrinking by sum only works with **non-negative** numbers. With negatives, use prefix sums + hashmap.",
      "Window length is `right - left + 1`.",
    ],
    practice: ["sliding-window"],
  },
  {
    slug: "divide-and-conquer",
    title: "Divide & Conquer",
    summary: "Split into independent halves, solve each, combine the results.",
    idea: [
      "Three steps: **divide** the input into smaller independent parts (usually halves), **conquer** each part recursively, **combine** the partial answers. Merge sort, quick sort and binary search are the classic examples.",
      "The running time follows the **Master Theorem**. The common case `T(n) = 2T(n/2) + O(n)` (two halves plus linear combine) is **O(n log n)**. `T(n) = T(n/2) + O(1)` (binary search) is **O(log n)**.",
      "Unlike dynamic programming, subproblems **don't overlap**, so there's nothing to cache.",
    ],
    when: [
      "Sorting (merge/quick), searching (binary search).",
      "Building balanced trees from sorted data.",
      "Maximum subarray, closest pair of points, fast exponentiation, Karatsuba multiplication.",
    ],
    complexity: [
      ["T(n) = 2T(n/2) + O(n)", "O(n log n)", "-"],
      ["T(n) = T(n/2) + O(1)", "O(log n)", "-"],
      ["T(n) = 2T(n/2) + O(1)", "O(n)", "-"],
    ],
    python: String.raw`class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right


def sorted_array_to_bst(nums, lo=0, hi=None):
    if hi is None:
        hi = len(nums) - 1
    if lo > hi:
        return None
    mid = (lo + hi) // 2                       # divide
    return TreeNode(nums[mid],                 # combine
                    sorted_array_to_bst(nums, lo, mid - 1),
                    sorted_array_to_bst(nums, mid + 1, hi))


def max_subarray(nums, lo=0, hi=None):         # D&C version, O(n log n)
    if hi is None:
        hi = len(nums) - 1
    if lo == hi:
        return nums[lo]
    mid = (lo + hi) // 2
    best_left = max_subarray(nums, lo, mid)
    best_right = max_subarray(nums, mid + 1, hi)
    # best sum crossing the middle
    s, left_part = 0, float("-inf")
    for i in range(mid, lo - 1, -1):
        s += nums[i]
        left_part = max(left_part, s)
    s, right_part = 0, float("-inf")
    for i in range(mid + 1, hi + 1):
        s += nums[i]
        right_part = max(right_part, s)
    return max(best_left, best_right, left_part + right_part)


def height(t):
    return 1 + max(height(t.left), height(t.right)) if t else 0


print(height(sorted_array_to_bst(list(range(15)))))     # 4 (balanced)
print(max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]))     # 6`,
    js: String.raw`class TreeNode {
  constructor(val, left = null, right = null) { this.val = val; this.left = left; this.right = right; }
}

function sortedArrayToBST(nums, lo = 0, hi = nums.length - 1) {
  if (lo > hi) return null;
  const mid = (lo + hi) >> 1; // divide
  return new TreeNode(nums[mid], sortedArrayToBST(nums, lo, mid - 1), sortedArrayToBST(nums, mid + 1, hi));
}

function maxSubarray(nums, lo = 0, hi = nums.length - 1) { // D&C, O(n log n)
  if (lo === hi) return nums[lo];
  const mid = (lo + hi) >> 1;
  const bestLeft = maxSubarray(nums, lo, mid), bestRight = maxSubarray(nums, mid + 1, hi);
  let s = 0, leftPart = -Infinity, rightPart = -Infinity;
  for (let i = mid; i >= lo; i--) { s += nums[i]; leftPart = Math.max(leftPart, s); }
  s = 0;
  for (let i = mid + 1; i <= hi; i++) { s += nums[i]; rightPart = Math.max(rightPart, s); }
  return Math.max(bestLeft, bestRight, leftPart + rightPart); // combine
}

const height = (t) => (t ? 1 + Math.max(height(t.left), height(t.right)) : 0);
console.log(height(sortedArrayToBST([...Array(15).keys()]))); // 4 (balanced)
console.log(maxSubarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]));    // 6`,
    pitfalls: [
      "Unbalanced splits (e.g. n-1 and 1) destroy the log n depth.",
      "If subproblems repeat, you want DP (memoization), not plain D&C.",
    ],
    practice: ["divide-and-conquer"],
  },
  {
    slug: "reservoir-sampling",
    title: "Reservoir Sampling",
    summary: "Pick k uniformly random items from a stream of unknown length, in O(k) memory.",
    idea: [
      "You see items one at a time and don't know how many will come. Keep the first k in a **reservoir**. For the i-th item (1-based, i > k), pick a random integer `j` in `[1, i]`; if `j ≤ k`, replace reservoir slot `j` with the new item.",
      "Why it's fair (k = 1): item i is chosen with probability 1/i, and survives each later item t with probability (t−1)/t. The product telescopes: 1/i × i/(i+1) × … × (n−1)/n = **1/n**. Every item ends up equally likely.",
    ],
    when: [
      "Random sample from a stream or a huge file you can read only once.",
      "Random node of a linked list without knowing its length.",
      "Random index of a target value among duplicates in O(1) extra space.",
    ],
    complexity: [
      ["Process n items", "O(n)", "O(k)"],
    ],
    python: String.raw`import random
from collections import Counter


def reservoir_sample(stream, k):
    reservoir = []
    for i, item in enumerate(stream, start=1):
        if i <= k:
            reservoir.append(item)
        else:
            j = random.randint(1, i)          # inclusive
            if j <= k:
                reservoir[j - 1] = item
    return reservoir


def pick_index(nums, target):                 # random index of target, O(1) space
    chosen, count = -1, 0
    for i, x in enumerate(nums):
        if x == target:
            count += 1
            if random.randint(1, count) == 1:  # keep with prob 1/count
                chosen = i
    return chosen


# Fairness check: each of 0..4 should appear ~20% of the time
counts = Counter(reservoir_sample(range(5), 1)[0] for _ in range(50000))
print(sorted(round(c / 50000, 1) for c in counts.values()))   # [0.2, 0.2, 0.2, 0.2, 0.2]
print(pick_index([1, 2, 3, 3, 3], 3) in (2, 3, 4))            # True`,
    js: String.raw`function reservoirSample(stream, k) {
  const reservoir = [];
  let i = 0;
  for (const item of stream) {
    i++;
    if (i <= k) reservoir.push(item);
    else {
      const j = 1 + Math.floor(Math.random() * i); // 1..i
      if (j <= k) reservoir[j - 1] = item;
    }
  }
  return reservoir;
}

// Fairness check: each of 0..4 should appear ~20% of the time
const counts = [0, 0, 0, 0, 0];
for (let t = 0; t < 50000; t++) counts[reservoirSample([0, 1, 2, 3, 4], 1)[0]]++;
console.log(counts.map((c) => (c / 50000).toFixed(1))); // ['0.2', '0.2', '0.2', '0.2', '0.2']`,
    pitfalls: [
      "Off-by-one in the random range breaks uniformity: use `[1, i]` inclusive (or `[0, i)` with `< k`).",
    ],
  },
  {
    slug: "bit-manipulation",
    title: "Bit Manipulation",
    important: true,
    summary: "AND, OR, XOR, NOT and shifts: tricks that work directly on binary digits.",
    idea: [
      "The operators: `&` (AND: 1 if both bits are 1), `|` (OR: 1 if either is), `^` (XOR: 1 if they differ), `~` (NOT: flip every bit), `<<` / `>>` (shift left/right, i.e. ×2 / ÷2).",
      "**XOR facts** solve many puzzles: `x ^ x = 0`, `x ^ 0 = x`, and order doesn't matter. XOR-ing everything cancels out pairs, leaving the single number.",
      "Must-know tricks: test bit i `(x >> i) & 1`; set it `x | (1 << i)`; clear it `x & ~(1 << i)`; `x & (x - 1)` **drops the lowest set bit** (count bits, power-of-two check); `x & -x` **isolates** the lowest set bit.",
      "Integers in most languages are **two's complement**: `-x == ~x + 1`. JS bitwise operators work on **32-bit signed** ints; use `>>> 0` to read the result as unsigned. Python ints are unbounded, so mask with `& 0xFFFFFFFF` to emulate 32 bits.",
    ],
    when: [
      "\"Single number\", missing number, find the duplicate in O(1) space.",
      "Counting bits, power of two, reverse bits.",
      "Subsets as bitmasks (n ≤ 20): `for mask in range(1 << n)`.",
      "Arithmetic without operators, compact visited-state in BFS/DP.",
    ],
    complexity: [
      ["Single bit operation", "O(1)", "O(1)"],
      ["Count set bits (x & x-1)", "O(# set bits)", "O(1)"],
      ["Enumerate all masks", "O(2ⁿ)", "-"],
    ],
    python: String.raw`def single_number(nums):          # pairs cancel: a ^ a = 0
    x = 0
    for n in nums:
        x ^= n
    return x


def count_bits(x):                  # drop lowest set bit each loop
    c = 0
    while x:
        x &= x - 1
        c += 1
    return c


def is_power_of_two(x):
    return x > 0 and x & (x - 1) == 0


def missing_number(nums):          # XOR of indices and values
    x = len(nums)
    for i, n in enumerate(nums):
        x ^= i ^ n
    return x


def subsets_by_mask(items):
    n = len(items)
    return [[items[i] for i in range(n) if mask >> i & 1] for mask in range(1 << n)]


x = 0b1011
print(x & 1, (x >> 2) & 1, bin(x | 0b0100), bin(x & ~0b0010))  # 1 0 0b1111 0b1001
print(single_number([4, 1, 2, 1, 2]), count_bits(255))         # 4 8
print(is_power_of_two(64), is_power_of_two(96))                # True False
print(missing_number([3, 0, 1]))                               # 2
print(subsets_by_mask(["a", "b"]))                             # [[], ['a'], ['b'], ['a', 'b']]
print(-5 & 0xFFFFFFFF)                                         # 4294967291 (32-bit view)`,
    js: String.raw`const singleNumber = (nums) => nums.reduce((x, n) => x ^ n, 0); // pairs cancel

function countBits(x) { // drop lowest set bit each loop
  let c = 0;
  while (x) { x &= x - 1; c++; }
  return c;
}

const isPowerOfTwo = (x) => x > 0 && (x & (x - 1)) === 0;

function subsetsByMask(items) {
  const out = [];
  for (let mask = 0; mask < 1 << items.length; mask++)
    out.push(items.filter((_, i) => (mask >> i) & 1));
  return out;
}

const x = 0b1011;
console.log(x & 1, (x >> 2) & 1, (x | 0b0100).toString(2), (x & ~0b0010).toString(2)); // 1 0 1111 1001
console.log(singleNumber([4, 1, 2, 1, 2]), countBits(255)); // 4 8
console.log(isPowerOfTwo(64), isPowerOfTwo(96));            // true false
console.log(subsetsByMask(["a", "b"]));                     // [[], ['a'], ['b'], ['a', 'b']]
console.log(-5 >>> 0, 1 << 31);                             // 4294967291 -2147483648 (32-bit!)`,
    pitfalls: [
      "Operator precedence: `x & 1 == 0` is `x & (1 == 0)` in JS/C. Always parenthesize.",
      "JS `1 << 31` is negative; `>>` keeps the sign, `>>>` fills with zeros.",
      "Python `~x` is `-x - 1`, not an unsigned flip.",
    ],
    practice: ["bit-manipulation"],
  },
];

export const mathProblems: Lesson[] = [
  {
    slug: "permutations",
    title: "Permutations",
    summary: "Every ordering of n items: n! of them.",
    idea: [
      "A permutation is an **ordering**: n choices for the first slot, n−1 for the second, and so on, so there are **n!** permutations. Choosing r ordered items from n gives `n! / (n−r)!`.",
      "Generate them with backtracking: at each position, try every **unused** item (track a `used` array), recurse, then undo. Or **swap** each remaining element into the current position.",
      "With duplicate values, sort first and skip an item if it equals the previous one and the previous one is **not** used in the current path, which avoids identical permutations.",
      "**Next permutation** (lexicographic): from the right, find the first `i` with `a[i] < a[i+1]`, swap `a[i]` with the rightmost element bigger than it, then reverse the suffix after `i`.",
    ],
    when: [
      "\"All arrangements\", anagram generation, brute-forcing orderings for small n (≤ 8–10).",
      "Next/previous permutation, k-th permutation.",
    ],
    complexity: [
      ["Generate all", "O(n · n!)", "O(n) + output"],
      ["Next permutation", "O(n)", "O(1)"],
    ],
    python: String.raw`def permute(nums):
    out, path, used = [], [], [False] * len(nums)

    def go():
        if len(path) == len(nums):
            out.append(path[:])
            return
        for i, x in enumerate(nums):
            if not used[i]:
                used[i] = True
                path.append(x)
                go()
                path.pop()
                used[i] = False

    go()
    return out


def permute_unique(nums):
    nums.sort()
    out, path, used = [], [], [False] * len(nums)

    def go():
        if len(path) == len(nums):
            out.append(path[:])
            return
        for i in range(len(nums)):
            if used[i] or (i and nums[i] == nums[i - 1] and not used[i - 1]):
                continue                        # skip duplicate choice
            used[i] = True
            path.append(nums[i])
            go()
            path.pop()
            used[i] = False

    go()
    return out


def next_permutation(a):
    i = len(a) - 2
    while i >= 0 and a[i] >= a[i + 1]:
        i -= 1
    if i >= 0:
        j = len(a) - 1
        while a[j] <= a[i]:
            j -= 1
        a[i], a[j] = a[j], a[i]
    a[i + 1:] = reversed(a[i + 1:])
    return a


print(permute([1, 2, 3]))         # [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]
print(permute_unique([1, 1, 2]))  # [[1, 1, 2], [1, 2, 1], [2, 1, 1]]
print(next_permutation([1, 3, 2]), next_permutation([3, 2, 1]))  # [2, 1, 3] [1, 2, 3]`,
    js: String.raw`function permute(nums) {
  const out = [], path = [], used = new Array(nums.length).fill(false);
  const go = () => {
    if (path.length === nums.length) { out.push([...path]); return; }
    nums.forEach((x, i) => {
      if (used[i]) return;
      used[i] = true; path.push(x);
      go();
      path.pop(); used[i] = false;
    });
  };
  go();
  return out;
}

function nextPermutation(a) {
  let i = a.length - 2;
  while (i >= 0 && a[i] >= a[i + 1]) i--;
  if (i >= 0) {
    let j = a.length - 1;
    while (a[j] <= a[i]) j--;
    [a[i], a[j]] = [a[j], a[i]];
  }
  for (let l = i + 1, r = a.length - 1; l < r; l++, r--) [a[l], a[r]] = [a[r], a[l]];
  return a;
}

console.log(permute([1, 2, 3]).length);                           // 6
console.log(nextPermutation([1, 3, 2]), nextPermutation([3, 2, 1])); // [2, 1, 3] [1, 2, 3]`,
    pitfalls: [
      "n! explodes: 10! = 3.6 million, 12! ≈ 479 million. Generating all permutations is only feasible for small n.",
    ],
    practice: ["backtracking"],
  },
  {
    slug: "combinations",
    title: "Combinations",
    summary: "Choosing k items from n when order doesn't matter: C(n, k).",
    idea: [
      "A combination is a **selection** where order doesn't matter: {1,2} = {2,1}. The count is `C(n, k) = n! / (k! (n−k)!)`, read 'n choose k'.",
      "Generate them with backtracking that only moves **forward**: pass a `start` index and pick items from `start` onward, so each set is built in one canonical (increasing) order and never repeated.",
      "**Pascal's rule**: `C(n, k) = C(n−1, k−1) + C(n−1, k)` (either you take item n or you don't). It builds a table of counts without big factorials, and is the basis of many counting DP problems (unique grid paths = C(m+n−2, m−1)).",
    ],
    when: [
      "\"Choose k of n\", team selection, combination sum, letter combinations.",
      "Counting problems: paths in a grid, ways to pick.",
    ],
    complexity: [
      ["Generate all", "O(k · C(n, k))", "O(k) + output"],
      ["Compute C(n, k) by multiplication", "O(k)", "O(1)"],
      ["Pascal table", "O(n · k)", "O(k)"],
    ],
    python: String.raw`def combine(n, k):                         # all k-subsets of 1..n
    out, path = [], []

    def go(start):
        if len(path) == k:
            out.append(path[:])
            return
        for x in range(start, n + 1):
            if n - x + 1 < k - len(path):     # prune: not enough numbers left
                break
            path.append(x)
            go(x + 1)                          # only move forward
            path.pop()

    go(1)
    return out


def n_choose_k(n, k):                       # exact, no big factorials
    k = min(k, n - k)
    result = 1
    for i in range(1, k + 1):
        result = result * (n - k + i) // i    # always divides evenly
    return result


def unique_paths(m, n):                     # grid paths = C(m+n-2, m-1)
    return n_choose_k(m + n - 2, m - 1)


print(combine(4, 2))           # [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]
print(n_choose_k(5, 2), n_choose_k(52, 5))  # 10 2598960
print(unique_paths(3, 7))      # 28`,
    js: String.raw`function combine(n, k) { // all k-subsets of 1..n
  const out = [], path = [];
  const go = (start) => {
    if (path.length === k) { out.push([...path]); return; }
    for (let x = start; x <= n; x++) {
      if (n - x + 1 < k - path.length) break; // prune
      path.push(x);
      go(x + 1); // only move forward
      path.pop();
    }
  };
  go(1);
  return out;
}

function nChooseK(n, k) {
  k = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= k; i++) result = (result * (n - k + i)) / i; // stays an integer
  return result;
}

console.log(combine(4, 2));                      // [[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]]
console.log(nChooseK(5, 2), nChooseK(52, 5));    // 10 2598960
console.log(nChooseK(3 + 7 - 2, 3 - 1));         // 28 (unique grid paths)`,
    pitfalls: [
      "Restarting the loop at 0 instead of `start` generates permutations, not combinations.",
      "In JS, results above 2⁵³ lose precision; use `BigInt` or a modulus.",
    ],
    practice: ["backtracking", "math"],
  },
  {
    slug: "factorial",
    title: "Factorial",
    summary: "n! = 1 × 2 × … × n. Grows faster than any exponential.",
    idea: [
      "`n! = n × (n−1)!` with `0! = 1`. It counts the orderings of n items, and appears inside permutation and combination formulas.",
      "It grows absurdly fast: 13! already exceeds 32-bit ints, 21! exceeds 64-bit, and 171! overflows a JS float. In interviews you usually work **modulo** a prime like `10⁹ + 7`, or use big integers.",
      "Classic follow-up, **trailing zeros of n!**: each zero comes from a factor 10 = 2 × 5, and 2s are plentiful, so count the 5s: `n/5 + n/25 + n/125 + …`. That's O(log n) with no multiplication.",
    ],
    when: [
      "Counting arrangements, combinations with `n! / (k!(n−k)!)` mod p.",
      "Trailing zeros, digit-sum questions on big factorials.",
      "Recognizing O(n!) algorithms (all permutations, brute-force TSP).",
    ],
    complexity: [
      ["Iterative n!", "O(n) multiplications", "O(1)"],
      ["Trailing zeros", "O(log₅ n)", "O(1)"],
    ],
    python: String.raw`def factorial(n):
    result = 1
    for i in range(2, n + 1):
        result *= i
    return result


def factorial_mod(n, mod=10**9 + 7):
    result = 1
    for i in range(2, n + 1):
        result = result * i % mod
    return result


def trailing_zeroes(n):            # count factors of 5
    count = 0
    while n:
        n //= 5
        count += n
    return count


print(factorial(5), factorial(20))     # 120 2432902008176640000
print(factorial_mod(100))              # 437918130
print(trailing_zeroes(100))            # 24`,
    js: String.raw`function factorial(n) { // BigInt: exact for any n
  let result = 1n;
  for (let i = 2n; i <= BigInt(n); i++) result *= i;
  return result;
}

function factorialMod(n, mod = 1_000_000_007n) {
  let result = 1n;
  for (let i = 2n; i <= BigInt(n); i++) result = (result * i) % mod;
  return result;
}

function trailingZeroes(n) { // count factors of 5
  let count = 0;
  while (n) { n = Math.floor(n / 5); count += n; }
  return count;
}

console.log(factorial(5), factorial(20)); // 120n 2432902008176640000n
console.log(factorialMod(100));           // 437918130n
console.log(trailingZeroes(100));         // 24`,
    pitfalls: [
      "Plain JS numbers lose precision after 18! (> 2⁵³). Use `BigInt` (`1n`).",
      "When dividing under a modulus, use the modular inverse, not `/`.",
    ],
    practice: ["math"],
  },
  {
    slug: "power-set",
    title: "Power Set",
    summary: "All 2ⁿ subsets of a set: include or skip each element.",
    idea: [
      "The power set of n items contains **2ⁿ** subsets: each item is independently **in** or **out**. Three standard ways to generate it:",
      "**Iterative**: start with `[[]]`; for each item, append a copy of every existing subset with the item added. **Backtracking**: record the current path at every node, then try adding each later item. **Bitmask**: every integer `0 … 2ⁿ−1` is a subset, where bit i says whether item i is in.",
      "With duplicates (`[1, 2, 2]`), sort and in backtracking skip `nums[i] == nums[i−1]` when `i > start`.",
    ],
    when: [
      "\"All subsets\", feature combinations, brute force over choices for n ≤ ~20.",
      "Bitmask DP (traveling salesman, assigning tasks) builds on the same mask idea.",
    ],
    complexity: [
      ["Generate all", "O(n · 2ⁿ)", "O(n · 2ⁿ) output"],
    ],
    python: String.raw`def subsets_iterative(nums):
    out = [[]]
    for x in nums:
        out += [s + [x] for s in out]     # each old subset, now with x
    return out


def subsets_backtrack(nums):
    out, path = [], []

    def go(start):
        out.append(path[:])               # every node is a subset
        for i in range(start, len(nums)):
            path.append(nums[i])
            go(i + 1)
            path.pop()

    go(0)
    return out


def subsets_with_dup(nums):
    nums.sort()
    out, path = [], []

    def go(start):
        out.append(path[:])
        for i in range(start, len(nums)):
            if i > start and nums[i] == nums[i - 1]:
                continue                   # same value at same depth: skip
            path.append(nums[i])
            go(i + 1)
            path.pop()

    go(0)
    return out


print(subsets_iterative([1, 2, 3]))   # [[], [1], [2], [1, 2], [3], [1, 3], [2, 3], [1, 2, 3]]
print(subsets_backtrack([1, 2, 3]))   # [[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]
print(subsets_with_dup([1, 2, 2]))    # [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]]`,
    js: String.raw`function subsetsIterative(nums) {
  let out = [[]];
  for (const x of nums) out = out.concat(out.map((s) => [...s, x])); // old subsets + x
  return out;
}

function subsetsBacktrack(nums) {
  const out = [], path = [];
  const go = (start) => {
    out.push([...path]); // every node is a subset
    for (let i = start; i < nums.length; i++) {
      path.push(nums[i]);
      go(i + 1);
      path.pop();
    }
  };
  go(0);
  return out;
}

console.log(subsetsIterative([1, 2, 3])); // [[], [1], [2], [1,2], [3], [1,3], [2,3], [1,2,3]]
console.log(subsetsBacktrack([1, 2, 3])); // [[], [1], [1,2], [1,2,3], [1,3], [2], [2,3], [3]]`,
    pitfalls: [
      "2²⁰ ≈ 1 million subsets is fine; 2³⁰ is not. Check n before choosing brute force.",
    ],
    practice: ["backtracking", "bit-manipulation"],
  },
];

export const otherProblems: Lesson[] = [
  {
    slug: "string-to-integer",
    title: "String to Integer",
    important: true,
    summary: "Parse \"  -42abc\" into -42 by hand: whitespace, sign, digits, overflow.",
    idea: [
      "The core loop is `result = result * 10 + digit`, where `digit = ord(ch) - ord('0')` (the character code minus the code of `'0'`). Reading \"123\": 0→1→12→123.",
      "Interview versions (like atoi) add rules. Work through them in order: **1.** skip leading spaces, **2.** read an optional `+` / `-`, **3.** read digits until the first non-digit, **4.** clamp to the 32-bit range `[-2³¹, 2³¹ − 1]`.",
      "Check overflow **before** it happens: if `result > (MAX - digit) / 10`, the next step would exceed the limit. Python won't overflow, but the problem still expects you to clamp.",
    ],
    when: [
      "Parsing input without `int()` / `parseInt()`.",
      "Calculators, expression evaluation, decoding strings like \"3[a2[c]]\".",
    ],
    complexity: [
      ["Parse", "O(n)", "O(1)"],
    ],
    python: String.raw`def my_atoi(s):
    INT_MAX, INT_MIN = 2**31 - 1, -2**31
    i, n = 0, len(s)
    while i < n and s[i] == " ":              # 1. whitespace
        i += 1
    sign = 1
    if i < n and s[i] in "+-":                # 2. sign
        sign = -1 if s[i] == "-" else 1
        i += 1
    result = 0
    while i < n and "0" <= s[i] <= "9":       # 3. digits
        digit = ord(s[i]) - ord("0")
        if result > (INT_MAX - digit) // 10:  # 4. would overflow
            return INT_MAX if sign == 1 else INT_MIN
        result = result * 10 + digit
        i += 1
    return sign * result


for s in ["42", "   -42", "4193 with words", "words 987", "-91283472332", "+1"]:
    print(repr(s), my_atoi(s))
# '42' 42 / '   -42' -42 / '4193 with words' 4193 / 'words 987' 0
# '-91283472332' -2147483648 / '+1' 1`,
    js: String.raw`function myAtoi(s) {
  const INT_MAX = 2 ** 31 - 1, INT_MIN = -(2 ** 31);
  let i = 0;
  while (s[i] === " ") i++;                 // 1. whitespace
  let sign = 1;
  if (s[i] === "+" || s[i] === "-") {       // 2. sign
    if (s[i] === "-") sign = -1;
    i++;
  }
  let result = 0;
  while (i < s.length && s[i] >= "0" && s[i] <= "9") { // 3. digits
    const digit = s.charCodeAt(i) - 48;     // 48 is the code of "0"
    if (result > Math.floor((INT_MAX - digit) / 10)) return sign === 1 ? INT_MAX : INT_MIN; // 4.
    result = result * 10 + digit;
    i++;
  }
  return sign * result || 0; // avoid -0
}

for (const s of ["42", "   -42", "4193 with words", "words 987", "-91283472332", "+1"])
  console.log(JSON.stringify(s), myAtoi(s));
// "42" 42 / "   -42" -42 / "4193 with words" 4193 / "words 987" 0
// "-91283472332" -2147483648 / "+1" 1`,
    pitfalls: [
      "Only one sign is allowed: \"+-12\" is 0.",
      "Stop at the first non-digit; don't skip spaces in the middle.",
      "Negative limit is one bigger in magnitude than the positive limit.",
    ],
    practice: ["string"],
  },
  {
    slug: "integer-to-string",
    title: "Integer to String",
    important: true,
    summary: "Turn 1234 into \"1234\" (or any base) with % and //.",
    idea: [
      "Peel digits off the right end: `digit = n % 10`, then `n //= 10`. That produces digits **backwards** (4, 3, 2, 1), so collect them in a list and reverse at the end. Convert a digit to a character with `chr(ord('0') + digit)`.",
      "Handle the special cases: **0** (the loop never runs, so return \"0\") and **negatives** (remember the sign, work on the absolute value).",
      "Same algorithm for any base: replace 10 with 2 (binary), 16 (hex, digits `0-9a-f`) or 26 (spreadsheet column titles, which is 1-indexed, so subtract 1 before each `%`).",
    ],
    when: [
      "Implementing `str()` / `toString()` yourself.",
      "Base conversion, Excel column titles, Roman numerals, English words for numbers.",
      "Digit manipulations: reverse integer, palindrome number, digit sums.",
    ],
    complexity: [
      ["Convert", "O(number of digits) = O(log n)", "O(log n)"],
    ],
    python: String.raw`def int_to_string(n, base=10):
    if n == 0:
        return "0"
    digits = "0123456789abcdef"
    negative = n < 0
    n = abs(n)
    out = []
    while n:
        out.append(digits[n % base])      # last digit
        n //= base                        # drop it
    if negative:
        out.append("-")
    return "".join(reversed(out))


def column_title(n):                      # 1 -> A, 26 -> Z, 27 -> AA
    out = []
    while n:
        n -= 1                            # 1-indexed: shift to 0..25
        out.append(chr(ord("A") + n % 26))
        n //= 26
    return "".join(reversed(out))


def reverse_integer(x):                   # digit peeling, 32-bit clamp
    sign = -1 if x < 0 else 1
    x, r = abs(x), 0
    while x:
        r = r * 10 + x % 10
        x //= 10
    r *= sign
    return r if -2**31 <= r <= 2**31 - 1 else 0


print(int_to_string(1234), int_to_string(-56), int_to_string(0))   # 1234 -56 0
print(int_to_string(255, 2), int_to_string(255, 16))               # 11111111 ff
print(column_title(1), column_title(28), column_title(701))        # A AB ZY
print(reverse_integer(-123))                                       # -321`,
    js: String.raw`function intToString(n, base = 10) {
  if (n === 0) return "0";
  const digits = "0123456789abcdef";
  const negative = n < 0;
  n = Math.abs(n);
  const out = [];
  while (n > 0) {
    out.push(digits[n % base]);  // last digit
    n = Math.floor(n / base);    // drop it
  }
  if (negative) out.push("-");
  return out.reverse().join("");
}

function columnTitle(n) { // 1 -> A, 26 -> Z, 27 -> AA
  let out = "";
  while (n > 0) {
    n--; // 1-indexed: shift to 0..25
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26);
  }
  return out;
}

console.log(intToString(1234), intToString(-56), intToString(0));  // 1234 -56 0
console.log(intToString(255, 2), intToString(255, 16));            // 11111111 ff
console.log(columnTitle(1), columnTitle(28), columnTitle(701));    // A AB ZY`,
    pitfalls: [
      "In JS, `%` on negatives returns negatives (`-7 % 10 === -7`) and `/` doesn't truncate. Use `Math.abs` and `Math.floor`.",
      "Python's `//` floors toward −∞: `-7 // 10 == -1`. Work on `abs(n)`.",
    ],
    practice: ["string", "math"],
  },
  {
    slug: "big-number-addition",
    title: "Adding Huge Numbers",
    summary: "Add or multiply numbers stored as strings, digit by digit with a carry.",
    idea: [
      "When numbers are too large for native integers, keep them as **strings** (or digit arrays) and do grade-school arithmetic. **Addition**: walk both strings from the right, add digit + digit + carry, write `sum % 10`, carry `sum // 10`. Don't forget the final carry.",
      "**Multiplication**: digit `i` of `a` times digit `j` of `b` lands in position `i + j + 1` of an array of length `len(a) + len(b)`. Accumulate, then push carries left.",
      "For numbers too big even for memory (streams or files), the same right-to-left carry idea works chunk by chunk: process blocks of digits (say 9 at a time, so a block fits in a 32-bit int) and carry between blocks.",
    ],
    when: [
      "Add strings, add binary, multiply strings, plus-one on a digit array.",
      "Linked-list numbers (\"add two numbers\").",
      "Anywhere `BigInt` / big integers are not allowed.",
    ],
    complexity: [
      ["Add (lengths n, m)", "O(max(n, m))", "O(max(n, m))"],
      ["Multiply", "O(n · m)", "O(n + m)"],
    ],
    python: String.raw`def add_strings(a, b, base=10):
    i, j, carry, out = len(a) - 1, len(b) - 1, 0, []
    while i >= 0 or j >= 0 or carry:
        s = carry
        if i >= 0:
            s += ord(a[i]) - ord("0")
            i -= 1
        if j >= 0:
            s += ord(b[j]) - ord("0")
            j -= 1
        out.append(str(s % base))
        carry = s // base
    return "".join(reversed(out))


def multiply_strings(a, b):
    if a == "0" or b == "0":
        return "0"
    res = [0] * (len(a) + len(b))
    for i in range(len(a) - 1, -1, -1):
        for j in range(len(b) - 1, -1, -1):
            p = (ord(a[i]) - 48) * (ord(b[j]) - 48) + res[i + j + 1]
            res[i + j + 1] = p % 10
            res[i + j] += p // 10
    return "".join(map(str, res)).lstrip("0")


x, y = "99999999999999999999", "1"
print(add_strings(x, y))                 # 100000000000000000000
print(add_strings("1010", "1011", 2))    # 10101 (binary)
print(multiply_strings("123456789", "987654321"))  # 121932631112635269
print(int(x) + int(y) == int(add_strings(x, y)))   # True`,
    js: String.raw`function addStrings(a, b, base = 10) {
  let i = a.length - 1, j = b.length - 1, carry = 0;
  const out = [];
  while (i >= 0 || j >= 0 || carry) {
    let s = carry;
    if (i >= 0) s += a.charCodeAt(i--) - 48;
    if (j >= 0) s += b.charCodeAt(j--) - 48;
    out.push(s % base);
    carry = Math.floor(s / base);
  }
  return out.reverse().join("");
}

function multiplyStrings(a, b) {
  if (a === "0" || b === "0") return "0";
  const res = new Array(a.length + b.length).fill(0);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      const p = (a.charCodeAt(i) - 48) * (b.charCodeAt(j) - 48) + res[i + j + 1];
      res[i + j + 1] = p % 10;
      res[i + j] += Math.floor(p / 10);
    }
  }
  return res.join("").replace(/^0+/, "");
}

console.log(addStrings("99999999999999999999", "1"));     // 100000000000000000000
console.log(addStrings("1010", "1011", 2));               // 10101 (binary)
console.log(multiplyStrings("123456789", "987654321"));   // 121932631112635269`,
    pitfalls: [
      "Forgetting the last carry: \"9\" + \"1\" must give \"10\".",
      "Strip leading zeros from products, but keep a single \"0\".",
    ],
    practice: ["string", "math"],
  },
  {
    slug: "arithmetic-without-operators",
    title: "Add / Sub / Multiply / Divide Without Operators",
    important: true,
    summary: "Rebuild +, −, ×, ÷ from bitwise operations and shifts.",
    idea: [
      "**Add**: `a ^ b` adds bits **without carry**; `(a & b) << 1` is the **carry**. Repeat with those two values until the carry is 0. Example 5 + 3: 101 ^ 011 = 110, carry 010 << 1 = 0100; 110 ^ 100 = 010, carry 100 << 1 = 1000; 010 ^ 1000 = 1010 = 8.",
      "**Subtract**: `a − b = a + (−b)`, and in two's complement `−b = ~b + 1`.",
      "**Multiply**: shift-and-add, like long multiplication in binary. For each set bit `i` of b, add `a << i`.",
      "**Divide**: subtract the **largest shifted divisor** that fits. Find the biggest `k` with `divisor << k ≤ dividend`, subtract it, add `1 << k` to the quotient, repeat. That's O(log² n) instead of subtracting one divisor at a time.",
      "Python ints are unbounded, so negative numbers never 'run out' of bits. Emulate 32-bit with a mask `0xFFFFFFFF`, then convert back to signed.",
    ],
    when: [
      "\"Sum of two integers\" without + or −, \"divide two integers\" without *, / or %.",
      "Understanding how CPUs do arithmetic (adders, two's complement).",
    ],
    complexity: [
      ["Add / subtract", "O(32) = O(1)", "O(1)"],
      ["Multiply (shift-and-add)", "O(log b)", "O(1)"],
      ["Divide (doubling)", "O(log² n)", "O(1)"],
    ],
    python: String.raw`MASK, MAX = 0xFFFFFFFF, 0x7FFFFFFF


def add(a, b):
    while b & MASK:
        a, b = (a ^ b) & MASK, ((a & b) << 1) & MASK   # sum without carry, carry
    a &= MASK
    return a if a <= MAX else ~(a ^ MASK)              # back to signed


def negate(x):
    return add(~x, 1)                                  # two's complement


def subtract(a, b):
    return add(a, negate(b))


def multiply(a, b):
    negative = (a < 0) != (b < 0)
    a, b = abs(a), abs(b)
    result, shift = 0, 0
    while b:
        if b & 1:
            result = add(result, a << shift)           # add shifted copy
        b >>= 1
        shift += 1
    return negate(result) if negative else result


def divide(dividend, divisor):                         # truncates toward zero
    negative = (dividend < 0) != (divisor < 0)
    a, b = abs(dividend), abs(divisor)
    quotient = 0
    while a >= b:
        k = 0
        while a >= b << (k + 1):                       # biggest b * 2^k that fits
            k += 1
        a = subtract(a, b << k)
        quotient |= 1 << k
    quotient = negate(quotient) if negative else quotient
    return min(max(quotient, -2**31), 2**31 - 1)       # 32-bit clamp


print(add(5, 3), add(-2, 3), subtract(10, 15))       # 8 1 -5
print(multiply(7, -6), multiply(-4, -5))             # -42 20
print(divide(10, 3), divide(7, -3), divide(-2**31, -1))  # 3 -2 2147483647`,
    js: String.raw`// JS bitwise ops are 32-bit signed, so add works for negatives out of the box.
function add(a, b) {
  while (b !== 0) {
    const carry = (a & b) << 1;
    a = a ^ b; // sum without carry
    b = carry;
  }
  return a;
}

const negate = (x) => add(~x, 1); // two's complement
const subtract = (a, b) => add(a, negate(b));

function multiply(a, b) {
  const negative = (a < 0) !== (b < 0);
  a = Math.abs(a); b = Math.abs(b);
  let result = 0;
  for (let shift = 0; b; shift++, b >>>= 1) {
    if (b & 1) result = add(result, a << shift); // add shifted copy
  }
  return negative ? negate(result) : result;
}

function divide(dividend, divisor) { // truncates toward zero
  const negative = (dividend < 0) !== (divisor < 0);
  let a = Math.abs(dividend), b = Math.abs(divisor), quotient = 0;
  while (a >= b) {
    let chunk = b, count = 1;
    while (a >= chunk + chunk) { chunk += chunk; count += count; } // biggest b * 2^k that fits
    a -= chunk;
    quotient += count;
  }
  quotient = negative ? -quotient : quotient;
  return Math.min(Math.max(quotient, -(2 ** 31)), 2 ** 31 - 1); // 32-bit clamp
}

console.log(add(5, 3), add(-2, 3), subtract(10, 15)); // 8 1 -5
console.log(multiply(7, -6), multiply(-4, -5));       // -42 20
console.log(divide(10, 3), divide(7, -3), divide(-(2 ** 31), -1)); // 3 -2 2147483647`,
    pitfalls: [
      "In Python, negative numbers loop forever without a 32-bit mask.",
      "`-2³¹ / -1` overflows 32 bits; the classic problem clamps it to `2³¹ − 1`.",
      "In JS, `b << k` overflows past bit 31, so the divide above doubles with `chunk + chunk` instead of shifting.",
    ],
    practice: ["bit-manipulation", "math"],
  },
];
