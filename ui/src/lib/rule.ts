import type { Policy } from "../types";

/** The decision as one line of machine notation, read from the policy table and the verdict. Nothing here is hard-coded per state. */
export interface RuleCard {
  /** e.g. `δ(DRAFTED, TRANSFER) undefined → blocked · nothing ran` */
  text: string;
  ok: boolean;
  /** the server's reason when the table allows the move but a guard refused it */
  note?: string;
}

export interface RuleBeat {
  kind: "agent" | "human";
  symbol: string;
  verdict: "ACCEPT" | "REJECT";
  from: string;
  to: string;
  reason?: string;
}

export function ruleCard(policy: Policy, b: RuleBeat): RuleCard {
  const cell = policy.transitions[b.from]?.[b.symbol];
  const defined = !!cell && cell !== "SINK";
  const head = `δ(${b.from}, ${b.symbol})`;
  if (b.verdict === "ACCEPT") {
    return { ok: true, text: `${head} = ${defined ? cell : b.to} → allowed${b.kind === "human" ? " · human" : ""}` };
  }
  if (!defined) return { ok: false, text: `${head} undefined → blocked · nothing ran` };
  return { ok: false, text: `${head} = ${cell} → blocked by a guard · nothing ran`, note: b.reason };
}
