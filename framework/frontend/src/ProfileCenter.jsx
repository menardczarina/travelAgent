import React, { useState } from 'react';

// 研学者个人中心：档案写入 localStorage，静态模式与联网模式共用同一份资料
export const PROFILE_KEY = 'travelagent_researcher_profile';

export const DEFAULT_PROFILE = {
  name: '晓萌',
  age: '20',
  role: '学生',
  school: '成都艺术职业技术大学',
  major: '数字媒体艺术',
  hobbies: ['摄影', '非遗手作'],
  goal: '把专业所学用在真实研学项目里，做出能带走的成果。',
  avatar: '🎋',
};

const AVATARS = ['🎋', '📜', '🏮', '🖌️', '🌿', '🧭', '✨', '🎓'];
const ROLES = ['学生', '带队教师', '研学导师', '其他'];
const HOBBY_PRESETS = [
  '摄影', '非遗手作', '短视频创作', '写生', '田野调查', 'AI工具',
  '阅读', '徒步', '策展', '讲解表达', '数据分析', '直播电商',
];

export function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        return { ...DEFAULT_PROFILE, ...p, hobbies: Array.isArray(p.hobbies) ? p.hobbies : [] };
      }
    }
  } catch (e) { /* 存储不可用时回退默认档案 */ }
  return { ...DEFAULT_PROFILE, hobbies: [...DEFAULT_PROFILE.hobbies] };
}

export function saveProfile(p) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (e) { /* quota */ }
}

const chip = { fontSize: '10px', padding: '3px 9px', borderRadius: '12px', border: '1px solid var(--border)', color: 'var(--secondary)', background: 'rgba(201,218,198,0.08)' };
const field = { fontSize: '11px', color: 'var(--text-muted)', marginBottom: '3px' };
const value = { fontSize: '12px', color: 'var(--text-main)', lineHeight: '1.6' };

export default function ProfileCenter({ profile, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [customHobby, setCustomHobby] = useState('');
  const [showCustomHobby, setShowCustomHobby] = useState(false);
  const [hint, setHint] = useState('');

  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const toggleHobby = (h) => setDraft((d) => ({
    ...d, hobbies: d.hobbies.includes(h) ? d.hobbies.filter((x) => x !== h) : [...d.hobbies, h],
  }));
  const addHobby = () => {
    const parts = customHobby.split(/[,，、;；\s]+/).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    setDraft((d) => ({ ...d, hobbies: [...d.hobbies, ...parts.filter((p) => !d.hobbies.includes(p))] }));
    setCustomHobby('');
  };
  const startEdit = () => { setDraft(profile); setEditing(true); setHint(''); setShowCustomHobby(false); };
  const save = () => {
    if (!draft.name.trim()) { setHint('请填写研学者姓名'); return; }
    const p = { ...draft, name: draft.name.trim() };
    saveProfile(p);
    onSave(p);
    setEditing(false);
    setHint('档案已保存，研学物料与战报将使用新姓名');
    setTimeout(() => setHint(''), 3200);
  };

  const filled = ['name', 'age', 'role', 'school', 'major', 'goal'].filter((k) => String(profile[k] || '').trim()).length
    + (profile.hobbies.length ? 1 : 0);
  const completeness = Math.round((filled / 7) * 100);
  const suggestion = profile.hobbies.length
    ? `建议在「研学策划」的兴趣方向里加入 ${profile.hobbies.slice(0, 3).join('、')}，方案会更贴近你的个人志趣。`
    : '补充爱好后，系统会给出更贴合个人志趣的兴趣方向建议。';

  return (
    <>
      <div className="glass-card">
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{
            width: '52px', height: '52px', borderRadius: '50%', flexShrink: 0,
            background: 'linear-gradient(135deg, #E6C87A 0%, #C9DAC6 100%)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '24px',
            border: '1px solid var(--gold-line)',
          }}>
            {profile.avatar || '🎋'}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ fontSize: '15px', fontWeight: '700' }}>研学者 - {profile.name}</h3>
            <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '3px', lineHeight: '1.6' }}>
              {profile.role}{profile.age ? ` · ${profile.age} 岁` : ''}{profile.school ? ` · ${profile.school}` : ''}
            </p>
          </div>
          {!editing && (
            <button className="tag-btn" style={{ flexShrink: 0 }} onClick={startEdit}>编辑档案</button>
          )}
        </div>

        {!editing ? (
          <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div><div style={field}>身份 / 年龄</div><div style={value}>{profile.role || '未填写'}{profile.age ? ` · ${profile.age} 岁` : ''}</div></div>
              <div><div style={field}>院校</div><div style={value}>{profile.school || '未填写'}</div></div>
              <div><div style={field}>专业方向</div><div style={value}>{profile.major || '未填写'}</div></div>
              <div>
                <div style={field}>档案完整度</div>
                <div style={{ ...value, color: 'var(--primary)', fontWeight: '700' }}>{completeness}%</div>
                <div className="progress-bar-container" style={{ height: '4px', marginTop: '4px' }}>
                  <div className="progress-bar-fill" style={{ width: `${completeness}%`, background: 'linear-gradient(90deg, #B99A57, #E6C87A)' }} />
                </div>
              </div>
            </div>
            <div style={{ marginTop: '12px' }}>
              <div style={field}>兴趣爱好</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {profile.hobbies.length ? profile.hobbies.map((h) => <span key={h} style={chip}>{h}</span>) : <span style={value}>尚未填写</span>}
              </div>
            </div>
            <div style={{ marginTop: '12px' }}>
              <div style={field}>研学目标</div>
              <div style={{ ...value, color: 'var(--secondary)' }}>{profile.goal || '尚未填写'}</div>
            </div>
            <div style={{ marginTop: '12px', padding: '9px 10px', borderRadius: '8px', background: 'rgba(230,200,122,0.10)', border: '1px solid var(--border)', fontSize: '11px', color: 'var(--color-yellow)', lineHeight: '1.7' }}>
              ✦ {suggestion}
            </div>
          </div>
        ) : (
          <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">选择头像</label>
              <div className="tag-container">
                {AVATARS.map((a) => (
                  <button key={a} className={`tag-btn ${draft.avatar === a ? 'active' : ''}`} style={{ fontSize: '16px', padding: '4px 10px' }} onClick={() => set('avatar', a)}>{a}</button>
                ))}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div className="form-group">
                <label className="form-label">姓名 *</label>
                <input className="form-input" placeholder="研学者姓名" value={draft.name} onChange={(e) => set('name', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">年龄</label>
                <input className="form-input" type="number" min="3" max="100" placeholder="年龄" value={draft.age} onChange={(e) => set('age', e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">身份</label>
              <select className="form-input" value={ROLES.includes(draft.role) ? draft.role : '其他'} onChange={(e) => set('role', e.target.value === '其他' ? '' : e.target.value)}>
                {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              {(!draft.role || !ROLES.includes(draft.role)) && (
                <input className="form-input" style={{ marginTop: '8px' }} placeholder="自行填写身份" value={draft.role} onChange={(e) => set('role', e.target.value)} />
              )}
            </div>
            <div className="form-group">
              <label className="form-label">院校 / 单位</label>
              <input className="form-input" placeholder="可自行填写" value={draft.school} onChange={(e) => set('school', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">专业方向</label>
              <input className="form-input" placeholder="可自行填写" value={draft.major} onChange={(e) => set('major', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">兴趣爱好（可多选；没有合适的选「无」自行填写）</label>
              <div className="tag-container">
                {HOBBY_PRESETS.map((h) => (
                  <button key={h} className={`tag-btn ${draft.hobbies.includes(h) ? 'active' : ''}`} onClick={() => toggleHobby(h)}>{h}</button>
                ))}
                {draft.hobbies.filter((h) => !HOBBY_PRESETS.includes(h)).map((h) => (
                  <button key={h} className="tag-btn active" title="点击移除" onClick={() => toggleHobby(h)}>{h} ×</button>
                ))}
                <button className={`tag-btn ${showCustomHobby ? 'active' : ''}`} onClick={() => { setShowCustomHobby((v) => !v); setCustomHobby(''); }}>无 · 自行填写</button>
              </div>
              {showCustomHobby && (
                <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                  <input
                    className="form-input" placeholder="输入自定义爱好"
                    value={customHobby} onChange={(e) => setCustomHobby(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addHobby(); } }}
                  />
                  <button className="tag-btn" style={{ padding: '0 14px', flexShrink: 0 }} onClick={addHobby}>添加</button>
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">研学目标 / 个人简介</label>
              <textarea
                className="form-input form-textarea" rows={3}
                placeholder="想在这次研学里收获什么？有什么需要特别照顾的偏好？"
                value={draft.goal} onChange={(e) => set('goal', e.target.value)}
              />
            </div>
            {hint && <p style={{ fontSize: '11px', color: 'var(--color-yellow)' }}>{hint}</p>}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn-primary" style={{ flex: 1 }} onClick={save}>保存档案</button>
              <button className="tag-btn" style={{ padding: '0 18px' }} onClick={() => { setEditing(false); setHint(''); }}>取消</button>
            </div>
          </div>
        )}
      </div>

      {!editing && hint && (
        <div style={{ fontSize: '11px', color: 'var(--color-green)', textAlign: 'center' }}>{hint}</div>
      )}
    </>
  );
}
