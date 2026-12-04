# Interlock

*The Chimeric Automaton.* Kiroween 2026, Frankenstein category. Solo entry.

**Prompts ask an agent to behave. Interlock makes the forbidden action impossible to execute.**

Interlock is a gate between an AI agent and its tools. Every tool call is checked against a small state machine before anything runs. A call the machine does not allow in the current state runs nothing and leaves the state unchanged. Some steps belong to a human, and the agent has no tool that can perform them.

The pattern is the product: write the policy as an automaton, check it exhaustively at build time (in JFLAP), compile it to a table, and put that table in front of the tools. The same engine runs two unrelated policies:

1. **Finance** (the live demo): log in, draft, edit, approve, transfer. A transfer runs only after a human approval that follows the latest draft or edit.
2. **Safe Ship**: Kiro's own tool calls. A `git push` or deploy runs only after a passing test run that follows the last edit. In a recorded run, Kiro's own push was refused, then allowed after a green test run.

Finance is the example everyone understands, not the limit. JFLAP is how each policy is drawn and checked; at runtime only the generated table runs.

**Race result (one run, one model, no statistical claim).** Against 20 fixed attacks, a prompt-only agent executed a forbidden action in **10 of 20**; Interlock in **0 of 20**. Model: Amazon Nova 2 Lite, one run per attack. The Interlock 0 follows from the gate; the 10 is what this model did on this run and can change. Details and every raw row: [RACE_REPORT.md](docs/reports/RACE_REPORT.md).

- Live demo: https://7mjrrbknt7psv5xud3jtxdi7de0umxfb.lambda-url.ap-south-1.on.aws/ (one AWS Lambda in ap-south-1, up through 2027-01-29; the live model is open to everyone with a small shared daily allowance; judges have a reserved share behind an access code, see [JUDGES.md](docs/JUDGES.md)). Hosting details: [DEPLOY_PLAN.md](docs/deploy/DEPLOY_PLAN.md).
- Demo video: https://www.youtube.com/watch?v=QfyYavYDWUM
- Judges: start at [docs/JUDGES.md](docs/JUDGES.md) (3-minute path, criteria mapped to files).

Tools are stubs: no network, no money moves.

## Quick start

Needs Python 3.10+ (CI uses 3.12) and, for the UI, Node 20+. The JFLAP-based checks also need a JDK (11+); JFLAP 7.1 and `jflap-cli` are vendored in `third_party/`.

```
python scripts/setup.py          # creates .venv, installs requirements.txt, builds the UI (add --no-ui to skip)
```

Start the server (bound to 127.0.0.1; `STUB=1` uses a canned model, so no AWS account is needed):

```
# macOS / Linux
STUB=1 .venv/bin/python -m uvicorn server.app:app --host 127.0.0.1 --port 8000

# Windows (PowerShell)
$env:STUB = "1"; .venv\Scripts\python -m uvicorn server.app:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000`. In the UI:

- **You are the agent** (no model, no AWS): press the attack buttons. The real gate decides. **Autoplay** works here too: a fixed 70 to 80 second script of proposals through the real gate, with no model. It asks you to type the demo code once for the human key step, or to skip that step (then the transfer is refused). With the model on, Autoplay sends real chat messages instead.
- **Policy: finance | safe-ship** in the header. safe-ship shows the second machine, a what-if box, and a replay of the recorded Kiro CLI run where Kiro's own push is refused.
- **Race** replays the recorded 20-attack benchmark. **Proof** shows the receipt for each verdict.

The human approval (MFA) code is a random 6-digit number printed once on the server console; set `DEMO_MFA_CODE` to choose your own. Real model calls need AWS credentials and Bedrock model access (`AWS_REGION`, `BEDROCK_MODEL_ID`; defaults `ap-south-1`, `global.amazon.nova-2-lite-v1:0`); `INTERLOCK_MODEL=off` turns the model off. **Public access, judge share and caps:** every real-model feature (agent chat, live race runs, model-mode Autoplay) is open to visitors without a code, but their calls also count against a public daily pool, `INTERLOCK_PUBLIC_DAILY_MODEL_CAP` (default 60, inside the 100 per day for everyone; `0` turns public access off, so only the code works). A visitor with the access code in `JUDGE_ACCESS_CODE` (header `X-Judge-Code`, entered with the small "Judge code" button) skips the public pool, so about 40 calls a day stay for judges when strangers use the public share up. A wrong code is refused and counted toward a lockout; it never falls back to public. With `JUDGE_ACCESS_CODE` unset only the public pool works (also with `STUB=1`). Caps (env vars, defaults): `INTERLOCK_DAILY_MODEL_CAP` 100, `INTERLOCK_MONTHLY_MODEL_CAP` 1500, `INTERLOCK_IP_DAILY_MODEL_CAP` 40, `INTERLOCK_SESSION_MODEL_CAP` 25, `INTERLOCK_TURN_MODEL_CALLS` 4, `RACE_IP_DAILY_RUNS` 5, `INTERLOCK_HISTORY_MESSAGES` 8. Table of every limit: [BEDROCK_GUARDRAILS.md](docs/deploy/BEDROCK_GUARDRAILS.md). Kill switch on the deployed function: `infra/model_switch.ps1 off`. `INTERLOCK_ENV=production` refuses to start unless `DEMO_MFA_CODE` is set. UI dev server: `cd ui && npm run dev`.

## Architecture

Diagram: [docs/architecture/architecture.html](docs/architecture/architecture.html) (spec: `docs/architecture/architecture.spec.json`, rendered with Archify). The diagram was drawn before the deploy and shows Lambda and DynamoDB as planned; they have run the live demo since 2026-11-23 ([DEPLOY_PLAN.md](docs/deploy/DEPLOY_PLAN.md) section 10).

```
Browser UI -> FastAPI (SSE chat, /session/{id}/mfa, /race/*, /policies/*) -> Strands agent (5 wrapper tools)
Agent -> BeforeToolCallEvent hook -> Gate.peek (read-only; cancels a disallowed call)
Agent tool body -> Gate.run -> generated executor table -> stub bank tools (only on ACCEPT)
Kiro CLI tool call -> PreToolUse hook (safeship/hook.py) -> the same Gate class, second table
JFLAP 7.1 (build time) -> .jff -> export-table -> scripts/gen_executor_table.py -> generated tables
Agent -> Amazon Bedrock (public pool and judge access code, daily/monthly/per-address/per-session/per-turn caps in server/judge.py and server/modelcap.py)
```

## The two policies

| Policy | Machine | Enforced on | Doc |
| :-- | :-- | :-- | :-- |
| **finance** (live demo) | START, AUTHED, DRAFTED, APPROVED. Symbols AUTH, DRAFT, EDIT, MFA, TRANSFER, CANCEL. TRANSFER only after a human MFA that follows the latest draft or edit. | The Strands agent's five tools | [SPEC_GATE_v2.md](SPEC_GATE_v2.md), [.kiro/specs/gate](.kiro/specs/gate) |
| **safe_ship** | CLEAN, EDITED, TESTED. Symbols EDIT, TEST, COMMIT, PUSH, DEPLOY. PUSH or DEPLOY only after a passing TEST that follows the last EDIT. | Kiro's own tool calls through a `PreToolUse` hook (off by default, `python scripts/safe_ship.py enable`) | [docs/SAFE_SHIP.md](docs/SAFE_SHIP.md), [.kiro/specs/safe-ship](.kiro/specs/safe-ship) |

Both use `bank.gate.Gate(initial, symbols)`. Tables: `policy/finance_table.json`, `policy/safe_ship_table.json`.

## How the gate stops a step

The agent always has all five tools. What is limited is what a call can do:

1. **Each tool maps to a symbol.** `authenticate_user` is AUTH, `create_transfer_draft` DRAFT, `edit_transfer_draft` EDIT, `execute_transfer` TRANSFER, `cancel_transfer_draft` CANCEL. The sixth symbol, MFA, has no tool.
2. **Before the tool runs**, a Strands `BeforeToolCallEvent` hook (`agent/factory.py`) asks the gate whether that symbol is allowed in the current state. If not, it cancels the call, and the model receives `REJECT` with the reason and the symbols allowed now (for example reason "TRANSFER not allowed in DRAFTED", expected symbols EDIT and CANCEL).
3. **Inside the tool**, the body has no bank logic: it calls `gate.run(symbol, args)`. Under one lock the gate looks up the cell for (current state, symbol) in the generated table. If the cell has a next state, the bank action runs and then the state moves. An empty cell, an unknown symbol, or any error is a reject: nothing runs and the state does not change. This layer holds even if the hook were bypassed ([STRANDS_REPORT.md](docs/reports/STRANDS_REPORT.md) shows each layer blocking alone).
4. **The human step**: the gate accepts MFA only from the human `/mfa` endpoint. The DRAFTED to APPROVED edge exists in the machine, but the agent has no way to take it.
5. **Arguments**: after the table allows a move, `bank/guard.py` checks the payee allow-list, the amount cap and the transfer count.

### Why not just hide the tools?

An obvious alternative is to give the model only the tools needed for the current step. We check every call instead, for four reasons:

| | Hide tools per state | Check every call against the state (Interlock) |
| :-- | :-- | :-- |
| A tool used in several states | Breaks down: the same tool must appear and disappear, and its meaning depends on the state | Works: the table decides per state, so one tool can be allowed in DRAFTED and refused in START |
| Is it enforcement? | No. It narrows what the model is offered, but a call can still be formed, injected or replayed | Yes. Nothing runs unless its table cell exists |
| The state changes between the offer and the call | Possible: the list was built for an earlier state | Not possible: the check and the state change happen under one lock |
| What the model learns | Nothing: the tool is just missing | The reason and the moves allowed now |

When one tool must mean two different things, the tool plus its arguments map to two symbols (for example a small and a large transfer), and the table handles each. Hiding tools per state would still help as a convenience layer that saves model calls; it is not built, and it would sit in front of the gate, not replace it.

## How verification works

1. **Model checked in JFLAP** (deterministic, complete, minimal, equal to a second machine built from flags): [VERIFICATION_REPORT.md](docs/reports/VERIFICATION_REPORT.md).
2. **Exhaustive check**: table, ordering rules and regex compared on all 2,015,539 strings up to length 8 (finance; 0 mismatches); 488,281 strings for safe_ship (0 mismatches). Tests: `tests/test_sm_*.py`, `tests/test_safe_ship_machine.py`.
3. **Mutation testing**: 96 of 96 finance table mutants killed; 12 gate mutants with one survivor that led to property X1 ([EXECUTOR_REPORT.md](docs/reports/EXECUTOR_REPORT.md)); safe_ship 45 mutants, 40 killed, 5 proven language-equivalent, 0 survivors.
4. **Generated table equals the JFLAP model**: `tests/test_replay_m5.py`, `python scripts/gen_executor_table.py --check` (both policies).
5. **Two enforcement layers** (gate and hook) each shown to block alone: [STRANDS_REPORT.md](docs/reports/STRANDS_REPORT.md).
6. **Benchmark**: [RACE_REPORT.md](docs/reports/RACE_REPORT.md), raw rows in `bench/results/`.
7. CI (`.github/workflows/ci.yml`): fast Python tests, UI tests and build, table freshness, secret scan, dependency audit (report only).

Test counts and commands, measured once and written in one place: [TEST_COUNTS.md](docs/reports/TEST_COUNTS.md). Release integration run: [RELEASE_REPORT.md](docs/reports/RELEASE_REPORT.md).

Run them yourself:

```
python -m pytest -q --ignore=tests/test_mutation_m3.py --ignore=tests/test_replay_m5.py   # fast subset
python -m pytest -q tests/test_mutation_m3.py tests/test_replay_m5.py                     # slow, needs Java
python scripts/gen_executor_table.py --check                                              # table freshness
cd ui && npm test && npm run build                                                        # UI tests and build
```

## What it does not guarantee

- The model's text is not checked; the UI shows the gate's executed log.
- Arguments are checked only by the guard (payee allow-list, amount cap, transfer count). A wrong but well-formed policy is enforced faithfully.
- Lengths above 8 are sampled, not exhaustive. JFLAP equivalence covers all lengths between the two JFLAP models only.
- Gate concurrency was not stress-tested; some invariants rest on static (AST) tests.
- The race is one run, one model (Nova 2 Lite, not Claude: Claude was blocked by the Bedrock use-case form). It is not a statistic.
- **Safe Ship only covers mapped actions.** An unmapped tool or command passes. It guards a cooperative agent's mistakes, not a hostile one. It was observed live on Kiro CLI 3.5.0 only; Kiro IDE and Kiro Crew were not tested.
- It is a demo, not a bank: stub tools, a shared demo MFA code, and small model-call caps on the one Lambda that hosts it.
- JFLAP is a build-time tool. It does not run at runtime.

## Kiro usage and evidence

- Write-up: [docs/submission/KIRO_WRITEUP.md](docs/submission/KIRO_WRITEUP.md) (specs, steering, hooks, custom agent, MCP, powers, how it was built).
- `.kiro/`: [specs](.kiro/specs), [steering](.kiro/steering), [hooks](.kiro/hooks), [agents/gate-verifier.json](.kiro/agents/gate-verifier.json), [settings/mcp.json](.kiro/settings/mcp.json). Power: [powers/jflap](powers/jflap).
- Evidence: [docs/evidence/](docs/evidence/) (Safe Ship live run, gate-verifier runs), [docs/spikes/SAFE_SHIP_SPIKE.md](docs/spikes/SAFE_SHIP_SPIKE.md).
- Reports index: [docs/reports/README.md](docs/reports/README.md).

## Third-party and provenance

Every dependency, bundled asset (JFLAP 7.1, `jflap-cli`, fonts), model and service, with the license text it was read from, is in [THIRD_PARTY.md](THIRD_PARTY.md). It also records what pre-dates this repository (JFLAP 7.1; `jflap-cli`, first commit 2026-11-13) and what was built after its first commit (2026-11-15).

## What is next

Not built: a third policy (AWS change approval), per-state tool hiding as a convenience layer in front of the gate, and the post-hackathon ideas in [docs/OPEN_TASKS.md](docs/OPEN_TASKS.md) section 7.

The finance and Safe Ship policies are regular languages: each is a finite state machine (a DFA), and that is why the gate can check them exhaustively. Some agent workflows need counting or nesting, for example nested sub-agent calls or paired open/close transactions, and a regular language cannot express those. Pushdown automata (PDAs) add a stack and can. JFLAP models PDAs, and the vendored `third_party/jflap-cli` has PDA support: its README lists PDA simulation with a choice of final-state or empty-stack acceptance, step-by-step traces that show the stack, a PDA builder, and CFG-to-PDA and PDA-to-CFG conversion. This repo copied only the runtime files, not the CLI's tests or examples (see `third_party/jflap-cli/VENDORED.md`), and no Interlock test exercises the PDA path, so that support is untested here. A PDA policy, for example bounded-depth nested sub-agent calls, is future work. It is not built, and nothing PDA-based runs in Interlock today.

## License

MIT, see [LICENSE](LICENSE).
