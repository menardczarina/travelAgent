// ==========================================
// 纯前端本地 API 适配层
// 部署到 GitHub Pages（无后端）时，拦截所有 /api 请求，
// 用 localStorage 模拟数据库，调用本地纯计算逻辑，返回与后端一致的 JSON。
// 保留原后端不影响：仅在检测到无后端时启用。
// ==========================================
import { calculateDailyBudgets, pingtiRecommendations, buildReport } from './core.js';
import { generateItinerary, getMockItinerary } from './llm.js';
import { buildResearchPlan } from './research.js';
import { BUILDERS, MATERIAL_TYPES } from './materials.js';

const DB_KEY = 'travelagent_local_db';
const DB_VERSION = 2; // 种子数据版本：2 = 井冈山项目替换旧试点项目
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2));

// ---------- localStorage 数据层 ----------
const SEED_DESTINATIONS = [
  { id: 1, name: '成都', province: '四川', city: '成都', lat: 30.6574, lng: 104.0658, avg_daily_cost: 150.0 },
  { id: 2, name: '井冈山', province: '江西', city: '井冈山', lat: 26.5730, lng: 114.1780, avg_daily_cost: 145.0 },
  { id: 3, name: '西安', province: '陕西', city: '西安', lat: 34.3416, lng: 108.9398, avg_daily_cost: 140.0 },
  { id: 4, name: '长沙', province: '湖南', city: '长沙', lat: 28.2282, lng: 112.9388, avg_daily_cost: 145.0 },
  { id: 5, name: '武汉', province: '湖北', city: '武汉', lat: 30.5928, lng: 114.3055, avg_daily_cost: 150.0 },
  { id: 6, name: '南京', province: '江苏', city: '南京', lat: 32.0603, lng: 118.7969, avg_daily_cost: 170.0 },
  { id: 7, name: '杭州', province: '浙江', city: '杭州', lat: 30.2741, lng: 120.1551, avg_daily_cost: 190.0 },
  { id: 8, name: '苏州', province: '江苏', city: '苏州', lat: 31.2989, lng: 120.5853, avg_daily_cost: 180.0 },
  { id: 9, name: '厦门', province: '福建', city: '厦门', lat: 24.4798, lng: 118.0894, avg_daily_cost: 185.0 },
  { id: 10, name: '广州', province: '广东', city: '广州', lat: 23.1291, lng: 113.2644, avg_daily_cost: 175.0 },
  { id: 11, name: '深圳', province: '广东', city: '深圳', lat: 22.5431, lng: 114.0579, avg_daily_cost: 220.0 },
  { id: 12, name: '上海', province: '上海', city: '上海', lat: 31.2304, lng: 121.4737, avg_daily_cost: 230.0 },
  { id: 13, name: '北京', province: '北京', city: '北京', lat: 39.9042, lng: 116.4074, avg_daily_cost: 220.0 },
  { id: 14, name: '青岛', province: '山东', city: '青岛', lat: 36.0671, lng: 120.3826, avg_daily_cost: 165.0 },
  { id: 15, name: '大理', province: '云南', city: '大理', lat: 25.6065, lng: 100.2676, avg_daily_cost: 160.0 },
  { id: 16, name: '丽江', province: '云南', city: '丽江', lat: 26.8721, lng: 100.2330, avg_daily_cost: 170.0 },
  { id: 17, name: '桂林', province: '广西', city: '桂林', lat: 25.2736, lng: 110.2900, avg_daily_cost: 150.0 },
  { id: 18, name: '三亚', province: '海南', city: '三亚', lat: 18.2528, lng: 109.5119, avg_daily_cost: 240.0 },
];

const SEED_MERCHANTS = [
  { id: 'cd-hotel-001', destination_id: 1, name: '春熙路豪华五星级大酒店', category: 'lodging', price_level: 450, address: '春熙路 1 号', lat: 30.6580, lng: 104.0660, rating: 4.5, is_pingti: 0 },
  { id: 'cd-food-001', destination_id: 1, name: '景区网红高价大牌川菜馆', category: 'food', price_level: 150, address: '宽窄巷子内', lat: 30.6590, lng: 104.0640, rating: 4.1, is_pingti: 0 },
  { id: 'cd-play-001', destination_id: 1, name: '网红高价剧场门票', category: 'play', price_level: 180, address: '锦里古街', lat: 30.6700, lng: 104.0800, rating: 4.0, is_pingti: 0 },
  { id: 'cd-pt-hotel', destination_id: 1, name: '大慈寺背包客青年旅舍', category: 'lodging', price_level: 68, address: '大慈寺旁', lat: 30.6550, lng: 104.0680, rating: 4.6, is_pingti: 1 },
  { id: 'cd-pt-food', destination_id: 1, name: '奎星楼街老街坊抄手面馆', category: 'food', price_level: 18, address: '奎星楼街老巷', lat: 30.6620, lng: 104.0580, rating: 4.8, is_pingti: 1 },
  { id: 'cd-pt-play', destination_id: 1, name: '人民公园鹤鸣茶社体验', category: 'play', price_level: 25, address: '人民公园内', lat: 30.6520, lng: 104.0530, rating: 4.7, is_pingti: 1 },
  { id: 'jgs-hotel-001', destination_id: 2, name: '茨坪景区景观度假酒店', category: 'lodging', price_level: 480, address: '茨坪镇中心', lat: 26.5740, lng: 114.1800, rating: 4.4, is_pingti: 0 },
  { id: 'jgs-food-001', destination_id: 2, name: '景区红色主题宴席餐厅', category: 'food', price_level: 128, address: '井冈山游客服务中心旁', lat: 26.5735, lng: 114.1795, rating: 4.1, is_pingti: 0 },
  { id: 'jgs-play-001', destination_id: 2, name: '红色实景演出套票', category: 'play', price_level: 198, address: '井冈山实景演出剧场', lat: 26.5700, lng: 114.1830, rating: 4.0, is_pingti: 0 },
  { id: 'jgs-pt-hotel', destination_id: 2, name: '茨坪老街研学客栈', category: 'lodging', price_level: 62, address: '茨坪老街', lat: 26.5720, lng: 114.1760, rating: 4.6, is_pingti: 1 },
  { id: 'jgs-pt-food', destination_id: 2, name: '神山村客家农家菜', category: 'food', price_level: 25, address: '神山村', lat: 26.5810, lng: 114.1620, rating: 4.8, is_pingti: 1 },
  { id: 'jgs-pt-food2', destination_id: 2, name: '井冈山红米饭南瓜汤', category: 'food', price_level: 15, address: '大井村', lat: 26.5760, lng: 114.1700, rating: 4.9, is_pingti: 1 },
  { id: 'jgs-pt-play', destination_id: 2, name: '黄洋界徒步研学线路（自助讲解）', category: 'play', price_level: 20, address: '黄洋界哨口', lat: 26.5820, lng: 114.1650, rating: 4.7, is_pingti: 1 },
];

function freshDB() {
  return {
    version: DB_VERSION,
    users: [], destinations: [...SEED_DESTINATIONS], merchants: [...SEED_MERCHANTS],
    travel_plans: [], daily_budgets: [], expenses: [], research_projects: [], research_materials: [],
  };
}

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const db = JSON.parse(raw);
      if (db && Array.isArray(db.destinations)) {
        // 种子字典升级：仅替换目的地与商户，保留用户已有的记账、行程方案与物料数据
        if (db.version !== DB_VERSION) {
          db.destinations = [...SEED_DESTINATIONS];
          db.merchants = [...SEED_MERCHANTS];
          db.version = DB_VERSION;
          saveDB(db);
        }
        return db;
      }
    }
  } catch (e) { /* ignore */ }
  const db = freshDB();
  saveDB(db);
  return db;
}
function saveDB(db) {
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) { /* quota */ }
}

const jsonResponse = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8' },
});

// ---------- 各 API 实现 ----------
async function handleApi(url, method, body) {
  const path = url.pathname;
  const db = loadDB();

  // 健康检查
  if (path === '/api' || path === '/api/') {
    return jsonResponse({ status: 'online', message: '纯前端本地模式（数据保存在浏览器）' });
  }

  // 用户
  if (path === '/api/v1/users' && method === 'POST') {
    let user = db.users.find((u) => u.nickname === body.nickname);
    if (!user) {
      user = { id: uuid(), nickname: body.nickname, avatar_url: body.avatar_url || null, created_at: new Date().toISOString() };
      db.users.push(user); saveDB(db);
    }
    return jsonResponse(user);
  }

  // 目的地推荐
  if (path === '/api/v1/destinations/recommend' && method === 'GET') {
    const budget = Number(url.searchParams.get('budget')) || 0;
    const days = Number(url.searchParams.get('days')) || 3;
    const daily = days > 0 ? budget / days : budget;
    let list = db.destinations.filter((d) => d.avg_daily_cost <= daily).sort((a, b) => a.avg_daily_cost - b.avg_daily_cost);
    if (!list.length) list = [...db.destinations].sort((a, b) => a.avg_daily_cost - b.avg_daily_cost).slice(0, 8);
    return jsonResponse(list);
  }

  // 生成行程
  if (path === '/api/v1/plans/generate' && method === 'POST') {
    let dest = db.destinations.find((d) => d.name === body.destination_name);
    if (!dest) {
      dest = { id: db.destinations.length + 1, name: body.destination_name, province: '未知', city: body.destination_name, lat: 30.0, lng: 104.0, avg_daily_cost: 120 };
      db.destinations.push(dest);
    }
    const dailyCalc = calculateDailyBudgets(Number(body.total_budget), Number(body.days), body.preference);
    const planId = uuid();
    db.travel_plans.push({
      id: planId, user_id: body.user_id, destination_id: dest.id, total_budget: Number(body.total_budget),
      days: Number(body.days), preference: body.preference, status: 'active', created_at: new Date().toISOString(),
    });
    const dailyBudgetsOut = [];
    const dailyBudgetsForLLM = [];
    dailyCalc.forEach((d, i) => {
      const row = {
        id: uuid(), plan_id: planId, day_number: i + 1,
        lodging_budget: d.lodging, food_budget: d.food, travel_budget: d.travel, play_budget: d.play, reserve_budget: d.reserve,
      };
      db.daily_budgets.push(row);
      dailyBudgetsOut.push({ day_number: i + 1, lodging_budget: d.lodging, food_budget: d.food, travel_budget: d.travel, play_budget: d.play, reserve_budget: d.reserve });
      dailyBudgetsForLLM.push({ lodging_budget: d.lodging, food_budget: d.food, travel_budget: d.travel, play_budget: d.play, reserve_budget: d.reserve });
    });
    saveDB(db);
    let itinerary = await generateItinerary(body.destination_name, Number(body.days), dailyBudgetsForLLM, body.preference, { DISABLE_LLM: 'true' });
    if (!Array.isArray(itinerary) || !itinerary.length) {
      itinerary = getMockItinerary(body.destination_name, Number(body.days), dailyBudgetsForLLM);
    }
    return jsonResponse({ plan_id: planId, destination: body.destination_name, total_budget: Number(body.total_budget), daily_budgets: dailyBudgetsOut, itinerary });
  }

  // 记账风控
  if (path === '/api/v1/expenses' && method === 'POST') {
    const plan = db.travel_plans.find((p) => p.id === body.plan_id);
    if (!plan) return jsonResponse({ detail: 'Travel plan not found' }, 404);
    const expenseId = uuid();
    db.expenses.push({ id: expenseId, plan_id: body.plan_id, day_number: body.day_number, category: body.category, amount: Number(body.amount), description: body.description || null, created_at: new Date().toISOString() });
    const spent = db.expenses.filter((e) => e.plan_id === body.plan_id && e.category === body.category).reduce((s, e) => s + e.amount, 0);
    const budgetRow = db.daily_budgets.find((b) => b.plan_id === body.plan_id && b.day_number === body.day_number);
    const colMap = { lodging: 'lodging_budget', food: 'food_budget', travel: 'travel_budget', play: 'play_budget' };
    const limit = budgetRow ? (budgetRow[colMap[body.category] || 'reserve_budget'] || 100) : 100;
    const ratio = limit > 0 ? spent / limit : 1;
    let triggered = false, level = 'green', message = '当前消费良好，继续保持！';
    if (ratio >= 1) { triggered = true; level = 'red'; message = `您的【${body.category}】预算已超支！已开启红色熔断，系统将为您限制高额推荐并全力搜索平替商户。`; }
    else if (ratio >= 0.8) { triggered = true; level = 'yellow'; message = `注意！您的【${body.category}】预算消耗已达 ${Math.floor(ratio * 100)}%！建议点击下方卡片开启平替模式。`; }
    saveDB(db);
    return jsonResponse({ expense_id: expenseId, category_budget: limit, category_spent: spent, alert_triggered: triggered, alert_level: level, alert_message: message });
  }

  // 查询记账流水（按方案）
  if (path === '/api/v1/expenses' && method === 'GET') {
    const planId = url.searchParams.get('plan_id');
    let list = db.expenses.map((e) => ({ ...e }));
    if (planId) list = list.filter((e) => e.plan_id === planId);
    return jsonResponse(list);
  }

  // 修改单笔记账（金额 / 备注 / 分类）
  const expPut = path.match(/^\/api\/v1\/expenses\/([^/]+)$/);
  if (expPut && method === 'PUT') {
    const id = decodeURIComponent(expPut[1]);
    const item = db.expenses.find((e) => e.id === id);
    if (!item) return jsonResponse({ detail: 'Expense not found' }, 404);
    if (body.amount !== undefined && body.amount !== null && body.amount !== '') item.amount = Number(body.amount);
    if (body.description !== undefined) item.description = body.description;
    if (body.category !== undefined) item.category = body.category;
    saveDB(db);
    return jsonResponse({ ...item });
  }

  // 撤回单笔记账
  if (expPut && method === 'DELETE') {
    const id = decodeURIComponent(expPut[1]);
    const idx = db.expenses.findIndex((e) => e.id === id);
    if (idx === -1) return jsonResponse({ detail: 'Expense not found' }, 404);
    db.expenses.splice(idx, 1);
    saveDB(db);
    return jsonResponse({ ok: true, deleted_id: id });
  }

  // 平替推荐
  if (path === '/api/v1/merchants/pingti' && method === 'GET') {
    const lat = Number(url.searchParams.get('lat')) || 0;
    const lng = Number(url.searchParams.get('lng')) || 0;
    const category = url.searchParams.get('category') || 'food';
    const limit = Number(url.searchParams.get('limit')) || 5;
    const list = db.merchants.filter((m) => m.is_pingti === 1 && m.category === category);
    return jsonResponse({ pingti_list: pingtiRecommendations(list, lat, lng, category, limit) });
  }

  // 行后战报
  const reportMatch = path.match(/^\/api\/v1\/plans\/([^/]+)\/report$/);
  if (reportMatch && method === 'GET') {
    const id = decodeURIComponent(reportMatch[1]);
    const plan = db.travel_plans.find((p) => p.id === id);
    if (!plan) return jsonResponse({ detail: 'Travel plan not found' }, 404);
    const budgets = db.daily_budgets.filter((b) => b.plan_id === id);
    const expenses = db.expenses.filter((e) => e.plan_id === id);
    return jsonResponse(buildReport(plan, budgets, expenses));
  }

  // 研学方案生成
  if (path === '/api/v1/research/plans/generate' && method === 'POST') {
    const data = await buildResearchPlan({
      destination: body.destination_name, days: body.days, major: body.major,
      interests: body.interests || [], focus: body.focus_dimensions || [], season: body.season,
      total_budget: Number(body.total_budget), people: body.people_count || 1, teachers: body.teacher_count || 0,
      research_type: body.research_type || '', requirements: body.requirements || '',
    }, { DISABLE_LLM: 'true' });
    const id = uuid();
    const project = {
      id, user_id: body.user_id || null, destination: body.destination_name, days: body.days, season: body.season,
      major: body.major, interests: JSON.stringify(body.interests || []), focus_dimensions: JSON.stringify(body.focus_dimensions || []),
      total_budget: Number(body.total_budget), people_count: body.people_count || 1, teacher_count: body.teacher_count || 0,
      status: 'generated', spec_json: JSON.stringify(data.spec), budget_json: JSON.stringify(data.budget),
      itinerary_json: JSON.stringify(data.itinerary), created_at: new Date().toISOString(),
    };
    db.research_projects.push(project); saveDB(db);
    return jsonResponse(projectPayload(project));
  }

  // 查询研学方案
  const rpGet = path.match(/^\/api\/v1\/research\/plans\/([^/]+)$/);
  if (rpGet && method === 'GET') {
    const id = decodeURIComponent(rpGet[1]);
    const p = db.research_projects.find((x) => x.id === id);
    if (!p) return jsonResponse({ detail: 'Research project not found' }, 404);
    return jsonResponse(projectPayload(p));
  }

  // 生成研学物料
  const matGen = path.match(/^\/api\/v1\/research\/plans\/([^/]+)\/materials$/);
  if (matGen && method === 'POST') {
    const id = decodeURIComponent(matGen[1]);
    const proj = db.research_projects.find((x) => x.id === id);
    if (!proj) return jsonResponse({ detail: 'Research project not found' }, 404);
    const requested = body.types && body.types.length ? body.types : MATERIAL_TYPES;
    const unknown = requested.filter((t) => !BUILDERS[t]);
    if (unknown.length) return jsonResponse({ detail: `Unknown material types: ${unknown}` }, 400);
    const bundle = projectPayload(proj);
    const results = [];
    for (const mtype of requested) {
      const built = BUILDERS[mtype](bundle);
      let m = db.research_materials.find((x) => x.project_id === id && x.type === mtype);
      if (!m) {
        m = { id: uuid(), project_id: id, type: mtype, title: built.title, content: built.content, meta_json: JSON.stringify(built.meta), created_at: new Date().toISOString() };
        db.research_materials.push(m);
      } else {
        m.title = built.title; m.content = built.content; m.meta_json = JSON.stringify(built.meta);
      }
      results.push(m);
    }
    saveDB(db);
    return jsonResponse({ project_id: id, materials: results.map(materialPayload) });
  }

  // 查询单个物料
  const matGet = path.match(/^\/api\/v1\/research\/materials\/([^/]+)$/);
  if (matGet && method === 'GET') {
    const id = decodeURIComponent(matGet[1]);
    const m = db.research_materials.find((x) => x.id === id);
    if (!m) return jsonResponse({ detail: 'Material not found' }, 404);
    return jsonResponse(materialPayload(m));
  }

  return jsonResponse({ detail: 'Endpoint not found' }, 404);
}

const safeJson = (s, fallback) => { try { return JSON.parse(s || fallback); } catch { return JSON.parse(fallback); } };
function projectPayload(p) {
  return {
    project_id: p.id, user_id: p.user_id, destination: p.destination, days: p.days, season: p.season, major: p.major,
    interests: safeJson(p.interests, '[]'), focus_dimensions: safeJson(p.focus_dimensions, '[]'),
    total_budget: p.total_budget, people_count: p.people_count, teacher_count: p.teacher_count, status: p.status,
    spec: safeJson(p.spec_json, '{}'), budget: safeJson(p.budget_json, '{}'), itinerary: safeJson(p.itinerary_json, '[]'),
  };
}
function materialPayload(m) {
  return { id: m.id, type: m.type, title: m.title, content: m.content, meta: safeJson(m.meta_json, '{}') };
}

// ---------- 安装 fetch 拦截 ----------
let installed = false;
export function installLocalApi() {
  if (installed) return;
  installed = true;
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    let u;
    try { u = new URL(url, window.location.origin); } catch { return originalFetch(input, init); }
    if (u.pathname.startsWith('/api')) {
      let body = null;
      if (init.body) {
        try { body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body; } catch { body = null; }
      }
      try { return await handleApi(u, (init.method || 'GET').toUpperCase(), body); }
      catch (err) { return jsonResponse({ detail: 'Local API error', error: String(err.message || err) }, 500); }
    }
    return originalFetch(input, init);
  };
}
