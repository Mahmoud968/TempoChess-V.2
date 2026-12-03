// js/i18n.js
import { state, bridge, BOARD_SIZE } from "./state.js";
import { toAlgebraic } from "./rules.js";

export const TRANSLATIONS = {
  en: {
    dir: "ltr",
    pageTitle: "Tempo — Real-Time Chess",
    pageDesc:
      "Tempo — Turnless real-time chess with an independent 5-second cooldown per piece. Capture the King to win.",
    brandName: "Tempo",
    aboutText: "ℹ️ About",
    aboutAria: "About Tempo Chess",
    langToggleText: "العربية",
    langToggleAria: "Switch to Arabic",
    soundOn: "Sound: On",
    soundOff: "Sound: Off",
    restartBtn: "Restart",
    boardStageAria: "Chessboard",
    chessboardAria: "8 by 8 chessboard",
    squarePrefix: "Square",
    hudAria: "Match info",
    gameModeLabel: "Game Mode",
    hudModeGroupAria: "Select game mode",
    modeAiShort: "vs Computer",
    modeOnlineShort: "Online",
    modePvpShort: "Local 2P",
    difficultyLabel: "Difficulty",
    hudDiffGroupAria: "Computer difficulty",
    diffEasy: "Easy",
    diffMedium: "Medium",
    diffHard: "Hard",
    gameStatusLabel: "Game Status",
    statusPlaying: "Playing ⏸️",
    statusPaused: "Paused ▶️",
    statusEndedWhite: "Ended · White Won",
    statusEndedBlack: "Ended · Black Won",
    pauseOverlay: "Paused ⏸️",
    opponentLabel: "Opponent (Black)",
    aiThinking: "Computer is thinking...",
    aiWaiting: "Waiting for pieces...",
    cooldownLabel: "Piece Cooldown",
    cooldownValue: "5.0 sec",
    remainingLabel: "Remaining Pieces",
    whiteLabel: "White",
    blackLabel: "Black",
    selectedLabel: "Selected Pieces",
    whiteSelectedLabel: "White Selected",
    blackSelectedLabel: "Black Selected",
    computerAiLabel: "Computer (AI)",
    friendOnlineLabel: "Friend (Online)",
    rulesTitle: "Real-Time Rules",
    rule1:
      "No turns: both players can move their pieces simultaneously at any moment.",
    rule2:
      "After moving, each piece enters an independent 5-second cooldown before it can move again.",
    rule3: "No check, checkmate, castling, en passant, or pawn promotion.",
    rule4: "Capture the opponent's King to win immediately.",
    startLogoAria: "Tempo Logo",
    startTitle: "Tempo",
    startSubtitle:
      "You always play White — move freely anytime and capture the King to win.",
    startSubtitleOnline:
      "Play live with a friend — Host plays White, Guest plays Black.",
    chooseModeLabel: "Choose Game Mode",
    startModeGroupAria: "Game mode",
    modeAiFull: "vs Computer",
    modeOnlineFull: "Online Friend",
    modePvpFull: "Local 2P",
    startDiffGroupAria: "Difficulty",
    startGameBtn: "Start Game",
    onlineLobbyTitle: "Online Room",
    connConnected: "Connected",
    connWaiting: "Waiting...",
    connConnecting: "Connecting...",
    connDisconnected: "Disconnected",
    onlinePromptIdle:
      "Create a room and share the code, or enter a friend's code to join.",
    onlineStatusCreating: "Creating room...",
    onlineStatusWaiting: "Waiting for a friend to join...",
    onlineStatusConnecting: "Connecting to room...",
    onlineStatusConnected: "Connected! Starting match...",
    createRoomBtn: "Create Room",
    copyCodeBtn: "Copy",
    copiedCodeBtn: "Copied!",
    orDivider: "OR",
    joinCodePlaceholder: "Enter room code",
    joinRoomBtn: "Join",
    connectionLabel: "Connection",
    roomCodeLabel: "Room Code",
    yourColorLabel: "Your Side",
    sideHostWhite: "White (Host)",
    sideGuestBlack: "Black (Guest)",
    roomLobbyBtn: "Room / Reconnect",
    errPeerUnavailable: "PeerJS failed to load. Check your connection.",
    errInvalidCode: "Enter a valid 4–6 character room code.",
    errRoomNotFound: "Room not found or Host is offline.",
    errNetwork: "Connection error. Please try again.",
    errFriendLeft: "Your friend disconnected from the room.",
    victoryWhiteTitle: "White Wins",
    victoryBlackTitle: "Black Wins",
    victoryWhiteSubtitle:
      "The Black King has been captured. Victory for White!",
    victoryBlackSubtitle:
      "The White King has been captured. Victory for Black!",
    victoryOnlineWinTitle: "You Win!",
    victoryOnlineLoseTitle: "You Lose",
    victoryOnlineWinSubtitle:
      "You captured the opponent's King and won the match!",
    victoryOnlineLoseSubtitle:
      "Your King was captured. Better luck next round!",
    playAgainBtn: "Play Again",
    viewBoardBtn: "View Board",
    // ✅ جديد: نص تأكيد إعادة التشغيل
    restartConfirm: "Are you sure you want to restart the match?",
  },

  ar: {
    dir: "rtl",
    pageTitle: "تيمبو | Tempo — شطرنج الوقت الحقيقي",
    pageDesc:
      "تيمبو (Tempo) — لعبة شطرنج حقيقية في الوقت بدون أدوار مع تبريد 5 ثوانٍ لكل قطعة والفوز بأكل الملك.",
    brandName: "تيمبو Tempo",
    aboutText: "ℹ️ حول",
    aboutAria: "حول لعبة تيمبو",
    langToggleText: "English",
    langToggleAria: "Switch to English",
    soundOn: "الصوت: مفعل",
    soundOff: "الصوت: صامت",
    restartBtn: "إعادة اللعب",
    boardStageAria: "رقعة الشطرنج",
    chessboardAria: "رقعة شطرنج 8 في 8",
    squarePrefix: "مربع",
    hudAria: "معلومات المباراة",
    gameModeLabel: "وضع اللعب",
    hudModeGroupAria: "اختيار وضع اللعب",
    modeAiShort: "ضد الكمبيوتر",
    modeOnlineShort: "أونلاين",
    modePvpShort: "لاعبان",
    difficultyLabel: "مستوى الصعوبة",
    hudDiffGroupAria: "مستوى صعوبة الكمبيوتر",
    diffEasy: "سهل",
    diffMedium: "متوسط",
    diffHard: "صعب",
    gameStatusLabel: "حالة اللعبة",
    statusPlaying: "جارية ⏸️",
    statusPaused: "متوقفة ▶️",
    statusEndedWhite: "انتهت · الأبيض فاز",
    statusEndedBlack: "انتهت · الأسود فاز",
    pauseOverlay: "متوقفة مؤقتاً ⏸️",
    opponentLabel: "الخصم (الأسود)",
    aiThinking: "الكمبيوتر يفكّر...",
    aiWaiting: "بانتظار جاهزية القطع...",
    cooldownLabel: "زمن التبريد لكل قطعة",
    cooldownValue: "5.0 ثانية",
    remainingLabel: "القطع المتبقية",
    whiteLabel: "الأبيض",
    blackLabel: "الأسود",
    selectedLabel: "القطع المحددة حالياً",
    whiteSelectedLabel: "مختار الأبيض",
    blackSelectedLabel: "مختار الأسود",
    computerAiLabel: "الكمبيوتر (AI)",
    friendOnlineLabel: "صديقك (أونلاين)",
    rulesTitle: "قواعد اللعب الفوري",
    rule1:
      "لا يوجد نظام أدوار: كلا اللاعبين يحركان قطعهما في أي لحظة بالتوازي.",
    rule2:
      "بعد تحريك أي قطعة تدخل في تبريد مستقل لمدة 5 ثوانٍ ولا يمكن تحريكها خلالها.",
    rule3: "لا يوجد كش أو كش مات أو تبييت أو أخذ بالمرور أو ترقية للبيدق.",
    rule4: "الفوز الفوري يكون بأكل ملك الخصم.",
    startLogoAria: "شعار تيمبو Tempo",
    startTitle: "تيمبو Tempo",
    startSubtitle: "الأبيض لك دائماً — تحرك في أي وقت والفوز بأكل الملك.",
    startSubtitleOnline:
      "العب مباشرة مع صديق — المضيف يلعب بالأبيض والضيف بالأسود.",
    chooseModeLabel: "اختر وضع اللعب",
    startModeGroupAria: "وضع اللعب",
    modeAiFull: "ضد الكمبيوتر",
    modeOnlineFull: "مع صديق أونلاين",
    modePvpFull: "لاعبان محلياً",
    startDiffGroupAria: "مستوى الصعوبة",
    startGameBtn: "ابدأ اللعب",
    onlineLobbyTitle: "غرفة اللعب أونلاين",
    connConnected: "متصل",
    connWaiting: "بانتظار الصديق...",
    connConnecting: "جاري الاتصال...",
    connDisconnected: "غير متصل",
    onlinePromptIdle:
      "أنشئ غرفة وشارك الكود مع صديقك، أو أدخل كود الغرفة للانضمام.",
    onlineStatusCreating: "جاري إنشاء الغرفة...",
    onlineStatusWaiting: "في انتظار انضمام صديق...",
    onlineStatusConnecting: "جاري الاتصال بالغرفة...",
    onlineStatusConnected: "تم الاتصال! تبدأ المباراة الآن...",
    createRoomBtn: "إنشاء غرفة",
    copyCodeBtn: "نسخ",
    copiedCodeBtn: "تم النسخ!",
    orDivider: "أو",
    joinCodePlaceholder: "أدخل كود الغرفة",
    joinRoomBtn: "انضمام",
    connectionLabel: "حالة الاتصال",
    roomCodeLabel: "كود الغرفة",
    yourColorLabel: "لونك",
    sideHostWhite: "الأبيض (المضيف)",
    sideGuestBlack: "الأسود (الضيف)",
    roomLobbyBtn: "إعداد الغرفة / إعادة الاتصال",
    errPeerUnavailable: "تعذر تحميل PeerJS. تحقق من اتصال الإنترنت.",
    errInvalidCode: "أدخل كود غرفة صحيحاً من 4 إلى 6 أحرف.",
    errRoomNotFound: "الغرفة غير موجودة أو المضيف غير متصل.",
    errNetwork: "حدث خطأ في الاتصال، حاول مرة أخرى.",
    errFriendLeft: "انقطع اتصال صديقك عن الغرفة.",
    victoryWhiteTitle: "الأبيض فاز",
    victoryBlackTitle: "الأسود فاز",
    victoryWhiteSubtitle:
      "تم أكل الملك الأسود وحُسمت المواجهة لصالح الأبيض.",
    victoryBlackSubtitle:
      "تم أكل الملك الأبيض وحُسمت المواجهة لصالح الأسود.",
    victoryOnlineWinTitle: "لقد فزت!",
    victoryOnlineLoseTitle: "لقد خسرت",
    victoryOnlineWinSubtitle:
      "نجحت في أكل ملك خصمك وحسمت المواجهة لصالحك!",
    victoryOnlineLoseSubtitle:
      "تم أكل ملكك! يمكنك طلب جولة جديدة من زر إعادة اللعب.",
    playAgainBtn: "إعادة اللعب",
    viewBoardBtn: "معاينة الرقعة",
    // ✅ جديد: نص تأكيد إعادة التشغيل
    restartConfirm: "هل أنت متأكد من إعادة تشغيل المباراة؟",
  },
};

/** جلب نص مترجم بالمفتاح */
export function t(key) {
  const lang = TRANSLATIONS[state.currentLang] || TRANSLATIONS.en;
  return lang[key] !== undefined ? lang[key] : key;
}

/** تطبيق اللغة الحالية على كل الواجهة */
export function applyLanguage() {
  const lang = TRANSLATIONS[state.currentLang];
  document.documentElement.lang = state.currentLang;
  document.documentElement.dir = lang.dir;
  document.title = lang.pageTitle;

  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute("content", lang.pageDesc);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute("content", lang.pageTitle);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute("content", lang.pageDesc);

  const brandTitle = document.getElementById("brandTitle");
  const startTitle = document.getElementById("startTitle");
  const aboutLinkBtn = document.getElementById("aboutLinkBtn");
  const langToggleBtn = document.getElementById("langToggleBtn");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const restartBtn = document.getElementById("restartBtn");

  if (brandTitle) brandTitle.textContent = lang.brandName;
  if (startTitle) startTitle.textContent = lang.startTitle;
  if (aboutLinkBtn) {
    aboutLinkBtn.textContent = lang.aboutText;
    aboutLinkBtn.setAttribute("aria-label", lang.aboutAria);
    aboutLinkBtn.setAttribute(
      "href",
      `about.html?lang=${state.currentLang === "ar" ? "ar" : "en"}`
    );
  }
  if (langToggleBtn) {
    langToggleBtn.textContent = lang.langToggleText;
    langToggleBtn.setAttribute("aria-label", lang.langToggleAria);
  }
  if (soundToggleBtn) {
    soundToggleBtn.textContent = state.soundEnabled ? lang.soundOn : lang.soundOff;
  }
  if (restartBtn) restartBtn.textContent = lang.restartBtn;

  const boardStage = document.getElementById("boardStage");
  const chessboard = document.getElementById("chessboard");
  const hudPanel = document.getElementById("hudPanel");
  const hudModeGroup = document.getElementById("hudModeGroup");
  const hudDiffGroup = document.getElementById("hudDiffGroup");
  const startLogo = document.getElementById("startLogo");
  const startModeGroup = document.getElementById("startModeGroup");
  const startDiffGroup = document.getElementById("startDiffGroup");
  if (boardStage) boardStage.setAttribute("aria-label", lang.boardStageAria);
  if (chessboard) chessboard.setAttribute("aria-label", lang.chessboardAria);
  if (hudPanel) hudPanel.setAttribute("aria-label", lang.hudAria);
  if (hudModeGroup) hudModeGroup.setAttribute("aria-label", lang.hudModeGroupAria);
  if (hudDiffGroup) hudDiffGroup.setAttribute("aria-label", lang.hudDiffGroupAria);
  if (startLogo) startLogo.setAttribute("aria-label", lang.startLogoAria);
  if (startModeGroup) startModeGroup.setAttribute("aria-label", lang.startModeGroupAria);
  if (startDiffGroup) startDiffGroup.setAttribute("aria-label", lang.startDiffGroupAria);

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (key && lang[key] !== undefined) el.textContent = lang[key];
  });

  if (state.pauseOverlayEl) state.pauseOverlayEl.textContent = lang.pauseOverlay;

  // عبر الجسر لتفادي الاستيراد الدائري
  bridge.refreshSquareLabels();
  bridge.updateOnlineUI();
  bridge.updateVictoryTexts();

  const aiThinkingText = document.getElementById("aiThinkingText");
  if (aiThinkingText) {
    aiThinkingText.textContent = state.aiHasReadyMoves ? lang.aiThinking : lang.aiWaiting;
  }
}