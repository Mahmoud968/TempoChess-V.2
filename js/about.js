// js/about.js
// محصّن: بدون innerHTML — نستخدم عناصر DOM آمنة

const STORAGE_KEY = "tempo:lang";

const content = {
    en: {
        dir: "ltr",
        title: "About - Tempo Chess",
        langBtn: "العربية",
        pageHeading: "♟️ Tempo Chess",
        ideaHeading: "💡 Game Concept",
        ideaSegments: [
            { text: "Tempo", bold: true },
            {
                text: " is a Real-Time Chess game. The idea is simply to break the traditional \"turn-based\" system so both players can move pieces at the same time. To add challenge and pace, every piece requires a 5-second cooldown after each move. The goal isn't checkmate — it's capturing the King directly!",
                bold: false,
            },
        ],
        devHeading: "👨‍💻 About the Developer",
        devSegments: [
            { text: "This game was developed by ", bold: false },
            { text: "Mahmoud Shoieb", bold: true },
            {
                text: " using core web technologies (HTML, CSS, Vanilla JavaScript) without any external frameworks, aiming to deliver a fast and innovative gameplay experience.",
                bold: false,
            },
        ],
        contactHeading: "✉️ Contact Me",
        contactIntro:
            "If you'd like to share any feedback, suggestions, or a review about the game, I'd love to hear from you!",
        contactLabel: "Feedback & Contact Link:",
        backBtn: "Back to Game 🎮",
    },
    ar: {
        dir: "rtl",
        title: "حول اللعبة - Tempo Chess",
        langBtn: "English",
        pageHeading: "♟️ Tempo Chess",
        ideaHeading: "💡 فكرة اللعبة",
        ideaSegments: [
            { text: "Tempo", bold: true },
            {
                text: " هي لعبة شطرنج حقيقية في الوقت (Real-Time Chess). الفكرة ببساطة هي كسر نظام \"الأدوار\" التقليدي، بحيث يمكن للطرفين تحريك القطع في نفس الوقت. لإضافة عنصر التحدي والسرعة، كل قطعة تحتاج إلى فترة انتظار (Cooldown) مدتها 5 ثوانٍ بعد كل حركة. الهدف ليس الكش مات، بل أكل الملك مباشرة!",
                bold: false,
            },
        ],
        devHeading: "👨‍💻 عن المطور",
        devSegments: [
            { text: "تم تطوير هذه اللعبة بواسطة ", bold: false },
            { text: "محمود شعيب (Mahmoud Shoieb)", bold: true },
            {
                text: "، باستخدام تقنيات الويب الأساسية (HTML, CSS, Vanilla JavaScript) بدون أي مكتبات خارجية، بهدف تقديم تجربة لعب سريعة ومبتكرة.",
                bold: false,
            },
        ],
        contactHeading: "✉️ تواصل معي",
        contactIntro:
            "لو حابب تبعت أي ملاحظات، اقتراحات، أو مراجعة (Review) عن اللعبة، أنا سعيد جداً بتواصلك!",
        contactLabel: "رابط التواصل والملاحظات:",
        backBtn: "العودة إلى اللعبة 🎮",
    },
};

/** ✅ بديل آمن لـ innerHTML — يبني الـ segments بعناصر DOM حقيقية */
function setSegments(el, segments) {
    if (!el) return;
    el.replaceChildren();
    for (const seg of segments) {
        if (seg.bold) {
            const strong = document.createElement("strong");
            strong.textContent = seg.text;
            el.appendChild(strong);
        } else {
            el.appendChild(document.createTextNode(seg.text));
        }
    }
}

/** تحديد اللغة: URL أولاً، ثم localStorage، ثم en */
function resolveInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get("lang");
    if (urlLang === "ar" || urlLang === "en") return urlLang;

    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === "ar" || saved === "en") return saved;
    } catch {
        // localStorage قد يكون معطلاً (private mode)
    }
    return "en";
}

let lang = resolveInitialLang();

/** حفظ اللغة المختارة */
function persistLang(value) {
    try {
        localStorage.setItem(STORAGE_KEY, value);
    } catch {
        // تجاهل بصمت
    }
}

/** تحديث URL بدون إعادة تحميل الصفحة */
function syncUrlLang() {
    try {
        const url = new URL(window.location.href);
        url.searchParams.set("lang", lang);
        window.history.replaceState({}, "", url.toString());
    } catch {
        // history API قد يكون معطلاً — تجاهل
    }
}

/** تطبيق اللغة على الواجهة */
function renderLang() {
    const t = content[lang] || content.en;

    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    document.title = t.title;

    const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };

    setText("aboutLangBtn", t.langBtn);
    setText("pageHeading", t.pageHeading);
    setText("ideaHeading", t.ideaHeading);
    setText("devHeading", t.devHeading);
    setText("contactHeading", t.contactHeading);
    setText("contactIntro", t.contactIntro);
    setText("contactLabel", t.contactLabel);
    setText("backBtn", t.backBtn);

    setSegments(document.getElementById("ideaText"), t.ideaSegments);
    setSegments(document.getElementById("devText"), t.devSegments);

    // ✅ رابط العودة يحافظ على اللغة
    const backBtn = document.getElementById("backBtn");
    if (backBtn) backBtn.href = `index.html?lang=${lang}`;

    // ✅ aria-label للزر
    const langBtn = document.getElementById("aboutLangBtn");
    if (langBtn) {
        langBtn.setAttribute(
            "aria-label",
            lang === "en" ? "التبديل إلى العربية" : "Switch to English"
        );
    }
}

/** زر تبديل اللغة */
document.getElementById("aboutLangBtn")?.addEventListener("click", () => {
    lang = lang === "en" ? "ar" : "en";
    persistLang(lang);
    syncUrlLang();
    renderLang();
});

// التشغيل
renderLang();