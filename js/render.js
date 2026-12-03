// js/render.js
import { state, bridge, BOARD_SIZE, COOLDOWN_MS, FILES, MAX_PARTICLES } from "./state.js";
import { getValidMovesForSquare, toAlgebraic } from "./rules.js";
import { TRANSLATIONS } from "./i18n.js";

export function getPieceSvg(type, color) {
  const isWhite = color === "white";
  const fill = isWhite ? "#FFFFFF" : "#1D232C";
  const stroke = isWhite ? "#1E2530" : "#11151B";
  const detail = isWhite ? "#1E2530" : "#CBD5E1";
  switch (type) {
    case "K": return `<svg class="chess-svg" viewBox="0 0 45 45" aria-hidden="true"><g fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" stroke="${isWhite ? stroke : "#E2E8F0"}"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/><path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" fill="none" stroke="${detail}"/></g></svg>`;
    case "Q": return `<svg class="chess-svg" viewBox="0 0 45 45" aria-hidden="true"><g fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.6"/><circle cx="14" cy="9" r="2.6"/><circle cx="22.5" cy="8" r="2.6"/><circle cx="31" cy="9" r="2.6"/><circle cx="39" cy="12" r="2.6"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke="${detail}"/></g></svg>`;
    case "R": return `<svg class="chess-svg" viewBox="0 0 45 45" aria-hidden="true"><g fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none" stroke="${detail}"/><path d="M14 17h17M14 29.5h17M12.5 32.5h20" fill="none" stroke="${detail}"/></g></svg>`;
    case "B": return `<svg class="chess-svg" viewBox="0 0 45 45" aria-hidden="true"><g fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" stroke="${detail}"/></g></svg>`;
    case "N": return `<svg class="chess-svg" viewBox="0 0 45 45" aria-hidden="true"><g fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><circle cx="15" cy="15.5" r="0.9" fill="${detail}" stroke="none"/><path d="M9.5 25.5a0.5 0.5 0 1 1-1 0 0.5 0.5 0 1 1 1 0z" fill="${detail}" stroke="none"/></g></svg>`;
    default: return `<svg class="chess-svg" viewBox="0 0 45 45" aria-hidden="true"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  }
}

/** إنشاء شبكة DOM مرة واحدة فقط */
export function initBoardDom() {
  const chessboardEl = document.getElementById("chessboard");
  if (!chessboardEl) return;

  if (state.squareElements.length > 0) {
    // إعادة الاستخدام — تفريغ المحتوى القديم
    for (let r = 0; r < BOARD_SIZE; r++)
      for (let c = 0; c < BOARD_SIZE; c++)
        state.squareElements[r][c].innerHTML = "";
    if (state.captureLayerEl) state.captureLayerEl.innerHTML = "";
    return;
  }

  chessboardEl.innerHTML = "";
  state.squareElements = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));

  const lang = TRANSLATIONS[state.currentLang];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `square ${(row + col) % 2 === 0 ? "light" : "dark"}`;
      btn.dataset.row = String(row);
      btn.dataset.col = String(col);
      btn.setAttribute("aria-label", `${lang.squarePrefix} ${toAlgebraic(row, col)}`);
      btn.setAttribute("role", "gridcell");
      btn.setAttribute("aria-rowindex", String(row + 1));
      btn.setAttribute("aria-colindex", String(col + 1));
      chessboardEl.appendChild(btn);
      state.squareElements[row][col] = btn;
    }
  }

  const capLayer = document.createElement("div");
  capLayer.className = "capture-layer";
  capLayer.setAttribute("aria-hidden", "true");
  chessboardEl.appendChild(capLayer);
  state.captureLayerEl = capLayer;

  const pauseOverlay = document.createElement("div");
  pauseOverlay.className = "pause-overlay";
  pauseOverlay.setAttribute("role", "status");
  pauseOverlay.setAttribute("aria-live", "polite");
  pauseOverlay.textContent = lang.pauseOverlay;
  chessboardEl.appendChild(pauseOverlay);
  state.pauseOverlayEl = pauseOverlay;
}

export function refreshSquareLabels() {
  const lang = TRANSLATIONS[state.currentLang];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const el = state.squareElements[r] && state.squareElements[r][c];
      if (el) el.setAttribute("aria-label", `${lang.squarePrefix} ${toAlgebraic(r, c)}`);
    }
  }
}

function triggerScreenShake() {
  const shell = document.querySelector(".app-shell");
  if (!shell) return;
  shell.classList.remove("screen-shake");
  void shell.offsetWidth;
  shell.classList.add("screen-shake");
}
export { triggerScreenShake };

function updatePauseUI() {
  if (state.pauseOverlayEl) state.pauseOverlayEl.classList.toggle("visible", state.isPaused);
  const btn = document.getElementById("gameStatusBtn");
  if (btn) {
    btn.disabled = !state.gameStarted || state.gameOver;
    btn.setAttribute("aria-pressed", String(state.isPaused));
  }
}
export { updatePauseUI };

// ---- FLIP + Particles + Cooldown Visuals (منقول كما هو تقريباً) ----

function spawnCapturedGhost(capturedEl, oldRect) {
  if (!state.captureLayerEl || !oldRect || oldRect.width === 0) return;
  const chessboardEl = document.getElementById("chessboard");
  const boardRect = chessboardEl.getBoundingClientRect();
  const ghost = capturedEl.cloneNode(true);
  ghost.classList.remove("cooldown-ending");
  ghost.style.position = "absolute";
  ghost.style.left = `${oldRect.left - boardRect.left}px`;
  ghost.style.top = `${oldRect.top - boardRect.top}px`;
  ghost.style.width = `${oldRect.width}px`;
  ghost.style.height = `${oldRect.height}px`;
  ghost.style.opacity = "1";
  ghost.style.transform = "scale(1)";
  ghost.style.transition = "opacity 0.15s ease-out, transform 0.15s ease-out";
  state.captureLayerEl.appendChild(ghost);
  void ghost.offsetWidth;
  ghost.style.opacity = "0";
  ghost.style.transform = "scale(0.6)";
  window.setTimeout(() => { if (ghost.parentNode) ghost.remove(); }, 170);
}

function syncParticleCanvasSize() {
  const canvas = document.getElementById("particleCanvas");
  if (!canvas) return null;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const chessboardEl = document.getElementById("chessboard");
  const rect = chessboardEl.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { rect, ctx, canvas };
}

function spawnCaptureParticles(row, col, capturedColor) {
  const p = syncParticleCanvasSize();
  if (!p || p.rect.width === 0) return;
  const { rect } = p;
  const sqSize = rect.width / BOARD_SIZE;
  const flipped = isBoardFlipped();
  const visualRow = flipped ? BOARD_SIZE - 1 - row : row;
  const visualCol = flipped ? BOARD_SIZE - 1 - col : col;
  const cx = (visualCol + 0.5) * sqSize;
  const cy = (visualRow + 0.5) * sqSize;
  const count = 12 + Math.floor(Math.random() * 7);
  if (state.particles.length + count > MAX_PARTICLES) {
    state.particles.splice(0, state.particles.length + count - MAX_PARTICLES);
  }
  const palette = capturedColor === "white"
    ? ["#ffffff", "#f1f5f9", "#cbd5e1"]
    : ["#1e293b", "#334155", "#64748b"];
  const strokeCol = capturedColor === "white" ? "rgba(30, 41, 59, 0.35)" : "rgba(226, 232, 240, 0.4)";
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 70 + Math.random() * 145;
    state.particles.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 25,
      radius: 1.5 + Math.random() * 1.5,
      color: palette[i % palette.length],
      strokeColor: strokeCol,
      age: 0,
      maxLife: 580 + Math.random() * 60,
    });
  }
  if (state.particleRafId === null) {
    state.lastParticleFrameTime = performance.now();
    state.particleRafId = window.requestAnimationFrame(updateParticles);
  }
}

function updateParticles(timestamp) {
  const p = syncParticleCanvasSize();
  if (!p) { state.particleRafId = null; return; }
  const { rect, ctx } = p;
  const dtMs = Math.min(40, Math.max(0, timestamp - state.lastParticleFrameTime));
  const dt = dtMs / 1000;
  state.lastParticleFrameTime = timestamp;
  ctx.clearRect(0, 0, rect.width, rect.height);
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const particle = state.particles[i];
    particle.age += dtMs;
    if (particle.age >= particle.maxLife) { state.particles.splice(i, 1); continue; }
    particle.vy += 280 * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    const alpha = Math.max(0, 1 - particle.age / particle.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fillStyle = particle.color;
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = particle.strokeColor;
    ctx.stroke();
    ctx.restore();
  }
  if (state.particles.length > 0) {
    state.particleRafId = window.requestAnimationFrame(updateParticles);
  } else {
    state.particleRafId = null;
    ctx.clearRect(0, 0, rect.width, rect.height);
  }
}

function updatePieceCooldownDom(pieceWrap, piece, now) {
  const remainingMs = Math.max(0, piece.cooldownEndTime - now);
  if (remainingMs > 0) {
    const progressRatio = remainingMs / COOLDOWN_MS;
    const dropPercent = (1 - progressRatio) * 100;
    pieceWrap.classList.add("on-cooldown");
    if (remainingMs <= 1000) pieceWrap.classList.add("cooldown-ending");
    else pieceWrap.classList.remove("cooldown-ending");
    pieceWrap.style.opacity = (0.62 + 0.38 * (1 - progressRatio)).toFixed(3);
    let maskEl = pieceWrap.querySelector(".cooldown-mask");
    let tintEl = pieceWrap.querySelector(".cooldown-tint");
    if (!maskEl || !tintEl) {
      maskEl = document.createElement("div");
      maskEl.className = "cooldown-mask";
      tintEl = document.createElement("div");
      tintEl.className = "cooldown-tint";
      maskEl.appendChild(tintEl);
      pieceWrap.appendChild(maskEl);
    }
    tintEl.style.transform = `translateY(${dropPercent.toFixed(2)}%)`;
    tintEl.style.opacity = (0.45 + 0.55 * progressRatio).toFixed(3);
  } else {
    pieceWrap.classList.remove("on-cooldown", "cooldown-ending");
    pieceWrap.style.opacity = "";
    const maskEl = pieceWrap.querySelector(".cooldown-mask");
    if (maskEl) maskEl.remove();
  }
}

function animateFlipMove(pieceWrap, oldRect) {
  const newRect = pieceWrap.getBoundingClientRect();
  const dx = oldRect.left - newRect.left;
  const dy = oldRect.top - newRect.top;
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
  pieceWrap.style.transition = "none";
  pieceWrap.style.transform = `translate(${dx}px, ${dy}px)`;
  pieceWrap.style.zIndex = "15";
  void pieceWrap.offsetWidth;
  pieceWrap.style.transition = "transform 0.2s ease-out";
  pieceWrap.style.transform = "translate(0, 0)";
  const cleanup = () => {
    pieceWrap.style.zIndex = "";
    pieceWrap.style.transition = "";
    pieceWrap.style.transform = "";
  };
  pieceWrap.addEventListener("transitionend", cleanup, { once: true });
  window.setTimeout(cleanup, 230);
}

function isBoardFlipped() {
  return state.gameMode === "online" && state.onlineRole === "guest";
}

function syncBoardOrientation() {
  const flipped = isBoardFlipped();
  if (state.renderedBoardFlipped === flipped || state.squareElements.length === 0) return false;
  state.renderedBoardFlipped = flipped;
  const chessboardEl = document.getElementById("chessboard");
  const rankLabelsEl = document.querySelector(".rank-labels");
  const fileLabelsEl = document.querySelector(".file-labels");

  if (rankLabelsEl) {
    const spans = rankLabelsEl.querySelectorAll("span");
    for (let i = 0; i < BOARD_SIZE; i++) if (spans[i]) spans[i].textContent = String(flipped ? i + 1 : BOARD_SIZE - i);
  }
  if (fileLabelsEl) {
    const spans = fileLabelsEl.querySelectorAll("span");
    for (let i = 0; i < BOARD_SIZE; i++) if (spans[i]) spans[i].textContent = flipped ? FILES[BOARD_SIZE - 1 - i] : FILES[i];
  }
  const rowStart = flipped ? BOARD_SIZE - 1 : 0;
  const rowEnd = flipped ? -1 : BOARD_SIZE;
  const rowStep = flipped ? -1 : 1;
  const colStart = flipped ? BOARD_SIZE - 1 : 0;
  const colEnd = flipped ? -1 : BOARD_SIZE;
  const colStep = flipped ? -1 : 1;
  for (let row = rowStart; row !== rowEnd; row += rowStep) {
    for (let col = colStart; col !== colEnd; col += colStep) {
      chessboardEl.appendChild(state.squareElements[row][col]);
    }
  }
  if (state.captureLayerEl) chessboardEl.appendChild(state.captureLayerEl);
  if (state.pauseOverlayEl) chessboardEl.appendChild(state.pauseOverlayEl);
  return true;
}

export function renderBoard() {
  const now = state.isPaused ? state.pauseStartTime : Date.now();
  const orientationChanged = syncBoardOrientation();
  const board = state.board;

  const prevPieceRects = new Map();
  const prevSquarePieces = new Map();
  if (!orientationChanged) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const existingEl = state.squareElements[r][c].querySelector(".piece");
        if (existingEl && existingEl.dataset.pieceId) {
          const rect = existingEl.getBoundingClientRect();
          prevPieceRects.set(existingEl.dataset.pieceId, rect);
          prevSquarePieces.set(`${r},${c}`, {
            id: existingEl.dataset.pieceId,
            el: existingEl,
            rect,
          });
        }
      }
    }
  }

  const activeColor = state.lastSelectedColor && state.selectedByColor[state.lastSelectedColor]
    ? state.lastSelectedColor
    : state.selectedByColor.white ? "white"
    : state.selectedByColor.black ? "black" : null;

  const validTargetsMap = new Map();
  if (!state.gameOver && !state.isPaused && activeColor) {
    const sel = state.selectedByColor[activeColor];
    const piece = board[sel.row][sel.col];
    if (piece && piece.color === activeColor && now >= piece.cooldownEndTime) {
      for (const m of getValidMovesForSquare(sel.row, sel.col)) {
        validTargetsMap.set(`${m.row},${m.col}`, board[m.row][m.col] !== null);
      }
    } else {
      state.selectedByColor[activeColor] = null;
    }
  }

  let whiteTotal = 0, blackTotal = 0;
  const pendingFlip = [];

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const sqEl = state.squareElements[row][col];
      const piece = board[row][col];
      const isLight = (row + col) % 2 === 0;
      sqEl.className = `square ${isLight ? "light" : "dark"}`;

      if (state.lastMove &&
        ((state.lastMove.fromRow === row && state.lastMove.fromCol === col) ||
         (state.lastMove.toRow === row && state.lastMove.toCol === col))) {
        sqEl.classList.add("last-move");
      }
      if (state.selectedByColor.white && state.selectedByColor.white.row === row && state.selectedByColor.white.col === col)
        sqEl.classList.add("selected-white");
      if (state.selectedByColor.black && state.selectedByColor.black.row === row && state.selectedByColor.black.col === col)
        sqEl.classList.add("selected-black");

      const key = `${row},${col}`;
      const isValidTarget = validTargetsMap.has(key);
      const isCaptureTarget = validTargetsMap.get(key) === true;
      if (isValidTarget) {
        sqEl.classList.add("valid-move");
        if (isCaptureTarget) sqEl.classList.add("valid-capture");
      }

      const prevEntry = prevSquarePieces.get(key);

      if (piece) {
        if (piece.color === "white") whiteTotal++; else blackTotal++;
        const remainingMs = Math.max(0, piece.cooldownEndTime - now);
        if (remainingMs > 0) sqEl.classList.add("has-cooldown");

        if (prevEntry && prevEntry.id === String(piece.id)) {
          const dot = sqEl.querySelector(".valid-dot");
          if (dot) dot.remove();
          updatePieceCooldownDom(prevEntry.el, piece, now);
        } else {
          if (prevEntry) {
            spawnCapturedGhost(prevEntry.el, prevEntry.rect);
            spawnCaptureParticles(row, col, prevEntry.el.dataset.pieceColor || "white");
          }
          sqEl.innerHTML = "";
          const wrap = document.createElement("div");
          wrap.className = "piece";
          wrap.dataset.pieceId = String(piece.id);
          wrap.dataset.pieceColor = piece.color;
          wrap.innerHTML = getPieceSvg(piece.type, piece.color);
          updatePieceCooldownDom(wrap, piece, now);
          sqEl.appendChild(wrap);
          const oldRect = prevPieceRects.get(String(piece.id));
          if (oldRect) pendingFlip.push({ pieceWrap: wrap, oldRect });
        }
      } else {
        sqEl.innerHTML = "";
        if (isValidTarget) {
          const dot = document.createElement("span");
          dot.className = "valid-dot";
          sqEl.appendChild(dot);
        }
      }
    }
  }

  for (const item of pendingFlip) animateFlipMove(item.pieceWrap, item.oldRect);

  const whiteCountEl = document.getElementById("whiteCount");
  const blackCountEl = document.getElementById("blackCount");
  if (whiteCountEl) whiteCountEl.textContent = String(whiteTotal);
  if (blackCountEl) blackCountEl.textContent = String(blackTotal);

  const t = TRANSLATIONS[state.currentLang];
  const gameStatusBtn = document.getElementById("gameStatusBtn");
  if (gameStatusBtn) {
    if (state.gameOver) {
      gameStatusBtn.textContent = state.winner === "white" ? t.statusEndedWhite : t.statusEndedBlack;
      gameStatusBtn.className = "status-value status-toggle-btn is-ended";
      gameStatusBtn.disabled = true;
    } else if (state.isPaused) {
      gameStatusBtn.textContent = t.statusPaused;
      gameStatusBtn.className = "status-value status-toggle-btn is-paused";
      gameStatusBtn.disabled = !state.gameStarted;
    } else {
      gameStatusBtn.textContent = t.statusPlaying;
      gameStatusBtn.className = "status-value status-toggle-btn is-playing";
      gameStatusBtn.disabled = !state.gameStarted;
    }
  }

  const whiteSelEl = document.getElementById("whiteSelectionLabel");
  const blackSelEl = document.getElementById("blackSelectionLabel");
  if (whiteSelEl) {
    whiteSelEl.textContent = state.gameMode === "online" && state.onlineRole === "guest"
      ? t.friendOnlineLabel
      : state.selectedByColor.white
        ? toAlgebraic(state.selectedByColor.white.row, state.selectedByColor.white.col)
        : "—";
  }
  if (blackSelEl) {
    blackSelEl.textContent = state.gameMode === "ai"
      ? t.computerAiLabel
      : state.gameMode === "online" && state.onlineRole === "host"
        ? t.friendOnlineLabel
        : state.selectedByColor.black
          ? toAlgebraic(state.selectedByColor.black.row, state.selectedByColor.black.col)
          : "—";
  }

  const aiRow = document.getElementById("aiThinkingRow");
  if (aiRow) {
    if (state.gameMode === "ai" && state.gameStarted && !state.gameOver && !state.isPaused)
      aiRow.classList.remove("is-hidden");
    else aiRow.classList.add("is-hidden");
  }
}

function updateCooldownVisuals() {
  if (state.isPaused || state.gameOver) { state.animationFrameId = null; return; }
  const now = Date.now();
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = state.board[row][col];
      const sqEl = state.squareElements[row] && state.squareElements[row][col];
      if (!sqEl || !piece) continue;
      const wrap = sqEl.querySelector(".piece");
      if (!wrap) continue;
      const remaining = piece.cooldownEndTime - now;
      if (remaining > 0) {
        sqEl.classList.add("has-cooldown");
        updatePieceCooldownDom(wrap, piece, now);
      } else if (piece.cooldownEndTime > 0) {
        piece.cooldownEndTime = 0;
        sqEl.classList.remove("has-cooldown");
        updatePieceCooldownDom(wrap, piece, now);
      }
    }
  }
  if (!state.gameOver && !state.isPaused)
    state.animationFrameId = window.requestAnimationFrame(updateCooldownVisuals);
  else state.animationFrameId = null;
}

function startCooldownLoop() {
  if (state.animationFrameId !== null) window.cancelAnimationFrame(state.animationFrameId);
  if (!state.isPaused && !state.gameOver)
    state.animationFrameId = window.requestAnimationFrame(updateCooldownVisuals);
}
export { startCooldownLoop };