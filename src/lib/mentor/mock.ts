// DEVELOPMENT MOCK of the in-editor mentor, used only when no AI provider is configured (no OPENAI_API_KEY)
// or when MENTOR_MOCK=1. It follows a fixed, generic four-step plan so the editor features (step card,
// checkmarks, ghost hints, voice, phases) can be developed and tested without spending AI calls.
// Every reply is marked mock: true and the editor labels it "Dev mock".
import type { MentorReply, MentorRequest } from "./types";

const PLAN = [
  { instruction: "Create the variable that will hold what you remember while scanning the input, for example an empty hash map.", ghost: "state to remember" },
  { instruction: "Write a loop that goes through the input one element at a time.", ghost: "loop over the input" },
  { instruction: "Inside the loop, compute what you need and check whether it answers the problem.", ghost: "check the condition" },
  { instruction: "Return the result once you have found it.", ghost: "return the answer" },
];

// Line by line mode in the mock: demo code for each of the four steps (shaped like a pair-sum scan)
const DEMO_CODE: Record<string, string[]> = {
  python: ["        seen = {}", "        for i, x in enumerate(nums):", "            if target - x in seen:", "                return [seen[target - x], i]"],
  javascript: ["    const seen = new Map();", "    for (let i = 0; i < nums.length; i++) {", "        if (seen.has(target - nums[i])) {", "            return [seen.get(target - nums[i]), i];"],
};
const DEMO_EXPLAIN = [
  "Demo: this creates an empty dictionary. It will remember each number we pass and where we saw it.",
  "Demo: this loop visits every number, giving us both its position i and its value.",
  "Demo: this asks whether the partner we need, target minus the current number, was already seen.",
  "Demo: if it was, we return the partner's position and the current one: that is the answer.",
];

// Lines that are real work, not the starter's signature, braces, comments or placeholders
function workLines(code: string) {
  return code.split("\n").filter((raw) => {
    const l = raw.trim();
    if (!l || l === "{" || l === "}" || l === "};" || l === "pass") return false;
    if (/^(#|\/\/|\/\*|\*)/.test(l)) return false;
    if (/^(class|def|public|private|function|var \w+ = function|const \w+ = |#include|using namespace|import)\b/.test(l)) return false;
    return true;
  });
}

export function mentorMock(req: MentorRequest): MentorReply {
  const base = { version: req.version, annotations: [], breakdown: null, mock: true as const };
  const lines = req.code.split("\n").length;
  const fr = req.locale === "fr";

  if (req.mode === "independent" && req.trigger !== "ask" && req.trigger !== "hint" && req.trigger !== "breakdown") {
    return { ...base, say: "", verdict: "waiting", step: null, completed: [], phase: req.phase };
  }
  if (req.trigger === "breakdown") {
    return {
      ...base, verdict: "waiting", step: null, completed: [], phase: "plan",
      say: fr ? "Mode démo : voici un plan générique. Configurez un fournisseur d'IA pour une vraie explication de ce problème."
        : "Demo mode: here is a generic plan. Configure an AI provider for a real explanation of this problem.",
      breakdown: {
        idea: fr ? "Démo : parcourir l'entrée une seule fois en mémorisant ce qu'on a déjà vu, pour répondre sans tout comparer deux à deux."
          : "Demo: scan the input once while remembering what you have already seen, so you never compare every pair.",
        steps: PLAN.map((p) => p.instruction),
        example: fr ? "Démo : avec le premier exemple, suivez chaque élément et notez ce que la mémoire contient à chaque tour."
          : "Demo: on the first example, follow each element and note what the memory holds after each turn.",
        complexity: fr ? "Démo : temps O(n), un seul passage ; espace O(n) pour la mémoire." : "Demo: O(n) time for one pass; O(n) space for the memory.",
        pitfalls: fr ? ["Entrée vide", "Doublons"] : ["Empty input", "Duplicate values"],
      },
    };
  }
  if (req.trigger === "ask") {
    return {
      ...base, verdict: "waiting", step: null, completed: [], phase: req.phase,
      say: fr
        ? `Mode démo : vous avez demandé « ${req.question.slice(0, 120)} ». Configurez un fournisseur d'IA pour obtenir une vraie réponse.`
        : `Demo mode: you asked "${req.question.slice(0, 120)}". Configure an AI provider to get a real answer.`,
    };
  }
  if (req.trigger === "tests" && req.tests) {
    const failed = /wrong|error|limit|failed|could not/i.test(req.tests) && !/: accepted/.test(req.tests);
    if (req.tests.startsWith("Submitted") && !failed) {
      return { ...base, say: fr ? "Accepté. Bravo, vous l'avez écrit vous-même !" : "Accepted. Well done, you wrote it yourself!", verdict: "complete", step: null, completed: [1, 2, 3, 4], phase: "done" };
    }
    return failed
      ? { ...base, say: fr ? "Un test échoue. Comparez la sortie attendue et la vôtre, puis suivez votre boucle sur cette entrée." : "A test failed. Compare the expected output with yours, then trace your loop on that input.", verdict: "incorrect", step: null, completed: [], phase: "testing" }
      : { ...base, say: fr ? "Les tests passent. Quels cas limites faudrait-il essayer ?" : "The tests pass. Which edge cases should we try next?", verdict: "complete", step: null, completed: [1, 2, 3, 4], phase: "edge_cases" };
  }
  if (req.mode !== "guided" && req.mode !== "walkthrough" && req.trigger !== "hint") {
    return { ...base, say: "", verdict: "waiting", step: null, completed: [], phase: req.phase };
  }

  const done = Math.min(PLAN.length, workLines(req.code).length);
  const completed = PLAN.slice(0, done).map((_, i) => i + 1);
  const known = req.steps.filter((s) => s.done).length;
  if (done >= PLAN.length) {
    return {
      ...base, verdict: "complete", step: null, completed, phase: "testing",
      say: known >= PLAN.length ? "" : fr ? "Votre solution est écrite. Lancez les tests avec Ctrl + apostrophe." : "Your solution is written. Run the tests with Ctrl plus apostrophe.",
    };
  }
  const next = PLAN[done];
  const progressed = done > known || req.trigger === "start" || req.trigger === "hint" || !req.steps.length;
  return {
    ...base,
    verdict: done > known ? "correct" : "waiting",
    completed,
    phase: "coding",
    step: {
      n: done + 1, instruction: next.instruction, line: lines, ghost: next.ghost,
      code: req.mode === "walkthrough" ? DEMO_CODE[req.language]?.[done] ?? "" : "",
      explain: req.mode === "walkthrough" ? DEMO_EXPLAIN[done] : "",
    },
    say: progressed ? `${done > known ? (fr ? "Bien. " : "Good. ") : ""}${next.instruction}` : "",
  };
}
