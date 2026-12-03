// js/online.js
import { state, bridge, BOARD_SIZE, COOLDOWN_MS, PEER_ID_PREFIX, ROOM_CODE_ALPHABET } from "./state.js";
import { isValidMove, isInsideBoard } from "./rules.js";
import { renderBoard, triggerScreenShake, startCooldownLoop, updatePauseUI } from "./render.js";
import { TRANSLATIONS } from "./i18n.js";

function t(key) {
  const lang = TRANSLATIONS[state.currentLang] || TRANSLATIONS.en;
  return lang[key] !== undefined ? lang[key] : key;
}

// =========================================================
// Rate limiter
// =========================================================
function makeRateLimiter(perSec = 10, burst = 20) {
  let tokens = burst;
  let last = Date.now();
  return function consume() {
    const now = Date.now();
    tokens = Math.min(burst, tokens + ((now - last) / 1000) * perSec);
    last = now;
    if (tokens < 1) return false;
    tokens -= 1;
    return true;
  };
}

// =========================================================
// تحقق من بيانات الشبكة
// =========================================================
const VALID_PIECE_TYPES = new Set(["K", "Q", "R", "B", "N", "P"]);

export function isValidRemoteBoard(b) {
  return Array.isArray(b) && b.length === BOARD_SIZE &&
    b.every(row => Array.isArray(row) && row.length === BOARD_SIZE);
}

export function sanitizeRemotePiece(cell, refTime) {
  if (!cell || typeof cell !== "object") return null;
  if (typeof cell.type !== "string" || !VALID_PIECE_TYPES.has(cell.type)) return null;
  if (cell.color !== "white" && cell.color !== "black") return null;
  if (!Number.isSafeInteger(cell.id) || cell.id <= 0 || cell.id >= 1e9) return null;
  const cd = Number(cell.remainingCooldownMs);
  const remaining = Number.isFinite(cd) ? Math.max(0, Math.min(COOLDOWN_MS, cd)) : 0;
  return {
    id: cell.id,
    type: cell.type,
    color: cell.color,
    cooldownEndTime: remaining > 0 ? refTime + remaining : 0,
  };
}

// =========================================================
// توليد كود آمن
// =========================================================
export function generateRoomCode(length = 6) {
  const alphabet = ROOM_CODE_ALPHABET;
  const n = alphabet.length;
  const limit = 256 - (256 % n);
  const bytes = new Uint8Array(1);
  let code = "";
  while (code.length < length) {
    crypto.getRandomValues(bytes);
    if (bytes[0] < limit) code += alphabet[bytes[0] % n];
  }
  return code;
}

// =========================================================
// الاتصال
// =========================================================
function getPeerConfig() {
  return {
    debug: 0,
    config: {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
      ],
    },
  };
}

export function cleanupOnlineSession() {
  if (state.onlineConnectTimeoutId !== null) {
    window.clearTimeout(state.onlineConnectTimeoutId);
    state.onlineConnectTimeoutId = null;
  }
  if (state.onlineConn) {
    try { state.onlineConn.close(); } catch {}
    state.onlineConn = null;
  }
  if (state.peerInstance) {
    try { state.peerInstance.destroy(); } catch {}
    state.peerInstance = null;
  }
  state.onlineRole = null;
  state.onlineRoomCode = "";
  state.onlineStatus = "disconnected";
  state.onlineErrorKey = "";
  state.roomCodeCopied = false;
  updateOnlineUI();
}

export function sendOnlineMessage(payload) {
  if (state.onlineConn && state.onlineConn.open) {
    try { state.onlineConn.send(payload); } catch {}
  }
}

function serializeOnlineState(eventKind) {
  const refTime = state.isPaused ? state.pauseStartTime : Date.now();
  const serializedBoard = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    const rowArr = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      const p = state.board[r][c];
      if (!p) rowArr.push(null);
      else rowArr.push({
        id: p.id, type: p.type, color: p.color,
        remainingCooldownMs: Math.max(0, p.cooldownEndTime - refTime),
      });
    }
    serializedBoard.push(rowArr);
  }
  return {
    type: "state",
    seq: ++state.stateSeq,
    eventKind: eventKind || "sync",
    board: serializedBoard,
    lastMove: state.lastMove,
    gameOver: state.gameOver,
    winner: state.winner,
    isPaused: state.isPaused,
    nextPieceId: state.nextPieceId,
  };
}

export function broadcastOnlineState(eventKind) {
  if (state.gameMode !== "online" || state.onlineRole !== "host") return;
  sendOnlineMessage(serializeOnlineState(eventKind));
}

export function applyRemoteState(msg) {
  if (!msg || typeof msg !== "object") return;
  if (!isValidRemoteBoard(msg.board)) {
    console.warn("[online] rejected malformed board");
    return;
  }
  if (typeof msg.seq === "number" && msg.seq <= state.lastAppliedStateSeq) return;
  if (typeof msg.seq === "number") state.lastAppliedStateSeq = msg.seq;

  const wasGameOver = state.gameOver;
  const guestNow = Date.now();

  state.isPaused = Boolean(msg.isPaused);
  state.pauseStartTime = state.isPaused ? guestNow : 0;
  state.lastMove = msg.lastMove && Number.isInteger(msg.lastMove.fromRow) ? msg.lastMove : null;
  state.gameOver = Boolean(msg.gameOver);
  state.winner = (msg.winner === "white" || msg.winner === "black") ? msg.winner : null;
  if (Number.isSafeInteger(msg.nextPieceId) && msg.nextPieceId > 0 && msg.nextPieceId < 1e9) {
    state.nextPieceId = Math.max(state.nextPieceId, msg.nextPieceId);
  }

  state.board = msg.board.map(row => row.map(cell => sanitizeRemotePiece(cell, guestNow)));

  if (state.selectedByColor.black) {
    const sel = state.selectedByColor.black;
    const p = state.board[sel.row] && state.board[sel.row][sel.col];
    if (!p || p.color !== "black" || guestNow < p.cooldownEndTime) {
      state.selectedByColor.black = null;
      if (state.lastSelectedColor === "black") state.lastSelectedColor = null;
    }
  }
  state.selectedByColor.white = null;

  if (msg.eventKind === "init") {
    state.selectedByColor = { white: null, black: null };
    state.lastSelectedColor = null;
    state.particles = [];
    const canvas = document.getElementById("particleCanvas");
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    const shell = document.querySelector(".app-shell");
    if (shell) shell.classList.remove("screen-shake");
    const victoryBackdrop = document.getElementById("victoryBackdrop");
    if (victoryBackdrop) victoryBackdrop.classList.remove("visible");
  }

  updatePauseUI();
  renderBoard();

  if (!state.isPaused && !state.gameOver) startCooldownLoop();
  else if (state.animationFrameId !== null) {
    window.cancelAnimationFrame(state.animationFrameId);
    state.animationFrameId = null;
  }

  if (state.gameOver && !wasGameOver && state.winner) {
    triggerScreenShake();
    bridge.updateVictoryTexts();
    const victoryIcon = document.getElementById("victoryIcon");
    const victoryBackdrop = document.getElementById("victoryBackdrop");
    if (victoryIcon) victoryIcon.innerHTML = "";
    if (victoryBackdrop) victoryBackdrop.classList.add("visible");
    bridge.playSound("victory");
  } else if (msg.eventKind === "capture") bridge.playSound("capture");
  else if (msg.eventKind === "move") bridge.playSound("move");
}

export function handleRemoteMoveRequest(msg) {
  if (state.gameMode !== "online" || state.onlineRole !== "host" ||
      !state.gameStarted || state.gameOver || state.isPaused) return;
  if (!msg || typeof msg !== "object") return;

  const { fromRow, fromCol, toRow, toCol } = msg;
  if (!isInsideBoard(fromRow, fromCol) || !isInsideBoard(toRow, toCol)) {
    broadcastOnlineState("sync");
    return;
  }
  const movingPiece = state.board[fromRow][fromCol];
  if (!movingPiece || movingPiece.color !== "black" ||
      !isValidMove(fromRow, fromCol, toRow, toCol)) {
    sendOnlineMessage({ type: "move_rejected", reason: "invalid" });
    broadcastOnlineState("sync");
    return;
  }

  const targetPiece = state.board[toRow][toCol];
  state.board[toRow][toCol] = movingPiece;
  state.board[fromRow][fromCol] = null;
  state.lastMove = { fromRow, fromCol, toRow, toCol };

  if (targetPiece && state.selectedByColor.white &&
      state.selectedByColor.white.row === toRow && state.selectedByColor.white.col === toCol) {
    state.selectedByColor.white = null;
    if (state.lastSelectedColor === "white") state.lastSelectedColor = null;
  }

  bridge.startCooldown(movingPiece);
  const won = bridge.checkGameOver(targetPiece);
  if (!won) bridge.playSound(targetPiece ? "capture" : "move");
  renderBoard();
  broadcastOnlineState(won ? "victory" : targetPiece ? "capture" : "move");
}

function setupOnlineConnection(conn) {
  if (state.onlineConn && state.onlineConn !== conn) {
    try { state.onlineConn.close(); } catch {}
  }
  state.onlineConn = conn;
  const allow = makeRateLimiter(10, 20);

  conn.on("open", () => {
    if (state.onlineConnectTimeoutId !== null) {
      window.clearTimeout(state.onlineConnectTimeoutId);
      state.onlineConnectTimeoutId = null;
    }
    state.onlineStatus = "connected";
    state.onlineErrorKey = "";
    state.gameMode = "online";
    state.gameStarted = true;
    document.getElementById("startBackdrop")?.classList.remove("visible");
    syncModeAndDifficultyUI();
    updateOnlineUI();
    bridge.initBoard();
    if (state.onlineRole === "guest") sendOnlineMessage({ type: "hello" });
  });

  // ✅ try/catch + rate limiter على كل رسالة
  conn.on("data", (data) => {
    if (!allow()) return;
    try {
      if (!data || typeof data !== "object") return;
      if (state.onlineRole === "host") {
        if (data.type === "move_request") handleRemoteMoveRequest(data);
        else if (data.type === "restart_request") {
          if (window.confirm(t("restartConfirm"))) bridge.initBoard();
        } else if (data.type === "toggle_pause") {
          if (!state.gameOver && state.gameStarted) {
            if (state.isPaused) bridge.resumeGame?.();
            else bridge.pauseGame?.();
          }
        } else if (data.type === "hello") broadcastOnlineState("init");
      } else if (state.onlineRole === "guest") {
        if (data.type === "state") applyRemoteState(data);
        else if (data.type === "move_rejected") bridge.playSound("blocked");
      }
    } catch (err) {
      console.warn("[online] handler error:", err && err.message);
      if (state.onlineRole === "host") broadcastOnlineState("sync");
    }
  });

  const handleDisconnect = () => {
    if (state.onlineConn !== conn) return;
    state.onlineConn = null;
    state.onlineStatus = "disconnected";
    state.onlineErrorKey = "errFriendLeft";
    updateOnlineUI();
  };

  conn.on("close", handleDisconnect);
  conn.on("error", () => {
    state.onlineErrorKey = state.onlineStatus !== "connected" ? "errRoomNotFound" : "errFriendLeft";
    state.onlineStatus = "disconnected";
    updateOnlineUI();
  });
}

export function startHostRoom(retryCount = 0) {
  if (typeof window.Peer === "undefined") {
    state.onlineErrorKey = "errPeerUnavailable";
    updateOnlineUI();
    return;
  }
  cleanupOnlineSession();
  const code = generateRoomCode(6);
  state.onlineRole = "host";
  state.onlineRoomCode = code;
  state.onlineStatus = "creating";
  updateOnlineUI();

  const peer = new window.Peer(PEER_ID_PREFIX + code, getPeerConfig());
  state.peerInstance = peer;

  peer.on("open", () => {
    if (state.peerInstance !== peer) return;
    state.onlineStatus = "waiting";
    updateOnlineUI();
  });
  peer.on("connection", (conn) => {
    if (state.peerInstance !== peer) return;
    if (state.onlineConn && state.onlineConn.open) { conn.close(); return; }
    setupOnlineConnection(conn);
  });
  peer.on("error", (err) => {
    if (state.peerInstance !== peer) return;
    if (err && err.type === "unavailable-id" && retryCount < 3) {
      startHostRoom(retryCount + 1);
      return;
    }
    state.onlineStatus = "disconnected";
    state.onlineErrorKey = "errNetwork";
    updateOnlineUI();
  });
}

export function joinFriendRoom(rawCode) {
  if (typeof window.Peer === "undefined") {
    state.onlineErrorKey = "errPeerUnavailable";
    updateOnlineUI();
    return;
  }
  const cleanCode = String(rawCode || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (cleanCode.length < 4 || cleanCode.length > 6) {
    state.onlineErrorKey = "errInvalidCode";
    updateOnlineUI();
    return;
  }
  cleanupOnlineSession();
  state.onlineRole = "guest";
  state.onlineRoomCode = cleanCode;
  state.onlineStatus = "connecting";
  updateOnlineUI();

  const peer = new window.Peer(getPeerConfig());
  state.peerInstance = peer;

  state.onlineConnectTimeoutId = window.setTimeout(() => {
    if (state.onlineStatus !== "connected") {
      cleanupOnlineSession();
      state.onlineErrorKey = "errRoomNotFound";
      updateOnlineUI();
    }
  }, 10000);

  peer.on("open", () => {
    if (state.peerInstance !== peer) return;
    const conn = peer.connect(PEER_ID_PREFIX + cleanCode, { reliable: true });
    setupOnlineConnection(conn);
  });
  peer.on("error", (err) => {
    if (state.peerInstance !== peer) return;
    if (state.onlineConnectTimeoutId !== null) {
      window.clearTimeout(state.onlineConnectTimeoutId);
      state.onlineConnectTimeoutId = null;
    }
    state.onlineStatus = "disconnected";
    state.onlineErrorKey = err && err.type === "peer-unavailable" ? "errRoomNotFound" : "errNetwork";
    updateOnlineUI();
  });
}

function syncModeAndDifficultyUI() {
  document.querySelectorAll("[data-start-mode], [data-hud-mode]").forEach((btn) => {
    const val = btn.dataset.startMode || btn.dataset.hudMode;
    btn.classList.toggle("active", val === state.gameMode);
  });
  document.querySelectorAll("[data-start-diff], [data-hud-diff]").forEach((btn) => {
    const val = btn.dataset.startDiff || btn.dataset.hudDiff;
    btn.classList.toggle("active", val === state.aiDifficulty);
  });
  const isAi = state.gameMode === "ai";
  const isOnline = state.gameMode === "online";
  document.getElementById("startDifficultyWrap")?.classList.toggle("is-hidden", !isAi);
  document.getElementById("hudDifficultyWrap")?.classList.toggle("is-hidden", !isAi);
  document.getElementById("startOnlineWrap")?.classList.toggle("is-hidden", !isOnline);
  document.getElementById("startGameBtn")?.classList.toggle("is-hidden", isOnline);
  document.getElementById("hudOnlineWrap")?.classList.toggle("is-hidden", !isOnline);
  updateOnlineUI();
}

export function updateOnlineUI() {
  const lang = TRANSLATIONS[state.currentLang] || TRANSLATIONS.en;
  let badgeClass = "is-disconnected";
  let badgeText = lang.connDisconnected;
  let statusText = lang.onlinePromptIdle;

  if (state.onlineStatus === "connected") {
    badgeClass = "is-connected"; badgeText = lang.connConnected; statusText = lang.onlineStatusConnected;
  } else if (state.onlineStatus === "waiting") {
    badgeClass = "is-waiting"; badgeText = lang.connWaiting; statusText = lang.onlineStatusWaiting;
  } else if (state.onlineStatus === "creating") {
    badgeClass = "is-waiting"; badgeText = lang.connConnecting; statusText = lang.onlineStatusCreating;
  } else if (state.onlineStatus === "connecting") {
    badgeClass = "is-waiting"; badgeText = lang.connConnecting; statusText = lang.onlineStatusConnecting;
  }

  const startBadge = document.getElementById("startConnBadge");
  const startBadgeText = document.getElementById("startConnBadgeText");
  const hudBadge = document.getElementById("hudConnBadge");
  const hudBadgeText = document.getElementById("hudConnBadgeText");
  const startStatus = document.getElementById("startOnlineStatusText");
  if (startBadge) startBadge.className = `conn-badge ${badgeClass}`;
  if (startBadgeText) startBadgeText.textContent = badgeText;
  if (hudBadge) hudBadge.className = `conn-badge ${badgeClass}`;
  if (hudBadgeText) hudBadgeText.textContent = badgeText;
  if (startStatus) startStatus.textContent = statusText;

  const showHostBox = state.onlineRole === "host" && state.onlineRoomCode.length > 0 && state.onlineStatus !== "disconnected";
  document.getElementById("hostRoomBox")?.classList.toggle("is-hidden", !showHostBox);
  const roomCodeDisplay = document.getElementById("roomCodeDisplay");
  if (roomCodeDisplay) roomCodeDisplay.textContent = state.onlineRoomCode || "-----";
  const copyBtn = document.getElementById("copyRoomCodeBtn");
  if (copyBtn) copyBtn.textContent = state.roomCodeCopied ? lang.copiedCodeBtn : lang.copyCodeBtn;
  const joinInput = document.getElementById("joinCodeInput");
  if (joinInput) joinInput.placeholder = lang.joinCodePlaceholder;
  const errEl = document.getElementById("onlineErrorText");
  if (errEl) errEl.textContent = state.onlineErrorKey ? lang[state.onlineErrorKey] || "" : "";
  const hudRoomCode = document.getElementById("hudRoomCode");
  if (hudRoomCode) hudRoomCode.textContent = state.onlineRoomCode || "—";
  const hudMyColor = document.getElementById("hudMyColor");
  if (hudMyColor) hudMyColor.textContent = state.onlineRole === "host" ? lang.sideHostWhite : state.onlineRole === "guest" ? lang.sideGuestBlack : "—";
  const startSubtitle = document.querySelector("#startBackdrop .victory-subtitle");
  if (startSubtitle) startSubtitle.textContent = state.gameMode === "online" ? lang.startSubtitleOnline : lang.startSubtitle;
}