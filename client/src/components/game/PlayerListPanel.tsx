/**
 * Purpose:
 * We render the per-player summary cards here so the match page can stay focused
 * on live state coordination. Each card derives counts and rank directly from
 * the authoritative snapshot we receive from the server.
 */

import { countBoardTokens, countFinishedTokens, countHomeTokens, getPlayerDisplayName } from "./formatters";
import type { PlayerState } from "./types";

// ---- PROPS ----
// We pass the player list and the current-turn identity from the parent page.
interface PlayerListPanelProps {
  players: PlayerState[];
  currentPlayerName: string | null;
  localUsername: string;
}

export function PlayerListPanel({
  players,
  currentPlayerName,
  localUsername,
}: PlayerListPanelProps) {
  return (
    <div className="panel">
      <div className="panel-hd">Players</div>
      <div className="panel-bd">
        {players.map((player) => {
          // Mark the active player so the sidebar always mirrors the real turn owner.
          const isActive = player.username === currentPlayerName;
          const isLocalPlayer = player.username === localUsername;
          return (
            <div
              key={player.username}
              className={`player-card ${isActive ? "active" : ""} ${player.rank !== null ? "out" : ""}`.trim()}
            >
              {isActive && <span className="active-badge">{isLocalPlayer ? "Our Turn" : "Playing"}</span>}
              <div className="p-name">
                <div className={`p-dot dot-${player.color}`} />
                {getPlayerDisplayName(player, localUsername)}
              </div>
              <div className="p-stats">
                On board: {countBoardTokens(player)} | Home: {countHomeTokens(player)} | Fin:{" "}
                {countFinishedTokens(player)}
              </div>
              <div className="p-stats">
                Captures: {player.captures} | Sixes: {player.sixesRolled} | Rank: {player.rank ?? "-"}
              </div>
              <div className="prog-wrap">
                <div
                  className={`prog-fill bg-${player.color}`}
                  style={{ width: `${(countFinishedTokens(player) / 4) * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
