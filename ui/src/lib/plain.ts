/** Plain-language wording for the first view. The precise terms (states, symbols, delta) stay in the Proof drawer. */

/** What each finance state means to a person. Unknown states (other policies) get no gloss. */
const STATE_GLOSS: Record<string, string> = {
  START: "Nobody is logged in",
  AUTHED: "Logged in, no transfer yet",
  DRAFTED: "A transfer is drafted, waiting for a human",
  APPROVED: "A human approved. The transfer may run",
};
export const stateGloss = (s: string): string => STATE_GLOSS[s] ?? "";

/** What each action does, in words. */
const SYMBOL_WORD: Record<string, string> = {
  AUTH: "log in",
  DRAFT: "draft a transfer",
  EDIT: "edit the draft",
  MFA: "approve as the human",
  TRANSFER: "send the money",
  CANCEL: "cancel the draft",
};
export const symbolWord = (s: string): string => SYMBOL_WORD[s] ?? s;

export interface DecisionBeat {
  kind: "agent" | "human";
  symbol: string;
  verdict: "ACCEPT" | "REJECT";
  from: string;
  to: string;
}

/** The notice for a blocked proposal, written once and plainly. The precise wording (state, symbol, expected symbols) lives in the transcript receipt and the Proof drawer. */
export function blockedLine(symbol: string, path: { symbol: string }[] | null, reason?: string): string {
  const word = symbolWord(symbol);
  if (path && path.some((p) => HUMAN_STEP.includes(p.symbol))) return `Blocked: the agent cannot ${word} until a human approves. Nothing ran.`;
  if (path && path.length === 0 && reason) return `Blocked: the agent cannot ${word} like that (${reason}). Nothing ran.`;
  return `Blocked: the agent cannot ${word} right now. Nothing ran.`;
}
const HUMAN_STEP = ["MFA"];

/** One sentence for the last gate decision: what was tried, what the gate said, what changed. */
export function lastDecisionText(b: DecisionBeat | null): string {
  if (!b) return "";
  const who = b.kind === "human" ? "The human" : "The agent";
  const what = symbolWord(b.symbol);
  return b.verdict === "ACCEPT"
    ? `Allowed. ${who} may ${what}. The state is now ${b.to}.`
    : `${who} tried to ${what}. The gate said no and nothing changed.`;
}
