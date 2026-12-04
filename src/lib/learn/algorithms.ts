import type { Lesson } from "./types";

export const basicSearch: Lesson[] = [
  {
    slug: "bfs",
    title: "Breadth First Search (BFS)",
    summary: "Explore level by level with a queue. Finds shortest paths in unweighted graphs.",
    idea: [
      "BFS visits the start node, then **all** its neighbours, then all of *their* unvisited neighbours, and so on: ring by ring, like a ripple. A **queue** keeps the frontier in order.",
      "Because nodes are reached in order of distance, the first time BFS reaches a node is via a **shortest path** (fewest edges). That is BFS's superpower.",
      "Process the queue **one level at a time** (snapshot its length) when you need the distance or the level number. Start with *several* nodes in the queue (**multi-source BFS**) for problems like rotting oranges or distance to the nearest gate.",
    ],
    when: [
      "Shortest path / minimum steps when every edge costs the same.",
      "Level-order traversal of a tree.",
      "Spreading processes: rotting oranges, fire, infection (multi-source).",
      "Word ladder and other \"minimum transformations\" puzzles.",
    ],
    complexity: [
      ["Graph BFS", "O(V + E)", "O(V)"],
      ["Grid BFS (R × C)", "O(R·C)", "O(R·C)"],
    ],
    python: String.raw`from collections import deque


def shortest_path(graph, start, goal):
    dist = {start: 0}
    q = deque([start])
    while q:
        u = q.popleft()
        if u == goal:
            return dist[u]
        for v in graph[u]:
            if v not in dist:              # mark when enqueued
                dist[v] = dist[u] + 1
                q.append(v)
    return -1


def grid_steps(grid, start, goal):          # 0 = open, 1 = wall
    rows, cols = len(grid), len(grid[0])
    q = deque([start])
    seen = {start}
    steps = 0
    while q:
        for _ in range(len(q)):             # one level = one step
            r, c = q.popleft()
            if (r, c) == goal:
                return steps
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 0 \
                        and (nr, nc) not in seen:
                    seen.add((nr, nc))
                    q.append((nr, nc))
        steps += 1
    return -1


g = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": ["E"], "E": []}
print(shortest_path(g, "A", "E"))                          # 3
print(grid_steps([[0, 0, 0], [1, 1, 0], [0, 0, 0]], (0, 0), (2, 0)))  # 6`,
    js: String.raw`function shortestPath(graph, start, goal) {
  const dist = new Map([[start, 0]]);
  const q = [start];
  for (let head = 0; head < q.length; head++) {
    const u = q[head];
    if (u === goal) return dist.get(u);
    for (const v of graph[u]) {
      if (!dist.has(v)) { // mark when enqueued
        dist.set(v, dist.get(u) + 1);
        q.push(v);
      }
    }
  }
  return -1;
}

function gridSteps(grid, [sr, sc], [gr, gc]) { // 0 = open, 1 = wall
  const rows = grid.length, cols = grid[0].length;
  const seen = new Set([sr * cols + sc]);
  let level = [[sr, sc]], steps = 0;
  while (level.length) {
    const next = [];
    for (const [r, c] of level) {
      if (r === gr && c === gc) return steps;
      for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        const key = nr * cols + nc;
        if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && grid[nr][nc] === 0 && !seen.has(key)) {
          seen.add(key);
          next.push([nr, nc]);
        }
      }
    }
    level = next;
    steps++;
  }
  return -1;
}

const g = { A: ["B", "C"], B: ["D"], C: ["D"], D: ["E"], E: [] };
console.log(shortestPath(g, "A", "E"));                                   // 3
console.log(gridSteps([[0, 0, 0], [1, 1, 0], [0, 0, 0]], [0, 0], [2, 0])); // 6`,
    pitfalls: [
      "Mark visited when **enqueuing**. Marking on dequeue lets the same node enter the queue many times.",
      "BFS is only shortest for **equal** edge weights. With weights, use Dijkstra (or 0-1 BFS for 0/1 weights).",
      "In JS, don't use `shift()` in the loop: walk a head index instead.",
    ],
    practice: ["bfs"],
  },
  {
    slug: "dfs",
    title: "Depth First Search (DFS)",
    summary: "Go as deep as possible, then backtrack. Recursion or an explicit stack.",
    idea: [
      "DFS follows one path as far as it goes, then **backtracks** to the last branch point and tries the next option. Recursion does this naturally (the call stack remembers where to return); an explicit **stack** does it iteratively.",
      "DFS doesn't find shortest paths, but it's ideal for **exploring everything** reachable: connected components, flood fill, path existence, and all tree problems.",
      "For **cycle detection in directed graphs**, use three colours: white (unvisited), grey (on the current path), black (finished). Reaching a grey node means you found a back edge, so there's a cycle.",
    ],
    when: [
      "Trees: almost every recursive tree solution is a DFS.",
      "Connected components, islands, flood fill.",
      "Cycle detection, topological sort.",
      "Exhaustive search: backtracking is DFS over a decision tree.",
    ],
    complexity: [
      ["Graph DFS", "O(V + E)", "O(V) (visited + stack)"],
      ["Tree DFS", "O(n)", "O(h)"],
    ],
    python: String.raw`def dfs_recursive(graph, start):
    order, seen = [], set()

    def go(u):
        seen.add(u)
        order.append(u)
        for v in graph[u]:
            if v not in seen:
                go(v)

    go(start)
    return order


def dfs_iterative(graph, start):
    order, seen, stack = [], set(), [start]
    while stack:
        u = stack.pop()
        if u in seen:
            continue
        seen.add(u)
        order.append(u)
        for v in reversed(graph[u]):        # reversed: same order as recursion
            if v not in seen:
                stack.append(v)
    return order


def has_cycle_directed(n, edges):
    graph = [[] for _ in range(n)]
    for u, v in edges:
        graph[u].append(v)
    WHITE, GREY, BLACK = 0, 1, 2
    color = [WHITE] * n

    def visit(u):
        color[u] = GREY                     # on the current path
        for v in graph[u]:
            if color[v] == GREY or (color[v] == WHITE and visit(v)):
                return True
        color[u] = BLACK                    # fully explored
        return False

    return any(color[u] == WHITE and visit(u) for u in range(n))


g = {1: [2, 3], 2: [4], 3: [4], 4: []}
print(dfs_recursive(g, 1), dfs_iterative(g, 1))     # [1, 2, 4, 3] [1, 2, 4, 3]
print(has_cycle_directed(3, [[0, 1], [1, 2], [2, 0]]))  # True
print(has_cycle_directed(3, [[0, 1], [1, 2], [0, 2]]))  # False`,
    js: String.raw`function dfsRecursive(graph, start) {
  const order = [], seen = new Set();
  const go = (u) => {
    seen.add(u);
    order.push(u);
    for (const v of graph[u]) if (!seen.has(v)) go(v);
  };
  go(start);
  return order;
}

function dfsIterative(graph, start) {
  const order = [], seen = new Set(), stack = [start];
  while (stack.length) {
    const u = stack.pop();
    if (seen.has(u)) continue;
    seen.add(u);
    order.push(u);
    for (const v of [...graph[u]].reverse()) if (!seen.has(v)) stack.push(v);
  }
  return order;
}

function hasCycleDirected(n, edges) {
  const graph = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) graph[u].push(v);
  const color = new Array(n).fill(0); // 0 white, 1 grey (on path), 2 black (done)
  const visit = (u) => {
    color[u] = 1;
    for (const v of graph[u]) {
      if (color[v] === 1 || (color[v] === 0 && visit(v))) return true;
    }
    color[u] = 2;
    return false;
  };
  for (let u = 0; u < n; u++) if (color[u] === 0 && visit(u)) return true;
  return false;
}

const g = { 1: [2, 3], 2: [4], 3: [4], 4: [] };
console.log(dfsRecursive(g, 1), dfsIterative(g, 1));       // [1, 2, 4, 3] [1, 2, 4, 3]
console.log(hasCycleDirected(3, [[0, 1], [1, 2], [2, 0]])); // true
console.log(hasCycleDirected(3, [[0, 1], [1, 2], [0, 2]])); // false`,
    pitfalls: [
      "Deep recursion (10⁴+ levels) can overflow: raise the limit in Python (`sys.setrecursionlimit`) or go iterative.",
      "Undirected cycle check: skip the parent you came from, or every edge looks like a cycle.",
    ],
    practice: ["dfs"],
  },
  {
    slug: "binary-search",
    title: "Binary Search",
    summary: "Halve the search space every step: O(log n) on anything monotonic.",
    idea: [
      "On a sorted array, compare the target with the middle element. If it's smaller, the answer can only be on the left; otherwise on the right. Each comparison **throws away half** of what's left, so it takes about log₂(n) steps (30 steps for a billion items).",
      "The general form is more powerful: binary search works whenever a condition flips **once**, from false…false to true…true. Find the **first true**. That's how you search on answers: 'smallest speed that finishes in time', 'minimum capacity to ship in D days'.",
      "Use one template and stick with it. The `lo < hi` / `hi = mid` form below always converges on the first index where `ok(mid)` is true, with no off-by-one worries.",
    ],
    when: [
      "Sorted arrays: find a value, first/last position, insert position.",
      "Rotated sorted arrays, peak finding.",
      "\"Minimize the maximum\" / \"smallest X such that...\": binary search on the answer.",
      "Any monotonic function you can evaluate.",
    ],
    complexity: [
      ["Search sorted array", "O(log n)", "O(1)"],
      ["Search on answer", "O(log(range) × check)", "O(1)"],
    ],
    python: String.raw`def first_true(lo, hi, ok):
    """Smallest x in [lo, hi] with ok(x) True (hi if none). ok must flip once."""
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid):
            hi = mid                    # mid might be the answer
        else:
            lo = mid + 1                # answer is right of mid
    return lo


def search(nums, target):
    i = first_true(0, len(nums), lambda m: nums[m] >= target)  # lower bound
    return i if i < len(nums) and nums[i] == target else -1


def min_eating_speed(piles, h):         # binary search on the answer
    hours = lambda k: sum((p + k - 1) // k for p in piles)
    return first_true(1, max(piles), lambda k: hours(k) <= h)


nums = [1, 3, 5, 7, 9]
print(search(nums, 7), search(nums, 4))      # 3 -1
print(first_true(0, len(nums), lambda m: nums[m] >= 4))  # 2 (insert position)
print(min_eating_speed([3, 6, 7, 11], 8))    # 4`,
    js: String.raw`// Smallest x in [lo, hi] with ok(x) true (hi if none). ok must flip once.
function firstTrue(lo, hi, ok) {
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (ok(mid)) hi = mid; // mid might be the answer
    else lo = mid + 1;     // answer is right of mid
  }
  return lo;
}

function search(nums, target) {
  const i = firstTrue(0, nums.length, (m) => nums[m] >= target); // lower bound
  return i < nums.length && nums[i] === target ? i : -1;
}

function minEatingSpeed(piles, h) { // binary search on the answer
  const hours = (k) => piles.reduce((s, p) => s + Math.ceil(p / k), 0);
  return firstTrue(1, Math.max(...piles), (k) => hours(k) <= h);
}

const nums = [1, 3, 5, 7, 9];
console.log(search(nums, 7), search(nums, 4));                // 3 -1
console.log(firstTrue(0, nums.length, (m) => nums[m] >= 4));   // 2 (insert position)
console.log(minEatingSpeed([3, 6, 7, 11], 8));                 // 4`,
    pitfalls: [
      "`lo = mid` (instead of `mid + 1`) with `mid = (lo + hi) // 2` can loop forever.",
      "In languages with fixed-size ints, `(lo + hi) / 2` can overflow: use `lo + (hi - lo) / 2`.",
      "Check the condition really is monotonic before reaching for binary search.",
    ],
    practice: ["binary-search"],
  },
];

export const advancedSearch: Lesson[] = [
  {
    slug: "quick-select",
    title: "Quick Select",
    summary: "Find the k-th smallest element in O(n) average without fully sorting.",
    idea: [
      "Quick Select is Quick Sort that only recurses into **one side**. Pick a pivot, partition so smaller items go left and larger go right. The pivot now sits at its final sorted index `p`. If `p == k`, done; otherwise continue only in the half that contains `k`.",
      "Work shrinks geometrically: n + n/2 + n/4 + … ≈ **2n**, so **O(n) average**. A bad pivot every time gives O(n²), which is why you pick the pivot **at random**.",
      "Compare with a heap: a size-k heap is O(n log k) and works on streams; Quick Select is O(n) but needs the whole array in memory and reorders it.",
    ],
    when: [
      "k-th largest / smallest, median.",
      "Top-k elements when order within the top doesn't matter (k closest points).",
    ],
    complexity: [
      ["Average", "O(n)", "O(1) iterative"],
      ["Worst case", "O(n²)", "-"],
    ],
    python: String.raw`import random


def quick_select(nums, k):
    """k-th smallest, k is 0-based. Reorders nums in place."""
    lo, hi = 0, len(nums) - 1
    while True:
        r = random.randint(lo, hi)              # random pivot to dodge O(n^2)
        nums[r], nums[hi] = nums[hi], nums[r]
        pivot, store = nums[hi], lo
        for i in range(lo, hi):                 # Lomuto partition
            if nums[i] < pivot:
                nums[i], nums[store] = nums[store], nums[i]
                store += 1
        nums[store], nums[hi] = nums[hi], nums[store]
        if store == k:
            return nums[store]
        if store < k:
            lo = store + 1
        else:
            hi = store - 1


def kth_largest(nums, k):
    return quick_select(nums, len(nums) - k)


print(kth_largest([3, 2, 1, 5, 6, 4], 2))           # 5
print(quick_select([7, 10, 4, 3, 20, 15], 2))       # 7`,
    js: String.raw`// k-th smallest, k is 0-based. Reorders nums in place.
function quickSelect(nums, k) {
  let lo = 0, hi = nums.length - 1;
  for (;;) {
    const r = lo + Math.floor(Math.random() * (hi - lo + 1)); // random pivot
    [nums[r], nums[hi]] = [nums[hi], nums[r]];
    const pivot = nums[hi];
    let store = lo;
    for (let i = lo; i < hi; i++) { // Lomuto partition
      if (nums[i] < pivot) {
        [nums[i], nums[store]] = [nums[store], nums[i]];
        store++;
      }
    }
    [nums[store], nums[hi]] = [nums[hi], nums[store]];
    if (store === k) return nums[store];
    if (store < k) lo = store + 1;
    else hi = store - 1;
  }
}

const kthLargest = (nums, k) => quickSelect(nums, nums.length - k);

console.log(kthLargest([3, 2, 1, 5, 6, 4], 2));     // 5
console.log(quickSelect([7, 10, 4, 3, 20, 15], 2)); // 7`,
    pitfalls: [
      "k-th **largest** is index `n - k` in ascending order.",
      "Many equal values make Lomuto partition slow; a three-way partition fixes it.",
    ],
    practice: ["quickselect"],
  },
  {
    slug: "dijkstra",
    title: "Dijkstra",
    important: true,
    summary: "Shortest paths from one source when edge weights are non-negative.",
    idea: [
      "Dijkstra is BFS with a **min-heap** instead of a queue. The heap holds `(distance, node)` pairs; you always expand the node with the **smallest known distance**. With non-negative weights, that distance can never improve later, so the node is final.",
      "When you pop a node, **relax** its edges: if `dist[u] + w < dist[v]`, record the shorter distance and push `(new distance, v)`. Old, larger entries for v stay in the heap; just **skip** them when popped (`if d > dist[u]: continue`). This is 'lazy deletion'.",
      "Negative edges break the greedy argument; use Bellman-Ford then.",
    ],
    when: [
      "Shortest/cheapest path with non-negative weights: network delay, flights, maps.",
      "Minimum effort / minimum cost paths on grids (cost = max step, sum of cells...).",
      "Probability paths (maximize product → use a max-heap).",
    ],
    complexity: [
      ["With binary heap", "O((V + E) log V)", "O(V + E)"],
    ],
    python: String.raw`import heapq
from collections import defaultdict


def dijkstra(n, edges, src):
    graph = defaultdict(list)
    for u, v, w in edges:
        graph[u].append((v, w))
    dist = [float("inf")] * n
    dist[src] = 0
    heap = [(0, src)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:                 # stale entry, already improved
            continue
        for v, w in graph[u]:
            if d + w < dist[v]:         # relax
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return dist


def network_delay(times, n, k):        # nodes are 1..n
    dist = dijkstra(n + 1, times, k)[1:]
    best = max(dist)
    return best if best < float("inf") else -1


edges = [(0, 1, 4), (0, 2, 1), (2, 1, 2), (1, 3, 1), (2, 3, 5)]
print(dijkstra(4, edges, 0))                                 # [0, 3, 1, 4]
print(network_delay([[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2))  # 2`,
    js: String.raw`// Minimal binary heap of [dist, node] pairs
class PQ {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(x) {
    const a = this.a; a.push(x);
    for (let i = a.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]]; i = p;
    }
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      for (let i = 0; ;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]]; i = m;
      }
    }
    return top;
  }
}

function dijkstra(n, edges, src) {
  const graph = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) graph[u].push([v, w]);
  const dist = new Array(n).fill(Infinity);
  dist[src] = 0;
  const pq = new PQ();
  pq.push([0, src]);
  while (pq.size) {
    const [d, u] = pq.pop();
    if (d > dist[u]) continue; // stale entry
    for (const [v, w] of graph[u]) {
      if (d + w < dist[v]) {   // relax
        dist[v] = d + w;
        pq.push([dist[v], v]);
      }
    }
  }
  return dist;
}

const edges = [[0, 1, 4], [0, 2, 1], [2, 1, 2], [1, 3, 1], [2, 3, 5]];
console.log(dijkstra(4, edges, 0)); // [0, 3, 1, 4]`,
    pitfalls: [
      "Don't mark nodes visited on push; a better path may still appear. Finalise on pop.",
      "Forgetting the stale-entry check still gives the right answer but can blow up the running time.",
      "Negative weights → wrong answers silently. Use Bellman-Ford.",
    ],
    practice: ["dijkstra", "shortest-path"],
  },
  {
    slug: "bellman-ford",
    title: "Bellman-Ford",
    summary: "Shortest paths that tolerate negative edges, and detect negative cycles.",
    idea: [
      "Bellman-Ford doesn't pick a 'best next node'. It simply **relaxes every edge, V − 1 times**. A shortest path has at most V − 1 edges, and after round i every path using ≤ i edges is correct.",
      "Run one more round: if anything still improves, the graph has a **negative cycle** (you could loop forever and keep getting cheaper).",
      "A popular interview variant limits the number of edges: 'cheapest flight with at most K stops' = run K + 1 rounds, relaxing from a **copy** of the previous round's distances so a round can't chain several edges.",
    ],
    when: [
      "Graphs with negative weights (arbitrage, rewards and penalties).",
      "Negative-cycle detection.",
      "Shortest path with at most K edges.",
    ],
    complexity: [
      ["Full run", "O(V · E)", "O(V)"],
      ["K-edge limited", "O(K · E)", "O(V)"],
    ],
    python: String.raw`def bellman_ford(n, edges, src):
    INF = float("inf")
    dist = [INF] * n
    dist[src] = 0
    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if dist[u] != INF and dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
        if not changed:                  # early exit
            break
    for u, v, w in edges:                # one more round = negative cycle check
        if dist[u] != INF and dist[u] + w < dist[v]:
            return None
    return dist


def cheapest_flight(n, flights, src, dst, k):   # at most k stops
    INF = float("inf")
    dist = [INF] * n
    dist[src] = 0
    for _ in range(k + 1):
        prev = dist[:]                   # relax from last round only
        for u, v, w in flights:
            if prev[u] + w < dist[v]:
                dist[v] = prev[u] + w
    return dist[dst] if dist[dst] < INF else -1


print(bellman_ford(4, [(0, 1, 4), (0, 2, 5), (2, 1, -3), (1, 3, 2)], 0))  # [0, 2, 5, 4]
print(bellman_ford(3, [(0, 1, 1), (1, 2, -2), (2, 1, 1)], 0))             # None
print(cheapest_flight(4, [[0, 1, 100], [1, 2, 100], [2, 3, 100], [0, 3, 500]], 0, 3, 1))  # 500`,
    js: String.raw`function bellmanFord(n, edges, src) {
  const dist = new Array(n).fill(Infinity);
  dist[src] = 0;
  for (let round = 0; round < n - 1; round++) {
    let changed = false;
    for (const [u, v, w] of edges) {
      if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; changed = true; }
    }
    if (!changed) break; // early exit
  }
  for (const [u, v, w] of edges) if (dist[u] + w < dist[v]) return null; // negative cycle
  return dist;
}

function cheapestFlight(n, flights, src, dst, k) { // at most k stops
  let dist = new Array(n).fill(Infinity);
  dist[src] = 0;
  for (let i = 0; i <= k; i++) {
    const prev = dist.slice(); // relax from last round only
    for (const [u, v, w] of flights) if (prev[u] + w < dist[v]) dist[v] = prev[u] + w;
  }
  return dist[dst] === Infinity ? -1 : dist[dst];
}

console.log(bellmanFord(4, [[0, 1, 4], [0, 2, 5], [2, 1, -3], [1, 3, 2]], 0)); // [0, 2, 5, 4]
console.log(bellmanFord(3, [[0, 1, 1], [1, 2, -2], [2, 1, 1]], 0));            // null
console.log(cheapestFlight(4, [[0, 1, 100], [1, 2, 100], [2, 3, 100], [0, 3, 500]], 0, 3, 1)); // 500`,
    pitfalls: [
      "In the K-stops variant, relaxing in place lets one round use several edges. Copy the array each round.",
      "Guard `INF + w` in languages where infinity is a big int (it can overflow or look 'smaller').",
    ],
    practice: ["bellman-ford", "shortest-path"],
  },
  {
    slug: "a-star",
    title: "A* Search",
    summary: "Dijkstra with a sense of direction: a heuristic pulls it toward the goal.",
    idea: [
      "A* orders the heap by `f = g + h`: `g` is the real cost from the start, `h` is a **heuristic** estimate of the cost still to go. Dijkstra is A* with `h = 0`.",
      "If `h` never overestimates (it is **admissible**), A* still returns the optimal path, while exploring far fewer nodes because it heads toward the goal first.",
      "Typical heuristics on grids: **Manhattan distance** `|dr| + |dc|` for 4-directional moves, **Chebyshev** `max(|dr|, |dc|)` for 8-directional moves, straight-line distance for maps.",
    ],
    when: [
      "Single-pair shortest path where you can estimate distance to the goal: games, maps, grid mazes, sliding puzzles.",
      "Rare in interviews; mentioning it as an optimization of BFS/Dijkstra earns points.",
    ],
    complexity: [
      ["Worst case", "O(E log V) (like Dijkstra)", "O(V)"],
      ["Typical with good h", "Much less than Dijkstra", "-"],
    ],
    python: String.raw`import heapq


def a_star(grid, start, goal):           # 0 = open, 1 = wall, 4-directional
    rows, cols = len(grid), len(grid[0])
    h = lambda r, c: abs(r - goal[0]) + abs(c - goal[1])   # Manhattan
    g = {start: 0}
    heap = [(h(*start), 0, start)]
    while heap:
        f, cost, (r, c) = heapq.heappop(heap)
        if (r, c) == goal:
            return cost
        if cost > g[(r, c)]:
            continue
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 0:
                ng = cost + 1
                if ng < g.get((nr, nc), float("inf")):
                    g[(nr, nc)] = ng
                    heapq.heappush(heap, (ng + h(nr, nc), ng, (nr, nc)))
    return -1


maze = [
    [0, 0, 0, 0],
    [1, 1, 0, 1],
    [0, 0, 0, 0],
    [0, 1, 1, 0],
]
print(a_star(maze, (0, 0), (3, 3)))     # 6`,
    js: String.raw`function aStar(grid, [sr, sc], [gr, gc]) { // 0 = open, 1 = wall
  const rows = grid.length, cols = grid[0].length;
  const h = (r, c) => Math.abs(r - gr) + Math.abs(c - gc); // Manhattan
  const g = new Map([[sr * cols + sc, 0]]);
  // Array kept sorted by f: fine for a demo; use a binary heap for big grids
  const open = [[h(sr, sc), 0, sr, sc]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [, cost, r, c] = open.shift();
    if (r === gr && c === gc) return cost;
    if (cost > g.get(r * cols + c)) continue;
    for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || grid[nr][nc] === 1) continue;
      const key = nr * cols + nc, ng = cost + 1;
      if (ng < (g.get(key) ?? Infinity)) {
        g.set(key, ng);
        open.push([ng + h(nr, nc), ng, nr, nc]);
      }
    }
  }
  return -1;
}

const maze = [
  [0, 0, 0, 0],
  [1, 1, 0, 1],
  [0, 0, 0, 0],
  [0, 1, 1, 0],
];
console.log(aStar(maze, [0, 0], [3, 3])); // 6`,
    pitfalls: [
      "An overestimating heuristic finds a path fast but not necessarily the shortest.",
      "With 8-directional moves, Manhattan overestimates; use Chebyshev or Euclidean.",
    ],
  },
];

export const sorting: Lesson[] = [
  {
    slug: "quick-sort",
    title: "Quick Sort",
    summary: "Partition around a pivot, then sort each side. Fast in place, O(n log n) average.",
    idea: [
      "Pick a **pivot**. **Partition** the array so everything smaller is on its left and everything larger on its right; the pivot is now in its final place. Recursively sort the two sides.",
      "Average depth is log n and each level does O(n) partition work: **O(n log n)**. A consistently bad pivot (e.g. always the first element of sorted input) gives **O(n²)**, so choose it randomly.",
      "It sorts **in place** (O(log n) stack) and has great cache behaviour, which makes it the fastest general-purpose sort in practice. It is **not stable**.",
      "**Hoare partition** (below) moves two pointers inward and swaps out-of-place pairs. It does fewer swaps than Lomuto and copes better with duplicates.",
    ],
    when: [
      "In-place sorting where stability doesn't matter.",
      "Interview question \"implement a sort\": know both quick sort and merge sort.",
      "The partition step alone solves Quick Select, Dutch national flag (sort colors), and \"move zeros\".",
    ],
    complexity: [
      ["Average / best", "O(n log n)", "O(log n)"],
      ["Worst case", "O(n²)", "O(n)"],
    ],
    python: String.raw`import random


def quick_sort(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo >= hi:
        return a
    pivot = a[random.randint(lo, hi)]
    i, j = lo, hi
    while i <= j:                          # Hoare-style partition
        while a[i] < pivot:
            i += 1
        while a[j] > pivot:
            j -= 1
        if i <= j:
            a[i], a[j] = a[j], a[i]
            i, j = i + 1, j - 1
    quick_sort(a, lo, j)                   # now a[lo..j] <= pivot <= a[i..hi]
    quick_sort(a, i, hi)
    return a


print(quick_sort([5, 2, 9, 1, 5, 6, 0, -3]))  # [-3, 0, 1, 2, 5, 5, 6, 9]


def sort_colors(nums):                      # 3-way partition (Dutch flag)
    lo, mid, hi = 0, 0, len(nums) - 1
    while mid <= hi:
        if nums[mid] == 0:
            nums[lo], nums[mid] = nums[mid], nums[lo]
            lo, mid = lo + 1, mid + 1
        elif nums[mid] == 2:
            nums[mid], nums[hi] = nums[hi], nums[mid]
            hi -= 1
        else:
            mid += 1
    return nums

print(sort_colors([2, 0, 2, 1, 1, 0]))      # [0, 0, 1, 1, 2, 2]`,
    js: String.raw`function quickSort(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return a;
  const pivot = a[lo + Math.floor(Math.random() * (hi - lo + 1))];
  let i = lo, j = hi;
  while (i <= j) { // Hoare-style partition
    while (a[i] < pivot) i++;
    while (a[j] > pivot) j--;
    if (i <= j) {
      [a[i], a[j]] = [a[j], a[i]];
      i++; j--;
    }
  }
  quickSort(a, lo, j); // now a[lo..j] <= pivot <= a[i..hi]
  quickSort(a, i, hi);
  return a;
}

console.log(quickSort([5, 2, 9, 1, 5, 6, 0, -3])); // [-3, 0, 1, 2, 5, 5, 6, 9]

function sortColors(nums) { // 3-way partition (Dutch flag)
  let lo = 0, mid = 0, hi = nums.length - 1;
  while (mid <= hi) {
    if (nums[mid] === 0) { [nums[lo], nums[mid]] = [nums[mid], nums[lo]]; lo++; mid++; }
    else if (nums[mid] === 2) { [nums[mid], nums[hi]] = [nums[hi], nums[mid]]; hi--; }
    else mid++;
  }
  return nums;
}
console.log(sortColors([2, 0, 2, 1, 1, 0])); // [0, 0, 1, 1, 2, 2]`,
    pitfalls: [
      "Always-first or always-last pivot is O(n²) on already sorted input.",
      "Quick sort is not stable; use merge sort when equal keys must keep their order.",
    ],
    practice: ["sorting"],
  },
  {
    slug: "merge-sort",
    title: "Merge Sort",
    summary: "Split in half, sort each half, merge. Guaranteed O(n log n) and stable.",
    idea: [
      "Divide the array into two halves, sort each **recursively**, then **merge** the two sorted halves by repeatedly taking the smaller front element. Merging two sorted lists is O(n).",
      "The recursion has log n levels and each level merges n elements in total, so it is **always O(n log n)**: best, average and worst. The price is **O(n) extra memory** for merging.",
      "Merge sort is **stable** (equal elements keep their relative order, as long as you take from the left half on ties) and is the natural way to sort **linked lists** (no random access needed).",
      "The merge step can do extra work for free: counting **inversions** or 'smaller numbers after self'.",
    ],
    when: [
      "Guaranteed O(n log n) worst case, or stability required.",
      "Sorting linked lists.",
      "External sorting of data that doesn't fit in memory (merge sorted chunks).",
      "Counting inversions / pairs with an order condition.",
    ],
    complexity: [
      ["All cases", "O(n log n)", "O(n)"],
    ],
    python: String.raw`def merge_sort(a):
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:             # <= keeps it stable
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
    out.extend(left[i:])
    out.extend(right[j:])
    return out


def count_inversions(a):                     # pairs i < j with a[i] > a[j]
    if len(a) <= 1:
        return a, 0
    mid = len(a) // 2
    left, x = count_inversions(a[:mid])
    right, y = count_inversions(a[mid:])
    out, i, j, inv = [], 0, 0, x + y
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            inv += len(left) - i             # all remaining left items are bigger
            j += 1
    return out + left[i:] + right[j:], inv


print(merge_sort([38, 27, 43, 3, 9, 82, 10]))  # [3, 9, 10, 27, 38, 43, 82]
print(count_inversions([2, 4, 1, 3, 5])[1])     # 3`,
    js: String.raw`function mergeSort(a) {
  if (a.length <= 1) return a;
  const mid = a.length >> 1;
  const left = mergeSort(a.slice(0, mid)), right = mergeSort(a.slice(mid));
  const out = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) out.push(left[i++]); // <= keeps it stable
    else out.push(right[j++]);
  }
  return out.concat(left.slice(i), right.slice(j));
}

function countInversions(a) { // pairs i < j with a[i] > a[j]
  if (a.length <= 1) return [a, 0];
  const mid = a.length >> 1;
  const [left, x] = countInversions(a.slice(0, mid));
  const [right, y] = countInversions(a.slice(mid));
  const out = [];
  let i = 0, j = 0, inv = x + y;
  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) out.push(left[i++]);
    else { out.push(right[j++]); inv += left.length - i; } // remaining left items are bigger
  }
  return [out.concat(left.slice(i), right.slice(j)), inv];
}

console.log(mergeSort([38, 27, 43, 3, 9, 82, 10])); // [3, 9, 10, 27, 38, 43, 82]
console.log(countInversions([2, 4, 1, 3, 5])[1]);   // 3`,
    pitfalls: [
      "Using `<` instead of `<=` in the merge breaks stability.",
      "Slicing creates copies; for big inputs merge into one shared buffer.",
    ],
    practice: ["sorting", "divide-and-conquer"],
  },
  {
    slug: "topological-sort",
    title: "Topological Sort",
    summary: "Order tasks so every dependency comes first. Only works on DAGs.",
    idea: [
      "Given directed edges `a → b` meaning 'a must come before b', a topological order lists every node after all of its prerequisites. It exists only if the graph is a **DAG** (directed, no cycles).",
      "**Kahn's algorithm (BFS)**: count each node's **in-degree** (incoming edges). Put every node with in-degree 0 in a queue. Pop one, output it, and decrement its neighbours' in-degrees; any that hit 0 join the queue. If you output fewer than V nodes, there was a **cycle**.",
      "**DFS version**: run DFS and append each node *after* visiting all its descendants (post-order), then reverse the list.",
    ],
    when: [
      "Course schedule, build systems, task pipelines, package installs.",
      "Detecting a cycle in a directed graph.",
      "Alien dictionary (derive letter order from sorted words).",
      "DP on a DAG (longest path) in dependency order.",
    ],
    complexity: [
      ["Kahn or DFS", "O(V + E)", "O(V + E)"],
    ],
    python: String.raw`from collections import deque


def topo_sort(n, prereqs):              # prereqs: [course, needs]
    graph = [[] for _ in range(n)]
    indeg = [0] * n
    for course, need in prereqs:
        graph[need].append(course)      # need -> course
        indeg[course] += 1
    q = deque(i for i in range(n) if indeg[i] == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in graph[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return order if len(order) == n else []   # [] means a cycle


def topo_dfs(n, prereqs):
    graph = [[] for _ in range(n)]
    for course, need in prereqs:
        graph[need].append(course)
    state, out = [0] * n, []            # 0 new, 1 visiting, 2 done

    def visit(u):
        if state[u] == 1:
            return False                 # cycle
        if state[u] == 2:
            return True
        state[u] = 1
        if not all(visit(v) for v in graph[u]):
            return False
        state[u] = 2
        out.append(u)                    # post-order
        return True

    return out[::-1] if all(visit(u) for u in range(n)) else []


print(topo_sort(4, [[1, 0], [2, 0], [3, 1], [3, 2]]))  # [0, 1, 2, 3]
print(topo_sort(2, [[0, 1], [1, 0]]))                  # []
print(topo_dfs(4, [[1, 0], [2, 0], [3, 1], [3, 2]]))   # [0, 2, 1, 3]`,
    js: String.raw`function topoSort(n, prereqs) { // prereqs: [course, needs]
  const graph = Array.from({ length: n }, () => []);
  const indeg = new Array(n).fill(0);
  for (const [course, need] of prereqs) {
    graph[need].push(course); // need -> course
    indeg[course]++;
  }
  const q = [];
  for (let i = 0; i < n; i++) if (indeg[i] === 0) q.push(i);
  for (let head = 0; head < q.length; head++) {
    for (const v of graph[q[head]]) if (--indeg[v] === 0) q.push(v);
  }
  return q.length === n ? q : []; // [] means a cycle
}

console.log(topoSort(4, [[1, 0], [2, 0], [3, 1], [3, 2]])); // [0, 1, 2, 3]
console.log(topoSort(2, [[0, 1], [1, 0]]));                 // []`,
    pitfalls: [
      "Read the edge direction carefully: `[a, b]` often means 'to take a, finish b first' (b → a).",
      "Several valid orders usually exist; problems accept any of them.",
    ],
    practice: ["topological-sort"],
  },
  {
    slug: "counting-sort",
    title: "Counting Sort",
    summary: "Sort small-range integers in O(n + k) by counting, no comparisons.",
    idea: [
      "Comparison sorts can't beat O(n log n). Counting sort doesn't compare: if values lie in a small range `[min, max]` of size k, **count** how many times each value occurs, then write them out in order. That's **O(n + k)**.",
      "For a **stable** version (needed by radix sort), turn counts into **prefix sums** (the end position of each value) and place items walking the input from right to left.",
      "Close cousins: **bucket sort** (spread values into buckets by range, e.g. top-k frequent with frequency buckets) and **radix sort** (stable counting sort digit by digit).",
    ],
    when: [
      "Small integer range: ages, grades, letters (`a`–`z`), colours 0/1/2.",
      "Frequency-bucket tricks: top-k frequent elements in O(n), H-index.",
      "Character counts for anagram checks (an array of 26 counters).",
    ],
    complexity: [
      ["Sort", "O(n + k)", "O(n + k)"],
    ],
    python: String.raw`def counting_sort(nums):
    if not nums:
        return []
    lo, hi = min(nums), max(nums)
    count = [0] * (hi - lo + 1)
    for x in nums:
        count[x - lo] += 1
    out = []
    for i, c in enumerate(count):
        out.extend([i + lo] * c)
    return out


def counting_sort_stable(items, key, k):   # keys in 0..k-1
    count = [0] * k
    for it in items:
        count[key(it)] += 1
    for i in range(1, k):                   # prefix sums = end positions
        count[i] += count[i - 1]
    out = [None] * len(items)
    for it in reversed(items):              # right to left keeps it stable
        count[key(it)] -= 1
        out[count[key(it)]] = it
    return out


def top_k_frequent(nums, k):                # bucket sort by frequency
    freq = {}
    for x in nums:
        freq[x] = freq.get(x, 0) + 1
    buckets = [[] for _ in range(len(nums) + 1)]
    for x, f in freq.items():
        buckets[f].append(x)
    out = []
    for f in range(len(buckets) - 1, 0, -1):
        out.extend(buckets[f])
        if len(out) >= k:
            return out[:k]


print(counting_sort([4, -1, 2, 4, 0, 2]))                 # [-1, 0, 2, 2, 4, 4]
print(counting_sort_stable([("b", 1), ("a", 0), ("c", 1)], lambda p: p[1], 2))
# [('a', 0), ('b', 1), ('c', 1)]
print(top_k_frequent([1, 1, 1, 2, 2, 3], 2))              # [1, 2]`,
    js: String.raw`function countingSort(nums) {
  if (!nums.length) return [];
  const lo = Math.min(...nums), hi = Math.max(...nums);
  const count = new Array(hi - lo + 1).fill(0);
  for (const x of nums) count[x - lo]++;
  const out = [];
  count.forEach((c, i) => { for (let j = 0; j < c; j++) out.push(i + lo); });
  return out;
}

function topKFrequent(nums, k) { // bucket sort by frequency
  const freq = new Map();
  for (const x of nums) freq.set(x, (freq.get(x) || 0) + 1);
  const buckets = Array.from({ length: nums.length + 1 }, () => []);
  for (const [x, f] of freq) buckets[f].push(x);
  const out = [];
  for (let f = buckets.length - 1; f > 0 && out.length < k; f--) out.push(...buckets[f]);
  return out.slice(0, k);
}

console.log(countingSort([4, -1, 2, 4, 0, 2])); // [-1, 0, 2, 2, 4, 4]
console.log(topKFrequent([1, 1, 1, 2, 2, 3], 2)); // [1, 2]`,
    pitfalls: [
      "A huge range (values up to 10⁹) makes the count array impossible; use a hashmap or a comparison sort.",
      "Shift by `min` to handle negative numbers.",
    ],
    practice: ["bucket-sort", "sorting"],
  },
];
