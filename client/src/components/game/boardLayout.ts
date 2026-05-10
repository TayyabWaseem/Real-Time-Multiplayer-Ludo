/**
 * Purpose:
 * We keep the board coordinate math in one file so our visual board stays
 * deterministic and readable. The server owns the rules, and this file only
 * translates token progress into cells on our 15x15 UI grid.
 */

import type { PlayerColor } from "./types";

export interface BoardCell {
  row: number;
  col: number;
}

// ---- SHARED TRACK ----
// This is the 52-cell outer loop of a Ludo board in UI grid coordinates.
const track: BoardCell[] = [
  { row: 6, col: 1 },
  { row: 6, col: 2 },
  { row: 6, col: 3 },
  { row: 6, col: 4 },
  { row: 6, col: 5 },
  { row: 5, col: 6 },
  { row: 4, col: 6 },
  { row: 3, col: 6 },
  { row: 2, col: 6 },
  { row: 1, col: 6 },
  { row: 0, col: 6 },
  { row: 0, col: 7 },
  { row: 0, col: 8 },
  { row: 1, col: 8 },
  { row: 2, col: 8 },
  { row: 3, col: 8 },
  { row: 4, col: 8 },
  { row: 5, col: 8 },
  { row: 6, col: 9 },
  { row: 6, col: 10 },
  { row: 6, col: 11 },
  { row: 6, col: 12 },
  { row: 6, col: 13 },
  { row: 6, col: 14 },
  { row: 7, col: 14 },
  { row: 8, col: 14 },
  { row: 8, col: 13 },
  { row: 8, col: 12 },
  { row: 8, col: 11 },
  { row: 8, col: 10 },
  { row: 8, col: 9 },
  { row: 9, col: 8 },
  { row: 10, col: 8 },
  { row: 11, col: 8 },
  { row: 12, col: 8 },
  { row: 13, col: 8 },
  { row: 14, col: 8 },
  { row: 14, col: 7 },
  { row: 14, col: 6 },
  { row: 13, col: 6 },
  { row: 12, col: 6 },
  { row: 11, col: 6 },
  { row: 10, col: 6 },
  { row: 9, col: 6 },
  { row: 8, col: 5 },
  { row: 8, col: 4 },
  { row: 8, col: 3 },
  { row: 8, col: 2 },
  { row: 8, col: 1 },
  { row: 8, col: 0 },
  { row: 7, col: 0 },
  { row: 6, col: 0 },
];

// ---- COLOR STARTS ----
// Each color starts at a different point on the shared outer track.
const startOffsets: Record<PlayerColor, number> = {
  red: 0,
  blue: 13,
  yellow: 26,
  green: 39,
};

// ---- HOME PATHS ----
// Once a token finishes the outer loop, it moves into its own color lane.
const homePaths: Record<PlayerColor, BoardCell[]> = {
  red: [
    { row: 7, col: 1 },
    { row: 7, col: 2 },
    { row: 7, col: 3 },
    { row: 7, col: 4 },
    { row: 7, col: 5 },
    { row: 7, col: 6 },
  ],
  blue: [
    { row: 1, col: 7 },
    { row: 2, col: 7 },
    { row: 3, col: 7 },
    { row: 4, col: 7 },
    { row: 5, col: 7 },
    { row: 6, col: 7 },
  ],
  yellow: [
    { row: 7, col: 13 },
    { row: 7, col: 12 },
    { row: 7, col: 11 },
    { row: 7, col: 10 },
    { row: 7, col: 9 },
    { row: 7, col: 8 },
  ],
  green: [
    { row: 13, col: 7 },
    { row: 12, col: 7 },
    { row: 11, col: 7 },
    { row: 10, col: 7 },
    { row: 9, col: 7 },
    { row: 8, col: 7 },
  ],
};

// ---- YARD CELLS ----
// Tokens with progress -1 sit in these home-yard positions.
const yards: Record<PlayerColor, BoardCell[]> = {
  red: [
    { row: 1, col: 1 },
    { row: 1, col: 4 },
    { row: 4, col: 1 },
    { row: 4, col: 4 },
  ],
  blue: [
    { row: 1, col: 10 },
    { row: 1, col: 13 },
    { row: 4, col: 10 },
    { row: 4, col: 13 },
  ],
  green: [
    { row: 10, col: 1 },
    { row: 10, col: 4 },
    { row: 13, col: 1 },
    { row: 13, col: 4 },
  ],
  yellow: [
    { row: 10, col: 10 },
    { row: 10, col: 13 },
    { row: 13, col: 10 },
    { row: 13, col: 13 },
  ],
};

// These are the safe track indexes from the assignment rules.
export const safeTrackIndexes = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

export function getTrackCell(index: number): BoardCell {
  return track[index];
}

export function getYardCell(color: PlayerColor, tokenIndex: number): BoardCell {
  return yards[color][tokenIndex];
}

export function getProgressCell(color: PlayerColor, progress: number): BoardCell | null {
  // `progress` is always relative to that token's own color path.
  if (progress < 0) {
    return null;
  }

  if (progress < 52) {
    const trackIndex = (startOffsets[color] + progress) % 52;
    return getTrackCell(trackIndex);
  }

  if (progress <= 57) {
    return homePaths[color][progress - 52] ?? null;
  }

  return null;
}

export function getStartTrackIndex(color: PlayerColor): number {
  return startOffsets[color];
}
