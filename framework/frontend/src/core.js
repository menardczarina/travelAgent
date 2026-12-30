// ==========================================
// 纯计算模块：预算黄金比例、Haversine、战报算法
// 与 Python 版 main.py / lbs.py 逻辑一一对应
// ==========================================

export const ALLOCATION_MATRIX = {
  Budget:  { lodging: 0.30, food: 0.25, travel: 0.25, play: 0.15, reserve: 0.05 },
  Comfort: { lodging: 0.45, food: 0.20, travel: 0.15, play: 0.15, reserve: 0.05 },
  Foodie:  { lodging: 0.25, food: 0.40, travel: 0.15, play: 0.15, reserve: 0.05 },
  Active:  { lodging: 0.25, food: 0.20, travel: 0.20, play: 0.30, reserve: 0.05 },
};

export const DESTINATION_SEEDS = [
  { name: '成都', province: '四川', city: '成都', lat: 30.6574, lng: 104.0658, avg_daily_cost: 150.0 },
  { name: '井冈山', province: '江西', city: '井冈山', lat: 26.5730, lng: 114.1780, avg_daily_cost: 145.0 },
  { name: '西安', province: '陕西', city: '西安', lat: 34.3416, lng: 108.9398, avg_daily_cost: 140.0 },
  { name: '长沙', province: '湖南', city: '长沙', lat: 28.2282, lng: 112.9388, avg_daily_cost: 145.0 },
  { name: '武汉', province: '湖北', city: '武汉', lat: 30.5928, lng: 114.3055, avg_daily_cost: 150.0 },
  { name: '南京', province: '江苏', city: '南京', lat: 32.0603, lng: 118.7969, avg_daily_cost: 170.0 },
  { name: '杭州', province: '浙江', city: '杭州', lat: 30.2741, lng: 120.1551, avg_daily_cost: 190.0 },
  { name: '苏州', province: '江苏', city: '苏州', lat: 31.2989, lng: 120.5853, avg_daily_cost: 180.0 },
  { name: '厦门', province: '福建', city: '厦门', lat: 24.4798, lng: 118.0894, avg_daily_cost: 185.0 },
  { name: '广州', province: '广东', city: '广州', lat: 23.1291, lng: 113.2644, avg_daily_cost: 175.0 },
  { name: '深圳', province: '广东', city: '深圳', lat: 22.5431, lng: 114.0579, avg_daily_cost: 220.0 },
  { name: '上海', province: '上海', city: '上海', lat: 31.2304, lng: 121.4737, avg_daily_cost: 230.0 },
  { name: '北京', province: '北京', city: '北京', lat: 39.9042, lng: 116.4074, avg_daily_cost: 220.0 },
  { name: '青岛', province: '山东', city: '青岛', lat: 36.0671, lng: 120.3826, avg_daily_cost: 165.0 },
  { name: '大理', province: '云南', city: '大理', lat: 25.6065, lng: 100.2676, avg_daily_cost: 160.0 },
  { name: '丽江', province: '云南', city: '丽江', lat: 26.8721, lng: 100.2330, avg_daily_cost: 170.0 },
  { name: '桂林', province: '广西', city: '桂林', lat: 25.2736, lng: 110.2900, avg_daily_cost: 150.0 },
  { name: '三亚', province: '海南', city: '三亚', lat: 18.2528, lng: 109.5119, avg_daily_cost: 240.0 },
];

// 计算每日预算：所有费用（含住宿）均分到每一天，保证每日预备金为正
// 与 Python calculate_daily_budgets 完全一致
export function calculateDailyBudgets(totalBudget, days, preference) {
  const total = Number(totalBudget);
  const ratios = ALLOCATION_MATRIX[preference] || ALLOCATION_MATRIX.Budget;
  const dailyAverage = total / days;

  const totals = {
    lodging: total * ratios.lodging,
    food: total * ratios.food,
    travel: total * ratios.travel,
    play: total * ratios.play,
    reserve: total * ratios.reserve,
  };

  const round2 = (n) => Math.round(n * 100) / 100;
  const result = [];
  for (let day = 1; day <= days; day++) {
    const d = {
      lodging: round2(totals.lodging / days),
      food: round2(totals.food / days),
      travel: round2(totals.travel / days),
      play: round2(totals.play / days),
      reserve: round2(totals.reserve / days),
    };
    const sum = round2(Object.values(d).reduce((a, b) => a + b, 0));
    const diff = round2(dailyAverage - sum);
    if (diff !== 0) d.reserve = round2(d.reserve + diff);
    result.push(d);
  }
  return result;
}

// Haversine 球面距离（米），与 Python lbs.py 一致
export function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000.0;
  const toRad = (d) => (d * Math.PI) / 180;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dPhi = toRad(lat2 - lat1);
  const dLambda = toRad(lng2 - lng1);
  const a = Math.sin(dPhi / 2) ** 2 + Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const AVG_NORMAL_PRICE = { food: 120.0, lodging: 350.0, play: 150.0, travel: 80.0 };

// LBS 平替加权排序，与 Python get_pingti_recommendations 一致
export function pingtiRecommendations(merchants, userLat, userLng, category, limit = 5) {
  const avgNormal = AVG_NORMAL_PRICE[category] || 100.0;
  const scored = [];
  for (const m of merchants) {
    const dist = haversineDistance(userLat, userLng, m.lat, m.lng);
    if (dist > 3000) continue;
    const price = m.price_level;
    const rating = m.rating;
    const sDist = 1 - dist / 3000;
    const sPrice = price < avgNormal ? (avgNormal - price) / avgNormal : 0;
    const sRating = rating >= 3 ? (rating - 3) / 2 : 0;
    const score = 0.4 * sDist + 0.4 * sPrice + 0.2 * sRating;
    const saved = Math.max(0, avgNormal - price);
    scored.push({
      merchant_id: m.id,
      name: m.name,
      distance_meters: Math.round(dist),
      price,
      rating,
      saved_amount: Math.round(saved * 100) / 100,
      saved_percentage: Math.round((saved / avgNormal) * 100) / 100,
      _score: score,
    });
  }
  scored.sort((a, b) => b._score - a._score);
  return scored.slice(0, limit).map(({ _score, ...rest }) => rest);
}

// 行后战报计算，与 Python get_plan_report 一致
export function buildReport(plan, budgets, expenses) {
  const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
  const totalLodgingB = sum(budgets, (b) => b.lodging_budget);
  const totalFoodB = sum(budgets, (b) => b.food_budget);
  const totalTravelB = sum(budgets, (b) => b.travel_budget);
  const totalPlayB = sum(budgets, (b) => b.play_budget);
  const totalReserveB = sum(budgets, (b) => b.reserve_budget);

  const spentLodging = sum(expenses.filter((e) => e.category === 'lodging'), (e) => e.amount);
  const spentFood = sum(expenses.filter((e) => e.category === 'food'), (e) => e.amount);
  const spentTravel = sum(expenses.filter((e) => e.category === 'travel'), (e) => e.amount);
  const spentPlay = sum(expenses.filter((e) => e.category === 'play'), (e) => e.amount);
  const spentOther = sum(expenses.filter((e) => e.category === 'other'), (e) => e.amount);

  const totalSpent = sum(expenses, (e) => e.amount);
  const totalBudget = plan.total_budget;
  const savedTotal = Math.max(0, totalBudget - totalSpent);
  const savingRatio = totalBudget > 0 ? savedTotal / totalBudget : 0;

  let smartScore = 80;
  if (savedTotal > 0) smartScore += Math.floor(savingRatio * 100);
  else if (totalBudget > 0) smartScore -= Math.floor((Math.abs(totalBudget - totalSpent) / totalBudget) * 100);
  smartScore = Math.max(50, Math.min(100, smartScore));

  let badge = '糊涂出游者';
  if (smartScore >= 95) badge = '神级省钱特工';
  else if (smartScore >= 85) badge = '平替挖掘大师';
  else if (smartScore >= 75) badge = '理性消费达人';

  return {
    plan_id: plan.id,
    total_budget: totalBudget,
    actual_spent: totalSpent,
    saved_total: savedTotal,
    saving_ratio: savingRatio,
    smart_score: smartScore,
    badge,
    category_breakdown: {
      lodging: { budget: totalLodgingB, spent: spentLodging },
      food: { budget: totalFoodB, spent: spentFood },
      travel: { budget: totalTravelB, spent: spentTravel },
      play: { budget: totalPlayB, spent: spentPlay },
      other: { budget: totalReserveB, spent: spentOther },
    },
  };
}
