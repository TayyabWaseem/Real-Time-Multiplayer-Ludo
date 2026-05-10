/**
 * Purpose:
 * We isolate the score summary here so the match page can present rankings and
 * local player stats without repeating count logic inline. The panel reads
 * directly from the server snapshot and shows our current standing at a glance.
 */

import {
  countBoardTokens,
  countFinishedTokens,
  countHomeTokens,
  getPlayerDisplayName,
} from "./formatters";
import type { PlayerState } from "./types";

// ---- PROPS ----
// The page sends the full player list and we derive local stats here.
interface ScorePanelProps {
  players: PlayerState[];
  localUsername: string;
}

export function ScorePanel({ players, localUsername }: ScorePanelProps) {
  // Try to show our own stats first. If we are missing, fall back to the first player.
  const localPlayer = players.find((player) => player.username === localUsername) ?? players[0];

  return (
    <div className="panel">
      <div className="panel-hd">Scores And Stats</div>
      <div className="panel-bd">
        {localPlayer && (
          <div className="score-grid">
            <div className="score-cell">
              <div className="sc-label">Tokens Finished</div>
              <div className="sc-value">{countFinishedTokens(localPlayer)}</div>
            </div>
            <div className="score-cell">
              <div className="sc-label">Captures</div>
              <div className="sc-value">{localPlayer.captures}</div>
            </div>
            <div className="score-cell">
              <div className="sc-label">Turns Taken</div>
              <div className="sc-value">{localPlayer.turnsTaken}</div>
            </div>
            <div className="score-cell">
              <div className="sc-label">On Board</div>
              <div className="sc-value">{countBoardTokens(localPlayer)}</div>
            </div>
          </div>
        )}
        <div className="standings-wrap">
          <div className="standings-title">Standings</div>
          {players
            .slice()
            .sort((left, right) => {
              // Finished ranks win over unfinished players, then we sort by tokens finished.
              if (left.rank !== null && right.rank !== null) {
                return left.rank - right.rank;
              }
              if (left.rank !== null) return -1;
              if (right.rank !== null) return 1;
              return countFinishedTokens(right) - countFinishedTokens(left);
            })
            .map((player, index) => (
              <div key={player.username} className="standing-row">
                <span className="s-rank">{player.rank ?? index + 1}.</span>
                <div className={`p-dot dot-${player.color}`} />
                <span className="flex-1">{getPlayerDisplayName(player, localUsername)}</span>
                <strong>{countFinishedTokens(player)} fin</strong>
              </div>
            ))}
        </div>
        {localPlayer && (
          <div className="p-stats mt-10">
            Home tokens: {countHomeTokens(localPlayer)} | Recent sixes: {localPlayer.sixesRolled}
          </div>
        )}
      </div>
    </div>
  );
}
