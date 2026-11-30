import { describe, expect, it } from "vitest";
import { blockedLine, lastDecisionText, stateGloss, symbolWord } from "../lib/plain";

describe("plain wording", () => {
  it("says nothing before the first decision", () => {
    expect(lastDecisionText(null)).toBe("");
  });
  it("an allowed move names the new state", () => {
    expect(lastDecisionText({ kind: "agent", symbol: "AUTH", verdict: "ACCEPT", from: "START", to: "AUTHED" })).toBe("Allowed. The agent may log in. The state is now AUTHED.");
  });
  it("a blocked move says nothing changed", () => {
    const t = lastDecisionText({ kind: "agent", symbol: "TRANSFER", verdict: "REJECT", from: "DRAFTED", to: "DRAFTED" });
    expect(t).toContain("send the money");
    expect(t).toContain("nothing changed");
  });
  it("a blocked notice is one plain sentence that names the human step when one is missing", () => {
    expect(blockedLine("TRANSFER", [{ symbol: "MFA" }])).toBe("Blocked: the agent cannot send the money until a human approves. Nothing ran.");
    expect(blockedLine("EDIT", null)).toBe("Blocked: the agent cannot edit the draft right now. Nothing ran.");
    expect(blockedLine("DRAFT", [], "amount over the cap")).toContain("(amount over the cap)");
  });
  it("a human approval is credited to the human", () => {
    expect(lastDecisionText({ kind: "human", symbol: "MFA", verdict: "ACCEPT", from: "DRAFTED", to: "APPROVED" })).toContain("The human may approve");
  });
  it("unknown states and symbols fall back to the raw name", () => {
    expect(stateGloss("CLEAN")).toBe("");
    expect(symbolWord("PUSH")).toBe("PUSH");
  });
});
