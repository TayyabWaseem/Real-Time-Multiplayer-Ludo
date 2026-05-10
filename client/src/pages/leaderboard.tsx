// ---- IMPORTS ----
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

import { Navbar } from "../components/Navbar";
import "../assets/styles.css";
import "../assets/leaderboard.css";

// ---- TYPES ----
interface LeaderboardEntry {
  username: string;
  gamesPlayed: number;
  coins: number;
}

interface NavbarUser {
  username?: string;
  coins?: number;
}

interface LeaderboardRowPayload {
  username?: string;
  totalGames?: number;
  gamesPlayed?: number;
  games?: number;
  coins?: number;
}

interface LeaderboardResponse {
  entries?: LeaderboardRowPayload[];
}

// ---- COMPONENT ----
function Leaderboard() {
  // Exam-Reference: `useState` holds the list and filters; React re-renders the table
  // whenever these values change, so the UI is always derived from state.
  // Initialized as empty so we don't flash mock data.
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [user, setUser] = useState<NavbarUser>({ username: "Player", coins: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Exam-Reference: `useEffect` runs once on mount to hydrate the navbar from
  // localStorage, which is where the auth flow saved the logged-in user.
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  // Exam-Reference: Leaderboard data should come from the server (never direct DB access
  // in React). This call will hit a REST endpoint and hydrate the table from MongoDB.
  useEffect(() => {
    let isMounted = true;

    const fetchLeaderboard = async () => {
      setIsLoading(true);
      setError("");

      try {
        const response = await axios.get<LeaderboardResponse | LeaderboardRowPayload[]>(
          "http://localhost:8000/api/users/leaderboard",
        );
        const rows = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.entries)
            ? response.data.entries
            : [];

        const mapped = rows
          .map((row: LeaderboardRowPayload) => ({
            username: row.username ?? "Unknown",
            gamesPlayed: row.totalGames ?? row.gamesPlayed ?? row.games ?? 0,
            coins: row.coins ?? 0,
          }))
          .filter((row) => row.username !== "Unknown");

        if (isMounted) {
          setEntries(mapped);
        }
      } catch (err: unknown) {
        if (isMounted) {
          if (axios.isAxiosError(err)) {
            setError(err?.response?.data?.message || "Leaderboard API not available yet.");
          } else {
            setError("Leaderboard API not available yet.");
          }
          setEntries([]);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchLeaderboard();

    return () => {
      isMounted = false;
    };
  }, []);

  // Exam-Reference: `useMemo` caches derived data (filtered/paged rows) so we
  // do not recompute on unrelated renders.
  const filteredEntries = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) {
      return entries;
    }
    return entries.filter((entry) => entry.username.toLowerCase().includes(term));
  }, [entries, searchTerm]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));

  const pageEntries = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredEntries.slice(start, start + pageSize);
  }, [filteredEntries, currentPage]);

  // Exam-Reference: When the search term changes, we reset to page 1 so the
  // user never lands on an empty page slice.
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const localUsername = user.username ? user.username.toLowerCase() : "";

  const formatRankLabel = (rankIndex: number) => {
    if (rankIndex === 0) return "🥇 1st";
    if (rankIndex === 1) return "🥈 2nd";
    if (rankIndex === 2) return "🥉 3rd";
    return `${rankIndex + 1}th`;
  };

  return (
    <div className="page">
      {/* Exam-Reference: The shared navbar keeps the auth/logout flow centralized. */}
      <Navbar user={user} />

      <div className="leaderboard-container">
        <div className="leaderboard-header">
          <div className="header-top">
            <h2>Global Leaderboard</h2>
            <Link to="/home" className="back-link">
              ← Back to Home
            </Link>
          </div>

          <div className="search-section">
            {/* Exam-Reference: Controlled input keeps the query in React state so
                filtering stays deterministic and testable. */}
            <input
              type="text"
              id="search-input"
              className="search-input"
              placeholder="Search by username..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>
        </div>

        <div className="leaderboard-wrapper">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th className="rank-col">Rank</th>
                <th className="name-col">Username</th>
                <th className="games-col">Games Played</th>
                <th className="coins-col">Coins</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td className="text-center" colSpan={4}>
                    Loading leaderboard...
                  </td>
                </tr>
              ) : pageEntries.length === 0 ? (
                <tr>
                  <td className="text-center" colSpan={4}>
                    {error || "No players matched your search."}
                  </td>
                </tr>
              ) : (
                pageEntries.map((entry, index) => {
                  const absoluteIndex = (currentPage - 1) * pageSize + index;
                  const isLocalUser =
                    localUsername !== "" && entry.username.toLowerCase() === localUsername;
                  return (
                    <tr key={`${entry.username}-${entry.coins}`} className={isLocalUser ? "highlight" : ""}>
                      <td className="rank">{formatRankLabel(absoluteIndex)}</td>
                      <td className="username">{entry.username}</td>
                      <td className="games">{entry.gamesPlayed}</td>
                      <td className="coins">{entry.coins}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <button
            className="page-btn prev"
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
          >
            ← Previous
          </button>
          <span className="page-info">
            Page {currentPage} of {totalPages}
          </span>
          <button
            className="page-btn next"
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}

export default Leaderboard;