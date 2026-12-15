'use strict';

/* 三个浏览型入口（按酶名 / 按药物类别 / 按角色）共用同一套关系数据，
 * 页面差异只在过滤与聚合方式；由 <body data-browse="enzyme|class|role"> 决定。 */

const browseMode = document.body.dataset.browse || "";
const BROWSE_CATEGORY_ORDER = ["phase1", "phase2", "transporter", "other"];

const browseRefreshButton = document.getElementById("refresh-button");
if (browseRefreshButton) {
  browseRefreshButton.addEventListener("click", () => window.location.reload());
}

function createBrowseNode(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

/* 面包屑末级：跟随当前节点 / 类别 / 角色 */
function setCrumbCurrent(text) {
  const cc = document.getElementById("crumb-current");
  if (cc && text) cc.textContent = text;
}

function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function syncUrl(params) {
  const url = new URL(window.location.href);
  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  });
  window.history.replaceState(null, "", `${url.pathname}${url.search}`);
}

function hasDrugView(name) {
  return Object.prototype.hasOwnProperty.call(drugData, name);
}

function sortByMetaIndex(names) {
  return names.slice().sort((a, b) => Number(drugMeta[a].index) - Number(drugMeta[b].index));
}

function getShortRole(name) {
  return drugTeaching[name] ? drugTeaching[name].shortRole : "";
}

/* 角色标签与关系徽章文案相同时不再重复：避免「底物 底物」「抑制剂 抑制剂」连排 */
function shouldShowShortRole(shortRole, relation) {
  if (!shortRole) return false;
  const relationLabel = relationMeta[relation] ? relationMeta[relation].label : "";
  return shortRole.trim() !== relationLabel;
}

function getNodeInfo(nodeId) {
  return pathwayNodes[nodeId] || { id: nodeId, label: nodeId, tone: "neutral", category: "other", order: 99 };
}

function buildRelationBadges(rel, groupRelation) {
  /* 分组标题已经写明关系类型时（底物列表里每条再挂「底物」）不再重复，
     只保留强度 / 步骤 / 机制这类真正有补充信息的徽章 */
  const badges = [];
  if (rel.relation !== groupRelation) {
    badges.push(createBrowseNode("span", `relation-badge is-${rel.relation}`, relationMeta[rel.relation].label));
  }
  if (rel.strength) {
    badges.push(createBrowseNode("span", `strength-badge is-${rel.strength}`, `${strengthMeta[rel.strength].label}档`));
  }
  if (rel.step) badges.push(createBrowseNode("span", "step-badge", `步骤 ${rel.step}`));
  if (rel.mechanism) badges.push(createBrowseNode("span", "mechanism-badge", rel.mechanism));
  if (rel.also_affects_CYP3A4) badges.push(createBrowseNode("span", "dual-badge", "同时影响 CYP3A4"));
  return badges;
}

function buildRelationFacts(rel) {
  const facts = [];
  if (rel.phenotype_sensitivity) facts.push(`表型敏感度：${rel.phenotype_sensitivity}`);
  if (rel.phenotype_relevance) facts.push(`表型关联：${rel.phenotype_relevance}`);
  if (rel.evidence_or) facts.push(`证据：${rel.evidence_or}`);
  if (rel.effect_size) facts.push(`效应：${rel.effect_size}`);
  if (rel.genotype_risk_magnitude) facts.push(`基因型风险量级：${rel.genotype_risk_magnitude}`);
  if (rel.exposure_increase_mechanism) facts.push(`暴露升高机制：${rel.exposure_increase_mechanism}`);
  return facts;
}

function buildRelationCard(rel, groupRelation) {
  const card = createBrowseNode("a", "browse-drug");
  /* 徽章去重后已没有 relation-badge 可挂，左侧色条改由 data-relation 决定 */
  card.dataset.relation = rel.relation;
  card.href = `result.html?drug=${encodeURIComponent(rel.drug)}`;
  card.setAttribute("aria-label", `查看${rel.drug}的处置通路`);

  const top = createBrowseNode("div", "browse-drug-top");
  top.append(createBrowseNode("strong", null, rel.drug), ...buildRelationBadges(rel, groupRelation));
  const shortRole = getShortRole(rel.drug);
  if (shouldShowShortRole(shortRole, rel.relation)) top.append(createBrowseNode("span", "browse-drug-role", shortRole));
  card.append(top);

  const facts = buildRelationFacts(rel);
  if (facts.length) card.append(createBrowseNode("p", "browse-drug-note", facts.join("；")));
  if (rel.note) card.append(createBrowseNode("p", "browse-drug-note", rel.note));

  if (Array.isArray(rel.alt) && rel.alt.length) {
    const altText = rel.alt
      .map((entry) => `${entry.source}：${entry.strength ? `${strengthMeta[entry.strength].label}档` : "未分级"}`)
      .join("；");
    card.append(createBrowseNode("p", "browse-drug-meta", `其他来源分级（保留不合并）：${altText}`));
  }

  /* 来源与 FDA 合成一行：.browse-drug-meta 是 flex 容器，两个 span 之间由 gap 分开
     （不能直接塞多个文本节点，每个文本节点都会变成独立的 flex 项） */
  const metaLine = createBrowseNode("p", "browse-drug-meta");
  metaLine.append(createBrowseNode(
    "span",
    null,
    `来源：${rel.source}${rel.source_id ? ` ${rel.source_id}` : ""} · 更新 ${rel.updated_at}`
  ));

  const fda = getFdaEvidence(rel);
  if (fda) {
    // fdaSources 的短名本身已经带「FDA」前缀，这里不再手动加，否则出现「FDA：FDA 标签原文」
    const fdaLine = createBrowseNode("span");
    if (fda.url) {
      const fdaLink = createBrowseNode("a", null, fda.short);
      fdaLink.href = fda.url;
      fdaLink.target = "_blank";
      fdaLink.rel = "noopener noreferrer";
      fdaLine.append(fdaLink);
    } else {
      fdaLine.append(document.createTextNode(fda.short));
    }
    if (fda.section) fdaLine.append(document.createTextNode(` ${fda.section}`));
    metaLine.append(fdaLine);
  }

  card.append(metaLine);

  return card;
}

function buildDrugListBlock(title, list, emptyText, groupRelation) {
  const block = createBrowseNode("section", "browse-block");
  const heading = createBrowseNode("h3", null, title);
  heading.append(createBrowseNode("span", "browse-block-count", `${list.length} 药`));
  block.append(heading);

  if (!list.length) {
    block.append(createBrowseNode("p", "browse-empty", emptyText));
    return block;
  }

  const listNode = createBrowseNode("div", "browse-drug-list");
  listNode.append(...list.map((rel) => buildRelationCard(rel, groupRelation)));
  block.append(listNode);
  return block;
}

function buildStrengthBlock(title, list, emptyText, groupRelation) {
  const block = createBrowseNode("section", "browse-block");
  const heading = createBrowseNode("h3", null, title);
  heading.append(createBrowseNode("span", "browse-block-count", `${list.length} 药`));
  block.append(heading);

  if (!list.length) {
    block.append(createBrowseNode("p", "browse-empty", emptyText));
    return block;
  }

  ["strong", "moderate", "weak"].forEach((strength) => {
    const group = list.filter((rel) => rel.strength === strength);
    if (!group.length) return;
    block.append(buildGroup(`${strengthMeta[strength].label}档 · ${group.length} 药`, group, groupRelation));
  });

  const ungraded = list.filter((rel) => !rel.strength);
  if (ungraded.length) {
    block.append(buildGroup(`未分级 · ${ungraded.length} 药`, ungraded, groupRelation));
  }

  return block;
}

function buildGroup(label, list, groupRelation) {
  const group = createBrowseNode("div", "browse-strength-group");
  group.append(createBrowseNode("p", "browse-strength-label", label));
  const listNode = createBrowseNode("div", "browse-drug-list");
  listNode.append(...list.map((rel) => buildRelationCard(rel, groupRelation)));
  group.append(listNode);
  return group;
}

function buildModulatorBlock(list) {
  const block = createBrowseNode("section", "browse-block");
  const heading = createBrowseNode("h3", null, "调节剂（抑制 / 诱导）");
  heading.append(createBrowseNode("span", "browse-block-count", `${list.length} 药`));
  block.append(heading);

  if (!list.length) {
    block.append(createBrowseNode("p", "browse-empty", "本节点暂无已收录的调节剂。"));
    return block;
  }

  const dual = list.filter((rel) => rel.also_affects_CYP3A4);
  const single = list.filter((rel) => !rel.also_affects_CYP3A4);
  if (dual.length) block.append(buildGroup(`同时影响 CYP3A4 的双重调节剂 · ${dual.length} 药`, dual));
  if (single.length) block.append(buildGroup(`仅作用于本节点 · ${single.length} 药`, single));
  return block;
}

function renderNodePanel(nodeId) {
  const panel = document.getElementById("browse-panel");
  if (!panel) return;

  const node = getNodeInfo(nodeId);
  const relations = getRelationsOfNode(nodeId).filter((rel) => hasDrugView(rel.drug));
  const substrates = relations.filter((rel) => rel.relation === "substrate");
  const inhibitors = relations.filter((rel) => rel.relation === "inhibitor");
  const inducers = relations.filter((rel) => rel.relation === "inducer");

  const head = createBrowseNode("div", "browse-panel-head");
  head.append(
    createBrowseNode("p", "kicker", `通路节点 / ${nodeCategoryMeta[node.category].short}`),
    createBrowseNode("h2", null, node.label),
    createBrowseNode("p", null, node.blurb),
    createBrowseNode("p", "browse-grade-note", node.gradeNote)
  );

  const blocks = [head, buildDrugListBlock("底物", substrates, "本节点暂无已收录的底物。", "substrate")];

  if (node.category === "phase1") {
    blocks.push(buildStrengthBlock("抑制剂", inhibitors, "本节点暂无已收录的抑制剂。", "inhibitor"));
    blocks.push(buildStrengthBlock("诱导剂", inducers, "本节点暂无已收录的诱导剂。", "inducer"));
  } else {
    blocks.push(buildModulatorBlock([...inhibitors, ...inducers]));
  }

  blocks.push(createBrowseNode(
    "p",
    "browse-source-note",
    "每条关系均保留来源与更新日期；不同来源对同一关系的分级不一致时并列保留，不强行合并。点击药名可查看该药的完整处置通路。"
  ));

  panel.replaceChildren(...blocks);
}

function renderEnzymePage() {
  const tabsHost = document.getElementById("browse-tabs");
  const nodesHost = document.getElementById("browse-nodes");
  if (!tabsHost || !nodesHost) return;

  const requestedNode = getQueryParam("node");
  let activeNode = pathwayNodes[requestedNode] ? requestedNode : pathwayNodeOrder[0];
  let activeCategory = getNodeInfo(activeNode).category;

  function renderTabs() {
    tabsHost.replaceChildren(...BROWSE_CATEGORY_ORDER.map((category) => {
      const button = createBrowseNode(
        "button",
        `browse-tab${category === activeCategory ? " is-active" : ""}`,
        nodeCategoryMeta[category].label
      );
      button.type = "button";
      button.setAttribute("aria-pressed", String(category === activeCategory));
      button.addEventListener("click", () => {
        const first = pathwayNodeOrder.find((id) => pathwayNodes[id].category === category);
        if (first) selectNode(first);
      });
      return button;
    }));
  }

  function renderNodes() {
    const ids = pathwayNodeOrder.filter((id) => pathwayNodes[id].category === activeCategory);
    nodesHost.replaceChildren(...ids.map((id) => {
      const node = pathwayNodes[id];
      const relations = getRelationsOfNode(id).filter((rel) => hasDrugView(rel.drug));
      const count = (type) => relations.filter((rel) => rel.relation === type).length;

      const button = createBrowseNode("button", `browse-node-button ${node.tone}${id === activeNode ? " is-active" : ""}`);
      button.classList.add(`tone-${pathwayNodes[id].tone}`);
      button.type = "button";
      button.setAttribute("aria-pressed", String(id === activeNode));
      /* 一行「19 底物 · 5 抑制 · 4 诱导」拆成三个带关系语义的 pill；
         按钮里不能放 div，故用 span 承载 display:flex */
      const stats = createBrowseNode("span", "node-stats");
      [["substrate", "底物"], ["inhibitor", "抑制"], ["inducer", "诱导"]].forEach(([type, label]) => {
        const pill = createBrowseNode("span", `ns is-${type}`);
        pill.append(createBrowseNode("b", null, String(count(type))), document.createTextNode(label));
        stats.append(pill);
      });
      button.append(createBrowseNode("span", null, node.label), stats);
      button.addEventListener("click", () => selectNode(id));
      return button;
    }));
  }

  function selectNode(id) {
    activeNode = id;
    activeCategory = getNodeInfo(id).category;
    renderTabs();
    renderNodes();
    renderNodePanel(id);
    setCrumbCurrent(getNodeInfo(id).label);
    syncUrl({ node: id });
  }

  selectNode(activeNode);
}

function buildComparisonTable(drugs) {
  const shell = createBrowseNode("div", "browse-table-shell");
  const table = createBrowseNode("table", "browse-table");
  table.append(createBrowseNode("caption", "sr-only", "药物对比表：药物名、关键酶关系、角色标签、临床提示"));

  const head = createBrowseNode("thead");
  const headRow = createBrowseNode("tr");
  ["药物名", "关键酶关系", "角色标签", "一句话临床提示"].forEach((label) => {
    const cell = createBrowseNode("th", null, label);
    cell.scope = "col";
    headRow.append(cell);
  });
  head.append(headRow);

  const body = createBrowseNode("tbody");
  drugs.forEach((drug) => {
    const entity = drugEntities[drug];
    const row = createBrowseNode("tr");

    const nameCell = createBrowseNode("td");
    const link = createBrowseNode("a", null, drug);
    link.href = `result.html?drug=${encodeURIComponent(drug)}`;
    nameCell.append(link);

    const relationCell = createBrowseNode("td");
    relationCell.dataset.label = "关键酶关系";
    const relationRow = createBrowseNode("div", "browse-chip-row");
    getRelationsOfDrug(drug).forEach((rel) => {
      const node = getNodeInfo(rel.node);
      const parts = [node.id, relationMeta[rel.relation].label];
      if (rel.strength) parts.push(`（${strengthMeta[rel.strength].label}）`);
      if (rel.mechanism) parts.push(`· ${rel.mechanism}`);
      relationRow.append(createBrowseNode("span", `browse-table-tag ${node.tone}`, parts.join(" ")));
    });
    relationCell.append(relationRow);

    const roleCell = createBrowseNode("td");
    roleCell.dataset.label = "角色标签";
    const roleRow = createBrowseNode("div", "browse-chip-row");
    getRolesOfDrug(drug).forEach((role) => {
      roleRow.append(createBrowseNode("span", "browse-table-tag", role));
    });
    roleCell.append(roleRow);

    const pointCell = createBrowseNode("td", null, entity ? entity.clinical_point : "");
    pointCell.dataset.label = "临床提示";

    row.append(nameCell, relationCell, roleCell, pointCell);
    body.append(row);
  });

  table.append(head, body);
  shell.append(table);
  return shell;
}

function renderClassPage() {
  const host = document.getElementById("browse-classes");
  const panel = document.getElementById("browse-panel");
  if (!host || !panel) return;

  const classNames = Object.keys(drugClasses).sort((a, b) => drugClasses[a].order - drugClasses[b].order);
  const requested = getQueryParam("class");
  let active = drugClasses[requested] ? requested : classNames[0];

  function getDrugs(name) {
    return sortByMetaIndex(getDrugsOfClass(name).filter(hasDrugView));
  }

  function renderButtons() {
    host.replaceChildren(...classNames.map((name) => {
      const button = createBrowseNode("button", `browse-node-button${name === active ? " is-active" : ""}`);
      button.type = "button";
      button.setAttribute("aria-pressed", String(name === active));
      button.append(
        createBrowseNode("span", null, name),
        createBrowseNode("small", null, `${getDrugs(name).length} 药${drugClasses[name].featured ? " · 代表类别" : ""}`)
      );
      button.addEventListener("click", () => select(name));
      return button;
    }));
  }

  function renderPanel() {
    const meta = drugClasses[active];
    const drugs = getDrugs(active);

    const head = createBrowseNode("div", "browse-panel-head");
    head.append(
      createBrowseNode("p", "kicker", "药物类别"),
      createBrowseNode("h2", null, active),
      createBrowseNode("p", null, meta.blurb)
    );

    const blocks = [head];
    if (meta.heterogeneity) {
      blocks.push(createBrowseNode("p", "browse-heterogeneity", `类别内差异：${meta.heterogeneity}`));
    }
    blocks.push(buildComparisonTable(drugs));
    blocks.push(createBrowseNode(
      "p",
      "browse-source-note",
      "关键酶关系取自统一关系数据（含强度与溯源）；同一类别内部的药动学差异正是这一入口的价值所在。"
    ));

    panel.replaceChildren(...blocks);
  }

  function select(name) {
    active = name;
    renderButtons();
    renderPanel();
    setCrumbCurrent(name);
    syncUrl({ class: name });
  }

  select(active);
}

function buildRoleContextLines(role, drug) {
  const entity = drugEntities[drug];
  const lines = [];

  if (role === "前药") {
    lines.push(`活化：${entity.activation_note || getNodeLabel(entity.activation_enzyme)}`);
    const enzyme = entity.activation_enzyme;
    if (enzyme && pathwayNodes[enzyme]) {
      const modulators = getRelationsOfNode(enzyme).filter((rel) => rel.relation !== "substrate");
      if (modulators.length) {
        lines.push(`活化节点 ${enzyme} 存在已收录的抑制剂 / 诱导剂：抑制可能降低活化，诱导可能增加活化或毒性。`);
      }
    }
  }

  if (role === "多步活化前药") {
    getActivationChain(drug)
      .filter((step) => step.step >= 1)
      .forEach((step) => {
        const contributions = step.contributions
          .map((entry) => `${entry.node}${typeof entry.contribution === "number" ? ` ${entry.contribution}%` : ""}`)
          .join("、");
        lines.push(`步骤 ${step.step}：${step.from} → ${getMetaboliteInfo(step.to).name}（${step.effect}）· ${contributions}`);
      });
  }

  if (role === "强抑制剂") {
    getStrongInhibitorRelations()
      .filter((rel) => rel.drug === drug)
      .forEach((rel) => {
        lines.push(`强抑制 ${getNodeLabel(rel.node)}${rel.note ? `：${rel.note}` : ""}`);
      });
  }

  if (role === "治疗窗窄") {
    lines.push(`消除途径：${entity.elimination}`);
    lines.push(`是否为 CYP3A4 底物：${entity.cyp3a4_substrate ? "是" : "否"}`);
    if (entity.nti_note) lines.push(entity.nti_note);
  }

  if (role === "表型依赖型毒性") {
    getRelationsOfDrug(drug).forEach((rel) => {
      const facts = buildRelationFacts(rel);
      if (facts.length) lines.push(`${getNodeLabel(rel.node)}：${facts.join("；")}`);
    });
  }

  return lines;
}

function renderRolePage() {
  const host = document.getElementById("browse-roles");
  const panel = document.getElementById("browse-panel");
  if (!host || !panel) return;

  const roleNames = Object.keys(drugRoles).sort((a, b) => drugRoles[a].order - drugRoles[b].order);
  const requested = getQueryParam("role");
  let active = drugRoles[requested] ? requested : roleNames[0];

  function getDrugs(name) {
    return sortByMetaIndex(getDrugsOfRole(name).filter(hasDrugView));
  }

  function renderButtons() {
    host.replaceChildren(...roleNames.map((name) => {
      const button = createBrowseNode("button", `browse-node-button${name === active ? " is-active" : ""}`);
      button.type = "button";
      button.setAttribute("aria-pressed", String(name === active));
      button.append(
        createBrowseNode("span", null, name),
        createBrowseNode("small", null, `${getDrugs(name).length} 药`)
      );
      button.addEventListener("click", () => select(name));
      return button;
    }));
  }

  function renderPanel() {
    const meta = drugRoles[active];
    const drugs = getDrugs(active);

    const head = createBrowseNode("div", "browse-panel-head");
    head.append(
      createBrowseNode("p", "kicker", "角色标签"),
      createBrowseNode("h2", null, active),
      createBrowseNode("p", null, meta.blurb),
      createBrowseNode("p", "browse-grade-note", `判定规则：${meta.derived}`)
    );

    const context = createBrowseNode("section", "browse-block");
    const contextHeading = createBrowseNode("h3", null, "这个角色为什么在相互作用里重要");
    contextHeading.append(createBrowseNode("span", "browse-block-count", `${drugs.length} 药`));
    context.append(contextHeading);

    const list = createBrowseNode("div", "browse-drug-list");
    drugs.forEach((drug) => {
      const card = createBrowseNode("div", "browse-drug");
      const top = createBrowseNode("div", "browse-drug-top");
      top.append(createBrowseNode("strong", null, drug));
      const shortRole = getShortRole(drug);
      if (shortRole) top.append(createBrowseNode("span", "browse-drug-role", shortRole));
      card.append(top);

      const lines = buildRoleContextLines(active, drug);
      if (lines.length) {
        card.append(createBrowseNode("p", "browse-drug-note", lines.join("；")));
      }
      list.append(card);
    });
    context.append(list);

    panel.replaceChildren(
      head,
      buildComparisonTable(drugs),
      context,
      createBrowseNode(
        "p",
        "browse-source-note",
        "角色标签尽量从关系数据派生（前药、强抑制剂、治疗窗窄），只有无法派生的语义才人工标注。"
      )
    );
  }

  function select(name) {
    active = name;
    renderButtons();
    renderPanel();
    setCrumbCurrent(name);
    syncUrl({ role: name });
  }

  select(active);
}

document.querySelectorAll("[data-drug-total]").forEach((el) => {
  el.textContent = Object.keys(drugData).length;
});

if (browseMode === "enzyme") renderEnzymePage();
if (browseMode === "class") renderClassPage();
if (browseMode === "role") renderRolePage();
