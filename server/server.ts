/**
 * Purpose:
 * We bootstrap Express, MongoDB, and Socket.IO here, and we keep the socket
 * handlers thin by delegating real gameplay rules to our server-side Ludo
 * engine. This file is responsible for room membership, event wiring, and
 * broadcasting authoritative snapshots to every client in a game room.
 */

// STARTUP FILE ---- HTTP, Socket.IO, dotenv, MongoDB
// Mongoose defines the shape of data in MongoDB

import http from "http";
import dns from "node:dns";
import mongoose from "mongoose";
import { config } from "dotenv";
import { Server } from "socket.io";

import { app } from "./app";
import Game from "./models/Game";
import { User } from "./models/User";
import {
  addPlayerChat,
  canStartGame,
  chooseBotMove,
  getCurrentPlayer,
  getPublicSnapshot,
  joinGame,
  markPlayerDisconnected,
  moveCurrentPlayerToken,
  removeLobbyPlayer,
  rollForCurrentPlayer,
  scheduleTurn,
  startGame,
} from "./game/engine";
import { deleteGame, getGame, getOrCreateGame } from "./game/store";
import type {
  ChatPayload,
  CreateRoomPayload,
  JoinRoomPayload,
  LeaveRoomPayload,
  MoveTokenPayload,
  RollDicePayload,
  ServerGameState,
  StartGamePayload,
} from "./game/types";

// ---- GOOGLE DNS ----
dns.setServers(["8.8.8.8", "8.8.4.4"]);
// --------------------

config({ path: "./config.env" });

// ---- SERVER + SOCKET CONNECT----
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

function createRoomId(): string {
  // Exam-Reference: Hardcoded 2-Lobby System.
  // We explicitly check main-lobby-1. If it's full or playing, we check main-lobby-2.
  
  // Check Lobby 1
  const game1 = getGame("main-lobby");
  if (!game1 || (game1.status === "waiting" && game1.players.length < 4)) {
    return "main-lobby-1";
  }

  // Check Lobby 2
  const game2 = getGame("main-lobby-1");
  if (!game2 || (game2.status === "waiting" && game2.players.length < 4)) {
    return "main-lobby-2";
  }

  // If both lobbies are full or currently in the middle of a match:
  throw new Error("All servers are currently full! Please wait for a match to finish.");
}

// ---- GAME PERSISTENCE ----
// Exam-Reference: These helpers translate the in-memory match state into MongoDB
// records and user stat updates. We only run them after the match ends.
function getCoinsAwarded(totalPlayers: number, rank: number | null): number {
  if (!rank) {
    return 0;
  }

  const rewardsByPlayers: Record<number, number[]> = {
    4: [100, 50, 25, 0],
    3: [50, 25, 0],
    2: [25, 0],
  };

  const rewards = rewardsByPlayers[totalPlayers] ?? [];
  return rewards[rank - 1] ?? 0;
}

async function persistFinishedGame(game: ServerGameState): Promise<void> {
  const totalPlayers = game.players.length;
  const startedAt = game.startedAt ? new Date(game.startedAt) : new Date();
  const finishedAt = game.finishedAt ? new Date(game.finishedAt) : new Date();

  const playerDocs: {
    user_id?: unknown;
    username: string;
    color: string;
    rank: number | null;
    coins_earned: number;
  }[] = [];

  for (const player of game.players) {
    const coinsEarned = getCoinsAwarded(totalPlayers, player.rank);
    const user = await User.findOne({ username: player.username });

    if (user) {
      // Exam-Reference: We update totals once per finished game so leaderboard
      // sorting stays deterministic.
      user.totalGames = (user.totalGames ?? 0) + 1;
      if (player.rank === 1) {
        user.wins = (user.wins ?? 0) + 1;
      }
      user.coins = (user.coins ?? 0) + coinsEarned;
      await user.save();
    }

    playerDocs.push({
      user_id: user?._id,
      username: player.username,
      color: player.color,
      rank: player.rank ?? null,
      coins_earned: coinsEarned,
    });
  }

  const gameDoc = new Game({
    total_players: totalPlayers,
    players: playerDocs,
    status: game.status,
    started_at: startedAt,
    finished_at: finishedAt,
  });

  await gameDoc.save();
}

function emitGameError(socketId: string, message: string): void {
  // Errors are sent only to the socket that triggered them.
  io.to(socketId).emit("game:error", { message });
}

function emitGameOver(game: ServerGameState): void {
  // Exam-Reference: This event is a single "match finished" broadcast so
  // clients can show the final standings without polling.
  io.to(game.gameId).emit("game:over", {
    gameId: game.gameId,
    winner: game.winner,
    rankings: game.rankings,
  });
}

function broadcastLobby(gameId: string): void {
  const game = getGame(gameId);
  if (!game) {
    return;
  }

  // The lobby gets a lightweight summary instead of the full match snapshot.
  io.to(gameId).emit("lobby:update", {
    gameId,
    status: game.status,
    canStart: canStartGame(game),
    players: game.players.map((player) => ({
      username: player.username,
      color: player.color,
      connected: player.connected,
      isBot: player.isBot,
    })),
  });
}

function broadcastState(gameId: string): void {
  const game = getGame(gameId);
  if (!game) {
    return;
  }

  // Every gameplay screen re-renders from this authoritative snapshot.
  io.to(gameId).emit("game:state", getPublicSnapshot(game));

  // Exam-Reference: Persist results once per finished match so history/leaderboard
  // can be rebuilt from MongoDB later.
  if (game.status === "finished" && !game.persisted) {
    emitGameOver(game);
    game.persisted = true;
    persistFinishedGame(game).catch((error) => {
      console.error("[DB ERROR] Failed to persist game:", error);
    });
  }

  scheduleTurn(game, handleTurnTimeout);
}

function syncRoom(gameId: string): void {
  broadcastLobby(gameId);
  broadcastState(gameId);
}

function handleTurnTimeout(gameId: string): void {
  const game = getGame(gameId);
  if (!game || game.status !== "playing") {
    return;
  }

  try {
    // On timeout we let the fallback bot finish the turn so the room does not stall.
    const botDecision = chooseBotMove(game);

    if (botDecision.type === "roll") {
      rollForCurrentPlayer(game);
    } else if (botDecision.type === "move" && botDecision.tokenId) {
      moveCurrentPlayerToken(game, botDecision.tokenId);
    } else {
      const currentPlayer = getCurrentPlayer(game);
      if (!currentPlayer) {
        return;
      }

      if (game.lastRoll === null) {
        rollForCurrentPlayer(game);
      } else if (game.pendingMoveTokenIds.length > 0) {
        moveCurrentPlayerToken(game, game.pendingMoveTokenIds[0]);
      }
    }

    broadcastState(gameId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Turn timer failed.";
    console.error(`[TIMEOUT] ${message}`);
  }
}

// ---- SOCKET EVENTS ----
io.on("connection", (socket) => {
  // this runs every time a new browser connects to the server
  console.log(`[SOCKET] Connected ${socket.id}`);
  let currentGameId: string | null = null;
  let currentUsername: string | null = null;

  // 1. ---- LOBBY JOIN ----
  socket.on("room:join", (rawPayload: JoinRoomPayload | string) => {
    try {
      // We still support the old string-only join payload so the lobby does not break mid-refactor.
      const payload: JoinRoomPayload =
        typeof rawPayload === "string"
          ? { gameId: rawPayload, username: `Player-${socket.id.slice(0, 4)}` }
          : rawPayload;

      const { gameId, username } = payload;
      const game = getOrCreateGame(gameId);
      const result = joinGame(game, username, socket.id);

      currentGameId = gameId;
      currentUsername = result.player.username;
      socket.join(gameId);

      io.to(gameId).emit(
        "room:message",
        result.isReconnect
          ? `${result.player.username} rejoined the room.`
          : `${result.player.username} joined the room.`,
      );

      syncRoom(gameId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "We could not join the room.";
      emitGameError(socket.id, message);
    }
  });

  // 1b. ---- LOBBY CREATE ----
  socket.on("room:create", (payload: CreateRoomPayload) => {
    try {
      const username = payload?.username?.trim();
      if (!username) {
        throw new Error("Username is required to create a room.");
      }

      const gameId = createRoomId();
      const game = getOrCreateGame(gameId);
      const result = joinGame(game, username, socket.id);

      currentGameId = gameId;
      currentUsername = result.player.username;
      socket.join(gameId);

      socket.emit("room:created", { gameId });
      io.to(gameId).emit("room:message", `${result.player.username} created the lobby.`);

      syncRoom(gameId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "We could not create the room.";
      emitGameError(socket.id, message);
    }
  });

  // 2. ---- GAME START ----
  socket.on("game:start", (payload: StartGamePayload) => {
    try {
      const game = getGame(payload.gameId);
      if (!game) {
        throw new Error("This room does not exist.");
      }

      // Starting the game only changes server state; clients react to the next snapshot.
      startGame(game);
      io.to(payload.gameId).emit("game:started", { gameId: payload.gameId });
      broadcastState(payload.gameId);
      broadcastLobby(payload.gameId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "We could not start the game.";
      emitGameError(socket.id, message);
    }
  });

  // 3. ---- DICE ROLL ----
  socket.on("game:roll", (payload: RollDicePayload) => {
    try {
      const game = getGame(payload.gameId);
      if (!game) {
        throw new Error("This room does not exist.");
      }

      // Only the socket that currently owns the turn can roll.
      const currentPlayer = getCurrentPlayer(game);
      if (!currentPlayer || currentPlayer.socketId !== socket.id) {
        throw new Error("Only the active player can roll.");
      }

      rollForCurrentPlayer(game);
      broadcastState(payload.gameId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "We could not roll the dice.";
      emitGameError(socket.id, message);
    }
  });

  // 4. ---- TOKEN MOVE ----
  socket.on("game:move", (payload: MoveTokenPayload) => {
    try {
      const game = getGame(payload.gameId);
      if (!game) {
        throw new Error("This room does not exist.");
      }

      // Token movement is validated entirely on the server against the current snapshot.
      const currentPlayer = getCurrentPlayer(game);
      if (!currentPlayer || currentPlayer.socketId !== socket.id) {
        throw new Error("Only the active player can move.");
      }

      moveCurrentPlayerToken(game, payload.tokenId);
      broadcastState(payload.gameId);
      broadcastLobby(payload.gameId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "We could not move that token.";
      emitGameError(socket.id, message);
    }
  });

  // 5. ---- CHAT ----
  socket.on("game:chat", (payload: ChatPayload) => {
    try {
      const game = getGame(payload.gameId);
      if (!game) {
        throw new Error("This room does not exist.");
      }

      // Chat lives inside the same snapshot stream as the game log so reconnects can resync cleanly.
      const player = game.players.find((candidate) => candidate.socketId === socket.id);
      if (!player) {
        throw new Error("Only players in the room can send chat.");
      }

      const text = payload.text.trim();
      if (!text) {
        return;
      }

      addPlayerChat(game, player, text);
      broadcastState(payload.gameId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "We could not send that chat message.";
      emitGameError(socket.id, message);
    }
  });

  // 6. ---- ROOM LEAVE ----
  socket.on("room:leave", (payload: LeaveRoomPayload | string) => {
    try {
      const gameIdToLeave = typeof payload === "string" ? payload : payload.gameId;
      if (!gameIdToLeave) {
        return;
      }

      const game = getGame(gameIdToLeave);
      if (!game) {
        socket.leave(gameIdToLeave);
        currentGameId = null;
        currentUsername = null;
        return;
      }

      const leavingPlayer = game.players.find((player) => player.socketId === socket.id);
      const leavingUsername = leavingPlayer?.username ?? currentUsername;

      socket.leave(gameIdToLeave);

      // Exam-Reference: Leaving the lobby removes the slot; leaving mid-game
      // marks the player disconnected so the bot can take over.
      if (game.status === "waiting" && leavingUsername) {
        removeLobbyPlayer(game, leavingUsername);
        if (game.players.length === 0) {
          deleteGame(gameIdToLeave);
          currentGameId = null;
          currentUsername = null;
          return;
        }

        io.to(gameIdToLeave).emit("room:message", `${leavingUsername} left the lobby.`);
        broadcastLobby(gameIdToLeave);
      } else {
        markPlayerDisconnected(game, socket.id);
        broadcastState(gameIdToLeave);
        broadcastLobby(gameIdToLeave);
      }

      currentGameId = null;
      currentUsername = null;
    } catch (error) {
      const message = error instanceof Error ? error.message : "We could not leave the room.";
      emitGameError(socket.id, message);
    }
  });

  // 7. ---- DISCONNECT ----
  socket.on("disconnect", () => {
    console.log(`[SOCKET] Disconnected ${socket.id}`);

    if (!currentGameId) {
      return;
    }

    const game = getGame(currentGameId);
    if (!game) {
      return;
    }

    if (game.status === "waiting" && currentUsername) {
      // Before the game starts, leaving the lobby removes the player slot entirely.
      removeLobbyPlayer(game, currentUsername);
      if (game.players.length === 0) {
        deleteGame(currentGameId);
        return;
      }
      broadcastLobby(currentGameId);
      return;
    }

    // After the game starts, disconnects switch the player into bot mode instead of deleting them.
    markPlayerDisconnected(game, socket.id);
    broadcastState(currentGameId);
    broadcastLobby(currentGameId);
  });
});

// ---- DATABASE CONNECTION ----
// read MONGO_URI + PORT from process.env
const port = process.env.PORT;
const mongoUri = process.env.MONGO_URI;

if (!mongoUri) {
  throw new Error("MONGO_URI is not defined in config.env");
}

mongoose
  .connect(mongoUri)
  .then(() => {
    console.log("Connected to MongoDB");
    server.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("Database connection error:", error);
    process.exit(1);
  });
