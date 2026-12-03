// js/rules.js
import { state, BOARD_SIZE, COOLDOWN_MS, FILES } from "./state.js";

export function toAlgebraic(row, col) {
  return `${FILES[col]}${8 - row}`;
}

/** ✅ الإصلاح الحرج #1: رفض أي قيمة ليست عدداً صحيحاً */
export function isInsideBoard(row, col) {
  return (
    Number.isInteger(row) && Number.isInteger(col) &&
    row >= 0 && row < BOARD_SIZE &&
    col >= 0 && col < BOARD_SIZE
  );
}

export function isPathClear(fromRow, fromCol, toRow, toCol) {
  const stepRow = Math.sign(toRow - fromRow);
  const stepCol = Math.sign(toCol - fromCol);
  let r = fromRow + stepRow;
  let c = fromCol + stepCol;
  const board = state.board;

  while (r !== toRow || c !== toCol) {
    if (board[r][c] !== null) return false;
    r += stepRow;
    c += stepCol;
  }
  return true;
}

/**
 * ✅ الإصلاح #13: خيارات بدل mutate الـ cooldown.
 * opts.ignoreCooldown: true يتجاهل فحص التبريد (لتحليل AI دون تعديل الحالة).
 */
export function isValidMove(fromRow, fromCol, toRow, toCol, opts = {}) {
  if (!isInsideBoard(fromRow, fromCol) || !isInsideBoard(toRow, toCol)) return false;
  if (fromRow === toRow && fromCol === toCol) return false;

  const board = state.board;
  const piece = board[fromRow][fromCol];
  if (!piece) return false;

  if (!opts.ignoreCooldown && Date.now() < piece.cooldownEndTime) return false;

  const target = board[toRow][toCol];
  if (target && target.color === piece.color) return false;

  const dr = toRow - fromRow;
  const dc = toCol - fromCol;
  const absDr = Math.abs(dr);
  const absDc = Math.abs(dc);

  switch (piece.type) {
    case "P": {
      const forward = piece.color === "white" ? -1 : 1;
      const startRow = piece.color === "white" ? 6 : 1;
      if (dc === 0 && dr === forward && target === null) return true;
      if (
        dc === 0 && fromRow === startRow && dr === 2 * forward &&
        target === null && board[fromRow + forward][fromCol] === null
      ) return true;
      if (absDc === 1 && dr === forward && target !== null && target.color !== piece.color) return true;
      return false;
    }
    case "N":
      return (absDr === 2 && absDc === 1) || (absDr === 1 && absDc === 2);
    case "B":
      if (absDr !== absDc || absDr === 0) return false;
      return isPathClear(fromRow, fromCol, toRow, toCol);
    case "R":
      if (dr !== 0 && dc !== 0) return false;
      return isPathClear(fromRow, fromCol, toRow, toCol);
    case "Q":
      if (dr !== 0 && dc !== 0 && absDr !== absDc) return false;
      return isPathClear(fromRow, fromCol, toRow, toCol);
    case "K":
      return Math.max(absDr, absDc) === 1;
    default:
      return false;
  }
}

export function getValidMovesForSquare(row, col) {
  const moves = [];
  const board = state.board;
  const piece = board[row][col];
  if (!piece || Date.now() < piece.cooldownEndTime) return moves;

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (isValidMove(row, col, r, c)) moves.push({ row: r, col: c });
    }
  }
  return moves;
}

export function createPiece(type, color) {
  return {
    id: state.nextPieceId++,
    type,
    color,
    cooldownEndTime: 0,
  };
}

export { COOLDOWN_MS };