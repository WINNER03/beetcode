# In-editor AI mentor

The mentor lives inside the Monaco code editor on every problem page. It has no chat window and no side panel.

## What the learner sees
- **Dock**: the cards (breakdown, current step, explanations of mistakes, coaching) sit in a panel between the editor header and the code, never over a line. The code itself keeps the highlighted step line, the arrow and ✓ in the margin, the faint hint and squiggles.
- **Toolbar** (in the editor header): Mentor on/off, mode (Guided, Interview, Debugging, Independent), 🎙 hands-free voice, 🔊 mute, ⏸ pause, and a status line (thinking, listening, speaking, Dev mock).
- **Step card**: a view zone above the line where the next code goes. It shows "Step n", the instruction, feedback, an inline question field, Hint and "Check my step".
- **Current step**: a highlighted line, a › in the gutter, and a faint ghost hint on that line while it is empty. The hint is words, never code.
- **Finished steps**: a green ✓ in the gutter.
- **Mistakes**: squiggles (Monaco markers), plus an explanation card under the line. When a fix is suggested, the card shows a -/+ preview with **Accept** (one undoable edit) and **Dismiss**. A local check on the line being typed waits until the cursor leaves that line.
- **Wrap-up**: after the code is complete, the coaching card leads through testing, edge cases, complexity, optimizing and submitting. It has Run and Submit buttons.

All of this is decorations, markers, view zones and overlay widgets. None of it is in the editor text, so Run and Submit are unaffected.

## How it decides when to speak
- Local checks (`src/lib/mentor/analyze.ts`) run 0.7 s after typing stops. They need no AI call. They catch:
  - unbalanced brackets;
  - Python's missing `:`;
  - `=` used as a comparison;
  - cross-language slips (`len()` in JS, `.push` in Python, `True` vs `true`, `elif` vs `else if`);
  - misspelled `length`.
- `/api/mentor` is called:
  - after a pause: 2.5 s (Guided) or 4 s (Debugging), or 6.5 s while the code is clearly mid-statement, and only if the code changed;
  - on a question (typed or spoken), a Hint, a Check, a mode change, or a finished Run or Submit.
- The request carries:
  - the problem, language, code, cursor and selection;
  - a diff since the last call;
  - diagnostics (local and Monaco);
  - the last test result;
  - the steps and phase, the recent conversation, and the hints used.
- Replies carry the editor's model version. A reply to an automatic pause is dropped if the code changed in the meantime. For a question, the words are kept but annotations about changed code are dropped. AI annotations follow their line when code above moves, and disappear once that line is edited.

## Modes
| Mode | Behaviour |
|---|---|
| Guided | Starts with a **solution breakdown** in words (the idea, the plan, a walk-through of the example, complexity, pitfalls; never code), then one instruction at a time. The mentor validates each, corrects it, then gives the next one, following the plan. The breakdown can be reopened from the step card or skipped. |
| Line by line | Also starts with the breakdown. Each step then shows the actual code for that step (1 to 3 lines, never the whole solution at once) and explains what it does. The learner types it or clicks **Insert this code** (one undoable edit), the mentor checks it, then shows the next line. |
| Interview | Probing questions, no fixes, and at most 3 hints. |
| Debugging | No steps. It points at bugs line by line, with fixes when they are obvious. |
| Independent | Silent. It only answers when asked (Ask button). Independent requests that are not questions never reach the model. |

## Voice
Voice uses the browser's speech APIs, through the same `useVoice` hook as the tutor and interviewer panels:
- The mentor's words are read aloud unless muted.
- In voice mode the mic listens, and a pause sends the question, so no click is needed.
- The 🎙 button or **Stop** interrupts the mentor while it speaks.

The current AI provider (Meta Muse Spark, an OpenAI-compatible chat API) has no speech-to-speech endpoint, so speech-to-text and text-to-speech run in the browser. Hands-free voice needs Chrome, Edge or Safari. A realtime speech-to-speech provider could replace `useVoice` later without changing the editor UI.

## Configuration (server only)
- `OPENAI_API_KEY`, `OPENAI_BASE_URL` and `OPENAI_MODEL`: the same provider settings as the tutor. The key never reaches the browser.
- `AI_MENTOR_DAILY_LIMIT`: default 300 calls per user per day. These calls are counted with `use_mentor_call`, separately from the tutor and interviewer allowance.
- `MENTOR_MOCK=1`, or no `OPENAI_API_KEY`: a **development mock** answers instead, with a generic 4-step plan. The toolbar shows a "Dev mock" badge.

## Data
`mentor_sessions` (migration `20261225000000_mentor_sessions.sql`) stores one row per user, problem and language. The row holds the steps, phase, recent conversation and hints used. RLS gives access to the owner only, and the row is capped at 60 KB. The same migration adds `mentor_usage` and `use_mentor_call()` for the daily allowance. The session is also kept in `localStorage`, so it works before the migration is applied and when signed out.

## Tests
`npm test` runs `tests/mentor.test.ts` with Node's test runner. It covers:
- local checks;
- diffing;
- re-anchoring;
- parsing model replies;
- validating requests;
- prompt content;
- the dev mock.

## Keeping the code visible

Cards are compact: the question field opens only from the **Ask** button (or while the mic listens). The **–** button on a card minimizes the mentor: every card leaves the code, and the current step shows as a chip in the editor header instead. Click the chip to bring the cards back. The choice is remembered (`beetcode:mentor-min`).
