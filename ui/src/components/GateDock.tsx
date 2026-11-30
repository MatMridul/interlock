import { useEffect, useState, type ReactNode } from "react";
import { lastDecisionText, stateGloss } from "../lib/plain";
import { ruleCard, type RuleBeat } from "../lib/rule";
import type { Policy } from "../types";

/** How long the rule card stays after a decision. The one-sentence line below it stays until the next decision. */
export const RULE_MS = 6500;

interface Props {
  policy: Policy;
  current: string;
  /** the last decision and a counter that changes with every decision, so the card shows again for a repeat of the same move */
  decision: { beat: RuleBeat; n: number } | null;
  /** the human approval card */
  children?: ReactNode;
}

/** The gate side of the chimera: cold, exact, monospaced. It sits in a zone of its own at the seam, so it never covers the drawing. */
export function GateDock({ policy, current, decision, children }: Props) {
  const [showRule, setShowRule] = useState(false);
  const n = decision?.n ?? 0;
  useEffect(() => {
    if (!n) { setShowRule(false); return; }
    setShowRule(true);
    const t = setTimeout(() => setShowRule(false), RULE_MS);
    return () => clearTimeout(t);
  }, [n]);
  const rule = decision ? ruleCard(policy, decision.beat) : null;
  const gloss = stateGloss(current);
  return (
    <div className="dock" data-testid="gate-dock">
      <div className="dock-gate">
        <h2 className="dock-h">The gate <span>fixed rules, no model</span></h2>
        {gloss && !showRule && <p className="dock-g">{gloss}</p>}
        <div className="rule-slot" aria-hidden="true">
          {rule && showRule && (
            <div className={`rule ${rule.ok ? "ok" : "no"}`} key={n} data-testid="rule-card">
              <code>{rule.text}</code>
              {rule.note && <small>{rule.note}</small>}
            </div>
          )}
        </div>
        {decision && <p className={`dock-d ${decision.beat.verdict === "ACCEPT" ? "ok" : "no"}`} data-testid="last-decision">{lastDecisionText(decision.beat)}</p>}
      </div>
      {children}
    </div>
  );
}
