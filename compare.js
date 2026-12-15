'use strict';

const compareGroupOrder = [
  { enzyme: "CYP2C9", tone: "c2c9", cue: "底物 + 抑制剂" },
  { enzyme: "CYP2C19", tone: "c19", cue: "同酶三角色：底物 / 前药 / 抑制剂", longCue: true },
  { enzyme: "CYP3A4", tone: "c3a4", cue: "两个底物 + 强抑制剂 + 强诱导剂", longCue: true },
  { enzyme: "CYP2D6", tone: "c2d6", cue: "前药 · 基因多态性" },
  { enzyme: "CYP1A2", tone: "c1a2", cue: "治疗窗" },
  { enzyme: "UGT1A1", tone: "ugt", cue: "II相 · 基因剂量效应", longCue: true },
  { enzyme: "NAT2", tone: "nat", cue: "乙酰化表型" },
  { enzyme: "TPMT/NUDT15", tone: "tpmt", cue: "联合表型 · 必须成对", longCue: true },
  { enzyme: "P-gp", tone: "pgp", cue: "外排转运体" },
  { enzyme: "OATP1B1", tone: "oatp", cue: "肝摄取转运体" }
];
const compareGroups = document.getElementById("compare-groups");
const interactionTableShell = document.getElementById("interaction-table-shell");
const interactionCount = document.getElementById("interaction-count");
const scenarioList = document.getElementById("scenario-list");
const scenarioDetail = document.getElementById("scenario-detail");
const refreshButton = document.getElementById("refresh-button");

refreshButton.addEventListener("click", () => window.location.reload());

function buildNode(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

function getPerpetrator(scenario) {
  return scenario.inhibitor || scenario.inducer;
}

function getInteractionRows() {
  const scenarioRows = Object.values(interactionScenarios).map((scenario) => ({
    key: scenario.scenario_id,
    tone: scenario.tone,
    perpetrator: getPerpetrator(scenario),
    substrate: scenario.substrate,
    enzyme: scenario.enzyme,
    mechanism: scenario.interaction_result,
    outcome: scenario.outcome
  }));
  const warfarinInduction = drugTeaching["华法林"].chains.induced;
  scenarioRows.push({
    key: "warfarin-carbamazepine",
    tone: "c2c9",
    perpetrator: { name: "卡马西平", label: "诱导剂" },
    substrate: { name: "华法林", label: "底物" },
    enzyme: "CYP2C9",
    mechanism: `${warfarinInduction[0]}，${warfarinInduction[1]}`,
    outcome: warfarinInduction[3]
  });
  return scenarioRows;
}

function buildInteractionDrugCell(person, label, tone) {
  const cell = buildNode("td", "interaction-drug-cell");
  cell.dataset.label = label;
  const link = buildNode("a", "interaction-drug-link");
  link.href = `result.html?drug=${encodeURIComponent(person.name)}`;
  link.append(
    buildNode("strong", null, person.name),
    buildNode("span", "interaction-role", person.label)
  );
  cell.append(link);
  cell.className = `${cell.className} ${tone}`;
  return cell;
}

function buildInteractionRow(row) {
  const tableRow = buildNode("tr", `interaction-row ${row.tone}`);
  const mechanismCell = buildNode("td", "interaction-mechanism");
  mechanismCell.dataset.label = "机制";
  const mechanism = buildNode("div", "interaction-mechanism-copy");
  mechanism.append(
    buildNode("span", "interaction-enzyme-tag", row.enzyme),
    buildNode("span", null, row.mechanism)
  );
  mechanismCell.append(mechanism);
  const outcomeCell = buildNode("td", "interaction-outcome");
  outcomeCell.dataset.label = "后果";
  outcomeCell.append(buildNode("strong", null, row.outcome));
  tableRow.append(
    buildInteractionDrugCell(row.perpetrator, "影响方", row.tone),
    buildInteractionDrugCell(row.substrate, "被影响方", row.tone),
    mechanismCell,
    outcomeCell
  );
  return tableRow;
}

function renderInteractionTable() {
  if (!interactionTableShell) {
    return;
  }
  const rows = getInteractionRows();
  const table = buildNode("table", "interaction-table");
  table.append(buildNode("caption", "sr-only", `现有 ${Object.keys(drugData).length} 种药物之间的互作速查`));
  const head = buildNode("thead");
  const headRow = buildNode("tr");
  ["影响方（抑制 / 诱导）", "被影响方", "机制", "后果"].forEach((label) => {
    const cell = buildNode("th", null, label);
    cell.scope = "col";
    headRow.append(cell);
  });
  head.append(headRow);
  const body = buildNode("tbody");
  body.append(...rows.map(buildInteractionRow));
  table.append(head, body);
  interactionTableShell.replaceChildren(table);
  if (interactionCount) {
    interactionCount.textContent = `${rows.length} 组`;
  }
}

function buildCompareDrug(name) {
  const data = drugData[name];
  const meta = drugMeta[name];
  const teaching = drugTeaching[name];
  const link = buildNode("a", "compare-drug");
  link.href = `result.html?drug=${encodeURIComponent(name)}`;
  link.dataset.drug = name;
  link.setAttribute("aria-label", `查看${data.name}单药代谢通路，角色：${teaching.shortRole}`);

  const top = buildNode("div", "compare-drug-top");
  top.append(
    buildNode("strong", "compare-drug-name", data.name),
    buildNode("span", "compare-drug-role", teaching.shortRole)
  );

  const bottom = buildNode("div", "compare-drug-bottom");
  bottom.append(
    buildNode("small", null, meta.en),
    buildNode("p", "compare-drug-mnemonic", teaching.mnemonic)
  );

  link.append(top, bottom);
  return link;
}

function buildCompareGroup(config) {
  const names = Object.keys(drugData).filter((name) => drugData[name].mainEnzyme === config.enzyme);
  if (!names.length) {
    return null;
  }
  const group = buildNode("section", `enzyme-group ${config.tone}`);
  group.id = `group-${config.enzyme.toLowerCase()}`;
  group.setAttribute("aria-labelledby", `title-${config.enzyme.toLowerCase()}`);

  const head = buildNode("div", "enzyme-group-head");
  const title = buildNode("h2", "enzyme-group-name", config.enzyme);
  title.id = `title-${config.enzyme.toLowerCase()}`;
  head.append(
    buildNode("span", "enzyme-group-kicker", "主处置节点"),
    title,
    buildNode("span", config.longCue ? "enzyme-group-cue is-long" : "enzyme-group-cue", `${config.cue} · ${names.length} 药`)
  );

  const list = buildNode("div", "compare-drug-list");
  list.append(...names.map(buildCompareDrug));
  group.append(head, list);
  return group;
}

function buildScenarioButton(scenario) {
  const perpetrator = getPerpetrator(scenario);
  const button = buildNode("button", `scenario-button ${scenario.tone}`);
  button.type = "button";
  button.id = `scenario-tab-${scenario.scenario_id}`;
  button.dataset.scenarioId = scenario.scenario_id;
  button.dataset.perpetrator = perpetrator.name;
  button.dataset.substrate = scenario.substrate.name;
  button.setAttribute("role", "tab");
  button.setAttribute("aria-controls", "scenario-detail");
  button.setAttribute("aria-selected", "false");

  const top = buildNode("span", "scenario-button-top");
  top.append(
    buildNode("span", "scenario-case", "互作"),
    buildNode("span", "scenario-enzyme", scenario.enzyme)
  );

  const title = buildNode("strong", "scenario-button-title", scenario.title);
  const outcome = buildNode("span", "scenario-button-outcome", scenario.outcome);
  button.append(top, title, outcome);
  button.addEventListener("click", () => selectScenario(scenario.scenario_id, button));
  button.addEventListener("keydown", (event) => {
    const buttons = Array.from(scenarioList.children);
    const currentIndex = buttons.indexOf(button);
    let nextIndex = currentIndex;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (currentIndex + 1) % buttons.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = buttons.length - 1;
    else return;
    event.preventDefault();
    buttons[nextIndex].focus();
    selectScenario(buttons[nextIndex].dataset.scenarioId, buttons[nextIndex]);
  });
  return button;
}

function selectScenario(scenarioId, sourceButton) {
  const scenario = interactionScenarios[scenarioId];
  if (!scenario) {
    console.error("数据渲染错位！未找到情景：", scenarioId);
    renderScenarioError("未找到该互作情景，已阻止渲染。");
    return;
  }

  const perpetrator = getPerpetrator(scenario);
  const button = sourceButton || Array.from(scenarioList.children).find((item) => item.dataset.scenarioId === scenarioId);
  const bindingMatches = button
    && button.dataset.scenarioId === scenario.scenario_id
    && button.dataset.perpetrator === perpetrator.name
    && button.dataset.substrate === scenario.substrate.name;

  if (!bindingMatches) {
    console.error("数据渲染错位！按钮与情景数据不一致：", {
      scenarioId,
      buttonScenarioId: button && button.dataset.scenarioId,
      expectedPerpetrator: perpetrator.name,
      buttonPerpetrator: button && button.dataset.perpetrator,
      expectedSubstrate: scenario.substrate.name,
      buttonSubstrate: button && button.dataset.substrate
    });
    renderScenarioError("情景按钮与数据绑定不一致，已阻止渲染。");
    return;
  }

  Array.from(scenarioList.children).forEach((item) => {
    const active = item === button;
    item.classList.toggle("is-active", active);
    item.setAttribute("aria-selected", String(active));
    item.tabIndex = active ? 0 : -1;
  });
  button.tabIndex = 0;
  renderScenarioDetail(scenario);

  const url = new URL(window.location.href);
  url.searchParams.set("scenario", scenarioId);
  window.history.replaceState(null, "", `${url.pathname}${url.search}`);
}

function buildActor(person, kind) {
  const card = buildNode("div", `interaction-actor is-${kind}`);
  card.dataset.actor = kind;
  card.append(
    buildNode("span", "actor-role", person.label),
    buildNode("strong", "actor-name", person.name),
    buildNode("span", "actor-meme", person.meme)
  );
  return card;
}

function buildFlowArrow(label, className) {
  const arrow = buildNode("div", `interaction-arrow ${className || ""}`.trim());
  arrow.append(
    buildNode("span", "interaction-arrow-label", label),
    buildNode("span", "interaction-arrow-line", "→")
  );
  return arrow;
}

function buildInteractionFlow(scenario, perpetrator) {
  const flow = buildNode("div", "interaction-flow");
  const enzyme = buildNode("div", `interaction-enzyme ${scenario.tone}`);
  enzyme.append(
    buildNode("span", "interaction-enzyme-label", "代谢酶"),
    buildNode("strong", "interaction-enzyme-name", scenario.enzyme),
    buildNode("span", "interaction-enzyme-status", scenario.enzymeStatus)
  );

  flow.append(
    buildActor(perpetrator, "perpetrator"),
    buildFlowArrow(scenario.actionLabel, "is-perpetrator"),
    enzyme,
    buildFlowArrow("底物", "is-substrate"),
    buildActor(scenario.substrate, "substrate")
  );
  return flow;
}

function renderScenarioDetail(scenario) {
  const perpetrator = getPerpetrator(scenario);
  scenarioDetail.replaceChildren();
  scenarioDetail.dataset.scenarioId = scenario.scenario_id;
  scenarioDetail.dataset.perpetrator = perpetrator.name;
  scenarioDetail.dataset.substrate = scenario.substrate.name;
  scenarioDetail.dataset.enzyme = scenario.enzyme;
  scenarioDetail.setAttribute("aria-labelledby", `scenario-tab-${scenario.scenario_id}`);

  const head = buildNode("div", "scenario-detail-head");
  head.append(
    buildNode("p", "scenario-detail-kicker", `互作 / ${scenario.enzyme}`),
    buildNode("h3", "scenario-detail-title", scenario.title),
    buildNode("span", "scenario-mode", "互作机制 · 非单药属性")
  );

  const result = buildNode("div", "scenario-result");
  const resultHead = buildNode("div", "scenario-result-head");
  resultHead.append(
    buildNode("span", "scenario-result-label", "互作结果"),
    buildNode("strong", "scenario-outcome", scenario.outcome)
  );
  result.append(
    resultHead,
    buildNode("p", "scenario-result-text", scenario.interaction_result),
    buildNode("p", "scenario-caution", scenario.caution)
  );

  scenarioDetail.append(head, buildInteractionFlow(scenario, perpetrator), result);

  const renderedPerpetrator = scenarioDetail.querySelector('[data-actor="perpetrator"] .actor-name');
  const renderedSubstrate = scenarioDetail.querySelector('[data-actor="substrate"] .actor-name');
  if (!renderedPerpetrator || !renderedSubstrate
    || renderedPerpetrator.textContent !== perpetrator.name
    || renderedSubstrate.textContent !== scenario.substrate.name) {
    console.error("数据渲染错位！详情卡片标题与情景数据不一致：", scenario.scenario_id);
    renderScenarioError("详情卡片渲染校验失败，已阻止显示错位内容。");
  }
}

function renderScenarioError(message) {
  scenarioDetail.replaceChildren();
  scenarioDetail.dataset.scenarioId = "";
  scenarioDetail.removeAttribute("aria-labelledby");
  const box = buildNode("div", "scenario-error");
  box.setAttribute("role", "alert");
  box.append(
    buildNode("strong", null, "情景渲染已停止"),
    buildNode("p", null, message)
  );
  scenarioDetail.append(box);
  Array.from(scenarioList.children).forEach((item) => {
    item.classList.remove("is-active");
    item.setAttribute("aria-selected", "false");
    item.tabIndex = -1;
  });
}

renderInteractionTable();

if (compareGroups) {
  const groups = compareGroupOrder.map(buildCompareGroup).filter(Boolean);
  compareGroups.replaceChildren(...groups);
  const groupCount = document.getElementById("compare-group-count");
  if (groupCount) {
    groupCount.textContent = groups.length;
  }
}

if (scenarioList && scenarioDetail) {
  const scenarios = Object.values(interactionScenarios);
  scenarioList.replaceChildren(...scenarios.map(buildScenarioButton));
  const requestedScenario = new URLSearchParams(window.location.search).get("scenario");
  const initialScenario = interactionScenarios[requestedScenario] ? requestedScenario : scenarios[0].scenario_id;
  selectScenario(initialScenario);
}

document.querySelectorAll("[data-drug-total]").forEach((el) => {
  el.textContent = Object.keys(drugData).length;
});
