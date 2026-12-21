// ==========================================
// LLM7 行程生成 + 高保真 Mock 降级
// 用 Workers 原生 fetch 替代 Python httpx
// ==========================================

const LLM7_API_URL = 'https://api.llm7.io/v1/chat/completions';

const ATTRACTIONS = {
  成都: [
    { name: '大熊猫繁育研究基地', metro: '地铁1号线/3号线，地铁站出口打车15分钟', cost: 55, url: 'https://www.meituan.com/s/%E5%A4%A7%E7%86%8A%E7%8C%AB%E4%BC%81%E4%B8%9A' },
    { name: '宽窄巷子', metro: '地铁2号线宽窄巷子站', cost: 0, url: 'https://www.meituan.com/s/%E5%AE%BD%E7%AA%84%E5%B7%B7%E5%AD%90' },
    { name: '锦里古街', metro: '地铁3号线武侯祠站，步行500米', cost: 0, url: 'https://www.meituan.com/s/%E9%94%A6%E9%87%8C' },
    { name: '春熙路太古里', metro: '地铁1号线/2号线春熙路站', cost: 0, url: 'https://www.meituan.com/s/%E6%98%A5%E7%86%99%E8%B7%AF' },
    { name: '武侯祠', metro: '地铁3号线武侯祠站', cost: 30, url: 'https://www.meituan.com/s/%E6%AD%A6%E4%BE%AF%E7%A5%A0' },
  ],
  重庆: [
    { name: '洪崖洞民俗风貌区', metro: '轻轨1号线小什字站，地铁1号线阿兴站', cost: 35, url: 'https://www.meituan.com/s/%E6%B4%AA%E5%B4%96%E6%B4%9E' },
    { name: '解放碑步行街', metro: '地铁1号线小什字站，地铁2号线临江门站', cost: 0, url: 'https://www.meituan.com/s/%E8%A7%A3%E6%94%BE%E7%A2%91' },
    { name: '磁器口古镇', metro: '轻轨1号线磁器口站', cost: 0, url: 'https://www.meituan.com/s/%E7%A3%81%E5%99%A8%E5%8F%A3' },
    { name: '长江索道', metro: '地铁1号线小什字站步行15分钟', cost: 30, url: 'https://www.meituan.com/s/%E9%95%BF%E6%B1%9F%E7%B4%A2%E9%81%93' },
    { name: '李子坝轻轨穿楼', metro: '轻轨2号线李子坝站', cost: 0, url: 'https://www.meituan.com/s/%E6%9D%8E%E5%AD%90%E5%9D%9D' },
  ],
};

const DINING = {
  成都: [
    { name: '奎星楼街龙抄手（老字号）', price: 18, type: '面食', url: 'https://www.meituan.com/s/%E9%BE%99%E6%8A%84%E6%89%8B', desc: '传统蜀味，性价比极高' },
    { name: '建设路小吃街（串串联盟）', price: 35, type: '串串', url: 'https://www.meituan.com/s/%E5%BB%BA%E8%AE%BE%E8%B7%AF%E5%B0%8F%E5%90%83', desc: '平价串串，人气旺' },
    { name: '蜀九香火锅（市井店）', price: 65, type: '火锅', url: 'https://www.meituan.com/s/%E8%9C%80%E4%B9%9D%E9%A6%99', desc: '市井九宫格，避开景区店' },
    { name: '人民公园鹤鸣茶社', price: 12, type: '茶社', url: 'https://www.meituan.com/s/%E9%B9%A4%E9%B8%A3%E8%8C%B6%E7%A4%BE', desc: '老成都茶文化体验' },
    { name: '宽窄巷子三合巷美食街', price: 25, type: '小吃', url: 'https://www.meituan.com/s/%E5%AE%BD%E7%AA%84%E5%B7%B7%E5%AD%90', desc: '地方小吃集中地' },
  ],
  重庆: [
    { name: '防空洞市井老火锅', price: 55, type: '火锅', url: 'https://www.meituan.com/s/%E9%87%8E%E9%B8%A1%E7%82%B6', desc: '传统火锅，平价良心' },
    { name: '十八梯小面王', price: 8, type: '小面', url: 'https://www.meituan.com/s/%E9%87%8E%E9%B8%A1%E7%82%B6', desc: '重庆特色小面' },
    { name: '山城小汤圆（老店）', price: 12, type: '汤圆', url: 'https://www.meituan.com/s/%E5%B1%B1%E5%9F%8E', desc: '传统甜品，排队网红' },
    { name: '磁器口陈麻花', price: 15, type: '特产', url: 'https://www.meituan.com/s/%E7%A3%81%E5%99%A8%E5%8F%A3', desc: '市井美食，正宗特产' },
    { name: '江北区烤鱼街', price: 45, type: '烤鱼', url: 'https://www.meituan.com/s/%E7%83%A4%E9%B1%BC', desc: '江北美食聚集地' },
  ],
};

const HOTELS = {
  成都: [
    { name: '青年旅舍·春熙路店', price: 45, type: '经济', url: 'https://hotels.ctrip.com/', desc: '背包客首选，社交氛围' },
    { name: '如家快捷·宽窄巷子店', price: 120, type: '快捷', url: 'https://hotels.ctrip.com/', desc: '舒适经济，地理位置好' },
    { name: '皇冠假日·锦江店', price: 280, type: '中档', url: 'https://hotels.ctrip.com/', desc: '商务舒适，周边餐饮多' },
  ],
  重庆: [
    { name: '青年旅舍·洪崖洞店', price: 48, type: '经济', url: 'https://hotels.ctrip.com/', desc: '背包客圣地，景观房' },
    { name: '7天酒店·解放碑店', price: 118, type: '快捷', url: 'https://hotels.ctrip.com/', desc: '中心位置，交通便利' },
    { name: '大坪宜必思·商务区', price: 250, type: '中档', url: 'https://hotels.ctrip.com/', desc: '五星便利，购物中心' },
  ],
};

const GENERIC_ATTRACTION = { name: '城市经典地标', metro: '地铁/公交可达', cost: 30, url: 'https://www.meituan.com/' };
const GENERIC_DINING = { name: '本地特色老店', price: 30, desc: '地道风味，平价实惠', url: 'https://www.meituan.com/' };
const GENERIC_HOTEL = { name: '经济型连锁酒店', price: 120, desc: '干净舒适，交通便利', url: 'https://hotels.ctrip.com/' };

// 高保真 Mock 行程生成器
export function getMockItinerary(destination, days, dailyBudgets) {
  const attractions = ATTRACTIONS[destination] || [GENERIC_ATTRACTION];
  const dining = DINING[destination] || [GENERIC_DINING];
  const hotels = HOTELS[destination] || [GENERIC_HOTEL];
  const round2 = (n) => Math.round(n * 100) / 100;

  const itinerary = [];
  for (let d = 1; d <= days; d++) {
    const budget = dailyBudgets[d - 1] || dailyBudgets[dailyBudgets.length - 1] || {};
    const lodgingB = budget.lodging_budget || 0;
    const foodB = budget.food_budget || 50;
    const travelB = budget.travel_budget || 50;
    const playB = budget.play_budget || 50;
    const reserveB = budget.reserve_budget || 10;

    const a1 = attractions[(d * 2) % attractions.length];
    const a2 = attractions[(d * 2 + 1) % attractions.length];
    const d1 = dining[(d * 2) % dining.length];
    const d2 = dining[(d * 2 + 1) % dining.length];
    const hotel = hotels[d % hotels.length];

    itinerary.push({
      day_number: d,
      activities: [
        { time: '08:00', title: `住宿：${hotel.name}`, estimated_cost: round2(lodgingB), description: `${hotel.desc}。价格：¥${hotel.price}/晚。预订链接：${hotel.url}。`, category: 'lodging', reservation_url: hotel.url },
        { time: '09:30', title: a1.name, estimated_cost: round2(a1.cost), description: `上午游览。【交通】${a1.metro}。【门票】¥${a1.cost}。【预订】${a1.url}。`, category: 'play', transport: a1.metro, reservation_url: a1.url },
        { time: '12:00', title: `午餐：${d1.name}`, estimated_cost: round2(d1.price), description: `${d1.desc}。人均¥${d1.price}。【美团链接】${d1.url}。`, category: 'food', reservation_url: d1.url },
        { time: '14:00', title: a2.name, estimated_cost: round2(a2.cost), description: `下午游览。【交通】${a2.metro}。推荐打卡点：${a2.url}。`, category: 'play', transport: a2.metro, reservation_url: a2.url },
        { time: '17:30', title: `晚餐：${d2.name}`, estimated_cost: round2(d2.price), description: `${d2.desc}。人均¥${d2.price}。避开晚高峰。【美团】${d2.url}。`, category: 'food', reservation_url: d2.url },
        { time: '19:30', title: '市井夜生活 / 小吃街闲逛', estimated_cost: round2(reserveB), description: '漫步当地特色小吃街或夜市，品尝地方特色夜宵（可选消费）。', category: 'play', reservation_url: 'https://www.xiaohongshu.com/' },
      ],
    });
  }
  return itinerary;
}

function validateItinerary(itinerary) {
  if (!Array.isArray(itinerary) || itinerary.length === 0) return false;
  for (const day of itinerary) {
    if (!day || typeof day !== 'object') return false;
    if (!Number.isInteger(day.day_number) || !Array.isArray(day.activities) || day.activities.length === 0) return false;
    for (const act of day.activities) {
      if (!act || typeof act !== 'object') return false;
      if (typeof act.time !== 'string' || typeof act.title !== 'string' || typeof act.description !== 'string') return false;
      if (typeof act.estimated_cost !== 'number') return false;
    }
  }
  return true;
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

// 调用 LLM7，失败自动降级 Mock
export async function generateItinerary(destination, days, dailyBudgets, preference, env = {}) {
  const microPrices = [
    { item: '本地特色面食', price_range: '15-25元', type: 'food' },
    { item: '市井九宫格火锅', price_range: '50-80元/人', type: 'food' },
    { item: '大众经济型快捷酒店', price_range: '120-200元/晚', type: 'lodging' },
    { item: '本地热门景区特惠门票', price_range: '20-60元', type: 'play' },
    { item: '地铁/公交一日卡', price_range: '10-20元', type: 'travel' },
  ];

  const prompt = `你是一个专业的"旅游+财务"双重AI规划助手。你站在用户的中立买方立场，拒绝一切商家竞价广告。
任务目标：在用户给定的每日预算约束下，规划出一条极具性价比且可执行的行程。

输入信息：
1. 目的地：${destination}
2. 行程天数：${days}
3. 每日各项详细预算限额：${JSON.stringify(dailyBudgets)}
4. 目的地真实微观物价参考：${JSON.stringify(microPrices)}
5. 旅行风格偏好：${preference}

规划原则：
1. 每一天的各项活动估计支出(estimated_cost)总和必须严格小于或等于这一天的 food_budget 与 play_budget 的总和。
2. 尽可能推荐物价参考中列出的性价比较高、具有地方特色的非网红景点与美食。
3. 必须以 JSON 格式输出，不要包含任何额外的解释说明。

返回的 JSON 格式 Schema 必须严格如下：
{
  "itinerary": [
    {
      "day_number": 1,
      "activities": [
        {
          "time": "09:00",
          "title": "活动或景点名称",
          "estimated_cost": 25.00,
          "description": "活动与省钱策略描述",
          "purchase_url": "模拟购买跳转链接，例如 https://touch.qunar.com/ 等"
        }
      ]
    }
  ]
}`;

  // 允许通过环境变量关闭 LLM 调用（纯 Mock 模式）
  if (env.DISABLE_LLM === 'true') return getMockItinerary(destination, days, dailyBudgets);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(LLM7_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'default',
        messages: [
          { role: 'system', content: 'You are a helpful travel planner assistant. Always return response in raw JSON format matching the schema requested. No explain text outside the JSON.' },
          { role: 'user', content: prompt },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`LLM7 status ${res.status}`);
    const payload = await res.json();
    const content = payload?.choices?.[0]?.message?.content;
    const data = cleanAndParseJSON(content);
    if (data.itinerary && validateItinerary(data.itinerary)) return data.itinerary;
    throw new Error('Invalid itinerary schema');
  } catch (e) {
    console.warn(`LLM7 unavailable (${e.message}); using local mock itinerary.`);
    return getMockItinerary(destination, days, dailyBudgets);
  }
}
