import React, { useState } from 'react';

const MAJORS = [
  '旅游管理', '酒店管理', '数字媒体艺术', '数字媒体技术', '电子商务', '市场营销',
  '学前教育', '大数据与会计', '计算机应用技术', '汉语言文学', '视觉传达设计',
  '环境艺术设计', '会展策划与管理', '人工智能技术应用',
];

const INTERESTS = ['非遗手作', '乡村文旅', '数字营销', '短视频创作', '直播电商', 'AI工具', 'AI数字人', '数据分析', '研学课程设计', '文旅IP孵化'];

const SEASONS = ['寒假', '暑假', '五一', '国庆', '周末', '平日'];

const FOCUS = ['职业体验', '专业拓展', '硬核技能'];

const DIMENSION_STYLE = {
  '职业体验': { color: 'var(--primary)', bg: 'rgba(139,92,246,0.18)' },
  '专业拓展': { color: 'var(--secondary)', bg: 'rgba(6,182,212,0.18)' },
  '硬核技能': { color: 'var(--color-yellow)', bg: 'rgba(245,158,11,0.18)' },
};

function toggle(list, value) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export default function ResearchPlanner({ apiBase, project, onProjectChange, onOpenMaterials }) {
  const [destination, setDestination] = useState('成都');
  const [days, setDays] = useState(3);
  const [season, setSeason] = useState('寒假');
  const [major, setMajor] = useState('数字媒体艺术');
  const [customMajor, setCustomMajor] = useState('');
  const [interests, setInterests] = useState(['非遗手作', '短视频创作', 'AI工具']);
  const [focus, setFocus] = useState([...FOCUS]);
  const [budget, setBudget] = useState(9000);
  const [people, setPeople] = useState(30);
  const [teachers, setTeachers] = useState(2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedDay, setSelectedDay] = useState(1);

  const effectiveMajor = customMajor.trim() || major;

  const generate = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${apiBase}/api/v1/research/plans/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination_name: destination,
          days,
          season,
          major: effectiveMajor,
          interests,
          focus_dimensions: focus,
          total_budget: Number(budget),
          people_count: Number(people),
          teacher_count: Number(teachers),
        }),
      });
      if (!res.ok) throw new Error(`生成失败 (${res.status})`);
      const data = await res.json();
      setSelectedDay(1);
      onProjectChange(data);
    } catch (err) {
      setError(err instanceof TypeError ? '连不上本地后端服务（端口 8000），请先启动后端再重试' : (err.message || '生成失败'));
    } finally {
      setLoading(false);
    }
  };

  const currentDay = project?.itinerary?.find((d) => d.day_number === selectedDay) || project?.itinerary?.[0];

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="glass-card">
        <h3 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '4px' }}>研学产品智算</h3>
        <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '14px' }}>
          按专业、兴趣、假期时段与预算，生成职业体验研学行程与成本方案
        </p>

        <div className="form-group">
          <label className="form-label">目的地</label>
          <select className="form-input" value={destination} onChange={(e) => setDestination(e.target.value)}>
            <option value="成都">成都 · 青神竹编研学</option>
            <option value="重庆">重庆 · 山城非遗研学</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">学生专业</label>
          <select className="form-input" value={major} onChange={(e) => setMajor(e.target.value)}>
            {MAJORS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <input
            className="form-input" style={{ marginTop: '8px' }}
            placeholder="其他专业（选填，填写后优先使用）"
            value={customMajor} onChange={(e) => setCustomMajor(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">研学时间与天数</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button className="tag-btn" style={{ padding: '6px 14px' }} onClick={() => setDays(Math.max(1, days - 1))}>-</button>
            <span style={{ fontSize: '18px', fontWeight: '700' }}>{days} 天</span>
            <button className="tag-btn" style={{ padding: '6px 14px' }} onClick={() => setDays(Math.min(10, days + 1))}>+</button>
          </div>
          <div className="tag-container" style={{ marginTop: '10px' }}>
            {SEASONS.map((s) => (
              <button key={s} className={`tag-btn ${season === s ? 'active' : ''}`} onClick={() => setSeason(s)}>{s}</button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">兴趣方向（可多选）</label>
          <div className="tag-container">
            {INTERESTS.map((i) => (
              <button key={i} className={`tag-btn ${interests.includes(i) ? 'active' : ''}`} onClick={() => setInterests(toggle(interests, i))}>{i}</button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">研学侧重</label>
          <div className="tag-container">
            {FOCUS.map((f) => (
              <button key={f} className={`tag-btn ${focus.includes(f) ? 'active' : ''}`} onClick={() => setFocus(toggle(focus, f))}>{f}</button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '8px' }}>
          <div className="form-group">
            <label className="form-label">团队总预算（元）</label>
            <input className="form-input" type="number" min="1000" value={budget} onChange={(e) => setBudget(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">学生数</label>
            <input className="form-input" type="number" min="1" value={people} onChange={(e) => setPeople(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">老师数</label>
            <input className="form-input" type="number" min="0" value={teachers} onChange={(e) => setTeachers(e.target.value)} />
          </div>
        </div>

        {error && <p style={{ fontSize: '12px', color: 'var(--color-red)', marginBottom: '8px' }}>{error}</p>}
        <button className="btn-primary" disabled={loading} onClick={generate}>
          {loading ? 'AI 正在设计研学方案…' : '生成研学方案'}
        </button>
      </div>

      {project && (
        <>
          <div className="glass-card animate-fade-in">
            <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '10px' }}>
              {project.destination} · {project.major} · {project.days} 天（{project.season}）
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
              {project.spec.careers.map((c) => (
                <span key={c} className="tag-btn" style={{ cursor: 'default', fontSize: '10px' }}>{c}</span>
              ))}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.8' }}>
              <div>兴趣模块：{project.spec.interest_modules.join(' / ')}</div>
              <div>硬核技能：{project.spec.hard_skills.join(' / ')}</div>
            </div>
            <div style={{ marginTop: '10px', padding: '8px 10px', borderRadius: '8px', background: 'rgba(245,158,11,0.1)', fontSize: '11px', color: 'var(--color-yellow)', lineHeight: '1.7' }}>
              {project.spec.season_tips.map((t) => <div key={t}>· {t}</div>)}
            </div>
            <button className="btn-primary" style={{ marginTop: '12px' }} onClick={onOpenMaterials}>
              🎨 用该方案生成交付物料 →
            </button>
            <div style={{ marginTop: '6px', fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center' }}>
              研学手册 / 短视频脚本 / 宣传海报 / 数字文创原型
            </div>
          </div>

          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '700' }}>成本预算</h3>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>系数 {project.budget.season_factor.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
              <div style={{ flex: 1, padding: '10px', borderRadius: '10px', background: 'rgba(139,92,246,0.12)', textAlign: 'center' }}>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>人均</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--primary)' }}>¥{project.budget.per_person.toFixed(0)}</div>
              </div>
              <div style={{ flex: 1, padding: '10px', borderRadius: '10px', background: 'rgba(6,182,212,0.12)', textAlign: 'center' }}>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>团队总价</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--secondary)' }}>¥{project.budget.total_budget.toFixed(0)}</div>
              </div>
              <div style={{ flex: 1, padding: '10px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)', textAlign: 'center' }}>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>规模</div>
                <div style={{ fontSize: '14px', fontWeight: '700', marginTop: '4px' }}>{project.people_count}生+{project.teacher_count}师</div>
              </div>
            </div>
            {project.budget.items.map((item) => (
              <div key={item.key} style={{ marginBottom: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '3px' }}>
                  <span>{item.label}</span>
                  <span style={{ color: 'var(--text-muted)' }}>¥{item.amount.toFixed(0)} · {(item.ratio * 100).toFixed(0)}%</span>
                </div>
                <div className="progress-bar-container" style={{ height: '5px' }}>
                  <div className="progress-bar-fill" style={{ width: `${item.ratio * 100}%`, background: 'linear-gradient(90deg, var(--primary), var(--secondary))' }} />
                </div>
              </div>
            ))}
            <div style={{ marginTop: '10px', fontSize: '10px', color: 'var(--text-muted)', lineHeight: '1.7' }}>
              {project.budget.notes.map((n) => <div key={n}>· {n}</div>)}
            </div>
          </div>

          <div className="glass-card">
            <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '10px' }}>研学行程</h3>
            <div className="tag-container" style={{ marginBottom: '12px' }}>
              {project.itinerary.map((d) => (
                <button key={d.day_number} className={`tag-btn ${selectedDay === d.day_number ? 'active' : ''}`} onClick={() => setSelectedDay(d.day_number)}>
                  Day {d.day_number}
                </button>
              ))}
            </div>
            {currentDay && (
              <div>
                <div style={{ fontSize: '12px', color: 'var(--secondary)', marginBottom: '10px' }}>{currentDay.theme}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {currentDay.activities.map((a, idx) => {
                    const style = DIMENSION_STYLE[a.dimension] || DIMENSION_STYLE['专业拓展'];
                    return (
                      <div key={idx} style={{ borderLeft: `3px solid ${style.color}`, paddingLeft: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{a.time}</div>
                          <span style={{ fontSize: '9px', padding: '1px 8px', borderRadius: '10px', background: style.bg, color: style.color }}>{a.dimension}</span>
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: '600', margin: '3px 0' }}>{a.title}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.6' }}>{a.description}</div>
                        {a.task && (
                          <div style={{ marginTop: '4px', fontSize: '10px', color: 'var(--color-green)' }}>任务：{a.task}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="glass-card">
            <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '8px' }}>考核评价</h3>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.9' }}>
              {project.spec.assessment.map((a) => <div key={a}>· {a}</div>)}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
