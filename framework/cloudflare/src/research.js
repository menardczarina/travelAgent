// ==========================================
// 研学产品设计模块（迁移自 services/research.py）
// 纯本地生成器 + 可选 LLM 增强
// ==========================================

const SEASON_FACTORS = {
  '平日': 1.0, '周末': 1.1, '寒假': 1.05, '暑假': 1.15, '五一': 1.25, '国庆': 1.25,
};

const SEASON_TIPS = {
  '平日': ['工作日景区人流少，适合深度访谈与岗位见习', '部分场馆周一闭馆，需提前核对开放时间'],
  '周末': ['周末景区人流上升，建议错峰安排室内课程', '提前 3 天预订住宿可稳定均价'],
  '寒假': ['冬季早晚温差大，户外调研建议安排在午后', '寒假亲子客流多，职业体验需提前预约'],
  '暑假': ['暑期为研学旺季，住宿与门票价格上浮约 15%', '高温时段安排室内工作坊，注意防暑补水'],
  '五一': ['五一假期客流高峰，价格上浮约 25%，务必提前锁价', '热门景区建议预约早场，避开 10:00-15:00 高峰'],
  '国庆': ['国庆假期客流高峰，价格上浮约 25%，需提前 2 周预订', '交通票务紧张，建议统一购票并预留机动时间'],
};

const MAJOR_LIBRARY = {
  '旅游管理': { careers: ['文旅产品经理', '景区运营专员', '研学旅行指导师'], skills: ['研学课程设计工作坊', '景区动线调研与复盘', '文旅直播带练'] },
  '酒店管理': { careers: ['酒店运营主管', '民宿主理人', '会务统筹'], skills: ['服务流程观察表实操', '房态与收益管理沙盘', '客户体验访谈技巧'] },
  '数字媒体艺术': { careers: ['短视频编导', '视觉设计师', '新媒体运营'], skills: ['短视频拍摄剪辑实操', 'AI 生图与视觉合成', '账号内容矩阵设计'] },
  '数字媒体技术': { careers: ['数字内容工程师', '交互设计师', '虚拟现实开发'], skills: ['AI 数字人制作', '交互原型快速搭建', '多媒体素材自动化处理'] },
  '电子商务': { careers: ['电商运营', '直播带货主播', '选品专员'], skills: ['直播间搭建与话术演练', '选品与定价策略', '店铺数据复盘'] },
  '市场营销': { careers: ['品牌策划', '市场调研分析师', '活动运营'], skills: ['消费者访谈与问卷设计', '营销活动方案路演', '数据可视化复盘'] },
  '学前教育': { careers: ['幼儿园教师', '研学活动带领员', '儿童内容策划'], skills: ['儿童活动带领技巧', '研学手册儿童版设计', '安全预案演练'] },
  '大数据与会计': { careers: ['财务分析专员', '成本核算员', '经营数据分析'], skills: ['成本测算表搭建', '经营数据看板制作', '预算偏差分析'] },
  '计算机应用技术': { careers: ['前端开发', '数据分析师', 'AI 应用工程师'], skills: ['AI 编程助手实操', '数据抓取与清洗', '原型工具快速开发'] },
  '汉语言文学': { careers: ['内容编辑', '文案策划', '文化解说员'], skills: ['解说词撰写工作坊', '故事化文案训练', '新媒体标题优化'] },
  '视觉传达设计': { careers: ['品牌设计师', '文创产品设计', '插画师'], skills: ['文创视觉提案', '海报版式实操', 'AI 辅助设计工作流'] },
  '环境艺术设计': { careers: ['展陈设计师', '空间软装设计', '文旅场景设计'], skills: ['展陈动线测绘', '空间速写与提案', '材料与工艺认知'] },
  '会展策划与管理': { careers: ['会展策划', '活动执行', '场馆运营'], skills: ['活动流程排期表', '现场执行分工演练', '展会调研报告'] },
  '人工智能技术应用': { careers: ['AI 训练师', '智能产品运营', '数据标注工程师'], skills: ['提示词工程工作坊', 'AI 数字人短视频制作', '模型效果评测'] },
};

const DEFAULT_MAJOR = { careers: ['文旅运营专员', '新媒体运营', '研学导师'], skills: ['AI 工具实操', '短视频制作', '调研与复盘'] };

const INTEREST_LIBRARY = {
  '非遗手作': ['非遗技艺传承与创新', '竹编/蜀绣工坊动手体验，产出小样作品'],
  '乡村文旅': ['乡村文旅运营', '村落业态调研与主理人访谈'],
  '数字营销': ['数字营销与新媒体', '账号定位、选题与投放策略'],
  '短视频创作': ['短视频内容生产', '脚本-拍摄-剪辑全流程演练'],
  '直播电商': ['直播电商实操', '选品、话术与直播间搭建'],
  'AI工具': ['AI 工具提效', '提示词与自动化工作流'],
  'AI数字人': ['AI 数字人与虚拟形象', '数字人形象与口播视频制作'],
  '数据分析': ['数据复盘与分析', '消费数据整理与可视化'],
  '研学课程设计': ['研学课程设计', '任务卡与评价量规设计'],
  '文旅IP孵化': ['文旅 IP 孵化', 'IP 形象与文创衍生设计'],
};

const DESTINATION_SCENES = {
  '成都': [
    ['青神竹编非遗工坊', '中国竹编艺术之乡，跟随省级传承人学习竹编技艺与产品创新'],
    ['道明竹艺村', '观察竹艺村落的文旅运营、业态布局与村民共益模式'],
    ['宽窄巷子运营中心', '文旅街区商业动线与业态组合的岗位见习'],
    ['四川博物院文创部', '博物馆文创开发与 IP 授权案例研学'],
    ['东郊记忆数字文创园', '数字内容企业、短视频基地参观与访谈'],
    ['春熙路商圈', '青年消费市场田野调查与客群访谈'],
  ],
  '井冈山': [
    ['井冈山革命博物馆', '红色展陈叙事与研学课程设计案例'],
    ['茨坪毛泽东同志旧居', '红色讲解词撰写与现场解说岗位体验'],
    ['黄洋界哨口', '山岳型景区客流管理与研学动线设计'],
    ['茅坪八角楼与龙江书院', '红色文旅 IP 与文创衍生开发调研'],
    ['神山村', '乡村文旅运营、村民共益模式与主理人访谈'],
    ['大井朱毛旧居与红军标语', '红色史料田野采集与讲解词创作'],
  ],
};

// 研学类型优先于目的地：策划页显式选择的类型决定使用哪套场景库
const RESEARCH_TYPE_SCENES = {
  '红色研学': DESTINATION_SCENES['井冈山'],
  '非遗研学': DESTINATION_SCENES['成都'],
};

const DEFAULT_SCENES = [
  ['当地文旅局/文旅企业', '行业岗位见习与职业访谈'],
  ['研学实践工坊', '地方文化体验与从业者访谈'],
  ['文创园区', '数字文创企业考察'],
  ['知名景区', '景区运营模式调研'],
  ['新媒体直播基地', '短视频与直播实践'],
];

const FOCUS_DIMENSIONS = ['职业体验', '专业拓展', '硬核技能'];

const HARD_SKILL_WORKSHOPS = [
  ['AI 工具提效工作坊', '用 AI 完成资料检索、提纲生成与文案初稿', '产出一份 AI 辅助调研提纲'],
  ['短视频拍摄剪辑实操', '手机运镜、分镜设计与剪映快速成片', '产出 30 秒研学 Vlog 一条'],
  ['直播带货演练', '选品、话术与直播间流程模拟', '完成 10 分钟模拟直播'],
  ['数据复盘工作坊', '消费数据整理、图表制作与洞察输出', '产出一页数据看板'],
  ['AI 数字人制作', '数字人形象设定与口播视频生成', '产出 15 秒数字人口播视频'],
  ['研学手册排版工作坊', '图文排版与信息层级设计', '产出个人研学手册样张'],
];

const BUDGET_ITEMS = [
  ['transport', '交通出行', 0.16], ['lodging', '住宿', 0.24], ['food', '餐饮', 0.18],
  ['course', '课程与门票', 0.20], ['insurance', '保险', 0.02], ['materials', '研学物料', 0.03],
  ['mentor', '导师与讲解', 0.09], ['reserve', '机动预备', 0.08],
];

const DAY_THEMES = [
  '开营导入 · 职业初见', '职业体验 · 岗位跟随', '专业拓展 · 田野调研',
  '硬核技能 · 工具实战', '专业拓展 · 案例深研', '硬核技能 · 内容生产',
];

const round2 = (n) => Math.round(n * 100) / 100;
const majorProfile = (major) => MAJOR_LIBRARY[major] || DEFAULT_MAJOR;

function interestModules(interests) {
  const modules = [];
  for (const name of interests || []) {
    if (INTEREST_LIBRARY[name]) {
      const [module, hint] = INTEREST_LIBRARY[name];
      modules.push({ name, module, hint });
    } else if (String(name).trim()) {
      modules.push({
        name,
        module: `${name}主题探究`,
        hint: `围绕「${name}」开展实地调研、案例拆解与成果产出`,
      });
    }
  }
  if (!modules.length) {
    for (const name of ['乡村文旅', '短视频创作']) {
      const [module, hint] = INTEREST_LIBRARY[name];
      modules.push({ name, module, hint });
    }
  }
  return modules;
}

export function buildSpec(major, interests, focus, season, researchType = '', requirements = '') {
  const profile = majorProfile(major);
  const modules = interestModules(interests);
  const customRequirements = String(requirements || '')
    .split(new RegExp('[' + String.fromCharCode(10) + '；;。]+'))
    .map((x) => x.trim()).filter(Boolean);
  return {
    major,
    research_type: researchType || '',
    custom_requirements: customRequirements,
    careers: profile.careers,
    interest_modules: modules.map((m) => m.module),
    hard_skills: profile.skills,
    season,
    season_tips: SEASON_TIPS[season] || SEASON_TIPS['平日'],
    assessment: [
      '岗位观察记录完整性（30%）', '研学成果作品质量（30%）',
      '团队协作与表达（20%）', '数据与复盘严谨度（20%）',
    ],
  };
}

export function buildBudget(totalBudget, people, teachers, season) {
  const factor = SEASON_FACTORS[season] || 1.0;
  const items = BUDGET_ITEMS.map(([key, label, ratio]) => ({ key, label, ratio, amount: round2(totalBudget * ratio) }));
  return {
    total_budget: round2(totalBudget),
    per_person: people ? round2(totalBudget / people) : totalBudget,
    people_count: people,
    teacher_count: teachers,
    season_factor: factor,
    items,
    notes: [
      `${season}出行价格系数 ${factor.toFixed(2)}，住宿、门票与课程已按旺季上浮计入`,
      `按 ${people} 名学生 + ${teachers} 名带队老师核算，人均 = 团队总价 / 学生人数`,
      '导师与讲解费按团队整包计入，不随人数线性增长',
      '机动预备金用于临时加场、交通改签与应急支出',
    ],
  };
}

function scenesFor(destination, researchType) {
  // 自定义目的地不套用其他城市的具体点位，改用通用场景避免串味
  if (!DESTINATION_SCENES[destination]) return DEFAULT_SCENES;
  return RESEARCH_TYPE_SCENES[researchType] || DESTINATION_SCENES[destination];
}

function activityCost(courseDaily, slot) {
  return slot === 1 || slot === 2 ? round2(courseDaily * 0.5) : 0.0;
}

export function buildItinerary(destination, days, major, interests, focus, researchType = '', requirements = '') {
  const profile = majorProfile(major);
  const modules = interestModules(interests);
  const scenes = scenesFor(destination, researchType);
  const typeText = researchType ? `按「${researchType}」研学类型` : '';
  const reqText = String(requirements || '').trim();
  const focusSet = focus && focus.length ? new Set(focus) : new Set(FOCUS_DIMENSIONS);
  const careers = profile.careers;
  const skills = profile.skills;
  const courseDaily = 120.0;
  const itinerary = [];

  for (let d = 1; d <= days; d++) {
    let theme;
    if (d === 1) theme = '开营导入 · 职业初见';
    else if (d === days) theme = '成果汇报 · 结营发布';
    else theme = DAY_THEMES[(d - 1) % DAY_THEMES.length];

    const [sceneName, sceneDesc] = scenes[(d - 1) % scenes.length];
    const [nextSceneName, nextSceneDesc] = scenes[d % scenes.length];
    const module = modules[(d - 1) % modules.length];
    const [skillName, skillDesc, skillTask] = HARD_SKILL_WORKSHOPS[(d - 1) % HARD_SKILL_WORKSHOPS.length];

    const activities = [];
    if (d === 1) {
      activities.push({
        time: '09:30', title: '开营破冰 · 研学目标共创', dimension: '职业体验',
        description: `围绕「${major}」专业方向${typeText}明确本次研学目标与个人任务清单，完成团队分工。${reqText ? `带队补充需求：${reqText}。` : ''}`,
        cost: 0.0, task: '完成《研学目标与任务清单》并组内宣读',
      });
      activities.push({
        time: '14:00', title: `${sceneName}：行业导入讲座`, dimension: '专业拓展',
        description: sceneDesc, cost: activityCost(courseDaily, 1),
        task: '记录 3 个行业关键概念与 3 个待调研问题',
      });
    } else {
      activities.push({
        time: '09:30', title: `${sceneName}：${careers[0]}岗位跟随`, dimension: '职业体验',
        description: `${sceneDesc}。跟随一线从业者完成半日岗位见习，访谈职业成长路径。`,
        cost: 0.0, task: `完成《${careers[0]}岗位观察记录表》`,
      });
      activities.push({
        time: '11:00', title: `${module.module}：${nextSceneName}实地调研`, dimension: '专业拓展',
        description: `${module.hint}。结合${nextSceneDesc}，完成主题调研。`,
        cost: activityCost(courseDaily, 2),
        task: `围绕「${module.module}」产出调研提纲与现场照片 5 张`,
      });
    }
    activities.push({
      time: d === 1 ? '15:30' : '14:00', title: skillName, dimension: '硬核技能',
      description: `${skillDesc}（关联专业能力：${skills[(d - 1) % skills.length]}）。`,
      cost: activityCost(courseDaily, 2), task: skillTask,
    });
    if (d === days) {
      activities.push({
        time: '16:00', title: '成果路演 · 结营发布', dimension: '专业拓展',
        description: '各组展示研学成果（手册、短视频、文创原型），导师点评并颁发结营证书。',
        cost: 0.0, task: '完成 5 分钟成果路演与组间互评',
      });
    } else {
      activities.push({
        time: '16:30', title: '每日复盘 · 手册填写', dimension: '职业体验',
        description: '整理当日观察记录、照片与数据，完成研学手册当日页面。',
        cost: 0.0, task: '完成研学手册当日页与明日问题清单',
      });
    }
    let finalActivities = activities;
    if (!FOCUS_DIMENSIONS.every((x) => focusSet.has(x))) {
      const filtered = activities.filter((a) => focusSet.has(a.dimension));
      if (filtered.length) finalActivities = filtered;
    }
    itinerary.push({ day_number: d, theme, activities: finalActivities });
  }
  return itinerary;
}

function cleanAndParseJSON(text) {
  let cleaned = (text || '').trim();
  if (cleaned.startsWith('```')) {
    const idx = cleaned.indexOf('\n');
    if (idx !== -1) cleaned = cleaned.slice(idx + 1);
    if (cleaned.endsWith('```')) cleaned = cleaned.slice(0, -3);
    cleaned = cleaned.trim();
  }
  return JSON.parse(cleaned);
}

// 可选 LLM 增强研学行程，失败返回 null（走本地生成器）
export async function generateResearchItineraryWithLLM(args, env = {}) {
  const base = env.LLM_BASE_URL;
  const key = env.LLM_API_KEY;
  const model = env.LLM_MODEL || 'gpt-4o-mini';
  if (!base || !key) return null;
  const prompt = `你是研学产品设计专家。为大学生设计 ${args.days} 天「${args.destination}」研学行程（${args.season}，${args.people} 名学生 + ${args.teachers} 名老师）。
专业：${args.major}；职业方向：${args.careers}；兴趣模块：${args.modules}。
研学类型：${args.research_type || '综合研学'}；带队补充需求：${args.requirements || '无'}。
每天 3-4 个活动，覆盖职业体验、专业拓展、硬核技能三类维度，必须可执行、与专业相关、区别于传统旅游，并尽量呼应研学类型与补充需求。
仅返回 JSON：{"itinerary":[{"day_number":1,"theme":"主题","activities":[{"time":"09:30","title":"名称","dimension":"职业体验|专业拓展|硬核技能","description":"说明","cost":0.0,"task":"学生任务"}]}]}`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    const res = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model, temperature: 0.7,
        messages: [
          { role: 'system', content: 'Return raw JSON only, no markdown.' },
          { role: 'user', content: prompt },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const content = (await res.json())?.choices?.[0]?.message?.content;
    const data = cleanAndParseJSON(content);
    const itinerary = data.itinerary;
    if (!Array.isArray(itinerary) || itinerary.length !== args.days) return null;
    for (const day of itinerary) {
      if (!Array.isArray(day?.activities) || !day.activities.length) return null;
    }
    return itinerary;
  } catch (e) {
    console.warn(`Research LLM failed (${e.message}); using local generator.`);
    return null;
  }
}

export async function buildResearchPlan(args, env = {}) {
  const spec = buildSpec(args.major, args.interests, args.focus, args.season, args.research_type, args.requirements);
  const budget = buildBudget(args.total_budget, args.people, args.teachers, args.season);
  let itinerary = await generateResearchItineraryWithLLM({
    destination: args.destination, days: args.days, major: args.major,
    careers: spec.careers, modules: spec.interest_modules, season: args.season,
    people: args.people, teachers: args.teachers,
    research_type: args.research_type || '', requirements: args.requirements || '',
  }, env);
  if (!itinerary) itinerary = buildItinerary(args.destination, args.days, args.major, args.interests, args.focus, args.research_type, args.requirements);
  return { spec, budget, itinerary };
}
