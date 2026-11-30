import { describe, expect, it } from "vitest";
import { ruleCard } from "../lib/rule";
import type { Policy } from "../types";

const policy: Policy = {
  name: "t", states: ["START", "AUTHED", "DRAFTED", "APPROVED", "SINK"], symbols: ["AUTH", "DRAFT", "MFA", "TRANSFER"], initial: "START",
  transitions: {
    START: { AUTH: "AUTHED" }, AUTHED: { DRAFT: "DRAFTED" }, DRAFTED: { MFA: "APPROVED" }, APPROVED: { TRANSFER: "START" },
  },
};

describe("ruleCard", () => {
  it("writes an allowed move from the table", () => {
    expect(ruleCard(policy, { kind: "agent", symbol: "DRAFT", verdict: "ACCEPT", from: "AUTHED", to: "DRAFTED" })).toEqual({ ok: true, text: "δ(AUTHED, DRAFT) = DRAFTED → allowed" });
  });
  it("marks the human step", () => {
    expect(ruleCard(policy, { kind: "human", symbol: "MFA", verdict: "ACCEPT", from: "DRAFTED", to: "APPROVED" }).text).toBe("δ(DRAFTED, MFA) = APPROVED → allowed · human");
  });
  it("writes an undefined cell as blocked, nothing ran", () => {
    expect(ruleCard(policy, { kind: "agent", symbol: "TRANSFER", verdict: "REJECT", from: "DRAFTED", to: "DRAFTED" })).toEqual({ ok: false, text: "δ(DRAFTED, TRANSFER) undefined → blocked · nothing ran" });
  });
  it("a defined cell refused by a guard keeps the reason", () => {
    const r = ruleCard(policy, { kind: "agent", symbol: "DRAFT", verdict: "REJECT", from: "AUTHED", to: "AUTHED", reason: "amount over the cap" });
    expect(r.ok).toBe(false);
    expect(r.text).toBe("δ(AUTHED, DRAFT) = DRAFTED → blocked by a guard · nothing ran");
    expect(r.note).toBe("amount over the cap");
  });
});
