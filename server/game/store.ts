/**
 * Purpose:
 * We keep the in-memory game registry in one place so our socket layer can look
 * up and mutate rooms without owning the storage details. This also makes it
 * straightforward to add persistence later without rewriting our event handlers.
 */

import { createEmptyGame } from "./engine";
import type { ServerGameState } from "./types";

// ---- IN-MEMORY STORE ----
// Every live room is stored here under its game id.
const games = new Map<string, ServerGameState>();

export function getOrCreateGame(gameId: string): ServerGameState {
  // Reuse the existing room if it already exists.
  const existingGame = games.get(gameId);
  if (existingGame) {
    return existingGame;
  }

  // Otherwise make a fresh waiting-room state.
  const nextGame = createEmptyGame(gameId);
  games.set(gameId, nextGame);
  return nextGame;
}

export function getGame(gameId: string): ServerGameState | undefined {
  return games.get(gameId);
}

export function deleteGame(gameId: string): void {
  // Clear the timer before deleting so old callbacks do not survive room deletion.
  const game = games.get(gameId);
  if (game?.timeoutHandle) {
    clearTimeout(game.timeoutHandle);
  }
  games.delete(gameId);
}
