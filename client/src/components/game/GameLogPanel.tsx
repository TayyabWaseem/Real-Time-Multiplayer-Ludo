/**
 * Purpose:
 * We render the chronological game log here so all rule-driven events from the
 * server have a dedicated place in the UI. This keeps dice, captures, and finish
 * messages distinct from free-form player chat.
 */

import { formatShortTime } from "./formatters";
import type { LogEntry } from "./types";

// ---- PROPS ----
// Logs are read-only output from the authoritative server game engine.
interface GameLogPanelProps {
  logs: LogEntry[];
}

export function GameLogPanel({ logs }: GameLogPanelProps) {
  return (
    <div className="panel">
      <div className="panel-hd">Game Log</div>
      <div className="game-log">
        {logs.map((entry) => (
          <div key={entry.id} className={`log-entry ${entry.kind}`.trim()}>
            <span className="log-time">{formatShortTime(entry.timestamp)}</span>
            <div className={`log-dot ${entry.color ? `log-dot-${entry.color}` : ""}`.trim()} />
            <span className="log-text">{entry.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
