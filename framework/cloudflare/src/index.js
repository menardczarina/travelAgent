// ==========================================
// TravelAgent Cloudflare Worker - 主入口
// FastAPI 的 7 个端点全部迁移至此，数据层改为 D1
// ==========================================
import { calculateDailyBudgets, pingtiRecommendations, buildReport } from './core.js';
import { generateItinerary } from './llm.js';
import { buildResearchPlan } from './research.js';
import { BUILDERS, MATERIAL_TYPES } from './materials.js';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
  });
}

function notFound(msg = 'Not found') {
  return json({ detail: msg }, 404);
}

const uuid = () => crypto.randomUUID();

const safeJson = (s, fallback) => { try { return JSON.parse(s || fallback); } catch { return JSON.parse(fallback); } };
const projectPayload = (p) => ({
  project_id: p.id,
  user_id: p.user_id,
  destination: p.destination,
  days: p.days,
  season: p.season,
  major: p.major,
  interests: safeJson(p.interests, '[]'),
  focus_dimensions: safeJson(p.focus_dimensions, '[]'),
  total_budget: p.total_budget,
  people_count: p.people_count,
  teacher_count: p.teacher_count,
  status: p.status,
  spec: safeJson(p.spec_json, '{}'),
  budget: safeJson(p.budget_json, '{}'),
  itinerary: safeJson(p.itinerary_json, '[]'),
});
const materialPayload = (m) => ({
  id: m.id, type: m.type, title: m.title, content: m.content, meta: safeJson(m.meta_json, '{}'),
});

// ---------- 路由分发 ----------
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    if (method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });

    try {
      // 健康检查（替代原 FastAPI 根端点）
      if (path === '/api' || path === '/api/') {
        return json({ status: 'online', message: 'Welcome to TravelAgent API. Database connected: D1 (SQLite)' });
      }

      // 1. 创建/登录用户
      if (path === '/api/v1/users' && method === 'POST') {
        const body = await request.json();
        const nickname = body.nickname || '';
        let user = await env.DB.prepare('SELECT * FROM users WHERE nickname = ?').bind(nickname).first();
        if (!user) {
          user = {
            id: uuid(),
            nickname,
            avatar_url: body.avatar_url || null,
            created_at: new Date().toISOString(),
          };
          await env.DB.prepare(
            'INSERT INTO users (id, nickname, avatar_url, created_at) VALUES (?, ?, ?, ?)'
          ).bind(user.id, user.nickname, user.avatar_url, user.created_at).run();
        }
        return json(user);
      }

      // 1.5 按预算推荐目的地
      if (path === '/api/v1/destinations/recommend' && method === 'GET') {
        const budget = Number(url.searchParams.get('budget')) || 0;
        const days = Number(url.searchParams.get('days')) || 3;
        const dailyBudget = days > 0 ? budget / days : budget;
        const seedNames = [
          '成都', '井冈山', '西安', '长沙', '武汉', '南京', '杭州', '苏州',
          '厦门', '广州', '深圳', '上海', '北京', '青岛', '大理', '丽江', '桂林', '三亚',
        ];
        const placeholders = seedNames.map(() => '?').join(',');
        let { results } = await env.DB.prepare(
          `SELECT * FROM destinations WHERE name IN (${placeholders}) AND avg_daily_cost <= ? ORDER BY avg_daily_cost ASC`
        ).bind(...seedNames, dailyBudget).all();
        if (!results.length) {
          ({ results } = await env.DB.prepare(
            `SELECT * FROM destinations WHERE name IN (${placeholders}) ORDER BY avg_daily_cost ASC LIMIT 8`
          ).bind(...seedNames).all());
        }
        return json(results);
      }

      // 2. 生成行程与每日预算
      if (path === '/api/v1/plans/generate' && method === 'POST') {
        const body = await request.json();
        const { user_id, destination_name, days, preference } = body;
        const totalBudget = Number(body.total_budget);

        let dest = await env.DB.prepare('SELECT * FROM destinations WHERE name = ?').bind(destination_name).first();
        if (!dest) {
          dest = { id: null, name: destination_name, province: '未知', city: destination_name, lat: 30.0, lng: 104.0, avg_daily_cost: 120.0 };
          const info = await env.DB.prepare(
            'INSERT INTO destinations (name, province, city, lat, lng, avg_daily_cost) VALUES (?, ?, ?, ?, ?, ?)'
          ).bind(dest.name, dest.province, dest.city, dest.lat, dest.lng, dest.avg_daily_cost).run();
          dest.id = info.lastRowId;
        }

        const dailyCalc = calculateDailyBudgets(totalBudget, days, preference);

        const planId = uuid();
        await env.DB.prepare(
          'INSERT INTO travel_plans (id, user_id, destination_id, total_budget, days, preference, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(planId, user_id ?? null, dest.id ?? null, totalBudget, days, preference || 'Budget', 'active', new Date().toISOString()).run();

        // 写入每日预算明细
        const dailyBudgetsOut = [];
        const dailyBudgetsForLLM = [];
        for (let d = 1; d <= days; d++) {
          const db = dailyCalc[d - 1];
          await env.DB.prepare(
            'INSERT INTO daily_budgets (id, plan_id, day_number, lodging_budget, food_budget, travel_budget, play_budget, reserve_budget) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
          ).bind(uuid(), planId, d, db.lodging, db.food, db.travel, db.play, db.reserve).run();
          dailyBudgetsOut.push({
            day_number: d,
            lodging_budget: db.lodging, food_budget: db.food, travel_budget: db.travel,
            play_budget: db.play, reserve_budget: db.reserve,
          });
          dailyBudgetsForLLM.push({
            lodging_budget: db.lodging, food_budget: db.food, travel_budget: db.travel,
            play_budget: db.play, reserve_budget: db.reserve,
          });
        }

        let itinerary = await generateItinerary(destination_name, days, dailyBudgetsForLLM, preference, env);
        if (!Array.isArray(itinerary) || itinerary.length === 0 ||
            !itinerary.every((i) => i && Number.isInteger(i.day_number) && Array.isArray(i.activities))) {
          const { getMockItinerary } = await import('./llm.js');
          itinerary = getMockItinerary(destination_name, days, dailyBudgetsForLLM);
        }

        return json({
          plan_id: planId,
          destination: destination_name,
          total_budget: totalBudget,
          daily_budgets: dailyBudgetsOut,
          itinerary,
        });
      }

      // 3. 记账与风控
      if (path === '/api/v1/expenses' && method === 'POST') {
        const body = await request.json();
        const { plan_id, day_number, category } = body;
        const amount = Number(body.amount);

        const plan = await env.DB.prepare('SELECT id FROM travel_plans WHERE id = ?').bind(plan_id).first();
        if (!plan) return notFound('Travel plan not found');

        const expenseId = uuid();
        await env.DB.prepare(
          'INSERT INTO expenses (id, plan_id, day_number, category, amount, description, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(expenseId, plan_id, day_number, category, amount, body.description || null, new Date().toISOString()).run();

        const sumRow = await env.DB.prepare(
          'SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE plan_id = ? AND category = ?'
        ).bind(plan_id, category).first();
        const spentSum = sumRow.total;

        const budgetRow = await env.DB.prepare(
          'SELECT * FROM daily_budgets WHERE plan_id = ? AND day_number = ?'
        ).bind(plan_id, day_number).first();

        const colMap = { lodging: 'lodging_budget', food: 'food_budget', travel: 'travel_budget', play: 'play_budget' };
        let budgetLimit = 100.0;
        if (budgetRow) budgetLimit = budgetRow[colMap[category] || 'reserve_budget'] || 100.0;

        const ratio = budgetLimit > 0 ? spentSum / budgetLimit : 1.0;
        let alertTriggered = false, alertLevel = 'green', alertMessage = '当前消费良好，继续保持！';
        if (ratio >= 1.0) {
          alertTriggered = true; alertLevel = 'red';
          alertMessage = `您的【${category}】预算已超支！已开启红色熔断，系统将为您限制高额推荐并全力搜索平替商户。`;
        } else if (ratio >= 0.8) {
          alertTriggered = true; alertLevel = 'yellow';
          alertMessage = `注意！您的【${category}】预算消耗已达 ${Math.floor(ratio * 100)}%！建议点击下方卡片开启平替模式。`;
        }

        return json({
          expense_id: expenseId,
          category_budget: budgetLimit,
          category_spent: spentSum,
          alert_triggered: alertTriggered,
          alert_level: alertLevel,
          alert_message: alertMessage,
        });
      }

      // 3.1 查询记账流水（可按方案筛选）
      if (path === '/api/v1/expenses' && method === 'GET') {
        const planId = url.searchParams.get('plan_id');
        const stmt = planId
          ? env.DB.prepare('SELECT * FROM expenses WHERE plan_id = ? ORDER BY created_at').bind(planId)
          : env.DB.prepare('SELECT * FROM expenses ORDER BY created_at');
        const { results } = await stmt.all();
        return json(results);
      }

      // 3.2 修改单笔记账 / 3.3 撤回单笔记账
      const expMatch = path.match(/^\/api\/v1\/expenses\/([^/]+)$/);
      if (expMatch && (method === 'PUT' || method === 'DELETE')) {
        const id = decodeURIComponent(expMatch[1]);
        const item = await env.DB.prepare('SELECT * FROM expenses WHERE id = ?').bind(id).first();
        if (!item) return notFound('Expense not found');
        if (method === 'DELETE') {
          await env.DB.prepare('DELETE FROM expenses WHERE id = ?').bind(id).run();
          return json({ ok: true, deleted_id: id });
        }
        const body = await request.json();
        const amount = body.amount !== undefined && body.amount !== null && body.amount !== '' ? Number(body.amount) : item.amount;
        const description = body.description !== undefined ? body.description : item.description;
        const category = body.category !== undefined ? body.category : item.category;
        await env.DB.prepare('UPDATE expenses SET amount = ?, description = ?, category = ? WHERE id = ?')
          .bind(amount, description, category, id).run();
        return json({ ...item, amount, description, category });
      }

      // 4. LBS 平替推荐
      if (path === '/api/v1/merchants/pingti' && method === 'GET') {
        const lat = Number(url.searchParams.get('lat')) || 0;
        const lng = Number(url.searchParams.get('lng')) || 0;
        const category = url.searchParams.get('category') || 'food';
        const limit = Number(url.searchParams.get('limit')) || 5;
        const { results } = await env.DB.prepare(
          'SELECT * FROM merchants WHERE is_pingti = 1 AND category = ?'
        ).bind(category).all();
        return json({ pingti_list: pingtiRecommendations(results, lat, lng, category, limit) });
      }

      // 5. 行后战报
      const reportMatch = path.match(/^\/api\/v1\/plans\/([^/]+)\/report$/);
      if (reportMatch && method === 'GET') {
        const planId = decodeURIComponent(reportMatch[1]);
        const plan = await env.DB.prepare('SELECT * FROM travel_plans WHERE id = ?').bind(planId).first();
        if (!plan) return notFound('Travel plan not found');
        const { results: budgets } = await env.DB.prepare('SELECT * FROM daily_budgets WHERE plan_id = ?').bind(planId).all();
        const { results: expenses } = await env.DB.prepare('SELECT * FROM expenses WHERE plan_id = ?').bind(planId).all();
        return json(buildReport(plan, budgets, expenses));
      }

      // ============ 研学产品设计模块 ============
      // 生成研学方案
      if (path === '/api/v1/research/plans/generate' && method === 'POST') {
        const p = await request.json();
        const data = await buildResearchPlan({
          destination: p.destination_name, days: p.days, major: p.major,
          interests: p.interests || [], focus: p.focus_dimensions || [], season: p.season,
          total_budget: Number(p.total_budget), people: p.people_count || 1, teachers: p.teacher_count || 0,
          research_type: p.research_type || '', requirements: p.requirements || '',
        }, env);
        const id = uuid();
        await env.DB.prepare(
          `INSERT INTO research_projects (id, user_id, destination, days, season, major, interests, focus_dimensions, total_budget, people_count, teacher_count, status, spec_json, budget_json, itinerary_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          id, p.user_id || null, p.destination_name, p.days, p.season, p.major,
          JSON.stringify(p.interests || []), JSON.stringify(p.focus_dimensions || []),
          Number(p.total_budget), p.people_count || 1, p.teacher_count || 0, 'generated',
          JSON.stringify(data.spec), JSON.stringify(data.budget), JSON.stringify(data.itinerary),
          new Date().toISOString()
        ).run();
        const saved = await env.DB.prepare('SELECT * FROM research_projects WHERE id = ?').bind(id).first();
        return json(projectPayload(saved));
      }

      // 查询研学方案
      const researchGet = path.match(/^\/api\/v1\/research\/plans\/([^/]+)$/);
      if (researchGet && method === 'GET') {
        const id = decodeURIComponent(researchGet[1]);
        const p = await env.DB.prepare('SELECT * FROM research_projects WHERE id = ?').bind(id).first();
        if (!p) return notFound('Research project not found');
        return json(projectPayload(p));
      }

      // 生成研学物料（4 种）
      const materialGen = path.match(/^\/api\/v1\/research\/plans\/([^/]+)\/materials$/);
      if (materialGen && method === 'POST') {
        const id = decodeURIComponent(materialGen[1]);
        const proj = await env.DB.prepare('SELECT * FROM research_projects WHERE id = ?').bind(id).first();
        if (!proj) return notFound('Research project not found');
        const body = await request.json().catch(() => ({}));
        const requested = body.types && body.types.length ? body.types : MATERIAL_TYPES;
        const unknown = requested.filter((t) => !BUILDERS[t]);
        if (unknown.length) return json({ detail: `Unknown material types: ${unknown}` }, 400);
        const bundle = projectPayload(proj);
        const results = [];
        for (const mtype of requested) {
          const built = BUILDERS[mtype](bundle);
          const { title, content, meta } = built;
          let material = await env.DB.prepare(
            'SELECT * FROM research_materials WHERE project_id = ? AND type = ?'
          ).bind(id, mtype).first();
          if (!material) {
            const mid = uuid();
            await env.DB.prepare(
              'INSERT INTO research_materials (id, project_id, type, title, content, meta_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
            ).bind(mid, id, mtype, title, content, JSON.stringify(meta), new Date().toISOString()).run();
            material = await env.DB.prepare('SELECT * FROM research_materials WHERE id = ?').bind(mid).first();
          } else {
            await env.DB.prepare(
              'UPDATE research_materials SET title = ?, content = ?, meta_json = ? WHERE id = ?'
            ).bind(title, content, JSON.stringify(meta), material.id).run();
            material = await env.DB.prepare('SELECT * FROM research_materials WHERE id = ?').bind(material.id).first();
          }
          results.push(material);
        }
        return json({ project_id: id, materials: results.map(materialPayload) });
      }

      // 查询单个物料
      const materialGet = path.match(/^\/api\/v1\/research\/materials\/([^/]+)$/);
      if (materialGet && method === 'GET') {
        const id = decodeURIComponent(materialGet[1]);
        const m = await env.DB.prepare('SELECT * FROM research_materials WHERE id = ?').bind(id).first();
        if (!m) return notFound('Material not found');
        return json(materialPayload(m));
      }

      // 其他 /api 路径
      if (path.startsWith('/api/')) return notFound('Endpoint not found');

      // 静态资源交给 Workers Assets（前端 SPA）
      return env.ASSETS.fetch(request);
    } catch (err) {
      console.error('Worker error:', err);
      return json({ detail: 'Internal server error', error: String(err.message || err) }, 500);
    }
  },
};
