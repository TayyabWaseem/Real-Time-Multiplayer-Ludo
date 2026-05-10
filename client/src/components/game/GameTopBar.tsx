/**
 * Purpose:
 * We render the fixed metadata and top-level actions for the match here so our
 * page container does not own header markup. This keeps room identity, turn
 * status, timer, and leave handling in one predictable place.
 */

// ---- PROPS ----
// The page calculates the live values and this component only renders them.
interface GameTopBarProps {
  gameId: string;
  modeLabel: string;
  timerText: string;
  currentTurnLabel: string;
  onLeave: () => void;
}

export function GameTopBar({
  gameId,
  modeLabel,
  timerText,
  currentTurnLabel,
  onLeave,
}: GameTopBarProps) {
  return (
    /* Top bar = room info, timer, and the leave button */
    <div className="topbar">
      <div className="topbar-info">
        <div>
          <span>Room: </span>
          <strong>#{gameId}</strong>
        </div>
        <div>
          <span>Mode: </span>
          <strong>{modeLabel}</strong>
        </div>
        <div>
          <span>Turn: </span>
          <strong>{currentTurnLabel}</strong>
        </div>
      </div>
      <div className="timer">{timerText}</div>
      <div className="flex-row gap-8px">
        <button className="btn btn-danger" onClick={onLeave}>
          Leave Game
        </button>
      </div>
    </div>
  );
}
