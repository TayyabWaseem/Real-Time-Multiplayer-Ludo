/**
 * Purpose:
 * We define the client-facing game snapshot types here so our page and our game
 * components all consume the same server payload shape. This keeps our UI wiring
 * explicit and prevents each component from inventing its own data contract.
 */

// ---- CLIENT SNAPSHOT TYPES ----
// These mirror the public snapshot that the server emits over Socket.IO.
export type GameStatus = "waiting" | "playing" | "finished";
export type PlayerColor = "red" | "blue" | "green" | "yellow";

// One token = one piece on the board.
export interface TokenState {
  id: string;
  progress: number;
}

// One player = identity, connection state, tokens, and stats.
export interface PlayerState {
  username: string;
  color: PlayerColor;
  socketId: string | null;
  connected: boolean;
  isBot: boolean;
  rank: number | null;
  tokens: TokenState[];
  recentRolls: number[];
  captures: number;
  turnsTaken: number;
  sixesRolled: number;
}

// Chat messages and logs are separate feeds in our UI.
export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  kind: "system" | "player";
  timestamp: number;
  color?: PlayerColor;
}

export interface LogEntry {
  id: string;
  text: string;
  kind: "system" | "roll" | "move" | "capture" | "finish";
  timestamp: number;
  color?: PlayerColor;
}

// This is the full game state the page renders from.
export interface PublicGameSnapshot {
  gameId: string;
  status: GameStatus;
  maxPlayers: number;
  players: PlayerState[];
  currentTurnIndex: number;
  currentPlayer: string | null;
  lastRoll: number | null;
  pendingMoveTokenIds: string[];
  winner: string | null;
  rankings: string[];
  turnNumber: number;
  turnDeadline: number | null;
  startedAt: number | null;
  finishedAt: number | null;
  chat: ChatMessage[];
  logs: LogEntry[];
}
