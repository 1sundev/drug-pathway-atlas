/* 教学闭环：三题型自测 / 错题本（localStorage）/ 课堂模式 / 病例导入。纯本地，无网络请求。 */
(() => {
  "use strict";

  const MISTAKE_KEY = "studyhack-mistakes-v1";
  const CLASSROOM_KEY = "studyhack-classroom-v1";
  const CLASSROOM_ZOOM_KEY = "classroom-zoom";
  const ZOOM_LEVELS = [1, 2, 3];
  const ZOOM_PERCENT = { 1: 122, 2: 134, 3: 146 };
  const ENZYME_ORDER = ["CYP2C9", "CYP2C19", "CYP3A4", "CYP2D6", "CYP1A2"];

  /* 课程序列（按讲课顺序）：课堂顶部「上一课 / 第 3/8 课 / 下一课」按它走。
   * 注：示例里的「克拉霉素」不在 drugMeta 中，这里第 5 课用同属 CYP3A4 强抑制剂的「酮康唑」；
   * 下方 lessonList() 会再按 drugMeta 过滤一遍，防止名单里混入不存在的药。 */
  const LESSON = [
    "华法林",   // CYP2C9 底物
    "氟康唑",   // CYP2C9 抑制剂
    "利福平",   // CYP3A4 诱导剂
    "辛伐他汀", // CYP3A4 底物
    "酮康唑",   // CYP3A4 强抑制剂
    "奥美拉唑", // CYP2C19 抑制剂
    "氯吡格雷", // CYP2C19 前药
    "可待因"    // CYP2D6 底物 / 前药
  ];

  let storageOk = true;
  let memoryMistakes = [];

  function readStore(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      storageOk = false;
      return null;
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (error) {
      storageOk = false;
      return false;
    }
  }

  function loadMistakes() {
    if (!storageOk) return memoryMistakes.slice();
    const raw = readStore(MISTAKE_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((item) => item && item.id) : [];
    } catch (error) {
      return [];
    }
  }

  function saveMistakes(list) {
    memoryMistakes = list.slice();
    writeStore(MISTAKE_KEY, JSON.stringify(list));
    renderNotebook();
  }

  function recordMistake(entry) {
    const list = loadMistakes().filter((item) => item.id !== entry.id);
    list.unshift(Object.assign({ time: Date.now() }, entry));
    saveMistakes(list);
  }

  function removeMistake(id) {
    const list = loadMistakes();
    const next = list.filter((item) => item.id !== id);
    if (next.length === list.length) return false;
    saveMistakes(next);
    return true;
  }

  function announce(text) {
    const live = document.getElementById("live-status");
    if (live) live.textContent = text;
  }

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function seedFrom(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function mulberry32(seed) {
    let state = seed;
    return () => {
      state |= 0;
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffled(list, rng) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatTime(time) {
    const date = new Date(time);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (value) => String(value).padStart(2, "0");
    return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  /* ---------- 课堂字号三档（body.is-classroom[data-zoom="1|2|3"]，仅改 --site-type） ---------- */
  /* 注意：绝不能用 zoom / transform:scale 放大页面，否则会干扰通路图宽度测量；只切 data-zoom 让 CSS 改字号变量 */
  let zoomLevel = 1;
  let zoomButton = null;

  function parseZoomLevel(raw) {
    const level = parseInt(raw, 10);
    return ZOOM_LEVELS.indexOf(level) !== -1 ? level : 1;
  }

  function loadZoomLevel() {
    return parseZoomLevel(readStore(CLASSROOM_ZOOM_KEY));
  }

  function applyZoom() {
    const body = document.body;
    if (body.classList.contains("is-classroom")) body.dataset.zoom = String(zoomLevel);
    else body.removeAttribute("data-zoom");
    syncZoomButton();
  }

  function syncZoomButton() {
    if (!zoomButton) return;
    const percent = ZOOM_PERCENT[zoomLevel] || 122;
    zoomButton.textContent = `字号 ${zoomLevel}/3`;
    zoomButton.dataset.zoom = String(zoomLevel);
    zoomButton.setAttribute("aria-label", `课堂字号第 ${zoomLevel} 档，共 3 档，当前 ${percent}%，点击切换下一档`);
    zoomButton.title = `课堂字号第 ${zoomLevel} 档（${percent}%）：每点一次 1→2→3 循环，仅放大字号、不缩放通路图`;
  }

  function setZoomLevel(level, speak) {
    zoomLevel = parseZoomLevel(level);
    writeStore(CLASSROOM_ZOOM_KEY, String(zoomLevel));
    applyZoom();
    if (speak) announce(`课堂字号已切换到第 ${zoomLevel} 档（${ZOOM_PERCENT[zoomLevel]}%）。`);
  }

  function cycleZoom() {
    const index = ZOOM_LEVELS.indexOf(zoomLevel);
    const next = ZOOM_LEVELS[(index + 1) % ZOOM_LEVELS.length];
    setZoomLevel(next, true);
  }

  function ensureZoomButton() {
    if (zoomButton && document.body.contains(zoomButton)) return zoomButton;
    const controls = document.querySelector(".diagram-stage .step-controls");
    if (!controls) return null;
    zoomButton = document.createElement("button");
    zoomButton.type = "button";
    zoomButton.className = "step-btn step-zoom";
    zoomButton.addEventListener("click", cycleZoom);
    controls.appendChild(zoomButton);
    syncZoomButton();
    return zoomButton;
  }

  /* ---------- 课堂「揭晓答案」：默认隐藏所有 .study-answer，按钮切换显示 / 再藏起来 ---------- */
  let answerRevealed = false;
  let answerRevealButton = null;

  function ensureAnswerRevealButton() {
    if (answerRevealButton && document.body.contains(answerRevealButton)) return answerRevealButton;
    const stage = document.querySelector(".diagram-stage");
    if (!stage) return null;
    answerRevealButton = document.createElement("button");
    answerRevealButton.type = "button";
    answerRevealButton.className = "step-btn answer-reveal-btn";
    answerRevealButton.addEventListener("click", toggleClassroomAnswer);
    const viewport = stage.querySelector(".diagram-viewport");
    if (viewport) viewport.insertAdjacentElement("afterend", answerRevealButton);
    else stage.appendChild(answerRevealButton);
    syncAnswerRevealButton();
    return answerRevealButton;
  }

  function syncAnswerRevealButton() {
    if (!answerRevealButton) return;
    answerRevealButton.setAttribute("aria-pressed", String(answerRevealed));
    answerRevealButton.textContent = answerRevealed ? "再藏起来" : "揭晓答案";
    answerRevealButton.title = answerRevealed
      ? "重新隐藏药物角色、主次酶与结论，课堂投屏只留通路图"
      : "显示药物角色、主次代谢酶与结论，再点一次可重新隐藏";
  }

  function applyClassroomAnswer() {
    const classroom = document.body.classList.contains("is-classroom");
    if (!classroom) answerRevealed = false;
    document.body.classList.toggle("is-answer-revealed", classroom && answerRevealed);
    syncAnswerRevealButton();
  }

  function toggleClassroomAnswer() {
    if (!document.body.classList.contains("is-classroom")) return;
    answerRevealed = !answerRevealed;
    applyClassroomAnswer();
    announce(answerRevealed ? "答案已揭晓：药物角色、主次代谢酶与结论已显示。" : "答案已重新隐藏：课堂投屏只保留通路图。");
  }

  /* ---------- 课堂「随机抽题」：Object.keys(drugMeta) 随机抽一个药 → result.html?drug=<名字>&quiz=1 ---------- */
  let randomButton = null;

  function drugNamePool() {
    if (typeof drugMeta === "undefined" || !drugMeta) return [];
    return Object.keys(drugMeta);
  }

  function currentPageDrug() {
    const pool = drugNamePool();
    // 先看地址栏：详情页静态 HTML 里的 #drug-name 是占位药名，app.js 渲染前不可信
    const match = /[?&]drug=([^&]*)/.exec(window.location.search || "");
    if (match) {
      try {
        const decoded = decodeURIComponent(match[1].replace(/\+/g, " ")).trim();
        if (pool.indexOf(decoded) !== -1) return decoded;
      } catch (error) {
        /* 忽略：退回 DOM 判断 */
      }
    }
    const title = document.getElementById("drug-name");
    const fromDom = title ? title.textContent.trim() : "";
    return fromDom && pool.indexOf(fromDom) !== -1 ? fromDom : "";
  }

  function randomIndex(length) {
    if (length <= 0) return 0;
    try {
      if (window.crypto && typeof window.crypto.getRandomValues === "function") {
        const buffer = new Uint32Array(1);
        window.crypto.getRandomValues(buffer);
        return buffer[0] % length;
      }
    } catch (error) {
      /* 忽略：退回 Math.random */
    }
    return Math.floor(Math.random() * length);
  }

  function pickRandomQuizDrug() {
    const pool = drugNamePool();
    if (!pool.length) return "";
    const current = currentPageDrug();
    // 点一下换一个药：排除当前页正在看的药，保证每次都抽到不同的药
    const candidates = pool.length > 1 ? pool.filter((name) => name !== current) : pool;
    return candidates[randomIndex(candidates.length)] || "";
  }

  function openRandomQuiz() {
    const name = pickRandomQuizDrug();
    if (!name) {
      announce("没有可抽取的药物数据。");
      return;
    }
    announce(`随机抽题：${name}，正在打开三问自测。`);
    window.location.href = `result.html?drug=${encodeURIComponent(name)}&quiz=1`;
  }

  function syncRandomButton() {
    if (!randomButton) return;
    // 头部兜底按钮（首页等没有图表舞台的页面）只在课堂模式显示；按钮组内的由 CSS 控制显隐
    if (randomButton.classList.contains("classroom-random")) {
      const on = document.body.classList.contains("is-classroom");
      randomButton.style.display = on ? "" : "none";
    }
  }

  function ensureRandomButton() {
    if (randomButton && document.body.contains(randomButton)) {
      syncRandomButton();
      return randomButton;
    }
    const stage = document.querySelector(".diagram-stage");
    if (stage) {
      // 详情页：放进课堂步进按钮组；按钮组由 app.js 稍后创建，没建好就返回 null 等重试
      const controls = stage.querySelector(".step-controls");
      if (!controls) return null;
      randomButton = document.createElement("button");
      randomButton.type = "button";
      randomButton.className = "step-btn step-random";
      randomButton.textContent = "随机抽题";
      randomButton.title = "从全部药物里随机抽一个，跳到它的三问自测并展开第一题（快捷键 R）";
      randomButton.addEventListener("click", openRandomQuiz);
      controls.appendChild(randomButton);
      syncRandomButton();
      return randomButton;
    }
    // 首页等没有步进按钮组的页面：挂在头部「课堂模式」旁边，仅课堂态显示
    const toggle = document.querySelector("[data-classroom-toggle]");
    if (!toggle || !toggle.parentNode) return null;
    randomButton = document.createElement("button");
    randomButton.type = "button";
    randomButton.className = "refresh-button classroom-random";
    randomButton.title = "从全部药物里随机抽一个，跳到它的三问自测并展开第一题（快捷键 R）";
    const label = document.createElement("span");
    label.textContent = "随机抽题";
    randomButton.appendChild(label);
    randomButton.addEventListener("click", openRandomQuiz);
    toggle.insertAdjacentElement("afterend", randomButton);
    syncRandomButton();
    return randomButton;
  }

  /* ---------- 随机抽题落地：URL 带 quiz=1 时滚动到「三问自测」区并展开第一题 ---------- */
  function hasQuizLandingParam() {
    const search = window.location.search || "";
    try {
      return new URLSearchParams(search).get("quiz") === "1";
    } catch (error) {
      return /(?:^\?|&)quiz=1(?:&|$)/.test(search);
    }
  }

  let quizLandingStarted = false;

  function ensureQuizActiveStyle() {
    if (document.getElementById("teach-quiz-active-style")) return;
    const style = document.createElement("style");
    style.id = "teach-quiz-active-style";
    style.textContent = [
      ".quiz-item.is-quiz-active{",
      "  border-color:var(--site-accent);",
      "  background:color-mix(in srgb, var(--site-accent) 5%, var(--site-bg));",
      "  box-shadow:0 0 0 2px color-mix(in srgb, var(--site-accent) 30%, transparent), 0 14px 28px -20px color-mix(in srgb, var(--site-accent) 60%, transparent);",
      "}",
      ".quiz-item.is-quiz-active:focus{ outline:none; }",
      ".quiz-item.is-quiz-active .quiz-item-kicker{ color:var(--site-accent); }",
      ".quiz-item.is-quiz-active .quiz-item-kicker::after{ content:' · 当前题目'; letter-spacing:.08em; }"
    ].join("");
    document.head.appendChild(style);
  }

  function expandFirstQuizQuestion() {
    const host = document.getElementById("teach-quiz");
    const first = host ? host.querySelector(".quiz-item") : null;
    if (!first) return null;
    ensureQuizActiveStyle();
    Array.prototype.forEach.call(host.querySelectorAll(".quiz-item.is-quiz-active"), (item) => {
      if (item === first) return;
      item.classList.remove("is-quiz-active");
      item.removeAttribute("tabindex");
    });
    first.classList.add("is-quiz-active");
    first.setAttribute("tabindex", "-1");
    try {
      first.focus({ preventScroll: true });
    } catch (error) {
      first.focus();
    }
    return first;
  }

  function scrollToQuizArea() {
    const first = document.querySelector("#teach-quiz .quiz-item");
    const card = document.querySelector(".learning-tools .quiz-card") || document.querySelector(".learning-tools");
    const target = card || first;
    if (!target) return false;
    const reduced = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const behavior = reduced ? "auto" : "smooth";
    // 先让「三问自测」区滚到视野顶部（留一点呼吸位，并让开课堂顶部吸顶的课程序列条）
    const navBar = document.querySelector(".lesson-nav");
    const navOffset = navBar && document.body.classList.contains("is-classroom") ? navBar.offsetHeight : 0;
    const top = target.getBoundingClientRect().top + window.pageYOffset - navOffset - 14;
    window.scrollTo({ top: Math.max(0, top), behavior });
    if (first) {
      // 若第一题被挤到视口外（窄屏），再把它滚到视野中间
      window.setTimeout(() => {
        const rect = first.getBoundingClientRect();
        const viewport = window.innerHeight || document.documentElement.clientHeight;
        if (rect.top < 16 || rect.bottom > viewport - 16) {
          first.scrollIntoView({ behavior, block: "center" });
        }
      }, 420);
    }
    return true;
  }

  function initQuizLanding() {
    if (quizLandingStarted || !hasQuizLandingParam()) return;
    quizLandingStarted = true;
    let attempts = 0;
    let userMoved = false;
    const markMoved = () => { userMoved = true; };
    ["wheel", "touchstart", "pointerdown", "keydown"].forEach((type) => {
      window.addEventListener(type, markMoved, { passive: true, once: true });
    });
    const tryRun = () => {
      attempts += 1;
      // dataset.ready 在 renderQuiz 之前就置位了，所以还要等第一题真正渲染出来
      const first = document.querySelector("#teach-quiz .quiz-item");
      if (first) {
        expandFirstQuizQuestion();
        scrollToQuizArea();
        // 字体/图片加载完布局可能轻微下沉：用户没手动滚过就再校准一次
        window.setTimeout(() => {
          if (!userMoved) scrollToQuizArea();
        }, 420);
        const nameEl = document.getElementById("drug-name");
        const name = nameEl ? nameEl.textContent.trim() : "本题";
        announce(`随机抽题：${name}。已滚动到三问自测并展开第一题。`);
        return;
      }
      if (attempts < 50) window.setTimeout(tryRun, 120);
    };
    tryRun();
  }

  /* ---------- 课堂课程序列：顶部「上一课 / 第 3/8 课 / 下一课」 ---------- */
  let lessonNav = null;
  let lessonPrev = null;
  let lessonNext = null;
  let lessonStatus = null;
  let lessonNameObserver = null;

  function lessonList() {
    if (typeof drugMeta === "undefined" || !drugMeta) return [];
    return LESSON.filter((name) => Object.prototype.hasOwnProperty.call(drugMeta, name));
  }

  function hasClassroomParam() {
    const search = window.location.search || "";
    try {
      return new URLSearchParams(search).get("classroom") === "1";
    } catch (error) {
      return /(?:^\?|&)classroom=1(?:&|$)/.test(search);
    }
  }

  function stripClassroomParam() {
    if (!window.history || typeof window.history.replaceState !== "function") return;
    const search = window.location.search || "";
    if (!/(?:^\?|&)classroom=1(?:&|$)/.test(search)) return;
    const parts = search.replace(/^\?/, "").split("&").filter((part) => part && part !== "classroom=1");
    const next = window.location.pathname + (parts.length ? `?${parts.join("&")}` : "") + window.location.hash;
    try {
      window.history.replaceState(null, "", next);
    } catch (error) {
      /* 忽略：file:// 等环境下 replaceState 可能不可用 */
    }
  }

  function lessonTarget(offset) {
    const list = lessonList();
    if (!list.length) return "";
    const idx = list.indexOf(currentPageDrug());
    if (idx === -1) return offset > 0 ? list[0] : "";
    const next = idx + offset;
    if (next < 0 || next >= list.length) return "";
    return list[next];
  }

  function goLesson(offset) {
    const list = lessonList();
    const name = lessonTarget(offset);
    if (!name) {
      announce(offset > 0 ? "已经是最后一课。" : "已经是第一课。");
      return;
    }
    announce(`切换到第 ${list.indexOf(name) + 1}/${list.length} 课：${name}。`);
    window.location.href = `result.html?drug=${encodeURIComponent(name)}&classroom=1`;
  }

  function ensureLessonNavStyle() {
    if (document.getElementById("lesson-nav-style")) return;
    const style = document.createElement("style");
    style.id = "lesson-nav-style";
    style.textContent = [
      ".lesson-nav{display:none;}",
      "body.is-classroom .lesson-nav{",
      "  display:block; position:sticky; top:0; z-index:70;",
      "  padding:8px 16px; background:var(--site-surface);",
      "  border-bottom:1px solid var(--site-border);",
      "  font-family:var(--font-mono);",
      "}",
      "body.is-classroom.is-stage .lesson-nav{ display:none; }",
      ".lesson-nav-inner{ display:flex; align-items:center; justify-content:center; gap:12px; max-width:1320px; margin:0 auto; }",
      ".lesson-nav-status{ min-width:86px; text-align:center; color:var(--site-fg); font-size:calc(12px * var(--site-type, 1)); font-weight:600; letter-spacing:.06em; }",
      ".lesson-nav-status b{ color:var(--site-accent); font-weight:700; }",
      ".lesson-nav .step-btn[disabled]{ opacity:.35; cursor:not-allowed; transform:none; }"
    ].join("");
    document.head.appendChild(style);
  }

  function syncLessonNav() {
    if (!lessonNav) return;
    const list = lessonList();
    const total = list.length;
    const idx = list.indexOf(currentPageDrug());
    lessonStatus.replaceChildren(document.createTextNode("第 "));
    const num = document.createElement("b");
    num.textContent = idx === -1 ? "–" : String(idx + 1);
    lessonStatus.appendChild(num);
    lessonStatus.appendChild(document.createTextNode(`/${total} 课`));
    lessonStatus.title = idx === -1
      ? "当前药物不在预设课程序列中，点「下一课」从第 1 课开始"
      : `当前是第 ${idx + 1} 课（共 ${total} 课）：${list[idx]}`;
    const prevName = idx === -1 ? "" : list[idx - 1];
    const nextName = idx === -1 ? list[0] : list[idx + 1];
    lessonPrev.disabled = !prevName;
    lessonPrev.title = prevName ? `上一课：${prevName}` : "已经是第一课";
    lessonNext.disabled = !nextName;
    lessonNext.title = nextName ? `下一课：${nextName}` : "已经是最后一课";
  }

  function ensureLessonNav() {
    if (lessonNav && document.body.contains(lessonNav)) {
      syncLessonNav();
      return lessonNav;
    }
    ensureLessonNavStyle();
    lessonNav = document.createElement("nav");
    lessonNav.className = "lesson-nav";
    lessonNav.setAttribute("aria-label", "课堂课程序列");
    const inner = document.createElement("div");
    inner.className = "lesson-nav-inner";
    lessonPrev = document.createElement("button");
    lessonPrev.type = "button";
    lessonPrev.className = "step-btn lesson-nav-prev";
    lessonPrev.textContent = "上一课";
    lessonPrev.addEventListener("click", () => goLesson(-1));
    lessonStatus = document.createElement("span");
    lessonStatus.className = "lesson-nav-status";
    lessonStatus.setAttribute("aria-live", "polite");
    lessonNext = document.createElement("button");
    lessonNext.type = "button";
    lessonNext.className = "step-btn lesson-nav-next";
    lessonNext.textContent = "下一课";
    lessonNext.addEventListener("click", () => goLesson(1));
    inner.append(lessonPrev, lessonStatus, lessonNext);
    lessonNav.appendChild(inner);
    document.body.insertBefore(lessonNav, document.body.firstChild);
    // app.js 渲染完真实药名后（占位名被替换）自动重新对齐课次
    if (!lessonNameObserver && typeof MutationObserver === "function") {
      const title = document.getElementById("drug-name");
      if (title) {
        lessonNameObserver = new MutationObserver(() => syncLessonNav());
        lessonNameObserver.observe(title, { childList: true, characterData: true, subtree: true });
      }
    }
    syncLessonNav();
    return lessonNav;
  }

  /* ---------- 课堂模式 ---------- */

  function initClassroom() {
    const buttons = Array.from(document.querySelectorAll("[data-classroom-toggle]"));
    if (!buttons.length) return;
    const forced = hasClassroomParam();
    let on = forced || readStore(CLASSROOM_KEY) === "1";
    if (forced) writeStore(CLASSROOM_KEY, "1");
    zoomLevel = loadZoomLevel();
    answerRevealed = false;

    const apply = () => {
      document.body.classList.toggle("is-classroom", on);
      if (!on) document.body.classList.remove("is-stage");
      applyZoom();
      applyClassroomAnswer();
      buttons.forEach((button) => {
        button.setAttribute("aria-pressed", String(on));
        const label = button.querySelector("span");
        if (label) label.textContent = on ? "退出课堂" : "课堂模式";
        button.title = on ? "退出课堂模式，恢复常规字号与全部信息" : "课堂模式：大字号、隐藏次要信息，适合投屏讲课";
      });
      ensureStageButton();
      syncStageButton();
      ensureZoomButton();
      ensureAnswerRevealButton();
      ensureRandomButton();
      syncRandomButton();
      ensureLessonNav();
    };

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        on = !on;
        writeStore(CLASSROOM_KEY, on ? "1" : "0");
        apply();
        announce(on ? "课堂模式已开启：字号放大，次要信息已隐藏。" : "课堂模式已关闭，恢复常规显示。");
      });
    });
    apply();
    // classroom=1 已完成使命（已写入 localStorage），从地址栏去掉，避免退出课堂后刷新又被强制打开
    if (forced) stripClassroomParam();
  }

  /* ---------- 自测反馈公共件 ---------- */

  function buildFeedback() {
    const box = node("div", "quiz-feedback");
    box.setAttribute("role", "status");
    box.hidden = true;
    return box;
  }

  function showFeedback(box, ok, title, text, onRetry) {
    box.hidden = false;
    box.dataset.tone = ok ? "success" : "danger";
    box.replaceChildren(node("strong", "quiz-feedback-title", title));
    if (text) box.append(node("p", "quiz-feedback-text", text));
    if (typeof onRetry === "function") {
      const retry = node("button", "quiz-retry", "再练一次");
      retry.type = "button";
      retry.addEventListener("click", onRetry);
      box.append(retry);
    }
  }

  function mistakeNote(removed) {
    return removed ? "本题已从错题本移出。" : "";
  }

  /* ---------- 详情页三题型自测 ---------- */

  function buildQuizItem(kindLabel, questionText) {
    const item = node("section", "quiz-item");
    item.append(node("p", "quiz-item-kicker", kindLabel));
    item.append(node("p", "quiz-question", questionText));
    return item;
  }

  function buildJudgeQuestion(data, teaching, rng) {
    const id = `judge:${data.name}`;
    const role = teaching.shortRole;
    const isInhibitor = role.includes("抑制");
    const isInducer = role.includes("诱导");
    const isProdrug = role.includes("前药");

    const trueText = isInhibitor
      ? `${data.name} 在相互作用中主要扮演抑制剂角色，会减慢合用药的代谢。`
      : isInducer
        ? `${data.name} 会诱导代谢酶，加快合用药的代谢。`
        : `${data.name} 是 ${data.mainEnzyme} 的底物${isProdrug ? "，而且本身是前药" : ""}。`;
    const falseText = isInhibitor
      ? `${data.name} 是 ${data.mainEnzyme} 的强诱导剂，会加快合用药的代谢。`
      : isInducer
        ? `${data.name} 是 ${data.mainEnzyme} 的强抑制剂，会减慢合用药的代谢。`
        : `${data.name} 会抑制 ${data.mainEnzyme}，让合用药的血药浓度升高。`;

    const isTrue = rng() < 0.5;
    const statement = isTrue ? trueText : falseText;
    const explanation = `${data.name} 的角色是「${role}」。${teaching.warning.replace(/^⚠(易错：)?/, "")}`;

    const item = buildQuizItem("Q1 · 判断", `判断这句话对不对：${statement}`);
    const options = node("div", "quiz-options");
    const feedback = buildFeedback();
    const buttons = [true, false].map((value) => {
      const button = node("button", "quiz-option", value ? "正确" : "错误");
      button.type = "button";
      button.addEventListener("click", () => {
        const ok = value === isTrue;
        buttons.forEach((btn) => { btn.disabled = true; });
        button.classList.add("is-picked", ok ? "is-correct" : "is-wrong");
        if (!ok) buttons[value ? 1 : 0].classList.add("is-correct");
        let removed = false;
        if (ok) {
          removed = removeMistake(id);
        } else {
          recordMistake({
            id,
            kind: "judge",
            kindLabel: "判断",
            context: data.name,
            question: `判断：${statement}`,
            yourAnswer: value ? "正确" : "错误",
            correctAnswer: isTrue ? "正确" : "错误",
            explanation,
            reviewHref: `result.html?drug=${encodeURIComponent(data.name)}`,
            reviewLabel: `复习 ${data.name}`
          });
        }
        showFeedback(
          feedback,
          ok,
          ok ? "判断正确" : "判断有误，已记入错题本",
          [explanation, mistakeNote(removed)].filter(Boolean).join(" "),
          reset
        );
      });
      options.append(button);
      return button;
    });

    function reset() {
      buttons.forEach((btn) => {
        btn.disabled = false;
        btn.classList.remove("is-picked", "is-correct", "is-wrong");
      });
      feedback.hidden = true;
    }

    item.append(options, feedback);
    return item;
  }

  function buildChoiceQuestion(data, teaching, rng) {
    const id = `choice:${data.name}`;
    const explanation = `${data.name} 主要经 ${data.mainEnzyme} 代谢；次要代谢酶：${data.subEnzyme}。`;
    const item = buildQuizItem("Q2 · 选择", `${data.name} 的主要代谢酶是？`);
    const options = node("div", "quiz-options");
    const feedback = buildFeedback();
    const buttons = shuffled(ENZYME_ORDER, rng).map((enzyme) => {
      const button = node("button", "quiz-option");
      button.type = "button";
      const dot = node("span", "quiz-option-dot");
      dot.style.setProperty("--option-tone", `var(--${enzymeToneMap[enzyme] || "site-accent"})`);
      dot.setAttribute("aria-hidden", "true");
      button.append(dot, node("span", null, enzyme));
      button.addEventListener("click", () => {
        const ok = enzyme === data.mainEnzyme;
        buttons.forEach((btn) => { btn.disabled = true; });
        button.classList.add("is-picked", ok ? "is-correct" : "is-wrong");
        if (!ok) {
          const correct = buttons.find((btn) => btn.textContent === data.mainEnzyme);
          if (correct) correct.classList.add("is-correct");
        }
        let removed = false;
        if (ok) {
          removed = removeMistake(id);
        } else {
          recordMistake({
            id,
            kind: "choice",
            kindLabel: "选择",
            context: data.name,
            question: `${data.name} 的主要代谢酶是？`,
            yourAnswer: enzyme,
            correctAnswer: data.mainEnzyme,
            explanation,
            reviewHref: `result.html?drug=${encodeURIComponent(data.name)}`,
            reviewLabel: `复习 ${data.name}`
          });
        }
        showFeedback(
          feedback,
          ok,
          ok ? "选对了" : "选错了，已记入错题本",
          [explanation, mistakeNote(removed)].filter(Boolean).join(" "),
          reset
        );
      });
      options.append(button);
      return button;
    });

    function reset() {
      buttons.forEach((btn) => {
        btn.disabled = false;
        btn.classList.remove("is-picked", "is-correct", "is-wrong");
      });
      feedback.hidden = true;
    }

    item.append(options, feedback);
    return item;
  }

  function buildOrderQuestion(data, teaching, rng) {
    const id = `order:${data.name}`;
    const useNormal = Array.isArray(teaching.chains.normal);
    const steps = useNormal ? teaching.chains.normal : teaching.chains.inhibited;
    const stateLabel = useNormal ? "正常代谢" : "该酶被抑制";
    const correctText = steps.join(" → ");

    const item = buildQuizItem("Q3 · 排序", `把「${stateLabel}」情景的代谢链排成正确顺序（用 ↑↓ 调整，再点检查）。`);
    const list = node("ol", "order-list");
    const feedback = buildFeedback();
    let order = shuffled(steps.map((_, index) => index), rng);
    if (order.every((value, index) => value === index)) order.push(order.shift());

    function renderList(focusStep, focusDirection) {
      list.replaceChildren();
      order.forEach((stepIndex, position) => {
        const li = node("li", "order-step");
        li.dataset.step = String(stepIndex);
        li.append(node("span", "order-position", String(position + 1)));
        li.append(node("span", "order-step-text", steps[stepIndex]));
        const moves = node("span", "order-moves");
        [["up", "↑", "上移"], ["down", "↓", "下移"]].forEach(([direction, glyph, label]) => {
          const button = node("button", "order-move", glyph);
          button.type = "button";
          button.dataset.direction = direction;
          button.setAttribute("aria-label", `${label}：${steps[stepIndex]}`);
          button.disabled = direction === "up" ? position === 0 : position === order.length - 1;
          button.addEventListener("click", () => {
            const target = direction === "up" ? position - 1 : position + 1;
            [order[position], order[target]] = [order[target], order[position]];
            renderList(stepIndex, direction);
          });
          moves.append(button);
        });
        li.append(moves);
        list.append(li);
      });
      if (focusStep !== undefined) {
        const target = list.querySelector(`[data-step="${focusStep}"] [data-direction="${focusDirection}"]`);
        if (target && !target.disabled) target.focus();
      }
    }

    const actions = node("div", "quiz-actions");
    const check = node("button", "quiz-check", "检查顺序");
    check.type = "button";
    check.addEventListener("click", () => {
      const wrongCount = order.reduce((count, stepIndex, position) => count + (stepIndex === position ? 0 : 1), 0);
      Array.from(list.children).forEach((li, position) => {
        li.classList.remove("is-correct", "is-wrong");
        li.classList.add(order[position] === position ? "is-correct" : "is-wrong");
      });
      if (wrongCount === 0) {
        const removed = removeMistake(id);
        showFeedback(feedback, true, "顺序正确", [`正确链条：${correctText}`, mistakeNote(removed)].filter(Boolean).join(" "));
      } else {
        recordMistake({
          id,
          kind: "order",
          kindLabel: "排序",
          context: data.name,
          question: `排序：${data.name}「${stateLabel}」代谢链`,
          yourAnswer: order.map((stepIndex) => steps[stepIndex]).join(" → "),
          correctAnswer: correctText,
          explanation: `正确链条（${stateLabel}）：${correctText}`,
          reviewHref: `result.html?drug=${encodeURIComponent(data.name)}`,
          reviewLabel: `复习 ${data.name}`
        });
        showFeedback(feedback, false, `有 ${wrongCount} 步位置不对，已记入错题本`, "红色步骤需要调整；改好后再点「检查顺序」，答对会自动移出错题本。");
      }
    });

    const reshuffle = node("button", "quiz-shuffle", "重新打乱");
    reshuffle.type = "button";
    reshuffle.addEventListener("click", () => {
      order = shuffled(steps.map((_, index) => index), rng);
      if (order.every((value, index) => value === index)) order.push(order.shift());
      feedback.hidden = true;
      renderList();
    });

    actions.append(check, reshuffle);
    renderList();
    item.append(list, actions, feedback);
    return item;
  }

  function renderQuiz(data, teaching) {
    const host = document.getElementById("teach-quiz");
    if (!host || !data || !teaching) return;
    const rng = mulberry32(seedFrom(`quiz:${data.name}`));
    host.replaceChildren(
      buildJudgeQuestion(data, teaching, rng),
      buildChoiceQuestion(data, teaching, rng),
      buildOrderQuestion(data, teaching, rng)
    );
  }

  /* ---------- 病例导入 ---------- */

  const caseVignettes = [
    {
      scenarioId: "case_10",
      title: "病例一 · 他汀患者加用抗真菌药",
      narrative: "一位 62 岁患者长期服用辛伐他汀控制血脂，病情稳定。近日因甲真菌病开始口服酮康唑。两周后复诊，主诉双下肢肌肉酸痛、乏力。",
      question: "从代谢酶角度判断，这位患者当前最主要的风险是什么？",
      options: [
        { text: "辛伐他汀被加速清除，降脂疗效不足", ok: false },
        { text: "辛伐他汀血药浓度显著升高，肌病、横纹肌溶解风险升高", ok: true },
        { text: "酮康唑被诱导代谢，抗真菌疗效下降", ok: false },
        { text: "两药竞争血浆蛋白结合，游离浓度短暂升高后自行恢复", ok: false }
      ],
      teachPoint: "酮康唑是 CYP3A4 强抑制剂，辛伐他汀是 CYP3A4 底物——「塞子 + 底物」组合，底物暴露升高。"
    },
    {
      scenarioId: "case_11",
      title: "病例二 · 抗凝患者加用抗结核药",
      narrative: "一位 71 岁房颤患者长期服用华法林，INR 一直稳定在目标范围。确诊肺结核后加用利福平。两周后复查，INR 明显下降。",
      question: "INR 下降最合理的机制解释是什么？",
      options: [
        { text: "利福平抑制 CYP2C9，华法林在体内蓄积", ok: false },
        { text: "华法林吸收被利福平阻断，进入血液的药量减少", ok: false },
        { text: "利福平诱导 CYP2C9（兼 CYP3A4），华法林代谢加速、抗凝不足", ok: true },
        { text: "INR 下降属于检测误差，与药物无关", ok: false }
      ],
      teachPoint: "利福平是强诱导剂，起效需数天——「开闸 + 底物」组合，方向与抑制正好相反。"
    },
    {
      scenarioId: "case_06",
      title: "病例三 · 支架术后加用抑酸药",
      narrative: "一位 58 岁冠心病患者，冠脉支架术后服用氯吡格雷抗血小板。因反酸、烧心，自行加用奥美拉唑。",
      question: "这一联用最需要警惕的后果是什么？",
      options: [
        { text: "氯吡格雷活化减少，抗血小板作用下降，支架内血栓风险升高", ok: true },
        { text: "氯吡格雷血药浓度升高，出血风险显著升高", ok: false },
        { text: "奥美拉唑被氯吡格雷诱导，抑酸作用减弱", ok: false },
        { text: "两药互不影响，可以放心长期联用", ok: false }
      ],
      teachPoint: "氯吡格雷是前药：被堵住的不是「疗效分子」，而是「活化步骤」——浓度逻辑在这里要反过来想。"
    }
  ];

  function buildCaseCard(vignette) {
    const scenario = interactionScenarios[vignette.scenarioId];
    if (!scenario) return node("div");
    const id = `case:${vignette.scenarioId}`;
    const perpetrator = scenario.inhibitor || scenario.inducer;

    const card = node("article", "case-card");
    card.dataset.caseId = vignette.scenarioId;
    card.style.setProperty("--case-tone", `var(--${scenario.tone})`);
    card.append(node("p", "case-kicker", `${vignette.scenarioId.replace("case_", "CASE ")} / ${scenario.enzyme} · ${scenario.actionLabel}`));
    card.append(node("h3", "case-title", vignette.title));
    card.append(node("p", "case-narrative", vignette.narrative));
    card.append(node("p", "case-question", vignette.question));

    const options = node("div", "case-options");
    options.setAttribute("role", "radiogroup");
    options.setAttribute("aria-label", vignette.question);
    const labels = vignette.options.map((option, index) => {
      const label = node("label", "case-option");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = `case-${vignette.scenarioId}`;
      input.value = String(index);
      label.append(input, node("span", "case-option-text", option.text));
      options.append(label);
      return label;
    });

    const actions = node("div", "case-actions");
    const submit = node("button", "case-submit", "判断风险");
    submit.type = "button";
    submit.disabled = true;
    options.addEventListener("change", () => { submit.disabled = false; });
    actions.append(submit);

    const feedback = buildFeedback();
    feedback.classList.add("case-feedback");

    submit.addEventListener("click", () => {
      const checked = options.querySelector("input:checked");
      if (!checked) return;
      const chosen = Number(checked.value);
      const ok = vignette.options[chosen].ok;
      const correctText = vignette.options.find((option) => option.ok).text;
      labels.forEach((label, index) => {
        label.classList.remove("is-correct", "is-wrong");
        if (vignette.options[index].ok) label.classList.add("is-correct");
        else if (index === chosen) label.classList.add("is-wrong");
        label.querySelector("input").disabled = true;
      });
      submit.disabled = true;

      let removed = false;
      if (ok) {
        removed = removeMistake(id);
      } else {
        recordMistake({
          id,
          kind: "case",
          kindLabel: "病例",
          context: scenario.title,
          question: `${vignette.narrative} ${vignette.question}`,
          yourAnswer: vignette.options[chosen].text,
          correctAnswer: correctText,
          explanation: `${scenario.interaction_result}。${vignette.teachPoint}`,
          reviewHref: `index.html#case-import`,
          reviewLabel: "重做病例"
        });
      }

      feedback.hidden = false;
      feedback.dataset.tone = ok ? "success" : "danger";
      feedback.replaceChildren(
        node("strong", "quiz-feedback-title", ok ? "判断正确" : "判断有误，已记入错题本"),
        node("p", "quiz-feedback-text", `机制：${scenario.interaction_result}。结局：${scenario.outcome}。`),
        node("p", "quiz-feedback-text", `${vignette.teachPoint}提示：${scenario.caution}。`)
      );
      if (removed) feedback.append(node("p", "quiz-feedback-text", "本题已从错题本移出。"));
      const links = node("div", "case-links");
      const scenarioLink = node("a", null, "在对比页看推演 →");
      scenarioLink.href = `compare.html?scenario=${vignette.scenarioId}`;
      links.append(scenarioLink);
      [perpetrator.name, scenario.substrate.name].forEach((drugName) => {
        const link = node("a", null, `复习 ${drugName}`);
        link.href = `result.html?drug=${encodeURIComponent(drugName)}`;
        links.append(link);
      });
      feedback.append(links);
      const retry = node("button", "quiz-retry", "再练一次");
      retry.type = "button";
      retry.addEventListener("click", () => {
        labels.forEach((label) => {
          label.classList.remove("is-correct", "is-wrong");
          const input = label.querySelector("input");
          input.disabled = false;
          input.checked = false;
        });
        submit.disabled = true;
        feedback.hidden = true;
      });
      feedback.append(retry);
    });

    card.append(options, actions, feedback);
    return card;
  }

  function renderCases() {
    const grid = document.getElementById("case-grid");
    if (!grid) return;
    grid.replaceChildren(...caseVignettes.map(buildCaseCard));
  }

  /* ---------- 错题本 ---------- */

  function buildNotebookItem(entry) {
    const item = node("article", "notebook-item");
    const head = node("div", "notebook-item-head");
    head.append(node("span", "notebook-kind", entry.kindLabel || "自测"));
    head.append(node("span", "notebook-context", entry.context || ""));
    if (entry.time) head.append(node("span", "notebook-time", formatTime(entry.time)));
    item.append(head);
    item.append(node("p", "notebook-question", entry.question || ""));

    const answers = node("p", "notebook-answers");
    answers.append(node("span", "notebook-your", `你的答案：${entry.yourAnswer || "—"}`));
    answers.append(node("span", "notebook-right", `正确：${entry.correctAnswer || "—"}`));
    item.append(answers);
    if (entry.explanation) item.append(node("p", "notebook-explain", entry.explanation));

    const foot = node("div", "notebook-item-foot");
    if (entry.reviewHref) {
      const review = node("a", "notebook-review", `${entry.reviewLabel || "去复习"} →`);
      review.href = entry.reviewHref;
      foot.append(review);
    }
    const remove = node("button", "notebook-remove", "移除");
    remove.type = "button";
    remove.addEventListener("click", () => {
      removeMistake(entry.id);
      announce(`已从错题本移除：${entry.context || entry.question}`);
    });
    foot.append(remove);
    item.append(foot);
    return item;
  }

  function renderNotebook() {
    const list = document.getElementById("notebook-list");
    if (!list) return;
    const items = loadMistakes();
    const count = document.getElementById("notebook-count");
    if (count) count.textContent = String(items.length);
    const headerCount = document.getElementById("notebook-header-count");
    if (headerCount) headerCount.textContent = items.length ? ` ${items.length}` : "";
    const empty = document.getElementById("notebook-empty");
    if (empty) empty.hidden = items.length > 0;
    const clear = document.getElementById("notebook-clear");
    if (clear) {
      clear.hidden = items.length === 0;
      clear.dataset.armed = "false";
      clear.textContent = "清空错题";
    }
    const note = document.getElementById("notebook-note");
    if (note && !storageOk) {
      note.textContent = "浏览器本地存储不可用：错题只保留在当前页面，刷新后会丢失。";
    }
    list.replaceChildren(...items.map(buildNotebookItem));
  }

  function initNotebook() {
    const clear = document.getElementById("notebook-clear");
    if (clear) {
      let disarmTimer = null;
      clear.addEventListener("click", () => {
        if (clear.dataset.armed === "true") {
          window.clearTimeout(disarmTimer);
          saveMistakes([]);
          announce("错题本已清空。");
          return;
        }
        clear.dataset.armed = "true";
        clear.textContent = "确认清空？";
        disarmTimer = window.setTimeout(() => {
          clear.dataset.armed = "false";
          clear.textContent = "清空错题";
        }, 4000);
      });
    }
    window.addEventListener("storage", (event) => {
      if (event.key === MISTAKE_KEY) renderNotebook();
    });
    renderNotebook();
  }

  /* ---------- 课堂键盘（翻页笔 / 快捷键） ---------- */

  /* ---------- 纯投影模式（is-stage，叠加在 is-classroom 之上） ---------- */

  let stageButton = null;
  let stageDrugEl = null;
  let stageConclusionEl = null;
  let stageObserver = null;

  function ensureStageView() {
    const stage = document.querySelector(".diagram-stage");
    if (!stage) return false;
    const viewport = stage.querySelector(".diagram-viewport");
    if (!stageDrugEl || !stage.contains(stageDrugEl)) {
      stageDrugEl = document.createElement("p");
      stageDrugEl.className = "stage-drug-name";
      if (viewport) viewport.parentNode.insertBefore(stageDrugEl, viewport);
      else stage.appendChild(stageDrugEl);
    }
    if (!stageConclusionEl || !stage.contains(stageConclusionEl)) {
      stageConclusionEl = document.createElement("p");
      stageConclusionEl.className = "stage-clinical";
      if (viewport) viewport.insertAdjacentElement("afterend", stageConclusionEl);
      else stage.appendChild(stageConclusionEl);
    }
    if (!stageObserver && typeof MutationObserver === "function") {
      const drugName = document.getElementById("drug-name");
      const exportMeaning = document.getElementById("export-clinical-meaning");
      if (drugName || exportMeaning) {
        stageObserver = new MutationObserver(() => syncStageContent());
        if (drugName) stageObserver.observe(drugName, { childList: true, characterData: true, subtree: true });
        if (exportMeaning) stageObserver.observe(exportMeaning, { childList: true, characterData: true, subtree: true });
      }
    }
    syncStageContent();
    return true;
  }

  function syncStageContent() {
    const drugName = document.getElementById("drug-name");
    const exportMeaning = document.getElementById("export-clinical-meaning");
    if (stageDrugEl) stageDrugEl.textContent = drugName ? drugName.textContent.trim() : "";
    if (stageConclusionEl) stageConclusionEl.textContent = exportMeaning ? exportMeaning.textContent.trim() : "";
  }

  function ensureStageButton() {
    if (stageButton && document.body.contains(stageButton)) return stageButton;
    const controls = document.querySelector(".diagram-stage .step-controls");
    if (!controls) return null;
    stageButton = document.createElement("button");
    stageButton.type = "button";
    stageButton.className = "step-btn step-stage";
    stageButton.setAttribute("aria-pressed", "false");
    stageButton.title = "纯投影模式：只保留药名、通路图与一句临床结论（快捷键 P）";
    stageButton.textContent = "投影";
    stageButton.addEventListener("click", () => setStage(!document.body.classList.contains("is-stage")));
    controls.appendChild(stageButton);
    syncStageButton();
    return stageButton;
  }

  function syncStageButton() {
    if (!stageButton) return;
    const on = document.body.classList.contains("is-stage");
    stageButton.setAttribute("aria-pressed", String(on));
    stageButton.textContent = on ? "退出投影" : "投影";
  }

  function setStage(on) {
    if (!document.body.classList.contains("is-classroom")) {
      document.body.classList.remove("is-stage");
      syncStageButton();
      return false;
    }
    if (on) {
      if (!ensureStageView()) return false;
      // 投影时默认展示完整通路图（步进仍可用键盘/按钮继续操作）
      if (typeof setPathwayStep === "function" && typeof STEP_TOTAL === "number") {
        setPathwayStep(STEP_TOTAL);
      }
      document.body.classList.add("is-stage");
      syncStageContent();
      announce("纯投影模式已开启：只保留药名、通路图与临床结论，按 P 或 Esc 退出。");
    } else {
      document.body.classList.remove("is-stage");
      announce("已退出投影模式。");
    }
    syncStageButton();
    return document.body.classList.contains("is-stage");
  }

  function toggleProjection() {
    return setStage(!document.body.classList.contains("is-stage"));
  }

  function isTypingTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return true;
    if (el.isContentEditable) return true;
    return Boolean(el.closest && el.closest("[contenteditable='true']"));
  }

  function hasOpenDialog() {
    return Boolean(document.querySelector("dialog[open]"));
  }

  /* 分步控制器定义在 app.js（详情页），这里按全局名调用；没有该页时自动忽略 */
  function adjustStep(delta) {
    if (typeof setPathwayStep !== "function") return;
    const total = typeof STEP_TOTAL === "number" ? STEP_TOTAL : 3;
    const current = typeof currentStep === "number" ? currentStep : total;
    setPathwayStep(current + delta);
  }

  function enterPageFullscreen() {
    if (document.fullscreenElement) return;
    const root = document.documentElement;
    if (!root || typeof root.requestFullscreen !== "function") return;
    try {
      const result = root.requestFullscreen();
      if (result && typeof result.catch === "function") {
        result.catch(() => announce("当前浏览器不允许全屏。"));
      }
    } catch (error) {
      announce("当前浏览器不允许全屏。");
    }
  }

  function exitPageFullscreen() {
    if (!document.fullscreenElement || typeof document.exitFullscreen !== "function") return;
    try {
      const result = document.exitFullscreen();
      if (result && typeof result.catch === "function") result.catch(() => {});
    } catch (error) {
      /* 忽略：浏览器未处于全屏时无需处理 */
    }
  }

  function initStageUi() {
    ensureStageView();
    ensureStageButton();
    ensureZoomButton();
    ensureAnswerRevealButton();
    ensureRandomButton();
    if (!ensureStageButton() || !ensureZoomButton() || !ensureAnswerRevealButton() || !ensureRandomButton()) {
      window.setTimeout(() => { ensureStageButton(); ensureZoomButton(); ensureAnswerRevealButton(); ensureRandomButton(); }, 60);
      window.setTimeout(() => { ensureStageView(); ensureStageButton(); ensureZoomButton(); ensureAnswerRevealButton(); ensureRandomButton(); }, 320);
    }
  }

  function initClassroomKeyboard() {
    initStageUi();
    document.addEventListener("keydown", (event) => {
      if (!document.body.classList.contains("is-classroom")) return;
      if (event.defaultPrevented || event.isComposing) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(document.activeElement)) return;
      if (hasOpenDialog()) return;

      const key = event.key;
      if (key === " " || key === "Spacebar" || key === "ArrowRight" || key === "PageDown") {
        event.preventDefault();
        adjustStep(1);
        return;
      }
      if (key === "ArrowLeft" || key === "PageUp") {
        event.preventDefault();
        adjustStep(-1);
        return;
      }
      if (key === "f" || key === "F") {
        event.preventDefault();
        enterPageFullscreen();
        return;
      }
      if (key === "Escape") {
        if (document.body.classList.contains("is-stage")) {
          event.preventDefault();
          setStage(false);
          return;
        }
        if (document.fullscreenElement) {
          event.preventDefault();
          exitPageFullscreen();
        }
        return;
      }
      if (key === "p" || key === "P") {
        event.preventDefault();
        toggleProjection();
        return;
      }
      if (key === "r" || key === "R") {
        event.preventDefault();
        openRandomQuiz();
      }
    });
  }

  /* ---------- 启动 ---------- */

  window.StudyTeach = { renderQuiz, loadMistakes };

  initClassroom();
  initClassroomKeyboard();
  initQuizLanding();
  renderCases();
  initNotebook();
})();