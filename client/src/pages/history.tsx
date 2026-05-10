// ---- IMPORTS ----
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

import { Navbar } from "../components/Navbar";
import "../assets/styles.css";
import "../assets/history.css";

// ---- TYPES ----
interface HistoryEntry {
  gameId: string;
  playedAt: string;
  playersLabel: string;
  finishLabel: string;
  finishClass: string;
  coinsEarned: number;
  totalPlayers?: number;
  playersOrdered?: HistoryPlayer[];
  finishOrderLabel?: string;
}

interface NavbarUser {
  username?: string;
  coins?: number;
}

interface HistoryPlayer {
  username?: string;
  color?: string | null;
  rank?: number | null;
  coinsEarned?: number;
  coins_earned?: number;
}

interface HistoryRowPayload {
  gameId?: string;
  game_id?: string;
  _id?: string;
  finishedAt?: string | Date;
  finished_at?: string | Date;
  playedAt?: string | Date;
  startedAt?: string | Date;
  totalPlayers?: number;
  total_players?: number;
  rank?: number | null;
  finishPosition?: number | null;
  finish_position?: number | null;
  coinsEarned?: number;
  coins_earned?: number;
  playersOrdered?: HistoryPlayer[];
  players_ordered?: HistoryPlayer[];
  players?: HistoryPlayer[];
}

interface HistoryResponse {
  history?: HistoryRowPayload[];
}

// ---- COMPONENT ----
function History() {
  // Exam-Reference: `useState` holds the match list so React can render it as
  // a pure function of state. Initialized as an empty array so we don't flash fake data.
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [user, setUser] = useState<NavbarUser>({ username: "Player", coins: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const buildPositionMeta = (rank: number | null) => {
    if (rank === 1) return { label: "1st Place 🥇", className: "position-1st" };
    if (rank === 2) return { label: "2nd Place 🥈", className: "position-2nd" };
    if (rank === 3) return { label: "3rd Place 🥉", className: "position-3rd" };
    if (rank === 4) return { label: "4th Place", className: "position-4th" };
    return { label: "Unranked", className: "position-4th" };
  };

  const formatPlayersLabel = (players: HistoryPlayer[], totalPlayers: number, localUsername: string) => {
    if (!Array.isArray(players) || players.length === 0) {
      return "Players unavailable";
    }

    const normalizedPlayers = [...players];
    while (normalizedPlayers.length < 4) {
      normalizedPlayers.push({ username: "-", color: null, rank: null });
    }

    const labelList = normalizedPlayers.map((player) => {
      const rawName = player.username ?? "-";
      if (rawName === "-") {
        return "-";
      }

      const isYou = localUsername && rawName.toLowerCase() === localUsername.toLowerCase();
      const color = player.color ? ` (${player.color[0].toUpperCase()}${player.color.slice(1)})` : "";
      return `${isYou ? "You" : rawName}${color}`;
    });

    const playersCount = totalPlayers > 0 ? totalPlayers : Math.min(players.length, 4);
    return `${playersCount} players: ${labelList.join(", ")}`;
  };

  const formatPlayedAt = (value: string | Date | undefined) => {
    if (!value) return "Date unavailable";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
  };

  const formatFinishOrder = (players: HistoryPlayer[]) => {
    const normalizedPlayers = [...players];
    while (normalizedPlayers.length < 4) {
      normalizedPlayers.push({ username: "-", color: null, rank: null });
    }

    return normalizedPlayers
      .map((player, index) => {
        const rankLabel = index === 0 ? "1st" : index === 1 ? "2nd" : index === 2 ? "3rd" : "4th";
        const rawName = player.username ?? "-";
        if (rawName === "-") {
          return `${rankLabel}: -`;
        }
        const color = player.color ? ` (${player.color[0].toUpperCase()}${player.color.slice(1)})` : "";
        return `${rankLabel}: ${rawName}${color}`;
      })
      .join(", ");
  };

  // Exam-Reference: This hook hydrates the navbar with the session user that
  // the auth flow stored in localStorage.
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  // Exam-Reference: History data must come from the server so the client does
  // not touch MongoDB directly. We call a REST endpoint and map the response
  // into the exact shape the UI needs.
  useEffect(() => {
    let isMounted = true;
    const storedUser = localStorage.getItem("user");
    const parsedUser = storedUser ? (JSON.parse(storedUser) as NavbarUser) : null;
    const username = parsedUser?.username ?? "";

    const fetchHistory = async () => {
      setIsLoading(true);
      setError("");

      if (!username) {
        if (isMounted) {
            setEntries([]);
            setIsLoading(false);
        }
        return;
      }

      try {
        const response = await axios.get<HistoryResponse | HistoryRowPayload[]>(
          `http://localhost:8000/api/users/history/${encodeURIComponent(username)}`,
        );

        const rows = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.history)
            ? response.data.history
            : [];

        const mapped = rows.map((row: HistoryRowPayload) => {
          const rankValue = row.rank ?? row.finishPosition ?? row.finish_position ?? null;
          const positionMeta = buildPositionMeta(rankValue);
          const totalPlayers = row.totalPlayers ?? row.total_players ?? 0;

          const rawPlayers = Array.isArray(row.playersOrdered)
            ? row.playersOrdered
            : Array.isArray(row.players_ordered)
              ? row.players_ordered
              : Array.isArray(row.players)
                ? row.players
                : [];

          // Exam-Reference: We order by rank so the label matches the finish order.
          const orderedPlayers = [...rawPlayers].sort((left, right) => {
            const leftRank = left.rank ?? 99;
            const rightRank = right.rank ?? 99;
            return leftRank - rightRank;
          });

          const coinsEarned =
            row.coinsEarned ??
            row.coins_earned ??
            orderedPlayers.find((player) =>
              typeof player.username === "string"
                ? player.username.toLowerCase() === username.toLowerCase()
                : false,
            )?.coins_earned ??
            0;

          const playersLabel = formatPlayersLabel(orderedPlayers, totalPlayers, username);
          const finishOrderLabel = formatFinishOrder(orderedPlayers);

          return {
            gameId: row.gameId ?? row.game_id ?? row._id ?? "-",
            playedAt: formatPlayedAt(row.finishedAt ?? row.finished_at ?? row.playedAt ?? row.startedAt),
            playersLabel,
            finishLabel: positionMeta.label,
            finishClass: positionMeta.className,
            coinsEarned,
            totalPlayers,
            playersOrdered: orderedPlayers,
            finishOrderLabel,
          } as HistoryEntry;
        });

        if (isMounted) {
          setEntries(mapped);
        }
      } catch (err: unknown) {
        if (isMounted) {
          if (axios.isAxiosError(err)) {
            setError(err?.response?.data?.message || "History API not available yet.");
          } else {
            setError("History API not available yet.");
          }
          setEntries([]);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchHistory();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="page">
      {/* Exam-Reference: Shared navbar keeps auth and logout logic in one place. */}
      <Navbar user={user} />

      <div className="history-container">
        <div className="history-header">
          <div className="header-top">
            <h2>Game History</h2>
            <Link to="/home" className="back-link">
              ← Back to Home
            </Link>
          </div>
          <p className="header-subtitle">Review all your past matches</p>
        </div>

        <div className="history-list">
          {isLoading ? (
            <div className="history-item">
              <div className="game-details">
                <div className="detail-row">
                  <span className="label">Loading:</span>
                  <span className="value">Fetching match history...</span>
                </div>
              </div>
            </div>
          ) : entries.length === 0 ? (
            <div className="history-item">
              <div className="game-details">
                <div className="detail-row">
                  <span className="label">Empty:</span>
                  <span className="value">{error || "No matches recorded yet."}</span>
                </div>
              </div>
            </div>
          ) : (
            entries.map((entry) => (
              <div key={entry.gameId} className="history-item">
                <div className="game-header">
                  <span className="game-id">Game #{entry.gameId}</span>
                  <span className="game-date">{entry.playedAt}</span>
                </div>
                <div className="game-details">
                  <div className="detail-row">
                    <span className="label">Players:</span>
                    <span className="value">{entry.playersLabel}</span>
                  </div>
                  <div className="detail-row">
                    <span className="label">Finish Position:</span>
                    <span className={`value ${entry.finishClass}`}>{entry.finishLabel}</span>
                  </div>
                  <div className="detail-row">
                    <span className="label">Coins Earned:</span>
                    <span className="coins">+{entry.coinsEarned}</span>
                  </div>
                  {entry.finishOrderLabel && (
                    <div className="detail-row">
                      <span className="label">Finish Order:</span>
                      <span className="value">{entry.finishOrderLabel}</span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default History;