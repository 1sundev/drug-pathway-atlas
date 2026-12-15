'use strict';

const drugData = {
  "奥美拉唑": {
    name: "奥美拉唑",
    mainEnzyme: "CYP2C19",
    subEnzyme: "CYP3A4",
    products: [
      { name: "5-羟基奥美拉唑", alias: "5'-O-去甲基奥美拉唑", via: "CYP2C19", active: "无活性" },
      { name: "奥美拉唑砜", via: "CYP3A4", active: "无活性" }
    ],
    role: "CYP2C19 抑制剂",
    asPerpetrator: "抑制 CYP2C19，导致合用药代谢受阻",
    asSubstrate: "作为底物被 CYP2C19/3A4 代谢",
    clinicalExamples: ["奥美拉唑 + 氯吡格雷（抑制CYP2C19）→ 氯吡格雷活化减少，抗血小板作用下降"],
    clinicalMeaning: "合用药代谢受阻；一般底物浓度↑，前药如氯吡格雷活化↓"
  },
  "华法林": {
    name: "华法林",
    mainEnzyme: "CYP2C9",
    subEnzyme: "CYP1A2, CYP3A4",
    products: [
      { name: "7-羟基华法林", via: "CYP2C9", active: "无活性" },
      { name: "6-羟基华法林", via: "CYP1A2/CYP3A4", active: "无活性" }
    ],
    role: "CYP2C9 底物（本身非抑制剂/诱导剂）",
    asPerpetrator: "无显著影响",
    asSubstrate: "作为底物被 CYP2C9 代谢",
    clinicalExamples: [
      "华法林 + 氟康唑（抑制CYP2C9）→ 华法林代谢变慢，INR升高，出血风险↑",
      "华法林 + 卡马西平/利福平（诱导CYP2C9）→ 华法林代谢加速 → 抗凝不足、血栓风险↑"
    ],
    clinicalMeaning: "被抑制→代谢变慢→抗凝增强→出血风险↑；被诱导→抗凝不足→血栓风险↑"
  },
  "卡马西平": {
    name: "卡马西平",
    mainEnzyme: "CYP3A4",
    subEnzyme: "无",
    products: [
      { name: "卡马西平-10,11-环氧化物", via: "CYP3A4", active: "有活性，也与过敏反应相关", activeShort: "有活性 · 过敏相关" }
    ],
    role: "CYP3A4 强诱导剂",
    asPerpetrator: "诱导 CYP3A4，导致合用药代谢加速",
    asSubstrate: "作为底物被 CYP3A4 代谢",
    clinicalExamples: [
      "卡马西平 + 口服避孕药 → 雌激素代谢加速 → 避孕失败",
      "卡马西平 + 华法林 → 华法林代谢加速 → 抗凝不足、血栓风险↑"
    ],
    clinicalMeaning: "本身是强诱导剂，会加速其他药物代谢，导致药效下降"
  },
  "氯吡格雷": {
    name: "氯吡格雷",
    mainEnzyme: "CYP2C19",
    subEnzyme: "CYP3A4",
    products: [
      { name: "活性硫醇代谢物", via: "CYP2C19", active: "有活性，抗血小板作用", activeShort: "有活性 · 抗血小板" }
    ],
    role: "CYP2C19 底物 · 前药",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "作为前药经 CYP2C19 活化为活性硫醇代谢物",
    clinicalExamples: ["奥美拉唑 + 氯吡格雷（抑制CYP2C19）→ 活化↓，抗血小板作用↓"],
    clinicalMeaning: "前药需经 CYP2C19 活化才起效 → 该酶被抑制 → 活化↓ → 抗血小板作用↓"
  },
  "辛伐他汀": {
    name: "辛伐他汀",
    mainEnzyme: "CYP3A4",
    subEnzyme: "无",
    products: [
      { name: "6'-羟基辛伐他汀等（弱活性）", via: "CYP3A4", active: "有活性（弱于原药）", activeShort: "有弱活性" }
    ],
    role: "CYP3A4 底物",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "作为底物被 CYP3A4 代谢",
    clinicalExamples: ["克拉霉素/伊曲康唑（强抑制CYP3A4）+ 辛伐他汀 → 浓度↑，肌病风险↑"],
    clinicalMeaning: "CYP3A4 被抑制 → 血药浓度↑ → 肌病、横纹肌溶解风险↑"
  },
  "地西泮": {
    name: "地西泮",
    mainEnzyme: "CYP2C19",
    subEnzyme: "CYP3A4",
    products: [
      { name: "去甲地西泮", via: "CYP2C19", active: "有活性，长效", activeShort: "有活性 · 长效" },
      { name: "奥沙西泮", via: "CYP3A4（经去甲地西泮）", active: "有活性", activeShort: "有活性" }
    ],
    role: "CYP2C19 底物",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "作为底物被 CYP2C19/3A4 代谢",
    clinicalExamples: ["奥美拉唑（抑制CYP2C19）+ 地西泮 → 镇静时间延长"],
    clinicalMeaning: "CYP2C19 被抑制 → 血药浓度↑ → 镇静作用延长、宿醉感"
  },
  "可待因": {
    name: "可待因",
    mainEnzyme: "CYP2D6",
    subEnzyme: "CYP3A4",
    products: [
      { name: "吗啡", via: "CYP2D6", active: "有活性，镇痛与呼吸抑制", activeShort: "有活性 · 镇痛/呼吸抑制" },
      { name: "去甲可待因", via: "CYP3A4", active: "无活性" }
    ],
    role: "CYP2D6 底物 · 前药",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "作为前药经 CYP2D6 活化为吗啡，CYP3A4 生成去甲可待因",
    clinicalExamples: [
      "帕罗西汀（强抑制CYP2D6）+ 可待因 → 镇痛作用明显减弱",
      "CYP2D6 超快代谢者使用可待因 → 吗啡生成过多 → 呼吸抑制风险↑（儿童可致命）"
    ],
    clinicalMeaning: "CYP2D6 被抑制 → 吗啡生成↓ → 镇痛无效；CYP2D6 超快代谢者 → 吗啡过量 → 呼吸抑制风险↑"
  },
  "茶碱": {
    name: "茶碱",
    mainEnzyme: "CYP1A2",
    subEnzyme: "无",
    products: [
      { name: "3-甲基黄嘌呤等", alias: "无活性代谢物", via: "CYP1A2", active: "无活性" }
    ],
    role: "CYP1A2 底物",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "作为底物被 CYP1A2 代谢",
    clinicalExamples: [
      "环丙沙星（抑制CYP1A2）+ 茶碱 → 浓度↑，中毒风险↑",
      "吸烟（诱导CYP1A2）→ 茶碱代谢加快 → 血药浓度↓ → 疗效不足"
    ],
    clinicalMeaning: "CYP1A2 被抑制 → 血药浓度↑ → 中毒（心律失常、抽搐）；治疗窗窄"
  },
  "硝苯地平": {
    name: "硝苯地平",
    mainEnzyme: "CYP3A4",
    subEnzyme: "无",
    products: [
      { name: "氧化代谢产物", via: "CYP3A4", active: "无活性" }
    ],
    role: "CYP3A4 底物",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "作为底物被 CYP3A4 代谢",
    clinicalExamples: ["卡马西平（强诱导CYP3A4）+ 硝苯地平 → 降压效果↓"],
    clinicalMeaning: "CYP3A4 被诱导 → 浓度↓ → 降压效果下降；被抑制（葡萄柚汁）→ 浓度↑ → 低血压、头痛"
  },
  "咪达唑仑": {
    name: "咪达唑仑",
    mainEnzyme: "CYP3A4",
    subEnzyme: "无",
    products: [
      { name: "1'-羟基咪达唑仑", via: "CYP3A4", active: "无活性" },
      { name: "4'-羟基咪达唑仑", via: "CYP3A4", active: "无活性" }
    ],
    role: "CYP3A4 探针底物",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "作为底物经 CYP3A4 生成无活性的羟基代谢物",
    clinicalExamples: [
      "酮康唑（强抑制CYP3A4）+ 咪达唑仑 → 清除率↓，镇静与呼吸抑制延长",
      "利福平（强诱导CYP3A4）+ 咪达唑仑 → 首过代谢↑，口服镇静作用几乎消失"
    ],
    clinicalMeaning: "CYP3A4 被抑制 → 清除率↓ → 镇静与呼吸抑制延长；被诱导 → 首过代谢↑ → 口服几乎失效"
  },
  "酮康唑": {
    name: "酮康唑",
    mainEnzyme: "CYP3A4",
    subEnzyme: "无",
    products: [
      { name: "无活性代谢物", via: "CYP3A4", active: "无活性" }
    ],
    role: "CYP3A4 强抑制剂",
    asPerpetrator: "强抑制 CYP3A4，导致同服的 3A4 底物代谢受阻",
    asSubstrate: "自身也经 CYP3A4 代谢",
    clinicalExamples: [
      "酮康唑 + 辛伐他汀 → 辛伐他汀浓度↑ → 肌病、横纹肌溶解风险↑",
      "酮康唑 + 咪达唑仑 → 咪达唑仑清除率↓ → 镇静与呼吸抑制延长"
    ],
    clinicalMeaning: "强抑制 CYP3A4 → 同服底物浓度↑ → 不良反应风险↑；口服剂型因肝毒性已大幅限用"
  },
  "利福平": {
    name: "利福平",
    mainEnzyme: "CYP3A4",
    subEnzyme: "无",
    products: [
      { name: "去乙酰利福平（次要途径）", via: "CYP3A4", active: "有弱抗菌活性" }
    ],
    role: "CYP3A4 强诱导剂（兼诱导 2C9 / 2C19 / 1A2 及 P-糖蛋白）",
    asPerpetrator: "强诱导 CYP3A4（兼诱导 CYP2C9/2C19/1A2 及 P-糖蛋白），加速合用药代谢",
    asSubstrate: "去乙酰化主要由肝酯酶完成，CYP3A4 参与有限；本页重点演示它对 CYP3A4 的诱导",
    clinicalExamples: [
      "利福平 + 口服避孕药 → 雌激素代谢加速 → 避孕失败",
      "利福平 + 华法林 → 华法林代谢加速 → 抗凝不足、血栓风险↑",
      "利福平 + 咪达唑仑 → 首过代谢↑ → 口服镇静作用几乎消失"
    ],
    clinicalMeaning: "强诱导肝药酶与 P-糖蛋白 → 同服底物清除加快 → 疗效下降；诱导需 3–7 天起效，停药约 2 周消退"
  },
  "氟康唑": {
    name: "氟康唑",
    mainEnzyme: "CYP2C9",
    subEnzyme: "CYP3A4（部分）",
    products: [
      { name: "原型药（约 80% 经肾排泄）", via: "CYP2C9", active: "原型即有活性" }
    ],
    role: "CYP2C9 抑制剂",
    asPerpetrator: "抑制 CYP2C9，导致华法林等 2C9 底物代谢受阻",
    asSubstrate: "自身主要以原型经肾排泄（约 80%），CYP 氧化代谢仅占约 11%",
    clinicalExamples: [
      "氟康唑 + 华法林 → S-华法林代谢受阻 → INR 升高、出血风险↑"
    ],
    clinicalMeaning: "抑制 CYP2C9 → 华法林（S-体）代谢变慢 → INR↑ → 出血风险↑；半衰期长，单次给药后抑制效应可持续数天"
  },

  /* ===== 第一组：类别代表药（他汀类 / 唑类 / 苯二氮䓬类 / 抗癫痫药） ===== */
  "洛伐他汀": {
    name: "洛伐他汀",
    mainEnzyme: "CYP3A4",
    subEnzyme: "无",
    products: [
      { name: "羟基洛伐他汀", via: "CYP3A4", active: "有活性（弱于原药）", activeShort: "有弱活性" }
    ],
    role: "CYP3A4 底物",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "作为底物被 CYP3A4 代谢；经 OATP1B1 肝摄取",
    clinicalExamples: ["伊曲康唑 / 酮康唑（强抑制CYP3A4）+ 洛伐他汀 → 浓度↑，肌病风险↑"],
    clinicalMeaning: "CYP3A4 被抑制 → 血药浓度↑ → 肌病风险↑；OATP1B1 功能降低同样使暴露升高"
  },
  "阿托伐他汀": {
    name: "阿托伐他汀",
    mainEnzyme: "CYP3A4",
    subEnzyme: "无",
    products: [
      { name: "羟基阿托伐他汀", via: "CYP3A4", active: "有活性" }
    ],
    role: "CYP3A4 底物",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "作为底物被 CYP3A4 代谢；经 OATP1B1 肝摄取",
    clinicalExamples: ["克拉霉素 / 伊曲康唑（强抑制CYP3A4）+ 阿托伐他汀 → 浓度↑，肌病风险↑"],
    clinicalMeaning: "CYP3A4 被抑制 → 血药浓度↑ → 肌病风险↑；半衰期长，相互作用持续更久"
  },
  "氟伐他汀": {
    name: "氟伐他汀",
    mainEnzyme: "CYP2C9",
    subEnzyme: "CYP3A4（次要）",
    products: [
      { name: "氟伐他汀代谢物", via: "CYP2C9", active: "活性降低" }
    ],
    role: "CYP2C9 底物",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "主要经 CYP2C9 代谢，CYP3A4 为次要途径",
    clinicalExamples: ["氟康唑（强抑制CYP2C9）+ 氟伐他汀 → 浓度↑"],
    clinicalMeaning: "以 CYP2C9 为主，相互作用模式与辛伐他汀（3A4）不同"
  },
  "普伐他汀": {
    name: "普伐他汀",
    mainEnzyme: "OATP1B1",
    subEnzyme: "无",
    productLabel: "处置",
    products: [
      { name: "原型药经胆汁与肾排泄", via: "OATP1B1", active: "原型即有活性" }
    ],
    role: "OATP1B1 底物（几乎不经 CYP）",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "经 OATP1B1 肝摄取后以原型经胆汁与肾排泄，几乎不经 CYP 代谢",
    clinicalExamples: ["环孢素（抑制OATP1B1）+ 普伐他汀 → 肝摄取↓，全身暴露↑"],
    clinicalMeaning: "CYP 介导的 DDI 风险低；OATP1B1 被抑制或基因型功能降低时暴露升高"
  },
  "瑞舒伐他汀": {
    name: "瑞舒伐他汀",
    mainEnzyme: "OATP1B1",
    subEnzyme: "CYP2C9（约10%）",
    productLabel: "处置",
    products: [
      { name: "原型药经胆汁与肾排泄", via: "OATP1B1", active: "原型即有活性" },
      { name: "CYP2C9 代谢物（次要）", via: "CYP2C9", active: "无活性" }
    ],
    role: "OATP1B1 底物（CYP 依赖低）",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "经 OATP1B1 肝摄取；CYP2C9 代谢仅占约 10%",
    clinicalExamples: ["环孢素（抑制OATP1B1）+ 瑞舒伐他汀 → 全身暴露↑"],
    clinicalMeaning: "CYP 依赖低；OATP1B1 是主要处置通路"
  },
  "匹伐他汀": {
    name: "匹伐他汀",
    mainEnzyme: "UGT1A1",
    subEnzyme: "无",
    products: [
      { name: "匹伐他汀葡萄糖醛酸酯", via: "UGT1A1", active: "无活性" }
    ],
    role: "UGT 底物（几乎不经 CYP3A4）",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "以 UGT 葡萄糖醛酸化为主，几乎不经 CYP3A4",
    clinicalExamples: ["与强 CYP3A4 抑制剂合用时，CYP 介导的相互作用风险低"],
    clinicalMeaning: "以 II 相 UGT 处置为主，CYP3A4 抑制对其暴露影响小"
  },
  "伏立康唑": {
    name: "伏立康唑",
    mainEnzyme: "CYP2C19",
    subEnzyme: "CYP3A4, CYP2C9",
    products: [
      { name: "伏立康唑 N-氧化物", via: "CYP2C19", active: "无活性" }
    ],
    role: "CYP3A4 强抑制剂 · CYP2C19 底物",
    asPerpetrator: "强抑制 CYP3A4，并抑制 CYP2C19 / CYP2C9",
    asSubstrate: "主要经 CYP2C19 代谢，CYP3A4 / CYP2C9 参与",
    clinicalExamples: ["伏立康唑 + 辛伐他汀 → 他汀暴露↑，肌病风险↑"],
    clinicalMeaning: "非线性动力学 + 治疗窗窄，需 TDM；CYP2C19 基因型显著影响暴露"
  },
  "伊曲康唑": {
    name: "伊曲康唑",
    mainEnzyme: "CYP3A4",
    subEnzyme: "无",
    products: [
      { name: "羟基伊曲康唑", via: "CYP3A4", active: "有活性" }
    ],
    role: "CYP3A4 强抑制剂",
    asPerpetrator: "强抑制 CYP3A4，并抑制 P-糖蛋白",
    asSubstrate: "自身经 CYP3A4 代谢，生成仍有活性的羟基代谢物",
    clinicalExamples: ["伊曲康唑 + 咪达唑仑 → 清除率↓，镇静延长"],
    clinicalMeaning: "强抑制 CYP3A4 + P-gp；属于「P-gp + CYP3A4 双重调节剂」"
  },
  "艾沙康唑": {
    name: "艾沙康唑",
    mainEnzyme: "CYP3A4",
    subEnzyme: "无",
    products: [
      { name: "无活性代谢物", via: "CYP3A4", active: "无活性" }
    ],
    role: "CYP3A4 底物 · 中效抑制剂",
    asPerpetrator: "中效抑制 CYP3A4",
    asSubstrate: "经 CYP3A4 代谢；给药形式为水溶性前药艾沙康唑硫酸酯",
    clinicalExamples: ["强 CYP3A4 抑制剂可使艾沙康唑暴露升高"],
    clinicalMeaning: "既是 CYP3A4 底物又是中效抑制剂，抑制谱弱于伊曲康唑 / 酮康唑"
  },
  "阿普唑仑": {
    name: "阿普唑仑",
    mainEnzyme: "CYP3A4",
    subEnzyme: "无",
    products: [
      { name: "羟基阿普唑仑", via: "CYP3A4", active: "有活性（弱于原药）", activeShort: "有弱活性" }
    ],
    role: "CYP3A4 底物",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "作为底物被 CYP3A4 代谢",
    clinicalExamples: ["酮康唑 / 伊曲康唑（强抑制CYP3A4）+ 阿普唑仑 → 镇静延长"],
    clinicalMeaning: "CYP3A4 被抑制 → 血药浓度↑ → 镇静延长；属 CYP 依赖型苯二氮䓬"
  },
  "奥沙西泮": {
    name: "奥沙西泮",
    mainEnzyme: "UGT1A1",
    subEnzyme: "无",
    products: [
      { name: "奥沙西泮葡萄糖醛酸酯", via: "UGT1A1", active: "无活性" }
    ],
    role: "UGT 底物（CYP 依赖低）",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "经葡萄糖醛酸结合灭活（UGT 分子种以 UGT2B15 为主），CYP 依赖低",
    clinicalExamples: ["与唑类抗真菌药合用时，CYP 介导的相互作用风险显著低于地西泮"],
    clinicalMeaning: "不经 CYP 氧化，CYP3A4 / 2C19 抑制对其暴露影响小"
  },
  "劳拉西泮": {
    name: "劳拉西泮",
    mainEnzyme: "UGT1A1",
    subEnzyme: "无",
    products: [
      { name: "劳拉西泮葡萄糖醛酸酯", via: "UGT1A1", active: "无活性" }
    ],
    role: "UGT 底物（CYP 依赖低）",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "经葡萄糖醛酸结合灭活（UGT 分子种以 UGT2B15 为主），CYP 依赖低",
    clinicalExamples: ["肝功能受损时相对安全；CYP 抑制剂对其暴露影响小"],
    clinicalMeaning: "不经 CYP 氧化，是与 CYP 依赖型苯二氮䓬对照的教学案例"
  },
  "苯妥英": {
    name: "苯妥英",
    mainEnzyme: "CYP2C9",
    subEnzyme: "CYP2C19",
    products: [
      { name: "对羟基苯妥英", via: "CYP2C9", active: "无活性" }
    ],
    role: "CYP3A4 强诱导剂 · CYP2C9 底物",
    asPerpetrator: "强诱导 CYP3A4，兼诱导 CYP2C9 / CYP2C19",
    asSubstrate: "自身主要经 CYP2C9 代谢，CYP2C19 次要",
    clinicalExamples: ["苯妥英 + 华法林 → 华法林代谢加速 → 抗凝不足"],
    clinicalMeaning: "饱和动力学 + 治疗窗窄；酶诱导使合用药疗效下降"
  },
  "苯巴比妥": {
    name: "苯巴比妥",
    mainEnzyme: "CYP2C9",
    subEnzyme: "CYP2C19",
    products: [
      { name: "对羟基苯巴比妥", via: "CYP2C9", active: "无活性" }
    ],
    role: "CYP3A4 强诱导剂",
    asPerpetrator: "强诱导 CYP3A4，兼诱导 CYP2C9 与 UGT",
    asSubstrate: "自身经 CYP2C9 / CYP2C19 氧化",
    clinicalExamples: ["苯巴比妥 + 口服避孕药 → 雌激素代谢加速 → 避孕失败"],
    clinicalMeaning: "经典酶诱导型抗癫痫药，合用药代谢加速"
  },

  /* ===== 第二组：II相 / 转运体标杆 ===== */
  "伊立替康": {
    name: "伊立替康",
    mainEnzyme: "UGT1A1",
    subEnzyme: "CYP3A4（次要）",
    products: [
      { name: "SN-38G（SN-38 葡萄糖醛酸酯）", via: "UGT1A1", active: "无活性" }
    ],
    role: "UGT1A1 底物（前药活化后灭活）",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "经羧酸酯酶水解为活性 SN-38，SN-38 再经 UGT1A1 葡萄糖醛酸化灭活",
    clinicalExamples: ["UGT1A1 慢代谢者（*28 纯合 / *6 携带）→ SN-38 蓄积 → 严重中性粒细胞减少、腹泻"],
    clinicalMeaning: "UGT1A1 基因剂量效应标杆：活性降低时暴露显著升高、毒性风险成倍增加"
  },
  "异烟肼": {
    name: "异烟肼",
    mainEnzyme: "NAT2",
    subEnzyme: "无",
    products: [
      { name: "乙酰异烟肼", via: "NAT2", active: "无活性" }
    ],
    role: "NAT2 底物",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "经 NAT2 乙酰化灭活",
    clinicalExamples: ["慢乙酰化者异烟肼 AUC 约升高 2 倍 → 肝毒性风险升高（校正 OR 2.43）"],
    clinicalMeaning: "NAT2 表型—毒性关联最直接、可定量：慢乙酰化者肝毒性显著升高"
  },
  "硫唑嘌呤": {
    name: "硫唑嘌呤",
    mainEnzyme: "TPMT/NUDT15",
    subEnzyme: "无",
    products: [
      { name: "6-硫鸟嘌呤核苷酸（6-TGN）", via: "TPMT/NUDT15", active: "有活性 · 骨髓抑制" },
      { name: "6-甲基巯嘌呤（6-MMP）", via: "TPMT/NUDT15", active: "无活性 · 肝毒性相关" }
    ],
    role: "TPMT / NUDT15 底物（前药）",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "经硫嘌呤代谢通路生成 6-TGN（疗效与毒性终点）与 6-MMP",
    clinicalExamples: ["TPMT 与 NUDT15 均无功能等位基因者 → 标准剂量即可致危及生命的骨髓抑制"],
    clinicalMeaning: "TPMT 与 NUDT15 必须成对评估；双中间代谢者起始剂量降至 20%–50%"
  },
  "地高辛": {
    name: "地高辛",
    mainEnzyme: "P-gp",
    subEnzyme: "无",
    productLabel: "处置",
    products: [
      { name: "原型药经肾外排", via: "P-gp", active: "原型即有活性" }
    ],
    role: "P-gp 底物（探针）",
    asPerpetrator: "无显著抑制或诱导作用",
    asSubstrate: "经 P-糖蛋白外排处置，几乎不经 CYP 代谢",
    clinicalExamples: ["酮康唑 / 伊曲康唑（P-gp + CYP3A4 双重调节剂）+ 地高辛 → 暴露↑，毒性风险↑"],
    clinicalMeaning: "P-gp 探针底物 + 治疗窗窄；与双重调节剂合用风险显著"
  },
  "环孢素": {
    name: "环孢素",
    mainEnzyme: "CYP3A4",
    subEnzyme: "P-gp, OATP1B1",
    products: [
      { name: "环孢素代谢物", via: "CYP3A4", active: "活性降低" }
    ],
    role: "OATP1B1 抑制剂 · CYP3A4 / P-gp 底物",
    asPerpetrator: "抑制 OATP1B1，使他汀肝摄取减少、全身暴露升高",
    asSubstrate: "自身经 CYP3A4 代谢，是 P-gp 底物",
    clinicalExamples: ["环孢素 + 辛伐他汀 → 他汀暴露↑，肌病风险↑（与 SLCO1B1 基因型效应叠加）"],
    clinicalMeaning: "抑制 OATP1B1 与 SLCO1B1 基因型效应共享同一表型终点：他汀全身暴露升高"
  }
};

const drugProvenance = {
  "奥美拉唑": [
    { drug: "奥美拉唑", enzyme: "CYP2C19", role: "底物 / 抑制剂", source_db: "DrugBank", source_id: "DB00338", source_entry: "DrugBank: Omeprazole → CYP2C19 substrate / inhibitor", source_url: "https://go.drugbank.com/drugs/DB00338", verified_date: "2026-11-30", conflict_note: null },
    { drug: "奥美拉唑", enzyme: "CYP3A4", role: "底物", source_db: "DrugBank", source_id: "DB00338", source_entry: "DrugBank: Omeprazole → CYP3A4 substrate", source_url: "https://go.drugbank.com/drugs/DB00338", verified_date: "2026-11-30", conflict_note: null }
  ],
  "华法林": [
    { drug: "华法林", enzyme: "CYP2C9", role: "底物", source_db: "DrugBank", source_id: "DB00682", source_entry: "DrugBank: Warfarin → CYP2C9 substrate", source_url: "https://go.drugbank.com/drugs/DB00682", verified_date: "2026-11-30", conflict_note: null },
    { drug: "华法林", enzyme: "CYP1A2", role: "底物", source_db: "DrugBank", source_id: "DB00682", source_entry: "DrugBank: Warfarin → CYP1A2 substrate", source_url: "https://go.drugbank.com/drugs/DB00682", verified_date: "2026-11-30", conflict_note: null },
    { drug: "华法林", enzyme: "CYP3A4", role: "底物", source_db: "DrugBank", source_id: "DB00682", source_entry: "DrugBank: Warfarin → CYP3A4 substrate", source_url: "https://go.drugbank.com/drugs/DB00682", verified_date: "2026-11-30", conflict_note: null }
  ],
  "卡马西平": [
    { drug: "卡马西平", enzyme: "CYP3A4", role: "底物 / 诱导剂", source_db: "DrugBank", source_id: "DB00564", source_entry: "DrugBank: Carbamazepine → CYP3A4 substrate / inducer", source_url: "https://go.drugbank.com/drugs/DB00564", verified_date: "2026-11-30", conflict_note: null }
  ],
  "氯吡格雷": [
    { drug: "氯吡格雷", enzyme: "CYP2C19", role: "底物 / 前药活化", source_db: "DrugBank", source_id: "DB00758", source_entry: "DrugBank: Clopidogrel → CYP2C19 substrate / bioactivation", source_url: "https://go.drugbank.com/drugs/DB00758", verified_date: "2026-11-30", conflict_note: null },
    { drug: "氯吡格雷", enzyme: "CYP3A4", role: "底物", source_db: "DrugBank", source_id: "DB00758", source_entry: "DrugBank: Clopidogrel → CYP3A4 substrate", source_url: "https://go.drugbank.com/drugs/DB00758", verified_date: "2026-11-30", conflict_note: null }
  ],
  "辛伐他汀": [
    { drug: "辛伐他汀", enzyme: "CYP3A4", role: "底物", source_db: "DrugBank", source_id: "DB00641", source_entry: "DrugBank: Simvastatin → CYP3A4 substrate", source_url: "https://go.drugbank.com/drugs/DB00641", verified_date: "2026-11-30", conflict_note: null }
  ],
  "地西泮": [
    { drug: "地西泮", enzyme: "CYP2C19", role: "底物", source_db: "DrugBank", source_id: "DB00829", source_entry: "DrugBank: Diazepam → CYP2C19 substrate", source_url: "https://go.drugbank.com/drugs/DB00829", verified_date: "2026-11-30", conflict_note: null },
    { drug: "地西泮", enzyme: "CYP3A4", role: "经去甲地西泮代谢", source_db: "DrugBank", source_id: "DB00829", source_entry: "DrugBank: Diazepam / nordiazepam → CYP3A4 pathway", source_url: "https://go.drugbank.com/drugs/DB00829", verified_date: "2026-11-30", conflict_note: "奥沙西泮为去甲地西泮的进一步代谢物，并非地西泮直接产物。" }
  ],
  "可待因": [
    { drug: "可待因", enzyme: "CYP2D6", role: "底物 / 前药活化", source_db: "DrugBank", source_id: "DB00318", source_entry: "DrugBank: Codeine → CYP2D6 substrate / bioactivation", source_url: "https://go.drugbank.com/drugs/DB00318", verified_date: "2026-11-30", conflict_note: null },
    { drug: "可待因", enzyme: "CYP3A4", role: "底物", source_db: "DrugBank", source_id: "DB00318", source_entry: "DrugBank: Codeine → CYP3A4 substrate", source_url: "https://go.drugbank.com/drugs/DB00318", verified_date: "2026-11-30", conflict_note: null }
  ],
  "茶碱": [
    { drug: "茶碱", enzyme: "CYP1A2", role: "底物", source_db: "DrugBank", source_id: "DB00277", source_entry: "DrugBank: Theophylline → CYP1A2 substrate", source_url: "https://go.drugbank.com/drugs/DB00277", verified_date: "2026-11-30", conflict_note: null }
  ],
  "硝苯地平": [
    { drug: "硝苯地平", enzyme: "CYP3A4", role: "底物", source_db: "DrugBank", source_id: "DB01115", source_entry: "DrugBank: Nifedipine → CYP3A4 substrate", source_url: "https://go.drugbank.com/drugs/DB01115", verified_date: "2026-11-30", conflict_note: null }
  ],
  "咪达唑仑": [
    { drug: "咪达唑仑", enzyme: "CYP3A4", role: "底物", source_db: "DrugBank", source_id: "DB00683", source_entry: "DrugBank: Midazolam → CYP3A4 substrate", source_url: "https://go.drugbank.com/drugs/DB00683", verified_date: "2026-11-30", conflict_note: null }
  ],
  "酮康唑": [
    { drug: "酮康唑", enzyme: "CYP3A4", role: "底物 / 强抑制剂", source_db: "DrugBank", source_id: "DB01026", source_entry: "DrugBank: Ketoconazole → CYP3A4 substrate / inhibitor", source_url: "https://go.drugbank.com/drugs/DB01026", verified_date: "2026-11-30", conflict_note: null }
  ],
  "利福平": [
    { drug: "利福平", enzyme: "CYP3A4", role: "强诱导剂", source_db: "DrugBank", source_id: "DB01045", source_entry: "DrugBank: Rifampicin → CYP3A4 inducer", source_url: "https://go.drugbank.com/drugs/DB01045", verified_date: "2026-11-30", conflict_note: null },
    { drug: "利福平", enzyme: "CYP2C9", role: "诱导剂", source_db: "DrugBank", source_id: "DB01045", source_entry: "DrugBank: Rifampicin → CYP2C9 inducer", source_url: "https://go.drugbank.com/drugs/DB01045", verified_date: "2026-11-30", conflict_note: null },
    { drug: "利福平", enzyme: "CYP2C19", role: "诱导剂", source_db: "DrugBank", source_id: "DB01045", source_entry: "DrugBank: Rifampicin → CYP2C19 inducer", source_url: "https://go.drugbank.com/drugs/DB01045", verified_date: "2026-11-30", conflict_note: null },
    { drug: "利福平", enzyme: "CYP1A2", role: "诱导剂", source_db: "DrugBank", source_id: "DB01045", source_entry: "DrugBank: Rifampicin → CYP1A2 inducer", source_url: "https://go.drugbank.com/drugs/DB01045", verified_date: "2026-11-30", conflict_note: null }
  ],
  "氟康唑": [
    { drug: "氟康唑", enzyme: "CYP2C9", role: "底物 / 抑制剂", source_db: "DrugBank", source_id: "DB00196", source_entry: "DrugBank: Fluconazole → CYP2C9 substrate / inhibitor", source_url: "https://go.drugbank.com/drugs/DB00196", verified_date: "2026-11-30", conflict_note: null },
    { drug: "氟康唑", enzyme: "CYP3A4", role: "部分代谢 / 抑制", source_db: "DrugBank", source_id: "DB00196", source_entry: "DrugBank: Fluconazole → CYP3A4 partial pathway / inhibitor", source_url: "https://go.drugbank.com/drugs/DB00196", verified_date: "2026-11-30", conflict_note: null }
  ]
};

const glossary = {
  "CYP": "细胞色素P450酶系，参与绝大多数药物代谢",
  "底物": "被酶代谢的药物",
  "前药": "需代谢后才具活性的药物",
  "抑制剂": "降低酶活性的药物",
  "诱导剂": "增加酶表达的药物",
  "活性代谢物": "代谢后仍有药效的产物",
  "治疗窗": "安全有效的血药浓度范围",
  "首过效应": "口服药经肠壁与肝脏代谢，进入体循环前被削弱",
  "清除率": "单位时间内清除的药量",
  "Km/Vmax": "酶促反应动力学参数；Km反映亲和力，Vmax反映最大反应速率",
  "探针底物": "几乎只由某一种酶代谢的标准底物，用来测定该酶的活性",
  "P-糖蛋白": "肠壁与血脑屏障上的外排转运体，把药物泵回肠腔或限制入脑",
  "自身诱导": "药物诱导代谢自己的酶，导致自身药效随用药时间下降",
  "基因多态性": "同一基因在不同个体间的序列差异，导致酶活性高低不同",
  "对映体": "分子互为镜像的两种形式，常被不同酶代谢、活性强弱不同"
};

const drugTags = {
  "奥美拉唑": ["酶抑制剂", "自身代谢", "胃酸活化前药"],
  "华法林": ["治疗窗窄", "对映体活性差异", "出血风险"],
  "卡马西平": ["强诱导剂", "自身诱导", "相互作用"],
  "氯吡格雷": ["前药活化", "基因多态性", "CYP2C19"],
  "辛伐他汀": ["CYP3A4", "肌病风险", "相互作用"],
  "地西泮": ["活性代谢物", "长效", "镇静作用"],
  "可待因": ["前药活化", "基因多态性", "呼吸抑制"],
  "茶碱": ["治疗窗窄", "CYP1A2", "中毒风险"],
  "硝苯地平": ["CYP3A4", "酶抑制敏感", "低血压"],
  "咪达唑仑": ["CYP3A4", "探针底物", "首过效应强"],
  "酮康唑": ["强抑制剂", "CYP3A4", "相互作用"],
  "利福平": ["强诱导剂", "酶诱导", "相互作用"],
  "氟康唑": ["抑制剂", "CYP2C9", "相互作用"],
  "洛伐他汀": ["CYP3A4", "他汀类", "肌病风险"],
  "阿托伐他汀": ["CYP3A4", "他汀类", "肌病风险"],
  "氟伐他汀": ["CYP2C9", "他汀类", "相互作用"],
  "普伐他汀": ["OATP1B1", "他汀类", "CYP依赖低"],
  "瑞舒伐他汀": ["OATP1B1", "他汀类", "CYP依赖低"],
  "匹伐他汀": ["UGT", "他汀类", "CYP依赖低"],
  "伏立康唑": ["强抑制剂", "治疗窗窄", "CYP2C19"],
  "伊曲康唑": ["强抑制剂", "CYP3A4", "P-gp"],
  "艾沙康唑": ["中效抑制剂", "CYP3A4", "前药给药"],
  "阿普唑仑": ["CYP3A4", "苯二氮䓬类", "镇静延长"],
  "奥沙西泮": ["UGT", "苯二氮䓬类", "CYP依赖低"],
  "劳拉西泮": ["UGT", "苯二氮䓬类", "CYP依赖低"],
  "苯妥英": ["强诱导剂", "治疗窗窄", "饱和动力学"],
  "苯巴比妥": ["强诱导剂", "抗癫痫药", "酶诱导"],
  "伊立替康": ["UGT1A1", "基因剂量效应", "前药"],
  "异烟肼": ["NAT2", "慢乙酰化", "肝毒性"],
  "硫唑嘌呤": ["TPMT/NUDT15", "前药", "骨髓抑制"],
  "地高辛": ["P-gp", "治疗窗窄", "探针底物"],
  "环孢素": ["OATP1B1", "治疗窗窄", "CYP3A4"]
};

const clinicalStatusMeta = {
  firstLine: {
    label: "现在仍是临床一线",
    shortLabel: "临床一线",
    description: "临床常用，同时也是酶—药相互作用的经典教学模型。"
  },
  notFirstChoice: {
    label: "临床仍用，但已不是首选",
    shortLabel: "临床非首选",
    description: "临床地位已有变化，但教材价值与考点价值仍然突出。"
  },
  restricted: {
    label: "临床大幅限用",
    shortLabel: "临床大幅限用",
    description: "临床使用受到严格限制，仍保留为前药与基因多态性的教科书案例。"
  }
};

const drugClinicalStatus = {
  "华法林": { tier: "firstLine", note: "房颤、机械瓣抗凝" },
  "奥美拉唑": { tier: "firstLine", note: "PPI 代表" },
  "卡马西平": { tier: "firstLine", note: "部分性癫痫" },
  "氯吡格雷": { tier: "firstLine", note: "PCI / ACS 抗血小板" },
  "硝苯地平": { tier: "firstLine", note: "钙拮抗剂降压" },
  "辛伐他汀": { tier: "notFirstChoice", note: "他汀类经典代表；现临床更常用阿托伐他汀、瑞舒伐他汀" },
  "地西泮": { tier: "notFirstChoice", note: "教材和急诊仍讲；临床已较多被其他苯二氮䓬替代" },
  "茶碱": { tier: "notFirstChoice", note: "哮喘治疗以吸入制剂为主；治疗窗窄仍是经典考点" },
  "可待因": { tier: "restricted", note: "CYP2D6 前药教科书案例；儿童禁用，FDA 有黑框警示" },
  "咪达唑仑": { tier: "firstLine", note: "麻醉 / ICU 镇静；CYP3A4 探针底物" },
  "酮康唑": { tier: "restricted", note: "口服剂型因肝毒性大幅限用，现多为外用；CYP3A4 强抑制剂" },
  "利福平": { tier: "firstLine", note: "结核病一线用药；CYP3A4 强诱导剂" },
  "氟康唑": { tier: "firstLine", note: "常用抗真菌药；CYP2C9 抑制剂" },
  "洛伐他汀": { tier: "notFirstChoice", note: "他汀类经典代表；现临床更常用阿托伐他汀、瑞舒伐他汀" },
  "阿托伐他汀": { tier: "firstLine", note: "临床常用他汀；CYP3A4 底物" },
  "氟伐他汀": { tier: "notFirstChoice", note: "他汀类中以 CYP2C9 代谢为主者" },
  "普伐他汀": { tier: "notFirstChoice", note: "几乎不经 CYP 代谢的他汀" },
  "瑞舒伐他汀": { tier: "firstLine", note: "临床常用他汀；CYP 依赖低" },
  "匹伐他汀": { tier: "firstLine", note: "以 UGT 代谢为主的他汀" },
  "伏立康唑": { tier: "firstLine", note: "侵袭性真菌感染一线；非线性动力学，需 TDM" },
  "伊曲康唑": { tier: "firstLine", note: "常用抗真菌药；CYP3A4 强抑制剂" },
  "艾沙康唑": { tier: "firstLine", note: "新型三唑类；CYP3A4 底物兼中效抑制剂" },
  "阿普唑仑": { tier: "firstLine", note: "常用抗焦虑药；CYP3A4 底物" },
  "奥沙西泮": { tier: "firstLine", note: "CYP 依赖低的苯二氮䓬" },
  "劳拉西泮": { tier: "firstLine", note: "CYP 依赖低的苯二氮䓬；肝损相对安全" },
  "苯妥英": { tier: "firstLine", note: "部分性癫痫；治疗窗窄，需 TDM" },
  "苯巴比妥": { tier: "notFirstChoice", note: "经典酶诱导型抗癫痫药；现多为二线" },
  "伊立替康": { tier: "firstLine", note: "结直肠癌化疗；UGT1A1 基因剂量效应标杆" },
  "异烟肼": { tier: "firstLine", note: "结核病一线；NAT2 表型—毒性定量案例" },
  "硫唑嘌呤": { tier: "firstLine", note: "免疫抑制剂；TPMT / NUDT15 需成对评估" },
  "地高辛": { tier: "notFirstChoice", note: "心衰 / 房颤；治疗窗窄，现多作二线" },
  "环孢素": { tier: "firstLine", note: "器官移植免疫抑制；治疗窗窄" }
};

const drugMeta = {
  "华法林": { index: "01", en: "Warfarin", monogram: "WAR", tone: "c2c9", enzymeClass: "enzymeC2C9", aliases: ["苄丙酮香豆素"] },
  "氟康唑": { index: "02", en: "Fluconazole", monogram: "FLZ", tone: "c2c9", enzymeClass: "enzymeC2C9", aliases: ["大扶康"] },
  "奥美拉唑": { index: "03", en: "Omeprazole", monogram: "OMZ", tone: "c19", enzymeClass: "enzymeC19" },
  "氯吡格雷": { index: "04", en: "Clopidogrel", monogram: "CLP", tone: "c19", enzymeClass: "enzymeC19" },
  "地西泮": { index: "05", en: "Diazepam", monogram: "DZP", tone: "c19", enzymeClass: "enzymeC19", aliases: ["安定"] },
  "卡马西平": { index: "06", en: "Carbamazepine", monogram: "CBZ", tone: "c3a4", enzymeClass: "enzymeC3A4" },
  "辛伐他汀": { index: "07", en: "Simvastatin", monogram: "SIM", tone: "c3a4", enzymeClass: "enzymeC3A4" },
  "硝苯地平": { index: "08", en: "Nifedipine", monogram: "NIF", tone: "c3a4", enzymeClass: "enzymeC3A4" },
  "咪达唑仑": { index: "09", en: "Midazolam", monogram: "MDZ", tone: "c3a4", enzymeClass: "enzymeC3A4", aliases: ["咪唑安定"] },
  "酮康唑": { index: "10", en: "Ketoconazole", monogram: "KTZ", tone: "c3a4", enzymeClass: "enzymeC3A4", aliases: ["里素劳"] },
  "利福平": { index: "11", en: "Rifampicin", monogram: "RIF", tone: "c3a4", enzymeClass: "enzymeC3A4", aliases: ["甲哌利福霉素"] },
  "可待因": { index: "12", en: "Codeine", monogram: "COD", tone: "c2d6", enzymeClass: "enzymeC2D6", aliases: ["甲基吗啡"] },
  "茶碱": { index: "13", en: "Theophylline", monogram: "THE", tone: "c1a2", enzymeClass: "enzymeC1A2" },
  "洛伐他汀": { index: "14", en: "Lovastatin", monogram: "LOV", tone: "c3a4", enzymeClass: "enzymeC3A4" },
  "阿托伐他汀": { index: "15", en: "Atorvastatin", monogram: "ATO", tone: "c3a4", enzymeClass: "enzymeC3A4" },
  "氟伐他汀": { index: "16", en: "Fluvastatin", monogram: "FLU", tone: "c2c9", enzymeClass: "enzymeC2C9" },
  "普伐他汀": { index: "17", en: "Pravastatin", monogram: "PRA", tone: "oatp", enzymeClass: "enzymeOatp" },
  "瑞舒伐他汀": { index: "18", en: "Rosuvastatin", monogram: "ROS", tone: "oatp", enzymeClass: "enzymeOatp", aliases: ["罗苏伐他汀"] },
  "匹伐他汀": { index: "19", en: "Pitavastatin", monogram: "PIT", tone: "ugt", enzymeClass: "enzymeUgt" },
  "伏立康唑": { index: "20", en: "Voriconazole", monogram: "VOR", tone: "c19", enzymeClass: "enzymeC19" },
  "伊曲康唑": { index: "21", en: "Itraconazole", monogram: "ITR", tone: "c3a4", enzymeClass: "enzymeC3A4" },
  "艾沙康唑": { index: "22", en: "Isavuconazole", monogram: "ISA", tone: "c3a4", enzymeClass: "enzymeC3A4" },
  "阿普唑仑": { index: "23", en: "Alprazolam", monogram: "ALP", tone: "c3a4", enzymeClass: "enzymeC3A4" },
  "奥沙西泮": { index: "24", en: "Oxazepam", monogram: "OXA", tone: "ugt", enzymeClass: "enzymeUgt" },
  "劳拉西泮": { index: "25", en: "Lorazepam", monogram: "LOR", tone: "ugt", enzymeClass: "enzymeUgt" },
  "苯妥英": { index: "26", en: "Phenytoin", monogram: "PHE", tone: "c2c9", enzymeClass: "enzymeC2C9", aliases: ["大仑丁"] },
  "苯巴比妥": { index: "27", en: "Phenobarbital", monogram: "PBT", tone: "c2c9", enzymeClass: "enzymeC2C9", aliases: ["鲁米那"] },
  "伊立替康": { index: "28", en: "Irinotecan", monogram: "IRI", tone: "ugt", enzymeClass: "enzymeUgt" },
  "异烟肼": { index: "29", en: "Isoniazid", monogram: "INH", tone: "nat", enzymeClass: "enzymeNat" },
  "硫唑嘌呤": { index: "30", en: "Azathioprine", monogram: "AZA", tone: "tpmt", enzymeClass: "enzymeTpmt" },
  "地高辛": { index: "31", en: "Digoxin", monogram: "DIG", tone: "pgp", enzymeClass: "enzymePgp" },
  "环孢素": { index: "32", en: "Cyclosporine", monogram: "CSA", tone: "c3a4", enzymeClass: "enzymeC3A4", aliases: ["环孢菌素A"] }
};

const enzymeToneMap = {
  "CYP2C19": "c19",
  "CYP3A4": "c3a4",
  "CYP2C9": "c2c9",
  "CYP2D6": "c2d6",
  "CYP1A2": "c1a2",
  "UGT1A1": "ugt",
  "NAT2": "nat",
  "TPMT/NUDT15": "tpmt",
  "P-gp": "pgp",
  "OATP1B1": "oatp",
  "羧酸酯酶": "ester"
};

const drugTeaching = {
  "奥美拉唑": {
    mnemonic: "我堵住CYP2C19，别人过不去",
    warning: "⚠易错：它是抑制剂不是底物",
    shortRole: "抑制剂",
    perspectiveNote: "此处演示奥美拉唑自身代谢受影响（自身抑制），与它抑制合用药的方向相反",
    chains: {
      normal: {
        trunk: ["它抑制 CYP2C19 ⊣", "合用药代谢受阻"],
        branches: [
          ["一般底物：浓度↑", "不良反应风险↑"],
          ["前药（如氯吡格雷）：活化↓", "疗效↓"]
        ]
      },
      inhibited: ["CYP2C19 被抑制 ⊣", "奥美拉唑代谢变慢", "血药浓度↑", "不良反应风险↑"],
      induced: ["CYP2C19 被诱导", "奥美拉唑代谢加快", "血药浓度↓", "抑酸作用减弱"]
    }
  },
  "华法林": {
    mnemonic: "我是受害者不是加害者",
    warning: "⚠易错：华法林本身既不是酶抑制剂也不是诱导剂",
    shortRole: "底物",
    perspectiveNote: "注意方向：华法林是被影响的一方。卡马西平、利福平诱导 CYP2C9 使抗凝不足、血栓风险升高；氟康唑抑制 CYP2C9 使 INR 升高、出血风险增加。华法林本身既不抑制也不诱导代谢酶。",
    productNote: "注：S-华法林主要经 CYP2C9 生成 7-羟基代谢物，R-华法林经 CYP1A2/CYP3A4 生成 6-羟基代谢物。",
    chains: {
      normal: ["华法林经 CYP2C9 代谢", "血药浓度维持治疗窗", "抗凝作用稳定"],
      inhibited: ["CYP2C9 被抑制 ⊣", "华法林代谢变慢", "血药浓度↑", "出血风险↑"],
      induced: ["CYP2C9 被诱导", "华法林代谢加快", "血药浓度↓", "抗凝不足 → 血栓风险↑"]
    }
  },
  "卡马西平": {
    mnemonic: "我催着CYP3A4干活",
    warning: "⚠易错：它是诱导剂不是抑制剂",
    shortRole: "强诱导剂",
    perspectiveNote: "此处演示卡马西平的自身诱导：它诱导 CYP3A4，既加快合用药代谢，也加快自身代谢，越吃血药浓度越低。两者方向相同，不是相反。",
    chains: {
      normal: ["它诱导 CYP3A4", "合用药代谢加速", "合用药浓度↓", "疗效↓"],
      inhibited: ["CYP3A4 被抑制 ⊣", "卡马西平代谢变慢", "血药浓度↑", "中毒风险↑"],
      induced: ["CYP3A4 被诱导", "卡马西平代谢加快", "血药浓度↓", "疗效不足"]
    }
  },
  "氯吡格雷": {
    mnemonic: "我得先变身，才有力气",
    warning: "⚠易错：它是前药，不是抑制剂",
    shortRole: "底物·前药",
    chains: {
      normal: ["经 CYP2C19 活化", "生成活性硫醇代谢物", "抗血小板作用"],
      inhibited: ["CYP2C19 被抑制 ⊣", "氯吡格雷活化↓", "活性代谢物生成↓", "抗血小板作用↓"],
      induced: ["CYP2C19 被诱导", "氯吡格雷活化↑", "活性代谢物生成↑", "出血风险↑"]
    }
  },
  "辛伐他汀": {
    mnemonic: "我最怕CYP3A4被堵",
    warning: "⚠易错：它是底物，不是抑制剂",
    shortRole: "底物",
    chains: {
      normal: ["经 CYP3A4 代谢", "血药浓度维持", "降脂作用稳定"],
      inhibited: ["CYP3A4 被抑制 ⊣", "辛伐他汀代谢变慢", "血药浓度↑", "肌病风险↑"],
      induced: ["CYP3A4 被诱导", "辛伐他汀代谢加快", "血药浓度↓", "降脂疗效↓"]
    }
  },
  "地西泮": {
    mnemonic: "我代谢慢，别给我再加堵",
    warning: "⚠易错：它是底物，本身不抑制酶",
    shortRole: "底物",
    productNote: "注：奥沙西泮为去甲地西泮的进一步代谢物，并非地西泮的直接代谢产物。",
    chains: {
      normal: ["经 CYP2C19 代谢", "生成活性代谢物", "镇静作用稳定"],
      inhibited: ["CYP2C19 被抑制 ⊣", "地西泮代谢变慢", "血药浓度↑", "镇静延长、宿醉感"],
      induced: ["CYP2C19 被诱导", "地西泮代谢加快", "血药浓度↓", "镇静作用减弱"]
    }
  },
  "可待因": {
    mnemonic: "我要变成吗啡才止痛",
    warning: "⚠易错：它是前药，疗效取决于代谢能力",
    shortRole: "底物·前药",
    perspectiveNote: "注意方向：可待因是被影响的一方。CYP2D6 被抑制时吗啡生成减少、镇痛减弱；被诱导时吗啡生成增多、呼吸抑制风险升高。它本身不抑制也不诱导 CYP2D6。",
    chains: {
      normal: ["经 CYP2D6 活化为吗啡", "生成活性代谢物", "产生镇痛作用（同时带来呼吸抑制风险）"],
      inhibited: ["CYP2D6 被抑制 ⊣", "吗啡生成↓", "镇痛作用↓", "疗效不足"],
      induced: ["CYP2D6 被诱导", "吗啡生成↑", "吗啡过量", "呼吸抑制风险↑"]
    }
  },
  "茶碱": {
    mnemonic: "我脾气急，窗口很窄",
    warning: "⚠易错：浓度稍高就中毒",
    shortRole: "底物",
    perspectiveNote: "注意方向：茶碱是被影响的一方。CYP1A2 被抑制时茶碱蓄积、中毒风险升高；被诱导（如吸烟、利福平）时清除加快、疗效下降。它本身不抑制也不诱导 CYP1A2。",
    chains: {
      normal: ["经 CYP1A2 代谢", "血药浓度维持治疗窗", "平喘作用稳定"],
      inhibited: ["CYP1A2 被抑制 ⊣", "茶碱代谢变慢", "血药浓度↑", "中毒风险↑"],
      induced: ["CYP1A2 被诱导", "茶碱代谢加快", "血药浓度↓", "平喘疗效↓"]
    }
  },
  "硝苯地平": {
    mnemonic: "被催快了，血压就压不住",
    warning: "⚠易错：它不诱导也不抑制酶",
    shortRole: "底物",
    perspectiveNote: "注意方向：硝苯地平是被影响的一方。CYP3A4 被抑制时血压下降过快、反射性心动过速；被诱导时降压作用减弱。它本身不抑制也不诱导 CYP3A4。",
    chains: {
      normal: ["经 CYP3A4 代谢", "血药浓度维持", "降压作用稳定"],
      inhibited: ["CYP3A4 被抑制 ⊣", "硝苯地平代谢变慢", "血药浓度↑", "低血压、头痛"],
      induced: ["CYP3A4 被诱导", "硝苯地平代谢加快", "血药浓度↓", "降压效果↓"]
    }
  },
  "咪达唑仑": {
    mnemonic: "咪达唑仑是 3A4 的体温计——3A4 一冷一热，它最先变。",
    warning: "⚠口服首过效应极强，几乎全部由 CYP3A4 代谢，是评价 3A4 活性的标准探针药。",
    shortRole: "底物",
    perspectiveNote: "注意方向：咪达唑仑是被影响的一方，也是 3A4 活性的温度计。酮康唑抑制 3A4 时它清除变慢、镇静延长；利福平诱导 3A4 时它首过代谢增加、口服几乎失效。它本身不抑制也不诱导 CYP3A4。",
    productNote: "两个羟基代谢物均无临床活性，不产生额外药效。",
    chains: {
      normal: ["咪达唑仑经 CYP3A4 代谢", "生成 1'-羟基咪达唑仑（无活性）", "镇静作用随时间消退"],
      inhibited: ["CYP3A4 被酮康唑抑制 ⊣", "咪达唑仑清除率显著下降", "血药浓度升高", "镇静与呼吸抑制延长"],
      induced: ["合用利福平 → CYP3A4 被诱导", "咪达唑仑首过代谢增加", "口服几乎失效"]
    }
  },
  "酮康唑": {
    mnemonic: "酮康唑是 3A4 的塞子——塞住了，所有 3A4 底物都堵在血里。",
    warning: "⚠CYP3A4 强抑制剂。与辛伐他汀、咪达唑仑等 3A4 底物合用可使对方浓度数倍升高。口服剂型因肝毒性已大幅限用，现多为外用。",
    shortRole: "强抑制剂",
    perspectiveNote: "注意方向：它在抑制别人，而不是被别人抑制。",
    productNote: "自身代谢产物无活性，但它对 3A4 的抑制作用于同服药物。",
    chains: {
      normal: ["酮康唑经 CYP3A4 自身代谢", "生成无活性代谢物", "同时对 CYP3A4 产生抑制"],
      inhibited: ["它抑制 CYP3A4 ⊣", "同服 3A4 底物代谢受阻", "底物浓度升高", "肌病、镇静延长"],
      induced: ["CYP3A4 被诱导", "酮康唑自身代谢加快", "血药浓度↓", "抗真菌疗效↓"]
    }
  },
  "利福平": {
    mnemonic: "利福平是开闸——闸一开，药全冲走了。",
    warning: "⚠外源性强诱导剂，需 3–7 天才起效，停药后 2 周才消退。与口服避孕药、华法林、咪达唑仑合用均会导致对方失效。",
    shortRole: "强诱导剂",
    perspectiveNote: "注意方向：它在诱导别人，而不是被别人诱导。",
    productNote: "注：利福平去乙酰化以肝酯酶为主，CYP3A4 只是次要途径；本页重点是它对外源药的强诱导。",
    chains: {
      normal: ["利福平去乙酰化以肝酯酶为主", "CYP3A4 只是次要途径", "同时对 CYP3A4 产生强烈诱导"],
      inhibited: ["CYP3A4 被抑制", "利福平自身代谢变慢", "血药浓度↑", "肝毒性风险↑"],
      induced: ["它诱导 CYP3A4", "同服底物代谢加快", "底物血药浓度↓", "避孕失效、抗凝不足、镇静消失"]
    }
  },
  "氟康唑": {
    mnemonic: "氟康唑一挡，华法林就漏不出去。",
    warning: "⚠抑制 CYP2C9，与华法林合用可使 INR 显著升高、出血风险增加。",
    shortRole: "抑制剂",
    perspectiveNote: "注意方向：它在抑制华法林代谢，不是自己被抑制。",
    productNote: "注：氟康唑主要以原型经肾排泄，本页通路图只演示它对 CYP2C9 的抑制，不代表其自身消除途径。",
    chains: {
      normal: ["氟康唑主要以原型经肾排泄（约 80%）", "CYP2C9 等氧化代谢仅占少量", "体内药物主要靠原型发挥抗真菌作用"],
      inhibited: ["它抑制 CYP2C9 ⊣", "华法林（S-体）代谢受阻", "INR 升高", "出血风险↑"],
      induced: ["CYP2C9 被诱导", "氟康唑自身代谢加快", "血药浓度↓", "抗真菌疗效↓"]
    }
  },
  "洛伐他汀": {
    mnemonic: "内酯先水解，再被 3A4 收拾",
    warning: "⚠易错：它是底物，且需先经酯酶水解活化",
    shortRole: "底物",
    chains: {
      normal: ["内酯经酯酶水解活化", "经 CYP3A4 代谢", "降脂作用稳定"],
      inhibited: ["CYP3A4 被抑制 ⊣", "洛伐他汀代谢变慢", "血药浓度↑", "肌病风险↑"],
      induced: ["CYP3A4 被诱导", "洛伐他汀代谢加快", "血药浓度↓", "降脂疗效↓"]
    }
  },
  "阿托伐他汀": {
    mnemonic: "长效他汀，3A4 一堵就蓄",
    warning: "⚠易错：它是底物，不是抑制剂",
    shortRole: "底物",
    chains: {
      normal: ["经 CYP3A4 代谢", "血药浓度维持", "降脂作用稳定"],
      inhibited: ["CYP3A4 被抑制 ⊣", "阿托伐他汀代谢变慢", "血药浓度↑", "肌病风险↑"],
      induced: ["CYP3A4 被诱导", "阿托伐他汀代谢加快", "血药浓度↓", "降脂疗效↓"]
    }
  },
  "氟伐他汀": {
    mnemonic: "我走 2C9，不走 3A4",
    warning: "⚠易错：它主要经 CYP2C9，与辛伐他汀的相互作用模式不同",
    shortRole: "底物",
    chains: {
      normal: ["经 CYP2C9 代谢", "血药浓度维持", "降脂作用稳定"],
      inhibited: ["CYP2C9 被抑制 ⊣", "氟伐他汀代谢变慢", "血药浓度↑", "肌病风险↑"],
      induced: ["CYP2C9 被诱导", "氟伐他汀代谢加快", "血药浓度↓", "降脂疗效↓"]
    }
  },
  "普伐他汀": {
    mnemonic: "我不靠 CYP，靠 OATP1B1 进肝",
    warning: "⚠易错：它几乎不经 CYP，CYP 抑制剂对它影响小",
    shortRole: "OATP1B1 底物",
    perspectiveNote: "注意方向：普伐他汀的暴露主要由 OATP1B1 肝摄取决定。CYP 抑制 / 诱导对它影响小，但 OATP1B1 被抑制（如环孢素）或 SLCO1B1 基因型功能降低时，全身暴露升高。",
    chains: {
      normal: ["经 OATP1B1 肝摄取", "以原型经胆汁与肾排泄", "降脂作用稳定"],
      inhibited: ["OATP1B1 被抑制 ⊣", "肝摄取减少", "全身暴露↑", "肌病风险↑"],
      induced: ["OATP1B1 功能增强", "肝摄取增加", "全身暴露↓", "降脂疗效可能下降"]
    }
  },
  "瑞舒伐他汀": {
    mnemonic: "CYP 只占一成，OATP1B1 是主路",
    warning: "⚠易错：CYP2C9 仅占约 10%，主要靠 OATP1B1 处置",
    shortRole: "OATP1B1 底物",
    perspectiveNote: "注意方向：瑞舒伐他汀的暴露主要由 OATP1B1 决定，CYP 抑制影响小。",
    chains: {
      normal: ["经 OATP1B1 肝摄取", "以原型经胆汁与肾排泄", "降脂作用稳定"],
      inhibited: ["OATP1B1 被抑制 ⊣", "肝摄取减少", "全身暴露↑", "肌病风险↑"],
      induced: ["OATP1B1 功能增强", "肝摄取增加", "全身暴露↓", "降脂疗效可能下降"]
    }
  },
  "匹伐他汀": {
    mnemonic: "我走 UGT，不走 3A4",
    warning: "⚠易错：它以 UGT 葡萄糖醛酸化为主，几乎不经 CYP3A4",
    shortRole: "UGT 底物",
    perspectiveNote: "注意方向：匹伐他汀以 II 相 UGT 处置为主，CYP3A4 抑制对其暴露影响小。",
    chains: {
      normal: ["经 UGT 葡萄糖醛酸化", "生成无活性结合物", "降脂作用稳定"],
      inhibited: ["UGT 被抑制 ⊣", "结合减少", "原型暴露↑", "不良反应风险↑"],
      induced: ["UGT 被诱导", "结合加快", "原型暴露↓", "降脂疗效↓"]
    }
  },
  "伏立康唑": {
    mnemonic: "我堵 3A4，自己却被 2C19 代谢",
    warning: "⚠既是 CYP3A4 强抑制剂，又是 CYP2C19 底物；非线性动力学 + 治疗窗窄，需 TDM",
    shortRole: "强抑制剂·底物",
    perspectiveNote: "注意方向：伏立康唑在抑制别人（CYP3A4）的同时，自己也被 CYP2C19 代谢；CYP2C19 基因型显著影响其暴露。",
    chains: {
      normal: ["经 CYP2C19 代谢", "生成无活性 N-氧化物", "同时强抑制 CYP3A4"],
      inhibited: ["它抑制 CYP3A4 ⊣", "同服 3A4 底物代谢受阻", "底物浓度升高", "肌病、镇静延长"],
      induced: ["CYP2C19 被诱导", "伏立康唑代谢加快", "血药浓度↓", "抗真菌疗效↓"]
    }
  },
  "伊曲康唑": {
    mnemonic: "我堵 3A4，也堵 P-gp",
    warning: "⚠CYP3A4 强抑制剂，同时抑制 P-糖蛋白；属双重调节剂",
    shortRole: "强抑制剂",
    perspectiveNote: "注意方向：伊曲康唑在抑制别人（CYP3A4 与 P-gp），而不是被别人抑制。",
    chains: {
      normal: ["经 CYP3A4 代谢", "生成有活性的羟基代谢物", "同时强抑制 CYP3A4 与 P-gp"],
      inhibited: ["它抑制 CYP3A4 ⊣", "同服 3A4 底物代谢受阻", "底物浓度升高", "肌病、镇静延长"],
      induced: ["CYP3A4 被诱导", "伊曲康唑代谢加快", "血药浓度↓", "抗真菌疗效↓"]
    }
  },
  "艾沙康唑": {
    mnemonic: "我是 3A4 的底物，也是中效抑制剂",
    warning: "⚠给药形式是水溶性前药艾沙康唑硫酸酯；抑制谱弱于伊曲康唑 / 酮康唑",
    shortRole: "底物·中效抑制剂",
    perspectiveNote: "注意方向：艾沙康唑既被 CYP3A4 代谢，也中效抑制 CYP3A4。",
    chains: {
      normal: ["前药迅速转化为艾沙康唑", "经 CYP3A4 代谢", "同时中效抑制 CYP3A4"],
      inhibited: ["CYP3A4 被强抑制 ⊣", "艾沙康唑代谢变慢", "血药浓度↑", "不良反应风险↑"],
      induced: ["CYP3A4 被诱导", "艾沙康唑代谢加快", "血药浓度↓", "抗真菌疗效↓"]
    }
  },
  "阿普唑仑": {
    mnemonic: "我靠 3A4，堵了就困",
    warning: "⚠易错：它是 CYP 依赖型苯二氮䓬，与奥沙西泮 / 劳拉西泮不同",
    shortRole: "底物",
    chains: {
      normal: ["经 CYP3A4 代谢", "血药浓度维持", "抗焦虑作用稳定"],
      inhibited: ["CYP3A4 被抑制 ⊣", "阿普唑仑代谢变慢", "血药浓度↑", "镇静延长"],
      induced: ["CYP3A4 被诱导", "阿普唑仑代谢加快", "血药浓度↓", "疗效减弱"]
    }
  },
  "奥沙西泮": {
    mnemonic: "我不走 CYP，走 UGT",
    warning: "⚠易错：它经葡萄糖醛酸结合，CYP 抑制对其影响小",
    shortRole: "UGT 底物",
    perspectiveNote: "注意方向：奥沙西泮是去甲地西泮的进一步代谢物；其清除以 UGT 葡萄糖醛酸结合为主，因此与 CYP 依赖型苯二氮䓬（地西泮、咪达唑仑、阿普唑仑）的相互作用风险显著不同。",
    chains: {
      normal: ["经 UGT 葡萄糖醛酸结合", "生成无活性结合物", "镇静作用稳定"],
      inhibited: ["UGT 被抑制 ⊣", "结合减少", "原型暴露↑", "镇静延长"],
      induced: ["UGT 被诱导", "结合加快", "原型暴露↓", "疗效减弱"]
    }
  },
  "劳拉西泮": {
    mnemonic: "我走 UGT，肝损也相对稳",
    warning: "⚠易错：它经葡萄糖醛酸结合，CYP 依赖低",
    shortRole: "UGT 底物",
    perspectiveNote: "注意方向：劳拉西泮以 UGT 葡萄糖醛酸结合为主，CYP 抑制对其暴露影响小，肝功能受损时相对安全。",
    chains: {
      normal: ["经 UGT 葡萄糖醛酸结合", "生成无活性结合物", "镇静作用稳定"],
      inhibited: ["UGT 被抑制 ⊣", "结合减少", "原型暴露↑", "镇静延长"],
      induced: ["UGT 被诱导", "结合加快", "原型暴露↓", "疗效减弱"]
    }
  },
  "苯妥英": {
    mnemonic: "我催 3A4 干活，自己却走 2C9",
    warning: "⚠强诱导 CYP3A4；饱和动力学 + 治疗窗窄，需 TDM",
    shortRole: "强诱导剂·底物",
    perspectiveNote: "注意方向：苯妥英诱导别人的 CYP3A4，自己却主要经 CYP2C9 代谢。",
    chains: {
      normal: ["经 CYP2C9 代谢", "同时强诱导 CYP3A4", "合用药代谢加速"],
      inhibited: ["CYP2C9 被抑制 ⊣", "苯妥英代谢变慢", "血药浓度↑", "中毒风险↑"],
      induced: ["它诱导 CYP3A4", "同服底物代谢加快", "底物浓度↓", "合用药疗效下降"]
    }
  },
  "苯巴比妥": {
    mnemonic: "我是老牌诱导剂",
    warning: "⚠强诱导 CYP3A4 与 UGT；合用药代谢加速",
    shortRole: "强诱导剂",
    perspectiveNote: "注意方向：苯巴比妥在诱导别人（CYP3A4 与 UGT），自己经 CYP2C9 / CYP2C19 代谢。",
    chains: {
      normal: ["经 CYP2C9 / CYP2C19 代谢", "同时强诱导 CYP3A4 与 UGT", "合用药代谢加速"],
      inhibited: ["CYP2C9 被抑制 ⊣", "苯巴比妥代谢变慢", "血药浓度↑", "中枢抑制加重"],
      induced: ["它诱导 CYP3A4", "同服底物代谢加快", "底物浓度↓", "合用药疗效下降"]
    }
  },
  "伊立替康": {
    mnemonic: "先活化，再被 UGT1A1 灭活",
    warning: "⚠UGT1A1 基因剂量效应：慢代谢者（*28 纯合 / *6 携带）严重毒性风险成倍升高",
    shortRole: "UGT1A1 底物·前药",
    perspectiveNote: "注意方向：伊立替康经羧酸酯酶活化为 SN-38，SN-38 再经 UGT1A1 灭活。UGT1A1 活性降低时 SN-38 蓄积，中性粒细胞减少与腹泻风险升高。",
    productNote: "注：SN-38 是活性代谢物，SN-38G 为其葡萄糖醛酸酯（无活性）；本页通路图重点演示 UGT1A1 的灭活步骤。",
    chains: {
      normal: ["经羧酸酯酶活化为 SN-38", "SN-38 经 UGT1A1 葡萄糖醛酸化", "生成无活性 SN-38G"],
      inhibited: ["UGT1A1 活性降低 ⊣", "SN-38 灭活减少", "SN-38 蓄积", "严重中性粒细胞减少 / 腹泻"],
      induced: ["UGT1A1 活性增强", "SN-38 灭活加快", "SN-38 暴露↓", "抗肿瘤疗效可能下降"]
    }
  },
  "异烟肼": {
    mnemonic: "慢乙酰化的人，我更容易伤肝",
    warning: "⚠NAT2 表型—毒性关联最直接：慢乙酰化者肝毒性校正 OR 2.43，AUC 约升高 2 倍",
    shortRole: "NAT2 底物",
    perspectiveNote: "注意方向：异烟肼的暴露与毒性由 NAT2 表型决定。慢乙酰化者约占 32.4%，肝毒性发生率约 15.2%。",
    chains: {
      normal: ["经 NAT2 乙酰化", "生成无活性乙酰异烟肼", "抗结核作用稳定"],
      inhibited: ["NAT2 活性降低（慢乙酰化）⊣", "乙酰化减慢", "原型暴露↑", "肝毒性风险↑"],
      induced: ["NAT2 活性增强（快乙酰化）", "乙酰化加快", "原型暴露↓", "疗效可能不足"]
    }
  },
  "硫唑嘌呤": {
    mnemonic: "TPMT 和 NUDT15 要一起看",
    warning: "⚠TPMT 与 NUDT15 必须成对评估；双缺陷者标准剂量即可致危及生命的骨髓抑制",
    shortRole: "TPMT/NUDT15 底物·前药",
    perspectiveNote: "注意方向：硫嘌呤类药物的疗效与毒性共同终点是 6-TGN。TPMT 与 NUDT15 均无功能等位基因者需大幅减量（双中间代谢者起始剂量降至常规的 20%–50%）。",
    productNote: "注：6-TGN 为疗效与骨髓抑制的共同终点，6-MMP 与肝毒性相关。",
    chains: {
      normal: ["经硫嘌呤代谢通路", "生成 6-TGN 与 6-MMP", "免疫抑制作用稳定"],
      inhibited: ["TPMT / NUDT15 活性降低 ⊣", "6-TGN 相对生成过多", "6-TGN 蓄积", "骨髓抑制风险↑"],
      induced: ["TPMT / NUDT15 活性增强", "更多走 6-MMP 路线", "6-TGN 生成↓", "疗效不足 + 肝毒性风险↑"]
    }
  },
  "地高辛": {
    mnemonic: "我被 P-gp 泵出去，窗口很窄",
    warning: "⚠P-gp 探针底物 + 治疗窗窄；与「P-gp + CYP3A4 双重调节剂」合用风险显著",
    shortRole: "P-gp 底物",
    perspectiveNote: "注意方向：地高辛几乎不经 CYP 代谢，其暴露主要由 P-gp 外排决定。酮康唑、伊曲康唑等同时抑制 P-gp 与 CYP3A4 的双重调节剂，会使地高辛暴露显著升高。",
    chains: {
      normal: ["经 P-gp 外排处置", "以原型经肾排泄", "强心作用稳定"],
      inhibited: ["P-gp 被抑制 ⊣", "外排减少", "血药浓度↑", "地高辛中毒风险↑"],
      induced: ["P-gp 被诱导", "外排加快", "血药浓度↓", "疗效不足"]
    }
  },
  "环孢素": {
    mnemonic: "我堵 OATP1B1，把他汀留在血里",
    warning: "⚠抑制 OATP1B1，使他汀全身暴露升高；与 SLCO1B1 基因型效应共享同一表型终点",
    shortRole: "OATP1B1 抑制剂·底物",
    perspectiveNote: "注意方向：环孢素抑制 OATP1B1（使合用他汀暴露升高），同时自身是 CYP3A4 与 P-gp 底物。",
    productNote: "注：环孢素对 OATP1B1 的抑制与 SLCO1B1 基因型功能降低，指向同一表型终点——他汀全身暴露升高。",
    chains: {
      normal: ["经 CYP3A4 代谢", "作为 P-gp 底物被外排", "同时抑制 OATP1B1"],
      inhibited: ["它抑制 OATP1B1 ⊣", "合用他汀肝摄取减少", "他汀全身暴露↑", "肌病风险↑"],
      induced: ["CYP3A4 被诱导", "环孢素代谢加快", "血药浓度↓", "免疫抑制不足"]
    }
  }
};

const stateConfig = {
  normal: {
    title: "正常代谢 · 基线",
    button: "正常代谢",
    exportLabel: "正常代谢",
    note: "按主要代谢通路正常转化，作为后续推演的参照。"
  },
  inhibited: {
    title: "该酶被抑制 · 清除减慢",
    button: "该酶被抑制",
    exportLabel: "该酶被抑制",
    note: "酶活性下降 → 底物转化受阻 → 血药浓度升高。"
  },
  induced: {
    title: "该酶被诱导 · 清除加快",
    button: "该酶被诱导",
    exportLabel: "该酶被诱导",
    note: "酶活性增强 → 底物转化加速 → 血药浓度降低。"
  }
};

const interactionScenarios = {
  case_06: {
    scenario_id: "case_06",
    enzyme: "CYP2C19",
    tone: "c19",
    title: "奥美拉唑 × 氯吡格雷",
    inhibitor: {
      name: "奥美拉唑",
      label: "抑制剂",
      meme: "我堵住CYP2C19，别人过不去"
    },
    substrate: {
      name: "氯吡格雷",
      label: "底物 · 前药",
      meme: "我得先变身，才有力气"
    },
    actionLabel: "抑制",
    enzymeStatus: "被抑制",
    interaction_result: "奥美拉唑抑制 CYP2C19，导致氯吡格雷活化减少，活性硫醇代谢物生成下降。",
    outcome: "抗血小板作用↓",
    caution: "前药活化受阻，疗效下降"
  },
  case_07: {
    scenario_id: "case_07",
    enzyme: "CYP2C19",
    tone: "c19",
    title: "奥美拉唑 × 地西泮",
    inhibitor: {
      name: "奥美拉唑",
      label: "抑制剂",
      meme: "我堵住CYP2C19，别人过不去"
    },
    substrate: {
      name: "地西泮",
      label: "底物",
      meme: "我代谢慢，别给我再加堵"
    },
    actionLabel: "抑制",
    enzymeStatus: "被抑制",
    interaction_result: "奥美拉唑抑制 CYP2C19，导致地西泮代谢减慢，血药浓度升高。",
    outcome: "镇静作用延长",
    caution: "嗜睡、宿醉感与跌倒风险需警惕"
  },
  case_08: {
    scenario_id: "case_08",
    enzyme: "CYP3A4",
    tone: "c3a4",
    title: "卡马西平 × 硝苯地平",
    inducer: {
      name: "卡马西平",
      label: "诱导剂",
      meme: "我催着CYP3A4干活"
    },
    substrate: {
      name: "硝苯地平",
      label: "底物",
      meme: "被催快了，血压就压不住"
    },
    actionLabel: "诱导",
    enzymeStatus: "被诱导",
    interaction_result: "卡马西平诱导 CYP3A4，导致硝苯地平代谢加速，血药浓度降低。",
    outcome: "降压效果↓",
    caution: "底物被加速清除，疗效可能不足"
  },
  case_09: {
    scenario_id: "case_09",
    enzyme: "CYP3A4",
    tone: "c3a4",
    title: "卡马西平 × 辛伐他汀",
    inducer: {
      name: "卡马西平",
      label: "诱导剂",
      meme: "我催着CYP3A4干活"
    },
    substrate: {
      name: "辛伐他汀",
      label: "底物",
      meme: "我最怕CYP3A4被堵"
    },
    actionLabel: "诱导",
    enzymeStatus: "被诱导",
    interaction_result: "卡马西平诱导 CYP3A4，导致辛伐他汀代谢加速，血药浓度降低。",
    outcome: "降脂疗效↓",
    caution: "底物被加速清除，疗效可能不足"
  },
  case_10: {
    scenario_id: "case_10",
    enzyme: "CYP3A4",
    tone: "c3a4",
    title: "酮康唑 × 辛伐他汀",
    inhibitor: {
      name: "酮康唑",
      label: "强抑制剂",
      meme: "我把 CYP3A4 堵住了"
    },
    substrate: {
      name: "辛伐他汀",
      label: "底物",
      meme: "我最怕CYP3A4被堵"
    },
    actionLabel: "抑制",
    enzymeStatus: "被抑制",
    interaction_result: "酮康唑抑制 CYP3A4 → 辛伐他汀代谢受阻 → 血药浓度显著升高",
    outcome: "肌病、横纹肌溶解风险升高",
    caution: "底物暴露升高，需警惕肌肉毒性"
  },
  case_11: {
    scenario_id: "case_11",
    enzyme: "CYP2C9",
    tone: "c2c9",
    title: "利福平 × 华法林",
    inducer: {
      name: "利福平",
      label: "强诱导剂",
      meme: "我催着 CYP2C9 干活"
    },
    substrate: {
      name: "华法林",
      label: "底物",
      meme: "我代谢快了，抗凝就弱了"
    },
    actionLabel: "诱导",
    enzymeStatus: "被诱导",
    interaction_result: "利福平诱导 CYP2C9（兼 3A4）→ 华法林代谢加速",
    outcome: "抗凝不足、INR 下降、血栓风险升高",
    caution: "底物被加速清除，需关注 INR 下降"
  },
  case_12: {
    scenario_id: "case_12",
    enzyme: "CYP2C9",
    tone: "c2c9",
    title: "氟康唑 × 华法林",
    inhibitor: {
      name: "氟康唑",
      label: "抑制剂",
      meme: "我把 CYP2C9 堵住了"
    },
    substrate: {
      name: "华法林",
      label: "底物",
      meme: "我代谢慢了，抗凝就强了"
    },
    actionLabel: "抑制",
    enzymeStatus: "被抑制",
    interaction_result: "氟康唑抑制 CYP2C9 → S-华法林代谢受阻",
    outcome: "INR 升高、出血风险升高",
    caution: "S-华法林清除减慢，需关注 INR 升高"
  }
};

const metabolismDepth = {
  phase2: [
    {
      title: "可待因：原药可以直接进入 II 相",
      label: "直接结合 · UGT",
      drugs: ["可待因"],
      steps: [
        { name: "可待因" },
        { via: "UGT2B7 等 · 葡萄糖醛酸化", name: "可待因-6-葡萄糖醛酸苷" }
      ],
      branches: ["另一支：可待因 → CYP2D6 → 吗啡；吗啡再经 UGT2B7 形成 M3G 与 M6G。"],
      notes: [
        "M3G（吗啡-3-葡萄糖醛酸苷）无镇痛活性；M6G（吗啡-6-葡萄糖醛酸苷）仍有镇痛活性。",
        "肾功能下降可使吗啡葡萄糖醛酸结合物蓄积；生成结合物不等于已经排出体外。"
      ],
      takeaway: "II 相既不必先经过 CYP，也不等同于失活。"
    },
    {
      title: "地西泮：活性下游产物还要继续结合",
      label: "下游结合 · UGT",
      drugs: ["地西泮"],
      steps: [
        { name: "地西泮" },
        { via: "I 相 · 去甲基化", name: "去甲地西泮" },
        { via: "进一步羟基化", name: "奥沙西泮" },
        { via: "II 相 · UGT", name: "奥沙西泮葡萄糖醛酸苷" }
      ],
      branches: ["图中只展示一条下游支路，不代表地西泮的全部代谢路径。"],
      notes: [
        "奥沙西泮仍有活性，葡萄糖醛酸结合物无活性。",
        "奥沙西泮不是这条支路中地西泮的直接产物；UGT 结合也不属于 CYP 氧化。"
      ],
      takeaway: "I 相活性代谢物可以继续进入 II 相，不能在第一个产物处停止推演。"
    }
  ],
  transport: [
    {
      title: "辛伐他汀：肝摄取不是 CYP 氧化",
      label: "摄取 · OATP1B1",
      drugs: ["辛伐他汀"],
      steps: [
        { name: "血液中的辛伐他汀酸" },
        { via: "OATP1B1 · 跨膜摄取", name: "肝细胞内的辛伐他汀酸" }
      ],
      branches: ["功能降低：肝摄取减少 → 辛伐他汀酸全身暴露升高 → 肌病风险增加。"],
      notes: [
        "SLCO1B1 是编码 OATP1B1 的基因；例如 c.521T>C 可降低转运功能。并非所有变异都会造成同样风险。",
        "这里特指辛伐他汀酸的摄取；不能把所有他汀、所有分子形式和所有转运体画成同一条通路。"
      ],
      takeaway: "同样是暴露升高，原因可以是摄取减少，而不只是代谢酶被抑制。"
    },
    {
      title: "利福平：先区分外排方向，再区分给药时程",
      label: "外排 · P-糖蛋白",
      drugs: ["利福平"],
      steps: [
        { name: "肠上皮细胞内的 P-gp 底物" },
        { via: "P-糖蛋白 · 向肠腔外排", name: "肠腔中的同一分子" }
      ],
      branches: ["反复使用利福平：可诱导肠道 P-gp 及多种代谢酶，使部分合用底物暴露降低。"],
      notes: [
        "急性单次给药的利福平可抑制 OATP1B 摄取；这与反复给药后的酶 / 转运体诱导不是同一个情景。",
        "净效应取决于底物、给药时程和途径，不能概括为“利福平永远使浓度降低”。本图演示的是合用底物，不是利福平自身的外排路径。"
      ],
      takeaway: "外排改变药物的位置；诱导与抑制的方向还必须结合时间判断。"
    }
  ],
  activation: [
    {
      title: "氯吡格雷：两步氧化，多酶参与",
      label: "双步活化",
      drugs: ["氯吡格雷", "奥美拉唑"],
      steps: [
        { name: "氯吡格雷" },
        { via: "第 1 步 · CYP2C19 / CYP1A2 / CYP2B6", name: "2-氧代氯吡格雷" },
        { via: "第 2 步 · CYP3A4 / CYP2C19 / CYP2B6 / CYP2C9", name: "活性硫醇代谢物" }
      ],
      branches: ["竞争支路：大部分氯吡格雷经酯酶水解，生成无活性的羧酸代谢物，并不进入活化链。"],
      notes: [
        "CYP2C19 参与两步，CYP3A4 参与第二步；不能简写为固定的 CYP2C19 → CYP3A4 接力。各酶贡献比例受研究条件影响。",
        "CYP2C19 功能降低或被奥美拉唑抑制时，活性代谢物生成可减少，抗血小板作用减弱。"
      ],
      takeaway: "数反应步骤，不数酶名；同时看进入活化链与进入失活支路的分流。"
    },
    {
      title: "可待因：一步生成吗啡，不等于只走一条路",
      label: "单步活化",
      drugs: ["可待因"],
      steps: [
        { name: "可待因" },
        { via: "CYP2D6 · O-去甲基化", name: "吗啡" }
      ],
      branches: ["并行支路：UGT 直接结合；CYP3A4 生成去甲可待因。这些不算作生成吗啡的第二步。"],
      notes: [
        "CYP2D6 低功能 / 被抑制 → 吗啡生成减少、镇痛减弱；超快代谢表型 → 吗啡暴露升高、呼吸抑制风险增加。",
        "超快代谢是遗传表型，不等于药物把 CYP2D6 诱导了；不要直接套用“诱导 → 活化增加”的通用按钮情景。"
      ],
      takeaway: "活化步数、并行消除与遗传表型必须分别理解。"
    }
  ]
};
