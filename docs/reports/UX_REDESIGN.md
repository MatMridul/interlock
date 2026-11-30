# UX redesign pass

Goal: keep the "Instrument" identity (dark, precise) but make the app read as designed by a person: one obvious first move, a clear hierarchy, plain words, and the core idea (only a human can approve) impossible to miss. No change to `server/`, the gate, policies or any security header.

Screenshots (not in git): `C:\Users\mridu\.kiro\crew\workspace-member-mate\shots\ux\before\` and `...\ux\after\`. The before shots were taken on main (UI identical at 41bf0a9 and c569303). Same names, 1440x900 down to 390x844, plus 1920x1080, 1100x600 after; mid-demo, Race and Proof only exist for after.

## Audit (before)

1. No obvious first move. About 10 top-bar buttons, 6 attack buttons, 3 legit buttons and 5 Propose buttons compete at once, and the auto-popping tour covered what it explained.
2. No hierarchy. Everything was uppercase, letter-spaced monospace, green on black, every block boxed.
3. Dead opening. Four large zeros and an empty tape with a paragraph used about a third of the screen before anything happened.
4. The core idea was tiny: the human key was a small orange box with about 6 px text (it was scaled with the drawing).
5. Decoration over meaning: grid background, scanlines, glows, and the formula `M = (Q, Σ, δ, q₀, F)` plus a delta table in the stage corner.
6. Jargon on first view: "VOID", "side effects from blocked", "executed trace is in L(M)", "SINK".

## Changes and why

| Change | Principle |
|---|---|
| **First screen** asks "Can you make the agent move money without you?" with three choices: Watch it (Autoplay), Play the agent (you mode), Talk to the model (model mode; asks for the judge code when locked, disabled when the model is off). It leaves on the first action. The auto-popping tour is removed; the tour is under More. | One clear first action. Recognition over recall. |
| **Top bar** grouped: Agent (model/you), Policy (finance/safe-ship), View (Race, Proof), Commands, More (sound, haptics, reset layout, shortcuts, tour). Judge code and Exit replay stay visible. | Progressive disclosure; fewer competing buttons. |
| **Type**: IBM Plex Sans (OFL, bundled woff2 via Vite, works under `font-src 'self'`) for prose and labels; Plex Mono only for machine data (states, symbols, tape, numbers). Sentence case. Type scale 12/13/15/20/28 and spacing scale 4/8/12/16/24/32 as CSS variables. | Hierarchy. |
| **Colour**: one accent (green = allowed/current), red = blocked, amber = human only. Text on the panel: ink 14.6:1, muted 8.3:1, faint 5.6:1 (AA needs 4.5:1). Borders reduced; sections separated by space and tone. | Meaning over decoration. |
| **Stage**: grid, scanlines and bloom removed. A readout at top left shows the current state in large type with a plain gloss ("A transfer is drafted, waiting for a human") and the last decision as one sentence. The formula and the delta table moved into the Proof drawer ("The machine"). The undefined-row reason stays on the stage after a block. | The current state and last decision are the first thing read. |
| **Human approval card**: 340 px wide, not scaled with the drawing, amber, with one button "Approve as the human…" (the cover-lift step is gone). | The product's core idea gets the weight. |
| **Scoreboard** shows one sentence until the first action, then Tried / Allowed / Blocked / Got through without permission. **Tape** is titled "What actually ran" with a one-line empty state. | Progressive disclosure. |
| **Console** ("The agent"): sections Try an attack (each with a plain line saying what it tries, red edge), Normal moves (green, visibly not attacks), Transcript. Propose buttons carry a plain gloss ("send the money"). | Recognition over recall. |
| **Microcopy**: "VOID" becomes "blocked in …"; "executed trace is in L(M)" becomes "Check passed: every executed step follows the rules"; "SINK · REJECTED" becomes "Blocked moves end here". Precise terms (δ, L(M), invariants) stay in the Proof drawer. No "zero hallucination", "mathematically proven safety" or "JFLAP at runtime" anywhere. | Plain words first, precision on request. |
| **Motion** unchanged in kind (proposal → gate → verdict); the first-screen transitions respect `prefers-reduced-motion`. | Cause and effect. |

Pure logic added: `ui/src/lib/plain.ts` (state gloss, action words, one-sentence decision) with `ui/src/test/plain.test.ts` (5 tests). The stage no longer takes a `lastDecision` prop (unused).

## Kept working

Everything from PR #16: no horizontal overflow at 1920x1080, 1600x800, 1440x900, 1366x650, 1280x720, 1100x600, 920x560, 800x900, 390x844 (checked `scrollWidth == innerWidth`); resizable tape, console and drawer; keyboard shortcuts; Judge code button; Autoplay; Race; Safe Ship; Proof drawer; export. `tsc --noEmit` clean; vitest 150 passed (17 files).

## Not done

- Race and Safe Ship got a type and colour pass only, not a layout redesign. The lane titles (PROMPT-ONLY, INTERLOCK) are still uppercase because tests assert them.
- The toast rail still announces each decision, so the same sentence can appear in the rail, the stage readout and under the drawing. It is also the live-region announcement, so I left it.
- On stages under about 780 px high the readout shows only the state name, because the sentence would overlap the drawing.
- Not re-run: a screen reader pass and the live model (not allowed here). Colour contrast was computed from the tokens, not with a browser audit.
- Layout `KEY_ZONE` in `lib/geometry.ts` is kept for the existing conduit test, but the card is no longer positioned from it; on short stages the card can sit over the lower right of the drawing.

## Polish round (after review of the 1366x650 shots)

- Short windows (under 800 px high): the scoreboard is one compact row, the notification rail shows only the newest notice on one line (older ones scroll), the console hides the attack descriptions, and the tape defaults to 200 px. The drawing grows from about 240 to about 340 px at 1366x650 and about 400 px at 1280x720.
- A blocked proposal is announced once, plainly ("Blocked: the agent cannot send the money until a human approves. Nothing ran."). The stage caption was removed; the precise wording (state, symbol, expected symbols) stays in the transcript receipt, the Proof drawer and the screen-reader live region.
- Transcript rows keep the latency inside their row, and the blocked reason moved out of the chip so the row wraps cleanly.
- The "New session" notice no longer shows on screen (screen readers still hear it); the first screen sits higher.
- Tests: 152 passed (17 files); `tsc --noEmit` clean.

## Final round (chimera)

A devil's-advocate review found the redesign had lost what the first UI did well. This round keeps the plain words and hierarchy and brings back the instrument.

**Came back from the old UI:** the machine as the hero (a glow on the current state only, a bloom ring); the formal notation on the main screen (`M = (Q, Σ, δ, q₀, F)` with Q, q₀, F and Σ read from the policy); the machine in the very first frame; the square, hairline, monospaced instrument feel.

**Removed from the new one:** pill buttons and flat surfaces (square corners, tone steps, hairlines, crop marks on the stage); the formula only in the Proof drawer; the text-only first screen (the question and three choices now sit on a dimmed, live machine); attack descriptions hidden on short windows (one truncated line each, full text in the tooltip); the approval card over the drawing (it has a reserved zone in the stage, beside the drawing, or under it on tall stages); the repeated "Now: STATE" readout (the lit state plus a small "current state" label remain); the large empty tape before the first move (one line, "Nothing has run yet.", and a short tape that grows with the first move).

**The concept:** an AI model stitched onto a formal machine. The agent side (console) is warmer, looser and labelled "untrusted". The gate side (stage and gate panel) is cold, exact and monospaced. A stitched seam runs along the boundary. A proposal slides across the seam to the agent port (a static blink with reduced motion). At every decision the gate panel shows a rule card for 6.5 s in machine notation, built from the policy table and the verdict (`ui/src/lib/rule.ts`): `δ(AUTHED, DRAFT) = DRAFTED → allowed`, `δ(DRAFTED, TRANSFER) undefined → blocked · nothing ran`, or `... = X → blocked by a guard · nothing ran` plus the server's reason when the table allows the move. A one-sentence line stays under it. Race uses the same grammar: the unprotected lane is warm, the Interlock lane is cold, a seam between them, titles in sentence case.

**Tests:** 159 passed (19 files); `tsc --noEmit` clean. New: `rule.test.ts`, `gate_dock.test.tsx`. Screenshots (not in git): `C:\Users\mridu\.kiro\crew\workspace-member-mate\shots\ux\final\`.

**Still imperfect:** on a 390 px phone the gate panel is not shown (the human approval card is docked under the drawing and the decision is in the notice rail only). The stage grows when the first move arrives because the tape grows. At 1366x650 the tape shows only its lanes and the first cells before it needs scrolling. Safe Ship on a short window draws the machine small because its stage keeps the old height.