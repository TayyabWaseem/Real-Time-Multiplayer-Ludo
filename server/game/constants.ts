/**
 * Purpose:
 * We centralize the board math and fixed rule constants here so our engine logic
 * stays readable. These values define the common track, home stretches, safe
 * squares, and timing rules that the server enforces for every match.
 */

import type { PlayerColor } from "./types";

// ---- CORE NUMBERS ----
// These are the fixed values for one standard Ludo match.
export const PLAYER_COLORS: PlayerColor[] = ["red", "blue", "green", "yellow"];
export const TOKEN_COUNT = 4;
export const TRACK_LENGTH = 52;
export const FINISH_PROGRESS = 57;
export const HUMAN_TURN_MS = 2_000;
export const BOT_TURN_MS = 1_200;
export const CHAT_LIMIT = 30;
export const LOG_LIMIT = 40;

// ---- BOARD MATH ----
// Each color enters the shared 52-cell track at a different offset.
export const START_OFFSETS: Record<PlayerColor, number> = {
  red: 0,
  blue: 13,
  yellow: 26,
  green: 39,
};

// Safe squares cannot be captured.
export const SAFE_SQUARES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

// Human-readable labels for UI/log output.
export const COLOR_LABELS: Record<PlayerColor, string> = {
  red: "Red",
  blue: "Blue",
  green: "Green",
  yellow: "Yellow",
};
