/**
 * Purpose:
 * We keep all Ludo rules in this file so our sockets never contain gameplay
 * logic. The engine validates turns, rolls, movement, captures, finishing, and
 * ranking so the server remains the single source of truth for the match.
 */

import {
  BOT_TURN_MS,
  CHAT_LIMIT,
  COLOR_LABELS,
  FINISH_PROGRESS,
  HUMAN_TURN_MS,
  LOG_LIMIT,
  PLAYER_COLORS,
  SAFE_SQUARES,
  START_OFFSETS,
  TOKEN_COUNT,
  TRACK_LENGTH,
} from "./constants";
import type {
  ChatMessage,
  LogEntry,
  PlayerColor,
  PlayerState,
  PublicGameSnapshot,
  ServerGameState,
  TokenState,
} from "./types";

// ---- SMALL HELPERS ----
// These utilities keep the main gameplay functions shorter and easier to scan.
function buildId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function getTokenPrefix(color: PlayerColor): string {
  return color.slice(0, 1).toUpperCase();
}

function createPlayerTokens(color: PlayerColor): TokenState[] {
  const prefix = getTokenPrefix(color);
  return Array.from({ length: TOKEN_COUNT }, (_, index) => ({
    id: `${prefix}${index + 1}`,
    progress: -1,
  }));
}

export function createEmptyGame(gameId: string): ServerGameState {
  // This is the blank room state before any players join or the match starts.
  return {
    gameId,
    status: "waiting",
    maxPlayers: 4,
    players: [],
    currentTurnIndex: 0,
    lastRoll: null,
    pendingMoveTokenIds: [],
    winner: null,
    rankings: [],
    turnNumber: 1,
    turnDeadline: null,
    startedAt: null,
    finishedAt: null,
    // Exam-Reference: This flag prevents duplicate history writes when broadcasts repeat.
    persisted: false,
    chat: [
      {
        id: buildId("chat"),
        sender: "System",
        text: "Lobby created. Waiting for players.",
        kind: "system",
        timestamp: Date.now(),
      },
    ],
    logs: [],
    timeoutHandle: null,
  };
}

function trimChat(chat: ChatMessage[]): ChatMessage[] {
  return chat.slice(-CHAT_LIMIT);
}

function trimLogs(logs: LogEntry[]): LogEntry[] {
  return logs.slice(-LOG_LIMIT);
}

export function addSystemChat(game: ServerGameState, text: string): void {
  game.chat = trimChat([
    ...game.chat,
    {
      id: buildId("chat"),
      sender: "System",
      text,
      kind: "system",
      timestamp: Date.now(),
    },
  ]);
}

export function addPlayerChat(game: ServerGameState, player: PlayerState, text: string): void {
  game.chat = trimChat([
    ...game.chat,
    {
      id: buildId("chat"),
      sender: player.username,
      text,
      kind: "player",
      timestamp: Date.now(),
      color: player.color,
    },
  ]);
}

function addLog(game: ServerGameState, text: string, kind: LogEntry["kind"], color?: PlayerColor): void {
  game.logs = trimLogs([
    ...game.logs,
    {
      id: buildId("log"),
      text,
      kind,
      color,
      timestamp: Date.now(),
    },
  ]);
}

// ---- PUBLIC SNAPSHOT ----
export function getPublicSnapshot(game: ServerGameState): PublicGameSnapshot {
  // The client only receives the serializable public shape, never timer handles.
  return {
    gameId: game.gameId,
    status: game.status,
    maxPlayers: game.maxPlayers,
    players: game.players,
    currentTurnIndex: game.currentTurnIndex,
    currentPlayer: game.players[game.currentTurnIndex]?.username ?? null,
    lastRoll: game.lastRoll,
    pendingMoveTokenIds: game.pendingMoveTokenIds,
    winner: game.winner,
    rankings: game.rankings,
    turnNumber: game.turnNumber,
    turnDeadline: game.turnDeadline,
    startedAt: game.startedAt,
    finishedAt: game.finishedAt,
    chat: game.chat,
    logs: game.logs,
  };
}

// ---- PLAYER / ROOM MANAGEMENT ----
export function joinGame(
  game: ServerGameState,
  username: string,
  socketId: string,
): { player: PlayerState; isReconnect: boolean } {
  const normalizedUsername = username.trim();
  const existingPlayer = game.players.find(
    (player) => player.username.toLowerCase() === normalizedUsername.toLowerCase(),
  );

  if (existingPlayer) {
    // Reconnects reuse the same player slot and color instead of creating duplicates.
    existingPlayer.socketId = socketId;
    existingPlayer.connected = true;
    existingPlayer.isBot = false;
    return { player: existingPlayer, isReconnect: true };
  }

  if (game.players.length >= game.maxPlayers) {
    throw new Error("This room is already full.");
  }

  if (game.status !== "waiting") {
    throw new Error("This game has already started.");
  }

  const color = PLAYER_COLORS[game.players.length];
  const newPlayer: PlayerState = {
    username: normalizedUsername,
    color,
    socketId,
    connected: true,
    isBot: false,
    rank: null,
    tokens: createPlayerTokens(color),
    recentRolls: [],
    captures: 0,
    turnsTaken: 0,
    sixesRolled: 0,
  };

  game.players.push(newPlayer);
  addSystemChat(game, `${normalizedUsername} joined the room.`);
  addLog(game, `${normalizedUsername} joined as ${COLOR_LABELS[color]}.`, "system", color);
  return { player: newPlayer, isReconnect: false };
}

export function removeLobbyPlayer(game: ServerGameState, username: string): void {
  if (game.status !== "waiting") {
    return;
  }

  const nextPlayers = game.players.filter((player) => player.username !== username);
  if (nextPlayers.length === game.players.length) {
    return;
  }

  game.players = nextPlayers.map((player, index) => ({
    ...player,
    color: PLAYER_COLORS[index],
    tokens: createPlayerTokens(PLAYER_COLORS[index]),
  }));

  addSystemChat(game, `${username} left the lobby.`);
}

export function markPlayerDisconnected(game: ServerGameState, socketId: string): PlayerState | null {
  const player = game.players.find((candidate) => candidate.socketId === socketId);
  if (!player) {
    return null;
  }

  player.socketId = null;
  player.connected = false;
  if (game.status === "playing") {
    player.isBot = true;
    addSystemChat(game, `${player.username} disconnected. Our server will play for them until they return.`);
    addLog(game, `${player.username} disconnected. Bot fallback enabled.`, "system", player.color);
  }

  return player;
}

export function canStartGame(game: ServerGameState): boolean {
  return game.status === "waiting" && game.players.length >= 2;
}

export function startGame(game: ServerGameState): void {
  if (!canStartGame(game)) {
    throw new Error("We need at least 2 players before starting.");
  }

  // Once the match starts, the server controls the turn clock and legal actions.
  game.status = "playing";
  game.startedAt = Date.now();
  game.turnNumber = 1;
  game.currentTurnIndex = 0;
  game.lastRoll = null;
  game.pendingMoveTokenIds = [];
  game.turnDeadline = Date.now() + HUMAN_TURN_MS;

  addSystemChat(game, "Game started. The server now controls turn order and dice rolls.");
  addLog(
    game,
    `${game.players[0].username} (${COLOR_LABELS[game.players[0].color]}) takes the first turn.`,
    "system",
    game.players[0].color,
  );
}

export function getCurrentPlayer(game: ServerGameState): PlayerState | null {
  return game.players[game.currentTurnIndex] ?? null;
}

// ---- BOARD / MOVE RULES ----
function getGlobalBoardIndex(color: PlayerColor, progress: number): number | null {
  // Progress 0 means "our start square"; from there we rotate onto the shared 52-cell track.
  if (progress < 0 || progress >= TRACK_LENGTH) {
    return null;
  }

  return (START_OFFSETS[color] + progress) % TRACK_LENGTH;
}

function isTokenFinished(token: TokenState): boolean {
  return token.progress === FINISH_PROGRESS;
}

function isPlayerFinished(player: PlayerState): boolean {
  return player.tokens.every(isTokenFinished);
}

export function getMovableTokenIds(player: PlayerState, roll: number): string[] {
  // These are the only tokens the active player is allowed to move for the current roll.
  return player.tokens
    .filter((token) => {
      if (token.progress === FINISH_PROGRESS) {
        return false;
      }

      if (token.progress === -1) {
        return roll === 6;
      }

      return token.progress + roll <= FINISH_PROGRESS;
    })
    .map((token) => token.id);
}

function getTokenById(player: PlayerState, tokenId: string): TokenState {
  const token = player.tokens.find((candidate) => candidate.id === tokenId);
  if (!token) {
    throw new Error("That token does not belong to the active player.");
  }
  return token;
}

function captureOpponents(
  game: ServerGameState,
  activePlayer: PlayerState,
  token: TokenState,
): string[] {
  const captures: string[] = [];
  const landingIndex = getGlobalBoardIndex(activePlayer.color, token.progress);

  if (landingIndex === null || SAFE_SQUARES.has(landingIndex)) {
    // Safe squares explicitly block captures, even if another token is sitting there.
    return captures;
  }

  for (const player of game.players) {
    if (player.username === activePlayer.username) {
      continue;
    }

    for (const opponentToken of player.tokens) {
      if (opponentToken.progress < 0 || opponentToken.progress >= TRACK_LENGTH) {
        continue;
      }

      const opponentIndex = getGlobalBoardIndex(player.color, opponentToken.progress);
      if (opponentIndex === landingIndex) {
        opponentToken.progress = -1;
        captures.push(`${player.username} ${opponentToken.id}`);
      }
    }
  }

  if (captures.length > 0) {
    activePlayer.captures += captures.length;
  }

  return captures;
}

function pushRecentRoll(player: PlayerState, roll: number): void {
  player.recentRolls = [roll, ...player.recentRolls].slice(0, 5);
}

function setNextTurn(game: ServerGameState, keepCurrentPlayer: boolean): void {
  if (game.status !== "playing") {
    game.turnDeadline = null;
    return;
  }

  if (!keepCurrentPlayer) {
    // Skip players who already finished all tokens so the turn cycle stays valid.
    let nextIndex = game.currentTurnIndex;
    for (let attempts = 0; attempts < game.players.length; attempts += 1) {
      nextIndex = (nextIndex + 1) % game.players.length;
      if (game.players[nextIndex]?.rank === null) {
        game.currentTurnIndex = nextIndex;
        break;
      }
    }
    game.turnNumber += 1;
  }

  const currentPlayer = getCurrentPlayer(game);
  if (!currentPlayer) {
    game.turnDeadline = null;
    return;
  }

  const turnDuration = currentPlayer.isBot ? BOT_TURN_MS : HUMAN_TURN_MS;
  game.turnDeadline = Date.now() + turnDuration;
  addLog(
    game,
    `${currentPlayer.username} (${COLOR_LABELS[currentPlayer.color]}) is now on turn.`,
    "system",
    currentPlayer.color,
  );
}

function finalizePlayerRank(game: ServerGameState, player: PlayerState): void {
  if (player.rank !== null || !isPlayerFinished(player)) {
    return;
  }

  player.rank = game.rankings.length + 1;
  game.rankings.push(player.username);

  addSystemChat(game, `${player.username} finished all four tokens in rank ${player.rank}.`);
  addLog(game, `${player.username} secured rank ${player.rank}.`, "finish", player.color);

  if (player.rank === 1) {
    // The first completed player is the winner shown in the overlay.
    game.winner = player.username;
  }
}

function finalizeGameIfNeeded(game: ServerGameState): void {
  const activePlayers = game.players.filter((player) => player.rank === null);
  if (activePlayers.length > 1) {
    return;
  }

  if (activePlayers.length === 1) {
    activePlayers[0].rank = game.rankings.length + 1;
    game.rankings.push(activePlayers[0].username);
  }

  game.status = "finished";
  game.finishedAt = Date.now();
  game.turnDeadline = null;
  game.pendingMoveTokenIds = [];
  game.lastRoll = null;

  if (game.timeoutHandle) {
    clearTimeout(game.timeoutHandle);
    game.timeoutHandle = null;
  }

  addSystemChat(game, `Game finished. Winner: ${game.winner ?? game.rankings[0] ?? "Unknown"}.`);
}

// ---- TURN ACTIONS ----
export function rollForCurrentPlayer(game: ServerGameState): number {
  if (game.status !== "playing") {
    throw new Error("This game has not started yet.");
  }

  const currentPlayer = getCurrentPlayer(game);
  if (!currentPlayer) {
    throw new Error("No active player is available.");
  }

  if (game.lastRoll !== null) {
    throw new Error("The active player must use the previous roll before rolling again.");
  }

  const roll = Math.floor(Math.random() * 6) + 1;
  // Dice are rolled only on the server so clients cannot cheat by choosing values.
  currentPlayer.turnsTaken += 1;
  if (roll === 6) {
    currentPlayer.sixesRolled += 1;
  }
  pushRecentRoll(currentPlayer, roll);

  game.lastRoll = roll;
  game.pendingMoveTokenIds = getMovableTokenIds(currentPlayer, roll);

  addLog(game, `${currentPlayer.username} rolled ${roll}.`, "roll", currentPlayer.color);

  if (game.pendingMoveTokenIds.length === 0) {
    // If a roll produces no legal move, the turn ends immediately.
    addSystemChat(game, `${currentPlayer.username} rolled ${roll} but had no legal move.`);
    const keepTurn = false;
    game.lastRoll = null;
    setNextTurn(game, keepTurn);
  }

  return roll;
}

export function moveCurrentPlayerToken(game: ServerGameState, tokenId: string): void {
  if (game.status !== "playing") {
    throw new Error("This game has not started yet.");
  }

  const currentPlayer = getCurrentPlayer(game);
  if (!currentPlayer) {
    throw new Error("No active player is available.");
  }

  if (game.lastRoll === null) {
    throw new Error("The active player must roll before moving.");
  }

  if (!game.pendingMoveTokenIds.includes(tokenId)) {
    throw new Error("That token is not a legal move for the current roll.");
  }

  const token = getTokenById(currentPlayer, tokenId);
  const roll = game.lastRoll;

  if (token.progress === -1) {
    // Leaving home with a 6 puts the token onto progress 0 for its own color path.
    token.progress = 0;
  } else {
    token.progress += roll;
  }

  const captures = captureOpponents(game, currentPlayer, token);

  if (token.progress === FINISH_PROGRESS) {
    addLog(game, `${currentPlayer.username} moved ${token.id} into the finish.`, "finish", currentPlayer.color);
  } else {
    addLog(game, `${currentPlayer.username} moved ${token.id} by ${roll} squares.`, "move", currentPlayer.color);
  }

  if (captures.length > 0) {
    addSystemChat(game, `${currentPlayer.username} captured ${captures.join(", ")}.`);
    addLog(game, `${currentPlayer.username} made ${captures.length} capture(s).`, "capture", currentPlayer.color);
  }

  finalizePlayerRank(game, currentPlayer);
  finalizeGameIfNeeded(game);

  const keepTurn = game.status === "playing" && roll === 6 && currentPlayer.rank === null;
  // Rolling a 6 grants another turn, unless the player already finished out.
  game.lastRoll = null;
  game.pendingMoveTokenIds = [];

  if (game.status === "playing") {
    setNextTurn(game, keepTurn);
  }
}

// ---- BOT / TIMER FLOW ----
export function chooseBotMove(game: ServerGameState): { type: "roll" | "move" | "wait"; tokenId?: string } {
  // Our fallback bot is intentionally simple: random legal move from the current state.
  const currentPlayer = getCurrentPlayer(game);
  if (!currentPlayer || !currentPlayer.isBot) {
    return { type: "wait" };
  }

  if (game.lastRoll === null) {
    return { type: "roll" };
  }

  if (game.pendingMoveTokenIds.length === 0) {
    return { type: "wait" };
  }

  const randomIndex = Math.floor(Math.random() * game.pendingMoveTokenIds.length);
  return { type: "move", tokenId: game.pendingMoveTokenIds[randomIndex] };
}

export function scheduleTurn(game: ServerGameState, onTimeout: (gameId: string) => void): void {
  // We always clear the old timer first so one turn never owns multiple timeouts.
  if (game.timeoutHandle) {
    clearTimeout(game.timeoutHandle);
    game.timeoutHandle = null;
  }

  if (game.status !== "playing" || game.turnDeadline === null) {
    return;
  }

  const delay = Math.max(game.turnDeadline - Date.now(), 0);
  game.timeoutHandle = setTimeout(() => onTimeout(game.gameId), delay);
}
