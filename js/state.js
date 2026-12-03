// js/state.js
// الحالة المشتركة والجسر بين الموديولات لتفادي الاستيراد الدائري

export const state = {
  // الرقعة
  board: [],
  selectedByColor: { white: null, black: null },
  lastSelectedColor: null,
  lastMove: null,
  nextPieceId: 1,

  // اللعب
  gameOver: false,
  winner: null,
  isPaused: false,
  pauseStartTime: 0,
  gameStarted: false,
  gameMode: "ai",
  aiDifficulty: "medium",

  // AI
  aiIntervalId: null,
  aiNextActionTime: 0,
  aiHasReadyMoves: false,
  lastAiScanTime: 0,

  // Render
  animationFrameId: null,
  squareElements: [],
  captureLayerEl: null,
  pauseOverlayEl: null,
  renderedBoardFlipped: null,

  // Particles
  particles: [],
  particleRafId: null,
  lastParticleFrameTime: 0,

  // Audio
  soundEnabled: true,
  audioCtx: null,

  // i18n
  currentLang: "en",

  // Online
  peerInstance: null,
  onlineConn: null,
  onlineRole: null,
  onlineRoomCode: "",
  onlineStatus: "disconnected",
  onlineErrorKey: "",
  onlineConnectTimeoutId: null,
  roomCodeCopied: false,
  lastAppliedStateSeq: 0,
  stateSeq: 0,
};

/**
 * جسر للدوال التي تُستدعى بين موديولات لها استيراد دائري محتمل.
 * تُملأ من game.js في نهاية التشغيل.
 */
export const bridge = {
  // من game.js
  checkGameOver: () => false,
  startCooldown: () => {},
  playSound: () => {},
  initBoard: () => {},
  stopAiLoop: () => {},
  updateVictoryTexts: () => {},

  // من render.js
  refreshSquareLabels: () => {},

  // من online.js
  updateOnlineUI: () => {},
};

/** ثوابت مشتركة */
export const BOARD_SIZE = 8;
export const COOLDOWN_MS = 5000;
export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
export const MAX_PARTICLES = 100;
export const PEER_ID_PREFIX = "tempo-chess-";
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";