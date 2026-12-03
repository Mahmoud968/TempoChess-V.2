// js/game.js
import { state, bridge, BOARD_SIZE, COOLDOWN_MS } from "./state.js";
import { isInsideBoard, isValidMove, getValidMovesForSquare, createPiece, toAlgebraic } from "./rules.js";
import { collectReadyMovesForColor, pickBestAiMove, getAiReactionDelayMs } from "./ai.js";
import { renderBoard, initBoardDom, refreshSquareLabels, updatePauseUI, startCooldownLoop, triggerScreenShake, getPieceSvg } from "./render.js";
import { TRANSLATIONS, applyLanguage, t } from "./i18n.js";
import {
  startHostRoom, joinFriendRoom, cleanupOnlineSession,
  sendOnlineMessage, broadcastOnlineState, updateOnlineUI,
} from "./online.js";

// =========================================================
// صوت
// =========================================================
function playSound(kind) {
  if (!state.soundEnabled) return;
  try {
    if (!state.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      state.audioCtx = new AC();
    }
    if (state.audioCtx.state === "suspended") state.audioCtx.resume();
    const ctx = state.audioCtx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === "move") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now); osc.stop(now + 0.09);
    } else if (kind === "capture") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.13);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now); osc.stop(now + 0.14);
    } else if (kind === "blocked") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(135, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now); osc.stop(now + 0.06);
    } else if (kind === "victory") {
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, now + idx * 0.08);
        g.gain.setValueAtTime(0.1, now + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + idx * 0.08); o.stop(now + idx * 0.08 + 0.36);
      });
    }
  } catch {}
}

// =========================================================
// Cooldown + نهاية اللعبة
// =========================================================
function startCooldown(piece) {
  piece.cooldownEndTime = Date.now() + COOLDOWN_MS;
}

function checkGameOver(capturedPiece) {
  if (capturedPiece && capturedPiece.type === "K") {
    state.gameOver = true;
    state.isPaused = false;
    state.pauseStartTime = 0;
    state.winner = capturedPiece.color === "white" ? "black" : "white";
    state.selectedByColor = { white: null, black: null };
    state.lastSelectedColor = null;
    stopAiLoop();
    updatePauseUI();
    triggerScreenShake();
    showVictoryScreen(state.winner);
    playSound("victory");
    return true;
  }
  return false;
}

function showVictoryScreen(winningColor) {
  state.winner = winningColor;
  updateVictoryTexts();
  const victoryIcon = document.getElementById("victoryIcon");
  const victoryBackdrop = document.getElementById("victoryBackdrop");
  if (victoryIcon) victoryIcon.innerHTML = getPieceSvg("K", winningColor === "black" ? "black" : "white");
  if (victoryBackdrop) victoryBackdrop.classList.add("visible");
}

function updateVictoryTexts() {
  const victoryTitle = document.getElementById("victoryTitle");
  const victorySubtitle = document.getElementById("victorySubtitle");
  if (!state.winner || !victoryTitle || !victorySubtitle) return;
  const lang = TRANSLATIONS[state.currentLang];
  const isWhite = state.winner === "white";
  if (state.gameMode === "online" && state.onlineRole) {
    const myColor = state.onlineRole === "host" ? "white" : "black";
    const didWin = state.winner === myColor;
    victoryTitle.textContent = didWin ? lang.victoryOnlineWinTitle : lang.victoryOnlineLoseTitle;
    victorySubtitle.textContent = didWin ? lang.victoryOnlineWinSubtitle : lang.victoryOnlineLoseSubtitle;
  } else {
    victoryTitle.textContent = isWhite ? lang.victoryWhiteTitle : lang.victoryBlackTitle;
    victorySubtitle.textContent = isWhite ? lang.victoryWhiteSubtitle : lang.victoryBlackSubtitle;
  }
}

// =========================================================
// Pause/Resume
// =========================================================
function pauseGame() {
  if (!state.gameStarted || state.gameOver || state.isPaused) return;
  state.isPaused = true;
  state.pauseStartTime = Date.now();
  stopAiLoop();
  if (state.animationFrameId !== null) {
    window.cancelAnimationFrame(state.animationFrameId);
    state.animationFrameId = null;
  }
  updatePauseUI();
  renderBoard();
  if (state.gameMode === "online" && state.onlineRole === "host") broadcastOnlineState("pause");
}

function resumeGame() {
  if (!state.gameStarted || state.gameOver || !state.isPaused) return;
  const pausedDuration = Date.now() - state.pauseStartTime;
  for (let r = 0; r < BOARD_SIZE; r++)
    for (let c = 0; c < BOARD_SIZE; c++) {
      const p = state.board[r][c];
      if (p && p.cooldownEndTime > 0) p.cooldownEndTime += pausedDuration;
    }
  if (state.aiNextActionTime > 0) state.aiNextActionTime += pausedDuration;
  state.isPaused = false;
  state.pauseStartTime = 0;
  updatePauseUI();
  renderBoard();
  startCooldownLoop();
  if (state.gameMode === "ai") startAiLoop(true);
  if (state.gameMode === "online" && state.onlineRole === "host") broadcastOnlineState("resume");
}

// =========================================================
// الحركات
// =========================================================
function tryExecuteMoveForColor(color, toRow, toCol) {
  const sel = state.selectedByColor[color];
  if (!sel) return false;
  const movingPiece = state.board[sel.row][sel.col];
  if (!movingPiece || movingPiece.color !== color) {
    state.selectedByColor[color] = null;
    return false;
  }
  if (Date.now() < movingPiece.cooldownEndTime) {
    state.selectedByColor[color] = null;
    playSound("blocked");
    return false;
  }
  if (!isValidMove(sel.row, sel.col, toRow, toCol)) return false;

  if (state.gameMode === "online" && state.onlineRole === "guest") {
    if (!state.onlineConn || !state.onlineConn.open) return false;
    const fromRow = sel.row, fromCol = sel.col;
    state.selectedByColor[color] = null;
    if (state.lastSelectedColor === color) state.lastSelectedColor = null;
    sendOnlineMessage({ type: "move_request", fromRow, fromCol, toRow, toCol });
    renderBoard();
    return true;
  }

  const targetPiece = state.board[toRow][toCol];
  state.board[toRow][toCol] = movingPiece;
  state.board[sel.row][sel.col] = null;
  state.lastMove = { fromRow: sel.row, fromCol: sel.col, toRow, toCol };
  state.selectedByColor[color] = null;

  if (targetPiece) {
    const opp = color === "white" ? "black" : "white";
    const oppSel = state.selectedByColor[opp];
    if (oppSel && oppSel.row === toRow && oppSel.col === toCol) state.selectedByColor[opp] = null;
  }

  startCooldown(movingPiece);
  const won = checkGameOver(targetPiece);
  if (!won) playSound(targetPiece ? "capture" : "move");
  renderBoard();
  if (state.gameMode === "online" && state.onlineRole === "host")
    broadcastOnlineState(won ? "victory" : targetPiece ? "capture" : "move");
  return true;
}

function handleSquareClick(row, col) {
  if (state.gameOver || !state.gameStarted || state.isPaused) return;
  if (state.gameMode === "online" && (!state.onlineConn || !state.onlineConn.open)) return;

  const clickedPiece = state.board[row][col];
  const now = Date.now();
  const colorOrder = state.lastSelectedColor === "black" ? ["black", "white"] : ["white", "black"];

  for (const color of colorOrder) {
    const sel = state.selectedByColor[color];
    if (!sel) continue;
    if (sel.row === row && sel.col === col) {
      state.selectedByColor[color] = null;
      if (state.lastSelectedColor === color) {
        const other = color === "white" ? "black" : "white";
        state.lastSelectedColor = state.selectedByColor[other] ? other : null;
      }
      renderBoard();
      return;
    }
    if (tryExecuteMoveForColor(color, row, col)) return;
  }

  if (clickedPiece) {
    if (state.gameMode === "ai" && clickedPiece.color === "black") return;
    if (state.gameMode === "online") {
      const myColor = state.onlineRole === "host" ? "white" : "black";
      if (clickedPiece.color !== myColor) return;
    }
    if (now < clickedPiece.cooldownEndTime) { playSound("blocked"); return; }
    state.selectedByColor[clickedPiece.color] = { row, col };
    state.lastSelectedColor = clickedPiece.color;
    renderBoard();
    return;
  }

  if (state.lastSelectedColor) {
    state.selectedByColor[state.lastSelectedColor] = null;
    const other = state.lastSelectedColor === "white" ? "black" : "white";
    state.lastSelectedColor = state.selectedByColor[other] ? other : null;
    renderBoard();
  }
}

// =========================================================
// AI
// =========================================================
function executeAiMove(move) {
  if (!move || state.gameOver) return false;
  if (!isValidMove(move.fromRow, move.fromCol, move.toRow, move.toCol)) return false;
  const movingPiece = state.board[move.fromRow][move.fromCol];
  const targetPiece = state.board[move.toRow][move.toCol];
  if (!movingPiece || movingPiece.color !== "black") return false;

  state.board[move.toRow][move.toCol] = movingPiece;
  state.board[move.fromRow][move.fromCol] = null;
  state.lastMove = { fromRow: move.fromRow, fromCol: move.fromCol, toRow: move.toRow, toCol: move.toCol };

  if (targetPiece && state.selectedByColor.white &&
      state.selectedByColor.white.row === move.toRow && state.selectedByColor.white.col === move.toCol) {
    state.selectedByColor.white = null;
    if (state.lastSelectedColor === "white") state.lastSelectedColor = null;
  }

  startCooldown(movingPiece);
  if (!checkGameOver(targetPiece)) playSound(targetPiece ? "capture" : "move");
  renderBoard();
  return true;
}

function aiTick() {
  if (state.gameOver || !state.gameStarted || state.gameMode !== "ai" || state.isPaused) return;
  const now = Date.now();
  const scanInterval = state.aiHasReadyMoves ? 500 : 1000;
  if (now - state.lastAiScanTime < scanInterval) return;
  state.lastAiScanTime = now;

  const readyMoves = collectReadyMovesForColor("black");
  const aiThinkingText = document.getElementById("aiThinkingText");
  if (readyMoves.length === 0) {
    state.aiHasReadyMoves = false;
    if (aiThinkingText) aiThinkingText.textContent = t("aiWaiting");
    return;
  }
  state.aiHasReadyMoves = true;
  if (aiThinkingText) aiThinkingText.textContent = t("aiThinking");
  if (now < state.aiNextActionTime) return;

  const best = pickBestAiMove(readyMoves, state.aiDifficulty);
  if (best) executeAiMove(best);

  if (!state.gameOver && !state.isPaused && state.aiDifficulty !== "easy") {
    const maxExtra = state.aiDifficulty === "hard" ? 2 : 1;
    for (let i = 0; i < maxExtra && !state.gameOver && !state.isPaused; i++) {
      const follow = collectReadyMovesForColor("black");
      if (follow.length === 0) break;
      const captureMoves = follow.filter(m => m.target !== null)
        .sort((a, b) => (a.target.type === "K" ? 99 : 0) - (b.target.type === "K" ? 99 : 0));
      const extra = captureMoves[0] ||
        (state.aiDifficulty === "hard" && Math.random() < 0.45 ? pickBestAiMove(follow, "hard") : null);
      if (!extra) break;
      executeAiMove(extra);
    }
  }
  state.aiNextActionTime = Date.now() + getAiReactionDelayMs(state.aiDifficulty);
}

function stopAiLoop() {
  if (state.aiIntervalId !== null) {
    window.clearInterval(state.aiIntervalId);
    state.aiIntervalId = null;
  }
}

function startAiLoop(preserveNextTime = false) {
  stopAiLoop();
  if (state.gameMode !== "ai" || !state.gameStarted || state.gameOver || state.isPaused) return;
  if (!preserveNextTime) state.aiNextActionTime = Date.now() + getAiReactionDelayMs(state.aiDifficulty);
  state.aiIntervalId = window.setInterval(aiTick, 500);
}

// =========================================================
// initBoard
// =========================================================
function initBoard() {
  stopAiLoop();
  state.isPaused = false;
  state.pauseStartTime = 0;
  state.particles = [];
  state.renderedBoardFlipped = null; // ✅ إعادة تعيين اتجاه الرقعة
  const canvas = document.getElementById("particleCanvas");
  if (canvas) { const ctx = canvas.getContext("2d"); if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height); }

  state.board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
  state.selectedByColor = { white: null, black: null };
  state.lastSelectedColor = null;
  state.lastMove = null;
  state.gameOver = false;
  state.winner = null;

  const backRank = ["R", "N", "B", "Q", "K", "B", "N", "R"];
  for (let col = 0; col < BOARD_SIZE; col++) {
    state.board[0][col] = createPiece(backRank[col], "black");
    state.board[1][col] = createPiece("P", "black");
    state.board[6][col] = createPiece("P", "white");
    state.board[7][col] = createPiece(backRank[col], "white");
  }

  document.querySelector(".app-shell")?.classList.remove("screen-shake");
  updatePauseUI();
  document.getElementById("victoryBackdrop")?.classList.remove("visible");
  renderBoard();
  startCooldownLoop();
  if (state.gameStarted && state.gameMode === "ai") startAiLoop();
  if (state.gameStarted && state.gameMode === "online" && state.onlineRole === "host") broadcastOnlineState("init");
}

function handleRestartAction() {
  if (state.gameMode === "online") {
    if (state.onlineRole === "guest") {
      if (state.onlineConn && state.onlineConn.open) sendOnlineMessage({ type: "restart_request" });
      else document.getElementById("startBackdrop")?.classList.add("visible");
      return;
    }
    if (state.onlineRole === "host" && state.onlineConn && state.onlineConn.open) {
      state.gameStarted = true;
      document.getElementById("startBackdrop")?.classList.remove("visible");
      initBoard();
      return;
    }
    document.getElementById("startBackdrop")?.classList.add("visible");
    return;
  }
  state.gameStarted = true;
  document.getElementById("startBackdrop")?.classList.remove("visible");
  initBoard();
}

// =========================================================
// ربط الجسر
// =========================================================
bridge.checkGameOver = checkGameOver;
bridge.startCooldown = startCooldown;
bridge.playSound = playSound;
bridge.initBoard = initBoard;
bridge.stopAiLoop = stopAiLoop;
bridge.updateVictoryTexts = updateVictoryTexts;
bridge.refreshSquareLabels = refreshSquareLabels;
bridge.updateOnlineUI = updateOnlineUI;

// =========================================================
// Event Listeners
// =========================================================
document.querySelectorAll("[data-start-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = btn.dataset.startMode;
    if (state.gameMode === "online" && next !== "online") cleanupOnlineSession();
    state.gameMode = next;
    updateOnlineUI();
    document.querySelectorAll("[data-start-mode], [data-hud-mode]").forEach(b => {
      b.classList.toggle("active", (b.dataset.startMode || b.dataset.hudMode) === state.gameMode);
    });
    document.getElementById("startDifficultyWrap")?.classList.toggle("is-hidden", state.gameMode !== "ai");
    document.getElementById("startOnlineWrap")?.classList.toggle("is-hidden", state.gameMode !== "online");
    document.getElementById("startGameBtn")?.classList.toggle("is-hidden", state.gameMode === "online");
    document.getElementById("hudOnlineWrap")?.classList.toggle("is-hidden", state.gameMode !== "online");
  });
});

document.querySelectorAll("[data-start-diff]").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.aiDifficulty = btn.dataset.startDiff;
    document.querySelectorAll("[data-start-diff], [data-hud-diff]").forEach(b => {
      b.classList.toggle("active", (b.dataset.startDiff || b.dataset.hudDiff) === state.aiDifficulty);
    });
  });
});

document.querySelectorAll("[data-hud-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = btn.dataset.hudMode;
    if (next === "online") {
      stopAiLoop();
      state.gameMode = "online";
      if (state.onlineStatus !== "connected") {
        state.gameStarted = false;
        document.getElementById("startBackdrop")?.classList.add("visible");
      }
      updateOnlineUI();
      return;
    }
    if (next === state.gameMode && state.gameStarted) return;
    cleanupOnlineSession();
    state.gameMode = next;
    state.gameStarted = true;
    document.getElementById("startBackdrop")?.classList.remove("visible");
    initBoard();
  });
});

document.querySelectorAll("[data-hud-diff]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = btn.dataset.hudDiff;
    if (next === state.aiDifficulty && state.gameStarted) return;
    state.aiDifficulty = next;
    state.gameStarted = true;
    document.getElementById("startBackdrop")?.classList.remove("visible");
    initBoard();
  });
});

document.getElementById("createRoomBtn")?.addEventListener("click", () => startHostRoom(0));
document.getElementById("copyRoomCodeBtn")?.addEventListener("click", () => {
  if (!state.onlineRoomCode) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(state.onlineRoomCode).catch(() => {});
  }
  state.roomCodeCopied = true;
  updateOnlineUI();
  window.setTimeout(() => { state.roomCodeCopied = false; updateOnlineUI(); }, 1500);
});
document.getElementById("joinRoomBtn")?.addEventListener("click", () => {
  joinFriendRoom(document.getElementById("joinCodeInput")?.value || "");
});
document.getElementById("joinCodeInput")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); joinFriendRoom(e.target.value); }
});
document.getElementById("hudOpenLobbyBtn")?.addEventListener("click", () => {
  state.gameMode = "online";
  updateOnlineUI();
  document.getElementById("startBackdrop")?.classList.add("visible");
});
document.getElementById("startGameBtn")?.addEventListener("click", () => {
  if (state.gameMode === "online") return;
  state.gameStarted = true;
  document.getElementById("startBackdrop")?.classList.remove("visible");
  initBoard();
});
document.getElementById("gameStatusBtn")?.addEventListener("click", () => {
  if (state.gameOver || !state.gameStarted) return;
  if (state.gameMode === "online" && state.onlineRole === "guest") {
    sendOnlineMessage({ type: "toggle_pause" });
    return;
  }
  if (state.isPaused) resumeGame(); else pauseGame();
});
document.querySelector(".app-shell")?.addEventListener("animationend", (e) => {
  if (e.animationName === "shake") document.querySelector(".app-shell")?.classList.remove("screen-shake");
});
document.getElementById("restartBtn")?.addEventListener("click", handleRestartAction);
document.getElementById("victoryRestartBtn")?.addEventListener("click", handleRestartAction);
document.getElementById("victoryCloseBtn")?.addEventListener("click", () => {
  document.getElementById("victoryBackdrop")?.classList.remove("visible");
});
document.getElementById("langToggleBtn")?.addEventListener("click", () => {
  state.currentLang = state.currentLang === "en" ? "ar" : "en";
  try { localStorage.setItem("tempo:lang", state.currentLang); } catch {}
  applyLanguage();
  renderBoard();
});
document.getElementById("soundToggleBtn")?.addEventListener("click", () => {
  state.soundEnabled = !state.soundEnabled;
  try { localStorage.setItem("tempo:sound", state.soundEnabled ? "on" : "off"); } catch {}
  const btn = document.getElementById("soundToggleBtn");
  if (btn) {
    const lang = TRANSLATIONS[state.currentLang];
    btn.textContent = state.soundEnabled ? lang.soundOn : lang.soundOff;
    btn.setAttribute("aria-pressed", String(state.soundEnabled));
  }
});
window.addEventListener("pagehide", () => {
  cleanupOnlineSession();
  if (state.audioCtx && state.audioCtx.state !== "closed") state.audioCtx.close().catch(() => {});
});

// =========================================================
// تشغيل
// =========================================================
// استرجاع الإعدادات
try {
  state.soundEnabled = localStorage.getItem("tempo:sound") !== "off";
  const savedLang = localStorage.getItem("tempo:lang");
  if (savedLang === "ar" || savedLang === "en") state.currentLang = savedLang;
} catch {}

initBoardDom();
// ربط أزرار المربعات
for (let r = 0; r < BOARD_SIZE; r++)
  for (let c = 0; c < BOARD_SIZE; c++)
    state.squareElements[r][c].addEventListener("click", () => handleSquareClick(r, c));

applyLanguage();
initBoard();

// =========================================================
// Debug hooks للاختبارات
// =========================================================
if (new URL(location.href).searchParams.has("debug")) {
  window.__tempo__ = {
    state,
    bridge,
    isValidMove,
    isInsideBoard,
    getValidMovesForSquare,
    renderBoard,
    initBoard,
    handleSquareClick,
    // للوصول من الـ online.js
    applyRemoteState: (await import("./online.js")).applyRemoteState,
    handleRemoteMoveRequest: (await import("./online.js")).handleRemoteMoveRequest,
    generateRoomCode: (await import("./online.js")).generateRoomCode,
    isValidRemoteBoard: (await import("./online.js")).isValidRemoteBoard,
    sanitizeRemotePiece: (await import("./online.js")).sanitizeRemotePiece,
    startHostRoom: (await import("./online.js")).startHostRoom,
    joinFriendRoom: (await import("./online.js")).joinFriendRoom,
  };
}