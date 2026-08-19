import { LPProblem } from '../types';

export const CLASSIC_CASES: LPProblem[] = [
  {
    id: 'case_product_pricing',
    title: '1. 工厂产品组合动态定价',
    category: '生产与定价优化',
    description: '制造车间生产精品书桌 (x₁) 与人体工学椅 (x₂)，面临木工、油漆及质检包装等工时资源限制，需评估单件利润与工时瓶颈的灵敏度。',
    sense: 'max',
    variables: [
      { id: 'v1', name: '精品书桌 (件)', symbol: 'x_1', c: 40, min: 0, description: '单件书桌基准利润 40 元' },
      { id: 'v2', name: '工学椅 (件)', symbol: 'x_2', c: 30, min: 0, description: '单件工学椅基准利润 30 元' },
    ],
    constraints: [
      { id: 'c1', name: '木工工时 (小时)', coefficients: [2, 1], relation: '<=', rhs: 100, unit: 'h', description: '制作书桌需 2h，工学椅需 1h，总可用 100h' },
      { id: 'c2', name: '油漆喷涂 (小时)', coefficients: [1, 2], relation: '<=', rhs: 80, unit: 'h', description: '书桌需 1h，工学椅需 2h，总可用 80h' },
      { id: 'c3', name: '质检包装 (件数)', coefficients: [0, 1], relation: '<=', rhs: 35, unit: '件', description: '工学椅包装质检上限 35 件' },
    ],
    contextStory: '在市场供需波动下，原材料与终端售价频繁调整。管理层需要知道：书桌售价在何种区间浮动无需调整生产线节奏？若外协租赁额外油漆车间工时，最高愿意支付多少溢价（影子价格）？',
    decisionAdvice: '木工与油漆工时同时处于饱和瓶颈状态，增加油漆工时的边际收益（影子价格）最为显著。'
  },
  {
    id: 'case_material_blending',
    title: '2. 原料价格波动调配',
    category: '原材料采购与配比',
    description: '冶金特种合金熔炼中，通过调配特级精炼废料 (x₁) 与标准生铁 (x₂)，在碳含量、抗拉硬度及熔炉总容积约束下实现综合经济效益最大化。',
    sense: 'max',
    variables: [
      { id: 'v1', name: '特级精废料 (吨)', symbol: 'x_1', c: 50, min: 0, description: '单吨产出增值收益 50 万元' },
      { id: 'v2', name: '标准生铁 (吨)', symbol: 'x_2', c: 45, min: 0, description: '单吨产出增值收益 45 万元' },
    ],
    constraints: [
      { id: 'c1', name: '碳当量上限控制', coefficients: [3, 2], relation: '<=', rhs: 120, unit: '标准单位', description: '熔炼碳析出控制上限 120' },
      { id: 'c2', name: '抗拉强度添加剂', coefficients: [1, 3], relation: '<=', rhs: 90, unit: 'kg', description: '微量元素添加剂总量 90kg' },
      { id: 'c3', name: '精炼炉容积配额', coefficients: [1, 1], relation: '<=', rhs: 50, unit: '吨', description: '总投料质量上限 50 吨' },
    ],
    contextStory: '国际大宗金属行情剧烈波动。采购部急需利用 100% 规则评估当特废料与生铁价格同时上浮或下挫时，现有最佳熔炼配方是否依然稳健。',
    decisionAdvice: '当精废料收益率在 [30, 67.5] 区间内变动时，最优投料基结构维持不变，技术工艺具有极高容错弹性。'
  },
  {
    id: 'case_workforce_quota',
    title: '3. 人力资源限额弹性分析',
    category: '排班与工时弹性',
    description: '高新技术企业在交付峰期配置白班研发工程师 (x₁) 与夜班支持工程师 (x₂)，评估技能工时总额与主管指导负荷下的产出边界。',
    sense: 'max',
    variables: [
      { id: 'v1', name: '白班研发组 (人天)', symbol: 'x_1', c: 60, min: 0, description: '研发交付综合价值 60 点/人天' },
      { id: 'v2', name: '夜班攻关组 (人天)', symbol: 'x_2', c: 50, min: 0, description: '应急保障综合价值 50 点/人天' },
    ],
    constraints: [
      { id: 'c1', name: '核心实验室机时', coefficients: [4, 2], relation: '<=', rhs: 160, unit: '小时', description: '白班需 4h/组，夜班需 2h/组，总机时 160h' },
      { id: 'c2', name: '技术主管协同负荷', coefficients: [2, 3], relation: '<=', rhs: 150, unit: '工时', description: '白班需 2h，夜班需 3h，主管指导上限 150h' },
      { id: 'c3', name: '夜班劳工安全红线', coefficients: [0, 1], relation: '<=', rhs: 40, unit: '人天', description: '严格遵守劳动法夜班组数限制 40 人天' },
    ],
    contextStory: 'HR 与项目总监需要评估：若申请 20% 加班费提高实验室机时预算，新增产出能否完全覆盖加班薪酬开支？影子价格给出了精确的收支平衡临界点。',
    decisionAdvice: '实验室机时的影子价格表明每增加 1 小时机时可创造 10 点综合产值，显著高于主管工时的边际效益。'
  },
  {
    id: 'case_logistics_freight',
    title: '4. 物流运输运价调整',
    category: '干线调度与运力分配',
    description: '智慧物流网络中调配高铁极速货运通道 (x₁) 与干线重卡车队 (x₂)，在自动化分拣吞吐量、高速通行路权及绿色碳排放指标下最大化运输毛利。',
    sense: 'max',
    variables: [
      { id: 'v1', name: '高铁极速货运 (千件)', symbol: 'x_1', c: 70, min: 0, description: '单千件运输毛利 70 万元' },
      { id: 'v2', name: '干线重卡班列 (千件)', symbol: 'x_2', c: 80, min: 0, description: '单千件运输毛利 80 万元' },
    ],
    constraints: [
      { id: 'c1', name: '枢纽分拣吞吐能力', coefficients: [2, 4], relation: '<=', rhs: 200, unit: '吞吐单元', description: '高铁通道占 2 单元，重卡占 4 单元，总额 200' },
      { id: 'c2', name: '跨省干线路权指标', coefficients: [3, 2], relation: '<=', rhs: 180, unit: '路权配额', description: '高铁占 3 配额，重卡占 2 配额，总额 180' },
      { id: 'c3', name: '低碳合规排量上限', coefficients: [1, 1], relation: '<=', rhs: 70, unit: '碳分', description: '环保碳排限制总量 70 碳分' },
    ],
    contextStory: '油价调价与铁路货运打折使两通道毛利发生联动。调度系统运用灵敏度分析与对偶单纯形法，在新开通支线航线（引入新变量）时瞬间完成再优化。',
    decisionAdvice: '分拣吞吐量与干线路权均处于紧约束状态，此时应重点提升分拣自动化效率以拓展瓶颈。'
  },
  {
    id: 'case_portfolio_risk',
    title: '5. 投资组合风险容忍度',
    category: '资产配置与量化风控',
    description: '量化基金配置高成长硬科技股指 ETF (x₁) 与稳健绿色能源债券 (x₂)，在最大 VaR 风险波动率、流动性锁定期及 ESG 评级合规约束下求最优回报。',
    sense: 'max',
    variables: [
      { id: 'v1', name: '硬科技成长资产 (亿)', symbol: 'x_1', c: 85, min: 0, description: '预期年化收益率折算系数 85' },
      { id: 'v2', name: '绿能稳健固收 (亿)', symbol: 'x_2', c: 65, min: 0, description: '预期年化收益率折算系数 65' },
    ],
    constraints: [
      { id: 'c1', name: '波动率风险敞口限额', coefficients: [3, 1], relation: '<=', rhs: 90, unit: '风险单位', description: '科技股占 3 单位，绿能占 1 单位，上限 90' },
      { id: 'c2', name: '流动性锁定压力测试', coefficients: [2, 3], relation: '<=', rhs: 120, unit: '流动性指数', description: '总流动性占用上限 120' },
      { id: 'c3', name: 'ESG 绿色合规门槛', coefficients: [1, 2], relation: '<=', rhs: 70, unit: 'ESG得分', description: '绿色合规综合限制 70' },
    ],
    contextStory: '宏观加息预期改变了固收资产的相对吸引力。投资决策委员会通过参数演化曲线观察收益率随科技股贴现率变动的分段线性演变过程。',
    decisionAdvice: '当科技股资产收益率提升至 130 以上时，最优配置点发生基跃迁，资金将全力向成长资产倾斜。'
  },
  {
    id: 'case_supply_chain_expansion',
    title: '6. 供应链产能扩建决策',
    category: '战略资本投资与扩产',
    description: '高精半导体装备制造工厂生产旗舰光电模块 (x₁) 与生态传感模块 (x₂)，评估扩建万级洁净室、增置数控机床或扩容变电站变压器的边际资本回报。',
    sense: 'max',
    variables: [
      { id: 'v1', name: '旗舰光电模块 (套)', symbol: 'x_1', c: 110, min: 0, description: '单套高毛利收益 110 万元' },
      { id: 'v2', name: '生态传感模块 (套)', symbol: 'x_2', c: 90, min: 0, description: '单套量产收益 90 万元' },
    ],
    constraints: [
      { id: 'c1', name: '洁净室工位总机时', coefficients: [5, 2], relation: '<=', rhs: 250, unit: '机时', description: '旗舰需 5h，传感需 2h，当前总机时 250h' },
      { id: 'c2', name: '五轴数控精密机加', coefficients: [3, 4], relation: '<=', rhs: 240, unit: '台时', description: '旗舰需 3h，传感需 4h，当前总机时 240h' },
      { id: 'c3', name: '工业变电配电功率', coefficients: [2, 3], relation: '<=', rhs: 160, unit: 'kVA', description: '用电负荷上限 160 kVA' },
    ],
    contextStory: '董事会正审批 5000 万扩产预算。通过灵敏度分析计算各瓶颈资源的影子价格，精准指出投资哪一类机房设备能在最短周期内实现资本回收。',
    decisionAdvice: '洁净室与配电功率是当前的双重瓶颈，影子价格表明扩建洁净室机时带来的利润增量显著超越采购数控机床。'
  }
];
