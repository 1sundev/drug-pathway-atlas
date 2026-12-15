'use strict';

/* =========================================================================
 * 统一处置通路图模型（第一组 + 第二组）
 * 节点类型：药物 / 代谢物 / 通路节点（CYP、II相酶、转运体、酯酶）
 * 边类型：
 *   1) 药物—通路节点三元关系（底物 / 抑制剂 / 诱导剂，带强度与溯源）
 *   2) 有向代谢边：药物或代谢物 —[经某节点催化 | 步骤 | 活性影响 | 贡献%]→ 代谢物
 * 四个入口（按药名 / 按酶名 / 按药物类别 / 按角色）都是这张图上的不同视图。
 * ========================================================================= */

/* ---------- 通路节点（Pathway Node） ---------- */
const pathwayNodes = {
  "CYP3A4": { id: "CYP3A4", label: "CYP3A4", category: "phase1", tone: "c3a4", order: 1,
    blurb: "代谢药物种类最多的 CYP 酶，临床相互作用最集中。",
    gradeNote: "抑制剂 / 诱导剂按 FDA 指南的强 / 中 / 弱三档分级。" },
  "CYP2D6": { id: "CYP2D6", label: "CYP2D6", category: "phase1", tone: "c2d6", order: 2,
    blurb: "基因多态性最突出的 CYP 酶，几乎不受诱导。",
    gradeNote: "CYP2D6 基本不可被诱导，诱导剂区块通常为空。" },
  "CYP2C9": { id: "CYP2C9", label: "CYP2C9", category: "phase1", tone: "c2c9", order: 3,
    blurb: "华法林（S-体）、氟伐他汀、苯妥英的主要代谢酶。",
    gradeNote: "抑制剂 / 诱导剂按 FDA 指南的强 / 中 / 弱三档分级。" },
  "CYP2C19": { id: "CYP2C19", label: "CYP2C19", category: "phase1", tone: "c19", order: 4,
    blurb: "奥美拉唑代谢、氯吡格雷活化的关键酶，基因多态性显著。",
    gradeNote: "抑制剂 / 诱导剂按 FDA 指南的强 / 中 / 弱三档分级。" },
  "CYP1A2": { id: "CYP1A2", label: "CYP1A2", category: "phase1", tone: "c1a2", order: 5,
    blurb: "茶碱的主要代谢酶，受吸烟等外源因素诱导。",
    gradeNote: "抑制剂 / 诱导剂按 FDA 指南的强 / 中 / 弱三档分级。" },
  "UGT1A1": { id: "UGT1A1", label: "UGT1A1", category: "phase2", tone: "ugt", order: 6,
    blurb: "II相葡萄糖醛酸化的代表酶，核心临床问题是基因剂量效应。",
    gradeNote: "UGT 的临床显著抑制性相互作用远少于 CYP，不套用强 / 中 / 弱分级，改用「表型敏感度」。" },
  "NAT2": { id: "NAT2", label: "NAT2", category: "phase2", tone: "nat", order: 7,
    blurb: "乙酰化酶，慢乙酰化表型与肝毒性等不良结局直接相关。",
    gradeNote: "按「表型关联」呈现：慢乙酰化者的临床后果与效应量。" },
  "TPMT/NUDT15": { id: "TPMT/NUDT15", label: "硫嘌呤代谢通路（TPMT / NUDT15）", category: "phase2", tone: "tpmt", order: 8, joint: true,
    blurb: "硫嘌呤类药物的关键代谢通路；TPMT 与 NUDT15 必须成对呈现，单独讲 TPMT 并不完整。",
    gradeNote: "按「联合表型」呈现：两者均无功能等位基因者需大幅减量。" },
  "P-gp": { id: "P-gp", label: "P-糖蛋白（P-gp）", category: "transporter", tone: "pgp", order: 9,
    blurb: "外排转运体，影响吸收、分布与消除；抑制 → 底物暴露升高。",
    gradeNote: "单药调节效应总体有限，重点标注「同时影响 CYP3A4」的双重调节剂。" },
  "OATP1B1": { id: "OATP1B1", label: "OATP1B1（SLCO1B1）", category: "transporter", tone: "oatp", order: 10,
    blurb: "肝摄取转运体，介导他汀入肝；功能降低 → 全身暴露升高 → 肌病风险。",
    gradeNote: "按「基因型风险量级」呈现；药物抑制与基因型共享同一表型终点（暴露升高）。" },
  "羧酸酯酶": { id: "羧酸酯酶", label: "羧酸酯酶（酯酶）", category: "other", tone: "ester", order: 11,
    blurb: "水解酯键的酶；氯吡格雷约 85% 被酯酶水解为无活性羧酸，他汀内酯经其水解活化。",
    gradeNote: "非 CYP 通路节点，用于说明「不经 CYP 的处置与活化」。" }
};

/* ---------- FDA 证据来源（URL 统一在此维护，关系条目只存 key） ---------- */
const FDA_DDI_TABLE_URL =
  "https://www.fda.gov/drugs/drug-interactions-labeling/drug-development-and-drug-interactions-table-substrates-inhibitors-and-inducers";
const FDA_PGX_TABLE_URL =
  "https://www.fda.gov/medical-devices/precision-medicine/table-pharmacogenetic-associations";
const FDA_LABEL_URL = "https://dailymed.nlm.nih.gov/dailymed/";

const fdaSources = {
  ddi_2_1: { short: "FDA DDI 表2-1（临床索引底物）", url: FDA_DDI_TABLE_URL },
  ddi_2_2: { short: "FDA DDI 表2-2（临床索引抑制剂）", url: `${FDA_DDI_TABLE_URL}#table2-2` },
  ddi_2_3: { short: "FDA DDI 表2-3（临床索引诱导剂）", url: `${FDA_DDI_TABLE_URL}#table2-3` },
  ddi_3_1: { short: "FDA DDI 表3-1（转运体底物/抑制剂）", url: `${FDA_DDI_TABLE_URL}#table3-1` },
  pgx: { short: "FDA 药物基因组学关联表", url: FDA_PGX_TABLE_URL },
  label: { short: "FDA 标签原文（DailyMed）", url: FDA_LABEL_URL }
};

/* 取关系的 FDA 证据；无标注或 key 不识别时返回 null，调用方据此整行不渲染（不显示「待补」） */
function getFdaEvidence(rel) {
  if (!rel || !rel.fda_evidence) return null;
  const source = fdaSources[rel.fda_evidence];
  if (!source) return null;
  return {
    key: rel.fda_evidence,
    short: source.short,
    url: source.url || "",
    section: rel.fda_section ? String(rel.fda_section).trim() : ""
  };
}

const pathwayNodeOrder = Object.values(pathwayNodes)
  .sort((a, b) => a.order - b.order)
  .map((node) => node.id);

const nodeCategoryMeta = {
  phase1: { label: "I相代谢（CYP）", short: "I相" },
  phase2: { label: "II相代谢（UGT / NAT2 / TPMT）", short: "II相" },
  transporter: { label: "转运体（P-gp / OATP1B1）", short: "转运体" },
  other: { label: "其他（水解酶）", short: "其他" }
};

/* 强度分级（仅用于 CYP 抑制剂 / 诱导剂；对齐 FDA 指南） */
const strengthMeta = {
  strong: { label: "强", rank: 0 },
  moderate: { label: "中", rank: 1 },
  weak: { label: "弱", rank: 2 }
};

const relationMeta = {
  substrate: { label: "底物", verb: "被该节点处置" },
  inhibitor: { label: "抑制剂", verb: "抑制该节点" },
  inducer: { label: "诱导剂", verb: "诱导该节点" }
};

/* ---------- 代谢物节点（Metabolite Node） ---------- */
const metaboliteNodes = {
  "5-羟基奥美拉唑": { name: "5-羟基奥美拉唑", activity: "无活性" },
  "奥美拉唑砜": { name: "奥美拉唑砜", activity: "无活性" },
  "7-羟基华法林": { name: "7-羟基华法林", activity: "无活性" },
  "6-羟基华法林": { name: "6-羟基华法林", activity: "无活性" },
  "卡马西平-10,11-环氧化物": { name: "卡马西平-10,11-环氧化物", activity: "有活性 · 过敏相关" },
  "无活性羧酸（氯吡格雷）": { name: "无活性羧酸（氯吡格雷）", activity: "无活性" },
  "2-oxo-氯吡格雷": { name: "2-oxo-氯吡格雷", activity: "中间体 · 活性极低" },
  "活性硫醇代谢物（氯吡格雷）": { name: "活性硫醇代谢物", activity: "有活性 · 抗血小板" },
  "6'-羟基辛伐他汀": { name: "6'-羟基辛伐他汀等", activity: "有弱活性" },
  "羟基阿托伐他汀": { name: "羟基阿托伐他汀", activity: "有活性" },
  "羟基洛伐他汀": { name: "羟基洛伐他汀", activity: "有活性" },
  "去甲地西泮": { name: "去甲地西泮", activity: "有活性 · 长效" },
  "奥沙西泮（经去甲地西泮）": { name: "奥沙西泮", activity: "有活性" },
  "吗啡": { name: "吗啡", activity: "有活性 · 镇痛 / 呼吸抑制" },
  "去甲可待因": { name: "去甲可待因", activity: "无活性" },
  "3-甲基黄嘌呤": { name: "3-甲基黄嘌呤等", activity: "无活性" },
  "硝苯地平氧化代谢物": { name: "氧化代谢产物", activity: "无活性" },
  "1'-羟基咪达唑仑": { name: "1'-羟基咪达唑仑", activity: "无活性" },
  "4'-羟基咪达唑仑": { name: "4'-羟基咪达唑仑", activity: "无活性" },
  "酮康唑无活性代谢物": { name: "无活性代谢物", activity: "无活性" },
  "去乙酰利福平": { name: "去乙酰利福平", activity: "有弱抗菌活性" },
  "SN-38G": { name: "SN-38 葡萄糖醛酸酯（SN-38G）", activity: "无活性" },
  "乙酰异烟肼": { name: "乙酰异烟肼", activity: "无活性" },
  "6-硫鸟嘌呤核苷酸（6-TGN）": { name: "6-硫鸟嘌呤核苷酸（6-TGN）", activity: "有活性 · 骨髓抑制" },
  "6-甲基巯嘌呤（6-MMP）": { name: "6-甲基巯嘌呤（6-MMP）", activity: "无活性 · 肝毒性相关" },
  "奥沙西泮葡萄糖醛酸酯": { name: "奥沙西泮葡萄糖醛酸酯", activity: "无活性" },
  "劳拉西泮葡萄糖醛酸酯": { name: "劳拉西泮葡萄糖醛酸酯", activity: "无活性" },
  "匹伐他汀葡萄糖醛酸酯": { name: "匹伐他汀葡萄糖醛酸酯", activity: "无活性" },
  "伏立康唑 N-氧化物": { name: "伏立康唑 N-氧化物", activity: "无活性" },
  "羟基伊曲康唑": { name: "羟基伊曲康唑", activity: "有活性" },
  "羟基阿普唑仑": { name: "羟基阿普唑仑", activity: "有活性（弱）" },
  "对羟基苯妥英": { name: "对羟基苯妥英", activity: "无活性" },
  "对羟基苯巴比妥": { name: "对羟基苯巴比妥", activity: "无活性" },
  "环孢素代谢物": { name: "环孢素代谢物", activity: "活性降低" }
};

/* ---------- 有向代谢边（Directed Metabolic Edge） ----------
 * from —[node | step | effect | contribution]→ to
 * effect: 活化 / 灭活 / 无变化
 * contribution: 该节点对本步的相对贡献（%），用于「同一酶在不同步骤中角色不同」的表达
 */
const metabolicEdges = [
  /* 氯吡格雷：两步氧化，CYP2C19 贯穿两步，CYP3A4 主导第二步 */
  { from: "氯吡格雷", to: "无活性羧酸（氯吡格雷）", node: "羧酸酯酶", step: 0, effect: "灭活",
    contribution: 85, note: "约 85% 被酯酶水解为无活性羧酸，仅约 15% 进入活化通路。" },
  { from: "氯吡格雷", to: "2-oxo-氯吡格雷", node: "CYP1A2", step: 1, effect: "无变化",
    contribution: 35.8, note: "第一步氧化生成中间体。" },
  { from: "氯吡格雷", to: "2-oxo-氯吡格雷", node: "CYP2B6", step: 1, effect: "无变化",
    contribution: 19.4, note: "第一步氧化生成中间体。" },
  { from: "氯吡格雷", to: "2-oxo-氯吡格雷", node: "CYP2C19", step: 1, effect: "无变化",
    contribution: 44.9, note: "CYP2C19 在第一步中贡献最大。" },
  { from: "2-oxo-氯吡格雷", to: "活性硫醇代谢物（氯吡格雷）", node: "CYP2B6", step: 2, effect: "活化",
    contribution: 32.9, note: "第二步氧化生成活性硫醇代谢物。" },
  { from: "2-oxo-氯吡格雷", to: "活性硫醇代谢物（氯吡格雷）", node: "CYP2C9", step: 2, effect: "活化",
    contribution: 6.76, note: "第二步氧化生成活性硫醇代谢物。" },
  { from: "2-oxo-氯吡格雷", to: "活性硫醇代谢物（氯吡格雷）", node: "CYP2C19", step: 2, effect: "活化",
    contribution: 20.6, note: "CYP2C19 在第二步中仍有实质贡献。" },
  { from: "2-oxo-氯吡格雷", to: "活性硫醇代谢物（氯吡格雷）", node: "CYP3A4", step: 2, effect: "活化",
    contribution: 39.8, note: "CYP3A4 主要贡献第二步，是活性代谢物生成的最大单一来源。" },

  /* 可待因：单步活化 + CYP3A4 旁路 */
  { from: "可待因", to: "吗啡", node: "CYP2D6", step: 1, effect: "活化",
    contribution: null, note: "O-脱甲基化生成吗啡，是产生镇痛作用的必要步骤。" },
  { from: "可待因", to: "去甲可待因", node: "CYP3A4", step: 1, effect: "灭活",
    contribution: null, note: "N-去甲基化生成无活性的去甲可待因。" },

  /* 奥美拉唑 */
  { from: "奥美拉唑", to: "5-羟基奥美拉唑", node: "CYP2C19", step: 1, effect: "灭活", contribution: null, note: null },
  { from: "奥美拉唑", to: "奥美拉唑砜", node: "CYP3A4", step: 1, effect: "灭活", contribution: null, note: null },

  /* 华法林 */
  { from: "华法林", to: "7-羟基华法林", node: "CYP2C9", step: 1, effect: "灭活", contribution: null, note: "S-华法林主要经 CYP2C9。" },
  { from: "华法林", to: "6-羟基华法林", node: "CYP1A2", step: 1, effect: "灭活", contribution: null, note: "R-华法林主要经 CYP1A2 / CYP3A4。" },
  { from: "华法林", to: "6-羟基华法林", node: "CYP3A4", step: 1, effect: "灭活", contribution: null, note: "R-华法林主要经 CYP1A2 / CYP3A4。" },

  /* 卡马西平 */
  { from: "卡马西平", to: "卡马西平-10,11-环氧化物", node: "CYP3A4", step: 1, effect: "活化", contribution: null, note: "活性环氧化物，也与过敏反应相关。" },

  /* 他汀类 */
  { from: "辛伐他汀", to: "6'-羟基辛伐他汀", node: "CYP3A4", step: 1, effect: "灭活", contribution: null, note: "羟基代谢物活性弱于原药。" },
  { from: "洛伐他汀", to: "羟基洛伐他汀", node: "CYP3A4", step: 1, effect: "灭活", contribution: null, note: null },
  { from: "阿托伐他汀", to: "羟基阿托伐他汀", node: "CYP3A4", step: 1, effect: "灭活", contribution: null, note: null },

  /* 苯二氮䓬类 */
  { from: "地西泮", to: "去甲地西泮", node: "CYP2C19", step: 1, effect: "活化", contribution: null, note: "活性长效代谢物。" },
  { from: "去甲地西泮", to: "奥沙西泮（经去甲地西泮）", node: "CYP3A4", step: 2, effect: "活化", contribution: null, note: "奥沙西泮为去甲地西泮的进一步代谢物，并非地西泮直接产物。" },
  { from: "阿普唑仑", to: "羟基阿普唑仑", node: "CYP3A4", step: 1, effect: "灭活", contribution: null, note: null },
  { from: "奥沙西泮", to: "奥沙西泮葡萄糖醛酸酯", node: "UGT1A1", step: 1, effect: "灭活", contribution: null, note: "经葡萄糖醛酸结合，CYP 依赖低（UGT 分子种以 UGT2B15 为主）。" },
  { from: "劳拉西泮", to: "劳拉西泮葡萄糖醛酸酯", node: "UGT1A1", step: 1, effect: "灭活", contribution: null, note: "经葡萄糖醛酸结合，CYP 依赖低（UGT 分子种以 UGT2B15 为主）。" },

  /* 其他 CYP 底物 */
  { from: "茶碱", to: "3-甲基黄嘌呤", node: "CYP1A2", step: 1, effect: "灭活", contribution: null, note: null },
  { from: "硝苯地平", to: "硝苯地平氧化代谢物", node: "CYP3A4", step: 1, effect: "灭活", contribution: null, note: null },
  { from: "咪达唑仑", to: "1'-羟基咪达唑仑", node: "CYP3A4", step: 1, effect: "灭活", contribution: null, note: null },
  { from: "咪达唑仑", to: "4'-羟基咪达唑仑", node: "CYP3A4", step: 1, effect: "灭活", contribution: null, note: null },
  { from: "酮康唑", to: "酮康唑无活性代谢物", node: "CYP3A4", step: 1, effect: "灭活", contribution: null, note: null },
  { from: "利福平", to: "去乙酰利福平", node: "羧酸酯酶", step: 1, effect: "灭活", contribution: null, note: "去乙酰化以肝酯酶为主，CYP3A4 仅次要参与。" },
  { from: "伏立康唑", to: "伏立康唑 N-氧化物", node: "CYP2C19", step: 1, effect: "灭活", contribution: null, note: "CYP2C19 是伏立康唑的主要代谢酶，基因多态性显著影响暴露。" },
  { from: "伊曲康唑", to: "羟基伊曲康唑", node: "CYP3A4", step: 1, effect: "活化", contribution: null, note: "羟基伊曲康唑仍有抗真菌活性。" },
  { from: "苯妥英", to: "对羟基苯妥英", node: "CYP2C9", step: 1, effect: "灭活", contribution: null, note: "CYP2C9 为主要代谢酶，CYP2C19 次要。" },
  { from: "苯巴比妥", to: "对羟基苯巴比妥", node: "CYP2C9", step: 1, effect: "灭活", contribution: null, note: null },
  { from: "环孢素", to: "环孢素代谢物", node: "CYP3A4", step: 1, effect: "灭活", contribution: null, note: null },
  { from: "匹伐他汀", to: "匹伐他汀葡萄糖醛酸酯", node: "UGT1A1", step: 1, effect: "灭活", contribution: null, note: "以 UGT 葡萄糖醛酸化为主，几乎不经 CYP3A4。" },

  /* II相：NAT2 / TPMT+NUDT15 / UGT1A1 */
  { from: "异烟肼", to: "乙酰异烟肼", node: "NAT2", step: 1, effect: "灭活", contribution: null, note: "慢乙酰化者乙酰化减慢，原型药暴露升高，肝毒性风险增加。" },
  { from: "硫唑嘌呤", to: "6-硫鸟嘌呤核苷酸（6-TGN）", node: "TPMT/NUDT15", step: 1, effect: "活化", contribution: null, note: "6-TGN 是疗效与骨髓抑制的共同终点；TPMT / NUDT15 缺陷者生成过多。" },
  { from: "硫唑嘌呤", to: "6-甲基巯嘌呤（6-MMP）", node: "TPMT/NUDT15", step: 1, effect: "灭活", contribution: null, note: "TPMT 活性高者更多走 6-MMP 路线，与肝毒性相关。" },
  { from: "伊立替康", to: "SN-38G", node: "UGT1A1", step: 1, effect: "灭活", contribution: null, note: "活性代谢物 SN-38 经 UGT1A1 葡萄糖醛酸化灭活；UGT1A1 慢代谢者 SN-38 蓄积。" }
];

/* ---------- 药物—通路节点三元关系（底物 / 抑制剂 / 诱导剂） ----------
 * 每条关系保留 source 与 updated_at；强度分级不一致时用 alt 保留其他来源的分级，不强行合并。
 * 转运体关系用 mechanism 标注方向性（外排 / 摄取）。
 */
const drugNodeRelations = [
  /* 奥美拉唑 */
  { drug: "奥美拉唑", node: "CYP2C19", relation: "substrate", fda_evidence: "ddi_2_1", fda_section: "表2-1（omeprazole）", strength: null, source: "DrugBank", source_id: "DB00338", source_url: "https://go.drugbank.com/drugs/DB00338", updated_at: "2026-12-10", note: null },
  { drug: "奥美拉唑", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00338", source_url: "https://go.drugbank.com/drugs/DB00338", updated_at: "2026-12-10", note: null },
  { drug: "奥美拉唑", node: "CYP2C19", relation: "inhibitor", fda_evidence: "label", fda_section: "§7.1 Drug Interactions", strength: "moderate", source: "FDA 指南 / 说明书", source_id: null, source_url: null, updated_at: "2026-12-10",
    note: "奥美拉唑是 CYP2C19 抑制剂，与氯吡格雷合用可降低其活化。",
    alt: [{ source: "部分文献", strength: "weak", note: "不同分类系统对奥美拉唑的 CYP2C19 抑制强度分级不一致。" }] },

  /* 华法林 */
  { drug: "华法林", node: "CYP2C9", relation: "substrate", fda_evidence: "ddi_2_1", fda_section: "表2-1（S-warfarin）", strength: null, source: "DrugBank", source_id: "DB00682", source_url: "https://go.drugbank.com/drugs/DB00682", updated_at: "2026-12-10", note: "S-华法林主要经 CYP2C9。" },
  { drug: "华法林", node: "CYP1A2", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00682", source_url: "https://go.drugbank.com/drugs/DB00682", updated_at: "2026-12-10", note: "R-华法林主要经 CYP1A2 / CYP3A4。" },
  { drug: "华法林", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00682", source_url: "https://go.drugbank.com/drugs/DB00682", updated_at: "2026-12-10", note: "R-华法林主要经 CYP1A2 / CYP3A4。" },

  /* 卡马西平 */
  { drug: "卡马西平", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00564", source_url: "https://go.drugbank.com/drugs/DB00564", updated_at: "2026-12-10", note: null },
  { drug: "卡马西平", node: "CYP3A4", relation: "inducer", fda_evidence: "ddi_2_3", fda_section: "表2-3 强（脚注b）", strength: "strong", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "强诱导 CYP3A4，兼诱导 CYP2C9 / CYP1A2 与 UGT，并存在自身诱导。" },
  { drug: "卡马西平", node: "CYP2C9", relation: "inducer", fda_evidence: "ddi_2_3", fda_section: "表2-3 弱（脚注b）", strength: "weak", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: null },

  /* 氯吡格雷 */
  { drug: "氯吡格雷", node: "CYP2C19", relation: "substrate", fda_evidence: "pgx", fda_section: "表1（CYP2C19）", strength: null, source: "DrugBank", source_id: "DB00758", source_url: "https://go.drugbank.com/drugs/DB00758", updated_at: "2026-12-10", note: "两步活化中均有实质贡献（步骤 1 约 44.9%，步骤 2 约 20.6%）。", step: "1+2" },
  { drug: "氯吡格雷", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00758", source_url: "https://go.drugbank.com/drugs/DB00758", updated_at: "2026-12-10", note: "主要贡献第二步（活性代谢物生成约 39.8%）。", step: "2" },
  { drug: "氯吡格雷", node: "CYP1A2", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00758", source_url: "https://go.drugbank.com/drugs/DB00758", updated_at: "2026-12-10", note: "贡献第一步（约 35.8%）。", step: "1" },
  { drug: "氯吡格雷", node: "CYP2B6", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00758", source_url: "https://go.drugbank.com/drugs/DB00758", updated_at: "2026-12-10", note: "两步均参与（步骤 1 约 19.4%，步骤 2 约 32.9%）。", step: "1+2" },
  { drug: "氯吡格雷", node: "CYP2C9", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00758", source_url: "https://go.drugbank.com/drugs/DB00758", updated_at: "2026-12-10", note: "贡献第二步（约 6.76%）。", step: "2" },

  /* 辛伐他汀 */
  { drug: "辛伐他汀", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00641", source_url: "https://go.drugbank.com/drugs/DB00641", updated_at: "2026-12-10", note: null },
  { drug: "辛伐他汀", node: "OATP1B1", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, mechanism: "摄取", source: "DrugBank", source_id: "DB00641", source_url: "https://go.drugbank.com/drugs/DB00641", updated_at: "2026-12-10",
    genotype_risk_magnitude: "高", exposure_increase_mechanism: "OATP1B1 功能降低（基因型或药物抑制）",
    note: "SLCO1B1 c.521T>C：辛伐他汀 80 mg/日年肌病风险 TT 约 0.3%、CT 约 1.5%、CC 约 15%（约 50 倍差距）。" },

  /* 地西泮 */
  { drug: "地西泮", node: "CYP2C19", relation: "substrate", fda_evidence: "pgx", fda_section: "表3（CYP2C19）", strength: null, source: "DrugBank", source_id: "DB00829", source_url: "https://go.drugbank.com/drugs/DB00829", updated_at: "2026-12-10", note: null },
  { drug: "地西泮", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00829", source_url: "https://go.drugbank.com/drugs/DB00829", updated_at: "2026-12-10", note: "经去甲地西泮进一步代谢。" },

  /* 可待因 */
  { drug: "可待因", node: "CYP2D6", relation: "substrate", fda_evidence: "pgx", fda_section: "表1（CYP2D6）", strength: null, source: "DrugBank", source_id: "DB00318", source_url: "https://go.drugbank.com/drugs/DB00318", updated_at: "2026-12-10", note: "O-脱甲基化生成吗啡（活化）。", step: "1" },
  { drug: "可待因", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00318", source_url: "https://go.drugbank.com/drugs/DB00318", updated_at: "2026-12-10", note: "N-去甲基化生成去甲可待因（灭活）。", step: "1" },

  /* 茶碱 */
  { drug: "茶碱", node: "CYP1A2", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00277", source_url: "https://go.drugbank.com/drugs/DB00277", updated_at: "2026-12-10", note: null },

  /* 硝苯地平 */
  { drug: "硝苯地平", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB01115", source_url: "https://go.drugbank.com/drugs/DB01115", updated_at: "2026-12-10", note: null },

  /* 咪达唑仑 */
  { drug: "咪达唑仑", node: "CYP3A4", relation: "substrate", fda_evidence: "ddi_2_1", fda_section: "表2-1（midazolam）", strength: null, source: "DrugBank", source_id: "DB00683", source_url: "https://go.drugbank.com/drugs/DB00683", updated_at: "2026-12-10", note: "CYP3A4 探针底物。" },

  /* 酮康唑 */
  { drug: "酮康唑", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB01026", source_url: "https://go.drugbank.com/drugs/DB01026", updated_at: "2026-12-10", note: null },
  { drug: "酮康唑", node: "CYP3A4", relation: "inhibitor", fda_evidence: "label", fda_section: "§7.1 Drug Interactions", strength: "strong", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "强抑制 CYP3A4。" },
  { drug: "酮康唑", node: "P-gp", relation: "inhibitor", fda_evidence: "label", fda_section: "§7.1 Drug Interactions", strength: null, mechanism: "外排", source: "DrugBank", source_id: "DB01026", source_url: "https://go.drugbank.com/drugs/DB01026", updated_at: "2026-12-10",
    also_affects_CYP3A4: true, note: "同时强抑制 CYP3A4，属于「P-gp + CYP3A4 双重调节剂」，与地高辛等他底物合用风险显著。" },

  /* 利福平 */
  { drug: "利福平", node: "CYP3A4", relation: "inducer", fda_evidence: "ddi_2_3", fda_section: "表2-3 强（脚注a）", strength: "strong", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "强诱导 CYP3A4。" },
  { drug: "利福平", node: "CYP2C9", relation: "inducer", fda_evidence: "ddi_2_3", fda_section: "表2-3 中等（脚注a）", strength: "moderate", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: null },
  { drug: "利福平", node: "CYP2C19", relation: "inducer", fda_evidence: "ddi_2_3", fda_section: "表2-3 强（脚注a）", strength: "strong", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: null },
  { drug: "利福平", node: "CYP1A2", relation: "inducer", fda_evidence: "ddi_2_3", fda_section: "表2-3 强（脚注a）", strength: "strong", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: null },
  { drug: "利福平", node: "P-gp", relation: "inducer", fda_evidence: "label", fda_section: "§7.1 Drug Interactions", strength: "strong", mechanism: "外排", source: "DrugBank", source_id: "DB01045", source_url: "https://go.drugbank.com/drugs/DB01045", updated_at: "2026-12-10",
    also_affects_CYP3A4: true, note: "同时强诱导 CYP3A4，属于「P-gp + CYP3A4 双重调节剂」。" },

  /* 氟康唑 */
  { drug: "氟康唑", node: "CYP2C9", relation: "inhibitor", fda_evidence: "ddi_2_2", fda_section: "表2-2 中等（脚注e）", strength: "moderate", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "强抑制 CYP2C9，与华法林合用 INR 升高。" },
  { drug: "氟康唑", node: "CYP3A4", relation: "inhibitor", fda_evidence: "ddi_2_2", fda_section: "表2-2 中等（脚注e）", strength: "moderate", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "中效抑制 CYP3A4。" },
  { drug: "氟康唑", node: "CYP2C19", relation: "inhibitor", fda_evidence: "ddi_2_2", fda_section: "表2-2 强（脚注e）", strength: "strong", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "中效抑制 CYP2C19。",
    alt: [{ source: "部分文献", strength: "strong", note: "不同来源对氟康唑的 CYP2C19 抑制强度分级不一致。" }] },

  /* 洛伐他汀 / 阿托伐他汀 / 氟伐他汀 / 普伐他汀 / 瑞舒伐他汀 / 匹伐他汀 */
  { drug: "洛伐他汀", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00227", source_url: "https://go.drugbank.com/drugs/DB00227", updated_at: "2026-12-10", note: null },
  { drug: "洛伐他汀", node: "OATP1B1", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, mechanism: "摄取", source: "DrugBank", source_id: "DB00227", source_url: "https://go.drugbank.com/drugs/DB00227", updated_at: "2026-12-10",
    genotype_risk_magnitude: "高", exposure_increase_mechanism: "OATP1B1 功能降低（基因型或药物抑制）", note: "与辛伐他汀类似，SLCO1B1 功能降低时肌病风险升高。" },
  { drug: "阿托伐他汀", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB01076", source_url: "https://go.drugbank.com/drugs/DB01076", updated_at: "2026-12-10", note: null },
  { drug: "阿托伐他汀", node: "OATP1B1", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, mechanism: "摄取", source: "DrugBank", source_id: "DB01076", source_url: "https://go.drugbank.com/drugs/DB01076", updated_at: "2026-12-10",
    genotype_risk_magnitude: "中", exposure_increase_mechanism: "OATP1B1 功能降低（基因型或药物抑制）", note: "SLCO1B1 风险低于辛伐他汀，但仍是肌病风险的可控因素。" },
  { drug: "氟伐他汀", node: "CYP2C9", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB01095", source_url: "https://go.drugbank.com/drugs/DB01095", updated_at: "2026-12-10", note: "氟伐他汀主要经 CYP2C9 代谢。" },
  { drug: "氟伐他汀", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB01095", source_url: "https://go.drugbank.com/drugs/DB01095", updated_at: "2026-12-10", note: "CYP3A4 为次要途径。" },
  { drug: "氟伐他汀", node: "OATP1B1", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, mechanism: "摄取", source: "DrugBank", source_id: "DB01095", source_url: "https://go.drugbank.com/drugs/DB01095", updated_at: "2026-12-10",
    genotype_risk_magnitude: "中", exposure_increase_mechanism: "OATP1B1 功能降低（基因型或药物抑制）", note: null },
  { drug: "普伐他汀", node: "OATP1B1", relation: "substrate", fda_evidence: "ddi_3_1", fda_section: "表3-1（pravastatin）", strength: null, mechanism: "摄取", source: "DrugBank", source_id: "DB00175", source_url: "https://go.drugbank.com/drugs/DB00175", updated_at: "2026-12-10",
    genotype_risk_magnitude: "中", exposure_increase_mechanism: "OATP1B1 功能降低（基因型或药物抑制）", note: "几乎不经 CYP 代谢，CYP 介导的 DDI 风险低。" },
  { drug: "瑞舒伐他汀", node: "CYP2C9", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB01039", source_url: "https://go.drugbank.com/drugs/DB01039", updated_at: "2026-12-10", note: "CYP2C9 代谢仅占约 10%，非主要途径。" },
  { drug: "瑞舒伐他汀", node: "OATP1B1", relation: "substrate", fda_evidence: "ddi_3_1", fda_section: "表3-1（rosuvastatin）", strength: null, mechanism: "摄取", source: "DrugBank", source_id: "DB01039", source_url: "https://go.drugbank.com/drugs/DB01039", updated_at: "2026-12-10",
    genotype_risk_magnitude: "中", exposure_increase_mechanism: "OATP1B1 功能降低（基因型或药物抑制）", note: null },
  { drug: "匹伐他汀", node: "UGT1A1", relation: "substrate", fda_evidence: "", fda_section: "", strength: null, source: "DrugBank", source_id: "DB08860", source_url: "https://go.drugbank.com/drugs/DB08860", updated_at: "2026-12-10", note: "以 UGT 葡萄糖醛酸化为主，几乎不经 CYP3A4。FDA 仅确认 OATP1B1 底物；葡糖醛酸化以 UGT1A3/2B7 为主，非 UGT1A1。" },
  { drug: "匹伐他汀", node: "OATP1B1", relation: "substrate", fda_evidence: "ddi_3_1", fda_section: "表3-1（pitavastatin）", strength: null, mechanism: "摄取", source: "DrugBank", source_id: "DB08860", source_url: "https://go.drugbank.com/drugs/DB08860", updated_at: "2026-12-10",
    genotype_risk_magnitude: "中", exposure_increase_mechanism: "OATP1B1 功能降低（基因型或药物抑制）", note: null },

  /* 唑类抗真菌药 */
  { drug: "伏立康唑", node: "CYP2C19", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00582", source_url: "https://go.drugbank.com/drugs/DB00582", updated_at: "2026-12-10", note: "CYP2C19 是主要代谢酶，基因多态性显著影响暴露。" },
  { drug: "伏立康唑", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00582", source_url: "https://go.drugbank.com/drugs/DB00582", updated_at: "2026-12-10", note: null },
  { drug: "伏立康唑", node: "CYP2C9", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00582", source_url: "https://go.drugbank.com/drugs/DB00582", updated_at: "2026-12-10", note: null },
  { drug: "伏立康唑", node: "CYP3A4", relation: "inhibitor", fda_evidence: "label", fda_section: "§7.1 Drug Interactions", strength: "strong", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "强抑制 CYP3A4。" },
  { drug: "伏立康唑", node: "CYP2C19", relation: "inhibitor", fda_evidence: "label", fda_section: "§7.1 Drug Interactions", strength: "moderate", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: null },
  { drug: "伏立康唑", node: "CYP2C9", relation: "inhibitor", fda_evidence: "label", fda_section: "§7.1 Drug Interactions", strength: "moderate", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: null },
  { drug: "伊曲康唑", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB01167", source_url: "https://go.drugbank.com/drugs/DB01167", updated_at: "2026-12-10", note: null },
  { drug: "伊曲康唑", node: "CYP3A4", relation: "inhibitor", fda_evidence: "ddi_2_2", fda_section: "表2-2 强", strength: "strong", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "强抑制 CYP3A4。" },
  { drug: "伊曲康唑", node: "P-gp", relation: "inhibitor", fda_evidence: "label", fda_section: "§7.1 Drug Interactions", strength: null, mechanism: "外排", source: "DrugBank", source_id: "DB01167", source_url: "https://go.drugbank.com/drugs/DB01167", updated_at: "2026-12-10",
    also_affects_CYP3A4: true, note: "同时强抑制 CYP3A4，属于「P-gp + CYP3A4 双重调节剂」。" },
  { drug: "艾沙康唑", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: null, source_url: null, updated_at: "2026-12-10",
    note: "艾沙康唑以水溶性前药艾沙康唑硫酸酯（isavuconazonium）给药，体内迅速转化为艾沙康唑；DrugBank 收录的是前药条目。" },
  { drug: "艾沙康唑", node: "CYP3A4", relation: "inhibitor", fda_evidence: "label", fda_section: "§7.1 Drug Interactions", strength: "moderate", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "中效抑制 CYP3A4。" },

  /* 苯二氮䓬类 */
  { drug: "阿普唑仑", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00404", source_url: "https://go.drugbank.com/drugs/DB00404", updated_at: "2026-12-10", note: null },
  { drug: "奥沙西泮", node: "UGT1A1", relation: "substrate", fda_evidence: "", fda_section: "", strength: null, source: "DrugBank", source_id: "DB00842", source_url: "https://go.drugbank.com/drugs/DB00842", updated_at: "2026-12-10", note: "经葡萄糖醛酸结合，CYP 依赖低。FDA 未指定 UGT 亚型；主要为 UGT2B15/1A9 葡糖醛酸结合。" },
  { drug: "劳拉西泮", node: "UGT1A1", relation: "substrate", fda_evidence: "", fda_section: "", strength: null, source: "DrugBank", source_id: "DB00186", source_url: "https://go.drugbank.com/drugs/DB00186", updated_at: "2026-12-10", note: "经葡萄糖醛酸结合，CYP 依赖低。FDA 未指定 UGT 亚型；主要为 UGT2B7 葡糖醛酸结合。" },

  /* 抗癫痫药 */
  { drug: "苯妥英", node: "CYP2C9", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00252", source_url: "https://go.drugbank.com/drugs/DB00252", updated_at: "2026-12-10", note: "CYP2C9 为主要代谢酶。" },
  { drug: "苯妥英", node: "CYP2C19", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00252", source_url: "https://go.drugbank.com/drugs/DB00252", updated_at: "2026-12-10", note: "CYP2C19 为次要代谢酶。" },
  { drug: "苯妥英", node: "CYP3A4", relation: "inducer", fda_evidence: "ddi_2_3", fda_section: "表2-3 强（脚注c）", strength: "strong", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "强诱导 CYP3A4。" },
  { drug: "苯妥英", node: "CYP2C9", relation: "inducer", fda_evidence: "", fda_section: "", strength: "moderate", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "FDA 表2-3 脚注c 仅列 CYP1A2 / CYP2C19 中等诱导，未列 CYP2C9。" },
  { drug: "苯巴比妥", node: "CYP2C9", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB01174", source_url: "https://go.drugbank.com/drugs/DB01174", updated_at: "2026-12-10", note: null },
  { drug: "苯巴比妥", node: "CYP2C19", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB01174", source_url: "https://go.drugbank.com/drugs/DB01174", updated_at: "2026-12-10", note: null },
  { drug: "苯巴比妥", node: "CYP3A4", relation: "inducer", fda_evidence: "", fda_section: "", strength: "strong", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "FDA 索引诱导剂表未收录本药，分级依据为药品说明书" },
  { drug: "苯巴比妥", node: "CYP2C9", relation: "inducer", fda_evidence: "", fda_section: "", strength: "moderate", source: "FDA 指南", source_id: null, source_url: null, updated_at: "2026-12-10", note: "FDA 索引诱导剂表（表2-3）未收录本药，依据为药品说明书。" },

  /* II相标杆：伊立替康 / 异烟肼 / 硫唑嘌呤 */
  { drug: "伊立替康", node: "UGT1A1", relation: "substrate", fda_evidence: "label", fda_section: "§12.5 Pharmacogenomics", strength: null, source: "DrugBank", source_id: "DB00762", source_url: "https://go.drugbank.com/drugs/DB00762", updated_at: "2026-12-10",
    phenotype_sensitivity: "高",
    note: "UGT1A1 慢代谢者（尤其 *28 纯合或 *6 携带者）严重中性粒细胞减少风险升高约 2–4 倍，严重腹泻风险升高约 2–6 倍；已有基于基因型的前瞻性剂量调整证据。" },
  { drug: "伊立替康", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00762", source_url: "https://go.drugbank.com/drugs/DB00762", updated_at: "2026-12-10", note: "CYP3A4 为次要代谢途径。" },
  { drug: "异烟肼", node: "NAT2", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00951", source_url: "https://go.drugbank.com/drugs/DB00951", updated_at: "2026-12-10",
    phenotype_relevance: "慢乙酰化者肝毒性风险显著升高",
    evidence_or: "校正 OR 2.43（慢 vs 快乙酰化，2026 年前瞻性队列 n=894）",
    effect_size: "慢乙酰化者异烟肼 AUC 约升高 2 倍",
    note: "慢乙酰化者占 32.4%，肝毒性发生率 15.2%；6A/6A 与 7B/7B 基因型风险更高（aOR 1.84 与 4.46），4/4 具保护性（aOR 0.33）。经 NAT2 乙酰化，慢乙酰化者暴露升高。" },
  { drug: "硫唑嘌呤", node: "TPMT/NUDT15", relation: "substrate", fda_evidence: "pgx", fda_section: "表1（TPMT / NUDT15）", strength: null, source: "CPIC 指南（2025）", source_id: "DB00993", source_url: "https://go.drugbank.com/drugs/DB00993", updated_at: "2026-12-10",
    phenotype_relevance: "TPMT 与 NUDT15 均无功能等位基因者面临危及生命的骨髓抑制",
    effect_size: "双中间代谢者起始剂量降至常规剂量的 20%–50%",
    note: "硫唑嘌呤、巯嘌呤、硫鸟嘌呤均属硫嘌呤类；TPMT 与 NUDT15 必须成对评估。" },

  /* 转运体标杆：地高辛 / 环孢素 */
  { drug: "地高辛", node: "P-gp", relation: "substrate", fda_evidence: "ddi_3_1", fda_section: "表3-1（digoxin）", strength: null, mechanism: "外排", source: "DrugBank", source_id: "DB00390", source_url: "https://go.drugbank.com/drugs/DB00390", updated_at: "2026-12-10",
    note: "肾脏 P-gp 探针底物；几乎不经 CYP 代谢。" },
  { drug: "环孢素", node: "OATP1B1", relation: "inhibitor", fda_evidence: "ddi_3_1", fda_section: "表3-1（cyclosporine）", strength: null, mechanism: "摄取", source: "DrugBank", source_id: "DB00091", source_url: "https://go.drugbank.com/drugs/DB00091", updated_at: "2026-12-10",
    exposure_increase_mechanism: "OATP1B1 功能降低（基因型或药物抑制）",
    note: "抑制 OATP1B1，使他汀肝摄取减少、全身暴露升高；与 SLCO1B1 基因型效应共享同一表型终点。" },
  { drug: "环孢素", node: "CYP3A4", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, source: "DrugBank", source_id: "DB00091", source_url: "https://go.drugbank.com/drugs/DB00091", updated_at: "2026-12-10", note: null },
  { drug: "环孢素", node: "P-gp", relation: "substrate", fda_evidence: "label", fda_section: "§12.3 Pharmacokinetics", strength: null, mechanism: "外排", source: "DrugBank", source_id: "DB00091", source_url: "https://go.drugbank.com/drugs/DB00091", updated_at: "2026-12-10",
    also_affects_CYP3A4: true, note: "同时是 CYP3A4 底物，属于「P-gp + CYP3A4 双重机制」药物。" }
];

/* ---------- 药物实体（Drug Entity） ---------- */
const drugEntities = {
  "奥美拉唑": { drug_class: ["质子泵抑制剂"], drugbank_id: "DB00338", is_prodrug: true, activation_enzyme: null, activation_note: "在胃酸中活化（酸催化，非 CYP）", activation_step_count: 1, genotype_gated_risk: false, is_nti: false, main_node: "CYP2C19", cyp3a4_substrate: true, elimination: "CYP2C19 / CYP3A4 氧化灭活", clinical_point: "CYP2C19 抑制剂，与氯吡格雷合用可降低其活化", coverage: "core" },
  "华法林": { drug_class: ["香豆素类抗凝药"], drugbank_id: "DB00682", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: true, nti_note: "2025 年中国窄治疗指数药物专家共识收录", main_node: "CYP2C9", cyp3a4_substrate: true, elimination: "S-体经 CYP2C9，R-体经 CYP1A2 / CYP3A4", clinical_point: "治疗窗窄；S-体活性更强，酶抑制/诱导对 INR 影响大", coverage: "core" },
  "卡马西平": { drug_class: ["抗癫痫药"], drugbank_id: "DB00564", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: true, nti_note: "2025 年中国窄治疗指数药物专家共识收录", main_node: "CYP3A4", cyp3a4_substrate: true, elimination: "CYP3A4 生成活性环氧化物", clinical_point: "强诱导剂且有自身诱导；合用药代谢加速", coverage: "core" },
  "氯吡格雷": { drug_class: ["抗血小板药"], drugbank_id: "DB00758", is_prodrug: true, activation_enzyme: "CYP2C19", activation_note: "两步氧化活化；CYP2C19 贯穿两步，CYP3A4 主导第二步", activation_step_count: 2, genotype_gated_risk: false, is_nti: false, main_node: "CYP2C19", cyp3a4_substrate: true, elimination: "约 85% 酯酶水解为无活性羧酸；约 15% 经两步氧化活化", clinical_point: "双步活化前药；CYP2C19 缺失等位基因携带者抗血小板效应减弱", coverage: "core" },
  "辛伐他汀": { drug_class: ["他汀类"], drugbank_id: "DB00641", is_prodrug: true, activation_enzyme: "羧酸酯酶", activation_note: "内酯型前药，经羧酸酯酶水解为活性羟基酸（不经 CYP）", activation_step_count: 1, genotype_gated_risk: false, is_nti: false, main_node: "CYP3A4", cyp3a4_substrate: true, elimination: "CYP3A4 氧化；OATP1B1 介导肝摄取", clinical_point: "CYP3A4 底物 + OATP1B1 底物；与强抑制剂合用肌病风险高", coverage: "core" },
  "地西泮": { drug_class: ["苯二氮䓬类"], drugbank_id: "DB00829", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "CYP2C19", cyp3a4_substrate: true, elimination: "CYP2C19 生成去甲地西泮，再经 CYP3A4 生成奥沙西泮", clinical_point: "CYP 依赖型苯二氮䓬；被抑制后镇静延长", coverage: "core" },
  "可待因": { drug_class: ["阿片类镇痛药"], drugbank_id: "DB00318", is_prodrug: true, activation_enzyme: "CYP2D6", activation_note: "经 CYP2D6 O-脱甲基化生成吗啡（单步活化）", activation_step_count: 1, genotype_gated_risk: true, is_nti: false, main_node: "CYP2D6", cyp3a4_substrate: true, elimination: "CYP2D6 生成吗啡（活化）；CYP3A4 生成去甲可待因（灭活）", clinical_point: "单步活化 + 基因型门控高风险；超快代谢者可致呼吸抑制", coverage: "core" },
  "茶碱": { drug_class: ["甲基黄嘌呤类"], drugbank_id: "DB00277", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: true, nti_note: "2025 年中国窄治疗指数药物专家共识收录", main_node: "CYP1A2", cyp3a4_substrate: false, elimination: "CYP1A2 氧化灭活", clinical_point: "治疗窗窄；CYP1A2 被抑制易中毒，吸烟诱导则疗效不足", coverage: "core" },
  "硝苯地平": { drug_class: ["二氢吡啶类钙通道阻滞剂"], drugbank_id: "DB01115", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "CYP3A4", cyp3a4_substrate: true, elimination: "CYP3A4 氧化灭活", clinical_point: "CYP3A4 底物；被抑制可致低血压，被诱导则降压不足", coverage: "core" },
  "咪达唑仑": { drug_class: ["苯二氮䓬类"], drugbank_id: "DB00683", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "CYP3A4", cyp3a4_substrate: true, elimination: "CYP3A4 生成无活性羟基代谢物", clinical_point: "CYP3A4 探针底物；首过效应强，对 3A4 活性变化最敏感", coverage: "core" },
  "酮康唑": { drug_class: ["唑类抗真菌药"], drugbank_id: "DB01026", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "CYP3A4", cyp3a4_substrate: true, elimination: "CYP3A4 氧化；强抑制 CYP3A4 与 P-gp", clinical_point: "CYP3A4 强抑制剂；口服因肝毒性大幅限用", coverage: "core" },
  "利福平": { drug_class: ["利福霉素类"], drugbank_id: "DB01045", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "CYP3A4", cyp3a4_substrate: true, elimination: "去乙酰化以肝酯酶为主；强诱导 CYP3A4 / 2C9 / 2C19 / 1A2 与 P-gp", clinical_point: "强诱导剂；3–7 天起效，停药约 2 周消退", coverage: "core" },
  "氟康唑": { drug_class: ["唑类抗真菌药"], drugbank_id: "DB00196", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "CYP2C9", cyp3a4_substrate: false, elimination: "约 80% 以原型经肾排泄；CYP 氧化仅约 11%", clinical_point: "CYP2C9 强抑制剂、CYP3A4 / 2C19 中效抑制剂", coverage: "core" },

  /* 第一组：类别代表药 */
  "洛伐他汀": { drug_class: ["他汀类"], drugbank_id: "DB00227", is_prodrug: true, activation_enzyme: "羧酸酯酶", activation_note: "内酯型前药，经羧酸酯酶水解活化", activation_step_count: 1, genotype_gated_risk: false, is_nti: false, main_node: "CYP3A4", cyp3a4_substrate: true, elimination: "CYP3A4 氧化；OATP1B1 介导肝摄取", clinical_point: "与辛伐他汀类似，与强 CYP3A4 抑制剂合用风险高", coverage: "reference" },
  "阿托伐他汀": { drug_class: ["他汀类"], drugbank_id: "DB01076", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "CYP3A4", cyp3a4_substrate: true, elimination: "CYP3A4 氧化；OATP1B1 介导肝摄取", clinical_point: "CYP3A4 底物；半衰期长，相互作用持续时间更久", coverage: "reference" },
  "氟伐他汀": { drug_class: ["他汀类"], drugbank_id: "DB01095", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "CYP2C9", cyp3a4_substrate: true, elimination: "CYP2C9 为主，CYP3A4 次要", clinical_point: "以 CYP2C9 为主，相互作用模式与辛伐他汀不同", coverage: "reference" },
  "普伐他汀": { drug_class: ["他汀类"], drugbank_id: "DB00175", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "OATP1B1", cyp3a4_substrate: false, elimination: "几乎不经 CYP；经胆汁与肾排泄", clinical_point: "几乎不依赖 CYP，CYP 介导的 DDI 风险低", coverage: "reference" },
  "瑞舒伐他汀": { drug_class: ["他汀类"], drugbank_id: "DB01039", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "OATP1B1", cyp3a4_substrate: false, elimination: "CYP2C9 代谢仅约 10%；以原型经胆汁与肾排泄", clinical_point: "CYP 依赖低；OATP1B1 是主要处置通路", coverage: "reference" },
  "匹伐他汀": { drug_class: ["他汀类"], drugbank_id: "DB08860", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "UGT1A1", cyp3a4_substrate: false, elimination: "以 UGT 葡萄糖醛酸化为主", clinical_point: "UGT 为主，几乎不经 CYP3A4", coverage: "reference" },
  "伏立康唑": { drug_class: ["唑类抗真菌药"], drugbank_id: "DB00582", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: true, nti_note: "2025 年中国窄治疗指数药物专家共识收录", main_node: "CYP2C19", cyp3a4_substrate: true, elimination: "CYP2C19 为主，CYP3A4 / CYP2C9 参与", clinical_point: "CYP3A4 强抑制剂，同时是 CYP2C19 / 2C9 / 3A4 底物；非线性动力学，需 TDM", coverage: "reference" },
  "伊曲康唑": { drug_class: ["唑类抗真菌药"], drugbank_id: "DB01167", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "CYP3A4", cyp3a4_substrate: true, elimination: "CYP3A4 氧化生成活性羟基代谢物", clinical_point: "CYP3A4 强抑制剂，兼抑制 P-gp", coverage: "reference" },
  "艾沙康唑": { drug_class: ["唑类抗真菌药"], drugbank_id: null, is_prodrug: false, activation_enzyme: null, activation_note: "给药形式为水溶性前药艾沙康唑硫酸酯，体内迅速转化为艾沙康唑", activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "CYP3A4", cyp3a4_substrate: true, elimination: "CYP3A4 代谢", clinical_point: "CYP3A4 底物兼中效抑制剂", coverage: "reference" },
  "阿普唑仑": { drug_class: ["苯二氮䓬类"], drugbank_id: "DB00404", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "CYP3A4", cyp3a4_substrate: true, elimination: "CYP3A4 氧化", clinical_point: "CYP3A4 底物，与强抑制剂合用镇静延长", coverage: "reference" },
  "奥沙西泮": { drug_class: ["苯二氮䓬类"], drugbank_id: "DB00842", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "UGT1A1", cyp3a4_substrate: false, elimination: "葡萄糖醛酸结合（UGT2B15 为主）", clinical_point: "CYP 依赖低，与唑类抗真菌药相互作用风险显著低于地西泮", coverage: "reference" },
  "劳拉西泮": { drug_class: ["苯二氮䓬类"], drugbank_id: "DB00186", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: false, main_node: "UGT1A1", cyp3a4_substrate: false, elimination: "葡萄糖醛酸结合（UGT2B15 为主）", clinical_point: "CYP 依赖低，肝功能受损时相对安全", coverage: "reference" },
  "苯妥英": { drug_class: ["抗癫痫药"], drugbank_id: "DB00252", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: true, nti_note: "2025 年中国窄治疗指数药物专家共识收录", main_node: "CYP2C9", cyp3a4_substrate: false, elimination: "CYP2C9 为主，CYP2C19 次要", clinical_point: "酶诱导型抗癫痫药；饱和动力学，需 TDM", coverage: "reference" },
  "苯巴比妥": { drug_class: ["抗癫痫药"], drugbank_id: "DB01174", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: true, nti_note: "2025 年中国窄治疗指数药物专家共识收录", main_node: "CYP3A4", cyp3a4_substrate: false, elimination: "CYP2C9 / CYP2C19 氧化；强诱导 CYP3A4 与 UGT", clinical_point: "酶诱导型抗癫痫药，合用药代谢加速", coverage: "reference" },

  /* 第二组：II相 / 转运体标杆 */
  "伊立替康": { drug_class: ["拓扑异构酶I抑制剂"], drugbank_id: "DB00762", is_prodrug: true, activation_enzyme: "羧酸酯酶", activation_note: "经羧酸酯酶水解生成活性 SN-38；SN-38 再经 UGT1A1 灭活", activation_step_count: 1, genotype_gated_risk: true, is_nti: false, main_node: "UGT1A1", cyp3a4_substrate: true, elimination: "活性代谢物 SN-38 经 UGT1A1 葡萄糖醛酸化灭活", clinical_point: "UGT1A1 基因剂量效应标杆；慢代谢者毒性显著升高", coverage: "reference" },
  "异烟肼": { drug_class: ["抗结核药"], drugbank_id: "DB00951", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: true, is_nti: false, main_node: "NAT2", cyp3a4_substrate: false, elimination: "NAT2 乙酰化灭活", clinical_point: "NAT2 慢乙酰化者肝毒性风险显著升高（校正 OR 2.43）", coverage: "reference" },
  "硫唑嘌呤": { drug_class: ["免疫抑制剂"], drugbank_id: "DB00993", is_prodrug: true, activation_enzyme: null, activation_note: "经硫嘌呤代谢通路生成 6-TGN（疗效与毒性终点）", activation_step_count: 1, genotype_gated_risk: true, is_nti: false, main_node: "TPMT/NUDT15", cyp3a4_substrate: false, elimination: "TPMT / NUDT15 共同决定 6-TGN 与 6-MMP 的生成比例", clinical_point: "TPMT 与 NUDT15 必须成对评估；双缺陷者需大幅减量", coverage: "reference" },
  "地高辛": { drug_class: ["强心苷"], drugbank_id: "DB00390", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: true, nti_note: "2025 年中国窄治疗指数药物专家共识收录", main_node: "P-gp", cyp3a4_substrate: false, elimination: "P-gp 介导外排；几乎不经 CYP 代谢", clinical_point: "P-gp 探针底物；与 P-gp + CYP3A4 双重调节剂合用风险显著", coverage: "reference" },
  "环孢素": { drug_class: ["免疫抑制剂"], drugbank_id: "DB00091", is_prodrug: false, activation_enzyme: null, activation_note: null, activation_step_count: 0, genotype_gated_risk: false, is_nti: true, nti_note: "2025 年中国窄治疗指数药物专家共识收录", main_node: "CYP3A4", cyp3a4_substrate: true, elimination: "CYP3A4 代谢；P-gp 底物；抑制 OATP1B1", clinical_point: "抑制 OATP1B1 使他汀暴露升高，与 SLCO1B1 基因型效应叠加", coverage: "reference" }
};

/* ---------- 受控词表：药物类别 ---------- */
const drugClasses = {
  "他汀类": { order: 1, featured: true,
    blurb: "类别内部药动学异质性最显著：同为「他汀」，CYP3A4 底物与非底物的相互作用风险截然不同。",
    heterogeneity: "辛伐他汀、洛伐他汀、阿托伐他汀经 CYP3A4；氟伐他汀经 CYP2C9；普伐他汀、瑞舒伐他汀、匹伐他汀几乎不依赖 CYP3A4。" },
  "唑类抗真菌药": { order: 2, featured: true,
    blurb: "这一类别本身就是一张「抑制剂谱」差异图谱。",
    heterogeneity: "伏立康唑：强抑制 3A4 + 2C19/2C9/3A4 底物；氟康唑：强抑制 2C9、中效抑制 3A4/2C19；伊曲康唑、酮康唑：强抑制 3A4；艾沙康唑：3A4 底物 + 中效抑制剂。" },
  "苯二氮䓬类": { order: 3, featured: true,
    blurb: "CYP 依赖型与葡萄糖醛酸结合型成员，与唑类抗真菌药的相互作用风险差距悬殊。",
    heterogeneity: "地西泮、咪达唑仑、阿普唑仑经 CYP 代谢；奥沙西泮、劳拉西泮经葡萄糖醛酸结合，CYP 依赖低。" },
  "抗癫痫药": { order: 4, featured: true,
    blurb: "应区分「酶诱导型」与「非酶诱导型」抗癫痫药。",
    heterogeneity: "卡马西平、苯妥英、苯巴比妥是经典 CYP3A4 诱导剂；本页未收录非诱导型抗癫痫药（如丙戊酸、左乙拉西坦），属覆盖边界。" },
  "质子泵抑制剂": { order: 5, featured: false, blurb: "以奥美拉唑为代表，同时是 CYP2C19 的底物与抑制剂。", heterogeneity: null },
  "抗血小板药": { order: 6, featured: false, blurb: "以氯吡格雷为代表，是双步活化前药的教科书案例。", heterogeneity: null },
  "香豆素类抗凝药": { order: 7, featured: false, blurb: "以华法林为代表，治疗窗窄且存在对映体活性差异。", heterogeneity: null },
  "甲基黄嘌呤类": { order: 8, featured: false, blurb: "以茶碱为代表，治疗窗窄，主要经 CYP1A2 代谢。", heterogeneity: null },
  "二氢吡啶类钙通道阻滞剂": { order: 9, featured: false, blurb: "以硝苯地平为代表，是 CYP3A4 底物敏感性的经典案例。", heterogeneity: null },
  "阿片类镇痛药": { order: 10, featured: false, blurb: "以可待因为代表，是单步活化 + 基因型门控风险的案例。", heterogeneity: null },
  "利福霉素类": { order: 11, featured: false, blurb: "以利福平为代表，是最强的外源性酶诱导剂之一。", heterogeneity: null },
  "拓扑异构酶I抑制剂": { order: 12, featured: false, blurb: "以伊立替康为代表，是 UGT1A1 基因剂量效应的标杆。", heterogeneity: null },
  "抗结核药": { order: 13, featured: false, blurb: "以异烟肼为代表，是 NAT2 表型—毒性关联的定量案例。", heterogeneity: null },
  "免疫抑制剂": { order: 14, featured: false, blurb: "硫唑嘌呤（TPMT/NUDT15）与环孢素（OATP1B1 / CYP3A4 / P-gp）。", heterogeneity: null },
  "强心苷": { order: 15, featured: false, blurb: "以地高辛为代表，是 P-gp 探针底物与治疗窗窄药物。", heterogeneity: null }
};

/* ---------- 受控词表：角色标签 ---------- */
const drugRoles = {
  "前药": { order: 1,
    blurb: "需经代谢活化才起效；活化酶被抑制会降低疗效，被诱导可能增加活化或毒性。",
    derived: "is_prodrug = true" },
  "多步活化前药": { order: 2,
    blurb: "活化需要两步以上氧化；同一种酶在不同步骤中的贡献不同。",
    derived: "activation_step_count > 1" },
  "强抑制剂": { order: 3,
    blurb: "对某一代谢酶的抑制达到 FDA「强」档；合用底物暴露显著升高。",
    derived: "isInhibitorOf.strength = strong" },
  "治疗窗窄": { order: 4,
    blurb: "有效浓度与中毒浓度接近，酶活性变化即可导致疗效不足或毒性。",
    derived: "is_nti = true（2025 年中国窄治疗指数药物专家共识）" },
  "表型依赖型毒性": { order: 5,
    blurb: "基因型决定的表型分层直接改变毒性风险：NAT2 慢乙酰化、TPMT/NUDT15 缺陷、UGT1A1 慢代谢、CYP2D6 超快代谢。",
    derived: "genotype_gated_risk = true 或关系上挂载 phenotype_relevance / phenotype_sensitivity" }
};

/* ========================= 查询helper ========================= */

function getRelationsOfDrug(drug) {
  return drugNodeRelations.filter((rel) => rel.drug === drug);
}

function getRelationsOfNode(nodeId) {
  return drugNodeRelations.filter((rel) => rel.node === nodeId);
}

function getEdgesOfDrug(drug) {
  return metabolicEdges.filter((edge) => edge.from === drug || edge.to === drug);
}

function getEdgesOfNode(nodeId) {
  return metabolicEdges.filter((edge) => edge.node === nodeId);
}

function getDrugsOfClass(className) {
  return Object.keys(drugEntities).filter((drug) => (drugEntities[drug].drug_class || []).includes(className));
}

function getStrongInhibitorRelations() {
  return drugNodeRelations.filter((rel) => rel.relation === "inhibitor" && rel.strength === "strong");
}

function getStrongInducerRelations() {
  return drugNodeRelations.filter((rel) => rel.relation === "inducer" && rel.strength === "strong");
}

function isStrongInhibitor(drug) {
  return getStrongInhibitorRelations().some((rel) => rel.drug === drug);
}

function getRolesOfDrug(drug) {
  const entity = drugEntities[drug];
  if (!entity) return [];
  const roles = [];
  if (entity.is_prodrug) roles.push("前药");
  if ((entity.activation_step_count || 0) > 1) roles.push("多步活化前药");
  if (isStrongInhibitor(drug)) roles.push("强抑制剂");
  if (entity.is_nti) roles.push("治疗窗窄");
  const phenotypeRelation = getRelationsOfDrug(drug).find((rel) => rel.phenotype_relevance || rel.phenotype_sensitivity);
  if (entity.genotype_gated_risk || phenotypeRelation) roles.push("表型依赖型毒性");
  return roles;
}

function getDrugsOfRole(roleName) {
  return Object.keys(drugEntities).filter((drug) => getRolesOfDrug(drug).includes(roleName));
}

/* 处置步骤链：从药物出发沿有向边向下游遍历，按「步骤 + 起点 + 终点」聚合，
 * 每组内按贡献比例降序排列。同一药物的不同分支（如可待因的活化 / 灭活）各自成组。 */
function getActivationChain(drug) {
  const edgesByFrom = new Map();
  metabolicEdges.forEach((edge) => {
    if (!edgesByFrom.has(edge.from)) edgesByFrom.set(edge.from, []);
    edgesByFrom.get(edge.from).push(edge);
  });

  const collected = [];
  const seenEdges = new Set();
  const visited = new Set([drug]);
  let frontier = [drug];

  while (frontier.length) {
    const next = [];
    frontier.forEach((source) => {
      (edgesByFrom.get(source) || []).forEach((edge) => {
        const key = `${edge.step}|${edge.from}|${edge.to}|${edge.node}`;
        if (seenEdges.has(key)) return;
        seenEdges.add(key);
        collected.push(edge);
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          next.push(edge.to);
        }
      });
    });
    frontier = next;
  }

  const groups = new Map();
  collected.forEach((edge) => {
    const key = `${edge.step}|${edge.from}|${edge.to}`;
    if (!groups.has(key)) {
      groups.set(key, { step: edge.step, from: edge.from, to: edge.to, effect: edge.effect, contributions: [] });
    }
    groups.get(key).contributions.push({ node: edge.node, contribution: edge.contribution, note: edge.note });
  });

  return Array.from(groups.values())
    .sort((a, b) => a.step - b.step
      || (a.effect === "活化" ? 0 : 1) - (b.effect === "活化" ? 0 : 1))
    .map((group) => ({
      ...group,
      contributions: group.contributions
        .slice()
        .sort((a, b) => (b.contribution || 0) - (a.contribution || 0))
    }));
}

/* 代谢物显示名与活性（边上的 to 是代谢物节点的键） */
function getMetaboliteInfo(key) {
  return metaboliteNodes[key] || { name: key, activity: null };
}

/* 通路节点显示名 */
function getNodeLabel(nodeId) {
  return pathwayNodes[nodeId] ? pathwayNodes[nodeId].label : nodeId;
}

/* 某一药物在某节点上的底物关系是否带步骤标注（用于酶视图区分「步骤1/步骤2」） */
function getSubstrateStepLabel(drug, nodeId) {
  const rel = drugNodeRelations.find((entry) => entry.drug === drug && entry.node === nodeId && entry.relation === "substrate");
  return rel && rel.step ? rel.step : null;
}
