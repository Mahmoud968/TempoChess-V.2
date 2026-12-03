// js/ai.js
import { state, BOARD_SIZE } from "./state.js";
import { isValidMove } from "./rules.js";

export const PIECE_VALUES = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 10000 };

export function getAiReactionDelayMs(difficulty) {
  if (difficulty === "easy") return 1500 + Math.random() * 1000;
  if (difficulty === "medium") return 800 + Math.random() * 700;
  return 300 + Math.random() * 500;
}

export function collectReadyMovesForColor(color) {
  const moves = [];
  const now = Date.now();
  const board = state.board;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== color || now < piece.cooldownEndTime) continue;
      for (let tr = 0; tr < BOARD_SIZE; tr++) {
        for (let tc = 0; tc < BOARD_SIZE; tc++) {
          if (isValidMove(r, c, tr, tc)) {
            moves.push({
              fromRow: r, fromCol: c, toRow: tr, toCol: tc,
              piece, target: board[tr][tc],
            });
          }
        }
      }
    }
  }
  return moves;
}

/** ✅ الإصلاح #13: لا mutate — نستخدم opts.ignoreCooldown */
export function getBestAttackerValue(targetRow, targetCol, attackerColor, now) {
  let bestPenalty = 0;
  const board = state.board;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const attacker = board[r][c];
      if (!attacker || attacker.color !== attackerColor) continue;
      const isReady = now >= attacker.cooldownEndTime;
      if (!isValidMove(r, c, targetRow, targetCol, { ignoreCooldown: true })) continue;
      const factor = isReady ? 1.0 : 0.45;
      if (factor > bestPenalty) bestPenalty = factor;
    }
  }
  return bestPenalty;
}

export function evaluateBoardForBlack() {
  let score = 0;
  const board = state.board;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const p = board[r][c];
      if (!p) continue;
      const baseVal = PIECE_VALUES[p.type] || 0;
      const centerDist = Math.abs(3.5 - r) + Math.abs(3.5 - c);
      const centerBonus = p.type === "K" ? 0 : (7 - centerDist) * 0.04;
      const pawnAdvance =
        p.type === "P" ? (p.color === "black" ? r * 0.08 : (7 - r) * 0.08) : 0;
      if (p.color === "black") score += baseVal + centerBonus + pawnAdvance;
      else score -= baseVal + centerBonus + pawnAdvance;
    }
  }
  return score;
}

export function pickBestAiMove(moves, difficulty) {
  if (moves.length === 0) return null;
  const now = Date.now();
  const board = state.board;

  if (difficulty !== "easy") {
    const kingCapture = moves.find((m) => m.target && m.target.type === "K");
    if (kingCapture) return kingCapture;
  }

  if (difficulty === "easy") {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  if (difficulty === "medium") {
    let bestScore = -Infinity;
    let bestCandidates = [];
    for (const m of moves) {
      let score = Math.random() * 0.25;
      if (m.target) {
        const gain = PIECE_VALUES[m.target.type] || 0;
        const risk = PIECE_VALUES[m.piece.type] || 0;
        score += gain * 10 - risk * 0.4;
      } else {
        const centerBonus =
          (7 - (Math.abs(3.5 - m.toRow) + Math.abs(3.5 - m.toCol))) * 0.08;
        const forwardBonus = m.toRow > m.fromRow ? 0.18 : 0;
        score += centerBonus + forwardBonus;
      }
      if (score > bestScore + 0.001) {
        bestScore = score;
        bestCandidates = [m];
      } else if (Math.abs(score - bestScore) <= 0.001) {
        bestCandidates.push(m);
      }
    }
    return bestCandidates[Math.floor(Math.random() * bestCandidates.length)];
  }

  // صعب: Minimax depth 2
  const scoredShallow = moves.map((m) => {
    let quick = 0;
    if (m.target) quick += (PIECE_VALUES[m.target.type] || 0) * 10;
    const currentDanger = getBestAttackerValue(m.fromRow, m.fromCol, "white", now);
    if (currentDanger > 0 && m.piece.type !== "K") {
      quick += (PIECE_VALUES[m.piece.type] || 0) * currentDanger * 3.5;
    }
    quick += (7 - (Math.abs(3.5 - m.toRow) + Math.abs(3.5 - m.toCol))) * 0.15;
    return { move: m, quick };
  });

  scoredShallow.sort((a, b) => b.quick - a.quick);
  const candidates = scoredShallow.slice(0, 18);

  let bestMinimax = -Infinity;
  let chosenMove = candidates[0].move;

  for (const item of candidates) {
    const m = item.move;
    const savedFrom = board[m.fromRow][m.fromCol];
    const savedTo = board[m.toRow][m.toCol];
    board[m.toRow][m.toCol] = savedFrom;
    board[m.fromRow][m.fromCol] = null;

    let worstReplyScore = evaluateBoardForBlack();
    const whiteReplies = collectReadyMovesForColor("white");

    if (whiteReplies.length > 0) {
      whiteReplies.sort((a, b) => {
        const va = a.target ? PIECE_VALUES[a.target.type] || 0 : 0;
        const vb = b.target ? PIECE_VALUES[b.target.type] || 0 : 0;
        return vb - va;
      });
      const topWhiteReplies = whiteReplies.slice(0, 14);
      for (const wr of topWhiteReplies) {
        const wFrom = board[wr.fromRow][wr.fromCol];
        const wTo = board[wr.toRow][wr.toCol];
        board[wr.toRow][wr.toCol] = wFrom;
        board[wr.fromRow][wr.fromCol] = null;
        const evalAfterReply = evaluateBoardForBlack();
        if (evalAfterReply < worstReplyScore) worstReplyScore = evalAfterReply;
        board[wr.fromRow][wr.fromCol] = wFrom;
        board[wr.toRow][wr.toCol] = wTo;
      }
    }

    const landingDanger = getBestAttackerValue(m.toRow, m.toCol, "white", now);
    const pieceVal = m.piece.type === "K" ? 18 : PIECE_VALUES[m.piece.type] || 0;
    const safetyAdjust = landingDanger > 0 ? -pieceVal * landingDanger * 0.35 : 0;
    const finalScore = worstReplyScore + safetyAdjust + Math.random() * 0.03;

    board[m.fromRow][m.fromCol] = savedFrom;
    board[m.toRow][m.toCol] = savedTo;

    if (finalScore > bestMinimax) {
      bestMinimax = finalScore;
      chosenMove = m;
    }
  }

  return chosenMove;
}