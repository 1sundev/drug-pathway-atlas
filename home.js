'use strict';

const homeForm = document.getElementById("search-form");
const homeInput = document.getElementById("drug-search");
const homeError = document.getElementById("search-error");
const homeInputShell = document.querySelector(".input-shell");
const homeLiveStatus = document.getElementById("live-status");
const refreshButton = document.getElementById("refresh-button");
const searchResults = document.getElementById("search-results");
const searchResultsTitle = document.getElementById("search-results-title");
const searchResultsList = document.getElementById("search-results-list");
const drugIndexGrid = document.getElementById("drug-index-grid");
const drugOrder = Object.keys(drugData);
const nodeSortOrder = ["CYP2C9", "CYP2C19", "CYP3A4", "CYP2D6", "CYP1A2", "UGT1A1", "NAT2", "TPMT/NUDT15", "P-gp", "OATP1B1", "羧酸酯酶"];
const enzymeOrder = ["CYP2C9", "CYP2C19", "CYP3A4", "CYP2D6", "CYP1A2"];

function getNodeSortIndex(enzyme) {
  const index = nodeSortOrder.indexOf(enzyme);
  return index === -1 ? nodeSortOrder.length : index;
}

function sortDrugNames() {
  return Object.keys(drugData).sort((a, b) => {
    const ea = getNodeSortIndex(drugData[a].mainEnzyme);
    const eb = getNodeSortIndex(drugData[b].mainEnzyme);
    if (ea !== eb) return ea - eb;
    return Number(drugMeta[a].index) - Number(drugMeta[b].index);
  });
}

function normalizeDrugQuery(value) {
  return value
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\s·•・\-_—–(),，（）()[\]{}<>《》【】/\\]+/g, "");
}

function getDrugSearchTerms(name) {
  const meta = drugMeta[name];
  return [name, meta.en, ...(meta.aliases || [])]
    .map(normalizeDrugQuery)
    .filter(Boolean);
}

function findExactDrug(query) {
  return drugOrder.find((name) => getDrugSearchTerms(name).includes(query));
}

function findFuzzyDrugs(query) {
  if (query.length < 2) {
    return [];
  }

  return drugOrder
    .map((name) => {
      const score = Math.min(...getDrugSearchTerms(name).map((term) => {
        if (term.startsWith(query)) {
          return 0;
        }
        if (term.includes(query)) {
          return 1;
        }
        if (query.includes(term) && term.length >= 2) {
          return 2;
        }
        return Number.POSITIVE_INFINITY;
      }));
      return { name, score };
    })
    .filter((entry) => Number.isFinite(entry.score))
    .sort((a, b) => a.score - b.score || drugOrder.indexOf(a.name) - drugOrder.indexOf(b.name))
    .map((entry) => entry.name);
}

function renderDrugIndex() {
  if (!drugIndexGrid) return;
  sortDrugNames().forEach((name) => {
    const meta = drugMeta[name] || {};
    const data = drugData[name];
    const teaching = drugTeaching[name] || {};
    const link = document.createElement("a");
    link.className = `drug-index-card ${meta.tone || "c19"}`;
    link.href = `result.html?drug=${encodeURIComponent(name)}`;
    link.innerHTML = `
      <span class="drug-index-no">${meta.index || ""}</span>
      <span class="drug-index-name">${name}</span>
      <span class="drug-index-meta">
        <i class="drug-index-dot" style="background: var(--${meta.tone || "c19"})"></i>
        ${data.mainEnzyme} · ${teaching.shortRole || ""}
      </span>
    `;
    drugIndexGrid.appendChild(link);
  });
}

function renderNodeLegend() {
  const legend = document.getElementById("drug-index-legend");
  if (!legend || typeof pathwayNodes === "undefined") return;

  legend.replaceChildren(...pathwayNodeOrder.map((id) => {
    const node = pathwayNodes[id];
    const item = document.createElement("span");
    const dot = document.createElement("i");
    dot.style.background = `var(--${node.tone})`;
    item.append(dot, document.createTextNode(node.id));
    return item;
  }));
}

function renderClinicalTiers() {
  const grid = document.getElementById("clinical-tier-grid");
  if (!grid) return;

  const tierOrder = ["firstLine", "notFirstChoice", "restricted"];
  const tierClass = {
    firstLine: "first-line",
    notFirstChoice: "not-first-choice",
    restricted: "restricted"
  };

  grid.replaceChildren(...tierOrder.map((tier, index) => {
    const article = document.createElement("article");
    article.className = `clinical-tier ${tierClass[tier]}`;

    const head = document.createElement("div");
    head.className = "clinical-tier-head";
    const number = document.createElement("span");
    number.textContent = String(index + 1).padStart(2, "0");
    const title = document.createElement("h3");
    title.textContent = clinicalStatusMeta[tier].label;
    head.append(number, title);

    const list = document.createElement("ul");
    sortDrugNames()
      .filter((name) => drugClinicalStatus[name] && drugClinicalStatus[name].tier === tier)
      .forEach((name) => {
        const item = document.createElement("li");
        const strong = document.createElement("strong");
        strong.textContent = name;
        const note = document.createElement("span");
        note.textContent = drugClinicalStatus[name].note;
        item.append(strong, note);
        list.append(item);
      });

    article.append(head, list);
    return article;
  }));
}

function clearSearchResults() {
  searchResults.hidden = true;
  searchResultsList.replaceChildren();
  searchResultsTitle.textContent = "";
  homeInput.removeAttribute("aria-expanded");
}

function showHomeError() {
  homeError.hidden = false;
  homeForm.classList.add("has-error");
  homeInputShell.classList.add("has-error");
  homeInput.setAttribute("aria-invalid", "true");
  homeInput.setAttribute("aria-expanded", "false");
  clearSearchResults();
  if (homeLiveStatus) {
    homeLiveStatus.textContent = homeError.textContent;
  }
  homeInput.focus();
}

function clearHomeError() {
  homeError.hidden = true;
  homeForm.classList.remove("has-error");
  homeInputShell.classList.remove("has-error");
  homeInput.removeAttribute("aria-invalid");
}

function showDrugChoices(names) {
  clearHomeError();
  searchResultsTitle.textContent = `找到 ${names.length} 个匹配药物，请选择：`;
  const choices = names.map((name) => {
    const data = drugData[name];
    const meta = drugMeta[name];
    const teaching = drugTeaching[name];
    const link = document.createElement("a");
    link.className = `search-result ${enzymeToneMap[data.mainEnzyme]}`;
    link.href = `result.html?drug=${encodeURIComponent(name)}`;

    const copy = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = data.name;
    const detail = document.createElement("small");
    detail.textContent = `${meta.en} · ${teaching.shortRole}`;
    copy.append(title, detail);
    link.append(copy, document.createElement("span"));
    return link;
  });
  searchResultsList.replaceChildren(...choices);
  searchResults.hidden = false;
  homeInput.setAttribute("aria-expanded", "true");
  if (homeLiveStatus) {
    homeLiveStatus.textContent = searchResultsTitle.textContent;
  }
}

homeError.textContent = "暂未收录该药物";
homeInput.setAttribute("aria-controls", "search-results");
renderDrugIndex();
renderNodeLegend();
renderClinicalTiers();

document.querySelectorAll("[data-drug-total]").forEach((el) => {
  el.textContent = Object.keys(drugData).length;
});

const nonFirstLineDrugs = sortDrugNames()
  .filter((name) => drugClinicalStatus[name] && drugClinicalStatus[name].tier !== "firstLine");
document.getElementById("selection-model-note").textContent =
  `${nonFirstLineDrugs.join("、")}临床已非首选或已限用，但作为酶学教学模型更典型、机制更干净。`;

const focusSearchCard = document.querySelector("[data-focus-search]");
if (focusSearchCard) {
  focusSearchCard.addEventListener("click", (event) => {
    event.preventDefault();
    homeInput.scrollIntoView({ behavior: "smooth", block: "center" });
    homeInput.focus();
  });
}

homeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = normalizeDrugQuery(homeInput.value);
  const exact = query ? findExactDrug(query) : null;

  if (exact) {
    clearSearchResults();
    clearHomeError();
    window.location.href = `result.html?drug=${encodeURIComponent(exact)}`;
    return;
  }

  const matches = query ? findFuzzyDrugs(query) : [];
  if (matches.length === 1) {
    clearSearchResults();
    clearHomeError();
    window.location.href = `result.html?drug=${encodeURIComponent(matches[0])}`;
    return;
  }

  if (matches.length > 1) {
    showDrugChoices(matches);
    return;
  }

  showHomeError();
});

homeInput.addEventListener("input", () => {
  clearHomeError();
  clearSearchResults();
});

refreshButton.addEventListener("click", () => window.location.reload());

function createDepthText(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function renderMetabolismDepth() {
  Object.entries(metabolismDepth).forEach(([layer, cases]) => {
    const cards = cases.map((entry) => {
      const card = document.createElement("article");
      card.className = "depth-card";
      card.append(createDepthText("p", entry.label, "depth-label"), createDepthText("h3", entry.title));
      const chain = document.createElement("ol");
      chain.className = "depth-chain";
      entry.steps.forEach((step) => {
        const item = document.createElement("li");
        if (step.via) item.append(createDepthText("span", `↓ ${step.via}`, "depth-reaction"));
        item.append(createDepthText("strong", step.name, "depth-molecule"));
        chain.append(item);
      });
      card.append(chain);
      entry.branches.forEach((text) => card.append(createDepthText("p", text, "depth-branch")));
      const notes = document.createElement("ul");
      notes.className = "depth-notes";
      entry.notes.forEach((text) => notes.append(createDepthText("li", text)));
      card.append(notes, createDepthText("p", entry.takeaway, "depth-takeaway"));
      const links = document.createElement("div");
      links.className = "depth-drug-links";
      entry.drugs.forEach((name) => {
        const link = createDepthText("a", `查看${name}原有案例 →`);
        link.href = `result.html?drug=${encodeURIComponent(name)}`;
        links.append(link);
      });
      card.append(links);
      return card;
    });
    document.querySelector(`[data-depth-cards="${layer}"]`).replaceChildren(...cards);
  });
  document.querySelectorAll("[data-depth-layer]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-depth-layer]").forEach((control) => {
        const active = control === button;
        control.setAttribute("aria-pressed", String(active));
        document.getElementById(control.getAttribute("aria-controls")).hidden = !active;
      });
      homeLiveStatus.textContent = `已切换到${button.textContent}，显示 ${metabolismDepth[button.dataset.depthLayer].length} 个纵深示例。`;
    });
  });
}

renderMetabolismDepth();

/* 四个入口已改为链接跳转（drugs.html / enzyme.html / class.html / role.html），
   首页不再有 [data-mode] 切换按钮与 [data-mode-panel] 面板，
   原「检索方式切换」整段渲染逻辑随之移除，表单恒为可见的药名搜索。 */

/* 「深入了解」目录与页内锚点：目标藏在折叠里时先展开，否则点了没反应
   （尤其 #metabolism-depth / #case-import 这两个 header 导航项，
   它们指向的 section 在收起状态下是 display:none，浏览器无法滚动过去） */
function revealFoldAncestors(target) {
  for (let node = target; node && node !== document.body; node = node.parentElement) {
    if (node.tagName === "DETAILS") node.open = true;
  }
}

function revealFoldForHash(hash) {
  if (!hash || hash.length < 2) return;
  let target = null;
  try {
    target = document.querySelector(hash);
  } catch (error) {
    return;
  }
  revealFoldAncestors(target);
}

document.querySelectorAll('.fold-index a[href^="#"], .header-nav-link[href^="#"]').forEach((link) => {
  link.addEventListener("click", () => revealFoldForHash(link.getAttribute("href")));
});

window.addEventListener("hashchange", () => revealFoldForHash(window.location.hash));
revealFoldForHash(window.location.hash);
