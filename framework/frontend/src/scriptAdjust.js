// 脚本按需调整：把调整方向与自定义需求转成真实的 Markdown 改写
// 纯函数，无副作用；短视频脚本 / 直播脚本共用

export const CUSTOM_DIR = '无 · 自行填写';

export const ADJUST_DIRECTIONS = [
  { key: 'shorter', label: '压缩时长' },
  { key: 'lively', label: '更口语活泼' },
  { key: 'parents', label: '面向家长' },
  { key: 'professional', label: '突出专业收获' },
  { key: 'interactive', label: '增加互动环节' },
  { key: 'safety', label: '强调安全与费用' },
  { key: 'formal', label: '更正式克制' },
];

const labelOf = (key) => (ADJUST_DIRECTIONS.find((d) => d.key === key) || {}).label || key;

function replaceLine(content, prefix, text) {
  const lines = content.split('\n');
  const i = lines.findIndex((l) => l.startsWith(prefix));
  if (i >= 0) lines[i] = typeof text === 'function' ? text(lines[i]) : text;
  return lines.join('\n');
}

// 已存在同名段落则在该段内追加（去重），否则追加到文末
function upsertSection(content, heading, lines) {
  const ls = content.split('\n');
  const idx = ls.findIndex((l) => l.trim() === heading);
  if (idx === -1) {
    return content.replace(/\n*$/, '\n') + `\n${heading}\n${lines.join('\n')}\n`;
  }
  let end = ls.length;
  for (let i = idx + 1; i < ls.length; i += 1) {
    if (ls[i].startsWith('## ')) { end = i; break; }
  }
  const existing = ls.slice(idx, end);
  const add = lines.filter((l) => !existing.includes(l));
  let insert = end;
  while (insert > idx + 1 && ls[insert - 1].trim() === '') insert -= 1;
  ls.splice(insert, 0, ...add);
  return ls.join('\n');
}

// 压缩「## 二、」里的表格数据行，保留前 keep 条
function trimTableRows(content, keep) {
  const lines = content.split('\n');
  const out = [];
  let inSection = false;
  let seen = 0;
  for (const line of lines) {
    if (line.startsWith('## 二、')) inSection = true;
    else if (inSection && line.startsWith('## ')) inSection = false;
    const isDivider = /^\|[\s:|-]+$/.test(line) && line.includes('--');
    const isHeader = /^\|\s*(镜号|时段)\s*\|/.test(line);
    if (inSection && line.startsWith('|') && !isDivider && !isHeader) {
      seen += 1;
      if (seen > keep) continue;
    }
    out.push(line);
  }
  return out.join('\n');
}

// 自定义需求关键词 → 定向增强，返回 { lines, hits }
function customActions(text, isVideo) {
  const lines = [];
  const hits = [];
  const has = (...words) => words.some((w) => text.includes(w));
  if (has('互动', '抽奖', '福袋', '评论', '连麦', '投票', '提问', '弹幕')) {
    hits.push('互动设计');
    lines.push('- 互动加更：按需求设置评论关键词与整点抽奖，助播每 10 分钟汇总一次提问');
    lines.push('- 互动加更：' + (isVideo ? '在口播第 3 句插入一次提问，引导评论区回答' : '增设 1 次连麦与 1 轮弹幕投票，穿插在讲解段之间'));
  }
  if (has('家长', '老师', '学校', '带队')) {
    hits.push('家长关切');
    lines.push('- 家长关切：明确师生配比、往返交通、住宿与保险安排，以及每日联络反馈机制');
    lines.push('- 家长关切：说明成果认定方式与结营后的资料回传，避免只讲体验不讲产出');
  }
  if (has('安全', '费用', '预算', '保险', '合同', '价格')) {
    hits.push('安全与费用');
    lines.push('- 安全与费用：逐项说明包含与不含项目、退款与改期规则，以正式方案及报名合同为准');
  }
  if (has('专业', '成果', '作品', '收获', '考核', '任务单', '就业', '技能')) {
    hits.push('专业收获');
    lines.push('- 专业收获：前置任务单与岗位观察记录，结营输出可展示成果及考核细则');
  }
  if (has('非遗', '竹编', '红色', '文化', '历史', '讲解', '主题', '故事')) {
    hits.push('主题叙事');
    lines.push('- 主题叙事：围绕本次研学类型展开讲解，引用公开资料并保持表述客观');
  }
  if (has('时长', '缩短', '压缩', '精简', '分钟', '秒', '加长')) {
    hits.push('时长节奏');
    lines.push('- 时长节奏：优先保留钩子、核心价值与行动号召，删减过渡环节并重新分配时长');
  }
  if (has('口语', '活泼', '年轻', '幽默', '轻松', '正式', '克制', '严肃')) {
    hits.push('语气口径');
    lines.push('- 语气口径：按需求调整用词与句长，口播使用短句与提问，避免绝对化表述');
  }
  if (has('平台', '抖音', '视频号', '小红书', '发布', '投放', '话题')) {
    hits.push('平台投放');
    lines.push('- 平台投放：按平台调整封面标题、话题标签与发布时段，保持与海报视觉统一');
  }
  if (!hits.length) {
    hits.push('通用落地');
    lines.push('- 落地方式：把该需求拆入对应环节的话术要点与互动动作，并在复盘时核验是否达成');
  }
  return { lines, hits };
}

export function applyScriptAdjust(content, type, dirs = [], customText = '') {
  let out = String(content || '');
  const applied = [];
  const set = new Set(dirs);
  const isVideo = type === 'video_script';

  if (set.has('shorter')) {
    if (isVideo) {
      out = replaceLine(out, '- 视频时长：', '- 视频时长：30 秒；画幅：9:16 竖屏（精简版，保留钩子与行动号召）');
      out = trimTableRows(out, 5);
    } else {
      out = replaceLine(out, '- 场次时长：', (line) => line.replace('90 分钟', '45 分钟').replace(/场次主题/, '精简场 · 场次主题'));
      out = trimTableRows(out, 6);
    }
    out = upsertSection(out, '## 时长压缩说明', [
      '- 精简后优先保留：开场钩子 / 核心价值 / 成果展示 / 行动号召',
      '- 被删减的过渡环节可移到评论区答疑或下一场内容中补齐',
    ]);
    applied.push(labelOf('shorter'));
  }

  if (set.has('lively')) {
    out = upsertSection(out, '## 口语化改写建议', [
      '- 长句改短句，每句不超过 20 字；每 3 句插入一次提问',
      '> 【轻松版开场】同学们，别划走！今天带你们看看，专业还能这么学。',
      '> 【轻松版收尾】想要行程表？评论区扣个「专业」，我们马上发。',
      '- 语气词可用「其实 / 你看 / 说真的」，但避免网络梗堆砌影响教师与家长观感',
    ]);
    applied.push(labelOf('lively'));
  }

  if (set.has('parents')) {
    out = replaceLine(out, '- 目标受众：', '- 目标受众：学生家长、带队老师（兼顾学生视角，重点回应安全、费用与成果）');
    out = upsertSection(out, '## 家长关切专项', [
      '- 安全：师生配比、随队教师、保险与应急预案，逐项说明而非笼统带过',
      '- 费用：人均构成、包含与不含项目、退款改期规则，以正式方案及合同为准',
      '- 收获：岗位观察记录、研学手册与结营成果，说明如何回传给家长',
      '- 联络：每日固定时段反馈行程与照片，突发情况的沟通渠道写进方案',
    ]);
    applied.push(labelOf('parents'));
  }

  if (set.has('professional')) {
    if (isVideo) out = replaceLine(out, '- 核心信息：', (l) => l + '；强调专业成果可带走、可展示、可复盘');
    else out = replaceLine(out, '- 核心目标：', (l) => l + '；强调专业成果与能力迁移');
    out = upsertSection(out, '## 专业收获强调', [
      '- 前置任务单：每个主题模块对应 1 份岗位观察或调研任务',
      '- 过程留痕：记录表、照片与数据纳入研学手册，作为成果认定依据',
      '- 结营输出：小组路演 + 成果清单 + 考核细则，明确评分维度',
    ]);
    applied.push(labelOf('professional'));
  }

  if (set.has('interactive')) {
    out = upsertSection(out, isVideo ? '## 互动加更' : '## 四、互动与留存设计', [
      '- 互动加更：开场 30 秒设一次投票，评论区选「最想听的一段」',
      '- 互动加更：整点关键词抽奖，奖品为手册样张或数字文创设计稿',
      '- 互动加更：助播按主题汇总问题，每 10 分钟由主播统一回应一次',
    ]);
    applied.push(labelOf('interactive'));
  }

  if (set.has('safety')) {
    out = upsertSection(out, '## 安全与费用答疑要点', [
      '- 费用包含与不含逐项列清，退款与改期规则以报名合同为准',
      '- 师生配比、随队教师、保险类型与保额、医疗与应急联络方式',
      '- 交通与住宿标准、餐饮禁忌、雨天备选与室内替代方案',
      '- 不使用绝对化承诺，不承诺升学、就业或学分结果',
    ]);
    applied.push(labelOf('safety'));
  }

  if (set.has('formal')) {
    out = out
      .replace(/不躺平/g, '积极参与')
      .replace(/搞定/g, '完成')
      .replace(/超赞|绝了/g, '较为扎实')
      .replace(/别划走！/g, '欢迎继续观看。');
    out = upsertSection(out, '## 表述口径', [
      '- 使用规范书面语，短句清晰，避免夸张、绝对化与网络流行语',
      '- 涉及费用、成果与地方文化内容，以正式方案和公开资料为准',
    ]);
    applied.push(labelOf('formal'));
  }

  const custom = String(customText || '').trim();
  if (custom) {
    const { lines, hits } = customActions(custom, isVideo);
    const heading = '## 本次调整需求';
    const block = [
      `- 调整需求（原文）：${custom.replace(/\n/g, ' ')}`,
      `- 已识别方向：${hits.join(' / ')}`,
      ...lines,
    ];
    // 每次应用都刷新为最新需求，避免多次点击后堆叠过期内容
    const ls = out.split('\n');
    const idx = ls.findIndex((l) => l.trim() === heading);
    if (idx >= 0) {
      let end = ls.length;
      for (let i = idx + 1; i < ls.length; i += 1) {
        if (ls[i].startsWith('## ')) { end = i; break; }
      }
      ls.splice(idx, end - idx, heading, ...block);
      out = ls.join('\n');
    } else {
      out = upsertSection(out, heading, block);
    }
    applied.push(`自定义需求：${hits.join('、')}`);
  }

  return { content: out, applied };
}
