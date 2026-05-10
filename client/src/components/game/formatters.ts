/**
 * Purpose:
 * We use small formatting helpers here so our presentational components stay
 * focused on markup. This keeps color labels, timestamps, and token stats
 * consistent across the game screen.
 */

import type { PlayerColor, PlayerState } from "./types";

const colorLabels: Record<PlayerColor, string> = {
  red: "Red",
  blue: "Blue",
  green: "Green",
  yellow: "Yellow",
};

export function getColorLabel(color: PlayerColor): string {
  return colorLabels[color];
}

export function getPlayerDisplayName(player: PlayerState, localUsername: string): string {
  // We label the local player as "We" throughout the match UI for consistency.
  return player.username === localUsername
    ? `We (${getColorLabel(player.color)})`
    : `${player.username} (${getColorLabel(player.color)})`;
}

export function formatClock(seconds: number): string {
  const safeSeconds = Math.max(seconds, 0);
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${remainder.toString().padStart(2, "0")}`;
}

export function formatShortTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function countHomeTokens(player: PlayerState): number {
  // Progress -1 means the token is still sitting in the home yard.
  return player.tokens.filter((token) => token.progress === -1).length;
}

export function countFinishedTokens(player: PlayerState): number {
  // Progress 57 is the exact finish cell for a token.
  return player.tokens.filter((token) => token.progress === 57).length;
}

export function countBoardTokens(player: PlayerState): number {
  return player.tokens.filter((token) => token.progress >= 0 && token.progress < 57).length;
}
