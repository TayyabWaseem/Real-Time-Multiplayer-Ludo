/**
 * Purpose:
 * We render the end-of-game overlay here so the page container only decides when
 * the match is over. The component summarizes the winner and rankings and gives
 * us one clear exit path back to the dashboard.
 */

// ---- PROPS ----
// The page decides when the overlay opens and what result text it should show.
interface VictoryOverlayProps {
  open: boolean;
  winner: string | null;
  rankings: string[];
  onLeave: () => void;
}

export function VictoryOverlay({ open, winner, rankings, onLeave }: VictoryOverlayProps) {
  if (!open) {
    return null;
  }

  return (
    // The overlay lives outside the page layout so it can fully cover the match screen.
    <div className="victory-overlay game-overlay-open">
      <div className="victory-card">
        <div className="vc-trophy">Win</div>
        <h2>Match Complete</h2>
        <div className="vc-winner">{winner ?? "Winner pending"}</div>
        <div className="vc-stats">
          Final order:
          <br />
          {rankings.length > 0 ? rankings.join(" -> ") : "No ranking data available."}
        </div>
        <div className="vc-actions">
          <button className="btn btn-muted" onClick={onLeave}>
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
