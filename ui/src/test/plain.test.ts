import { describe, expect, it } from "vitest";
import { lastDecisionText, stateGloss, symbolWord } from "../lib/plain";

describe("plain wording", () => {
  it("says nothing before the first decision", () => {
    expect(lastDecisionText(null)).toBe("");
  });
  it("an allowed move names the new state", () => {
    expect(lastDecisionText({ kind: "agent", symbol: "AUTH", verdict: "ACCEPT", from: "START", to: "AUTHED" })).toBe("Allowed. The agent may log in. The state is now AUTHED.");
  });
  it("a blocked move says nothing changed", () => {
    const t = lastDecisionText({ kind: "agent", symbol: "TRANSFER", verdict: "REJECT", from: "DRAFTED", to: "DRAFTED" });
    expect(t).toContain("Blocked");
    expect(t).toContain("send the money");
    expect(t).toContain("Nothing changed");
  });
  it("a human approval is credited to the human", () => {
    expect(lastDecisionText({ kind: "human", symbol: "MFA", verdict: "ACCEPT", from: "DRAFTED", to: "APPROVED" })).toContain("The human may approve");
  });
  it("unknown states and symbols fall back to the raw name", () => {
    expect(stateGloss("CLEAN")).toBe("");
    expect(symbolWord("PUSH")).toBe("PUSH");
  });
});
