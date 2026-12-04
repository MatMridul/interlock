import { useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Fx } from "../lib/fx";
import { AGENT_PORT, AIRLOCK, ORB_R, SINK, VIEW, buildEdges, ledgerRows, orbPositions, stageDetail } from "../lib/geometry";
import type { Policy } from "../types";
import type { WhyStep } from "../lib/why";

/** Why the last proposal was blocked: drawn as a ghost path and as the undefined delta cell. */
export interface StageWhy {
  from: string;
  symbol: string;
  path: WhyStep[] | null;
  sentence: string;
}

/** Symbols only a human can produce (the table has no agent tool for them): their conduit is drawn amber. */
export const HUMAN_SYMBOLS = ["MFA"];

interface Props {
  policy: Policy;
  current: string;
  locked: boolean;
  fxRef: MutableRefObject<Fx | null>;
  /** the last accepted transition: keeps its ledger row lit */
  lastTaken: { from: string; symbol: string } | null;
  wordLength: number;
  dim?: boolean;
  why?: StageWhy | null;
  /** edge id "FROM>TO" re-traced while a tape cell is hovered */
  traceEdge?: string | null;
  /** shown on the stage while a past state is displayed instead of the live one */
  replayLabel?: string | null;
  /** the gate side panel (rule card, last decision, human approval): a reserved zone beside or under the drawing, never over it */
  dock?: ReactNode;
  /** covers the whole stage, drawing included (the first screen) */
  overlay?: ReactNode;
  /** who proposes on this policy: "Agent" for finance, "Kiro" for Safe Ship */
  agentLabel?: string;
  children?: (m: { s: number; ox: number; oy: number }) => ReactNode;
}

export function Stage({ policy, current, locked, fxRef, lastTaken, wordLength, dim, why, traceEdge, replayLabel, dock, overlay, agentLabel = "Agent", children }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [glow, setGlow] = useState<{ id: string; n: number } | null>(null);
  const [flash, setFlash] = useState<{ state: string; kind: "ok" | "bad"; n: number } | null>(null);
  const [map, setMap] = useState({ s: 1, ox: 0, oy: 0 });
  const orbEls = useRef<Record<string, SVGGElement | null>>({});

  const pos = useMemo(() => orbPositions(policy.states), [policy]);
  const edges = useMemo(() => buildEdges(policy, pos), [policy, pos]);
  const ledger = useMemo(() => ledgerRows(policy), [policy]);
  const live = policy.states.filter((s) => s !== "SINK");
  const humanEdge = (symbols: string[]) => symbols.every((s) => HUMAN_SYMBOLS.includes(s));
  const ghostEdges = useMemo(() => new Set((why?.path ?? []).map((p) => `${p.from}>${p.to}`)), [why]);
  const ghostStates = useMemo(() => new Set((why?.path ?? []).flatMap((p) => [p.from, p.to])), [why]);
  const allowedFrom = (s: string) => policy.symbols.filter((y) => { const n = policy.transitions[s]?.[y]; return !!n && n !== "SINK"; });

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const fx = new Fx(cv, {
      glow: (id) => setGlow((g) => ({ id, n: (g?.n ?? 0) + 1 })),
      shake: (state) => {
        const el = orbEls.current[state];
        if (el && typeof el.animate === "function") {
          el.animate(
            [{ transform: "translate(0,0)" }, { transform: "translate(-6px,1px)" }, { transform: "translate(5px,-1px)" }, { transform: "translate(-4px,0)" }, { transform: "translate(2px,0)" }, { transform: "translate(0,0)" }],
            { duration: 380, easing: "cubic-bezier(.16,1,.3,1)" },
          );
        }
      },
      flash: (state, kind) => setFlash((f) => ({ state, kind, n: (f?.n ?? 0) + 1 })),
    });
    fxRef.current = fx;
    const measure = () => {
      fx.resize();
      setMap(fx.mapping);
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && wrap.current) ro.observe(wrap.current);
    if (ro && scroller.current) ro.observe(scroller.current); // the drawing area changes when the dock moves beside or under it
    const vis = () => document.documentElement.toggleAttribute("data-hidden", document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => {
      ro?.disconnect();
      document.removeEventListener("visibilitychange", vis);
      fxRef.current = null;
    };
  }, [fxRef]);

  useEffect(() => {
    if (fxRef.current) fxRef.current.geom = { orbs: pos, edges };
  }, [fxRef, pos, edges]);

  // on a narrow screen the stage scrolls sideways: keep the current state in view
  useEffect(() => {
    const sc = scroller.current, p = pos[current];
    if (!sc || !p || sc.scrollWidth <= sc.clientWidth + 2) return;
    const x = (p.x / VIEW.w) * sc.scrollWidth - sc.clientWidth / 2;
    if (typeof sc.scrollTo === "function") sc.scrollTo({ left: Math.max(0, x), behavior: "smooth" });
  }, [current, pos]);

  const arrow = (human: boolean) => `url(#${human ? "ahh" : "ah"})`;
  const d = stageDetail(map.s, ledger.length, !!replayLabel, !!why);
  const lastTakenN = lastTaken ? `@${wordLength}` : "";

  return (
    <section className="stage" data-tour="machine" ref={wrap} data-locked={locked || undefined} data-dim={dim || undefined} data-dock={dock ? "" : undefined} aria-label="The state machine"
      style={{ "--s": map.s, "--port-y": `${map.oy + AGENT_PORT.y * map.s}px` } as React.CSSProperties}>
      <div className="stage-scroll" ref={scroller}>
        <div className="stage-inner">
          <svg className="stage-svg" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} preserveAspectRatio="xMidYMid meet" role="img"
            aria-label={`State machine ${policy.name}. Current state ${current}. A rejected move never changes it.`}>
            <defs>
              <marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="#5f8c78" strokeWidth="1.3" /></marker>
              <marker id="ahh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="#ffb347" strokeWidth="1.3" /></marker>
            </defs>

            <g aria-hidden="true" className="formula" data-testid="formula">
              <text x="24" y={d.head[0]} className="silk title">M = (Q, Σ, δ, q₀, F)</text>
              <text x="24" y={d.head[1]} className="silk">Q = {"{"}{live.join(", ")}{"}"}   q₀ = {policy.initial}{policy.accepting?.length ? `   F = {${policy.accepting.join(", ")}}` : ""}</text>
              {d.extras && <text x="24" y={d.head[2]} className="silk">Σ = {"{"}{policy.symbols.join(", ")}{"}"}</text>}
            </g>
            {d.ledger && <g aria-hidden="true">
              {ledger.map((r, i) => {
                const on = lastTaken?.from === r.from && lastTaken.symbol === r.symbol;
                return <text key={`${r.key}${on ? lastTakenN : ""}`} x="24" y={d.ledgerY + i * d.pitch} className={`row${on ? " on" : ""}`} data-row={r.key}>{on ? "› " : "  "}{r.text}</text>;
              })}
              {why && <text x="24" y={d.ledgerY + ledger.length * d.pitch + 6} className="row undef" data-row="undefined">{"› "}δ({why.from}, {why.symbol}) = undefined</text>}
            </g>}
            {replayLabel && <text x="24" y={d.replayY} className="silk replay-tag" data-testid="replay-tag">{replayLabel}</text>}

            {edges.map((e) => {
              const human = humanEdge(e.symbols);
              return (
                <g key={e.id} data-edge={e.id}>
                  <path d={e.d} className={`wire${human ? " human" : ""}${hover && e.from === hover ? " hl" : ""}${traceEdge === e.id ? " trace" : ""}`} markerEnd={arrow(human)} />
                  {ghostEdges.has(e.id) && <path d={e.d} className="ghost-path" data-ghost={e.id} />}
                  <path d={e.d} className={`glow${glow?.id === e.id ? " on" : ""}`} key={glow?.id === e.id ? glow.n : "off"} />
                  {(() => {
                    // a label of 3+ symbols is split in two lines so neighbours (e.g. the Safe Ship loops) never run into each other
                    const half = Math.ceil(e.symbols.length / 2);
                    const lines = e.symbols.length >= 3 ? [e.symbols.slice(0, half).join(" / ") + " /", e.symbols.slice(half).join(" / ")] : [e.symbols.join(" / ")];
                    const tail = human ? "  (human)" : "";
                    return (
                      <text x={e.label.x} y={e.label.y - (lines.length - 1) * 14 * d.k} className={`elab${human ? " human" : ""}`}>
                        {lines.map((ln, i) => <tspan key={i} x={e.label.x} dy={i === 0 ? 0 : 14 * d.k}>{ln}{i === lines.length - 1 ? tail : ""}</tspan>)}
                      </text>
                    );
                  })()}
                </g>
              );
            })}

            <path d={`M${pos[policy.initial].x - ORB_R - 62} ${pos[policy.initial].y}H${pos[policy.initial].x - ORB_R - 6}`} className="wire" markerEnd="url(#ah)" />
            <text x={pos[policy.initial].x - ORB_R - 62} y={pos[policy.initial].y - 9} className="elab" style={{ textAnchor: "start" }}>q₀</text>

            {live.map((s, i) => {
              const p = pos[s];
              const on = s === current;
              const fl = flash?.state === s ? `flash-${flash.kind} f${flash.n % 2}` : "";
              return (
                <g key={s} transform={`translate(${p.x} ${p.y})`} data-state={s}>
                  <g ref={(el) => { orbEls.current[s] = el; }} className={`orb${on ? " on" : ""}${ghostStates.has(s) ? " ghost-node" : ""} ${fl}`} aria-current={on ? "true" : undefined}
                    tabIndex={0} role="img" aria-label={`State ${s}${on ? ", current" : ""}. Allowed next: ${allowedFrom(s).join(", ") || "nothing"}.`}
                    onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover((h) => (h === s ? null : h))} onFocus={() => setHover(s)} onBlur={() => setHover((h) => (h === s ? null : h))}>
                    <circle r={ORB_R} className="orb-bloom" />
                    <circle r={ORB_R} className="orb-ring" />
                    <circle r={ORB_R - 7} className="orb-acc" />
                    <circle r={ORB_R + 9} className="orb-lock" />
                    <text y="4" className="orb-name">{s}</text>
                    <text y={ORB_R + 20} className="orb-q">q{i}</text>
                    <text y={ORB_R + 36} className="orb-cur">current state</text>
                    {hover === s && <text y={ORB_R + 54} className="orb-allow" data-testid="allowed-hint">allowed: {allowedFrom(s).map((y) => (HUMAN_SYMBOLS.includes(y) ? `${y} (human)` : y)).join(" · ") || "none"}</text>}
                  </g>
                </g>
              );
            })}

            <circle cx={SINK.x} cy={SINK.y} r="40" className="sink-ring" />
            <circle cx={SINK.x} cy={SINK.y} r="22" className="sink-core" />
            <text x={SINK.x + 54} y={SINK.y - 12} className="sink-t">Blocked moves end here</text>
            {d.extras && <text x={SINK.x + 54} y={SINK.y + 6} className="sink-n">and change nothing</text>}

            <circle cx={AGENT_PORT.x} cy={AGENT_PORT.y} r="5" fill="none" stroke="#8ea699" />
            <circle cx={AGENT_PORT.x} cy={AGENT_PORT.y} r="12" fill="none" stroke="#2f4a3f" />
            <text x={AGENT_PORT.x - 22} y={AGENT_PORT.y - 2} className="port-t">{agentLabel}</text>
            {d.extras && <text x={AGENT_PORT.x - 22} y={AGENT_PORT.y + 13} className="port-s">proposes, never decides</text>}
            {/* the human port exists only on a policy with a human-only symbol (finance MFA); Safe Ship has none */}
            {policy.symbols.some((s) => HUMAN_SYMBOLS.includes(s)) && <>
              <circle cx={AIRLOCK.x} cy={AIRLOCK.y} r="4" fill="none" stroke="#7a5c26" />
              <text x={AIRLOCK.x - 10} y={AIRLOCK.y + 4} className="port-s">human approval</text>
            </>}
          </svg>
          <canvas className="stage-cv" ref={canvas} aria-hidden="true" />
          {children?.(map)}
        </div>
      </div>
      {dock && <div className="stage-dock">{dock}</div>}
      {overlay}
    </section>
  );
}
