/**
 * Purpose:
 * We use this page as the waiting room before a match starts. It joins a named
 * room, shows the current player list from the server, and hands off to the live
 * game route once the server confirms the match has started.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { socket } from "../socket";
import { Navbar } from "../components/Navbar";

interface LobbyPlayer {
  username: string;
  color: "red" | "blue" | "green" | "yellow";
  connected: boolean;
  isBot: boolean;
}

function Lobby() {
  const navigate = useNavigate();
  // ---- STATE ----
  // These state slices drive the waiting-room UI while the server manages room membership.
  const [messages, setMessages] = useState<string[]>([]);
  const [players, setPlayers] = useState<LobbyPlayer[]>([]);
  const [canStart, setCanStart] = useState(false);
  const [gameId, setGameId] = useState<string | null>(null);

  const savedUser = localStorage.getItem("user");
  const localUsername = savedUser ? JSON.parse(savedUser).username ?? "Guest" : "Guest";

  // ---- LIFECYCLE ----
  useEffect(() => {
    if (!socket.connected) {
      socket.connect();
    }

    if (!gameId) {
      // Exam-Reference: The server owns lobby ids. We request one here and wait
      // for the server to respond with the assigned game id before joining.
      socket.emit("room:create", { username: localUsername });
    }

    // 2. Listen for the server shouting back to the room
    const handleRoomMessage = (message: string) => {
      setMessages((previous) => [...previous, message].slice(-8));
    };

    const handleLobbyUpdate = (payload: {
      players: LobbyPlayer[];
      canStart: boolean;
      status: string;
      gameId: string;
    }) => {
      setPlayers(payload.players);
      setCanStart(payload.canStart);

      if (!gameId) {
        setGameId(payload.gameId);
      }

      // If the room already moved into playing state, we follow it immediately.
      if (payload.status === "playing") {
        navigate(`/newgame/${payload.gameId}`);
      }
    };

    const handleCreated = (payload: { gameId: string }) => {
      // Exam-Reference: The lobby id comes from the server, not from the client.
      setGameId(payload.gameId);
    };

    const handleStarted = (payload: { gameId: string }) => {
      navigate(`/newgame/${payload.gameId}`);
    };

    socket.on("room:message", handleRoomMessage);
    socket.on("lobby:update", handleLobbyUpdate);
    socket.on("room:created", handleCreated);
    socket.on("game:started", handleStarted);

    // 3. Cleanup: Stop listening if we leave this page
    return () => {
      socket.off("room:message", handleRoomMessage);
      socket.off("lobby:update", handleLobbyUpdate);
      socket.off("room:created", handleCreated);
      socket.off("game:started", handleStarted);
    };
  }, [gameId, localUsername, navigate]);

  // ---- HANDLERS ----
  const handleStartGame = () => {
    // The server decides whether the room is actually allowed to start.
    if (!gameId) {
      return;
    }

    socket.emit("game:start", { gameId });
  };

  const handleLeaveLobby = () => {
    // Exam-Reference: Leaving the lobby uses a socket event so the server
    // removes our slot immediately instead of waiting for a disconnect.
    if (gameId) {
      socket.emit("room:leave", { gameId });
    }
    navigate("/home");
  };

  return (
    <div className="page">
      <Navbar />
      <div className="lobby-container">
        <div className="lobby-header">
          <h1 className="lobby-title">LUDO</h1>
          <p className="lobby-subtitle">Classic Board Game Experience</p>
        </div>

        <div className="lobby-card">
          <h2>Game Lobby: {gameId ?? "Loading..."}</h2>

          {/*
              CHANGE 4: THE LIVE MESSAGE BOX
              This box maps over our `messages` state array.
              Every time the server sends a message, React adds a new line here instantly.
          */}
          <div
            style={{
              background: "#eee",
              padding: "10px",
              borderRadius: "5px",
              marginBottom: "15px",
              maxHeight: "100px",
              overflowY: "auto",
            }}
          >
            <h4 style={{ margin: "0 0 5px 0", fontSize: "14px", color: "#555" }}>Live Server Activity</h4>
            {messages.length === 0 ? <p style={{ margin: 0, fontSize: "12px" }}>Waiting for players...</p> : null}
            {messages.map((message, index) => (
              <p
                key={`${message}-${index}`}
                style={{ color: "green", fontWeight: "bold", margin: "2px 0", fontSize: "12px" }}
              >
                {message}
              </p>
            ))}
          </div>

          <div className="players-grid">
            {Array.from({ length: 4 }, (_, index) => {
              const player = players[index];
              return (
                <div key={index} className={`player-slot ${player ? "filled" : "empty"}`}>
                  <div className="player-slot-label">Player {index + 1}</div>
                  <div className="player-slot-name">
                    {player ? `${player.username}${player.isBot ? " (Bot)" : ""}` : "Waiting..."}
                  </div>
                  <div className={`player-slot-color ${player?.color ?? "none"}`} />
                </div>
              );
            })}
          </div>

          {/*
              CHANGE 5: THE START BUTTON
              Clicking it does not navigate directly.
              It asks the server to start the room, and then we navigate only after the server confirms.
          */}
          <button
            className="start-button"
            id="start-btn"
            onClick={handleStartGame}
            disabled={!canStart || !gameId}
          >
            Start Game ({players.length}/4 Players)
          </button>

          <div className="lobby-footer">
            {/*
                CHANGE 6: THE BACK BUTTON
                This sends us safely back to the authenticated dashboard instead of relying on browser history.
            */}
            <button className="back-button" onClick={handleLeaveLobby}>
              Go Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Lobby;
