// tree-sitter parsers for the Java and C++ visual debugger (typedtracer.ts).
//
// The parser and the two grammars are WebAssembly files from npm. They are fetched from a CDN the
// first time the visualizer runs on an instance, then kept in memory, so ordinary Run and Submit
// requests never load them. Versions are pinned: a grammar must match the parser's ABI.
import { Language, Parser } from "npm:web-tree-sitter@0.25.10";

const FILES = {
  core: "web-tree-sitter@0.25.10/tree-sitter.wasm",
  java: "tree-sitter-java@0.23.5/tree-sitter-java.wasm",
  cpp: "tree-sitter-cpp@0.23.4/tree-sitter-cpp.wasm",
};
const CDNS = ["https://cdn.jsdelivr.net/npm/", "https://unpkg.com/"];

async function download(path: string): Promise<Uint8Array> {
  let last: unknown = null;
  for (const cdn of CDNS) {
    try {
      const r = await fetch(cdn + path);
      if (r.ok) return new Uint8Array(await r.arrayBuffer());
      last = new Error(`${cdn + path}: HTTP ${r.status}`);
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

let ready: Promise<void> | null = null;
const languages = new Map<string, Promise<Language>>();

/** A parser for "java" or "cpp". Throws if the files cannot be loaded (the caller then runs untraced). */
export async function parserFor(language: "java" | "cpp"): Promise<Parser> {
  ready ??= download(FILES.core).then((wasmBinary) => Parser.init({ wasmBinary }));
  try {
    await ready;
  } catch (e) {
    ready = null; // try again on the next request
    throw e;
  }
  let lang = languages.get(language);
  if (!lang) {
    lang = download(FILES[language]).then((bytes) => Language.load(bytes));
    languages.set(language, lang);
    lang.catch(() => languages.delete(language));
  }
  const parser = new Parser();
  parser.setLanguage(await lang);
  return parser;
}
