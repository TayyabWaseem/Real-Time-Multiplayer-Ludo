/**
 * Purpose:
 * We use this page as the coordinator for the live match. It joins the socket
 * room, subscribes to authoritative server snapshots, and hands that data to
 * small presentational game components instead of rendering the full game screen
 * inline.
 */

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { ChatPanel } from "../components/game/ChatPanel";
import { GameBoard } from "../components/game/GameBoard";
import { GameLogPanel } from "../components/game/GameLogPanel";
import { GameTopBar } from "../components/game/GameTopBar";
import { PlayerListPanel } from "../components/game/PlayerListPanel";
import { ScorePanel } from "../components/game/ScorePanel";
import { TurnPanel } from "../components/game/TurnPanel";
import { VictoryOverlay } from "../components/game/VictoryOverlay";
import { formatClock } from "../components/game/formatters";
import type { PublicGameSnapshot } from "../components/game/types";
import { Navbar } from "../components/Navbar";
import { socket } from "../socket";
import "../assets/game.css";
import "../assets/game-components.css";
import "../assets/styles.css";

const EMPTY_GAME_STATE: PublicGameSnapshot = {
  gameId: "",
  status: "waiting",
  maxPlayers: 4,
  players: [],
  currentTurnIndex: 0,
  currentPlayer: null,
  lastRoll: null,
  pendingMoveTokenIds: [],
  winner: null,
  rankings: [],
  turnNumber: 1,
  turnDeadline: null,
  startedAt: null,
  finishedAt: null,
  chat: [],
  logs: [],
};

function Game() {
  const { gameId } = useParams();
  const navigate = useNavigate();
  // ---- STATE ----
  // We keep one canonical snapshot from the server and derive the whole screen from it.
  const [gameState, setGameState] = useState<PublicGameSnapshot>(EMPTY_GAME_STATE);
  const [chatDraft, setChatDraft] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const savedUser = localStorage.getItem("user");
  const localUsername = savedUser ? JSON.parse(savedUser).username ?? "Guest" : "Guest";

  // ---- LIFECYCLE ----
  useEffect(() => {
    if (!gameId) {
      navigate("/home");
      return;
    }

    if (!socket.connected) {
      socket.connect();
    }

    // Joining here ensures refresh/reconnect flows resubscribe to the same room state.
    socket.emit("room:join", { gameId, username: localUsername });

    const handleState = (nextState: PublicGameSnapshot) => {
      // Every board, panel, and overlay reads from this snapshot update.
      setGameState(nextState);
      setIsSubmitting(false);
      setError("");
    };

    const handleError = (payload: { message: string }) => {
      setError(payload.message);
      setIsSubmitting(false);
    };

    const handleGameOver = (payload: { gameId: string; winner: string | null; rankings: string[] }) => {
      if (payload.gameId !== gameId) {
        return;
      }

      // Exam-Reference: This event is the server's "final result" broadcast,
      // so we snapshot the winner/rankings even if a late game:state arrives.
      setGameState((previous) => ({
        ...previous,
        status: "finished",
        winner: payload.winner,
        rankings: payload.rankings,
      }));
    };

    socket.on("game:state", handleState);
    socket.on("game:error", handleError);
    socket.on("game:over", handleGameOver);

    return () => {
      socket.off("game:state", handleState);
      socket.off("game:error", handleError);
      socket.off("game:over", handleGameOver);
    };
  }, [gameId, localUsername, navigate]);

  useEffect(() => {
    // The timer display is derived client-side from the server deadline timestamp.
    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, 500);

    return () => window.clearInterval(intervalId);
  }, []);

  const localPlayer = gameState.players.find((player) => player.username === localUsername) ?? null;
  const isOurTurn = gameState.currentPlayer === localUsername;
  const timerText =
    gameState.turnDeadline === null ? "--:--" : formatClock(Math.ceil((gameState.turnDeadline - now) / 1000));
  const pendingMoveTokenIds = isOurTurn ? gameState.pendingMoveTokenIds : [];

  // ---- HANDLERS ----
  const handleRoll = () => {
    if (!gameId) {
      return;
    }

    // We only request a roll; the server chooses the number and validates turn ownership.
    setIsSubmitting(true);
    socket.emit("game:roll", { gameId });
  };

  const handleMove = (tokenId: string) => {
    if (!gameId) {
      return;
    }

    // Token selection is optimistic only in the UI; the server still validates legality.
    setIsSubmitting(true);
    socket.emit("game:move", { gameId, tokenId });
  };

  const handleSendChat = () => {
    if (!gameId || chatDraft.trim().length === 0) {
      return;
    }

    // Chat is folded into the same room snapshot stream as the game state.
    socket.emit("game:chat", { gameId, text: chatDraft });
    setChatDraft("");
  };

  const handleLeaveGame = () => {
    if (gameId) {
      // Exam-Reference: This tells the server to release our room slot instead of
      // relying on a raw socket disconnect.
      socket.emit("room:leave", { gameId });
    }
    navigate("/home");
  };

  return (
    <>
      <div className="page">
        <Navbar />
        {/* ---- TOP BAR ---- */}
        <GameTopBar
          gameId={gameId ?? "room"}
          modeLabel={`Classic (${gameState.players.length || 0} players)`}
          timerText={timerText}
          currentTurnLabel={gameState.currentPlayer ?? "Waiting"}
          onLeave={handleLeaveGame}
        />

        {error && <div className="game-error-banner">{error}</div>}

        <div className="layout">
          {/* ---- LEFT SIDEBAR ---- */}
          <aside>
            <TurnPanel
              isOurTurn={isOurTurn}
              diceValue={gameState.lastRoll}
              canRoll={gameState.status === "playing" && isOurTurn && gameState.lastRoll === null}
              isSubmitting={isSubmitting}
              recentRolls={localPlayer?.recentRolls ?? []}
              pendingTokenIds={pendingMoveTokenIds}
              onRoll={handleRoll}
              onMove={handleMove}
            />
            <PlayerListPanel
              players={gameState.players}
              currentPlayerName={gameState.currentPlayer}
              localUsername={localUsername}
            />
          </aside>

          {/* ---- BOARD AREA ---- */}
          <GameBoard
            players={gameState.players}
            actionableTokenIds={pendingMoveTokenIds}
            onTokenClick={handleMove}
          />

          {/* ---- RIGHT SIDEBAR ---- */}
          <aside>
            <ChatPanel
              chat={gameState.chat}
              draft={chatDraft}
              localUsername={localUsername}
              onDraftChange={setChatDraft}
              onSend={handleSendChat}
            />
            <GameLogPanel logs={gameState.logs} />
            <ScorePanel players={gameState.players} localUsername={localUsername} />
          </aside>
        </div>
      </div>

      {/* ---- VICTORY OVERLAY ---- */}
      <VictoryOverlay
        open={gameState.status === "finished"}
        winner={gameState.winner}
        rankings={gameState.rankings}
        onLeave={handleLeaveGame}
      />
    </>
  );
}

export default Game;
