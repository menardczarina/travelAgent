import React, { useEffect, useState } from 'react';
import CulturalDesign from './CulturalDesign';

const TYPE_META = {
  handbook: { icon: '📘', name: '研学手册', desc: '学生用 · 可打印 PDF', badge: '学生向' },
  video_script: { icon: '🎬', name: '短视频脚本', desc: '60 秒分镜 + 发布文案', badge: '互联网营销' },
  poster: { icon: '🖼️', name: '宣传海报', desc: '1080×1440 竖版 SVG', badge: '互联网营销' },
  cultural_product: { icon: '🎋', name: '数字文创', desc: '徽章自动设计稿 · 可导出打样', badge: '衍生品' },
};

function renderScriptMarkdown(md) {
  const lines = md.split('\n');
  const html = [];
  let inTable = false;
  lines.forEach((raw) => {
    const line = raw.trim();
    if (!line) {
      if (inTable) { html.push('</tbody></table>'); inTable = false; }
      return;
    }
    if (line.startsWith('# ')) { html.push(`<h2>${line.slice(2)}</h2>`); return; }
    if (line.startsWith('## ')) { html.push(`<h3>${line.slice(3)}</h3>`); return; }
    if (line.startsWith('> ')) { html.push(`<blockquote>${line.slice(2)}</blockquote>`); return; }
    if (line.startsWith('- ')) { html.push(`<div class="li">· ${line.slice(2)}</div>`); return; }
    if (line.startsWith('|')) {
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) return;
      if (!inTable) { html.push('<table><tbody>'); inTable = true; }
      html.push(`<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`);
      return;
    }
    html.push(`<p>${line}</p>`);
  });
  if (inTable) html.push('</tbody></table>');
  return html.join('');
}

async function svgToPngDownload(svgText, filename) {
  const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });
  const width = img.naturalWidth || 1080;
  const height = img.naturalHeight || 1440;
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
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

function downloadText(text, filename, mime) {
  const blob = new Blob([text], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function toScreenPreview(htmlText) {
  // 手册按 A4 打印排版，预览时仅屏幕缩放，不影响打印/导出
  return htmlText.replace('</style>', '@media screen{body{zoom:0.46;margin:0;}}</style>');
}

function printHtml(htmlText) {
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(htmlText);
  win.document.close();
  win.onload = () => setTimeout(() => win.print(), 300);
}

export default function MaterialsStudio({ apiBase, project, onBackToResearch }) {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const [showDesign, setShowDesign] = useState(false);

  useEffect(() => {
    setMaterials([]);
    setPreview(null);
  }, [project?.project_id]);

  const generateAll = async () => {
    if (!project) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${apiBase}/api/v1/research/plans/${project.project_id}/materials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(`生成失败 (${res.status})`);
      const data = await res.json();
      setMaterials(data.materials);
    } catch (err) {
      setError(err instanceof TypeError ? '连不上本地后端服务（端口 8000），请先启动后端再重试' : (err.message || '生成失败'));
    } finally {
      setLoading(false);
    }
  };

  const byType = (type) => materials.find((m) => m.type === type);

  const exportMaterial = async (material) => {
    if (material.type === 'handbook') {
      printHtml(material.content);
    } else if (material.type === 'video_script') {
      downloadText(material.content, '短视频脚本.md', 'text/markdown;charset=utf-8');
    } else {
      await svgToPngDownload(material.content, material.type === 'poster' ? '宣传海报' : '数字文创徽章');
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="glass-card">
        <h3 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '4px' }}>AIGC 物料工坊</h3>
        <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.7' }}>
          基于当前研学方案，一键生成研学手册、短视频脚本、宣传海报与数字文创（离线模板生成，可导出交付）；下方可进入辅助文创产品设计，按原料、工艺、命名、配色、纹样生成创意产品图
        </p>
        {!project && (
          <div style={{ marginTop: '12px', padding: '10px', borderRadius: '8px', background: 'rgba(230,200,122,0.10)', fontSize: '11px', color: 'var(--color-yellow)' }}>
            <div style={{ marginBottom: '8px' }}>还没有研学方案，请先生成一个方案</div>
            <button className="btn-primary" style={{ padding: '8px', fontSize: '12px' }} onClick={onBackToResearch}>
              🧭 去「研学策划」生成方案
            </button>
          </div>
        )}
        {project && (
          <div style={{ marginTop: '10px', fontSize: '11px', color: 'var(--text-muted)' }}>
            当前方案：{project.destination} · {project.major} · {project.days} 天
          </div>
        )}
        {error && <p style={{ fontSize: '12px', color: 'var(--color-red)', marginTop: '8px' }}>{error}</p>}
        <button className="btn-primary" style={{ marginTop: '12px' }} disabled={!project || loading} onClick={generateAll}>
          {loading ? '正在生成四类物料…' : materials.length ? '重新生成全部物料' : '生成全部物料'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        {Object.entries(TYPE_META).map(([type, meta]) => {
          const material = byType(type);
          return (
            <div key={type} className="glass-card" style={{ padding: '14px', opacity: material ? 1 : 0.55 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '22px' }}>{meta.icon}</span>
                <span style={{ fontSize: '9px', color: 'var(--secondary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '1px 7px' }}>{meta.badge}</span>
              </div>
              <div style={{ fontSize: '13px', fontWeight: '700', marginTop: '8px' }}>{meta.name}</div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '3px', minHeight: '28px' }}>{meta.desc}</div>
              <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                <button className="tag-btn" style={{ flex: 1 }} disabled={!material} onClick={() => material && setPreview(material)}>预览</button>
                <button className="tag-btn" style={{ flex: 1 }} disabled={!material} onClick={() => material && exportMaterial(material)}>
                  {type === 'handbook' ? '打印PDF' : type === 'video_script' ? '下载MD' : '下载PNG'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* 辅助文创产品设计：条件触发展开，不常驻占版面 */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h4 style={{ fontSize: '13px', fontWeight: '700' }}>🎨 辅助文创产品设计</h4>
            <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.7' }}>
              除自动生成的数字文创徽章外，另可输入原料、工艺手法、命名、配色、纹样，辅助设计三款文创产品图
            </p>
          </div>
          <button className={`tag-btn ${showDesign ? 'active' : ''}`} style={{ flexShrink: 0 }} onClick={() => setShowDesign((v) => !v)}>
            {showDesign ? '收起' : '开始设计'}
          </button>
        </div>
      </div>
      {showDesign && <CulturalDesign project={project} />}

      {preview && (
        <div className="alert-overlay" onClick={(e) => { if (e.target === e.currentTarget) setPreview(null); }}>
          <div style={{
            width: '92%', maxWidth: '430px', maxHeight: '86%', display: 'flex', flexDirection: 'column',
            background: 'var(--bg-phone)', border: '1px solid var(--border)', borderRadius: '16px', overflow: 'hidden',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontSize: '13px', fontWeight: '600' }}>{preview.title}</span>
              <button className="tag-btn" onClick={() => setPreview(null)}>关闭</button>
            </div>
            <div style={{ flex: 1, overflow: 'auto', padding: '12px', background: preview.type === 'handbook' ? '#fff' : 'transparent' }}>
              {preview.type === 'handbook' && (
                <iframe title="handbook" srcDoc={toScreenPreview(preview.content)} style={{ width: '100%', height: '520px', border: 'none', borderRadius: '8px', background: '#fff' }} />
              )}
              {(preview.type === 'poster' || preview.type === 'cultural_product') && (
                <div style={{ width: '100%' }} dangerouslySetInnerHTML={{ __html: preview.content.replace('<svg ', '<svg style="width:100%;height:auto;border-radius:8px" ') }} />
              )}
              {preview.type === 'video_script' && (
                <div className="script-preview" style={{ fontSize: '11px', lineHeight: '1.7', color: 'var(--text-main)' }}
                  dangerouslySetInnerHTML={{ __html: renderScriptMarkdown(preview.content) }} />
              )}
            </div>
            <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border)' }}>
              <button className="btn-primary" onClick={() => exportMaterial(preview)}>
                {preview.type === 'handbook' ? '打印 / 另存为 PDF' : preview.type === 'video_script' ? '下载 Markdown' : '导出 PNG'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
