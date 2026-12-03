// tests/security.spec.js
const { test, expect } = require("@playwright/test");

const BASE_URL = process.env.TEMPO_URL || "http://localhost:8080";

async function openDebug(page) {
  await page.goto(`${BASE_URL}/index.html?debug=1`);
  await page.waitForFunction(() => window.__tempo__ !== undefined, { timeout: 5000 });
}

test.describe("Security hardening", () => {
  test("isInsideBoard rejects non-integer coordinates", async ({ page }) => {
    await openDebug(page);
    const result = await page.evaluate(() => {
      const { isInsideBoard } = window.__tempo__;
      return {
        nulls: isInsideBoard(null, null),
        bools: isInsideBoard(true, true),
        arrays: isInsideBoard([], []),
        strings: isInsideBoard("3", "3"),
        floats: isInsideBoard(3.5, 2),
        nan: isInsideBoard(NaN, NaN),
        objects: isInsideBoard({}, {}),
        valid: isInsideBoard(3, 3),
        outOfRange: isInsideBoard(-1, 8),
      };
    });
    expect(result.nulls).toBe(false);
    expect(result.bools).toBe(false);
    expect(result.arrays).toBe(false);
    expect(result.strings).toBe(false);   // ✅ رفض strings
    expect(result.floats).toBe(false);
    expect(result.nan).toBe(false);
    expect(result.objects).toBe(false);
    expect(result.valid).toBe(true);
    expect(result.outOfRange).toBe(false);
  });

  test("applyRemoteState rejects malformed board", async ({ page }) => {
    await openDebug(page);
    const before = await page.evaluate(() => window.__tempo__.state.board[0][0]?.type);
    const result = await page.evaluate(() => {
      const { applyRemoteState, state } = window.__tempo__;
      // محاولة حقن حالة سيئة
      applyRemoteState({ type: "state", board: "not-an-array", lastMove: null, gameOver: false, winner: null, isPaused: false, nextPieceId: 1 });
      applyRemoteState({ type: "state", board: [], lastMove: null, gameOver: false, winner: null, isPaused: false, nextPieceId: 1 });
      // هذه القطعة عادية
      return { firstPiece: state.board[0][0]?.type };
    });
    // الحالة الأصلية لم تتغير
    expect(result.firstPiece).toBe(before);
  });

  test("sanitizeRemotePiece clamps cooldown", async ({ page }) => {
    await openDebug(page);
    const result = await page.evaluate(() => {
      const { sanitizeRemotePiece, state } = window.__tempo__;
      const now = Date.now();
      const pInf = sanitizeRemotePiece({ id: 1, type: "P", color: "white", remainingCooldownMs: Infinity }, now);
      const pHuge = sanitizeRemotePiece({ id: 2, type: "P", color: "white", remainingCooldownMs: 1e15 }, now);
      const pNeg = sanitizeRemotePiece({ id: 3, type: "P", color: "white", remainingCooldownMs: -1000 }, now);
      return {
        inf: pInf ? pInf.cooldownEndTime - now : -1,
        huge: pHuge ? pHuge.cooldownEndTime - now : -1,
        neg: pNeg ? pNeg.cooldownEndTime - now : -1,
        maxCooldown: 5000,
      };
    });
    expect(result.inf).toBeLessThanOrEqual(5000);
    expect(result.huge).toBeLessThanOrEqual(5000);
    expect(result.neg).toBe(0);
  });

  test("sanitizeRemotePiece rejects bad types/colors/ids", async ({ page }) => {
    await openDebug(page);
    const result = await page.evaluate(() => {
      const { sanitizeRemotePiece } = window.__tempo__;
      const now = Date.now();
      return {
        badType: sanitizeRemotePiece({ id: 1, type: "X", color: "white", remainingCooldownMs: 0 }, now),
        badColor: sanitizeRemotePiece({ id: 2, type: "P", color: "purple", remainingCooldownMs: 0 }, now),
        negId: sanitizeRemotePiece({ id: -1, type: "P", color: "white", remainingCooldownMs: 0 }, now),
        nanId: sanitizeRemotePiece({ id: NaN, type: "P", color: "white", remainingCooldownMs: 0 }, now),
        ok: sanitizeRemotePiece({ id: 5, type: "Q", color: "black", remainingCooldownMs: 0 }, now),
      };
    });
    expect(result.badType).toBeNull();
    expect(result.badColor).toBeNull();
    expect(result.negId).toBeNull();
    expect(result.nanId).toBeNull();
    expect(result.ok).not.toBeNull();
  });

  test("handleRemoteMoveRequest survives null coords", async ({ page }) => {
    await openDebug(page);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const result = await page.evaluate(() => {
      const { handleRemoteMoveRequest, state } = window.__tempo__;
      state.gameMode = "online";
      state.onlineRole = "host";
      state.gameStarted = true;
      state.gameOver = false;
      state.isPaused = false;
      // كل هذه المدخلات خبيثة — لا يجب أن ترمي exception
      try {
        handleRemoteMoveRequest({ type: "move_request", fromRow: null, fromCol: null, toRow: 0, toCol: 0 });
        handleRemoteMoveRequest({ type: "move_request", fromRow: {}, fromCol: [], toRow: 0, toCol: 0 });
        handleRemoteMoveRequest({ type: "move_request", fromRow: 1.5, fromCol: 2, toRow: 0, toCol: 0 });
        handleRemoteMoveRequest({});
        handleRemoteMoveRequest(null);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    });
    expect(result.ok).toBe(true);
    expect(errors).toEqual([]);
  });

  test("generateRoomCode uses crypto and has correct length", async ({ page }) => {
    await openDebug(page);
    const codes = await page.evaluate(() => {
      const { generateRoomCode } = window.__tempo__;
      return Array.from({ length: 20 }, () => generateRoomCode(6));
    });
    // كل الأكواد 6 أحرف
    expect(codes.every((c) => c.length === 6)).toBe(true);
    // كل الأكواد من الأبجدية المسموحة
    expect(codes.every((c) => /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/.test(c))).toBe(true);
    // تنوّع عالٍ (مش كل الأكواد متطابقة)
    expect(new Set(codes).size).toBeGreaterThan(15);
  });

  test("CSP is enforced: inline script is blocked", async ({ page }) => {
    await page.goto(`${BASE_URL}/index.html`);
    const blocked = await page.evaluate(async () => {
      let blocked = false;
      const handler = (e) => { if (e.violation) blocked = true; };
      document.addEventListener("securitypolicyviolation", handler);
      // محاولة إدراج inline script
      const s = document.createElement("script");
      s.textContent = "window.__xss__ = 1;";
      document.head.appendChild(s);
      await new Promise((r) => setTimeout(r, 100));
      document.removeEventListener("securitypolicyviolation", handler);
      return { blocked, hasXss: typeof window.__xss__ !== "undefined" };
    });
    expect(blocked.blocked).toBe(true);
    expect(blocked.hasXss).toBe(false);
  });

  test("No global leaks", async ({ page }) => {
    await openDebug(page);
    const leaks = await page.evaluate(() => {
      const originalGlobals = new Set(["__tempo__", "Peer"]);
      const suspicious = [];
      for (const key of Object.keys(window)) {
        if (originalGlobals.has(key)) continue;
        if (["tempo", "board", "state", "selectedByColor", "gameOver"].includes(key)) {
          suspicious.push(key);
        }
      }
      return suspicious;
    });
    expect(leaks).toEqual([]);
  });
});