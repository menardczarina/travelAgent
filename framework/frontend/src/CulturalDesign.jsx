import React, { useState } from 'react';
import {
  MATERIAL_OPTIONS, CRAFT_OPTIONS, PATTERN_OPTIONS, PALETTES, FORMS,
  DEFAULT_DESIGN_SPEC, buildDesignSvg, buildDesignBrief,
} from './designSvg';

// 辅助文创产品设计：输入原料/工艺/命名/配色/纹样，生成三款产品设计稿
export const DESIGN_SPEC_KEY = 'travelagent_cultural_design_spec';

const NONE = '无';
const TAG_GROUPS = [
  { key: 'material', label: '原料 / 材料包', options: MATERIAL_OPTIONS, placeholder: '输入自定义原料' },
  { key: 'craft', label: '工艺手法', options: CRAFT_OPTIONS, placeholder: '输入自定义工艺' },
  { key: 'pattern', label: '纹样', options: PATTERN_OPTIONS, placeholder: '输入自定义纹样' },
];

function loadSpec() {
  try {
    const raw = localStorage.getItem(DESIGN_SPEC_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && typeof s === 'object') return { ...DEFAULT_DESIGN_SPEC, ...s };
    }
  } catch (e) { /* 存储不可用时回退默认 */ }
  return { ...DEFAULT_DESIGN_SPEC };
}

async function downloadPng(svgText, filename) {
  const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = url; });
  const scale = 1.5;
  const canvas = document.createElement('canvas');
  canvas.width = (img.naturalWidth || 900) * scale;
  canvas.height = (img.naturalHeight || 1200) * scale;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(url);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `${filename}.png`;
  a.click();
}

function downloadSvg(svgText, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }));
  a.download = `${filename}.svg`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const field = { fontSize: '11px', color: 'var(--text-muted)', marginBottom: '3px' };
const chip = { fontSize: '10px', padding: '3px 9px', borderRadius: '12px', border: '1px solid var(--border)', color: 'var(--secondary)', background: 'rgba(201,218,198,0.08)' };

export default function CulturalDesign({ project }) {
  const [spec, setSpec] = useState(loadSpec);
  const [showCustom, setShowCustom] = useState({});
  const [customVal, setCustomVal] = useState({});
  const [showCustomColor, setShowCustomColor] = useState(false);
  const [designs, setDesigns] = useState(null);
  const [brief, setBrief] = useState(null);
  const [preview, setPreview] = useState(null);
  const [hint, setHint] = useState('');

  const set = (k, v) => setSpec((s) => ({ ...s, [k]: v }));
  const flash = (msg) => { setHint(msg); setTimeout(() => setHint(''), 3600); };

  const generate = () => {
    const missing = TAG_GROUPS.filter((g) => !spec[g.key] || spec[g.key] === NONE).map((g) => g.label);
    if (!String(spec.seriesName || '').trim()) missing.push('系列命名');
    if (showCustomColor && !/^#[0-9a-fA-F]{6}$/.test(spec.customColor || '')) missing.push('自定义配色（需 #RRGGBB）');
    if (missing.length) { flash(`请先填写：${missing.join('、')}`); return; }
    const next = { ...spec, seriesName: spec.seriesName.trim() };
    if (!showCustomColor) { delete next.customColor; delete next.customColorName; }
    try { localStorage.setItem(DESIGN_SPEC_KEY, JSON.stringify(next)); } catch (e) { /* quota */ }
    setDesigns(FORMS.map((f) => ({ ...f, svg: buildDesignSvg(next, f.key) })));
    setBrief(buildDesignBrief(next));
    setPreview(null);
    flash('已生成三款文创设计稿，可逐张预览或导出打样');
  };

  const pickTag = (g, val) => {
    set(g.key, val);
    setShowCustom((s) => ({ ...s, [g.key]: false }));
    setCustomVal((s) => ({ ...s, [g.key]: '' }));
  };
  const toggleCustom = (g) => {
    const on = !showCustom[g.key];
    setShowCustom((s) => ({ ...s, [g.key]: on }));
    if (on) { set(g.key, ''); setCustomVal((s) => ({ ...s, [g.key]: '' })); }
    else set(g.key, g.options[0]);
  };

  return (
    <>
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '700' }}>🎨 辅助文创产品设计</h3>
          <span style={chip}>流程二 · 文创设计</span>
        </div>
        <p style={{ fontSize: '10px', color: 'var(--text-muted)', lineHeight: '1.7', marginTop: '6px' }}>
          固定材料包结构，改配色、纹样与产品故事。输入原料、工艺手法、命名、配色、纹样，一次生成三款产品（小船灯笼 / 月形竹编灯 / 竹编扇）的设计稿。
        </p>

        <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="form-group">
            <label className="form-label">系列命名 / 主题词 *</label>
            <input className="form-input" placeholder="如：岷江舟影、竹梦新生、星火征途" value={spec.seriesName} onChange={(e) => set('seriesName', e.target.value)} />
          </div>

          {TAG_GROUPS.map((g) => (
            <div className="form-group" key={g.key}>
              <label className="form-label">{g.label}（没有合适的选「无」自行填写）</label>
              <div className="tag-container">
                {g.options.map((o) => (
                  <button key={o} className={`tag-btn ${spec[g.key] === o ? 'active' : ''}`} onClick={() => pickTag(g, o)}>{o}</button>
                ))}
                {spec[g.key] && !g.options.includes(spec[g.key]) && (
                  <button className="tag-btn active" title="点击移除" onClick={() => pickTag(g, g.options[0])}>{spec[g.key]} ×</button>
                )}
                <button className={`tag-btn ${showCustom[g.key] ? 'active' : ''}`} onClick={() => toggleCustom(g)}>无 · 自行填写</button>
              </div>
              {showCustom[g.key] && (
                <input
                  className="form-input" style={{ marginTop: '8px' }} placeholder={g.placeholder}
                  value={customVal[g.key] || ''}
                  onChange={(ev) => { setCustomVal((s) => ({ ...s, [g.key]: ev.target.value })); set(g.key, ev.target.value); }}
                />
              )}
            </div>
          ))}

          <div className="form-group">
            <label className="form-label">配色（也可选「无」自定义色值）</label>
            <div className="tag-container">
              {PALETTES.map((p) => (
                <button
                  key={p.key}
                  className={`tag-btn ${spec.palette === p.key && !showCustomColor ? 'active' : ''}`}
                  onClick={() => { set('palette', p.key); setShowCustomColor(false); }}
                  style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                >
                  <span style={{ display: 'inline-flex', gap: '2px' }}>
                    {[p.ink, p.main, p.glow].map((c) => <span key={c} style={{ width: '7px', height: '7px', borderRadius: '50%', background: c, border: '1px solid rgba(0,0,0,0.15)' }} />)}
                  </span>
                  {p.name}
                </button>
              ))}
              <button className={`tag-btn ${showCustomColor ? 'active' : ''}`} onClick={() => setShowCustomColor((v) => !v)}>无 · 自行填写</button>
            </div>
            {showCustomColor && (
              <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                <input className="form-input" placeholder="色值 #RRGGBB" value={spec.customColor || ''} onChange={(ev) => set('customColor', ev.target.value)} />
                <input className="form-input" placeholder="配色名称" value={spec.customColorName || ''} onChange={(ev) => set('customColorName', ev.target.value)} />
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">产品故事 / 设计说明（可自行填写，留空按款式套用）</label>
            <input className="form-input" placeholder="如：保留船形与篾拱，提取岷江舟影" value={spec.story} onChange={(ev) => set('story', ev.target.value)} />
          </div>

          {hint && <p style={{ fontSize: '11px', color: 'var(--color-yellow)', lineHeight: '1.6' }}>{hint}</p>}
          <button className="btn-primary" onClick={generate}>生成三款文创设计稿</button>
          {project && (
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center' }}>
              当前研学方案：{project.destination} · {project.major}（设计稿独立生成，不改动自动物料）
            </div>
          )}
        </div>
      </div>

      {/* 设计稿结果 */}
      {designs && (
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h4 style={{ fontSize: '13px', fontWeight: '700' }}>🖼️ 三款产品设计稿</h4>
            <span style={chip}>900×1200</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {designs.map((d, i) => (
              <div key={d.key} style={{ border: '1px solid var(--border)', borderRadius: '10px', overflow: 'hidden', background: 'rgba(230,200,122,0.04)' }}>
                <div
                  style={{ cursor: 'pointer' }}
                  onClick={() => setPreview(d)}
                  dangerouslySetInnerHTML={{ __html: d.svg.replace('<svg ', '<svg style="width:100%;height:auto;display:block" ') }}
                />
                <div style={{ padding: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: '700' }}>0{i + 1} · {d.name}</div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>{d.note}</div>
                    </div>
                    <span style={chip}>{brief.names[i]}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                    <button className="tag-btn" style={{ flex: 1 }} onClick={() => setPreview(d)}>放大预览</button>
                    <button className="tag-btn" style={{ flex: 1 }} onClick={() => downloadPng(d.svg, `${brief.names[i]}`)}>下载 PNG</button>
                    <button className="tag-btn" style={{ flex: 1 }} onClick={() => downloadSvg(d.svg, `${brief.names[i]}`)}>下载 SVG</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 设计说明：Agent 输出 + 人工验证 */}
      {brief && (
        <div className="glass-card">
          <h4 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '10px' }}>📝 设计说明（命名 / 配色 / 纹样备选）</h4>
          <div style={field}>Agent 输出 · 命名</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
            {brief.names.map((n) => <span key={n} style={chip}>{n}</span>)}
          </div>
          <div style={field}>Agent 输出 · 配色与纹样备选</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
            <span style={chip}>主配色 {brief.palette}</span>
            <span style={chip}>主纹样 {brief.pattern}</span>
            {brief.paletteAlts.map((x) => <span key={x} style={chip}>配色备选 {x}</span>)}
            {brief.patternAlts.map((x) => <span key={x} style={chip}>纹样备选 {x}</span>)}
          </div>
          <div style={field}>取舍说明</div>
          {brief.decisions.map((d, i) => (
            <p key={i} style={{ fontSize: '11px', lineHeight: '1.8', color: 'var(--text-main)', marginBottom: '4px' }}>{i + 1}. {d}</p>
          ))}
          <div style={{ marginTop: '10px', padding: '9px 10px', borderRadius: '8px', background: 'rgba(230,200,122,0.10)', border: '1px solid var(--border)', fontSize: '10px', color: 'var(--color-yellow)', lineHeight: '1.7' }}>
            ✦ {brief.verify}
          </div>
        </div>
      )}

      {preview && (
        <div className="alert-overlay" onClick={(ev) => { if (ev.target === ev.currentTarget) setPreview(null); }}>
          <div style={{ width: '92%', maxWidth: '430px', maxHeight: '88%', display: 'flex', flexDirection: 'column', background: 'var(--bg-phone)', border: '1px solid var(--border)', borderRadius: '16px', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontSize: '13px', fontWeight: '600' }}>{preview.name} · 设计稿</span>
              <button className="tag-btn" onClick={() => setPreview(null)}>关闭</button>
            </div>
            <div style={{ flex: 1, overflow: 'auto', padding: '12px' }}
              dangerouslySetInnerHTML={{ __html: preview.svg.replace('<svg ', '<svg style="width:100%;height:auto;border-radius:8px;display:block" ') }} />
            <div style={{ display: 'flex', gap: '8px', padding: '10px 14px', borderTop: '1px solid var(--border)' }}>
              <button className="btn-primary" style={{ flex: 1 }} onClick={() => downloadPng(preview.svg, preview.name)}>导出 PNG</button>
              <button className="tag-btn" onClick={() => downloadSvg(preview.svg, preview.name)}>SVG</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
