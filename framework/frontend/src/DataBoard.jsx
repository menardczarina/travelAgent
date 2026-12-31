import React, { useState } from 'react';

// 产业调研数据盘：内置基础数据（教学样例）+ 自己积累的调研笔记，统一写入 localStorage
export const NOTES_KEY = 'travelagent_industry_notes';

const NONE = '无';
const CATEGORIES = ['产业行情', '研学者需求', '政策与标准', '竞品观察', '课程资源', '场馆与商户'];

// ==========================================
// 内置基础数据 · 教学模拟口径（可按实际调研结果修订）
// ==========================================
const MARKET_TREND = [
  { year: '2022', value: 909, growth: '—' },
  { year: '2023', value: 1220, growth: '+34.2%' },
  { year: '2024', value: 1510, growth: '+23.8%' },
  { year: '2025', value: 1790, growth: '+18.5%' },
  { year: '2026E', value: 2100, growth: '+17.3%' },
];

const SEGMENTS = [
  { label: '红色研学', value: 28, note: '井冈山等革命老区，政策与校方采购驱动' },
  { label: '非遗手作', value: 22, note: '成都·青神竹编、蜡染、扎染等可带走成果' },
  { label: '自然科普', value: 17, note: '保护区、天文、地质与生态监测' },
  { label: '科技研学', value: 14, note: 'AI、数字人、智能制造等新质生产力主题' },
  { label: '乡村文旅', value: 11, note: '村集体运营、农事体验与在地餐饮' },
  { label: '职业体验', value: 8, note: '岗位跟岗、技能认证与就业衔接' },
];

const PRICE_BANDS = [
  { label: '1 日 · 市内', value: '¥180–320 / 人', note: '不含跨城交通，以课程与物料为主' },
  { label: '2–3 日 · 省内', value: '¥600–1200 / 人', note: '住宿与交通占比明显上升' },
  { label: '4–5 日 · 跨省', value: '¥1500–2800 / 人', note: '需含保险、导师与预备金' },
  { label: '6 日以上 · 长线', value: '¥3000+ / 人', note: '多用于成果型、竞赛型研学项目' },
];

const SEASON_INDEX = [
  { label: '暑假', value: 1.25, note: '峰值档，住宿与导师资源最紧' },
  { label: '寒假', value: 1.18, note: '南方目的地更活跃' },
  { label: '国庆', value: 1.15, note: '短周期、高客单' },
  { label: '五一', value: 1.12, note: '以 2–3 日省内为主' },
  { label: '周末', value: 1.05, note: '微研学、社团与班级定制' },
  { label: '平日', value: 1.00, note: '基准档，议价空间最大' },
];

const COST_STRUCTURE = [
  { label: '交通', value: 22 }, { label: '住宿', value: 20 }, { label: '餐饮', value: 16 },
  { label: '课程', value: 14 }, { label: '研学物料', value: 9 }, { label: '导师', value: 8 },
  { label: '预备金', value: 7 }, { label: '保险', value: 4 },
];

const COHORTS = [
  { label: '本科 / 高职', value: 38, note: '关注专业对口与成果转化' },
  { label: '中学生', value: 31, note: '学校统一组织，安全权重最高' },
  { label: '小学生', value: 19, note: '亲子陪同比例高' },
  { label: '亲子 / 其他', value: 12, note: '决策快、复购看体验' },
];

const PREFERENCES = [
  { label: '成果可带走', value: 76, note: '手册、作品、文创、数字徽章' },
  { label: '专业对口', value: 68, note: '与所学专业形成可写进简历的项目' },
  { label: '动手实操', value: 64, note: '工作坊、田野调查、真实任务' },
  { label: '就业 / 升学衔接', value: 49, note: '证书、实习证明、竞赛成果' },
  { label: '学分或认证', value: 42, note: '需与教务口径对齐' },
  { label: '社交分享', value: 35, note: '海报、战报、短视频素材' },
];

const DECISIONS = [
  { label: '课程质量', value: 32 }, { label: '安全保障', value: 25 }, { label: '价格', value: 18 },
  { label: '师资', value: 13 }, { label: '交通便利', value: 7 }, { label: '品牌', value: 5 },
];

const PAIN_POINTS = [
  { title: '课程同质化、"只游不学"', text: '行程堆景点，缺少可评价的学习任务与成果标准。' },
  { title: '成果难量化', text: '结营缺少统一评价量规，学生难以把经历转成能力证明。' },
  { title: '价格不透明', text: '物料、导师、保险等分项模糊，隐性消费影响复购。' },
  { title: '责任边界模糊', text: '安全预案、保险范围与校方带队职责需要在合同中写清。' },
];

const DEMO_NOTES = [
  {
    id: 'demo-1', title: '示例 · 青神竹编工坊访谈纪要', category: '场馆与商户',
    source: '青神国际竹艺城 · 工坊走访', date: '2026-11',
    finding: '材料包按人次计价约 25–45 元，半天工作坊需 1 名非遗传承人 + 1 名助教；成品可带走是学生满意度的主要来源。',
    insight: '对应「非遗手作」细分赛道，可把材料包成本直接挂到预算的"研学物料"分项，并把成品写入研学手册成果清单。',
    starred: true, demo: true,
  },
  {
    id: 'demo-2', title: '示例 · 红色研学课程询价对比', category: '竞品观察',
    source: '井冈山茨坪 3 家研学服务商公开报价', date: '2026-10',
    finding: '3 天 2 晚人均报价 1050–1380 元，讲解词手册、任务卡与拓印材料包多按 26–42 元/人单独计。',
    insight: '季节系数与课程分项的差异，可作为「控钱闸」记账时的比价基准；注意区分暑假档与平日档。',
    starred: false, demo: true,
  },
];

// ==========================================
// 存储层
// ==========================================
export function loadNotes() {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr;
    }
  } catch (e) { /* 存储不可用时回退示例 */ }
  return DEMO_NOTES.map((n) => ({ ...n }));
}

export function saveNotes(notes) {
  try { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch (e) { /* quota */ }
}

const emptyDraft = () => ({ title: '', category: '产业行情', source: '', date: '', finding: '', insight: '', starred: false });

// ==========================================
// 小组件
// ==========================================
const chip = { fontSize: '10px', padding: '3px 9px', borderRadius: '12px', border: '1px solid var(--border)', color: 'var(--secondary)', background: 'rgba(201,218,198,0.08)' };
const field = { fontSize: '11px', color: 'var(--text-muted)', marginBottom: '3px' };

function BarRow({ label, value, max, suffix = '%', note, color = 'linear-gradient(90deg, #B99A57, #E6C87A)' }) {
  const width = Math.max(3, (value / max) * 100);
  return (
    <div style={{ marginBottom: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px' }}>
        <span style={{ color: 'var(--text-main)' }}>{label}</span>
        <span style={{ color: 'var(--primary)', fontWeight: '700' }}>{value}{suffix}</span>
      </div>
      <div className="progress-bar-container" style={{ height: '5px' }}>
        <div className="progress-bar-fill" style={{ width: `${width}%`, background: color }} />
      </div>
      {note && <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.6' }}>{note}</div>}
    </div>
  );
}

function Card({ title, badge, children, note }) {
  return (
    <div className="glass-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h4 style={{ fontSize: '13px', fontWeight: '700' }}>{title}</h4>
        {badge && <span style={chip}>{badge}</span>}
      </div>
      {children}
      {note && (
        <div style={{ marginTop: '10px', padding: '8px 10px', borderRadius: '8px', background: 'rgba(230,200,122,0.08)', border: '1px solid var(--border)', fontSize: '10px', color: 'var(--color-yellow)', lineHeight: '1.7' }}>
          ✦ {note}
        </div>
      )}
    </div>
  );
}

function buildMarkdown(notes) {
  const L = [];
  L.push('# 研学产业调研学习资料');
  L.push('');
  L.push(`> 导出时间：${new Date().toLocaleString('zh-CN')}　|　来源：TravelAgent 炫数盘 · 产业调研数据盘`);
  L.push('> 内置基础数据为教学模拟口径，用于课堂分析演练，非官方统计；请按实际调研结果修订。');
  L.push('');
  L.push('## 一、产业行情');
  L.push('');
  L.push('### 市场规模趋势（教学模拟，单位：亿元）');
  L.push('');
  L.push('| 年度 | 规模 | 同比 |');
  L.push('| --- | --- | --- |');
  MARKET_TREND.forEach((m) => L.push(`| ${m.year} | ${m.value} | ${m.growth} |`));
  L.push('');
  L.push('### 细分主题占比');
  L.push('');
  SEGMENTS.forEach((s) => L.push(`- ${s.label}：${s.value}%　${s.note}`));
  L.push('');
  L.push('### 客单价区间');
  L.push('');
  PRICE_BANDS.forEach((p) => L.push(`- ${p.label}：${p.value}　${p.note}`));
  L.push('');
  L.push('### 季节系数');
  L.push('');
  SEASON_INDEX.forEach((s) => L.push(`- ${s.label}：${s.value.toFixed(2)}　${s.note}`));
  L.push('');
  L.push('### 成本结构');
  L.push('');
  COST_STRUCTURE.forEach((c) => L.push(`- ${c.label}：${c.value}%`));
  L.push('');
  L.push('## 二、研学者需求');
  L.push('');
  L.push('### 参与主体');
  L.push('');
  COHORTS.forEach((c) => L.push(`- ${c.label}：${c.value}%　${c.note}`));
  L.push('');
  L.push('### 需求偏好');
  L.push('');
  PREFERENCES.forEach((p) => L.push(`- ${p.label}：${p.value}%　${p.note}`));
  L.push('');
  L.push('### 决策关键因素');
  L.push('');
  DECISIONS.forEach((d) => L.push(`- ${d.label}：${d.value}%`));
  L.push('');
  L.push('### 常见痛点');
  L.push('');
  PAIN_POINTS.forEach((p) => L.push(`- **${p.title}**：${p.text}`));
  L.push('');
  L.push(`## 三、我的调研笔记（${notes.length} 条）`);
  L.push('');
  if (!notes.length) L.push('（暂无自建笔记）');
  notes.forEach((n, i) => {
    L.push(`### ${i + 1}. ${n.title}${n.starred ? ' ★' : ''}`);
    L.push('');
    L.push(`- 类别：${n.category}`);
    L.push(`- 来源：${n.source || '未填写'}`);
    L.push(`- 时间：${n.date || '未填写'}`);
    L.push(`- 核心发现：${n.finding || '未填写'}`);
    L.push(`- 启示 / 可应用点：${n.insight || '未填写'}`);
    L.push('');
  });
  return L.join('\n');
}

// ==========================================
// 主组件
// ==========================================
export default function DataBoard() {
  const [section, setSection] = useState('industry'); // industry | demand | notes
  const [notes, setNotes] = useState(loadNotes);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [showCustomCategory, setShowCustomCategory] = useState(false);
  const [customCategory, setCustomCategory] = useState('');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [hint, setHint] = useState('');

  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const persist = (next) => { setNotes(next); saveNotes(next); };

  const openAdd = () => { setDraft(emptyDraft()); setShowCustomCategory(false); setCustomCategory(''); setAdding(true); setHint(''); };
  const addNote = () => {
    if (!draft.title.trim()) { setHint('请填写调研资料标题'); return; }
    const category = draft.category === NONE ? (customCategory.trim() || '其他') : draft.category;
    const note = {
      ...draft, id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: draft.title.trim(), category,
      source: draft.source.trim(), finding: draft.finding.trim(), insight: draft.insight.trim(),
    };
    persist([note, ...notes]);
    setAdding(false); setHint('调研资料已存入数据盘，可在「导出学习资料」中汇总');
    setTimeout(() => setHint(''), 3600);
  };
  const removeNote = (id) => persist(notes.filter((n) => n.id !== id));
  const toggleStar = (id) => persist(notes.map((n) => n.id === id ? { ...n, starred: !n.starred } : n));

  const exportMarkdown = () => {
    const blob = new Blob([buildMarkdown(notes)], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `研学产业调研学习资料-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setHint('学习资料已导出为 Markdown，可直接归档或带进课堂');
    setTimeout(() => setHint(''), 3600);
  };

  const filtered = notes.filter((n) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [n.title, n.category, n.source, n.finding, n.insight].some((s) => String(s || '').toLowerCase().includes(q));
  });
  const starredCount = notes.filter((n) => n.starred).length;

  const tabStyle = (active) => ({
    flex: 1, padding: '7px 4px', textAlign: 'center', fontSize: '11px', cursor: 'pointer',
    borderRadius: '8px', border: active ? '1px solid var(--gold-line)' : '1px solid var(--border)',
    background: active ? 'var(--cream)' : 'rgba(230,200,122,0.05)',
    color: active ? 'var(--text-dark)' : 'var(--text-muted)', fontWeight: active ? '700' : '400',
  });

  return (
    <>
      <div className="glass-card" style={{ padding: '10px' }}>
        <div style={{ display: 'flex', gap: '6px' }}>
          <div style={tabStyle(section === 'industry')} onClick={() => setSection('industry')}>产业行情</div>
          <div style={tabStyle(section === 'demand')} onClick={() => setSection('demand')}>研学者需求</div>
          <div style={tabStyle(section === 'notes')} onClick={() => setSection('notes')}>调研资料 {notes.length}</div>
        </div>
      </div>

      <div style={{ fontSize: '10px', color: 'var(--text-muted)', lineHeight: '1.7', textAlign: 'center', padding: '0 6px' }}>
        产业调研基础数据 · 教学模拟口径，可按实际调研结果修订；与「研学策划」的预算模型、研学类型、兴趣方向互为参照
      </div>

      {/* ---------- 产业行情 ---------- */}
      {section === 'industry' && (
        <>
          <Card title="📈 市场规模趋势" badge="亿元 · 教学模拟" note="读法：规模扩张但增速逐年收敛，说明赛道由「跑马圈地」转向课程质量与成果评价的竞争；策划时应把差异化放在课程与成果，而非单纯压价。">
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '96px', padding: '4px 2px 0', borderBottom: '1px solid var(--border)' }}>
              {MARKET_TREND.map((m) => (
                <div key={m.year} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: '9px', color: 'var(--primary)' }}>{m.value}</span>
                  <div style={{ width: '100%', height: `${(m.value / 2100) * 68}px`, background: 'linear-gradient(180deg, #E6C87A 0%, rgba(185,154,87,0.42) 100%)', borderRadius: '4px 4px 0 0', border: '1px solid var(--gold-line)' }} />
                  <span style={{ fontSize: '9px', color: 'var(--text-muted)', paddingBottom: '3px' }}>{m.year}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
              {MARKET_TREND.filter((m) => m.growth !== '—').map((m) => <span key={m.year} style={chip}>{m.year} 同比 {m.growth}</span>)}
            </div>
          </Card>

          <Card title="🧭 细分主题占比" badge="研学类型" note="对照「研学策划」的研学类型下拉：红色研学与非遗手作合计过半，说明本项目选取井冈山、成都·青神竹编两条主线与主流盘面一致；自定义研学类型可用于长尾试水。">
            {SEGMENTS.map((s) => <BarRow key={s.label} label={s.label} value={s.value} max={30} note={s.note} />)}
          </Card>

          <Card title="💰 客单价区间" badge="人均" note="把区间与「研学策划」的团队总预算、学生数换算成人均预算对照，可快速判断方案落在哪一档，避免课程与物料被交通住宿挤占。">
            {PRICE_BANDS.map((p) => (
              <div key={p.label} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '11px' }}>
                <div style={{ flex: 1 }}><div>{p.label}</div><div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '3px', lineHeight: '1.6' }}>{p.note}</div></div>
                <span style={{ color: 'var(--primary)', whiteSpace: 'nowrap', fontWeight: '700' }}>{p.value}</span>
              </div>
            ))}
          </Card>

          <Card title="🗓️ 季节系数" badge="预算模型参照" note="系数与预算测算中的 season_factor 同口径；节假日档住宿与导师资源紧、议价空间小，平日档适合做课程打磨与试团。">
            {SEASON_INDEX.map((s) => <BarRow key={s.label} label={`${s.label} · ${s.value.toFixed(2)}`} value={s.value} max={1.3} suffix="" note={s.note} color="linear-gradient(90deg, #7FA98A, #C9DAC6)" />)}
          </Card>

          <Card title="🧾 成本结构" badge="8 分项" note="与「控钱闸」记账分类、炫数盘费用复盘的分项对照，可用来检查某次研学的成本是否偏离行业常见结构（如课程占比过低即「只游不学」信号）。">
            {COST_STRUCTURE.map((c) => <BarRow key={c.label} label={c.label} value={c.value} max={25} color="linear-gradient(90deg, #B99A57, #E6C87A)" />)}
          </Card>
        </>
      )}

      {/* ---------- 研学者需求 ---------- */}
      {section === 'demand' && (
        <>
          <Card title="👥 参与主体画像" badge="调研样本" note="本科 / 高职占比最高且最关注专业对口，与本项目面向旅游管理、数字媒体艺术等专业的课堂场景吻合；面向中学生时应把安全与家长沟通前置。">
            {COHORTS.map((c) => <BarRow key={c.label} label={c.label} value={c.value} max={40} note={c.note} />)}
          </Card>

          <Card title="🎯 需求偏好 Top" badge="多选占比" note="直接对照「研学策划」的兴趣方向：成果可带走、专业对口、动手实操三项最高，因此方案应产出研学手册、数字文创与任务卡等可留存成果。">
            {PREFERENCES.map((p) => <BarRow key={p.label} label={p.label} value={p.value} max={80} note={p.note} color="linear-gradient(90deg, #7FA98A, #C9DAC6)" />)}
          </Card>

          <Card title="⚖️ 决策关键因素" badge="权重" note="价格仅排第三，说明单纯低价不是主要竞争力；把预算花在课程设计与安全保障上，比压缩总价更容易获得校方与研学者认可。">
            {DECISIONS.map((d) => <BarRow key={d.label} label={d.label} value={d.value} max={35} />)}
          </Card>

          <Card title="⚠️ 常见痛点" badge="产品机会" note="每一条痛点都可反推一次产品改进：任务化课程、评价量规、分项透明报价、安全责任清单，正是研学产品策划课程的实操切入点。">
            {PAIN_POINTS.map((p) => (
              <div key={p.title} style={{ padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--primary)' }}>{p.title}</div>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.7' }}>{p.text}</div>
              </div>
            ))}
          </Card>
        </>
      )}

      {/* ---------- 我的调研资料 ---------- */}
      {section === 'notes' && (
        <>
          <Card title="🗂️ 我的调研资料" badge={`${notes.length} 条 · ★ ${starredCount}`} note="把访谈、询价、政策摘录与课程观察沉淀到这里，导出后即可作为自己的学习资料或课堂案例库；带「示例」标记的两条可删除。">
            <div style={{ display: 'flex', gap: '6px', marginBottom: '10px' }}>
              <input className="form-input" placeholder="搜索标题 / 类别 / 来源 / 要点" value={query} onChange={(e) => setQuery(e.target.value)} />
              <button className="tag-btn" style={{ padding: '0 12px', flexShrink: 0 }} onClick={openAdd}>＋ 录入</button>
            </div>
            <button className="btn-primary" style={{ fontSize: '11px' }} onClick={exportMarkdown}>导出学习资料（Markdown）</button>
          </Card>

          {adding && (
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h4 style={{ fontSize: '13px', fontWeight: '700' }}>✍️ 录入调研资料</h4>
              <div className="form-group">
                <label className="form-label">标题 *</label>
                <input className="form-input" placeholder="如：青神竹编工坊访谈纪要" value={draft.title} onChange={(e) => set('title', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">资料类别</label>
                <div className="tag-container">
                  {CATEGORIES.map((c) => (
                    <button key={c} className={`tag-btn ${draft.category === c ? 'active' : ''}`} onClick={() => { set('category', c); setShowCustomCategory(false); }}>{c}</button>
                  ))}
                  {!CATEGORIES.includes(draft.category) && draft.category !== NONE && (
                    <button className="tag-btn active" title="点击移除" onClick={() => { set('category', CATEGORIES[0]); }}>{draft.category} ×</button>
                  )}
                  <button className={`tag-btn ${draft.category === NONE ? 'active' : ''}`} onClick={() => { set('category', NONE); setShowCustomCategory(true); setCustomCategory(''); }}>无 · 自行填写</button>
                </div>
                {draft.category === NONE && showCustomCategory && (
                  <input className="form-input" style={{ marginTop: '8px' }} placeholder="输入自定义类别" value={customCategory} onChange={(e) => setCustomCategory(e.target.value)} />
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div className="form-group">
                  <label className="form-label">来源 / 出处</label>
                  <input className="form-input" placeholder="可自行填写" value={draft.source} onChange={(e) => set('source', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">调研时间</label>
                  <input className="form-input" placeholder="如 2026-12" value={draft.date} onChange={(e) => set('date', e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">核心发现 / 基础数据</label>
                <textarea className="form-input form-textarea" rows={3} placeholder="记录行情数字、报价、需求比例、访谈原话等" value={draft.finding} onChange={(e) => set('finding', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">启示 / 可应用点</label>
                <textarea className="form-input form-textarea" rows={2} placeholder="这条资料能用在哪个研学产品环节？" value={draft.insight} onChange={(e) => set('insight', e.target.value)} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--secondary)', cursor: 'pointer' }}>
                <input type="checkbox" checked={draft.starred} onChange={(e) => set('starred', e.target.checked)} /> 标为学习重点 ★
              </label>
              {hint && <p style={{ fontSize: '11px', color: 'var(--color-yellow)' }}>{hint}</p>}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn-primary" style={{ flex: 1 }} onClick={addNote}>保存资料</button>
                <button className="tag-btn" style={{ padding: '0 18px' }} onClick={() => { setAdding(false); setHint(''); }}>取消</button>
              </div>
            </div>
          )}

          {filtered.length === 0 && (
            <div className="glass-card" style={{ textAlign: 'center', padding: '26px 16px' }}>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{notes.length ? '没有匹配的资料，换个关键词试试' : '还没有调研资料，点「＋ 录入」开始积累'}</p>
            </div>
          )}

          {filtered.map((n) => (
            <div key={n.id} className="glass-card" style={{ padding: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer' }} onClick={() => setExpanded(expanded === n.id ? null : n.id)}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '12px', fontWeight: '700', lineHeight: '1.5' }}>{n.title} {n.starred && <span style={{ color: 'var(--primary)' }}>★</span>}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                    <span style={chip}>{n.category}</span>
                    {n.demo && <span style={chip}>示例</span>}
                    {n.date && <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{n.date}</span>}
                  </div>
                </div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', flexShrink: 0 }}>{expanded === n.id ? '收起' : '展开'}</span>
              </div>
              {expanded === n.id && (
                <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
                  <div style={field}>来源 / 出处</div>
                  <div style={{ fontSize: '11px', color: 'var(--secondary)', lineHeight: '1.7' }}>{n.source || '未填写'}</div>
                  <div style={{ ...field, marginTop: '10px' }}>核心发现 / 基础数据</div>
                  <div style={{ fontSize: '11px', lineHeight: '1.8', color: 'var(--text-main)' }}>{n.finding || '未填写'}</div>
                  <div style={{ ...field, marginTop: '10px' }}>启示 / 可应用点</div>
                  <div style={{ fontSize: '11px', lineHeight: '1.8', color: 'var(--color-yellow)' }}>{n.insight || '未填写'}</div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button className="tag-btn" onClick={() => toggleStar(n.id)}>{n.starred ? '取消重点' : '标为重点 ★'}</button>
                    <button className="tag-btn" onClick={() => removeNote(n.id)}>删除</button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {hint && !adding && (
            <div style={{ fontSize: '11px', color: 'var(--color-green)', textAlign: 'center', lineHeight: '1.7' }}>{hint}</div>
          )}
        </>
      )}
    </>
  );
}
