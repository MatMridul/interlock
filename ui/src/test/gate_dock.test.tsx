import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GateDock, RULE_MS } from "../components/GateDock";
import type { Policy } from "../types";

const policy: Policy = {
  name: "t", states: ["START", "AUTHED", "DRAFTED", "SINK"], symbols: ["AUTH", "DRAFT", "TRANSFER"], initial: "START",
  transitions: { START: { AUTH: "AUTHED" }, AUTHED: { DRAFT: "DRAFTED" }, DRAFTED: {} },
};
const blocked = { beat: { kind: "agent" as const, symbol: "TRANSFER", verdict: "REJECT" as const, from: "DRAFTED", to: "DRAFTED" }, n: 1 };

describe("GateDock", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("shows no rule card before the first decision", () => {
    render(<GateDock policy={policy} current="START" decision={null} />);
    expect(screen.queryByTestId("rule-card")).toBeNull();
    expect(screen.getByText("Nobody is logged in")).toBeInTheDocument();
  });

  it("shows the rule card from the policy for a few seconds, then keeps the one-sentence line", () => {
    render(<GateDock policy={policy} current="DRAFTED" decision={blocked} />);
    expect(screen.getByTestId("rule-card")).toHaveTextContent("δ(DRAFTED, TRANSFER) undefined → blocked · nothing ran");
    act(() => { vi.advanceTimersByTime(RULE_MS + 50); });
    expect(screen.queryByTestId("rule-card")).toBeNull();
    expect(screen.getByTestId("last-decision")).toHaveTextContent("The gate said no and nothing changed.");
  });

  it("shows the card again for the next decision", () => {
    const { rerender } = render(<GateDock policy={policy} current="DRAFTED" decision={blocked} />);
    act(() => { vi.advanceTimersByTime(RULE_MS + 50); });
    rerender(<GateDock policy={policy} current="AUTHED" decision={{ beat: { kind: "agent", symbol: "DRAFT", verdict: "ACCEPT", from: "AUTHED", to: "DRAFTED" }, n: 2 }} />);
    expect(screen.getByTestId("rule-card")).toHaveTextContent("δ(AUTHED, DRAFT) = DRAFTED → allowed");
  });
});
