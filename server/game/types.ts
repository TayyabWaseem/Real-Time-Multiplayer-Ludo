/**
 * Purpose:
 * We keep the core Ludo types in one file so our engine, room store, and socket
 * layer all speak the same language. This gives us one place to document the
 * server-authoritative game state that every client snapshot is derived from.
 */

// ---- GAME-WIDE TYPES ----
// These are the shared labels for game status and player colors.
export type GameStatus = "waiting" | "playing" | "finished";
export type PlayerColor = "red" | "blue" | "green" | "yellow";
export type ChatKind = "system" | "player";
export type LogKind = "system" | "roll" | "move" | "capture" | "finish";

// ---- SMALL STATE UNITS ----
// A token tracks only its id and board progress.
export interface TokenState {
  id: string;
  progress: number;
}

// A player keeps the server-side truth for color, connection, tokens, and stats.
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

// ---- FEED / LOG TYPES ----
// Chat and logs are kept separate so game events do not get mixed with free text.
export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  kind: ChatKind;
  timestamp: number;
  color?: PlayerColor;
}

export interface LogEntry {
  id: string;
  text: string;
  kind: LogKind;
  timestamp: number;
  color?: PlayerColor;
}

// ---- SERVER SNAPSHOT TYPES ----
// ServerGameState is the full in-memory room object, including the timeout handle.
export interface ServerGameState {
  gameId: string;
  status: GameStatus;
  maxPlayers: number;
  players: PlayerState[];
  currentTurnIndex: number;
  lastRoll: number | null;
  pendingMoveTokenIds: string[];
  winner: string | null;
  rankings: string[];
  turnNumber: number;
  turnDeadline: number | null;
  startedAt: number | null;
  finishedAt: number | null;
  // Exam-Reference: Marks whether the match has been written to MongoDB so we do it once.
  persisted: boolean;
  chat: ChatMessage[];
  logs: LogEntry[];
  timeoutHandle: NodeJS.Timeout | null;
}

// PublicGameSnapshot is the serializable version that the client receives.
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

// ---- SOCKET PAYLOAD TYPES ----
// These define the data shape for each incoming socket event.
export interface JoinRoomPayload {
  gameId: string;
  username: string;
}

// Exam-Reference: Lobby creation happens server-side so clients do not invent
// room ids. The server emits the new room id back to the creator.
export interface CreateRoomPayload {
  username: string;
}

export interface StartGamePayload {
  gameId: string;
}

export interface RollDicePayload {
  gameId: string;
}

export interface MoveTokenPayload {
  gameId: string;
  tokenId: string;
}

export interface ChatPayload {
  gameId: string;
  text: string;
}

// ---- ROOM LIFECYCLE ----
// Exam-Reference: Clients use this payload to leave a room cleanly without
// relying on a hard socket disconnect.
export interface LeaveRoomPayload {
  gameId: string;
}
