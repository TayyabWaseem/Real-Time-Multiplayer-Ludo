/**
 * Purpose:
 * We isolate the active-turn controls here so the page can pass the current
 * snapshot and action callbacks without mixing them into the larger layout. The
 * component shows the live dice state and the legal token actions for our turn.
 */

// ---- PROPS ----
// This panel is fully controlled by the page state and socket snapshot.
interface TurnPanelProps {
  isOurTurn: boolean;
  diceValue: number | null;
  canRoll: boolean;
  isSubmitting: boolean;
  recentRolls: number[];
  pendingTokenIds: string[];
  onRoll: () => void;
  onMove: (tokenId: string) => void;
}

export function TurnPanel({
  isOurTurn,
  diceValue,
  canRoll,
  isSubmitting,
  recentRolls,
  pendingTokenIds,
  onRoll,
  onMove,
}: TurnPanelProps) {
  return (
    <div className="panel">
      <div className="panel-hd">{isOurTurn ? "Our Turn" : "Waiting For Turn"}</div>
      <div className="panel-bd">
        {/* Show the latest dice result, or a dash before any roll happens */}
        <div className="die-number">{diceValue ?? "-"}</div>
        {/* The page decides whether rolling is allowed; this button only reflects that state */}
        <button className="roll-btn" onClick={onRoll} disabled={!canRoll || isSubmitting}>
          {isSubmitting && canRoll ? "Rolling..." : "Roll"}
        </button>
        <div className="roll-hist">
          Recent:
          {recentRolls.length === 0
            ? " None"
            : recentRolls.map((roll, index) => (
                <span key={`${roll}-${index}`} className="rp">
                  {roll}
                </span>
              ))}
        </div>
        {pendingTokenIds.length > 0 && (
          /*
              CHANGE: LEGAL MOVE BUTTONS
              We only show token buttons for moves that the server has already declared legal.
          */
          <div className="move-options">
            <div className="mo-label">Legal moves for this roll</div>
            <div className="tok-btns">
              {pendingTokenIds.map((tokenId) => (
                <button
                  key={tokenId}
                  className="tok-btn"
                  onClick={() => onMove(tokenId)}
                  disabled={isSubmitting}
                >
                  {tokenId}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
