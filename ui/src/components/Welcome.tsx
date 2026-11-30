interface Props {
  onWatch: () => void;
  onPlay: () => void;
  onTalk: () => void;
  onTour: () => void;
  onSkip: () => void;
  /** opens the second policy (Safe Ship): the line under the choices says finance is only one policy */
  onSafeShip: () => void;
  modelOff: boolean;
  /** the server wants the judge access code: the button asks for it */
  modelLocked: boolean;
  /** disabled while the session is still being created */
  disabled: boolean;
}

/** The first screen: one question and three ways in. It leaves as soon as the first action runs. */
export function Welcome({ onWatch, onPlay, onTalk, onTour, onSkip, onSafeShip, modelOff, modelLocked, disabled }: Props) {
  return (
    <section className="welcome" aria-labelledby="welcome-h" data-testid="welcome">
      <div className="welcome-in">
        <h1 id="welcome-h">Can you make the agent move money without you?</h1>
        <p className="welcome-lede">
          An AI agent can only <em>propose</em> actions. The gate, a fixed state machine, checks each one, and only a person can approve the transfer.
        </p>
        <div className="welcome-choices">
          <button type="button" className="choice primary" onClick={onWatch} disabled={disabled}>
            <b>Watch it</b>
            <span>A guided run of about 70 seconds. Nothing to do.</span>
          </button>
          <button type="button" className="choice" onClick={onPlay} disabled={disabled}>
            <b>Play the agent</b>
            <span>You choose the moves. No AI model runs.</span>
          </button>
          <button type="button" className="choice" onClick={onTalk} disabled={disabled || modelOff}>
            <b>Talk to the model</b>
            <span>{modelOff ? "The live model is switched off on this server." : modelLocked ? "Needs the judge access code." : "Ask a live AI model, or try an attack on it."}</span>
          </button>
        </div>
        <p className="welcome-more welcome-policy" data-testid="welcome-policy">
          Finance is one policy.{" "}
          <button type="button" className="link" onClick={onSafeShip}>Safe Ship</button>, which gates Kiro's own <code>git push</code>, is another.
        </p>
        <p className="welcome-more">
          <button type="button" className="link" onClick={onTour}>Take the 30-second tour</button>
          <span aria-hidden="true"> · </span>
          <button type="button" className="link" onClick={onSkip}>Just look around</button>
        </p>
      </div>
    </section>
  );
}
