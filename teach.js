/* 教学闭环：三题型自测 / 错题本（localStorage）/ 课堂模式 / 病例导入。纯本地，无网络请求。 */
(() => {
  "use strict";

  const MISTAKE_KEY = "studyhack-mistakes-v1";
  const CLASSROOM_KEY = "studyhack-classroom-v1";
  const ENZYME_ORDER = ["CYP2C9", "CYP2C19", "CYP3A4", "CYP2D6", "CYP1A2"];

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

  /* ---------- 课堂模式 ---------- */

  function initClassroom() {
    const buttons = Array.from(document.querySelectorAll("[data-classroom-toggle]"));
    if (!buttons.length) return;
    let on = readStore(CLASSROOM_KEY) === "1";

    const apply = () => {
      document.body.classList.toggle("is-classroom", on);
      buttons.forEach((button) => {
        button.setAttribute("aria-pressed", String(on));
        const label = button.querySelector("span");
        if (label) label.textContent = on ? "退出课堂" : "课堂模式";
        button.title = on ? "退出课堂模式，恢复常规字号与全部信息" : "课堂模式：大字号、隐藏次要信息，适合投屏讲课";
      });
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

  /* ---------- 启动 ---------- */

  window.StudyTeach = { renderQuiz, loadMistakes };

  initClassroom();
  renderCases();
  initNotebook();
})();