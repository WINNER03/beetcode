// Visual debugger: Python code that records every step of the user's code (Python 3.8).
//
// It is inserted between the runtime helpers and the harness, so the user's functions are
// already defined when tracing starts. sys.settrace follows only frames whose code lies in the
// user's lines (lo..hi of the assembled file); comprehensions and lambdas are skipped to keep the
// timeline readable. Each step records the line, the call stack with every local variable, the
// return value or exception, and how much the user had printed so far. Objects (lists, dicts,
// sets, ListNode, TreeNode, user classes) go into a heap keyed by a stable id; a step only carries
// the heap entries that changed since the previous step.
//
// After the run (or when MAX_STEPS / MAX_BYTES is reached) it prints
//   "\n@@BEET_TRACE@@\n" + {"truncated": bool, "steps": [...]}
// after the harness output. Step format, all line numbers counted in the user's own code:
//   { ln, ev: "call"|"line"|"return"|"exception", f: [{ fn, id, ln, l: [[name, value]] }],
//     o: chars printed so far, rv?: value, ex?: "Type: message", hid?: hidden outer frames, h?: {id: object} }
// Values are JSON numbers/booleans/null/strings, {"r": id} for objects and {"s": text} for
// anything else (functions, inf, huge ints). Objects:
//   {t:"list"|"tuple"|"deque", v:[...], n}  {t:"set", v, n}  {t:"dict", c?, v:[[k, v]], n}
//   {t:"node", v, next}  {t:"tree", v, l, r}  {t:"obj", c, v:[[attr, value]]}  {t:"other", c, s}

export const TRACE_MARKER = "\n@@BEET_TRACE@@\n";
export const MAX_STEPS = 800;
const MAX_BYTES = 700_000;
const MAX_ITEMS = 60; // items shown per list / dict / set
const MAX_OBJECTS = 400; // objects described per step

export function pythonTracer(lo: number, hi: number): string {
  return `
# ---- Beetcode visual debugger ----
import json as _vz_json, os as _vz_os, atexit as _vz_atexit, types as _vz_types, collections as _vz_coll
_VZ_LO, _VZ_HI, _VZ_FILE = ${lo}, ${hi}, sys._getframe().f_code.co_filename
_VZ_SKIP = ("<listcomp>", "<dictcomp>", "<setcomp>", "<genexpr>", "<lambda>")
_VZ_BIG = 9007199254740991
class _VzOut:
    def __init__(self, real): self.real = real; self.n = 0
    def write(self, s): self.n += len(s); return self.real.write(s)
    def flush(self): return self.real.flush()
    def __getattr__(self, k): return getattr(self.real, k)
_vz_out = _VzOut(sys.stdout); sys.stdout = _vz_out
_vz = {"parts": [], "bytes": 0, "trunc": False, "done": False, "ids": {}, "keep": [], "prev": {}, "fid": {}, "nf": 0}

def _vz_key(o):
    k = _vz["ids"].get(id(o))
    if k is None:
        k = len(_vz["ids"]) + 1; _vz["ids"][id(o)] = k; _vz["keep"].append(o)
    return k

def _vz_enc(v, heap, budget):
    if v is None or isinstance(v, bool): return v
    if isinstance(v, int): return v if -_VZ_BIG <= v <= _VZ_BIG else {"s": str(v)}
    if isinstance(v, float): return v if v == v and v not in (float("inf"), float("-inf")) else {"s": repr(v)}
    if isinstance(v, str): return v if len(v) <= 200 else v[:200] + "…"
    if isinstance(v, (_vz_types.FunctionType, _vz_types.MethodType, _vz_types.BuiltinFunctionType)):
        return {"s": "function " + getattr(v, "__name__", "?")}
    if isinstance(v, type): return {"s": "class " + v.__name__}
    if isinstance(v, _vz_types.ModuleType): return {"s": "module " + v.__name__}
    k = _vz_key(v)
    if k in heap: return {"r": k}
    if budget[0] <= 0: return {"s": "…"}
    budget[0] -= 1
    heap[k] = None
    heap[k] = _vz_body(v, heap, budget)
    return {"r": k}

def _vz_body(v, heap, budget):
    e = lambda x: _vz_enc(x, heap, budget)
    name = type(v).__name__
    if isinstance(v, (list, tuple, _vz_coll.deque)):
        kind = "list" if isinstance(v, list) else ("tuple" if isinstance(v, tuple) else "deque")
        return {"t": kind, "v": [e(x) for x in list(v)[:${MAX_ITEMS}]], "n": len(v)}
    if isinstance(v, (set, frozenset)):
        items = list(v)
        try: items.sort()
        except Exception: pass
        return {"t": "set", "v": [e(x) for x in items[:${MAX_ITEMS}]], "n": len(v)}
    if isinstance(v, dict):
        out = {"t": "dict", "v": [[e(a), e(b)] for a, b in list(v.items())[:${MAX_ITEMS}]], "n": len(v)}
        if name != "dict": out["c"] = name
        return out
    d = getattr(v, "__dict__", None)
    if isinstance(d, dict):
        if "val" in d and "next" in d and set(d) <= {"val", "next", "prev", "random"}:
            return {"t": "node", "v": e(d["val"]), "next": e(d["next"])}
        if "val" in d and "left" in d and "right" in d and set(d) <= {"val", "left", "right", "next", "parent"}:
            return {"t": "tree", "v": e(d["val"]), "l": e(d["left"]), "r": e(d["right"])}
        return {"t": "obj", "c": name, "v": [[a, e(b)] for a, b in list(d.items())[:${MAX_ITEMS}] if not a.startswith("__")]}
    try: text = repr(v)[:80]
    except Exception: text = name
    return {"t": "other", "c": name, "s": text}

def _vz_snap(frame, ev, arg):
    if _vz["done"]: return
    stack = []
    f = frame
    while f is not None:
        c = f.f_code
        if c.co_filename == _VZ_FILE and _VZ_LO <= c.co_firstlineno <= _VZ_HI and c.co_name not in _VZ_SKIP:
            stack.append(f)
        f = f.f_back
    stack.reverse()
    hidden = max(0, len(stack) - 30)
    heap = {}; budget = [${MAX_OBJECTS}]
    frames = []
    for f in stack[hidden:]:
        loc = []
        for k, val in list(f.f_locals.items()):
            if k.startswith("__"): continue
            if k == "self" and type(val).__name__ == "Solution" and not getattr(val, "__dict__", None): continue
            loc.append([k, _vz_enc(val, heap, budget)])
        frames.append({"fn": f.f_code.co_name, "id": _vz["fid"].get(id(f), 0), "ln": f.f_lineno - _VZ_LO + 1, "l": loc})
    step = {"ln": frame.f_lineno - _VZ_LO + 1, "ev": ev, "f": frames, "o": _vz_out.n}
    if hidden: step["hid"] = hidden
    if ev == "return": step["rv"] = _vz_enc(arg, heap, budget)
    if ev == "exception": step["ex"] = "%s: %s" % (arg[0].__name__, arg[1])
    delta = {}
    for k, body in heap.items():
        s = _vz_json.dumps(body)
        if _vz["prev"].get(k) != s:
            _vz["prev"][k] = s; delta[str(k)] = body
    if delta: step["h"] = delta
    part = _vz_json.dumps(step, separators=(",", ":"))
    _vz["parts"].append(part); _vz["bytes"] += len(part)
    if len(_vz["parts"]) >= ${MAX_STEPS} or _vz["bytes"] >= ${MAX_BYTES}:
        _vz["trunc"] = True
        _vz_finish()
        _vz_os._exit(0)

def _vz_local(frame, ev, arg):
    if ev == "line": _vz_snap(frame, "line", None)
    elif ev == "return": _vz_snap(frame, "return", arg); _vz["fid"].pop(id(frame), None)
    elif ev == "exception": _vz_snap(frame, "exception", arg)
    return _vz_local

def _vz_trace(frame, ev, arg):
    if ev != "call": return None
    c = frame.f_code
    if c.co_filename != _VZ_FILE or not (_VZ_LO <= c.co_firstlineno <= _VZ_HI) or c.co_name in _VZ_SKIP: return None
    _vz["nf"] += 1; _vz["fid"][id(frame)] = _vz["nf"]
    _vz_snap(frame, "call", None)
    return _vz_local

def _vz_finish():
    if _vz["done"]: return
    _vz["done"] = True
    sys.settrace(None)
    real = _vz_out.real
    real.write(${JSON.stringify(TRACE_MARKER)} + '{"truncated":%s,"steps":[%s]}' % ("true" if _vz["trunc"] else "false", ",".join(_vz["parts"])) + "\\n")
    real.flush()

_vz_atexit.register(_vz_finish)
sys.settrace(_vz_trace)
`;
}
