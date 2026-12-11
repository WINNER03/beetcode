"""Java and C++ support for scripts/beet.py.

Generates LeetCode-style starters and the hidden harness for Java (Judge0: OpenJDK 13) and
C++ (Judge0: GCC 9.2, compiled with -std=c++17). Keep generated code compatible with both.

Program layout (same as Python/JS): PRELUDE + problem prelude + user code + HELPERS + harness.
 - Java: the prelude is a single line of imports. User `import` lines are hoisted onto that same
   line (so line numbers do not move) and a top-level `public class` is made package-private,
   because Judge0 compiles everything as Main.java. Helper classes live after the user's code.
 - C++: the prelude holds the includes and the ListNode/TreeNode structs (C++ needs them first).

Problem headers used here (all optional):
    java-lists: return, wordList   Java uses List<...> instead of an array for these
Sections: prelude.java, starter.java, harness.java (and .cpp). A harness section is the body of
main(); `__args` holds the parsed JSON arguments (List<Object> in Java, __J in C++).
"""
import re

LANGS = ("java", "cpp")

# ----------------------------------------------------------------------------
# Java
# ----------------------------------------------------------------------------
JAVA_PRELUDE = "import java.util.*; import java.util.function.*; import java.util.stream.*; import java.math.*;\n"

JAVA_HELPERS = r'''
// ---- Beetcode harness ----
class ListNode { int val; ListNode next; ListNode() {} ListNode(int val) { this.val = val; } ListNode(int val, ListNode next) { this.val = val; this.next = next; } }
class TreeNode { int val; TreeNode left; TreeNode right; TreeNode() {} TreeNode(int val) { this.val = val; } TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; } }
@SuppressWarnings("unchecked")
class __B {
    static String src; static int pos;
    static List<Object> read() throws Exception {
        java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream(); byte[] buf = new byte[65536]; int n;
        while ((n = System.in.read(buf)) > 0) b.write(buf, 0, n);
        src = new String(b.toByteArray(), "UTF-8"); pos = 0; return (List<Object>) val();
    }
    static void ws() { while (pos < src.length() && Character.isWhitespace(src.charAt(pos))) pos++; }
    static Object val() {
        ws(); char c = src.charAt(pos);
        if (c == '[') {
            pos++; List<Object> a = new ArrayList<>(); ws();
            if (src.charAt(pos) == ']') { pos++; return a; }
            while (true) { a.add(val()); ws(); if (src.charAt(pos++) == ']') return a; }
        }
        if (c == '"') {
            pos++; StringBuilder sb = new StringBuilder();
            while (true) {
                char d = src.charAt(pos++);
                if (d == '"') return sb.toString();
                if (d != '\\') { sb.append(d); continue; }
                char e = src.charAt(pos++);
                if (e == 'n') sb.append('\n'); else if (e == 't') sb.append('\t'); else if (e == 'r') sb.append('\r');
                else if (e == 'b') sb.append('\b'); else if (e == 'f') sb.append('\f');
                else if (e == 'u') { sb.append((char) Integer.parseInt(src.substring(pos, pos + 4), 16)); pos += 4; }
                else sb.append(e);
            }
        }
        if (src.startsWith("true", pos)) { pos += 4; return Boolean.TRUE; }
        if (src.startsWith("false", pos)) { pos += 5; return Boolean.FALSE; }
        if (src.startsWith("null", pos)) { pos += 4; return null; }
        int st = pos; while (pos < src.length() && "+-0123456789.eE".indexOf(src.charAt(pos)) >= 0) pos++;
        String num = src.substring(st, pos);
        if (num.indexOf('.') >= 0 || num.indexOf('e') >= 0 || num.indexOf('E') >= 0) return Double.parseDouble(num);
        return Long.parseLong(num);
    }
    static List<Object> L(Object o) { return (List<Object>) o; }
    static int i(Object o) { return ((Number) o).intValue(); }
    static long l(Object o) { return ((Number) o).longValue(); }
    static double d(Object o) { return ((Number) o).doubleValue(); }
    static boolean b(Object o) { return (Boolean) o; }
    static String s(Object o) { return (String) o; }
    static char c(Object o) { return ((String) o).charAt(0); }
    static int[] ia(Object o) { List<Object> a = L(o); int[] r = new int[a.size()]; for (int k = 0; k < r.length; k++) r[k] = i(a.get(k)); return r; }
    static double[] da(Object o) { List<Object> a = L(o); double[] r = new double[a.size()]; for (int k = 0; k < r.length; k++) r[k] = d(a.get(k)); return r; }
    static int[][] iaa(Object o) { List<Object> a = L(o); int[][] r = new int[a.size()][]; for (int k = 0; k < r.length; k++) r[k] = ia(a.get(k)); return r; }
    static String[] sa(Object o) { List<Object> a = L(o); String[] r = new String[a.size()]; for (int k = 0; k < r.length; k++) r[k] = s(a.get(k)); return r; }
    static char[] ca(Object o) { List<Object> a = L(o); char[] r = new char[a.size()]; for (int k = 0; k < r.length; k++) r[k] = c(a.get(k)); return r; }
    static char[][] caa(Object o) { List<Object> a = L(o); char[][] r = new char[a.size()][]; for (int k = 0; k < r.length; k++) r[k] = ca(a.get(k)); return r; }
    static List<Integer> il(Object o) { List<Integer> r = new ArrayList<>(); for (Object x : L(o)) r.add(i(x)); return r; }
    static List<List<Integer>> ill(Object o) { List<List<Integer>> r = new ArrayList<>(); for (Object x : L(o)) r.add(il(x)); return r; }
    static List<String> sl(Object o) { List<String> r = new ArrayList<>(); for (Object x : L(o)) r.add(s(x)); return r; }
    static List<List<String>> sll(Object o) { List<List<String>> r = new ArrayList<>(); for (Object x : L(o)) r.add(sl(x)); return r; }
    static ListNode list(Object o) { ListNode h = new ListNode(), t = h; for (Object x : L(o)) { t.next = new ListNode(i(x)); t = t.next; } return h.next; }
    static ListNode[] lists(Object o) { List<Object> a = L(o); ListNode[] r = new ListNode[a.size()]; for (int k = 0; k < r.length; k++) r[k] = list(a.get(k)); return r; }
    static TreeNode tree(Object o) {
        List<Object> a = L(o); if (a.isEmpty() || a.get(0) == null) return null;
        TreeNode root = new TreeNode(i(a.get(0))); ArrayDeque<TreeNode> q = new ArrayDeque<>(); q.add(root); int k = 1;
        while (!q.isEmpty() && k < a.size()) {
            TreeNode n = q.poll();
            if (k < a.size() && a.get(k) != null) { n.left = new TreeNode(i(a.get(k))); q.add(n.left); } k++;
            if (k < a.size() && a.get(k) != null) { n.right = new TreeNode(i(a.get(k))); q.add(n.right); } k++;
        }
        return root;
    }
    static TreeNode find(TreeNode r, int v) {
        ArrayList<TreeNode> st = new ArrayList<>(); st.add(r);
        while (!st.isEmpty()) { TreeNode n = st.remove(st.size() - 1); if (n == null) continue; if (n.val == v) return n; st.add(n.left); st.add(n.right); }
        return null;
    }
    static List<Object> fromList(ListNode h) { List<Object> out = new ArrayList<>(); while (h != null && out.size() < 100000) { out.add(h.val); h = h.next; } return out; }
    static List<Object> fromTree(TreeNode r) {
        List<Object> out = new ArrayList<>(); ArrayList<TreeNode> q = new ArrayList<>(); q.add(r); int qi = 0;
        while (qi < q.size() && out.size() < 100000) { TreeNode n = q.get(qi++); if (n == null) { out.add(null); continue; } out.add(n.val); q.add(n.left); q.add(n.right); }
        while (!out.isEmpty() && out.get(out.size() - 1) == null) out.remove(out.size() - 1);
        return out;
    }
    static void str(String s, StringBuilder sb) {
        sb.append('"');
        for (int k = 0; k < s.length(); k++) {
            char ch = s.charAt(k);
            if (ch == '"') sb.append("\\\""); else if (ch == '\\') sb.append("\\\\");
            else if (ch < 0x20 || ch > 0x7e) sb.append(String.format("\\u%04x", (int) ch)); else sb.append(ch);
        }
        sb.append('"');
    }
    static void json(Object x, StringBuilder sb) {
        if (x == null) { sb.append("null"); return; }
        if (x instanceof String) { str((String) x, sb); return; }
        if (x instanceof Character) { str(String.valueOf(x), sb); return; }
        if (x instanceof Double || x instanceof Float) { double v = ((Number) x).doubleValue(); sb.append(Double.isNaN(v) || Double.isInfinite(v) ? "null" : Double.toString(v)); return; }
        if (x instanceof Number || x instanceof Boolean) { sb.append(x.toString()); return; }
        if (x instanceof ListNode) { json(fromList((ListNode) x), sb); return; }
        if (x instanceof TreeNode) { json(fromTree((TreeNode) x), sb); return; }
        List<Object> items = new ArrayList<>();
        if (x instanceof int[]) for (int v : (int[]) x) items.add(v);
        else if (x instanceof long[]) for (long v : (long[]) x) items.add(v);
        else if (x instanceof double[]) for (double v : (double[]) x) items.add(v);
        else if (x instanceof boolean[]) for (boolean v : (boolean[]) x) items.add(v);
        else if (x instanceof char[]) for (char v : (char[]) x) items.add(v);
        else if (x instanceof Object[]) items.addAll(Arrays.asList((Object[]) x));
        else if (x instanceof Iterable) for (Object v : (Iterable<Object>) x) items.add(v);
        else { str(x.toString(), sb); return; }
        sb.append('[');
        for (int k = 0; k < items.size(); k++) { if (k > 0) sb.append(','); json(items.get(k), sb); }
        sb.append(']');
    }
    static void print(Object x) { StringBuilder sb = new StringBuilder(); json(x, sb); System.out.flush(); System.out.print("\n@@BEET_RESULT@@\n" + sb + "\n"); System.out.flush(); }
}
'''

JAVA_IMPORT_RE = re.compile(r"^[ \t]*import[ \t]+(?:static[ \t]+)?[\w.]+(?:\.\*)?[ \t]*;[ \t]*$", re.M)
JAVA_PUBLIC_CLASS_RE = re.compile(r"^public[ \t]+((?:final[ \t]+|abstract[ \t]+)*class[ \t])", re.M)


def java_prepare(code):
    """(hoisted import line, user code). Mirrors prepareJava() in the run-code edge function."""
    imports = [m.group(0).strip() for m in JAVA_IMPORT_RE.finditer(code)]
    code = JAVA_IMPORT_RE.sub("", code)
    code = JAVA_PUBLIC_CLASS_RE.sub(r"\1", code)
    return " ".join(imports), code


# ----------------------------------------------------------------------------
# C++
# ----------------------------------------------------------------------------
CPP_PRELUDE = """#include <bits/stdc++.h>
using namespace std;
struct ListNode { int val; ListNode *next; ListNode() : val(0), next(nullptr) {} ListNode(int x) : val(x), next(nullptr) {} ListNode(int x, ListNode *next) : val(x), next(next) {} };
struct TreeNode { int val; TreeNode *left; TreeNode *right; TreeNode() : val(0), left(nullptr), right(nullptr) {} TreeNode(int x) : val(x), left(nullptr), right(nullptr) {} TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {} };
"""

CPP_HELPERS = r'''
// ---- Beetcode harness ----
struct __J { int t = 0; bool b = false; double d = 0; long long i = 0; string s; vector<__J> a; };  // t: 0 null, 1 bool, 2 number, 3 string, 4 array
static void __ws(const string& s, size_t& p) { while (p < s.size() && isspace((unsigned char)s[p])) p++; }
static __J __val(const string& s, size_t& p) {
    __ws(s, p); __J j;
    if (p >= s.size()) return j;
    char c = s[p];
    if (c == '[') {
        j.t = 4; p++; __ws(s, p);
        if (p < s.size() && s[p] == ']') { p++; return j; }
        while (p < s.size()) { j.a.push_back(__val(s, p)); __ws(s, p); if (p >= s.size() || s[p++] == ']') break; }
        return j;
    }
    if (c == '"') {
        j.t = 3; p++;
        while (p < s.size() && s[p] != '"') {
            char d = s[p++];
            if (d != '\\' || p >= s.size()) { j.s += d; continue; }
            char e = s[p++];
            if (e == 'n') j.s += '\n'; else if (e == 't') j.s += '\t'; else if (e == 'r') j.s += '\r';
            else if (e == 'b') j.s += '\b'; else if (e == 'f') j.s += '\f';
            else if (e == 'u') {
                unsigned cp = (unsigned)strtoul(s.substr(p, 4).c_str(), nullptr, 16); p += 4;
                if (cp < 0x80) j.s += (char)cp;
                else if (cp < 0x800) { j.s += (char)(0xC0 | (cp >> 6)); j.s += (char)(0x80 | (cp & 0x3F)); }
                else { j.s += (char)(0xE0 | (cp >> 12)); j.s += (char)(0x80 | ((cp >> 6) & 0x3F)); j.s += (char)(0x80 | (cp & 0x3F)); }
            } else j.s += e;
        }
        p++; return j;
    }
    if (s.compare(p, 4, "true") == 0) { j.t = 1; j.b = true; p += 4; return j; }
    if (s.compare(p, 5, "false") == 0) { j.t = 1; p += 5; return j; }
    if (s.compare(p, 4, "null") == 0) { p += 4; return j; }
    size_t st = p; while (p < s.size() && strchr("+-0123456789.eE", s[p])) p++;
    string n = s.substr(st, p - st); j.t = 2; j.d = strtod(n.c_str(), nullptr);
    j.i = n.find_first_of(".eE") == string::npos ? strtoll(n.c_str(), nullptr, 10) : (long long)j.d;
    return j;
}
static __J __read() { string in((istreambuf_iterator<char>(cin)), istreambuf_iterator<char>()); size_t p = 0; return __val(in, p); }
template<class T> struct __C;
template<> struct __C<int> { static int go(const __J& j) { return (int)j.i; } };
template<> struct __C<long long> { static long long go(const __J& j) { return j.i; } };
template<> struct __C<double> { static double go(const __J& j) { return j.d; } };
template<> struct __C<bool> { static bool go(const __J& j) { return j.b; } };
template<> struct __C<string> { static string go(const __J& j) { return j.s; } };
template<> struct __C<char> { static char go(const __J& j) { return j.s.empty() ? '\0' : j.s[0]; } };
template<class T> struct __C<vector<T>> { static vector<T> go(const __J& j) { vector<T> v; for (const auto& x : j.a) v.push_back(__C<T>::go(x)); return v; } };
template<> struct __C<ListNode*> { static ListNode* go(const __J& j) { ListNode h; ListNode* t = &h; for (const auto& x : j.a) { t->next = new ListNode((int)x.i); t = t->next; } return h.next; } };
template<> struct __C<TreeNode*> { static TreeNode* go(const __J& j) {
    const vector<__J>& a = j.a; if (a.empty() || a[0].t == 0) return nullptr;
    TreeNode* root = new TreeNode((int)a[0].i); deque<TreeNode*> q{root}; size_t i = 1;
    while (!q.empty() && i < a.size()) {
        TreeNode* n = q.front(); q.pop_front();
        if (i < a.size() && a[i].t) { n->left = new TreeNode((int)a[i].i); q.push_back(n->left); } i++;
        if (i < a.size() && a[i].t) { n->right = new TreeNode((int)a[i].i); q.push_back(n->right); } i++;
    }
    return root;
} };
static TreeNode* __find(TreeNode* r, int v) {
    vector<TreeNode*> st{r};
    while (!st.empty()) { TreeNode* n = st.back(); st.pop_back(); if (!n) continue; if (n->val == v) return n; st.push_back(n->left); st.push_back(n->right); }
    return nullptr;
}
static void __js(string& o, int x) { o += to_string(x); }
static void __js(string& o, long x) { o += to_string(x); }
static void __js(string& o, long long x) { o += to_string(x); }
static void __js(string& o, unsigned x) { o += to_string(x); }
static void __js(string& o, unsigned long x) { o += to_string(x); }
static void __js(string& o, unsigned long long x) { o += to_string(x); }
static void __js(string& o, double x) { if (std::isnan(x) || std::isinf(x)) { o += "null"; return; } char b[64]; snprintf(b, sizeof b, "%.17g", x); o += b; }
static void __js(string& o, float x) { __js(o, (double)x); }
static void __js(string& o, bool x) { o += x ? "true" : "false"; }
static void __js(string& o, const string& s) {
    o += '"';
    for (unsigned char ch : s) {
        if (ch == '"') o += "\\\""; else if (ch == '\\') o += "\\\\";
        else if (ch < 0x20) { char b[8]; snprintf(b, sizeof b, "\\u%04x", ch); o += b; } else o += (char)ch;
    }
    o += '"';
}
static void __js(string& o, const char* s) { __js(o, string(s ? s : "")); }
static void __js(string& o, char c) { __js(o, string(1, c)); }
static void __js(string& o, ListNode* h) { o += '['; int k = 0; while (h && k < 100000) { if (k++) o += ','; __js(o, h->val); h = h->next; } o += ']'; }
static void __js(string& o, TreeNode* r) {
    vector<string> out; vector<TreeNode*> q{r}; size_t qi = 0;
    while (qi < q.size() && out.size() < 100000) { TreeNode* n = q[qi++]; if (!n) { out.push_back("null"); continue; } out.push_back(to_string(n->val)); q.push_back(n->left); q.push_back(n->right); }
    while (!out.empty() && out.back() == "null") out.pop_back();
    o += '['; for (size_t k = 0; k < out.size(); k++) { if (k) o += ','; o += out[k]; } o += ']';
}
template<class T> static void __js(string& o, const vector<T>& v) { o += '['; bool first = true; for (const auto& x : v) { if (!first) o += ','; first = false; __js(o, x); } o += ']'; }
template<class T> static string __json(const T& x) { string o; __js(o, x); return o; }
static void __print_raw(const string& o) { cout << flush; fflush(stdout); cout << "\n@@BEET_RESULT@@\n" << o << "\n" << flush; }
template<class T> static void __print(const T& x) { __print_raw(__json(x)); }
'''

# ----------------------------------------------------------------------------
# Types
# ----------------------------------------------------------------------------
BOARD_NAMES = ("board", "grid")


def java_lists(p):
    return {x.strip() for x in p.get("java-lists", "").split(",") if x.strip()}


def java_type(t, name, p):
    """name is the parameter name, or 'return'."""
    as_list = name in java_lists(p)
    if t == "str[][]":
        return "char[][]" if name in BOARD_NAMES else "List<List<String>>"
    return {
        "int": "int", "float": "double", "bool": "boolean", "str": "String", "void": "void",
        "int[]": "List<Integer>" if as_list else "int[]",
        "int[][]": "List<List<Integer>>" if as_list else "int[][]",
        "str[]": "List<String>" if as_list else "String[]",
        "float[]": "double[]", "ListNode": "ListNode", "TreeNode": "TreeNode", "TreeRef": "TreeNode",
        "ListNode[]": "ListNode[]",
    }[t]


JAVA_CONV = {
    "int": "__B.i", "double": "__B.d", "boolean": "__B.b", "String": "__B.s", "int[]": "__B.ia",
    "double[]": "__B.da", "int[][]": "__B.iaa", "String[]": "__B.sa", "char[][]": "__B.caa",
    "List<Integer>": "__B.il", "List<List<Integer>>": "__B.ill", "List<String>": "__B.sl",
    "List<List<String>>": "__B.sll", "ListNode": "__B.list", "TreeNode": "__B.tree", "ListNode[]": "__B.lists",
}

JAVA_DEFAULT = {"int": "0", "double": "0.0", "boolean": "false", "void": None}


def cpp_type(t, name):
    if t == "str[][]":
        return "vector<vector<char>>" if name in BOARD_NAMES else "vector<vector<string>>"
    return {
        "int": "int", "float": "double", "bool": "bool", "str": "string", "void": "void",
        "int[]": "vector<int>", "int[][]": "vector<vector<int>>", "str[]": "vector<string>",
        "float[]": "vector<double>", "ListNode": "ListNode*", "TreeNode": "TreeNode*", "TreeRef": "TreeNode*",
        "ListNode[]": "vector<ListNode*>",
    }[t]


def cpp_param(t, name):
    ct = cpp_type(t, name)
    return ("%s& %s" if ct.startswith("vector") else "%s %s") % (ct, name)


# ----------------------------------------------------------------------------
# Starters
# ----------------------------------------------------------------------------
JAVA_LIST_DOC = """/**
 * Definition for singly-linked list.
 * public class ListNode {
 *     int val;
 *     ListNode next;
 *     ListNode() {}
 *     ListNode(int val) { this.val = val; }
 *     ListNode(int val, ListNode next) { this.val = val; this.next = next; }
 * }
 */
"""
JAVA_TREE_DOC = """/**
 * Definition for a binary tree node.
 * public class TreeNode {
 *     int val;
 *     TreeNode left;
 *     TreeNode right;
 *     TreeNode() {}
 *     TreeNode(int val) { this.val = val; }
 *     TreeNode(int val, TreeNode left, TreeNode right) {
 *         this.val = val;
 *         this.left = left;
 *         this.right = right;
 *     }
 * }
 */
"""
CPP_LIST_DOC = """/**
 * Definition for singly-linked list.
 * struct ListNode {
 *     int val;
 *     ListNode *next;
 *     ListNode() : val(0), next(nullptr) {}
 *     ListNode(int x) : val(x), next(nullptr) {}
 *     ListNode(int x, ListNode *next) : val(x), next(next) {}
 * };
 */
"""
CPP_TREE_DOC = """/**
 * Definition for a binary tree node.
 * struct TreeNode {
 *     int val;
 *     TreeNode *left;
 *     TreeNode *right;
 *     TreeNode() : val(0), left(nullptr), right(nullptr) {}
 *     TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
 *     TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
 * };
 */
"""


def _docs(types, lang):
    out = ""
    if any(t.startswith("ListNode") for t in types):
        out += JAVA_LIST_DOC if lang == "java" else CPP_LIST_DOC
    if any(t in ("TreeNode", "TreeRef") for t in types):
        out += JAVA_TREE_DOC if lang == "java" else CPP_TREE_DOC
    return out


def _java_body(jt, stub):
    if not stub or jt == "void":
        return "        \n"
    return "        return %s;\n" % JAVA_DEFAULT.get(jt, "null")


def gen_starter(p, lang, parse_sig, parse_method, stub=False):
    """LeetCode-style starter. stub=True adds a default return so it compiles (verification only)."""
    if "starter." + lang in p["sections"]:
        if stub:
            return None
        return p["sections"]["starter." + lang] + "\n"
    java = lang == "java"
    if "design" in p:
        cls = p["design"]
        methods = [parse_method(m) for m in p["methods"]]
        if java:
            parts = []
            for name, params, ret in methods:
                args = ", ".join("%s %s" % (java_type(t, n, p), n) for n, t in params)
                if name == cls:
                    parts.append("    public %s(%s) {\n        \n    }\n" % (cls, args))
                else:
                    jt = java_type(ret, "return", p)
                    parts.append("    public %s %s(%s) {\n%s    }\n" % (jt, name, args, _java_body(jt, stub)))
            return "class %s {\n\n%s}\n" % (cls, "    \n".join(parts))
        parts = []
        for name, params, ret in methods:
            args = ", ".join(cpp_param(t, n) for n, t in params)
            if name == cls:
                parts.append("    %s(%s) {\n        \n    }\n" % (cls, args))
            else:
                body = "        return {};\n" if stub and ret != "void" else "        \n"
                parts.append("    %s %s(%s) {\n%s    }\n" % (cpp_type(ret, "return"), name, args, body))
        return "class %s {\npublic:\n%s};\n" % (cls, "    \n".join(parts))
    name, params, ret, _ = parse_sig(p["sig"])
    docs = _docs([t for _, t in params] + [ret], lang)
    if java:
        jt = java_type(ret, "return", p)
        args = ", ".join("%s %s" % (java_type(t, n, p), n) for n, t in params)
        return docs + "class Solution {\n    public %s %s(%s) {\n%s    }\n}\n" % (jt, name, args, _java_body(jt, stub))
    args = ", ".join(cpp_param(t, n) for n, t in params)
    body = "        return {};\n" if stub and ret != "void" else "        \n"
    return docs + "class Solution {\npublic:\n    %s %s(%s) {\n%s    }\n};\n" % (cpp_type(ret, "return"), name, args, body)


# ----------------------------------------------------------------------------
# Harnesses
# ----------------------------------------------------------------------------
def _wrap(lang, body):
    body = "\n".join(("        " if lang == "java" else "    ") + l if l.strip() else l for l in body.rstrip().split("\n"))
    if lang == "java":
        return ("public class Main {\n    @SuppressWarnings(\"unchecked\")\n"
                "    public static void main(String[] __argv) throws Exception {\n"
                "        List<Object> __args = __B.read();\n%s\n    }\n}\n" % body)
    return "int main() {\n    __J __args = __read();\n%s\n    return 0;\n}\n" % body


def _java_arg(t, n, p, src, tree_arg):
    if t == "TreeRef":
        return "TreeNode", "__B.find(%s, __B.i(%s))" % (tree_arg, src)
    jt = java_type(t, n, p)
    return jt, "%s(%s)" % (JAVA_CONV[jt], src)


def _cpp_arg(t, n, src, tree_arg):
    if t == "TreeRef":
        return "TreeNode*", "__find(%s, (int)%s.i)" % (tree_arg, src)
    ct = cpp_type(t, n)
    return ct, "__C<%s>::go(%s)" % (ct, src)


def gen_harness(p, lang, parse_sig, parse_method):
    if "harness." + lang in p["sections"]:
        return _wrap(lang, p["sections"]["harness." + lang])
    java = lang == "java"
    lines = []
    if "design" in p:
        cls = p["design"]
        methods = {m[0]: m for m in (parse_method(x) for x in p["methods"])}
        ctor = methods.pop(cls)
        if java:
            lines.append("List<Object> __ops = __B.L(__args.get(0)), __vals = __B.L(__args.get(1));")
            cargs = []
            for k, (n, t) in enumerate(ctor[1]):
                jt, e = _java_arg(t, n, p, "__B.L(__vals.get(0)).get(%d)" % k, None)
                lines.append("%s __c%d = %s;" % (jt, k, e))
                cargs.append("__c%d" % k)
            lines.append("%s __obj = new %s(%s);" % (cls, cls, ", ".join(cargs)))
            lines.append("List<Object> __out = new ArrayList<>(); __out.add(null);")
            lines.append("for (int __i = 1; __i < __ops.size(); __i++) {")
            lines.append("    List<Object> __v = __B.L(__vals.get(__i));")
            lines.append("    switch (__B.s(__ops.get(__i))) {")
            for name, params, ret in methods.values():
                decl, args = [], []
                for k, (n, t) in enumerate(params):
                    jt, e = _java_arg(t, n, p, "__v.get(%d)" % k, None)
                    decl.append("%s __m%d = %s; " % (jt, k, e))
                    args.append("__m%d" % k)
                call = "__obj.%s(%s)" % (name, ", ".join(args))
                act = "%s; __out.add(null);" % call if ret == "void" else "__out.add(%s);" % call
                lines.append("        case \"%s\": { %s%s break; }" % (name, "".join(decl), act))
            lines.append("        default: throw new RuntimeException(\"unknown operation\");")
            lines.append("    }")
            lines.append("}")
            lines.append("__B.print(__out);")
            return _wrap(lang, "\n".join(lines))
        lines.append("const vector<__J>& __ops = __args.a[0].a; const vector<__J>& __vals = __args.a[1].a;")
        cargs = []
        for k, (n, t) in enumerate(ctor[1]):
            ct, e = _cpp_arg(t, n, "__vals[0].a[%d]" % k, None)
            lines.append("%s __c%d = %s;" % (ct, k, e))
            cargs.append("__c%d" % k)
        lines.append("%s* __obj = new %s(%s);" % (cls, cls, ", ".join(cargs)))
        lines.append("vector<string> __out{\"null\"};")
        lines.append("for (size_t __i = 1; __i < __ops.size(); __i++) {")
        lines.append("    const string& __op = __ops[__i].s; const vector<__J>& __v = __vals[__i].a;")
        first = True
        for name, params, ret in methods.values():
            decl, args = [], []
            for k, (n, t) in enumerate(params):
                ct, e = _cpp_arg(t, n, "__v[%d]" % k, None)
                decl.append("%s __m%d = %s; " % (ct, k, e))
                args.append("__m%d" % k)
            call = "__obj->%s(%s)" % (name, ", ".join(args))
            act = "%s; __out.push_back(\"null\");" % call if ret == "void" else "__out.push_back(__json(%s));" % call
            lines.append("    %sif (__op == \"%s\") { %s%s }" % ("" if first else "else ", name, "".join(decl), act))
            first = False
        lines.append("}")
        lines.append("string __o = \"[\"; for (size_t __i = 0; __i < __out.size(); __i++) { if (__i) __o += ','; __o += __out[__i]; } __o += ']';")
        lines.append("__print_raw(__o);")
        return _wrap(lang, "\n".join(lines))

    name, params, ret, out = parse_sig(p["sig"])
    tree_arg, names = None, []
    for k, (n, t) in enumerate(params):
        if java:
            jt, e = _java_arg(t, n, p, "__args.get(%d)" % k, tree_arg)
        else:
            jt, e = _cpp_arg(t, n, "__args.a[%d]" % k, tree_arg)
        lines.append("%s __a%d = %s;" % (jt, k, e))
        if t == "TreeNode" and tree_arg is None:
            tree_arg = "__a%d" % k
        names.append("__a%d" % k)
    call = ("new Solution().%s(%s)" if java else "__sol.%s(%s)") % (name, ", ".join(names))
    if not java:
        lines.append("Solution __sol;")
    rt = (java_type(ret, "return", p) if java else cpp_type(ret, "return"))
    pr = "__B.print(%s);" if java else "__print(%s);"
    if ret == "void":
        lines.append(call + ";")
    else:
        lines.append("%s __res = %s;" % (rt, call))
    if out and out.startswith("@prefix"):
        k = int(out[7:])
        if java:
            lines.append(pr % ("Arrays.copyOf(__a%d, Math.max(0, Math.min(__res, __a%d.length)))" % (k, k)))
        else:
            lines.append(pr % ("vector<int>(__a%d.begin(), __a%d.begin() + max(0, min(__res, (int)__a%d.size())))" % (k, k, k)))
    elif out:
        lines.append(pr % ("__a%d" % int(out[1:])))
    elif ret == "TreeRef":
        if java:
            lines.append("if (__res == null) __B.print(null); else __B.print(__res.val);")
        else:
            lines.append("if (__res == nullptr) __print_raw(\"null\"); else __print(__res->val);")
    elif java and ret == "ListNode":
        lines.append(pr % "__B.fromList(__res)")
    elif java and ret == "TreeNode":
        lines.append(pr % "__B.fromTree(__res)")
    else:
        lines.append(pr % "__res")
    return _wrap(lang, "\n".join(lines))


def assemble(p, lang, user_code, harness):
    pre = p["sections"].get("prelude." + lang, "")
    pre = pre + "\n" if pre else ""
    if lang == "java":
        imports, code = java_prepare(user_code)
        head = JAVA_PRELUDE.rstrip("\n") + (" " + imports if imports else "") + "\n"
        return head + pre + code + "\n" + JAVA_HELPERS + harness
    return CPP_PRELUDE + pre + user_code + "\n" + CPP_HELPERS + harness
