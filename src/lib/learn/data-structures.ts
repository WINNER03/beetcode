import type { Lesson } from "./types";

export const basicStructures: Lesson[] = [
  {
    slug: "array",
    title: "Array",
    summary: "A row of slots in contiguous memory: instant access by index.",
    idea: [
      "An array stores elements **side by side in memory**. Because every slot has the same size, the address of `arr[i]` is `start + i * size`, so reading or writing any index is **O(1)**.",
      "Python's `list` and JavaScript's `Array` are **dynamic arrays**: when they run out of room they allocate a bigger block (about 1.5–2× the size) and copy everything over. That copy is rare, so `append`/`push` is **amortized O(1)**.",
      "The cost is the middle: inserting or deleting at position `i` shifts every element after it, which is **O(n)**.",
    ],
    when: [
      "You need fast access by position (`arr[i]`).",
      "You mostly add or remove at the end (stack-like use).",
      "Base for most patterns: two pointers, sliding window, prefix sums, binary search.",
    ],
    complexity: [
      ["Access arr[i]", "O(1)", "-"],
      ["Append / pop at end", "O(1) amortized", "-"],
      ["Insert / delete in middle", "O(n)", "-"],
      ["Search unsorted", "O(n)", "-"],
      ["Search sorted (binary)", "O(log n)", "-"],
    ],
    python: String.raw`class DynamicArray:
    """A minimal dynamic array to show how list grows."""

    def __init__(self):
        self.cap = 2
        self.size = 0
        self.data = [None] * self.cap

    def get(self, i):
        if not 0 <= i < self.size:
            raise IndexError(i)
        return self.data[i]

    def append(self, x):
        if self.size == self.cap:          # full: double the capacity
            self._resize(self.cap * 2)
        self.data[self.size] = x
        self.size += 1

    def insert(self, i, x):                # O(n): shift right
        self.append(x)
        for j in range(self.size - 1, i, -1):
            self.data[j] = self.data[j - 1]
        self.data[i] = x

    def _resize(self, cap):
        new = [None] * cap
        for i in range(self.size):
            new[i] = self.data[i]
        self.data, self.cap = new, cap


arr = DynamicArray()
for x in [3, 1, 4]:
    arr.append(x)
arr.insert(1, 9)
print([arr.get(i) for i in range(arr.size)])  # [3, 9, 1, 4]`,
    js: String.raw`class DynamicArray {
  constructor() {
    this.cap = 2;
    this.size = 0;
    this.data = new Array(this.cap);
  }
  get(i) {
    if (i < 0 || i >= this.size) throw new RangeError(String(i));
    return this.data[i];
  }
  append(x) {
    if (this.size === this.cap) this.resize(this.cap * 2); // full: double
    this.data[this.size++] = x;
  }
  insert(i, x) { // O(n): shift right
    this.append(x);
    for (let j = this.size - 1; j > i; j--) this.data[j] = this.data[j - 1];
    this.data[i] = x;
  }
  resize(cap) {
    const next = new Array(cap);
    for (let i = 0; i < this.size; i++) next[i] = this.data[i];
    this.data = next;
    this.cap = cap;
  }
}

const arr = new DynamicArray();
for (const x of [3, 1, 4]) arr.append(x);
arr.insert(1, 9);
console.log(Array.from({ length: arr.size }, (_, i) => arr.get(i))); // [3, 9, 1, 4]`,
    pitfalls: [
      "`list.pop(0)` / `arr.shift()` are O(n). Use a deque or a head pointer for queues.",
      "Off-by-one errors: the last index is `n - 1`.",
      "In JS, `nums.sort()` without a comparator sorts numbers as strings. Use `(a, b) => a - b`.",
    ],
    practice: ["array", "prefix-sum"],
  },
  {
    slug: "set",
    title: "Set",
    summary: "An unordered bag of unique values with O(1) membership tests.",
    idea: [
      "A set answers one question fast: **is x in here?** It is a hash table that stores only keys. Each value is run through a hash function that picks a bucket, so `add`, `remove` and `has` take **O(1)** on average.",
      "A set keeps each value **once**, which makes it the go-to tool for removing duplicates and for 'have I seen this before?' checks.",
      "Hash sets have no order you can rely on for sorting (JS `Set` keeps insertion order; Python `set` does not guarantee any order).",
    ],
    when: [
      "Duplicate detection (\"contains duplicate\", \"first repeated character\").",
      "Visited tracking in BFS/DFS.",
      "Turning an O(n) `in list` scan into an O(1) lookup.",
      "Set algebra: union, intersection, difference.",
    ],
    complexity: [
      ["add / remove / has", "O(1) average", "O(n) total"],
      ["Worst case (many collisions)", "O(n)", "-"],
      ["Iterate", "O(n)", "-"],
    ],
    python: String.raw`class HashSet:
    """Separate chaining: each bucket holds a small list."""

    def __init__(self, buckets=16):
        self.buckets = [[] for _ in range(buckets)]
        self.size = 0

    def _bucket(self, key):
        return self.buckets[hash(key) % len(self.buckets)]

    def add(self, key):
        b = self._bucket(key)
        if key not in b:
            b.append(key)
            self.size += 1
            if self.size > 2 * len(self.buckets):   # keep chains short
                self._rehash()

    def remove(self, key):
        b = self._bucket(key)
        if key in b:
            b.remove(key)
            self.size -= 1

    def contains(self, key):
        return key in self._bucket(key)

    def _rehash(self):
        old = [k for b in self.buckets for k in b]
        self.buckets = [[] for _ in range(len(self.buckets) * 2)]
        self.size = 0
        for k in old:
            self.add(k)


s = HashSet()
for x in [1, 2, 2, 3]:
    s.add(x)
print(s.size, s.contains(2), s.contains(7))  # 3 True False

# Built-in: duplicates in one line
nums = [1, 2, 3, 1]
print(len(set(nums)) != len(nums))  # True`,
    js: String.raw`class HashSet {
  constructor(buckets = 16) {
    this.buckets = Array.from({ length: buckets }, () => []);
    this.size = 0;
  }
  hash(key) { // simple string hash
    const s = String(key);
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h % this.buckets.length;
  }
  add(key) {
    const b = this.buckets[this.hash(key)];
    if (!b.includes(key)) {
      b.push(key);
      if (++this.size > 2 * this.buckets.length) this.rehash();
    }
  }
  remove(key) {
    const b = this.buckets[this.hash(key)];
    const i = b.indexOf(key);
    if (i !== -1) { b.splice(i, 1); this.size--; }
  }
  has(key) { return this.buckets[this.hash(key)].includes(key); }
  rehash() {
    const old = this.buckets.flat();
    this.buckets = Array.from({ length: this.buckets.length * 2 }, () => []);
    this.size = 0;
    for (const k of old) this.add(k);
  }
}

const s = new HashSet();
for (const x of [1, 2, 2, 3]) s.add(x);
console.log(s.size, s.has(2), s.has(7)); // 3 true false

// Built-in: duplicates in one line
const nums = [1, 2, 3, 1];
console.log(new Set(nums).size !== nums.length); // true`,
    pitfalls: [
      "JS `Set` compares objects and arrays by reference: `new Set([[1,2],[1,2]]).size === 2`. Encode them as strings (`\"1,2\"`).",
      "Python sets can't hold lists (unhashable). Use tuples.",
    ],
    practice: ["hash-set"],
  },
  {
    slug: "hashmap",
    title: "Hashmap",
    summary: "Key → value storage with O(1) average lookups. The most-used interview tool.",
    idea: [
      "A hashmap (Python `dict`, JS `Map`) is a set where every key carries a value. `hash(key) % capacity` picks a bucket; collisions are handled by chaining (a list per bucket) or open addressing (probe the next free slot).",
      "When the map gets too full (the **load factor** passes ~0.75), it doubles its bucket array and re-inserts everything. That keeps chains short, so `get`/`set` stay **O(1) on average**.",
      "The classic trick: trade **O(n) memory for O(n) time**. Store what you've seen, then answer each new question with one lookup (e.g. Two Sum: look up `target - x`).",
    ],
    when: [
      "Counting frequencies (anagrams, top-k, majority).",
      "Remembering index/position of things you've seen (Two Sum).",
      "Grouping by a computed key (group anagrams by sorted word).",
      "Caching / memoization of recursive results.",
    ],
    complexity: [
      ["get / set / delete", "O(1) average", "O(n) total"],
      ["Worst case", "O(n)", "-"],
      ["Iterate keys", "O(n)", "-"],
    ],
    python: String.raw`class HashMap:
    def __init__(self, cap=8):
        self.buckets = [[] for _ in range(cap)]
        self.size = 0

    def _bucket(self, key):
        return self.buckets[hash(key) % len(self.buckets)]

    def put(self, key, value):
        b = self._bucket(key)
        for pair in b:
            if pair[0] == key:
                pair[1] = value          # overwrite
                return
        b.append([key, value])
        self.size += 1
        if self.size / len(self.buckets) > 0.75:
            self._grow()

    def get(self, key, default=None):
        for k, v in self._bucket(key):
            if k == key:
                return v
        return default

    def remove(self, key):
        b = self._bucket(key)
        for i, (k, _) in enumerate(b):
            if k == key:
                b.pop(i)
                self.size -= 1
                return

    def _grow(self):
        pairs = [p for b in self.buckets for p in b]
        self.buckets = [[] for _ in range(len(self.buckets) * 2)]
        self.size = 0
        for k, v in pairs:
            self.put(k, v)


# Two Sum with a hashmap: O(n)
def two_sum(nums, target):
    seen = HashMap()
    for i, x in enumerate(nums):
        j = seen.get(target - x)
        if j is not None:
            return [j, i]
        seen.put(x, i)

print(two_sum([2, 7, 11, 15], 9))  # [0, 1]`,
    js: String.raw`class HashMap {
  constructor(cap = 8) {
    this.buckets = Array.from({ length: cap }, () => []);
    this.size = 0;
  }
  hash(key) {
    const s = String(key);
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h % this.buckets.length;
  }
  set(key, value) {
    const b = this.buckets[this.hash(key)];
    const pair = b.find((p) => p[0] === key);
    if (pair) { pair[1] = value; return; }
    b.push([key, value]);
    if (++this.size / this.buckets.length > 0.75) this.grow();
  }
  get(key) {
    const pair = this.buckets[this.hash(key)].find((p) => p[0] === key);
    return pair ? pair[1] : undefined;
  }
  delete(key) {
    const b = this.buckets[this.hash(key)];
    const i = b.findIndex((p) => p[0] === key);
    if (i !== -1) { b.splice(i, 1); this.size--; }
  }
  grow() {
    const pairs = this.buckets.flat();
    this.buckets = Array.from({ length: this.buckets.length * 2 }, () => []);
    this.size = 0;
    for (const [k, v] of pairs) this.set(k, v);
  }
}

// Two Sum with a hashmap: O(n)
function twoSum(nums, target) {
  const seen = new HashMap();
  for (let i = 0; i < nums.length; i++) {
    const j = seen.get(target - nums[i]);
    if (j !== undefined) return [j, i];
    seen.set(nums[i], i);
  }
}

console.log(twoSum([2, 7, 11, 15], 9)); // [0, 1]`,
    pitfalls: [
      "In JS prefer `Map` over plain objects: object keys become strings, and `obj[\"__proto__\"]` misbehaves.",
      "Check `!== undefined` (JS) or `is not None` (Python), not truthiness: index `0` is falsy.",
      "Python's `collections.Counter` and `defaultdict` save a lot of boilerplate.",
    ],
    practice: ["hash-map"],
  },
  {
    slug: "linked-list",
    title: "Linked List",
    summary: "Nodes chained by pointers: O(1) insert/delete once you're at the spot.",
    idea: [
      "Each **node** holds a value and a `next` pointer (and a `prev` pointer in a doubly linked list). The list only keeps a reference to the `head`. Nodes can live anywhere in memory.",
      "There is no indexing: reaching the k-th node means walking k steps, **O(n)**. But once you hold a node, inserting or removing next to it is just re-wiring pointers, **O(1)**.",
      "Interview staples: reverse a list, find the middle (slow/fast pointers), detect a cycle (Floyd), merge two sorted lists. A **dummy head** node removes most edge cases.",
    ],
    when: [
      "Frequent inserts/deletes in the middle when you already hold the node (LRU cache).",
      "Implementing queues, stacks, and adjacency lists.",
      "Any problem that gives you a `ListNode`.",
    ],
    complexity: [
      ["Access k-th", "O(n)", "-"],
      ["Insert / delete at head", "O(1)", "-"],
      ["Insert / delete after known node", "O(1)", "-"],
      ["Search", "O(n)", "-"],
      ["Reverse", "O(n)", "O(1)"],
    ],
    python: String.raw`class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def reverse(head):
    prev = None
    while head:
        head.next, prev, head = prev, head, head.next
    return prev


def middle(head):                       # slow moves 1, fast moves 2
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow


def has_cycle(head):                    # Floyd's tortoise and hare
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False


def merge(a, b):                        # merge two sorted lists
    dummy = tail = ListNode()
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next


def build(values):
    dummy = tail = ListNode()
    for v in values:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next


def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out


print(to_list(reverse(build([1, 2, 3, 4]))))            # [4, 3, 2, 1]
print(middle(build([1, 2, 3, 4, 5])).val)                # 3
print(to_list(merge(build([1, 4]), build([2, 3, 5]))))   # [1, 2, 3, 4, 5]`,
    js: String.raw`class ListNode {
  constructor(val = 0, next = null) {
    this.val = val;
    this.next = next;
  }
}

function reverse(head) {
  let prev = null;
  while (head) {
    const next = head.next;
    head.next = prev;
    prev = head;
    head = next;
  }
  return prev;
}

function middle(head) { // slow moves 1, fast moves 2
  let slow = head, fast = head;
  while (fast && fast.next) { slow = slow.next; fast = fast.next.next; }
  return slow;
}

function hasCycle(head) { // Floyd's tortoise and hare
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next; fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}

function merge(a, b) { // merge two sorted lists
  const dummy = new ListNode();
  let tail = dummy;
  while (a && b) {
    if (a.val <= b.val) { tail.next = a; a = a.next; }
    else { tail.next = b; b = b.next; }
    tail = tail.next;
  }
  tail.next = a || b;
  return dummy.next;
}

const build = (vals) => vals.reduceRight((next, v) => new ListNode(v, next), null);
const toArray = (h) => { const out = []; for (; h; h = h.next) out.push(h.val); return out; };

console.log(toArray(reverse(build([1, 2, 3, 4]))));          // [4, 3, 2, 1]
console.log(middle(build([1, 2, 3, 4, 5])).val);              // 3
console.log(toArray(merge(build([1, 4]), build([2, 3, 5])))); // [1, 2, 3, 4, 5]`,
    pitfalls: [
      "Save `next` before you overwrite a pointer, or you lose the rest of the list.",
      "Use a dummy head so you never special-case 'the head changed'.",
      "Always check `fast && fast.next` before jumping two steps.",
    ],
    practice: ["linked-list"],
  },
  {
    slug: "stack",
    title: "Stack",
    summary: "Last in, first out. Push and pop at one end.",
    idea: [
      "A stack only touches its **top**: `push` adds there, `pop` removes from there, `peek` looks there. All three are **O(1)**. An array with append/pop is a perfect stack.",
      "Stacks model anything **nested** or **undo-able**: matching brackets, function calls (the call stack), expression evaluation, backtracking paths.",
      "A **monotonic stack** keeps its elements sorted. Popping everything smaller than the new element finds each element's 'next greater' in one O(n) pass.",
    ],
    when: [
      "Matching pairs: parentheses, tags.",
      "\"Next greater / smaller element\", daily temperatures, histogram areas (monotonic stack).",
      "Iterative DFS, or simulating recursion.",
      "Evaluating expressions (RPN, calculators).",
    ],
    complexity: [
      ["push / pop / peek", "O(1)", "O(n) total"],
      ["Monotonic stack pass", "O(n)", "O(n)"],
    ],
    python: String.raw`class Stack:
    def __init__(self):
        self.items = []

    def push(self, x):
        self.items.append(x)

    def pop(self):
        return self.items.pop()

    def peek(self):
        return self.items[-1]

    def __len__(self):
        return len(self.items)


def valid_parentheses(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    st = Stack()
    for ch in s:
        if ch in pairs:
            if not st or st.pop() != pairs[ch]:
                return False
        else:
            st.push(ch)
    return not st


def next_greater(nums):                 # monotonic decreasing stack of indices
    res = [-1] * len(nums)
    st = []
    for i, x in enumerate(nums):
        while st and nums[st[-1]] < x:
            res[st.pop()] = x
        st.append(i)
    return res


print(valid_parentheses("({[]})"), valid_parentheses("(]"))  # True False
print(next_greater([2, 1, 2, 4, 3]))                         # [4, 2, 4, -1, -1]`,
    js: String.raw`class Stack {
  constructor() { this.items = []; }
  push(x) { this.items.push(x); }
  pop() { return this.items.pop(); }
  peek() { return this.items[this.items.length - 1]; }
  get size() { return this.items.length; }
}

function validParentheses(s) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const st = new Stack();
  for (const ch of s) {
    if (ch in pairs) {
      if (!st.size || st.pop() !== pairs[ch]) return false;
    } else st.push(ch);
  }
  return st.size === 0;
}

function nextGreater(nums) { // monotonic decreasing stack of indices
  const res = new Array(nums.length).fill(-1);
  const st = [];
  nums.forEach((x, i) => {
    while (st.length && nums[st[st.length - 1]] < x) res[st.pop()] = x;
    st.push(i);
  });
  return res;
}

console.log(validParentheses("({[]})"), validParentheses("(]")); // true false
console.log(nextGreater([2, 1, 2, 4, 3]));                        // [4, 2, 4, -1, -1]`,
    pitfalls: [
      "Check the stack is non-empty before `pop`/`peek`.",
      "Monotonic stacks usually store **indices**, not values, so you can compute distances.",
    ],
    practice: ["stack", "monotonic-stack"],
  },
  {
    slug: "queue",
    title: "Queue",
    summary: "First in, first out. Add at the back, remove from the front.",
    idea: [
      "A queue serves items in arrival order: `enqueue` at the tail, `dequeue` at the head, both **O(1)**. It's the engine of **BFS**, which explores things in order of distance.",
      "Don't use `list.pop(0)` / `array.shift()`: they shift every element, O(n). In Python use `collections.deque`. In JS, keep a **head index** into an array, or a linked list.",
      "A **deque** (double-ended queue) allows O(1) push/pop at both ends. A **monotonic deque** solves 'sliding window maximum' in O(n).",
    ],
    when: [
      "BFS: shortest path in unweighted graphs and grids, level-order traversal.",
      "Processing tasks in arrival order, rate limiters, recent-calls counters.",
      "Sliding window max/min (monotonic deque).",
    ],
    complexity: [
      ["enqueue / dequeue", "O(1)", "O(n) total"],
      ["peek front", "O(1)", "-"],
    ],
    python: String.raw`from collections import deque


class Queue:
    """Linked-list queue: O(1) at both ends."""

    class Node:
        def __init__(self, val):
            self.val, self.next = val, None

    def __init__(self):
        self.head = self.tail = None
        self.size = 0

    def enqueue(self, val):
        node = Queue.Node(val)
        if self.tail:
            self.tail.next = node
        else:
            self.head = node
        self.tail = node
        self.size += 1

    def dequeue(self):
        node = self.head
        self.head = node.next
        if not self.head:
            self.tail = None
        self.size -= 1
        return node.val


q = Queue()
for x in [1, 2, 3]:
    q.enqueue(x)
print(q.dequeue(), q.dequeue(), q.size)    # 1 2 1


def max_sliding_window(nums, k):          # monotonic deque of indices
    dq, out = deque(), []
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out

print(max_sliding_window([1, 3, -1, -3, 5, 3, 6, 7], 3))  # [3, 3, 5, 5, 6, 7]`,
    js: String.raw`class Queue {
  // Array + head index: dequeue is O(1), compact occasionally
  constructor() { this.items = []; this.head = 0; }
  enqueue(x) { this.items.push(x); }
  dequeue() {
    const x = this.items[this.head++];
    if (this.head > 1024 && this.head * 2 > this.items.length) {
      this.items = this.items.slice(this.head);
      this.head = 0;
    }
    return x;
  }
  peek() { return this.items[this.head]; }
  get size() { return this.items.length - this.head; }
}

const q = new Queue();
for (const x of [1, 2, 3]) q.enqueue(x);
console.log(q.dequeue(), q.dequeue(), q.size); // 1 2 1

function maxSlidingWindow(nums, k) { // monotonic deque of indices
  const dq = [], out = [];
  let head = 0;
  nums.forEach((x, i) => {
    while (dq.length > head && nums[dq[dq.length - 1]] <= x) dq.pop();
    dq.push(i);
    if (dq[head] <= i - k) head++;
    if (i >= k - 1) out.push(nums[dq[head]]);
  });
  return out;
}

console.log(maxSlidingWindow([1, 3, -1, -3, 5, 3, 6, 7], 3)); // [3, 3, 5, 5, 6, 7]`,
    pitfalls: [
      "`arr.shift()` in a BFS loop silently turns O(n) into O(n²) on big inputs.",
      "Mark nodes visited when you **enqueue** them, not when you dequeue, or they get added many times.",
    ],
    practice: ["queue", "bfs", "monotonic-queue"],
  },
  {
    slug: "tree",
    title: "Tree",
    summary: "Nodes with children and no cycles. Recursion's natural habitat.",
    idea: [
      "A tree is a connected graph with no cycles. One node is the **root**, every other node has exactly one parent. A **binary tree** gives each node at most a `left` and a `right` child.",
      "Almost every tree problem is solved by asking: *if I knew the answer for my left and right subtrees, how do I combine them?* That is recursion (DFS). The **height** of the tree is the recursion depth.",
      "Four traversals to know by heart: **preorder** (node, left, right), **inorder** (left, node, right, which gives sorted order in a BST), **postorder** (left, right, node), and **level order** (BFS with a queue).",
    ],
    when: [
      "Hierarchical data: file systems, DOM, org charts, expression trees.",
      "Any problem that hands you a `TreeNode`.",
      "Basis for BSTs, heaps, tries and segment trees.",
    ],
    complexity: [
      ["Traverse all nodes", "O(n)", "O(h) recursion"],
      ["Height of balanced tree", "O(log n)", "-"],
      ["Height of skewed tree", "O(n)", "-"],
    ],
    python: String.raw`from collections import deque


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right


def max_depth(root):
    if not root:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))


def preorder(root):
    return [root.val] + preorder(root.left) + preorder(root.right) if root else []


def inorder_iterative(root):
    out, st, cur = [], [], root
    while cur or st:
        while cur:                      # go as far left as possible
            st.append(cur)
            cur = cur.left
        cur = st.pop()
        out.append(cur.val)
        cur = cur.right
    return out


def level_order(root):
    if not root:
        return []
    out, q = [], deque([root])
    while q:
        level = []
        for _ in range(len(q)):         # exactly one level per loop
            node = q.popleft()
            level.append(node.val)
            if node.left:
                q.append(node.left)
            if node.right:
                q.append(node.right)
        out.append(level)
    return out


#       4
#      / \
#     2   6
#    / \
#   1   3
root = TreeNode(4, TreeNode(2, TreeNode(1), TreeNode(3)), TreeNode(6))
print(max_depth(root))            # 3
print(preorder(root))             # [4, 2, 1, 3, 6]
print(inorder_iterative(root))    # [1, 2, 3, 4, 6]
print(level_order(root))          # [[4], [2, 6], [1, 3]]`,
    js: String.raw`class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val; this.left = left; this.right = right;
  }
}

const maxDepth = (root) => (root ? 1 + Math.max(maxDepth(root.left), maxDepth(root.right)) : 0);

const preorder = (root) => (root ? [root.val, ...preorder(root.left), ...preorder(root.right)] : []);

function inorderIterative(root) {
  const out = [], st = [];
  let cur = root;
  while (cur || st.length) {
    while (cur) { st.push(cur); cur = cur.left; } // go as far left as possible
    cur = st.pop();
    out.push(cur.val);
    cur = cur.right;
  }
  return out;
}

function levelOrder(root) {
  if (!root) return [];
  const out = [];
  let level = [root];
  while (level.length) {
    out.push(level.map((n) => n.val));
    level = level.flatMap((n) => [n.left, n.right].filter(Boolean));
  }
  return out;
}

//       4
//      / \
//     2   6
//    / \
//   1   3
const root = new TreeNode(4, new TreeNode(2, new TreeNode(1), new TreeNode(3)), new TreeNode(6));
console.log(maxDepth(root));         // 3
console.log(preorder(root));         // [4, 2, 1, 3, 6]
console.log(inorderIterative(root)); // [1, 2, 3, 4, 6]
console.log(levelOrder(root));       // [[4], [2, 6], [1, 3]]`,
    pitfalls: [
      "Always handle the `null` / `None` child first; it is your base case.",
      "Recursion depth equals tree height: a skewed tree of 10⁵ nodes can overflow the stack.",
      "Snapshot `len(q)` before the inner loop when you need level boundaries.",
    ],
    practice: ["tree"],
  },
  {
    slug: "graph",
    title: "Graph",
    summary: "Nodes plus edges, any shape. Model it, then BFS/DFS it.",
    idea: [
      "A graph is a set of **vertices** joined by **edges**. Edges can be **directed** (one-way) or **undirected**, and **weighted** or not. Trees, grids and linked lists are all special graphs.",
      "Two ways to store one: an **adjacency list** (`node → [neighbours]`, O(V + E) memory, best for sparse graphs, which is almost always the case in interviews) and an **adjacency matrix** (`V × V` booleans, O(1) edge check, O(V²) memory).",
      "A **grid** is an implicit graph: cell `(r, c)` has neighbours `(r±1, c)` and `(r, c±1)`. You don't build the list, you generate neighbours on the fly.",
      "Most graph problems become: build the adjacency list, then run BFS (shortest steps), DFS (connectivity, cycles), topological sort (dependencies), union-find (components) or Dijkstra (weighted shortest path).",
    ],
    when: [
      "Relationships: networks, friends, flights, dependencies, state machines.",
      "Grids: islands, mazes, flood fill.",
      "\"Can I get from A to B\", \"how many groups\", \"what order\".",
    ],
    complexity: [
      ["Build adjacency list", "O(V + E)", "O(V + E)"],
      ["BFS / DFS", "O(V + E)", "O(V)"],
      ["Edge check (matrix)", "O(1)", "O(V²)"],
    ],
    python: String.raw`from collections import defaultdict


def build_graph(edges, directed=False):
    g = defaultdict(list)
    for u, v in edges:
        g[u].append(v)
        if not directed:
            g[v].append(u)
    return g


def count_components(n, edges):
    g = build_graph(edges)
    seen = set()

    def dfs(u):
        seen.add(u)
        for v in g[u]:
            if v not in seen:
                dfs(v)

    count = 0
    for u in range(n):
        if u not in seen:
            dfs(u)
            count += 1
    return count


def num_islands(grid):                  # grid as an implicit graph
    rows, cols = len(grid), len(grid[0])

    def sink(r, c):
        if 0 <= r < rows and 0 <= c < cols and grid[r][c] == "1":
            grid[r][c] = "0"
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                sink(r + dr, c + dc)

    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                sink(r, c)
                count += 1
    return count


print(count_components(5, [[0, 1], [1, 2], [3, 4]]))   # 2
print(num_islands([list("1100"), list("0100"), list("0011")]))  # 2`,
    js: String.raw`function buildGraph(n, edges, directed = false) {
  const g = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    g[u].push(v);
    if (!directed) g[v].push(u);
  }
  return g;
}

function countComponents(n, edges) {
  const g = buildGraph(n, edges);
  const seen = new Array(n).fill(false);
  const dfs = (u) => {
    seen[u] = true;
    for (const v of g[u]) if (!seen[v]) dfs(v);
  };
  let count = 0;
  for (let u = 0; u < n; u++) if (!seen[u]) { dfs(u); count++; }
  return count;
}

function numIslands(grid) { // grid as an implicit graph
  const rows = grid.length, cols = grid[0].length;
  const sink = (r, c) => {
    if (r < 0 || c < 0 || r >= rows || c >= cols || grid[r][c] !== "1") return;
    grid[r][c] = "0";
    sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1);
  };
  let count = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (grid[r][c] === "1") { sink(r, c); count++; }
  return count;
}

console.log(countComponents(5, [[0, 1], [1, 2], [3, 4]]));                   // 2
console.log(numIslands([[..."1100"], [..."0100"], [..."0011"]]));             // 2`,
    pitfalls: [
      "Graphs can have cycles: always keep a `visited` set (trees don't need one).",
      "Don't forget isolated nodes that appear in no edge: loop over all `n` nodes.",
      "Undirected edges must be added in both directions.",
    ],
    practice: ["graph", "matrix"],
  },
];

export const advancedStructures: Lesson[] = [
  {
    slug: "heap",
    title: "Heap (Priority Queue)",
    important: true,
    summary: "Always hands you the smallest (or largest) item in O(log n).",
    idea: [
      "A binary heap is a **complete binary tree stored in an array**: the children of index `i` are `2i + 1` and `2i + 2`, its parent is `(i - 1) // 2`. In a **min-heap**, every parent is ≤ its children, so the minimum is always at index 0.",
      "**push**: put the item at the end and **sift up** (swap with the parent while smaller). **pop**: take the root, move the last item to the root and **sift down** (swap with the smaller child while bigger). Both walk one root-to-leaf path: **O(log n)**.",
      "Python has `heapq` (a min-heap on a list; negate values for a max-heap). JavaScript has no built-in heap, so write the class below. On Beetcode, `MinPriorityQueue` / `MaxPriorityQueue` are available in JS solutions.",
      "The **top-k trick**: keep a min-heap of size k. Push each item, pop when size > k. What's left are the k largest, in O(n log k).",
    ],
    when: [
      "\"k largest / smallest / most frequent\", \"k closest points\".",
      "Merging k sorted lists or streams.",
      "Running median (two heaps).",
      "Dijkstra, Prim, task scheduling: always \"process the cheapest next\".",
    ],
    complexity: [
      ["push / pop", "O(log n)", "-"],
      ["peek min", "O(1)", "-"],
      ["heapify n items", "O(n)", "O(n)"],
      ["top-k of n", "O(n log k)", "O(k)"],
    ],
    python: String.raw`import heapq


class MinHeap:
    def __init__(self):
        self.a = []

    def push(self, x):
        a = self.a
        a.append(x)
        i = len(a) - 1
        while i > 0 and a[(i - 1) // 2] > a[i]:          # sift up
            p = (i - 1) // 2
            a[i], a[p] = a[p], a[i]
            i = p

    def pop(self):
        a = self.a
        top, last = a[0], a.pop()
        if a:
            a[0] = last
            i, n = 0, len(a)
            while True:                                    # sift down
                l, r, small = 2 * i + 1, 2 * i + 2, i
                if l < n and a[l] < a[small]:
                    small = l
                if r < n and a[r] < a[small]:
                    small = r
                if small == i:
                    break
                a[i], a[small] = a[small], a[i]
                i = small
        return top

    def peek(self):
        return self.a[0]

    def __len__(self):
        return len(self.a)


h = MinHeap()
for x in [5, 1, 8, 3, 2]:
    h.push(x)
print([h.pop() for _ in range(len(h))])     # [1, 2, 3, 5, 8]


def k_largest(nums, k):                     # built-in heapq, size-k min-heap
    heap = []
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)
    return sorted(heap, reverse=True)

print(k_largest([3, 2, 1, 5, 6, 4], 2))     # [6, 5]`,
    js: String.raw`class MinHeap {
  constructor(compare = (a, b) => a - b) { this.a = []; this.cmp = compare; }
  get size() { return this.a.length; }
  peek() { return this.a[0]; }
  push(x) {
    const a = this.a;
    a.push(x);
    let i = a.length - 1;
    while (i > 0) { // sift up
      const p = (i - 1) >> 1;
      if (this.cmp(a[p], a[i]) <= 0) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) { // sift down
        const l = 2 * i + 1, r = l + 1;
        let small = i;
        if (l < a.length && this.cmp(a[l], a[small]) < 0) small = l;
        if (r < a.length && this.cmp(a[r], a[small]) < 0) small = r;
        if (small === i) break;
        [a[i], a[small]] = [a[small], a[i]];
        i = small;
      }
    }
    return top;
  }
}

const h = new MinHeap();
for (const x of [5, 1, 8, 3, 2]) h.push(x);
const out = [];
while (h.size) out.push(h.pop());
console.log(out); // [1, 2, 3, 5, 8]

function kLargest(nums, k) { // size-k min-heap
  const heap = new MinHeap();
  for (const x of nums) {
    heap.push(x);
    if (heap.size > k) heap.pop();
  }
  return heap.a.sort((a, b) => b - a);
}
console.log(kLargest([3, 2, 1, 5, 6, 4], 2)); // [6, 5]

// Max-heap: flip the comparator
const maxHeap = new MinHeap((a, b) => b - a);
[1, 9, 4].forEach((x) => maxHeap.push(x));
console.log(maxHeap.pop()); // 9`,
    pitfalls: [
      "A heap is **not sorted**; only the root is guaranteed to be the minimum.",
      "Python `heapq` is min-only: push `-x` for a max-heap, or `(priority, tiebreak, item)` tuples for objects.",
      "Pushing tuples with equal priorities compares the next field; add a counter to avoid comparing uncomparable objects.",
    ],
    practice: ["heap"],
  },
  {
    slug: "lru-cache",
    title: "LRU Cache",
    important: true,
    summary: "Fixed-size cache that evicts the least recently used key, all in O(1).",
    idea: [
      "An LRU (Least Recently Used) cache holds at most `capacity` keys. Every `get` or `put` marks a key as **most recently used**; when full, inserting a new key evicts the **least recently used** one.",
      "The trick is combining two structures. A **hashmap** gives O(1) `key → node`. A **doubly linked list** keeps usage order: most recent at the front, least recent at the back. Moving or removing a node you already hold is O(1).",
      "Use two **sentinel** nodes (`head`, `tail`) so you never deal with null neighbours. In an interview, say you'd use `OrderedDict` (Python) or `Map` insertion order (JS) in real life, then build the linked-list version.",
    ],
    when: [
      "Designing caches with eviction (page cache, browser cache, CDN).",
      "Any \"design a data structure with O(1) operations\" question: it's the template for LFU, all-O(1) counters and more.",
    ],
    complexity: [
      ["get", "O(1)", "-"],
      ["put (with eviction)", "O(1)", "-"],
      ["Total memory", "-", "O(capacity)"],
    ],
    python: String.raw`class Node:
    __slots__ = ("key", "val", "prev", "next")

    def __init__(self, key=0, val=0):
        self.key, self.val = key, val
        self.prev = self.next = None


class LRUCache:
    def __init__(self, capacity):
        self.cap = capacity
        self.map = {}
        self.head, self.tail = Node(), Node()      # sentinels
        self.head.next, self.tail.prev = self.tail, self.head

    def _remove(self, node):
        node.prev.next, node.next.prev = node.next, node.prev

    def _add_front(self, node):
        node.prev, node.next = self.head, self.head.next
        self.head.next.prev = node
        self.head.next = node

    def get(self, key):
        node = self.map.get(key)
        if not node:
            return -1
        self._remove(node)
        self._add_front(node)                      # mark as most recent
        return node.val

    def put(self, key, value):
        if key in self.map:
            self._remove(self.map[key])
        node = Node(key, value)
        self.map[key] = node
        self._add_front(node)
        if len(self.map) > self.cap:
            lru = self.tail.prev                   # least recent
            self._remove(lru)
            del self.map[lru.key]


c = LRUCache(2)
c.put(1, 1)
c.put(2, 2)
print(c.get(1))      # 1   (order now: 1, 2)
c.put(3, 3)          # evicts 2
print(c.get(2))      # -1
print(c.get(3))      # 3`,
    js: String.raw`class LRUCache {
  // JS Map remembers insertion order: delete + set moves a key to the "newest" end.
  constructor(capacity) {
    this.cap = capacity;
    this.map = new Map();
  }
  get(key) {
    if (!this.map.has(key)) return -1;
    const val = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, val); // mark as most recent
    return val;
  }
  put(key, value) {
    this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.cap) {
      const oldest = this.map.keys().next().value; // least recent
      this.map.delete(oldest);
    }
  }
}

const c = new LRUCache(2);
c.put(1, 1);
c.put(2, 2);
console.log(c.get(1)); // 1   (order now: 2, 1)
c.put(3, 3);           // evicts 2
console.log(c.get(2)); // -1
console.log(c.get(3)); // 3`,
    pitfalls: [
      "Store the **key** inside the node, or you can't delete it from the map on eviction.",
      "`get` must also refresh recency, not just `put`.",
      "Updating an existing key must not evict anything.",
    ],
    practice: ["design", "linked-list"],
  },
  {
    slug: "binary-search-tree",
    title: "Binary Search Tree",
    summary: "A binary tree kept in order: left < node < right.",
    idea: [
      "In a BST, every key in a node's **left** subtree is smaller and every key in its **right** subtree is larger. So searching is like binary search: compare, then go left or right. Each step drops a whole subtree.",
      "Cost is the **height**: O(log n) when balanced, but inserting sorted data creates a linked-list-shaped tree with O(n) height. Self-balancing trees (AVL, red-black) fix that; in interviews you usually just mention them.",
      "**Inorder traversal of a BST is sorted.** That one fact solves validate-BST, k-th smallest and BST iterator problems.",
      "Deleting a node with two children: replace its value with its **inorder successor** (the smallest key in the right subtree), then delete the successor.",
    ],
    when: [
      "Ordered data with inserts and deletes, plus floor/ceiling/range queries.",
      "Problems that say \"BST\": exploit the ordering to skip half the tree.",
      "Real-life equivalents: Java `TreeMap`, C++ `std::map`.",
    ],
    complexity: [
      ["search / insert / delete (balanced)", "O(log n)", "-"],
      ["search / insert / delete (skewed)", "O(n)", "-"],
      ["Inorder traversal", "O(n)", "O(h)"],
    ],
    python: String.raw`class Node:
    def __init__(self, key):
        self.key, self.left, self.right = key, None, None


def insert(root, key):
    if not root:
        return Node(key)
    if key < root.key:
        root.left = insert(root.left, key)
    elif key > root.key:
        root.right = insert(root.right, key)
    return root


def search(root, key):
    while root and root.key != key:
        root = root.left if key < root.key else root.right
    return root is not None


def delete(root, key):
    if not root:
        return None
    if key < root.key:
        root.left = delete(root.left, key)
    elif key > root.key:
        root.right = delete(root.right, key)
    else:
        if not root.left:
            return root.right
        if not root.right:
            return root.left
        succ = root.right                  # smallest in right subtree
        while succ.left:
            succ = succ.left
        root.key = succ.key
        root.right = delete(root.right, succ.key)
    return root


def is_valid_bst(node, lo=float("-inf"), hi=float("inf")):
    if not node:
        return True
    return lo < node.key < hi and is_valid_bst(node.left, lo, node.key) \
        and is_valid_bst(node.right, node.key, hi)


def inorder(root):
    return inorder(root.left) + [root.key] + inorder(root.right) if root else []


root = None
for k in [5, 3, 8, 1, 4, 9]:
    root = insert(root, k)
print(inorder(root), search(root, 4), search(root, 7))  # [1, 3, 4, 5, 8, 9] True False
root = delete(root, 5)
print(inorder(root), is_valid_bst(root))                # [1, 3, 4, 8, 9] True`,
    js: String.raw`class Node {
  constructor(key) { this.key = key; this.left = null; this.right = null; }
}

function insert(root, key) {
  if (!root) return new Node(key);
  if (key < root.key) root.left = insert(root.left, key);
  else if (key > root.key) root.right = insert(root.right, key);
  return root;
}

function search(root, key) {
  while (root && root.key !== key) root = key < root.key ? root.left : root.right;
  return root !== null;
}

function remove(root, key) {
  if (!root) return null;
  if (key < root.key) root.left = remove(root.left, key);
  else if (key > root.key) root.right = remove(root.right, key);
  else {
    if (!root.left) return root.right;
    if (!root.right) return root.left;
    let succ = root.right; // smallest in right subtree
    while (succ.left) succ = succ.left;
    root.key = succ.key;
    root.right = remove(root.right, succ.key);
  }
  return root;
}

function isValidBST(node, lo = -Infinity, hi = Infinity) {
  if (!node) return true;
  return lo < node.key && node.key < hi &&
    isValidBST(node.left, lo, node.key) && isValidBST(node.right, node.key, hi);
}

const inorder = (r) => (r ? [...inorder(r.left), r.key, ...inorder(r.right)] : []);

let root = null;
for (const k of [5, 3, 8, 1, 4, 9]) root = insert(root, k);
console.log(inorder(root), search(root, 4), search(root, 7)); // [1, 3, 4, 5, 8, 9] true false
root = remove(root, 5);
console.log(inorder(root), isValidBST(root));                  // [1, 3, 4, 8, 9] true`,
    pitfalls: [
      "Validating a BST by only comparing a node with its direct children is wrong: pass down a (low, high) range.",
      "Sorted inserts make a skewed tree; mention balancing.",
    ],
    practice: ["binary-search-tree"],
  },
  {
    slug: "disjoint-set",
    title: "Disjoint Set (Union-Find)",
    important: true,
    summary: "Tracks which items are in the same group, merging groups in near O(1).",
    idea: [
      "Union-Find keeps a forest where each group is a tree, identified by its **root**. `parent[x]` points toward the root. Two operations: `find(x)` returns x's root; `union(a, b)` links one root under the other.",
      "Two optimizations make it almost O(1) per operation (inverse Ackermann, α(n) ≤ 4 in practice): **path compression** (during `find`, point every visited node straight at the root) and **union by rank/size** (attach the smaller tree under the bigger one).",
      "`union` returning `False` means a and b were **already connected**. In an undirected graph, that edge closes a **cycle**.",
    ],
    when: [
      "Counting connected components as edges arrive (dynamic connectivity).",
      "Cycle detection in undirected graphs (redundant connection).",
      "Kruskal's minimum spanning tree.",
      "Grouping equivalences: accounts merge, similar strings, equations.",
    ],
    complexity: [
      ["find / union", "O(α(n)) ≈ O(1)", "-"],
      ["Build for n items", "O(n)", "O(n)"],
    ],
    python: String.raw`class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.groups = n

    def find(self, x):
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:          # path compression
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False                       # already connected
        if self.size[ra] < self.size[rb]:      # union by size
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        self.groups -= 1
        return True


d = DSU(5)
d.union(0, 1)
d.union(3, 4)
print(d.groups)                               # 3
print(d.find(0) == d.find(1), d.find(1) == d.find(3))  # True False


def redundant_connection(edges):              # first edge that closes a cycle
    d = DSU(len(edges) + 1)
    for a, b in edges:
        if not d.union(a, b):
            return [a, b]

print(redundant_connection([[1, 2], [1, 3], [2, 3]]))  # [2, 3]`,
    js: String.raw`class DSU {
  constructor(n) {
    this.parent = Array.from({ length: n }, (_, i) => i);
    this.size = new Array(n).fill(1);
    this.groups = n;
  }
  find(x) {
    let root = x;
    while (this.parent[root] !== root) root = this.parent[root];
    while (this.parent[x] !== root) { // path compression
      const next = this.parent[x];
      this.parent[x] = root;
      x = next;
    }
    return root;
  }
  union(a, b) {
    let ra = this.find(a), rb = this.find(b);
    if (ra === rb) return false; // already connected
    if (this.size[ra] < this.size[rb]) [ra, rb] = [rb, ra]; // union by size
    this.parent[rb] = ra;
    this.size[ra] += this.size[rb];
    this.groups--;
    return true;
  }
}

const d = new DSU(5);
d.union(0, 1);
d.union(3, 4);
console.log(d.groups);                                        // 3
console.log(d.find(0) === d.find(1), d.find(1) === d.find(3)); // true false

function redundantConnection(edges) { // first edge that closes a cycle
  const dsu = new DSU(edges.length + 1);
  for (const [a, b] of edges) if (!dsu.union(a, b)) return [a, b];
}
console.log(redundantConnection([[1, 2], [1, 3], [2, 3]])); // [2, 3]`,
    pitfalls: [
      "Compare **roots** (`find(a) == find(b)`), never `parent[a] == parent[b]`.",
      "Union-Find is for undirected connectivity; directed cycles need DFS or topological sort.",
      "If node labels are strings or huge numbers, map them to indices (or use a dict for `parent`).",
    ],
    practice: ["union-find"],
  },
  {
    slug: "trie",
    title: "Trie (Prefix Tree)",
    summary: "A tree of characters: find words and prefixes in O(word length).",
    idea: [
      "A trie stores strings character by character. Each node has up to one child per letter, plus an `end` flag that marks 'a word stops here'. Words that share a prefix share the path.",
      "Inserting or searching a word of length L walks L nodes: **O(L)**, no matter how many words are stored. `startsWith(prefix)` is the same walk without checking `end`.",
      "Tries shine when many queries share prefixes: autocomplete, spell check, and word search on a board, where you prune the DFS the moment the current path isn't a prefix of any word.",
    ],
    when: [
      "Prefix queries: autocomplete, \"how many words start with...\".",
      "Searching many words at once (word search II, word break with a dictionary).",
      "Wildcard matching with `.` (DFS through children).",
      "Bitwise tries for max-XOR problems.",
    ],
    complexity: [
      ["insert / search / startsWith", "O(L)", "-"],
      ["Total memory", "-", "O(total characters)"],
    ],
    python: String.raw`class TrieNode:
    def __init__(self):
        self.children = {}
        self.end = False


class Trie:
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.children.setdefault(ch, TrieNode())
        node.end = True

    def _walk(self, s):
        node = self.root
        for ch in s:
            node = node.children.get(ch)
            if not node:
                return None
        return node

    def search(self, word):
        node = self._walk(word)
        return bool(node and node.end)

    def starts_with(self, prefix):
        return self._walk(prefix) is not None

    def match(self, pattern, node=None, i=0):   # "." matches any letter
        node = node or self.root
        if i == len(pattern):
            return node.end
        if pattern[i] == ".":
            return any(self.match(pattern, c, i + 1) for c in node.children.values())
        nxt = node.children.get(pattern[i])
        return bool(nxt) and self.match(pattern, nxt, i + 1)


t = Trie()
for w in ["apple", "app", "bat"]:
    t.insert(w)
print(t.search("app"), t.search("ap"), t.starts_with("ap"))  # True False True
print(t.match("b.t"), t.match("a..le"), t.match("b.."))     # True True True`,
    js: String.raw`class TrieNode {
  constructor() { this.children = new Map(); this.end = false; }
}

class Trie {
  constructor() { this.root = new TrieNode(); }
  insert(word) {
    let node = this.root;
    for (const ch of word) {
      if (!node.children.has(ch)) node.children.set(ch, new TrieNode());
      node = node.children.get(ch);
    }
    node.end = true;
  }
  walk(s) {
    let node = this.root;
    for (const ch of s) {
      node = node.children.get(ch);
      if (!node) return null;
    }
    return node;
  }
  search(word) { const n = this.walk(word); return !!n && n.end; }
  startsWith(prefix) { return this.walk(prefix) !== null; }
  match(pattern, node = this.root, i = 0) { // "." matches any letter
    if (i === pattern.length) return node.end;
    if (pattern[i] === ".") {
      for (const child of node.children.values()) if (this.match(pattern, child, i + 1)) return true;
      return false;
    }
    const next = node.children.get(pattern[i]);
    return !!next && this.match(pattern, next, i + 1);
  }
}

const t = new Trie();
for (const w of ["apple", "app", "bat"]) t.insert(w);
console.log(t.search("app"), t.search("ap"), t.startsWith("ap")); // true false true
console.log(t.match("b.t"), t.match("a..le"), t.match("b.."));   // true true true`,
    pitfalls: [
      "`search` must check the `end` flag: \"ap\" is a prefix, not a word.",
      "For lowercase-only input a fixed array of 26 children is faster than a map.",
    ],
    practice: ["trie"],
  },
  {
    slug: "skip-list",
    title: "Skip List",
    summary: "A sorted linked list with express lanes: O(log n) search, no rotations.",
    idea: [
      "Searching a sorted linked list is O(n) because you can't jump. A skip list adds **levels**: level 0 is the full sorted list, and each higher level contains a random subset (about half) of the level below, like express trains that skip stations.",
      "To search, start at the top-left. Move right while the next key is smaller than the target, then drop down a level. You expect about 2 moves per level and log n levels, so **O(log n) on average**.",
      "On insert, flip a coin to decide the new node's height (keep going up while heads). Randomness keeps it balanced **without rotations**, which is why Redis uses skip lists for sorted sets.",
    ],
    when: [
      "An ordered map/set when you can't use a balanced tree (or want simpler code).",
      "Concurrent sorted structures (lock-free skip lists are easier than lock-free trees).",
      "Rare in interviews; one problem asks you to design one.",
    ],
    complexity: [
      ["search / insert / delete", "O(log n) expected", "-"],
      ["Worst case (unlucky coins)", "O(n)", "-"],
      ["Memory", "-", "O(n) expected"],
    ],
    python: String.raw`import random


class Node:
    def __init__(self, val, level):
        self.val = val
        self.next = [None] * level


class SkipList:
    MAX = 16

    def __init__(self):
        self.head = Node(float("-inf"), self.MAX)
        self.level = 1

    def _random_level(self):
        lvl = 1
        while lvl < self.MAX and random.random() < 0.5:
            lvl += 1
        return lvl

    def _predecessors(self, target):
        update, cur = [self.head] * self.MAX, self.head
        for i in range(self.level - 1, -1, -1):        # top lane down
            while cur.next[i] and cur.next[i].val < target:
                cur = cur.next[i]
            update[i] = cur
        return update

    def search(self, target):
        nxt = self._predecessors(target)[0].next[0]
        return nxt is not None and nxt.val == target

    def add(self, num):
        update = self._predecessors(num)
        lvl = self._random_level()
        self.level = max(self.level, lvl)
        node = Node(num, lvl)
        for i in range(lvl):
            node.next[i] = update[i].next[i]
            update[i].next[i] = node

    def erase(self, num):
        update = self._predecessors(num)
        node = update[0].next[0]
        if not node or node.val != num:
            return False
        for i in range(len(node.next)):
            update[i].next[i] = node.next[i]
        return True


s = SkipList()
for x in [3, 1, 7, 5]:
    s.add(x)
print(s.search(5), s.search(4))   # True False
print(s.erase(5), s.search(5))    # True False`,
    js: String.raw`class SkipNode {
  constructor(val, level) { this.val = val; this.next = new Array(level).fill(null); }
}

class SkipList {
  constructor() {
    this.MAX = 16;
    this.head = new SkipNode(-Infinity, this.MAX);
    this.level = 1;
  }
  randomLevel() {
    let lvl = 1;
    while (lvl < this.MAX && Math.random() < 0.5) lvl++;
    return lvl;
  }
  predecessors(target) {
    const update = new Array(this.MAX).fill(this.head);
    let cur = this.head;
    for (let i = this.level - 1; i >= 0; i--) { // top lane down
      while (cur.next[i] && cur.next[i].val < target) cur = cur.next[i];
      update[i] = cur;
    }
    return update;
  }
  search(target) {
    const next = this.predecessors(target)[0].next[0];
    return next !== null && next.val === target;
  }
  add(num) {
    const update = this.predecessors(num);
    const lvl = this.randomLevel();
    this.level = Math.max(this.level, lvl);
    const node = new SkipNode(num, lvl);
    for (let i = 0; i < lvl; i++) {
      node.next[i] = update[i].next[i];
      update[i].next[i] = node;
    }
  }
  erase(num) {
    const update = this.predecessors(num);
    const node = update[0].next[0];
    if (!node || node.val !== num) return false;
    for (let i = 0; i < node.next.length; i++) update[i].next[i] = node.next[i];
    return true;
  }
}

const s = new SkipList();
for (const x of [3, 1, 7, 5]) s.add(x);
console.log(s.search(5), s.search(4)); // true false
console.log(s.erase(5), s.search(5));  // true false`,
    pitfalls: [
      "Collect the predecessor at **every** level before inserting or erasing.",
      "Cap the height (16–32 levels is plenty for millions of items).",
    ],
  },
];
