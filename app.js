'use strict';

const COMPACT_DIAGRAM_WIDTH = 640;
const ENZYME_SEQUENCE = ["CYP2C9", "CYP2C19", "CYP3A4", "CYP2D6", "CYP1A2"];
const GLOSSARY_KEYS = Object.keys(glossary).sort((a, b) => b.length - a.length);
const MODULE_CATEGORY_ORDER = ["phase1", "phase2", "transporter", "other"];
const MODULE_RELATION_ORDER = ["substrate", "inhibitor", "inducer"];

const dom = {};
let profileTermsUsed = new Set();
let currentDrug = "";
let currentState = "normal";
let selfTestEnabled = false;
let answersRevealed = false;
let isExporting = false;
let lastRenderSucceeded = false;
let diagramCompact = null;
let diagramResizeTimer = null;
let toastTimer = null;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  window.setTimeout(init, 0);
}

function init() {
  const requestedDrug = resolveRequestedDrug();

  if (!Object.prototype.hasOwnProperty.call(drugData, requestedDrug)) {
    const toast = document.getElementById("toast");
    toast.textContent = "没找到这个药，试试首页搜索";
    toast.classList.add("is-error");
    toast.hidden = false;
    window.setTimeout(() => window.location.replace("index.html"), 1800);
    return;
  }

  cacheDom();
  bindEvents();
  selectDrug(requestedDrug);
  observeDiagramWidth();
  document.body.dataset.ready = "true";
}

function resolveRequestedDrug() {
  const query = window.location.search.replace(/^\?/, "");
  const parameter = query.split("&").find((part) => part.startsWith("drug="));
  if (!parameter) return "";

  try {
    return decodeURIComponent(parameter.slice(5).replace(/\+/g, " ")).trim();
  } catch (error) {
    return "";
  }
}

function cacheDom() {
  const get = (id) => document.getElementById(id);
  dom.caseNumber = get("case-number");
  dom.drugPanel = get("drug-panel");
  dom.drugRole = get("drug-role");
  dom.drugName = get("drug-name");
  dom.drugEn = get("drug-en");
  dom.drugMonogram = get("drug-monogram");
  dom.drugStructHero = get("drug-struct-hero");
  dom.clinicalStatus = get("clinical-status");
  dom.clinicalStatusTitle = get("clinical-status-title");
  dom.clinicalStatusNote = get("clinical-status-note");
  dom.memoryMnemonic = get("memory-mnemonic");
  dom.memoryWarning = get("memory-warning");
  dom.memoryWarningSummary = get("memory-warning-summary");
  dom.memoryWarningDetail = get("memory-warning-detail");
  dom.mainEnzymeCard = get("main-enzyme-card");
  dom.mainEnzyme = get("main-enzyme");
  dom.subEnzymes = get("sub-enzymes");
  dom.productsList = get("products-list");
  dom.productNote = get("product-note");
  dom.asSubstrate = get("as-substrate");
  dom.asPerpetrator = get("as-perpetrator");
  dom.clinicalChain = get("clinical-chain");
  dom.clinicalExamples = get("clinical-examples");
  dom.selfTestToggle = get("self-test-toggle");
  dom.selfTestTools = get("self-test-tools");
  dom.selfTestHint = get("self-test-hint");
  dom.revealButton = get("reveal-button");
  dom.exportButton = get("export-button");
  dom.exportLabel = dom.exportButton.querySelector(".export-label");
  dom.stateButtons = Array.from(document.querySelectorAll(".state-tab"));
  dom.stateEnzymeLabel = get("state-enzyme-label");
  dom.diagramStage = document.querySelector(".diagram-stage");
  dom.diagramViewport = get("diagram-viewport");
  dom.diagramCode = get("diagram-code");
  dom.diagramContainer = get("diagram-container");
  dom.diagramLoading = get("diagram-loading");
  dom.diagramFallback = get("diagram-fallback");
  dom.diagramFallbackText = get("diagram-fallback-text");
  dom.diagramRetry = get("diagram-retry");
  dom.stateNote = get("state-note");
  dom.stateNoteTitle = get("state-note-title");
  dom.stateNoteText = get("state-note-text");
  dom.statePerspectiveNote = get("state-perspective-note");
  dom.toast = get("toast");
  dom.liveStatus = get("live-status");
  dom.refreshButton = get("refresh-button");
  dom.exportCard = get("export-card");
  dom.exportCaseCode = get("export-case-code");
  dom.exportDrugName = get("export-drug-name");
  dom.exportDrugEn = get("export-drug-en");
  dom.exportRole = get("export-role");
  dom.exportMainEnzyme = get("export-main-enzyme");
  dom.exportSubEnzymes = get("export-sub-enzymes");
  dom.exportStateLabel = get("export-state-label");
  dom.exportDiagram = get("export-diagram");
  dom.exportClinicalMeaning = get("export-clinical-meaning");
  dom.exportExamples = get("export-examples");
  dom.knowledgeTags = get("knowledge-tags");
  dom.glossaryList = get("glossary-list");
  dom.nextUpList = get("next-up-list");
  dom.drugStrip = get("drug-strip");
  dom.termDialog = get("term-dialog");
  dom.termDialogTitle = get("term-dialog-title");
  dom.termDialogDefinition = get("term-dialog-definition");
  dom.fullscreenButton = get("fullscreen-button");
  dom.quizAnswerEnzyme = get("quiz-answer-enzyme");
  dom.quizAnswerRole = get("quiz-answer-role");
  dom.quizAnswerEffect = get("quiz-answer-effect");
  dom.quizHighlightButton = get("quiz-highlight-button");
  dom.summaryOpenButton = get("summary-open-button");
  dom.summaryDialog = get("summary-dialog");
  dom.summaryContent = get("summary-content");
  dom.summaryCopyButton = get("summary-copy-button");
  dom.pathwayModule = get("pathway-module");
  dom.pathwayModuleBody = get("pathway-module-body");
}

function bindEvents() {
  dom.refreshButton.addEventListener("click", () => window.location.reload());

  dom.stateButtons.forEach((button) => {
    button.addEventListener("click", () => setEnzymeState(button.dataset.state));
  });

  dom.selfTestToggle.addEventListener("change", (event) => {
    selfTestEnabled = event.target.checked;
    answersRevealed = false;
    syncSelfTestControls();
  });

  dom.revealButton.addEventListener("click", () => {
    if (!selfTestEnabled) return;
    answersRevealed = !answersRevealed;
    syncSelfTestControls();
  });

  dom.exportButton.addEventListener("click", handleExport);

  renderGlossary();
  dom.fullscreenButton.addEventListener("click", toggleFullscreen);
  dom.quizHighlightButton.addEventListener("click", () => highlightNode("main-enzyme-node"));
  dom.summaryOpenButton.addEventListener("click", () => {
    renderSummaryCard();
    dom.summaryDialog.showModal();
  });
  dom.summaryCopyButton.addEventListener("click", copySummaryCard);
  document.querySelectorAll("[data-close-dialog]").forEach((button) => {
    button.addEventListener("click", () => button.closest("dialog").close());
  });
  [dom.termDialog, dom.summaryDialog].forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      const outside = event.clientX < bounds.left || event.clientX > bounds.right
        || event.clientY < bounds.top || event.clientY > bounds.bottom;
      if (outside) dialog.close();
    });
  });
  document.addEventListener("fullscreenchange", () => {
    const active = document.fullscreenElement === dom.diagramViewport;
    dom.fullscreenButton.querySelector("span").textContent = active ? "退出全屏" : "全屏看图";
    window.setTimeout(syncDiagramLayout, 50);
  });

  dom.diagramRetry.addEventListener("click", renderPathway);
  initPathwayStepper();

  /* 主题切换后按新的箭头配色重绘通路图 */
  document.addEventListener("site-theme-change", () => {
    renderPathway();
  });

  window.addEventListener("resize", () => {
    window.clearTimeout(diagramResizeTimer);
    diagramResizeTimer = window.setTimeout(syncDiagramLayout, 140);
  });
}

function observeDiagramWidth() {
  if (typeof ResizeObserver === "function" && dom.diagramViewport) {
    const observer = new ResizeObserver(syncDiagramLayout);
    observer.observe(dom.diagramViewport);
    return;
  }
  window.addEventListener("resize", syncDiagramLayout);
}

function syncDiagramLayout() {
  if (!currentDrug || !dom.diagramViewport) return;
  const stageWidth = dom.diagramViewport.clientWidth || dom.diagramViewport.getBoundingClientRect().width;
  const nextCompact = stageWidth > 0
    ? stageWidth < COMPACT_DIAGRAM_WIDTH
    : window.innerWidth < 720;

  if (nextCompact === diagramCompact) return;
  diagramCompact = nextCompact;
  renderPathway();
}

function selectDrug(name) {
  const data = drugData[name];
  const renderTitle = data && data.name;
  if (name !== renderTitle) {
    console.warn("数据错位拦截");
    return;
  }
  if (!data) return;

  currentDrug = name;
  currentState = "normal";
  answersRevealed = false;
  profileTermsUsed = new Set();

  populateDrugProfile(data);
  syncStateControls();
  syncExportMetadata();

  dom.caseNumber.textContent = drugMeta[name].index;
  dom.diagramCode.textContent = `PATHWAY / ${drugMeta[name].index}`;
  dom.stateEnzymeLabel.textContent = `${data.mainEnzyme} · 活性情景`;
  document.title = `${name}代谢通路｜药物代谢通路可视化助手`;
  renderDrugStrip(name);
  assertDrugStripBinding(data);
  renderNextUp(name);
  renderPathwayModule(name);

  if (dom.liveStatus) {
    dom.liveStatus.textContent = `已载入${name}代谢通路，主要环节为${data.mainEnzyme}。`;
  }

  renderPathway();
}

function populateDrugProfile(data) {
  const meta = drugMeta[data.name];
  const teaching = drugTeaching[data.name];
  renderKnowledgeTags(data.name);
  renderQuiz(data, teaching);
  dom.drugRole.textContent = data.role;
  dom.drugName.textContent = data.name;
  dom.drugEn.textContent = meta.en;
  dom.drugMonogram.textContent = meta.monogram;
  // 化学结构式（结构式/01_Warfarin.svg 这种 index_en 命名，与 drugMeta 一一对应）
  if (dom.drugStructHero && meta.index && meta.en) {
    dom.drugStructHero.src = `结构式/${meta.index}_${meta.en}.svg`;
    dom.drugStructHero.alt = `${data.name} 化学结构式`;
    dom.drugStructHero.hidden = false;
  }
  dom.drugPanel.style.setProperty("--active-enzyme", `var(--${meta.tone})`);

  const clinicalStatus = drugClinicalStatus[data.name];
  const clinicalTier = clinicalStatusMeta[clinicalStatus.tier];
  dom.clinicalStatus.dataset.tier = clinicalStatus.tier;
  dom.clinicalStatusTitle.textContent = clinicalTier.shortLabel;
  dom.clinicalStatusNote.textContent = clinicalStatus.note;

  dom.memoryMnemonic.textContent = teaching.mnemonic;
  dom.memoryWarning.open = false;
  const warningSummaryText = document.createElement("span");
  warningSummaryText.className = "memory-warning-summary-text";
  warningSummaryText.append(buildInlineTerms(teaching.warning, profileTermsUsed));
  dom.memoryWarningSummary.replaceChildren(warningSummaryText);
  dom.asPerpetrator.replaceChildren(buildInlineTerms(data.asPerpetrator, profileTermsUsed));
  renderWarningDetail(data, teaching);
  dom.mainEnzyme.textContent = data.mainEnzyme;
  dom.mainEnzymeCard.className = `main-enzyme-card ${enzymeToneMap[data.mainEnzyme] || "neutral"}`;

  renderSubEnzymes(data.subEnzyme);
  renderProducts(data.products, data.productLabel);
  syncProductNote(teaching.productNote);

  dom.asSubstrate.textContent = data.asSubstrate;

  const exampleNodes = data.clinicalExamples.map((example) => {
    const item = document.createElement("li");
    item.textContent = example;
    return item;
  });
  dom.clinicalExamples.replaceChildren(...exampleNodes);
}

function renderKnowledgeTags(drugName) {
  const tags = (drugTags[drugName] || []).map((tag) => {
    const item = document.createElement("span");
    item.className = "knowledge-tag";
    item.textContent = tag;
    return item;
  });
  dom.knowledgeTags.replaceChildren(...tags);
}

function renderQuiz(data, teaching) {
  dom.quizAnswerEnzyme.textContent = `${data.mainEnzyme}；次要代谢酶：${data.subEnzyme}。`;
  dom.quizAnswerRole.textContent = teaching.shortRole;
  dom.quizAnswerEffect.textContent = teaching.chains.inhibited.slice(1).join(" → ");
  document.querySelectorAll(".quiz-list details").forEach((detail) => {
    detail.open = false;
  });
  if (window.StudyTeach && typeof window.StudyTeach.renderQuiz === "function") {
    window.StudyTeach.renderQuiz(data, teaching);
  }
}

function renderGlossary() {
  const buttons = Object.entries(glossary).map(([term]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "term";
    button.dataset.key = term;
    button.textContent = term;
    button.addEventListener("click", () => openGlossaryDialog(term));
    return button;
  });
  dom.glossaryList.replaceChildren(...buttons);
}

function openGlossaryDialog(term) {
  if (!Object.prototype.hasOwnProperty.call(glossary, term)) return;
  dom.termDialogTitle.textContent = term;
  dom.termDialogDefinition.textContent = glossary[term];
  dom.termDialog.showModal();
}

function isStandaloneTerm(text, index, term) {
  if (!/^[A-Za-z0-9/]+$/.test(term)) return true;
  const isWordChar = (char) => Boolean(char) && /[A-Za-z0-9]/.test(char);
  return !isWordChar(text[index - 1]) && !isWordChar(text[index + term.length]);
}

function buildInlineTerms(text, seen) {
  const fragment = document.createDocumentFragment();
  let buffer = "";
  let index = 0;

  while (index < text.length) {
    const term = GLOSSARY_KEYS.find((key) => text.startsWith(key, index)
      && isStandaloneTerm(text, index, key));

    if (!term || seen.has(term)) {
      buffer += term || text[index];
      index += term ? term.length : 1;
      continue;
    }

    if (buffer) {
      fragment.append(buffer);
      buffer = "";
    }

    const button = document.createElement("button");
    button.type = "button";
    button.className = "term-inline";
    button.dataset.key = term;
    button.textContent = term;
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openGlossaryDialog(term);
    });
    fragment.append(button);
    seen.add(term);
    index += term.length;
  }

  if (buffer) fragment.append(buffer);
  return fragment;
}

function sortByMetaIndex(names) {
  return names.slice().sort((a, b) => Number(drugMeta[a].index) - Number(drugMeta[b].index));
}

function getNextUpTargets(name) {
  const mainEnzyme = drugData[name].mainEnzyme;
  const targets = sortByMetaIndex(Object.keys(drugData)
    .filter((other) => other !== name && drugData[other].mainEnzyme === mainEnzyme));
  const startIndex = ENZYME_SEQUENCE.indexOf(mainEnzyme);

  for (let step = 1; targets.length < 2 && step <= ENZYME_SEQUENCE.length; step += 1) {
    const enzyme = ENZYME_SEQUENCE[(startIndex + step) % ENZYME_SEQUENCE.length];
    if (enzyme === mainEnzyme) continue;
    const representative = sortByMetaIndex(Object.keys(drugData)
      .filter((other) => other !== name && drugData[other].mainEnzyme === enzyme))[0];
    if (representative && !targets.includes(representative)) {
      targets.push(representative);
    }
  }

  return targets;
}

function renderNextUp(name) {
  if (!dom.nextUpList) return;

  const items = getNextUpTargets(name).map((target) => {
    const teaching = drugTeaching[target];
    const link = document.createElement("a");
    link.className = "next-up-item";
    link.href = `result.html?drug=${encodeURIComponent(target)}`;
    link.setAttribute("aria-label", `接下来看${target}，角色：${teaching.shortRole}`);

    const nameNode = document.createElement("span");
    nameNode.className = "next-up-name";
    nameNode.textContent = target;

    const roleNode = document.createElement("span");
    roleNode.className = "next-up-role";
    roleNode.textContent = teaching.shortRole;

    const arrowNode = document.createElement("span");
    arrowNode.className = "next-up-arrow";
    arrowNode.setAttribute("aria-hidden", "true");
    arrowNode.textContent = "→";

    link.append(nameNode, roleNode, arrowNode);
    return link;
  });

  dom.nextUpList.replaceChildren(...items);
}

/* ---------- 处置通路模块（统一关系数据的药物视图） ---------- */

function createModuleNode(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function getModuleNodeInfo(nodeId) {
  return pathwayNodes[nodeId] || { id: nodeId, label: nodeId, tone: "neutral", category: "other", order: 99 };
}

function resolveChainLabel(key) {
  return metaboliteNodes[key] ? metaboliteNodes[key].name : key;
}

function buildModuleTagRow(entity, drugName) {
  const row = createModuleNode("div", "module-tag-row");
  (entity.drug_class || []).forEach((className) => {
    row.append(createModuleNode("span", "module-tag is-class", className));
  });
  getRolesOfDrug(drugName).forEach((role) => {
    row.append(createModuleNode("span", "module-tag is-role", role));
  });
  return row;
}

function buildModuleFacts(entity) {
  const list = createModuleNode("dl", "module-facts");
  const facts = [
    ["主处置节点", getNodeLabel(entity.main_node)],
    ["消除途径", entity.elimination],
    ["临床提示", entity.clinical_point]
  ];
  if (entity.is_prodrug) {
    facts.push(["活化方式", entity.activation_note || `活化酶：${getNodeLabel(entity.activation_enzyme)}`]);
  }
  if (entity.is_nti) {
    facts.push(["治疗窗窄", entity.nti_note || "窄治疗指数药物"]);
  }
  if (entity.drugbank_id === null) {
    facts.push(["DrugBank", "未收录独立条目，见关系备注"]);
  }

  facts.forEach(([label, value]) => {
    if (!value) return;
    const row = createModuleNode("div", "module-fact");
    row.append(createModuleNode("dt", null, label), createModuleNode("dd", null, value));
    list.append(row);
  });
  return list;
}

function buildModuleRelationRow(rel) {
  const node = getModuleNodeInfo(rel.node);
  const row = createModuleNode("article", `module-relation ${node.tone}`);

  const head = createModuleNode("div", "module-relation-head");
  head.append(
    createModuleNode("span", `node-chip ${node.tone}`, node.label),
    createModuleNode("span", `relation-badge is-${rel.relation}`, relationMeta[rel.relation].label)
  );
  if (rel.strength) {
    head.append(createModuleNode("span", `strength-badge is-${rel.strength}`, `${strengthMeta[rel.strength].label}档`));
  }
  if (rel.step) head.append(createModuleNode("span", "step-badge", `步骤 ${rel.step}`));
  if (rel.mechanism) head.append(createModuleNode("span", "mechanism-badge", rel.mechanism));
  if (rel.also_affects_CYP3A4) head.append(createModuleNode("span", "dual-badge", "同时影响 CYP3A4"));
  row.append(head);

  const facts = [];
  if (rel.phenotype_sensitivity) facts.push(["表型敏感度", rel.phenotype_sensitivity]);
  if (rel.phenotype_relevance) facts.push(["表型关联", rel.phenotype_relevance]);
  if (rel.evidence_or) facts.push(["证据效应量", rel.evidence_or]);
  if (rel.effect_size) facts.push(["剂量 / 暴露影响", rel.effect_size]);
  if (rel.genotype_risk_magnitude) facts.push(["基因型风险量级", rel.genotype_risk_magnitude]);
  if (rel.exposure_increase_mechanism) facts.push(["暴露升高机制", rel.exposure_increase_mechanism]);

  if (facts.length) {
    const list = createModuleNode("ul", "module-relation-facts");
    facts.forEach(([label, value]) => {
      const item = createModuleNode("li");
      item.append(createModuleNode("strong", null, `${label}：`), document.createTextNode(value));
      list.append(item);
    });
    row.append(list);
  }

  if (rel.note) row.append(createModuleNode("p", "module-relation-note", rel.note));

  const source = createModuleNode("p", "module-relation-source");
  source.append(document.createTextNode(`来源：${rel.source}`));
  if (rel.source_id) source.append(document.createTextNode(` ${rel.source_id}`));
  if (rel.source_url) {
    const link = createModuleNode("a", null, "查看条目");
    link.href = rel.source_url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    source.append(document.createTextNode(" · "), link);
  }
  source.append(document.createTextNode(` · 更新 ${rel.updated_at}`));
  row.append(source);

  const fda = getFdaEvidence(rel);
  if (fda) {
    const fdaLine = createModuleNode("p", "module-relation-source");
    // fda.short 自带「FDA」前缀（如「FDA 标签原文（DailyMed）」），不要再拼一层
    if (fda.url) {
      const fdaLink = createModuleNode("a", null, fda.short);
      fdaLink.href = fda.url;
      fdaLink.target = "_blank";
      fdaLink.rel = "noopener noreferrer";
      fdaLine.append(fdaLink);
    } else {
      fdaLine.append(document.createTextNode(fda.short));
    }
    if (fda.section) fdaLine.append(document.createTextNode(` ${fda.section}`));
    row.append(fdaLine);
  }

  if (Array.isArray(rel.alt) && rel.alt.length) {
    const alt = createModuleNode("div", "module-relation-alt");
    alt.append(createModuleNode("strong", null, "其他来源的分级（保留，不合并）"));
    rel.alt.forEach((entry) => {
      const item = createModuleNode("p");
      const grade = entry.strength ? `${strengthMeta[entry.strength].label}档` : "未分级";
      item.append(document.createTextNode(`${entry.source}：${grade}`));
      if (entry.note) item.append(document.createTextNode(`。${entry.note}`));
      alt.append(item);
    });
    row.append(alt);
  }

  return row;
}

function buildModuleRelationSections(relations) {
  const sections = [];

  MODULE_CATEGORY_ORDER.forEach((category) => {
    const inCategory = relations.filter((rel) => getModuleNodeInfo(rel.node).category === category);
    if (!inCategory.length) return;

    const section = createModuleNode("section", "module-section");
    section.append(createModuleNode("h4", null, nodeCategoryMeta[category].label));

    const sorted = inCategory.slice().sort((a, b) => {
      const orderDiff = getModuleNodeInfo(a.node).order - getModuleNodeInfo(b.node).order;
      if (orderDiff !== 0) return orderDiff;
      return MODULE_RELATION_ORDER.indexOf(a.relation) - MODULE_RELATION_ORDER.indexOf(b.relation);
    });

    const list = createModuleNode("div", "module-relation-list");
    list.append(...sorted.map(buildModuleRelationRow));
    section.append(list);
    sections.push(section);
  });

  return sections;
}

function buildChainSection(drugName, entity) {
  const steps = getActivationChain(drugName);
  if (!steps.length) return null;

  const section = createModuleNode("section", "module-section module-chain");
  section.append(createModuleNode("h4", null, "处置步骤链"));
  if ((entity.activation_step_count || 0) > 1) {
    section.append(createModuleNode("p", "module-chain-note", "多步活化前药：同一种酶在不同步骤中的贡献不同，不能只记「主要代谢酶」。"));
  }

  const list = createModuleNode("ol", "module-chain-steps");
  steps.forEach((step) => {
    const effectClass = step.effect === "活化" ? "activation" : step.effect === "灭活" ? "inactivation" : "neutral";
    const item = createModuleNode("li", `chain-step is-${effectClass}`);

    const head = createModuleNode("div", "chain-step-head");
    head.append(
      createModuleNode("span", "chain-step-no", step.step === 0 ? "旁路" : `步骤 ${step.step}`),
      createModuleNode("span", "chain-step-flow", `${resolveChainLabel(step.from)} → ${resolveChainLabel(step.to)}`),
      createModuleNode("span", `chain-effect is-${effectClass}`, step.effect)
    );
    item.append(head);

    const product = metaboliteNodes[step.to];
    if (product && product.activity) {
      item.append(createModuleNode("p", "chain-step-activity", `产物活性：${product.activity}`));
    }

    const contributions = createModuleNode("ul", "chain-contributions");
    step.contributions.forEach((entry) => {
      const node = getModuleNodeInfo(entry.node);
      const row = createModuleNode("li", node.tone);
      row.append(createModuleNode("span", `node-chip ${node.tone}`, node.label));
      if (typeof entry.contribution === "number") {
        const bar = createModuleNode("span", "chain-bar");
        const fill = document.createElement("i");
        fill.style.width = `${Math.max(0, Math.min(100, entry.contribution))}%`;
        bar.append(fill);
        row.append(bar, createModuleNode("span", "chain-percent", `${entry.contribution}%`));
      }
      if (entry.note) row.append(createModuleNode("span", "chain-note", entry.note));
      contributions.append(row);
    });
    item.append(contributions);
    list.append(item);
  });

  section.append(list);
  return section;
}

function renderPathwayModule(drugName) {
  if (!dom.pathwayModule || !dom.pathwayModuleBody) return;

  const entity = typeof drugEntities === "undefined" ? null : drugEntities[drugName];
  if (!entity) {
    dom.pathwayModule.hidden = true;
    dom.pathwayModuleBody.replaceChildren();
    return;
  }

  dom.pathwayModule.hidden = false;

  const summary = createModuleNode("div", "module-summary");
  summary.append(buildModuleTagRow(entity, drugName), buildModuleFacts(entity));

  const blocks = [summary, ...buildModuleRelationSections(getRelationsOfDrug(drugName))];
  const chain = buildChainSection(drugName, entity);
  if (chain) blocks.push(chain);

  dom.pathwayModuleBody.replaceChildren(...blocks);
}

function highlightNode(nodeId) {
  const target = dom.diagramContainer.querySelector(`#${nodeId}`);
  if (!target) {
    showToast("通路图尚未生成，请稍后重试。", true);
    return;
  }
  target.scrollIntoView({ behavior: "smooth", block: "center" });
  target.classList.remove("highlight-blink");
  void target.getBoundingClientRect();
  target.classList.add("highlight-blink");
  window.setTimeout(() => target.classList.remove("highlight-blink"), 3000);
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (dom.diagramViewport.requestFullscreen) {
      await dom.diagramViewport.requestFullscreen();
    } else {
      showToast("当前浏览器不支持全屏，请使用浏览器缩放查看。", true);
    }
  } catch (error) {
    console.warn("全屏查看失败：", error);
    showToast("无法进入全屏，请使用浏览器缩放查看。", true);
  }
}

function normalizePrototypeWording(product) {
  const name = String(product.name || "");
  if (!name.startsWith("原型")) return product;
  return {
    ...product,
    name: name.replace(/^原型药/, "原型"),
    active: String(product.active || "").replace(/^原型即有活性/, "有活性")
  };
}

function getPrototypeOnlyCopy(products) {
  if (!Array.isArray(products) || !products.length) return "";
  const allPrototype = products.every((product) => String(product.name || "").startsWith("原型"));
  if (!allPrototype) return "";
  const biliary = products.some((product) => String(product.name).includes("胆汁"));
  return biliary ? "无显著代谢产物，原型经胆汁与肾排泄" : "无显著代谢产物，原型经肾排泄";
}

function getProductsSummary(products) {
  return getPrototypeOnlyCopy(products) || products
    .map(normalizePrototypeWording)
    .map((product) => `${product.name}（${product.active}）`)
    .join("；");
}

function getSummaryText() {
  const data = drugData[currentDrug];
  const teaching = drugTeaching[currentDrug];
  const products = getProductsSummary(data.products);
  return [
    `${data.name} · 药物代谢总结卡`,
    `角色：${data.role}`,
    `主要环节：${data.mainEnzyme}`,
    `次要代谢酶：${data.subEnzyme}`,
    `代谢产物：${products}`,
    `主酶被抑制：${teaching.chains.inhibited.slice(1).join(" → ")}`,
    `易错提醒：${teaching.warning.replace(/^⚠/, "").trim()}`,
    "仅作教学推演，不可用于临床用药参考。"
  ].join("\n");
}

function renderSummaryCard() {
  const data = drugData[currentDrug];
  const teaching = drugTeaching[currentDrug];
  const rows = [
    ["药物角色", data.role],
    ["主要环节", data.mainEnzyme],
    ["次要代谢酶", data.subEnzyme],
    ["代谢产物", getProductsSummary(data.products)],
    ["主酶被抑制", teaching.chains.inhibited.slice(1).join(" → ")],
    ["易错提醒", teaching.warning.replace(/^⚠/, "").trim()]
  ];
  const title = document.createElement("h4");
  title.textContent = data.name;
  const definitionList = document.createElement("dl");
  rows.forEach(([label, value]) => {
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    definitionList.append(term, description);
  });
  const note = document.createElement("p");
  note.className = "summary-disclaimer";
  note.textContent = "仅作教学推演，不可用于临床用药参考。";
  dom.summaryContent.replaceChildren(title, definitionList, note);
}

async function copySummaryCard() {
  const text = getSummaryText();
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.append(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      textarea.remove();
      if (!copied) throw new Error("复制命令未执行");
    }
    showToast("总结卡已复制，可粘贴到笔记中。");
  } catch (error) {
    console.warn("复制总结卡失败：", error);
    showToast("复制失败，请手动选择总结卡文字复制。", true);
  }
}

function renderWarningDetail(data, teaching) {
  const entries = [
    ["正确角色", data.role],
    ["结果推导", data.clinicalMeaning]
  ];
  if (teaching.perspectiveNote) {
    entries.push(["方向辨析", teaching.perspectiveNote]);
  }
  if (teaching.productNote) {
    entries.push(["补充说明", teaching.productNote]);
  }
  const paragraphs = entries.map(([label, text]) => {
    const paragraph = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = `${label}：`;
    paragraph.append(strong, buildInlineTerms(text, profileTermsUsed));
    return paragraph;
  });
  dom.memoryWarningDetail.replaceChildren(...paragraphs);
}

function renderDrugStrip(name) {
  if (!dom.drugStrip) return;
  const cards = sortByMetaIndex(Object.keys(drugMeta)).map((drugName) => {
    const meta = drugMeta[drugName];
    const teaching = drugTeaching[drugName];
    const link = document.createElement("a");
    link.className = `drug-strip-card ${meta.tone}`;
    link.href = `result.html?drug=${encodeURIComponent(drugName)}`;
    link.dataset.drug = drugName;

    const strong = document.createElement("strong");
    strong.textContent = drugName;
    const span = document.createElement("span");
    span.textContent = teaching.shortRole;
    link.append(strong, span);

    if (drugName === name) {
      link.classList.add("is-current");
      link.setAttribute("aria-current", "true");
    }
    return link;
  });
  dom.drugStrip.replaceChildren(...cards);

  const current = dom.drugStrip.querySelector(".drug-strip-card.is-current");
  if (current) {
    current.scrollIntoView({ block: "nearest", inline: "center" });
  }
}

function assertDrugStripBinding(data) {
  const currentCards = Array.from(dom.drugStrip ? dom.drugStrip.querySelectorAll(".drug-strip-card.is-current") : []);
  if (currentCards.length === 1 && currentCards[0].dataset.drug === data.name) {
    return;
  }

  console.error("药物导航状态错位！", {
    drug: data.name,
    activeDrugs: currentCards.map((card) => card.dataset.drug)
  });
  currentCards.forEach((card) => {
    card.classList.remove("is-current");
    card.removeAttribute("aria-current");
  });
}

function renderSubEnzymes(subEnzymeText) {
  const parts = subEnzymeText === "无"
    ? ["无"]
    : subEnzymeText.split(",").map((part) => part.trim()).filter(Boolean);

  const chips = parts.map((enzyme) => {
    const chip = document.createElement("span");
    chip.className = "enzyme-chip";

    if (enzyme === "无") {
      chip.classList.add("is-empty");
      chip.textContent = "无";
      return chip;
    }

    chip.classList.add(enzymeToneMap[enzyme] || "neutral");
    chip.textContent = enzyme;
    return chip;
  });

  dom.subEnzymes.replaceChildren(...chips);
}

function renderClinicalChain(chain) {
  if (!chain) return;
  const seen = new Set(profileTermsUsed);

  if (!Array.isArray(chain) && Array.isArray(chain.trunk)) {
    renderBranchedChain(chain, seen);
    return;
  }

  dom.clinicalChain.classList.remove("is-branched");
  const nodes = chain.map((label, index) => {
    const item = document.createElement("li");
    item.className = "clinical-step";
    item.dataset.step = String(index + 1);
    appendClinicalStepContent(item, label, seen);
    return item;
  });

  dom.clinicalChain.replaceChildren(...nodes);
}

function renderBranchedChain(chain, seen) {
  dom.clinicalChain.classList.add("is-branched");

  const trunk = document.createElement("li");
  trunk.className = "clinical-chain-row clinical-chain-trunk";
  chain.trunk.forEach((label, index) => {
    trunk.append(createClinicalStep(label, index + 1, seen));
  });

  const branchList = document.createElement("li");
  branchList.className = "clinical-branch-list";
  chain.branches.forEach((steps) => {
    const row = document.createElement("div");
    row.className = "clinical-branch-row";
    steps.forEach((label, index) => {
      row.append(createClinicalStep(label, Math.min(3 + index, 4), seen));
    });
    branchList.append(row);
  });

  dom.clinicalChain.replaceChildren(trunk, branchList);
}

function createClinicalStep(label, step, seen) {
  const node = document.createElement("span");
  node.className = "clinical-step";
  node.dataset.step = String(step);
  appendClinicalStepContent(node, label, seen);
  return node;
}

function appendClinicalStepContent(node, label, seen) {
  const holder = document.createElement("span");
  holder.className = "clinical-step-text";
  holder.append(buildInlineTerms(label, seen));
  node.append(holder);
}

function syncProductNote(note) {
  dom.productNote.textContent = note || "";
  dom.productNote.hidden = !note;
}

function renderProducts(products, productLabel) {
  const label = productLabel || "代谢物";
  const prototypeCopy = getPrototypeOnlyCopy(products);
  if (prototypeCopy) {
    const item = document.createElement("li");
    item.className = "product-item";
    const indexNode = document.createElement("span");
    indexNode.className = "product-index";
    indexNode.textContent = label;
    const nameNode = document.createElement("span");
    nameNode.className = "product-name study-answer";
    nameNode.textContent = prototypeCopy;
    item.append(indexNode, nameNode);
    dom.productsList.replaceChildren(item);
    return;
  }

  const items = products.map((product, index) => {
    const item = document.createElement("li");
    item.className = "product-item";
    const isActive = product.active.startsWith("有活性");
    if (isActive) {
      item.classList.add("is-active");
    }

    const indexNode = document.createElement("span");
    indexNode.className = "product-index";
    indexNode.textContent = `${label}${index + 1}`;

    const nameNode = document.createElement("span");
    nameNode.className = "product-name study-answer";
    nameNode.append(document.createTextNode(product.name));
    if (product.alias) {
      const aliasNode = document.createElement("span");
      aliasNode.className = "product-alias";
      aliasNode.textContent = `（${product.alias}）`;
      nameNode.append(aliasNode);
    }

    const statusNode = document.createElement("span");
    statusNode.className = "product-status";
    if (isActive) {
      statusNode.classList.add("is-active");
    }
    statusNode.textContent = product.active;

    item.append(indexNode, nameNode, statusNode);
    return item;
  });

  dom.productsList.replaceChildren(...items);
}

function syncStateControls() {
  const data = drugData[currentDrug];
  const config = stateConfig[currentState];
  const teaching = drugTeaching[currentDrug];
  const chains = teaching.chains;

  dom.stateButtons.forEach((button) => {
    const active = button.dataset.state === currentState;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  dom.stateNote.dataset.state = currentState;
  dom.diagramStage.dataset.state = currentState;
  dom.stateNoteTitle.textContent = config.title;
  dom.stateNoteText.textContent = `${data.mainEnzyme}：${config.note}`;
  const perspectiveNote = currentState === "normal" ? "" : teaching.perspectiveNote || "";
  dom.statePerspectiveNote.textContent = perspectiveNote;
  dom.statePerspectiveNote.hidden = !perspectiveNote;
  dom.exportStateLabel.textContent = `${config.exportLabel} · ${data.mainEnzyme}`;
  renderClinicalChain(chains && (chains[currentState] || chains.normal));
}

function setEnzymeState(state) {
  if (!stateConfig[state] || state === currentState) return;
  currentState = state;
  answersRevealed = false;
  syncStateControls();
  syncSelfTestControls();
  renderPathway();
}

function syncExportMetadata() {
  const data = drugData[currentDrug];
  const meta = drugMeta[currentDrug];

  dom.exportCaseCode.textContent = `PATHWAY ${meta.index}`;
  dom.exportDrugName.textContent = data.name;
  dom.exportDrugEn.textContent = meta.en;
  dom.exportRole.textContent = data.role;
  dom.exportMainEnzyme.textContent = data.mainEnzyme;
  dom.exportSubEnzymes.textContent = data.subEnzyme;
  dom.exportClinicalMeaning.textContent = data.clinicalMeaning;

  const exampleNodes = data.clinicalExamples.map((example) => {
    const item = document.createElement("li");
    item.textContent = example;
    return item;
  });
  dom.exportExamples.replaceChildren(...exampleNodes);
  syncStateControls();
}

/* 课堂分步讲解：药名(1) → 代谢酶(2) → 产物(3)
 * 分步态由 .diagram-stage.is-stepped + data-reveal 控制，逐级点亮 [data-step] 元素 */
const STEP_TOTAL = 3;
const STEP_TEXT = { 1: "药名", 2: "代谢酶", 3: "代谢产物" };
let currentStep = STEP_TOTAL;
let classroomWasOn = null;
let stepControls = null;
let stepPrevButton = null;
let stepNextButton = null;
let stepProgress = null;

function initPathwayStepper() {
  const stage = dom.diagramStage;
  if (!stage) return;
  stepControls = document.createElement("div");
  stepControls.className = "step-controls";
  stepControls.setAttribute("role", "group");
  stepControls.setAttribute("aria-label", "分步讲解");
  stepPrevButton = document.createElement("button");
  stepPrevButton.type = "button";
  stepPrevButton.className = "step-btn step-prev";
  stepPrevButton.textContent = "上一步";
  stepNextButton = document.createElement("button");
  stepNextButton.type = "button";
  stepNextButton.className = "step-btn step-next";
  stepNextButton.textContent = "下一步";
  stepProgress = document.createElement("span");
  stepProgress.className = "step-progress";
  stepProgress.setAttribute("aria-live", "polite");
  stepControls.append(stepPrevButton, stepProgress, stepNextButton);

  const meta = stage.querySelector(".diagram-meta");
  if (meta) meta.insertAdjacentElement("afterend", stepControls);
  else stage.insertBefore(stepControls, stage.firstChild);

  stepPrevButton.addEventListener("click", () => setPathwayStep(currentStep - 1));
  stepNextButton.addEventListener("click", () => setPathwayStep(currentStep + 1));

  classroomWasOn = document.body.classList.contains("is-classroom");
  currentStep = classroomWasOn ? 1 : STEP_TOTAL;
  syncPathwayStep();

  /* 课堂模式由 teach.js 切 body.is-classroom，这里监听它的开关 */
  if (typeof MutationObserver === "function") {
    new MutationObserver(() => {
      const on = document.body.classList.contains("is-classroom");
      if (on === classroomWasOn) return;
      classroomWasOn = on;
      currentStep = on ? 1 : STEP_TOTAL;
      syncPathwayStep();
      if (dom.liveStatus) {
        dom.liveStatus.textContent = on
          ? "课堂分步讲解：第 1 步，药名。"
          : "已退出课堂模式，通路图全部显示。";
      }
    }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
}

function setPathwayStep(next) {
  const target = Math.min(STEP_TOTAL, Math.max(1, next));
  if (target === currentStep) return;
  currentStep = target;
  syncPathwayStep();
  if (dom.liveStatus) dom.liveStatus.textContent = `第 ${currentStep} 步：${STEP_TEXT[currentStep]}`;
}

function syncPathwayStep() {
  const stage = dom.diagramStage;
  if (!stage || !stepControls) return;
  const classroom = document.body.classList.contains("is-classroom");
  if (classroom) {
    stage.classList.add("is-stepped");
    stage.dataset.reveal = String(currentStep);
  } else {
    stage.classList.remove("is-stepped");
    stage.removeAttribute("data-reveal");
  }
  stepControls.hidden = !classroom;
  stepPrevButton.disabled = !classroom || currentStep <= 1;
  stepNextButton.disabled = !classroom || currentStep >= STEP_TOTAL;
  stepProgress.innerHTML = `<b>${currentStep}</b> / ${STEP_TOTAL}`;
}

function renderPathway() {
  lastRenderSucceeded = false;
  dom.diagramLoading.hidden = false;
  dom.diagramFallback.hidden = true;
  dom.exportButton.disabled = true;
  dom.diagramStage.classList.add("is-redrawing");
  dom.diagramContainer.setAttribute("aria-busy", "true");

  try {
    if (diagramCompact === null) {
      const stageWidth = dom.diagramViewport
        ? dom.diagramViewport.clientWidth || dom.diagramViewport.getBoundingClientRect().width
        : 0;
      diagramCompact = stageWidth > 0
        ? stageWidth < COMPACT_DIAGRAM_WIDTH
        : window.innerWidth < 720;
    }

    dom.diagramContainer.innerHTML = buildPathwaySvg(diagramCompact);
    const svgNode = dom.diagramContainer.querySelector("svg");
    if (!svgNode) {
      throw new Error("SVG 通路图为空");
    }

    svgNode.setAttribute("role", "img");
    svgNode.setAttribute("aria-label", buildDiagramLabel());
    bindPathwayInteractions();

    lastRenderSucceeded = true;
    dom.diagramLoading.hidden = true;
    dom.diagramFallback.hidden = true;
    dom.exportButton.disabled = false;
    dom.diagramContainer.setAttribute("aria-busy", "false");
    dom.diagramStage.classList.remove("is-redrawing");
  } catch (error) {
    console.error("SVG 通路图渲染失败：", error);
    showDiagramFallback();
  }
}

/* 通路箭头高亮：悬停/点击/键盘聚焦时加深，其余半透明 */
function bindPathwayInteractions() {
  const svg = dom.diagramContainer.querySelector("svg");
  if (!svg) return;
  svg.querySelectorAll(".flow path.arrow").forEach((path) => {
    const activate = () => {
      svg.classList.add("has-highlight");
      path.classList.add("is-active");
    };
    const deactivate = () => {
      svg.classList.remove("has-highlight");
      path.classList.remove("is-active");
    };
    path.addEventListener("pointerenter", activate);
    path.addEventListener("pointerleave", deactivate);
    path.addEventListener("focus", activate);
    path.addEventListener("blur", deactivate);
    path.addEventListener("click", () => {
      activate();
      window.setTimeout(deactivate, 1800);
    });
  });
}

/* 低端设备 / 减少动效偏好：关闭箭头阴影与过渡，避免重绘卡顿 */
function isLowPowerDevice() {
  try {
    const cores = navigator.hardwareConcurrency || 8;
    const memory = navigator.deviceMemory || 8;
    const reduced = window.matchMedia
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return Boolean(reduced || cores <= 4 || memory <= 4);
  } catch (error) {
    return false;
  }
}

/* 去掉重复箭头 path：同一路径与类别只保留一条，减少冗余绘制 */
function dedupeEdges(edges) {
  const seen = new Set();
  return edges.filter((edge) => {
    const d = (edge.match(/\bd="([^"]+)"/) || [])[1];
    if (!d) return true;
    const cls = (edge.match(/class="arrow ([^"]+)"/) || [])[1] || "";
    const key = `${d}|${cls}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/* 箭头尖端与节点边框保留 6px 间距，避免压住节点内文字与「代谢/生成」标签 */
const ARROW_TIP_GAP = 6;

/* 单条箭头：可聚焦、带方向描述，便于键盘与读屏用户辨识 */
function buildArrowPath(className, d, dash, title, step) {
  const safeTitle = escapeXml(title);
  const stepAttr = step ? ` data-step="${step}"` : "";
  return `<path class="arrow ${className}" d="${d}"${dash || ""}${stepAttr} tabindex="0" role="img" aria-label="${safeTitle}"><title>${safeTitle}</title></path>`;
}

function buildPathwaySvg(compact) {
  const palette = getDiagramPalette();
  const data = drugData[currentDrug];
  const config = stateConfig[currentState];
  const uid = `pw${Math.random().toString(36).slice(2, 8)}`;
  const lowPower = isLowPowerDevice();
  const arrowShadow = lowPower ? "" : "filter:drop-shadow(0 0 1.5px rgba(0,0,0,.2));";

  const stateStyle = currentState === "inhibited"
    ? {
        color: palette.danger,
        width: 2.5,
        dash: ' stroke-dasharray="7 5"',
        edgeLabel: "⊘ 受阻",
        nodeState: "活性 ↓ · 转化受阻",
        nodeStateColor: palette.danger
      }
    : currentState === "induced"
      ? {
          color: palette.success,
          width: 3,
          dash: "",
          edgeLabel: "↑ 加速",
          nodeState: "活性 ↑ · 转化加速",
          nodeStateColor: palette.success
        }
      : {
          color: palette.toneLine,
          width: 2,
          dash: "",
          edgeLabel: "代谢",
          nodeState: "活性基线 · 正常转化",
          nodeStateColor: palette.toneInk
        };

  const css = `
    .node-drug-bg{fill:${palette.foreground};stroke:${palette.foreground};}
    .node-enzyme-bg{fill:${palette.toneBg};stroke:${palette.toneLine};}
    .node-product-bg{fill:${palette.surface};stroke:${palette.border};}
    .node-product-active .node-product-bg{fill:${palette.activeBg};stroke:${palette.activeLine};}
    .drug-kicker{fill:${palette.onDarkMuted};font-family:${palette.monoFont};font-size:8.5px;font-weight:600;letter-spacing:.12em;}
    .drug-name{fill:${palette.onDark};font-family:${palette.sansFont};font-size:19.5px;font-weight:650;}
    .drug-en{fill:${palette.onDarkMuted};font-family:${palette.monoFont};font-size:10px;letter-spacing:.02em;}
    .enzyme-kicker{fill:${palette.toneInk};font-family:${palette.monoFont};font-size:8.5px;font-weight:600;letter-spacing:.09em;opacity:.72;}
    .enzyme-name{fill:${palette.toneInk};font-family:${palette.monoFont};font-size:29px;font-weight:700;letter-spacing:-.02em;}
    .enzyme-state{fill:${stateStyle.nodeStateColor};font-family:${palette.sansFont};font-size:10.5px;font-weight:600;}
    .product-code{fill:${palette.muted};font-family:${palette.monoFont};font-size:8.5px;font-weight:600;letter-spacing:.08em;}
    .product-via{fill:${palette.muted};font-family:${palette.monoFont};font-size:8px;font-weight:600;letter-spacing:.02em;}
    .product-name{fill:${palette.ink};font-family:${palette.sansFont};font-size:16px;font-weight:650;}
    .product-alias{fill:${palette.muted};font-family:${palette.sansFont};font-size:9.5px;font-weight:400;}
    .product-status{fill:${palette.muted};font-family:${palette.sansFont};font-size:11.5px;}
    .node-product-active .product-code{fill:${palette.activeInk};opacity:.75;}
    .node-product-active .product-name{fill:${palette.activeInk};}
    .node-product-active .product-alias{fill:${palette.activeInk};opacity:.75;}
    .node-product-active .product-status{fill:${palette.activeInk};font-weight:600;}
    .active-bar{fill:${palette.activeLine};}
    .arrow{stroke-width:3.2;${arrowShadow}}
    .flow path.arrow{vector-effect:non-scaling-stroke;cursor:pointer;transition:stroke-width 140ms ease,opacity 140ms ease;}
    .edge-neutral{fill:none;stroke:${palette.arrowSecondary};stroke-width:3.2;marker-end:url(#${uid}-neutral);${arrowShadow}}
    .edge-minor{fill:none;stroke:${palette.arrowMinor};stroke-width:2.8;stroke-dasharray:6 5;marker-end:url(#${uid}-minor);${arrowShadow}}
    .edge-main{fill:none;stroke:${palette.arrowMain};stroke-width:3.6;marker-end:url(#${uid}-main);${arrowShadow}}
    .edge-label{fill:${palette.muted};font-family:${palette.sansFont};font-size:10.5px;font-weight:600;paint-order:stroke;stroke:${palette.surface};stroke-width:4px;stroke-linejoin:round;}
    .edge-label-state{fill:${stateStyle.color};}
    .status-pill-text{fill:${palette.onDark};font-family:${palette.sansFont};font-size:10.5px;font-weight:650;}
    .state-meta{fill:${palette.muted};font-family:${palette.monoFont};font-size:7.5px;letter-spacing:.08em;}
    .state-meta-compact{font-size:7px;}
    .pathway-svg.is-compact .product-name{font-size:14px;}
    .pathway-svg.is-compact .product-via{font-size:7.2px;}
    .pathway-svg.is-compact .product-alias{font-size:8.6px;}
    .pathway-svg.is-compact .product-status{font-size:10.5px;}
    .pathway-svg.is-compact .status-pill-text{font-size:9.5px;}
    .pathway-svg.is-compact .edge-label{font-size:9.5px;}
    .pathway-svg.is-compact .state-meta{font-size:6.8px;}
    .flow path.arrow:focus{outline:none;}
    .pathway-svg.has-highlight .flow path.arrow:not(.is-active){opacity:.22;}
    .pathway-svg.has-highlight .flow path.arrow.is-active{stroke-width:5.2;filter:drop-shadow(0 0 3.5px rgba(0,0,0,.3));}
    .pathway-svg.is-low-power .flow path.arrow{filter:none !important;transition:none !important;}
  `;

  const defs = `
    <defs>
      <marker id="${uid}-neutral" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="18" markerHeight="18" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
        <path d="M0 0 10 5 0 10Z" fill="${palette.arrowSecondary}"/>
      </marker>
      <marker id="${uid}-main" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="20" markerHeight="20" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
        <path d="M0 0 10 5 0 10Z" fill="${palette.arrowMain}"/>
      </marker>
      <marker id="${uid}-minor" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
        <path d="M0 0 10 5 0 10Z" fill="${palette.arrowMinor}"/>
      </marker>
    </defs>
  `;

  const markup = compact
    ? buildCompactPathway(palette, data, stateStyle, config)
    : buildWidePathway(palette, data, stateStyle, config);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${markup.viewBox}" preserveAspectRatio="xMidYMid meet" class="pathway-svg${compact ? " is-compact" : ""}${lowPower ? " is-low-power" : ""}" focusable="false">
    ${defs}
    <style>${css}</style>
    ${markup.body}
  </svg>`;
}

function buildProductBranches(data) {
  return data.products.map((product, index) => {
    const via = product.via || data.mainEnzyme;
    const viaEnzymes = via.split("/").map((part) => part.trim()).filter(Boolean);
    return {
      product: normalizePrototypeWording(product),
      via,
      viaEnzymes,
      index,
      isPrimary: viaEnzymes.includes(data.mainEnzyme)
    };
  });
}

/* 节点类别 → 主/次文案：转运体、水解酶不再被误标为「代谢酶」 */
const PATHWAY_CATEGORY_WORDING = {
  phase1: { primary: "主要代谢酶 / PRIMARY", minor: "次要代谢酶 / MINOR", speech: "主要代谢酶为" },
  phase2: { primary: "主要代谢酶 / PRIMARY", minor: "次要代谢酶 / MINOR", speech: "主要代谢酶为" },
  transporter: { primary: "主要转运环节 / PRIMARY TRANSPORTER", minor: "次要转运 / MINOR", speech: "主要转运环节为" },
  other: { primary: "主要处置环节 / PRIMARY STEP", minor: "次要处置环节 / MINOR", speech: "主要处置环节为" }
};

function resolvePathwayNode(nodeId) {
  if (!nodeId) return null;
  if (pathwayNodes[nodeId]) return pathwayNodes[nodeId];
  const key = Object.keys(pathwayNodes).find((id) => String(nodeId).startsWith(id));
  return key ? pathwayNodes[key] : null;
}

function getPathwayCategory(nodeId, fallbackId) {
  const node = resolvePathwayNode(nodeId) || resolvePathwayNode(fallbackId);
  return (node && node.category) || "phase1";
}

function getBranchCategory(branch, data) {
  const nodeId = branch.viaEnzymes.includes(data.mainEnzyme) ? data.mainEnzyme : branch.viaEnzymes[0];
  return getPathwayCategory(nodeId, data.mainEnzyme);
}

function getBranchKicker(branch, data) {
  const wording = PATHWAY_CATEGORY_WORDING[getBranchCategory(branch, data)] || PATHWAY_CATEGORY_WORDING.phase1;
  return branch.isPrimary ? wording.primary : wording.minor;
}

function getBranchTone(palette, branch) {
  if (branch.isPrimary) {
    return { bg: palette.toneBg, line: palette.toneLine, ink: palette.toneInk };
  }
  if (branch.viaEnzymes.length === 1) {
    const tone = enzymeToneMap[branch.viaEnzymes[0]];
    if (tone && palette.enzymeTones && palette.enzymeTones[tone]) {
      return palette.enzymeTones[tone];
    }
  }
  return { bg: palette.minorBg, line: palette.minorLine, ink: palette.muted };
}

function buildEnzymeNameMarkup(branch, palette, tone) {
  if (branch.viaEnzymes.length <= 1) {
    return escapeXml(branch.via);
  }
  return branch.viaEnzymes.map((enzyme, index) => {
    const toneName = enzymeToneMap[enzyme];
    const fill = toneName && palette.enzymeTones && palette.enzymeTones[toneName]
      ? palette.enzymeTones[toneName].ink
      : tone.ink;
    const prefix = index === 0 ? "" : `<tspan fill="${palette.muted}"> / </tspan>`;
    return `${prefix}<tspan fill="${fill}">${escapeXml(enzyme)}</tspan>`;
  }).join("");
}

function getBranchEnzymeFontSize(branch, compact) {
  if (branch.via.length > 10) return compact ? 10.5 : 12;
  if (branch.isPrimary) return compact ? 25 : 27;
  if (branch.viaEnzymes.length > 1) return compact ? 14.5 : 15.5;
  return compact ? 20 : 21;
}

function buildWidePathway(palette, data, stateStyle, config) {
  const branches = buildProductBranches(data);
  const branchCount = branches.length;
  const hasAlias = branches.some((branch) => branch.product.alias);
  const productLabel = data.productLabel || "代谢物";
  const productHeight = hasAlias ? 116 : 104;
  const gap = branchCount === 2 ? 26 : 0;
  const topPad = branchCount === 1 ? 50 : 32;
  const bottomPad = branchCount === 1 ? 50 : 34;
  const height = topPad + productHeight * branchCount + gap * (branchCount - 1) + bottomPad;
  const centers = branches.map((_, index) => topPad + productHeight / 2 + index * (productHeight + gap));
  const drugCenter = centers.reduce((sum, value) => sum + value, 0) / branchCount;
  const drugX = 26;
  const drugWidth = 150;
  const enzymeX = 236;
  const enzymeWidth = 218;
  const productX = 546;
  const productWidth = 306;
  const stateLabel = config.title.replace(" · ", " / ");
  const edges = [];
  const enzymeNodes = [];
  const productNodes = [];

  branches.forEach((branch, index) => {
    const center = centers[index];
    const tone = getBranchTone(palette, branch);
    const edgeClass = branch.isPrimary ? "edge-main" : "edge-minor";
    const entryClass = branch.isPrimary ? "edge-neutral" : "edge-minor";
    const stateColor = branch.isPrimary ? stateStyle.nodeStateColor : palette.muted;

    if (branchCount === 1) {
      edges.push(buildArrowPath(entryClass, `M${drugX + drugWidth} ${center} H${enzymeX - ARROW_TIP_GAP}`, "", `${data.name} 进入 ${branch.via}（${branch.isPrimary ? "主要通路" : "次要通路"}）`, 2));
    } else {
      edges.push(buildArrowPath(entryClass, `M${drugX + drugWidth} ${drugCenter} C${drugX + drugWidth + 26} ${drugCenter} ${enzymeX - 26} ${center} ${enzymeX - ARROW_TIP_GAP} ${center}`, "", `${data.name} 进入 ${branch.via}（${branch.isPrimary ? "主要通路" : "次要通路"}）`, 2));
    }

    edges.push(buildArrowPath(edgeClass, `M${enzymeX + enzymeWidth} ${center} H${productX - ARROW_TIP_GAP}`, branch.isPrimary ? stateStyle.dash : "", `${branch.via} 生成 ${branch.product.name}（${branch.isPrimary ? "主要通路" : "次要通路"}）`, 3));
    edges.push(`<text class="edge-label${branch.isPrimary ? " edge-label-state" : ""}" data-step="3" x="${(enzymeX + enzymeWidth + productX) / 2}" y="${center - 12}" text-anchor="middle">${escapeXml(branch.isPrimary ? stateStyle.edgeLabel : "生成")}</text>`);

    const top = center - productHeight / 2;
    const nodeState = branch.isPrimary
      ? stateStyle.nodeState
      : (currentState === "inhibited" ? "替代通路" : "次要通路");
    enzymeNodes.push(`<g class="node node-enzyme" data-step="2"${branch.isPrimary ? ' id="main-enzyme-node"' : ""}>
      <rect class="node-enzyme-bg" x="${enzymeX}" y="${top}" width="${enzymeWidth}" height="${productHeight}" rx="24" style="fill:${tone.bg};stroke:${tone.line}"${branch.isPrimary ? "" : ' stroke-dasharray="5 5"'}/>
      <text class="enzyme-kicker" x="${enzymeX + enzymeWidth / 2}" y="${top + 24}" text-anchor="middle" style="fill:${tone.ink}">${getBranchKicker(branch, data)}</text>
      <text class="enzyme-name" x="${enzymeX + enzymeWidth / 2}" y="${top + productHeight * 0.57}" text-anchor="middle" style="fill:${tone.ink};font-size:${getBranchEnzymeFontSize(branch, false)}px">${buildEnzymeNameMarkup(branch, palette, tone)}</text>
      <text class="enzyme-state" x="${enzymeX + enzymeWidth / 2}" y="${top + productHeight - 22}" text-anchor="middle" style="fill:${stateColor}">${escapeXml(nodeState)}</text>
    </g>`);

    const product = branch.product;
    const isActive = product.active.startsWith("有活性");
    const status = product.activeShort || product.active.replace("，", " · ");
    const headY = top + 22;
    const nameY = hasAlias ? top + 48 : top + 54;
    const aliasY = top + 66;
    const statusY = hasAlias ? top + 94 : top + 82;
    const pillWidth = 126;
    const statusMarkup = isActive
      ? `<rect x="${productX + 20}" y="${statusY - 15}" width="${pillWidth}" height="22" rx="11" fill="${palette.activeLine}"/>
         <text class="status-pill-text" x="${productX + 20 + pillWidth / 2}" y="${statusY}" text-anchor="middle">${escapeXml(status)}</text>`
      : `<text class="product-status" x="${productX + 20}" y="${statusY}">${escapeXml(status)}</text>`;

    productNodes.push(`<g class="node node-product${isActive ? " node-product-active" : ""}" data-step="3">
      <rect class="node-product-bg" x="${productX}" y="${top}" width="${productWidth}" height="${productHeight}" rx="15"/>
      ${isActive ? `<rect class="active-bar" x="${productX + 1}" y="${top + 16}" width="4" height="${productHeight - 32}" rx="2"/>` : ""}
      <text class="product-code" x="${productX + 20}" y="${headY}">${escapeXml(productLabel)}${index + 1}</text>
      <text class="product-via" x="${productX + productWidth - 20}" y="${headY}" text-anchor="end" style="fill:${tone.ink}">via ${escapeXml(branch.via)}</text>
      <text class="product-name" x="${productX + 20}" y="${nameY}">${escapeXml(product.name)}</text>
      ${product.alias ? `<text class="product-alias" x="${productX + 20}" y="${aliasY}">（${escapeXml(product.alias)}）</text>` : ""}
      ${statusMarkup}
    </g>`);
  });

  const body = `
    <g class="flow">${dedupeEdges(edges).join("")}</g>
    <g class="node node-drug" data-step="1">
      <rect class="node-drug-bg" x="${drugX}" y="${drugCenter - 42}" width="${drugWidth}" height="84" rx="18"/>
      <text class="drug-kicker" x="${drugX + 22}" y="${drugCenter - 18}">DRUG</text>
      <text class="drug-name" x="${drugX + 22}" y="${drugCenter + 8}">${escapeXml(data.name)}</text>
      <text class="drug-en" x="${drugX + 22}" y="${drugCenter + 28}">${escapeXml(drugMeta[data.name].en)}</text>
    </g>
    ${enzymeNodes.join("")}
    ${productNodes.join("")}
    <text class="state-meta" data-step="3" x="852" y="${height - 12}" text-anchor="end">${escapeXml(stateLabel.toUpperCase())}</text>
  `;

  return { viewBox: `0 0 880 ${height}`, body };
}

function buildCompactPathway(palette, data, stateStyle, config) {
  const branches = buildProductBranches(data);
  const branchCount = branches.length;
  const hasAlias = branches.some((branch) => branch.product.alias);
  const productLabel = data.productLabel || "代谢物";
  const maxNameLines = Math.max(...branches.map((branch) => wrapCompactProductName(branch.product.name).length));
  const twoLineLayout = hasAlias || maxNameLines > 1;
  const enzymeTop = 112;
  const enzymeHeight = 88;
  const productTop = 228;
  const productHeight = twoLineLayout ? 124 : 116;
  const height = productTop + productHeight + 22;
  const columns = branchCount === 2
    ? [{ x: 20, width: 190 }, { x: 230, width: 190 }]
    : [{ x: 70, width: 300 }];
  const stateLabel = config.title.replace(" · ", " / ");
  const edges = [];
  const enzymeNodes = [];
  const productNodes = [];

  branches.forEach((branch, index) => {
    const column = columns[index];
    const center = column.x + column.width / 2;
    const tone = getBranchTone(palette, branch);
    const entryClass = branch.isPrimary ? "edge-neutral" : "edge-minor";
    const exitClass = branch.isPrimary ? "edge-main" : "edge-minor";

    if (branchCount === 1) {
      edges.push(buildArrowPath(entryClass, `M220 80 V${enzymeTop - ARROW_TIP_GAP}`, "", `${data.name} 进入 ${branch.via}（${branch.isPrimary ? "主要通路" : "次要通路"}）`, 2));
    } else if (index === 0) {
      // 主酶通路：从卡片右下角出发，先下后左的折线
      edges.push(buildArrowPath(entryClass, `M340 80 V90 H${center} V${enzymeTop - ARROW_TIP_GAP}`, "", `${data.name} 进入 ${branch.via}（${branch.isPrimary ? "主要通路" : "次要通路"}）`, 2));
    } else {
      // 次要通路：从卡片底部中点下移后再向右，与主线错开高度
      edges.push(buildArrowPath(entryClass, `M220 80 V98 H${center} V${enzymeTop - ARROW_TIP_GAP}`, "", `${data.name} 进入 ${branch.via}（${branch.isPrimary ? "主要通路" : "次要通路"}）`, 2));
    }

    edges.push(buildArrowPath(exitClass, `M${center} ${enzymeTop + enzymeHeight} V${productTop - ARROW_TIP_GAP}`, branch.isPrimary ? stateStyle.dash : "", `${branch.via} 生成 ${branch.product.name}（${branch.isPrimary ? "主要通路" : "次要通路"}）`, 3));
    edges.push(`<text class="edge-label${branch.isPrimary ? " edge-label-state" : ""}" data-step="3" x="${center + 14}" y="${enzymeTop + enzymeHeight + 17}" text-anchor="start">${escapeXml(branch.isPrimary ? stateStyle.edgeLabel : "生成")}</text>`);

    const nodeState = branch.isPrimary
      ? stateStyle.nodeState
      : (currentState === "inhibited" ? "替代通路" : "次要通路");
    const stateColor = branch.isPrimary ? stateStyle.nodeStateColor : palette.muted;
    enzymeNodes.push(`<g class="node node-enzyme" data-step="2"${branch.isPrimary ? ' id="main-enzyme-node"' : ""}>
      <rect class="node-enzyme-bg" x="${column.x}" y="${enzymeTop}" width="${column.width}" height="${enzymeHeight}" rx="22" style="fill:${tone.bg};stroke:${tone.line}"${branch.isPrimary ? "" : ' stroke-dasharray="5 5"'}/>
      <text class="enzyme-kicker" x="${center}" y="${enzymeTop + 20}" text-anchor="middle" style="fill:${tone.ink}">${getBranchKicker(branch, data)}</text>
      <text class="enzyme-name" x="${center}" y="${enzymeTop + 50}" text-anchor="middle" style="fill:${tone.ink};font-size:${getBranchEnzymeFontSize(branch, true)}px">${buildEnzymeNameMarkup(branch, palette, tone)}</text>
      <text class="enzyme-state" x="${center}" y="${enzymeTop + 72}" text-anchor="middle" style="fill:${stateColor}">${escapeXml(nodeState)}</text>
    </g>`);

    const product = branch.product;
    const isActive = product.active.startsWith("有活性");
    const nameLines = wrapCompactProductName(product.name);
    const nameStartY = productTop + (twoLineLayout ? 46 : 54);
    const statusY = productTop + (twoLineLayout ? 96 : 88);
    const aliasY = nameStartY + (nameLines.length - 1) * 19 + 18;
    const status = product.activeShort || product.active.replace("，", " · ");
    const pillWidth = 126;
    const nameMarkup = nameLines.map((line, lineIndex) => (
      `<text class="product-name" x="${center}" y="${nameStartY + lineIndex * 19}" text-anchor="middle">${escapeXml(line)}</text>`
    )).join("");
    const statusMarkup = isActive
      ? `<rect x="${center - pillWidth / 2}" y="${statusY - 15}" width="${pillWidth}" height="22" rx="11" fill="${palette.activeLine}"/>
         <text class="status-pill-text" x="${center}" y="${statusY}" text-anchor="middle">${escapeXml(status)}</text>`
      : `<text class="product-status" x="${center}" y="${statusY}" text-anchor="middle">${escapeXml(status)}</text>`;

    productNodes.push(`<g class="node node-product${isActive ? " node-product-active" : ""}" data-step="3">
      <rect class="node-product-bg" x="${column.x}" y="${productTop}" width="${column.width}" height="${productHeight}" rx="16"/>
      ${isActive ? `<rect class="active-bar" x="${column.x + 1}" y="${productTop + 16}" width="4" height="${productHeight - 32}" rx="2"/>` : ""}
      <text class="product-code" x="${column.x + 14}" y="${productTop + 20}">${escapeXml(productLabel)}${index + 1}</text>
      <text class="product-via" x="${column.x + column.width - 14}" y="${productTop + 20}" text-anchor="end" style="fill:${tone.ink}">via ${escapeXml(branch.via)}</text>
      ${nameMarkup}
      ${product.alias ? `<text class="product-alias" x="${center}" y="${aliasY}" text-anchor="middle">（${escapeXml(product.alias)}）</text>` : ""}
      ${statusMarkup}
    </g>`);
  });

  const body = `
    <g class="flow">${dedupeEdges(edges).join("")}</g>
    <g class="node node-drug" data-step="1">
      <rect class="node-drug-bg" x="100" y="14" width="240" height="66" rx="17"/>
      <text class="drug-kicker" x="122" y="36">DRUG</text>
      <text class="drug-name" x="122" y="56">${escapeXml(data.name)}</text>
      <text class="drug-en" x="122" y="72">${escapeXml(drugMeta[data.name].en)}</text>
    </g>
    ${enzymeNodes.join("")}
    ${productNodes.join("")}
    <text class="state-meta state-meta-compact" data-step="3" x="422" y="${height - 8}" text-anchor="end">${escapeXml(stateLabel.toUpperCase())}</text>
  `;

  return { viewBox: `0 0 440 ${height}`, body };
}

function wrapCompactProductName(name) {
  if (name.length <= 10) return [name];
  if (name.includes("环氧化物")) {
    return [name.replace("环氧化物", ""), "环氧化物"];
  }
  const splitAt = Math.ceil(name.length / 2);
  return [name.slice(0, splitAt), name.slice(splitAt)];
}

function getDiagramPalette() {
  const rootStyles = getComputedStyle(document.documentElement);
  const read = (name, fallback) => rootStyles.getPropertyValue(name).trim() || fallback;
  const data = drugData[currentDrug];
  const tone = enzymeToneMap[data.mainEnzyme] || "c19";
  const enzymeTones = {
    c19: { bg: read("--c19-bg", "#f2e9ca"), line: read("--c19-line", "#b6a25e"), ink: read("--c19-ink", "#66582b") },
    c3a4: { bg: read("--c3a4-bg", "#e2edf1"), line: read("--c3a4-line", "#7f9daa"), ink: read("--c3a4-ink", "#335867") },
    c2c9: { bg: read("--c2c9-bg", "#eee8f3"), line: read("--c2c9-line", "#9a8baa"), ink: read("--c2c9-ink", "#4f3b62") },
    c2d6: { bg: read("--c2d6-bg", "#e7eee7"), line: read("--c2d6-line", "#6e8b74"), ink: read("--c2d6-ink", "#3d5a45") },
    c1a2: { bg: read("--c1a2-bg", "#e6edf0"), line: read("--c1a2-line", "#7e9aa6"), ink: read("--c1a2-ink", "#3c5661") },
    ugt: { bg: read("--ugt-bg", "#e9efe6"), line: read("--ugt-line", "#8aa07f"), ink: read("--ugt-ink", "#4a5f41") },
    nat: { bg: read("--nat-bg", "#f0ebe1"), line: read("--nat-line", "#a89672"), ink: read("--nat-ink", "#5f4e30") },
    tpmt: { bg: read("--tpmt-bg", "#efe8ee"), line: read("--tpmt-line", "#a88aa0"), ink: read("--tpmt-ink", "#5b3d55") },
    pgp: { bg: read("--pgp-bg", "#e6ecf1"), line: read("--pgp-line", "#7d93a8"), ink: read("--pgp-ink", "#364a5d") },
    oatp: { bg: read("--oatp-bg", "#ecefe9"), line: read("--oatp-line", "#8b9a86"), ink: read("--oatp-ink", "#465545") },
    ester: { bg: read("--ester-bg", "#f1ede6"), line: read("--ester-line", "#a89a80"), ink: read("--ester-ink", "#5a4e38") }
  };

  return {
    foreground: read("--site-fg", "#24312b"),
    surface: read("--site-surface", "#ffffff"),
    border: read("--site-border", "#e4e2dc"),
    muted: read("--site-muted", "#6b8578"),
    ink: read("--ink-soft", "#49554e"),
    danger: read("--danger", "#9b5948"),
    success: read("--success", "#55735c"),
    stageBg: "#f9fdfb",
    onDark: "#f8f5ec",
    onDarkMuted: "#bfc8bf",
    toneBg: read(`--${tone}-bg`, "#f2e9ca"),
    toneLine: read(`--${tone}-line`, "#b6a25e"),
    toneInk: read(`--${tone}-ink`, "#66582b"),
    enzymeTones,
    minorBg: "#f7f4ec",
    minorLine: "#b4aea1",
    edgeNeutral: read("--arrow-secondary", "#1565C0"),
    arrowMain: read("--arrow-color", "#E65100"),
    arrowSecondary: read("--arrow-secondary", "#1565C0"),
    arrowMinor: read("--arrow-minor", "#AD1457"),
    activeBg: "#f8e6d9",
    activeLine: "#c98663",
    activeInk: "#7a3c27",
    sansFont: read("--site-font", '"PingFang SC", "Microsoft YaHei", sans-serif'),
    monoFont: read("--font-mono", '"Cascadia Mono", Consolas, monospace')
  };
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildDiagramLabel() {
  const data = drugData[currentDrug];
  const config = stateConfig[currentState];
  const branches = data.products.map((product) => {
    const via = product.via || data.mainEnzyme;
    return `${via} 生成 ${product.name}（${product.active}）`;
  });
  const wording = PATHWAY_CATEGORY_WORDING[getPathwayCategory(data.mainEnzyme)] || PATHWAY_CATEGORY_WORDING.phase1;
  return `${data.name}代谢通路示意图：${wording.speech}${data.mainEnzyme}。分别展示：${branches.join("；")}。当前情景：${config.title}。`;
}

function showDiagramFallback() {
  lastRenderSucceeded = false;
  dom.diagramLoading.hidden = true;
  dom.diagramContainer.setAttribute("aria-busy", "false");
  dom.diagramContainer.innerHTML = "";
  dom.diagramFallback.hidden = false;
  dom.diagramFallbackText.textContent = "通路图生成失败，请刷新页面重试；左侧药物文字数据不受影响。";
  dom.exportButton.disabled = true;
  dom.diagramStage.classList.remove("is-redrawing");
}

function syncSelfTestControls() {
  dom.selfTestToggle.checked = selfTestEnabled;
  dom.selfTestTools.hidden = !selfTestEnabled;
  dom.selfTestTools.classList.toggle("is-revealed", answersRevealed);
  dom.revealButton.textContent = answersRevealed ? "重新遮罩" : "显示答案";
  dom.selfTestHint.textContent = answersRevealed
    ? "答案已恢复，可再次遮罩复习。"
    : "左侧文字答案已遮罩，通路图保持完整。";
  document.body.classList.toggle("is-self-test", selfTestEnabled && !answersRevealed);
}

function getCurrentSvg() {
  return dom.diagramContainer.querySelector("svg");
}

async function handleExport() {
  if (isExporting) return;

  if (!lastRenderSucceeded || !getCurrentSvg()) {
    showToast("通路图尚未绘制完成，请稍后重试。", true);
    return;
  }

  isExporting = true;
  dom.exportButton.disabled = true;
  dom.exportButton.classList.add("is-loading");
  dom.exportLabel.textContent = "生成中";

  try {
    await ensureHtmlToImage();
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    syncExportMetadata();
    await mountExportDiagram(false);
    await nextPaint();
    const dataUrl = await createCardDataUrl();

    triggerDownload(dataUrl, getExportFilename());
    showToast("知识卡已生成，PNG 正在下载。");
  } catch (error) {
    console.warn("首轮知识卡导出失败，尝试 Base64 SVG 兜底：", error);
    try {
      await mountExportDiagram(true);
      await nextPaint();
      const fallbackUrl = await createCardDataUrl();
      triggerDownload(fallbackUrl, getExportFilename());
      showToast("知识卡已生成，PNG 正在下载。");
    } catch (fallbackError) {
      console.error("知识卡导出失败：", fallbackError);
      showToast("导出图片失败，请刷新页面后重试。", true);
    }
  } finally {
    isExporting = false;
    dom.exportButton.classList.remove("is-loading");
    dom.exportLabel.textContent = "导出图片";
    dom.exportButton.disabled = !lastRenderSucceeded;
  }
}

function ensureHtmlToImage() {
  if (window.htmlToImage && typeof window.htmlToImage.toPng === "function") {
    return Promise.resolve(window.htmlToImage);
  }
  return Promise.reject(new Error("本地知识卡导出库未载入"));
}

async function mountExportDiagram(asBase64Image) {
  const wrapper = document.createElement("div");
  wrapper.innerHTML = buildPathwaySvg(false);
  const svg = wrapper.firstElementChild;
  if (!svg) {
    throw new Error("没有可导出的 SVG 通路图");
  }

  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  svg.setAttribute("width", "100%");
  svg.removeAttribute("height");
  svg.style.width = "100%";
  svg.style.maxWidth = "100%";
  svg.style.height = "auto";

  if (!asBase64Image) {
    dom.exportDiagram.replaceChildren(svg);
    return;
  }

  const serialized = new XMLSerializer().serializeToString(svg);
  const base64 = encodeBase64Utf8(serialized);
  const image = new Image();
  image.alt = buildDiagramLabel();
  image.src = `data:image/svg+xml;base64,${base64}`;
  image.style.width = "100%";
  image.style.height = "auto";
  dom.exportDiagram.replaceChildren(image);

  if (typeof image.decode === "function") {
    await image.decode();
  } else {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("Base64 SVG 图片解码失败"));
    });
  }
}

async function createCardDataUrl() {
  return window.htmlToImage.toPng(dom.exportCard, {
    cacheBust: true,
    pixelRatio: 2,
    backgroundColor: "#f7f3e9",
    skipFonts: true,
    style: {
      position: "static",
      left: "0px",
      top: "0px"
    }
  });
}

function encodeBase64Utf8(value) {
  const bytes = new TextEncoder().encode(value);
  const chunkSize = 0x8000;
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function getExportFilename() {
  const safeName = currentDrug.replace(/[\\/:*?"<>|]/g, "-");
  const stateName = stateConfig[currentState].exportLabel;
  return `StudyHack-药物代谢通路-${safeName}-${stateName}.png`;
}

function triggerDownload(dataUrl, filename) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function nextPaint() {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => window.requestAnimationFrame(resolve));
  });
}

function showToast(message, isError = false) {
  window.clearTimeout(toastTimer);
  dom.toast.textContent = message;
  dom.toast.classList.toggle("is-error", isError);
  dom.toast.hidden = false;
  toastTimer = window.setTimeout(() => {
    dom.toast.hidden = true;
  }, 3600);
}