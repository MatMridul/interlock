import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Welcome } from "../components/Welcome";

const noop = () => {};

describe("Welcome first screen", () => {
  it("says finance is one policy and opens Safe Ship from that line", () => {
    const onSafeShip = vi.fn();
    render(<Welcome onWatch={noop} onPlay={noop} onTalk={noop} onTour={noop} onSkip={noop} onSafeShip={onSafeShip}
      modelOff={false} modelLocked={false} disabled={false} />);
    const line = screen.getByTestId("welcome-policy");
    expect(line).toHaveTextContent("Finance is one policy.");
    expect(line).toHaveTextContent("gates Kiro's own git push");
    fireEvent.click(screen.getByRole("button", { name: "Safe Ship" }));
    expect(onSafeShip).toHaveBeenCalledTimes(1);
  });
});
