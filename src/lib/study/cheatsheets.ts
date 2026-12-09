// Cheat sheet content. Like Learn lessons, this is content and is written in English only.

/** [largest n, complexity that fits, typical approaches] */
export const CONSTRAINTS: [string, string, string][] = [
  ["n ≤ 10", "O(n!)", "Permutations, brute-force backtracking"],
  ["n ≤ 20", "O(2ⁿ)", "Subsets, bitmask search, backtracking with pruning"],
  ["n ≤ 500", "O(n³)", "Triple loops, interval DP, Floyd–Warshall"],
  ["n ≤ 5,000", "O(n²)", "Pair loops, 2D dynamic programming"],
  ["n ≤ 10⁶", "O(n log n) or O(n)", "Sorting, heaps, binary search, two pointers, sliding window, hash maps"],
  ["n ≤ 10⁹ or more", "O(log n) or O(1)", "Binary search on the answer, math formulas, bit tricks"],
];

/** [clue in the problem, pattern to try, lesson slug or problem tag link] */
export const TRIGGERS: [string, string, string][] = [
  ["Sorted array, or find a pair or triplet", "Two pointers, or binary search", "/learn/two-pointers"],
  ["Longest or shortest contiguous substring or subarray", "Sliding window", "/learn/sliding-window"],
  ["Have I seen this before? Count occurrences", "Hash map or set", "/learn/hashmap"],
  ["Top k, kth largest, keep a running median", "Heap", "/learn/heap"],
  ["Minimum steps or shortest path, unweighted", "BFS", "/learn/bfs"],
  ["Shortest path with weights", "Dijkstra (or Bellman–Ford with negative edges or a stop limit)", "/learn/dijkstra"],
  ["Explore every path, islands, connected regions", "DFS (or union-find)", "/learn/dfs"],
  ["Order with prerequisites, detect a cycle in a directed graph", "Topological sort", "/learn/topological-sort"],
  ["All combinations, subsets or arrangements", "Backtracking", "/learn/backtracking"],
  ["Matching brackets, next greater element", "Stack (monotonic stack)", "/learn/stack"],
  ["Prefix lookups, word search across many words", "Trie", "/learn/trie"],
  ["Count ways, max or min over choices with overlapping subproblems", "Dynamic programming", "/problems?topic=dynamic-programming"],
  ["Merge, insert or count overlapping ranges", "Sort by start, then sweep", "/problems?topic=intervals"],
  ["Search a huge range where 'is x enough?' is easy to check", "Binary search on the answer", "/learn/binary-search"],
];

export type Template = { title: string; note: string; python: string; js: string };

export const TEMPLATES: Template[] = [
  {
    title: "Binary search (first position where the condition is true)",
    note: "Works for any monotonic condition: false, false, …, true, true. Returns len if it is never true.",
    python: String.raw`def first_true(lo, hi, ok):
    # Smallest x in [lo, hi) with ok(x) True, or hi if none
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo


nums = [1, 3, 5, 7]
print(first_true(0, len(nums), lambda i: nums[i] >= 5))  # 2`,
    js: String.raw`function firstTrue(lo, hi, ok) {
  // Smallest x in [lo, hi) with ok(x) true, or hi if none
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ok(mid)) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

const nums = [1, 3, 5, 7];
console.log(firstTrue(0, nums.length, (i) => nums[i] >= 5)); // 2`,
  },
  {
    title: "Sliding window (longest valid window)",
    note: "Grow the right edge every step; shrink the left edge only while the window breaks the rule.",
    python: String.raw`def longest_without_repeats(s):
    seen = {}
    left = best = 0
    for right, ch in enumerate(s):
        seen[ch] = seen.get(ch, 0) + 1
        while seen[ch] > 1:          # window broke the rule: shrink it
            seen[s[left]] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best


print(longest_without_repeats("abcabcbb"))  # 3`,
    js: String.raw`function longestWithoutRepeats(s) {
  const seen = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    seen.set(ch, (seen.get(ch) || 0) + 1);
    while (seen.get(ch) > 1) { // window broke the rule: shrink it
      seen.set(s[left], seen.get(s[left]) - 1);
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}

console.log(longestWithoutRepeats("abcabcbb")); // 3`,
  },
  {
    title: "BFS on a grid (shortest number of steps)",
    note: "Mark a cell as seen when you add it to the queue, not when you pop it, so it is never queued twice.",
    python: String.raw`from collections import deque


def steps(grid, start, goal):
    rows, cols = len(grid), len(grid[0])
    queue = deque([(start, 0)])
    seen = {start}
    while queue:
        (r, c), d = queue.popleft()
        if (r, c) == goal:
            return d
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 0 and (nr, nc) not in seen:
                seen.add((nr, nc))
                queue.append(((nr, nc), d + 1))
    return -1


print(steps([[0, 0, 0], [1, 1, 0], [0, 0, 0]], (0, 0), (2, 0)))  # 6`,
    js: String.raw`function steps(grid, start, goal) {
  const rows = grid.length, cols = grid[0].length;
  const key = (r, c) => r * cols + c;
  let queue = [start];
  const seen = new Set([key(...start)]);
  for (let d = 0; queue.length; d++) {
    const next = [];
    for (const [r, c] of queue) {
      if (r === goal[0] && c === goal[1]) return d;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 0 && !seen.has(key(nr, nc))) {
          seen.add(key(nr, nc));
          next.push([nr, nc]);
        }
      }
    }
    queue = next; // one level of the BFS per pass
  }
  return -1;
}

console.log(steps([[0, 0, 0], [1, 1, 0], [0, 0, 0]], [0, 0], [2, 0])); // 6`,
  },
  {
    title: "DFS: count connected regions",
    note: "Each DFS call floods one whole region, so the number of calls started from the outer loop is the answer.",
    python: String.raw`def count_islands(grid):
    rows, cols = len(grid), len(grid[0])

    def sink(r, c):
        if r < 0 or r >= rows or c < 0 or c >= cols or grid[r][c] != "1":
            return
        grid[r][c] = "0"
        sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1)

    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                count += 1
                sink(r, c)
    return count


print(count_islands([list("110"), list("100"), list("001")]))  # 2`,
    js: String.raw`function countIslands(grid) {
  const rows = grid.length, cols = grid[0].length;
  const sink = (r, c) => {
    if (r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c] !== "1") return;
    grid[r][c] = "0";
    sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1);
  };
  let count = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (grid[r][c] === "1") { count++; sink(r, c); }
  return count;
}

console.log(countIslands([[..."110"], [..."100"], [..."001"]])); // 2`,
  },
  {
    title: "Backtracking: choose, explore, un-choose",
    note: "Push a choice, recurse, then pop it so the next branch starts from the same state.",
    python: String.raw`def subsets(nums):
    result, path = [], []

    def go(i):
        if i == len(nums):
            result.append(path[:])   # copy: path keeps changing
            return
        path.append(nums[i])         # choose
        go(i + 1)                    # explore
        path.pop()                   # un-choose
        go(i + 1)                    # skip nums[i]

    go(0)
    return result


print(len(subsets([1, 2, 3])))  # 8`,
    js: String.raw`function subsets(nums) {
  const result = [], path = [];
  const go = (i) => {
    if (i === nums.length) { result.push([...path]); return; } // copy: path keeps changing
    path.push(nums[i]); // choose
    go(i + 1);          // explore
    path.pop();         // un-choose
    go(i + 1);          // skip nums[i]
  };
  go(0);
  return result;
}

console.log(subsets([1, 2, 3]).length); // 8`,
  },
  {
    title: "Topological sort (Kahn's algorithm)",
    note: "If fewer than n nodes come out, the graph has a cycle and no valid order exists.",
    python: String.raw`from collections import deque


def topo_order(n, edges):
    graph = [[] for _ in range(n)]
    indegree = [0] * n
    for a, b in edges:              # a must come before b
        graph[a].append(b)
        indegree[b] += 1
    queue = deque(i for i in range(n) if indegree[i] == 0)
    order = []
    while queue:
        node = queue.popleft()
        order.append(node)
        for nxt in graph[node]:
            indegree[nxt] -= 1
            if indegree[nxt] == 0:
                queue.append(nxt)
    return order if len(order) == n else []


print(topo_order(4, [(0, 1), (0, 2), (1, 3), (2, 3)]))  # [0, 1, 2, 3]`,
    js: String.raw`function topoOrder(n, edges) {
  const graph = Array.from({ length: n }, () => []);
  const indegree = new Array(n).fill(0);
  for (const [a, b] of edges) { graph[a].push(b); indegree[b]++; } // a before b
  const queue = [];
  for (let i = 0; i < n; i++) if (indegree[i] === 0) queue.push(i);
  const order = [];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    order.push(node);
    for (const next of graph[node]) if (--indegree[next] === 0) queue.push(next);
  }
  return order.length === n ? order : [];
}

console.log(topoOrder(4, [[0, 1], [0, 2], [1, 3], [2, 3]])); // [0, 1, 2, 3]`,
  },
  {
    title: "Union-find (disjoint set)",
    note: "Path compression plus union by size makes each operation almost O(1).",
    python: String.raw`class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]  # path halving
            x = self.parent[x]
        return x

    def union(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a
        self.size[a] += self.size[b]
        return True


d = DSU(5)
d.union(0, 1); d.union(3, 4)
print(len({d.find(i) for i in range(5)}))  # 3`,
    js: String.raw`class DSU {
  constructor(n) {
    this.parent = Array.from({ length: n }, (_, i) => i);
    this.size = new Array(n).fill(1);
  }
  find(x) {
    while (this.parent[x] !== x) {
      this.parent[x] = this.parent[this.parent[x]]; // path halving
      x = this.parent[x];
    }
    return x;
  }
  union(a, b) {
    a = this.find(a); b = this.find(b);
    if (a === b) return false;
    if (this.size[a] < this.size[b]) [a, b] = [b, a];
    this.parent[b] = a;
    this.size[a] += this.size[b];
    return true;
  }
}

const d = new DSU(5);
d.union(0, 1); d.union(3, 4);
console.log(new Set([0, 1, 2, 3, 4].map((i) => d.find(i))).size); // 3`,
  },
  {
    title: "Dijkstra (shortest paths, non-negative weights)",
    note: "Skip stale heap entries: a node can be pushed several times, only its smallest distance counts.",
    python: String.raw`import heapq


def dijkstra(n, edges, src):
    graph = [[] for _ in range(n)]
    for a, b, w in edges:
        graph[a].append((b, w))
    dist = [float("inf")] * n
    dist[src] = 0
    heap = [(0, src)]
    while heap:
        d, node = heapq.heappop(heap)
        if d > dist[node]:
            continue                 # stale entry
        for nxt, w in graph[node]:
            if d + w < dist[nxt]:
                dist[nxt] = d + w
                heapq.heappush(heap, (d + w, nxt))
    return dist


print(dijkstra(3, [(0, 1, 4), (0, 2, 1), (2, 1, 2)], 0))  # [0, 3, 1]`,
    js: String.raw`// Beetcode's JS runtime provides MinPriorityQueue
function dijkstra(n, edges, src) {
  const graph = Array.from({ length: n }, () => []);
  for (const [a, b, w] of edges) graph[a].push([b, w]);
  const dist = new Array(n).fill(Infinity);
  dist[src] = 0;
  const heap = new MinPriorityQueue((e) => e[0]);
  heap.enqueue([0, src]);
  while (!heap.isEmpty()) {
    const [d, node] = heap.dequeue();
    if (d > dist[node]) continue; // stale entry
    for (const [next, w] of graph[node]) {
      if (d + w < dist[next]) {
        dist[next] = d + w;
        heap.enqueue([d + w, next]);
      }
    }
  }
  return dist;
}

console.log(dijkstra(3, [[0, 1, 4], [0, 2, 1], [2, 1, 2]], 0)); // [0, 3, 1]`,
  },
  {
    title: "Monotonic stack (next greater element)",
    note: "The stack holds indices still waiting for a bigger value; each index is pushed and popped once, so it is O(n).",
    python: String.raw`def next_greater(nums):
    result = [-1] * len(nums)
    stack = []                       # indices, values decreasing
    for i, x in enumerate(nums):
        while stack and nums[stack[-1]] < x:
            result[stack.pop()] = x
        stack.append(i)
    return result


print(next_greater([2, 1, 3, 2, 5]))  # [3, 3, 5, 5, -1]`,
    js: String.raw`function nextGreater(nums) {
  const result = new Array(nums.length).fill(-1);
  const stack = []; // indices, values decreasing
  nums.forEach((x, i) => {
    while (stack.length && nums[stack[stack.length - 1]] < x) result[stack.pop()] = x;
    stack.push(i);
  });
  return result;
}

console.log(nextGreater([2, 1, 3, 2, 5])); // [3, 3, 5, 5, -1]`,
  },
];

/** [task, Python, JavaScript] */
export const BUILTINS: [string, string, string][] = [
  ["Hash map", "d = {} · d.get(k, 0) · Counter(s)", "new Map() · m.get(k) ?? 0 · m.has(k)"],
  ["Set", "s = set() · s.add(x) · x in s", "new Set() · s.add(x) · s.has(x)"],
  ["Stack", "st.append(x) · st.pop() · st[-1]", "st.push(x) · st.pop() · st[st.length - 1]"],
  ["Queue", "deque() · q.append(x) · q.popleft()", "array + head index, or shift() for small inputs"],
  ["Min-heap", "heapq.heappush(h, x) · heapq.heappop(h)", "new MinPriorityQueue() · enqueue(x) · dequeue()"],
  ["Max-heap", "push -x and negate when popping", "new MaxPriorityQueue()"],
  ["Sort numbers", "nums.sort() · sorted(nums, key=f)", "nums.sort((a, b) => a - b)"],
  ["Binary search", "bisect_left(a, x) · bisect_right(a, x)", "write the loop (see the template above)"],
  ["Infinity", "float('inf')", "Infinity"],
  ["Integer division", "a // b (floors toward −∞)", "Math.trunc(a / b) (toward 0)"],
  ["2D array", "[[0] * cols for _ in range(rows)]", "Array.from({ length: rows }, () => new Array(cols).fill(0))"],
  ["Characters", "ord(c) - ord('a') · chr(97 + i)", "c.charCodeAt(0) - 97 · String.fromCharCode(97 + i)"],
];
