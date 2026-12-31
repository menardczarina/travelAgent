// ==========================================
// 辅助文创产品设计 · 设计稿生成器
// 固定材料包结构，改配色、纹样与产品故事（对应"流程二 · 文创设计"）
// 输出竖版 SVG 设计稿，可导出 PNG 供试编与打样参考
// ==========================================

const NONE = '无';

export const MATERIAL_OPTIONS = ['竹丝 / 篾条', '宣纸 / 棉纸', '棉麻坯布', '蓝靛染料', '竹编底胚', '陶土 / 釉料'];
export const CRAFT_OPTIONS = ['经纬竹编', '穿篾成型', '扎染 / 蜡染', '拓印', '掐丝勾线', '榫卯组装'];
export const PATTERN_OPTIONS = ['水纹', '竹叶', '星芒', '回纹', '经纬格', '云纹'];

export const PALETTES = [
  { key: 'gold_green', name: '篾金墨绿', base: '#F6F3E7', ink: '#102A20', main: '#E6C87A', light: '#C9DAC6', glow: '#F0B85C', line: '#B99A57', accent: '#8FC3A3' },
  { key: 'bamboo_water', name: '竹青水绿', base: '#F2F5EC', ink: '#123A2A', main: '#8FC3A3', light: '#D9ECDD', glow: '#BFE3C8', line: '#6E9E80', accent: '#4E8870' },
  { key: 'spark_red', name: '星火朱金', base: '#F7EFE3', ink: '#2A1410', main: '#C9634E', light: '#EBC79A', glow: '#F0A45C', line: '#B98A4E', accent: '#E6C87A' },
  { key: 'indigo_moon', name: '蓝靛月白', base: '#F0F3F4', ink: '#13283A', main: '#4E6E8E', light: '#DCE6EC', glow: '#9FC0D8', line: '#7E9CB4', accent: '#E8E2D2' },
  { key: 'cinnabar', name: '丹霞橙金', base: '#F8F0E4', ink: '#3A2416', main: '#D98A45', light: '#F2D6A8', glow: '#F5B95C', line: '#C08A4C', accent: '#E6C87A' },
];

export const FORMS = [
  { key: 'boat', name: '小船灯笼', note: '保留船形与篾拱，提取岷江舟影' },
  { key: 'moon', name: '月形竹编灯', note: '保留月牙框与灯芯，调整竹纹透光' },
  { key: 'fan', name: '竹编扇', note: '保留扇框和扇柄，以竹绿组织水纹' },
];

const e = (text) => String(text ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

const paletteOf = (key) => PALETTES.find((p) => p.key === key) || PALETTES[0];

// 纹样：以 pattern 平铺，叠加在产品主体上
function patternDefs(id, kind, color) {
  let inner = '';
  if (kind === '水纹') {
    inner = `<path d="M0 20 Q 15 8 30 20 T 60 20 T 90 20" fill="none" stroke="${color}" stroke-width="1.6" opacity="0.5"/>
             <path d="M0 44 Q 15 32 30 44 T 60 44 T 90 44" fill="none" stroke="${color}" stroke-width="1.2" opacity="0.34"/>`;
  } else if (kind === '竹叶') {
    inner = `<path d="M14 44 C 22 26 38 18 52 14 C 48 32 34 44 14 44Z" fill="${color}" opacity="0.28"/>
             <path d="M62 12 C 70 30 84 38 96 40 C 88 24 76 14 62 12Z" fill="${color}" opacity="0.2"/>
             <path d="M14 44 L52 14 M62 12 L96 40" stroke="${color}" stroke-width="0.8" opacity="0.35" fill="none"/>`;
  } else if (kind === '星芒') {
    inner = `<path d="M24 8 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="${color}" opacity="0.42"/>
             <path d="M72 40 l2.2 6 6 2.2 -6 2.2 -2.2 6 -2.2 -6 -6 -2.2 6 -2.2z" fill="${color}" opacity="0.3"/>`;
  } else if (kind === '回纹') {
    inner = `<path d="M6 6 H42 V42 H18 V18 H30 V30" fill="none" stroke="${color}" stroke-width="2" opacity="0.42"/>
             <path d="M54 54 H90 V90 H66 V66 H78 V78" fill="none" stroke="${color}" stroke-width="2" opacity="0.3"/>`;
  } else if (kind === '经纬格') {
    inner = `<path d="M0 12 H96 M0 36 H96 M0 60 H96 M0 84 H96" stroke="${color}" stroke-width="1.4" opacity="0.32"/>
             <path d="M12 0 V96 M36 0 V96 M60 0 V96 M84 0 V96" stroke="${color}" stroke-width="1.4" opacity="0.32"/>`;
  } else if (kind === '云纹') {
    inner = `<path d="M4 40 C 16 16 40 16 44 34 C 48 18 74 18 78 40 C 90 40 92 56 80 58 H14 C 2 56 0 44 4 40Z" fill="none" stroke="${color}" stroke-width="1.8" opacity="0.4"/>
             <path d="M20 48 C 28 38 40 38 44 46" fill="none" stroke="${color}" stroke-width="1.2" opacity="0.3"/>`;
  } else {
    inner = `<path d="M0 24 Q 24 12 48 24 T 96 24" fill="none" stroke="${color}" stroke-width="1.4" opacity="0.4"/>`;
  }
  return `<pattern id="${id}" width="96" height="96" patternUnits="userSpaceOnUse">${inner}</pattern>`;
}

// 工艺决定编织纹理：密格 / 竖篾 / 晕染斑 / 拓印点 / 金线 / 结构线
function craftTexture(id, craft, color) {
  let inner = '';
  if (craft === '扎染 / 蜡染') {
    inner = `<circle cx="18" cy="18" r="13" fill="${color}" opacity="0.09"/><circle cx="54" cy="40" r="9" fill="${color}" opacity="0.07"/><circle cx="30" cy="70" r="11" fill="${color}" opacity="0.06"/>`;
  } else if (craft === '拓印') {
    inner = `<circle cx="10" cy="12" r="2" fill="${color}" opacity="0.28"/><circle cx="38" cy="26" r="1.5" fill="${color}" opacity="0.22"/><circle cx="64" cy="10" r="2.2" fill="${color}" opacity="0.2"/><circle cx="20" cy="54" r="1.8" fill="${color}" opacity="0.24"/><circle cx="72" cy="62" r="2" fill="${color}" opacity="0.18"/>`;
  } else if (craft === '掐丝勾线') {
    inner = `<path d="M0 24 H48 V48 H0Z M48 48 H96 V72 H48Z" fill="none" stroke="${color}" stroke-width="1.6" opacity="0.3"/>`;
  } else if (craft === '榫卯组装') {
    inner = `<path d="M0 32 H96 M32 0 V96" stroke="${color}" stroke-width="2" opacity="0.18"/><rect x="26" y="26" width="12" height="12" fill="${color}" opacity="0.16"/>`;
  } else if (craft === '穿篾成型') {
    inner = `<path d="M8 0 V96 M24 0 V96 M40 0 V96 M56 0 V96 M72 0 V96 M88 0 V96" stroke="${color}" stroke-width="2.2" opacity="0.24"/>`;
  } else {
    inner = `<path d="M0 12 H96 M0 24 H96 M0 36 H96 M0 48 H96 M0 60 H96 M0 72 H96 M0 84 H96" stroke="${color}" stroke-width="1.3" opacity="0.22"/>
             <path d="M12 0 V96 M24 0 V96 M36 0 V96 M48 0 V96 M60 0 V96 M72 0 V96 M84 0 V96" stroke="${color}" stroke-width="1.3" opacity="0.22"/>`;
  }
  return `<pattern id="${id}" width="96" height="96" patternUnits="userSpaceOnUse">${inner}</pattern>`;
}

// 小兔剪影（呼应材料包中的生肖/月兔元素）
const RABBIT = (x, y, s, color) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${color}" opacity="0.82">
  <ellipse cx="0" cy="0" rx="20" ry="14"/><circle cx="17" cy="-13" r="9"/>
  <path d="M12 -21 C 8 -38 14 -42 18 -36 C 21 -31 19 -23 17 -19Z"/><path d="M20 -21 C 21 -36 28 -39 29 -32 C 30 -26 26 -21 23 -18Z"/>
  <circle cx="20" cy="-14" r="1.6" fill="#F6F3E7"/><path d="M-18 4 C -30 2 -32 10 -24 12" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
</g>`;

// 桂花枝与花簇
function osmanthusBranch(color, glow) {
  const dots = [[180, 190], [205, 182], [232, 194], [690, 176], [716, 188], [742, 178], [268, 206], [660, 200]];
  return `<g>
    <path d="M90 158 C 230 178 330 172 450 186 C 580 200 700 168 810 162" fill="none" stroke="${color}" stroke-width="3" opacity="0.65"/>
    <path d="M240 180 C 256 162 272 158 292 160 M660 182 C 676 166 694 164 712 168" fill="none" stroke="${color}" stroke-width="2" opacity="0.5"/>
    ${dots.map(([x, y]) => `<g fill="${glow}" opacity="0.85"><circle cx="${x}" cy="${y}" r="3.4"/><circle cx="${x + 6}" cy="${y - 4}" r="2.6"/><circle cx="${x - 5}" cy="${y + 4}" r="2.4"/><circle cx="${x + 2}" cy="${y + 7}" r="2.2"/></g>`).join('')}
  </g>`;
}

// ---------- 三款产品造型 ----------
function boatShape(p, ids) {
  const ribs = Array.from({ length: 9 }, (_, i) => {
    const k = i - 4;
    const bend = 118 - Math.abs(k) * 12;
    return `<path d="M225 528 Q 450 ${528 - bend} 675 528" fill="none" stroke="${p.line}" stroke-width="${i === 4 ? 3 : 2}" opacity="${0.78 - Math.abs(k) * 0.05}"/>
            <path d="M225 528 Q 450 ${528 + bend * 0.52} 675 528" fill="none" stroke="${p.line}" stroke-width="1.6" opacity="${0.5 - Math.abs(k) * 0.035}"/>`;
  }).join('');
  const warp = Array.from({ length: 13 }, (_, i) => {
    const x = 250 + i * 33;
    const h = 70 + Math.sin((i / 12) * Math.PI) * 78;
    return `<path d="M${x} ${528 - h * 0.55} Q ${x + 6} 528 ${x} ${528 + h * 0.3}" fill="none" stroke="${p.main}" stroke-width="1.4" opacity="0.48"/>`;
  }).join('');
  return `<g>
    ${osmanthusBranch(p.ink, p.glow)}
    <line x1="450" y1="186" x2="450" y2="352" stroke="${p.line}" stroke-width="1.6" opacity="0.8"/>
    <circle cx="450" cy="352" r="7" fill="none" stroke="${p.line}" stroke-width="1.6"/>
    <ellipse cx="450" cy="536" rx="250" ry="120" fill="url(#${ids.glow})" opacity="0.55"/>
    <path id="${ids.bodyPath}" d="M225 528 C 300 418 600 418 675 528 C 600 646 300 646 225 528 Z" fill="url(#${ids.body})" opacity="0.94"/>
    <g clip-path="url(#${ids.clip})">
      <rect x="210" y="400" width="480" height="270" fill="url(#${ids.craft})"/>
      <rect x="210" y="400" width="480" height="270" fill="url(#${ids.pattern})" opacity="0.85"/>
      <ellipse cx="450" cy="540" rx="150" ry="72" fill="url(#${ids.glow})" opacity="0.5"/>
    </g>
    ${ribs}${warp}
    <path d="M225 528 C 300 418 600 418 675 528 C 600 646 300 646 225 528 Z" fill="none" stroke="${p.main}" stroke-width="3" opacity="0.9"/>
    <path d="M225 528 Q 450 646 675 528" fill="none" stroke="${p.glow}" stroke-width="1.4" opacity="0.55"/>
    ${RABBIT(438, 548, 0.92, p.ink)}
    <line x1="450" y1="648" x2="450" y2="716" stroke="${p.line}" stroke-width="2"/>
    <path d="M450 716 l-9 24 M450 716 l9 24 M450 716 v30 M441 722 l-6 20 M459 722 l6 20" stroke="${p.main}" stroke-width="2" opacity="0.85"/>
    <circle cx="450" cy="716" r="6" fill="${p.glow}"/>
  </g>`;
}

function moonShape(p, ids) {
  const weave = Array.from({ length: 15 }, (_, i) => {
    const y = 250 + i * 34;
    return `<path d="M180 ${y} H720" stroke="${p.glow}" stroke-width="1.5" opacity="0.35"/>`;
  }).join('') + Array.from({ length: 15 }, (_, i) => {
    const x = 190 + i * 36;
    return `<path d="M${x} 220 V740" stroke="${p.glow}" stroke-width="1.5" opacity="0.3"/>`;
  }).join('');
  return `<g>
    <circle cx="450" cy="480" r="290" fill="url(#${ids.glow})" opacity="0.16"/>
    <g mask="url(#${ids.mask})">
      <circle cx="450" cy="480" r="252" fill="url(#${ids.body})"/>
      <rect x="180" y="210" width="540" height="540" fill="url(#${ids.craft})" opacity="0.9"/>
      <rect x="180" y="210" width="540" height="540" fill="url(#${ids.pattern})" opacity="0.8"/>
      <g opacity="0.62">${weave}</g>
      <ellipse cx="360" cy="470" rx="120" ry="180" fill="url(#${ids.glow})" opacity="0.42"/>
    </g>
    <circle cx="450" cy="480" r="252" fill="none" stroke="${p.main}" stroke-width="5" opacity="0.9" mask="url(#${ids.mask})"/>
    <circle cx="450" cy="480" r="240" fill="none" stroke="${p.glow}" stroke-width="1.4" opacity="0.6" mask="url(#${ids.mask})"/>
    ${RABBIT(330, 560, 1.25, p.ink)}
    <circle cx="450" cy="480" r="300" fill="none" stroke="${p.line}" stroke-width="1" opacity="0.35" stroke-dasharray="3 9"/>
    <path d="M450 150 l6 8 -6 8 -6 -8z M770 480 l6 8 -6 8 -6 -8z M450 810 l6 8 -6 8 -6 -8z" fill="${p.glow}" opacity="0.7"/>
  </g>`;
}

function fanShape(p, ids) {
  const ribs = Array.from({ length: 13 }, (_, i) => {
    const a = ((i * 15 - 90) * Math.PI) / 180;
    return `<line x1="450" y1="690" x2="${(450 + Math.cos(a) * 232).toFixed(1)}" y2="${(480 + Math.sin(a) * 232).toFixed(1)}" stroke="${p.line}" stroke-width="1.5" opacity="0.42"/>`;
  }).join('');
  const petals = Array.from({ length: 8 }, (_, i) => {
    const a = (i * 45 * Math.PI) / 180;
    const x = 450 + Math.cos(a) * 150;
    const y = 470 + Math.sin(a) * 150;
    return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} C ${(x - 34).toFixed(1)} ${(y - 24).toFixed(1)} ${(x - 24).toFixed(1)} ${(y + 34).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}Z" fill="${p.light}" opacity="0.34"/>`;
  }).join('');
  return `<g>
    <circle cx="450" cy="470" r="270" fill="url(#${ids.glow})" opacity="0.14"/>
    <rect x="436" y="690" width="28" height="164" rx="12" fill="url(#${ids.body})"/>
    <rect x="436" y="690" width="28" height="164" rx="12" fill="none" stroke="${p.line}" stroke-width="1.6"/>
    ${Array.from({ length: 7 }, (_, i) => `<line x1="436" y1="${710 + i * 20}" x2="464" y2="${710 + i * 20}" stroke="${p.line}" stroke-width="1.2" opacity="0.6"/>`).join('')}
    <circle cx="450" cy="470" r="236" fill="url(#${ids.body})"/>
    <g clip-path="url(#${ids.clip})">
      <rect x="210" y="230" width="480" height="480" fill="url(#${ids.craft})"/>
      <rect x="210" y="230" width="480" height="480" fill="url(#${ids.pattern})" opacity="0.9"/>
      ${petals}${ribs}
      <ellipse cx="450" cy="470" rx="180" ry="180" fill="url(#${ids.glow})" opacity="0.2"/>
    </g>
    <circle cx="450" cy="470" r="236" fill="none" stroke="${p.main}" stroke-width="6" opacity="0.92"/>
    <circle cx="450" cy="470" r="222" fill="none" stroke="${p.glow}" stroke-width="1.4" opacity="0.65"/>
    <path d="M450 690 v18" stroke="${p.main}" stroke-width="3"/>
    <path d="M450 854 l-8 22 M450 854 l8 22 M450 854 v28" stroke="${p.main}" stroke-width="2" opacity="0.85"/>
    <circle cx="450" cy="854" r="6" fill="${p.glow}"/>
  </g>`;
}

// ---------- 设计稿主函数 ----------
export function buildDesignSvg(spec, form) {
  let p = paletteOf(spec.palette);
  if (/^#[0-9a-fA-F]{6}$/.test(spec.customColor || '')) {
    p = { ...p, main: spec.customColor, glow: spec.customColor, name: spec.customColorName || '自定义配色' };
  }
  const formMeta = FORMS.find((f) => f.key === form) || FORMS[0];
  const idx = FORMS.findIndex((f) => f.key === form) + 1;
  const series = e((spec.seriesName || '竹梦新生').trim() || '竹梦新生');
  const productName = `${series} · ${formMeta.name}`;
  const material = e(spec.material || '竹丝 / 篾条');
  const craft = e(spec.craft || '经纬竹编');
  const pattern = e(spec.pattern || '水纹');
  const story = e(spec.story || formMeta.note);
  const ids = { glow: 'cdGlow', body: 'cdBody', craft: 'cdCraft', pattern: 'cdPat', clip: 'cdClip', mask: 'cdMask', bodyPath: 'cdBodyPath' };

  const clipInner = form === 'boat'
    ? `<clipPath id="${ids.clip}"><path d="M225 528 C 300 418 600 418 675 528 C 600 646 300 646 225 528 Z"/></clipPath>`
    : form === 'fan'
      ? `<clipPath id="${ids.clip}"><circle cx="450" cy="470" r="232"/></clipPath>`
      : '';
  const maskInner = form === 'moon'
    ? `<mask id="${ids.mask}"><rect x="150" y="180" width="620" height="620" fill="white"/><circle cx="582" cy="410" r="218" fill="black"/></mask>`
    : '';

  const shape = form === 'boat' ? boatShape(p, ids) : form === 'moon' ? moonShape(p, ids) : fanShape(p, ids);

  const specs = [
    ['原料', material], ['工艺', craft], ['配色', p.name], ['纹样', pattern],
  ].map(([k, v], i) => {
    const x = 60 + i * 198;
    const txt = v.length > 9 ? v.slice(0, 9) + '…' : v;
    return `<g><rect x="${x}" y="1000" width="186" height="76" rx="8" fill="${p.base}" stroke="${p.line}" stroke-width="1" opacity="0.95"/>
      <text x="${x + 14}" y="1024" font-family="'Songti SC','Noto Serif SC',serif" font-size="13" fill="${p.line}" letter-spacing="2">${k}</text>
      <text x="${x + 14}" y="1054" font-family="'Songti SC','Noto Serif SC',serif" font-size="16" fill="${p.ink}" font-weight="bold">${txt}</text></g>`;
  }).join('');

  const swatches = [p.ink, p.main, p.light, p.glow].map((c, i) =>
    `<circle cx="${742 + i * 28}" cy="1116" r="9" fill="${c}" stroke="${p.line}" stroke-width="0.8"/>`
  ).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="900" height="1200" viewBox="0 0 900 1200">
  <defs>
    <linearGradient id="${ids.body}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.light}"/><stop offset="0.52" stop-color="${p.main}"/><stop offset="1" stop-color="${p.line}"/></linearGradient>
    <radialGradient id="${ids.glow}" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${p.glow}" stop-opacity="0.95"/><stop offset="0.6" stop-color="${p.glow}" stop-opacity="0.34"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>
    ${craftTexture(ids.craft, craft, p.ink)}
    ${patternDefs(ids.pattern, pattern, p.ink)}
    ${clipInner}${maskInner}
  </defs>
  <rect width="900" height="1200" fill="${p.base}"/>
  <rect x="24" y="24" width="852" height="1152" fill="none" stroke="${p.line}" stroke-width="1.2" opacity="0.55"/>
  <g stroke="${p.main}" stroke-width="2" opacity="0.8" fill="none"><path d="M40 96 V40 H96"/><path d="M804 40 H860 V96"/><path d="M40 1104 V1160 H96"/><path d="M804 1160 H860 V1104"/></g>
  <rect x="0" y="96" width="900" height="54" fill="${p.ink}"/>
  <text x="52" y="130" font-family="Georgia,'Times New Roman',serif" font-size="17" fill="${p.main}" letter-spacing="4">TRAVELAGENT · CULTURAL DESIGN STUDIO</text>
  <text x="848" y="130" text-anchor="end" font-family="Georgia,serif" font-size="15" fill="${p.main}" letter-spacing="3">NO. 0${idx} / 03</text>
  <text x="52" y="236" font-family="'Songti SC','Noto Serif SC',serif" font-size="15" fill="${p.ink}" letter-spacing="3">辅助文创产品设计 · ${e(craft)}结构 / ${e(pattern)}纹样</text>
  <line x1="52" y1="254" x2="848" y2="254" stroke="${p.line}" stroke-width="1" opacity="0.45"/>
  ${shape}
  <text x="450" y="900" text-anchor="middle" font-family="'Songti SC','Noto Serif SC',serif" font-size="46" fill="${p.ink}" letter-spacing="6">${productName}</text>
  <text x="450" y="942" text-anchor="middle" font-family="'Songti SC','Noto Serif SC',serif" font-size="17" fill="${p.line}" letter-spacing="2">${story}</text>
  <line x1="330" y1="966" x2="570" y2="966" stroke="${p.main}" stroke-width="1.4" opacity="0.8"/>
  ${specs}
  ${swatches}
  <text x="52" y="1155" font-family="'Songti SC','Noto Serif SC',serif" font-size="12" fill="${p.line}" letter-spacing="2">用户采购材料参考图 · 最终款式以团队打样为准</text>
  <text x="848" y="1155" text-anchor="end" font-family="'Songti SC','Noto Serif SC',serif" font-size="12" fill="${p.line}" letter-spacing="2">研学产品策划 · 文创设计稿</text>
</svg>`;
}

// ---------- 设计说明（Agent 输出 + 人工验证） ----------
export function buildDesignBrief(spec) {
  let p = paletteOf(spec.palette);
  if (/^#[0-9a-fA-F]{6}$/.test(spec.customColor || '')) p = { ...p, name: spec.customColorName || '自定义配色' };
  const series = (spec.seriesName || '竹梦新生').trim() || '竹梦新生';
  const pattern = spec.pattern || '水纹';
  const craft = spec.craft || '经纬竹编';
  const material = spec.material || '竹丝 / 篾条';
  const names = [
    `${series} · 小船灯笼`, `${series} · 月形竹编灯`, `${series} · 竹编扇`,
  ];
  const patternAlts = PATTERN_OPTIONS.filter((x) => x !== pattern).slice(0, 3);
  const paletteAlts = PALETTES.filter((x) => x.key !== spec.palette).slice(0, 2).map((x) => x.name);
  return {
    names,
    palette: p.name,
    paletteAlts,
    pattern,
    patternAlts,
    decisions: [
      `固定${material}的材料包结构，三款共用同一套${craft}工艺，降低试编与打样成本。`,
      `以「${p.name}」统一配色，主纹样取「${pattern}」；纹样备选 ${patternAlts.join('、')}，配色备选 ${paletteAlts.join('、')}。`,
      `产品故事由系列名「${series}」贯穿：保留各款原有结构（船形篾拱 / 月牙灯框 / 扇框扇柄），只改配色、纹样与命名。`,
    ],
    verify: '人工验证：取舍说明 → 试编 → 定稿。图片来源为用户采购材料参考图，最终款式以团队打样为准。',
  };
}

export const DEFAULT_DESIGN_SPEC = {
  material: '竹丝 / 篾条',
  craft: '经纬竹编',
  seriesName: '竹梦新生',
  palette: 'gold_green',
  pattern: '水纹',
  story: '',
};

export { NONE };
