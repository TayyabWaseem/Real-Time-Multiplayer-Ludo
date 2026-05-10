/**
 * Purpose:
 * We render the live Ludo board here from the server snapshot instead of hard
 * coding token locations. The component translates token progress into board
 * cells and exposes only one interaction: selecting a legal token for our turn.
 */

import { getProgressCell, getStartTrackIndex, getTrackCell, getYardCell, safeTrackIndexes } from "./boardLayout";
import type { PlayerState } from "./types";

interface RenderedToken {
  id: string;
  label: string;
  color: PlayerState["color"];
  username: string;
  actionable: boolean;
  finished: boolean;
}

interface GameBoardProps {
  players: PlayerState[];
  actionableTokenIds: string[];
  onTokenClick: (tokenId: string) => void;
}

function parseTokenNumber(tokenId: string): number {
  const numericPart = Number(tokenId.slice(1));
  return Number.isNaN(numericPart) ? 1 : numericPart;
}

function buildTokenCellKey(row: number, col: number): string {
  return `${row}-${col}`;
}

function getRenderedTokens(
  players: PlayerState[],
  actionableTokenIds: string[],
): Map<string, RenderedToken[]> {
  // We flatten token positions into a cell-keyed map so the board renderer stays simple.
  const tokenMap = new Map<string, RenderedToken[]>();

  for (const player of players) {
    for (const token of player.tokens) {
      const cell = token.progress === -1
        ? getYardCell(player.color, parseTokenNumber(token.id) - 1)
        : getProgressCell(player.color, token.progress);

      if (!cell) {
        continue;
      }

      const key = buildTokenCellKey(cell.row, cell.col);
      const current = tokenMap.get(key) ?? [];
      current.push({
        id: token.id,
        label: token.id,
        color: player.color,
        username: player.username,
        actionable: actionableTokenIds.includes(token.id),
        finished: token.progress === 57,
      });
      tokenMap.set(key, current);
    }
  }

  return tokenMap;
}

function getCellClasses(row: number, col: number): string {
  // These classes paint the four yards and four home paths on the generated 15x15 grid.
  const classes = ["game-cell"];

  if (row <= 5 && col <= 5) classes.push("game-cell--yard-red");
  if (row <= 5 && col >= 9) classes.push("game-cell--yard-blue");
  if (row >= 9 && col <= 5) classes.push("game-cell--yard-green");
  if (row >= 9 && col >= 9) classes.push("game-cell--yard-yellow");

  if (row === 7 && col >= 1 && col <= 6) classes.push("game-cell--home-red");
  if (col === 7 && row >= 1 && row <= 6) classes.push("game-cell--home-blue");
  if (row === 7 && col >= 8 && col <= 13) classes.push("game-cell--home-yellow");
  if (col === 7 && row >= 8 && row <= 13) classes.push("game-cell--home-green");

  return classes.join(" ");
}

function isTrackCell(row: number, col: number): boolean {
  for (let index = 0; index < 52; index += 1) {
    const cell = getTrackCell(index);
    if (cell.row === row && cell.col === col) {
      return true;
    }
  }
  return false;
}

function getTrackIndex(row: number, col: number): number | null {
  for (let index = 0; index < 52; index += 1) {
    const cell = getTrackCell(index);
    if (cell.row === row && cell.col === col) {
      return index;
    }
  }
  return null;
}

function renderTokensForCell(
  cellTokens: RenderedToken[] | undefined,
  onTokenClick: (tokenId: string) => void,
) {
  if (!cellTokens || cellTokens.length === 0) {
    return null;
  }

  return cellTokens.map((token, index) => (
    <button
      key={token.id}
      type="button"
      className={`token token--${token.color} ${token.actionable ? "token--actionable" : ""} ${
        token.finished ? "token--finished" : ""
      }`.trim()}
      style={{
        transform: `translate(${(index % 2) * 8}px, ${Math.floor(index / 2) * 8}px)`,
      }}
      onClick={() => token.actionable && onTokenClick(token.id)}
      disabled={!token.actionable}
      title={`${token.username} - ${token.id}`}
    >
      {token.label}
    </button>
  ));
}

export function GameBoard({ players, actionableTokenIds, onTokenClick }: GameBoardProps) {
  const tokenMap = getRenderedTokens(players, actionableTokenIds);
  const startIndexes = new Set([
    getStartTrackIndex("red"),
    getStartTrackIndex("blue"),
    getStartTrackIndex("green"),
    getStartTrackIndex("yellow"),
  ]);

  return (
    <div className="board-area">
      <div className="game-board-grid">
        <div className="game-centre">
          <div className="tri tri--top" />
          <div className="tri tri--right" />
          <div className="tri tri--bot" />
          <div className="tri tri--left" />
          <span className="centre-star">*</span>
        </div>
        {Array.from({ length: 15 * 15 }, (_, index) => {
          // The board is generated cell-by-cell so live token positions can be painted onto it.
          const row = Math.floor(index / 15);
          const col = index % 15;
          const cellKey = buildTokenCellKey(row, col);
          const cellTokens = tokenMap.get(cellKey);
          const trackIndex = getTrackIndex(row, col);
          const isSafe = trackIndex !== null && safeTrackIndexes.has(trackIndex);
          const isStart = trackIndex !== null && startIndexes.has(trackIndex);
          const cellClasses = [
            getCellClasses(row, col),
            isTrackCell(row, col) ? "game-cell--track" : "",
            isSafe ? "game-cell--safe" : "",
            isStart ? "game-cell--start" : "",
            row >= 6 && row <= 8 && col >= 6 && col <= 8 ? "game-cell--centre" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <div key={cellKey} className={cellClasses}>
              {renderTokensForCell(cellTokens, onTokenClick)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
