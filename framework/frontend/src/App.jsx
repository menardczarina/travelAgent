import React, { useState, useEffect, useRef } from 'react';
import ResearchPlanner from './ResearchPlanner';
import MaterialsStudio from './MaterialsStudio';
import ProfileCenter, { loadProfile } from './ProfileCenter';
import DataBoard from './DataBoard';
import { QR_DATA_URI } from './qrData';

// 微信二维码图片（内联 data URI，供社交战报 Canvas 绘制，避免跨域污染画布）
let _qrImage = null;
function getQrImage() {
  if (!_qrImage) {
    _qrImage = new Image();
    _qrImage.src = QR_DATA_URI;
  }
  return _qrImage;
}

// ==========================================
// 默认静态 Mock 数据 (API未连接时的备用方案)
// ==========================================
const MOCK_DESTINATIONS = [
  { id: 1, name: "成都", province: "四川", city: "成都", lat: 30.6574, lng: 104.0658, avg_daily_cost: 150.0 },
  { id: 2, name: "井冈山", province: "江西", city: "井冈山", lat: 26.5730, lng: 114.1780, avg_daily_cost: 145.0 }
];

const MOCK_MERCHANTS = [
  // 成都
  { id: "cd1", destination_id: 1, name: "大慈寺背包客青年旅舍", category: "lodging", price_level: 68.0, address: "大慈寺旁", lat: 30.6550, lng: 104.0680, rating: 4.6, is_pingti: true, normal_name: "春熙路豪华五星级大酒店", normal_price: 450.0 },
  { id: "cd2", destination_id: 1, name: "奎星楼街老街坊抄手面馆", category: "food", price_level: 18.0, address: "奎星楼街老巷", lat: 30.6620, lng: 104.0580, rating: 4.8, is_pingti: true, normal_name: "景区网红高价大牌川菜馆", normal_price: 150.0 },
  { id: "cd3", destination_id: 1, name: "人民公园鹤鸣茶社体验", category: "play", price_level: 25.0, address: "人民公园内", lat: 30.6520, lng: 104.0530, rating: 4.7, is_pingti: true, normal_name: "网红高价剧场门票", normal_price: 180.0 },
  // 成都 · 研学物料
  { id: "cd4", destination_id: 1, name: "青神竹编材料包（竹丝/篾条/竹编底胚）", category: "material", price_level: 35.0, address: "青神国际竹艺城", lat: 30.6600, lng: 104.0640, rating: 4.9, is_pingti: false },
  { id: "cd5", destination_id: 1, name: "苗族蜡染材料包（蓝靛染料/蜂蜡/白坯布）", category: "material", price_level: 42.0, address: "青神非遗工坊", lat: 30.6590, lng: 104.0650, rating: 4.8, is_pingti: false },
  { id: "cd6", destination_id: 1, name: "植物扎染材料包（板蓝根染料/棉方巾）", category: "material", price_level: 26.0, address: "道明竹艺村", lat: 30.6610, lng: 104.0620, rating: 4.7, is_pingti: false },
  // 井冈山
  { id: "jgs1", destination_id: 2, name: "茨坪老街研学客栈", category: "lodging", price_level: 62.0, address: "茨坪老街", lat: 26.5720, lng: 114.1760, rating: 4.6, is_pingti: true, normal_name: "茨坪景区景观度假酒店", normal_price: 480.0 },
  { id: "jgs2", destination_id: 2, name: "神山村客家农家菜", category: "food", price_level: 25.0, address: "神山村", lat: 26.5810, lng: 114.1620, rating: 4.8, is_pingti: true, normal_name: "景区红色主题宴席餐厅", normal_price: 128.0 },
  { id: "jgs3", destination_id: 2, name: "井冈山红米饭南瓜汤（村民食堂）", category: "food", price_level: 15.0, address: "大井村", lat: 26.5760, lng: 114.1700, rating: 4.9, is_pingti: true, normal_name: "景区红色主题宴席餐厅", normal_price: 128.0 },
  // 井冈山 · 研学物料
  { id: "jgs4", destination_id: 2, name: "红军斗笠编织材料包（竹丝/篾条/斗笠胚）", category: "material", price_level: 35.0, address: "井冈山红色研学工坊", lat: 26.5740, lng: 114.1790, rating: 4.8, is_pingti: false },
  { id: "jgs5", destination_id: 2, name: "红色研学任务卡与讲解词手册套装", category: "material", price_level: 42.0, address: "茨坪红色研学服务中心", lat: 26.5750, lng: 114.1770, rating: 4.7, is_pingti: false },
  { id: "jgs6", destination_id: 2, name: "井冈山红色文创拓印材料包（宣纸/拓板/颜料）", category: "material", price_level: 26.0, address: "井冈山革命博物馆文创部", lat: 26.5710, lng: 114.1810, rating: 4.6, is_pingti: false }
];

const CATEGORY_LABELS = { food: "餐饮", lodging: "住宿", play: "游玩", travel: "交通", material: "研学物料" };

const STUDY_CATEGORY_ICON = {
  transport: "🚌", lodging: "🏠", food: "🍔", course: "🏫",
  materials: "🎋", mentor: "🧑‍🏫", insurance: "🛡️", reserve: "🧰",
};

const CATEGORY_SHORT = {
  lodging: "住", food: "食", travel: "行", play: "游", other: "备",
  transport: "行", course: "课", materials: "料", mentor: "师", insurance: "险", reserve: "备",
};

export default function App() {
  // ==========================================
  // 系统基本状态
  // ==========================================
  const [userId, setUserId] = useState("user-z-xiaomeng");
  const [profile, setProfile] = useState(loadProfile);
  const [userName, setUserName] = useState(profile.name || "晓萌");
  const [activeTab, setActiveTab] = useState("research"); // research, materials, monitoring, report, database
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [backendStatus, setBackendStatus] = useState("连接中...");
  const [researchProject, setResearchProject] = useState(null);
  
  // ==========================================
  // Tab 1: 智算脑（行程规划）状态
  // ==========================================
  const [destination, setDestination] = useState("成都");
  const [totalBudget, setTotalBudget] = useState(1500);
  const [days, setDays] = useState(3);
  const [preference, setPreference] = useState("Budget"); // Budget, Comfort, Foodie, Active
  const [isGenerating, setIsGenerating] = useState(false);
  const [planGenerated, setPlanGenerated] = useState(false);
  
  // 生成后的行程详情
  const [currentPlan, setCurrentPlan] = useState(null);
  const [selectedDayItinerary, setSelectedDayItinerary] = useState(1);
  const [recommendedDestinations, setRecommendedDestinations] = useState([]);

  // ==========================================
  // Tab 2: 控钱闸（行中风控记账）状态
  // ==========================================
  const [expenses, setExpenses] = useState([]);
  const [newExpense, setNewExpense] = useState({ category: "food", amount: "", description: "" });

  // 记账明细：展开的分类、正在编辑的记账及表单
  const [expandedCategory, setExpandedCategory] = useState(null);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [editExpenseForm, setEditExpenseForm] = useState({ amount: "", description: "" });

  // 告警弹窗状态
  const [alertState, setAlertState] = useState({ visible: false, level: "", message: "", category: "" });
  
  // LBS定位及平替推荐
  const [userLocation, setUserLocation] = useState({ lat: 30.6574, lng: 104.0658 }); // 默认春熙路
  const [pingtiList, setPingtiList] = useState([]);
  const [lbsLoading, setLbsLoading] = useState(false);
  const [lbsCategory, setLbsCategory] = useState("food");

  // ==========================================
  // Tab 3: 炫数盘（复盘与战报）状态
  // ==========================================
  // 炫数盘双模式：finance = 研学费用复盘；data = 产业调研数据盘（学习资料）
  const [reportMode, setReportMode] = useState('data');
  const [reportData, setReportData] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const canvasRef = useRef(null);
  const [reportTheme, setReportTheme] = useState("cyberpunk"); // cyberpunk, traditional, minimalist

  // ==========================================
  // Tab 4: 目的地物价库状态
  // ==========================================
  const [dbSearchQuery, setDbSearchQuery] = useState("成都");
  const [dbResults, setDbResults] = useState([]);

  // ==========================================
  // API 连接探针与自动降级检查
  // ==========================================
  // 部署到 Cloudflare 后 API 与前端同域，使用相对路径；本地开发由 vite proxy 转发到 8000
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

  useEffect(() => {
    checkBackendConnection();
    // 服务重启后无需刷新页面即可恢复在线状态
    const timer = setInterval(checkBackendConnection, 15000);
    return () => clearInterval(timer);
  }, []);

  const checkBackendConnection = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api`);
      if (res.ok) {
        const data = await res.json();
        setIsBackendConnected(true);
        setBackendStatus(data.database_fallback || data.message || "已连接 API");
      } else {
        throw new Error("API not ok");
      }
    } catch (err) {
      setIsBackendConnected(false);
      setBackendStatus("本地离线模式(Mock)");
    }
  };

  // 监听预算和天数变化，自动拉取推荐目的地
  useEffect(() => {
    const fetchRecommendations = async () => {
      if (isBackendConnected) {
        try {
          const res = await fetch(`${API_BASE_URL}/api/v1/destinations/recommend?budget=${totalBudget}&days=${days}`);
          if (res.ok) {
            const data = await res.json();
            setRecommendedDestinations(data);
            return;
          }
        } catch (e) {
          console.error("Failed to fetch recommendations", e);
        }
      }
      // 离线模式降级兜底推荐
      const dailyBudget = totalBudget / days;
      const filtered = MOCK_DESTINATIONS.filter(d => d.avg_daily_cost <= dailyBudget);
      setRecommendedDestinations(filtered.length ? filtered : MOCK_DESTINATIONS.slice(0, 2));
    };

    fetchRecommendations();
  }, [totalBudget, days, isBackendConnected]);

  // 1. 创建/注册用户
  useEffect(() => {
    const initUser = async () => {
      if (!isBackendConnected) return;
      try {
        await fetch(`${API_BASE_URL}/api/v1/users`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nickname: userName })
        });
      } catch (e) {
        console.error("Failed to register user to backend", e);
      }
    };
    initUser();
  }, [isBackendConnected, userName]);

  // 2. 生成行程计划
  const handleGeneratePlan = async () => {
    setIsGenerating(true);
    setPlanGenerated(false);

    if (isBackendConnected) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/plans/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: userId,
            destination_name: destination,
            total_budget: Number(totalBudget),
            days: Number(days),
            preference: preference
          })
        });
        if (res.ok) {
          const data = await res.json();
          setCurrentPlan(data);
          setPlanGenerated(true);
          setExpenses([]); // 重置记账流水
          setSelectedDayItinerary(1);
          // 切换到行中看板
          setTimeout(() => setActiveTab("monitoring"), 1200);
        } else {
          throw new Error("Generation failed");
        }
      } catch (e) {
        console.error("API Generation error, falling back to mock", e);
        runMockGeneration();
      }
    } else {
      setTimeout(() => {
        runMockGeneration();
      }, 1500);
    }
  };

  const runMockGeneration = () => {
    // 模拟前端预算拆分计算 (同后端逻辑)
    const ALLOCATION_MATRIX = {
      "Budget": { lodging: 0.30, food: 0.25, travel: 0.25, play: 0.15, reserve: 0.05 },
      "Comfort": { lodging: 0.45, food: 0.20, travel: 0.15, play: 0.15, reserve: 0.05 },
      "Foodie": { lodging: 0.25, food: 0.40, travel: 0.15, play: 0.15, reserve: 0.05 },
      "Active": { lodging: 0.25, food: 0.20, travel: 0.20, play: 0.30, reserve: 0.05 }
    };
    const ratios = ALLOCATION_MATRIX[preference] || ALLOCATION_MATRIX["Budget"];
    const dailyTotal = Number(totalBudget) / Number(days);

    const dailyBudgets = [];
    for (let d = 1; d <= days; d++) {
      dailyBudgets.push({
        day_number: d,
        lodging_budget: Math.round(dailyTotal * ratios.lodging * 100) / 100,
        food_budget: Math.round(dailyTotal * ratios.food * 100) / 100,
        travel_budget: Math.round(dailyTotal * ratios.travel * 100) / 100,
        play_budget: Math.round(dailyTotal * ratios.play * 100) / 100,
        reserve_budget: Math.round(dailyTotal * ratios.reserve * 100) / 100
      });
    }

    // 构造模拟行程节点
    const attractions = ["大熊猫基地", "武侯祠锦里", "宽窄巷子", "都江堰", "人民公园鹤鸣茶社", "太古里地标"];
    const foods = ["特色担担面", "市井串串香", "老牌豆花饭", "地道红油抄手", "地道老火锅"];
    const itinerary = [];

    for (let d = 1; d <= days; d++) {
      itinerary.push({
        day_number: d,
        activities: [
          { time: "09:30", title: attractions[d % attractions.length], estimated_cost: Math.round(dailyBudgets[0].play_budget * 0.6), description: "打卡经典地方景区，体验风土人情。" },
          { time: "12:00", title: foods[d % foods.length], estimated_cost: Math.round(dailyBudgets[0].food_budget * 0.4), description: "打卡老巷子里本地人才知道的平价美食。" },
          { time: "15:00", title: "小众免费历史街区", estimated_cost: 0, description: "探寻古老街巷，漫步避开人群溢价。" },
          { time: "18:30", title: "夜景市井火锅", estimated_cost: Math.round(dailyBudgets[0].food_budget * 0.6), description: "晚餐享受地道市井美食，严选不收取景区服务费的优质门店。" }
        ]
      });
    }

    const mockPlan = {
      plan_id: "mock-plan-" + Date.now(),
      destination: destination,
      total_budget: Number(totalBudget),
      daily_budgets: dailyBudgets,
      itinerary: itinerary
    };

    setCurrentPlan(mockPlan);
    setExpenses([]);
    setIsGenerating(false);
    setPlanGenerated(true);
    setSelectedDayItinerary(1);
    setTimeout(() => setActiveTab("monitoring"), 1000);
  };

  // 3. 提交记账支出并进行风控
  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!newExpense.amount || isNaN(newExpense.amount)) return;
    
    const amountNum = Number(newExpense.amount);

    if (researchProject) {
      runStudyAddExpense(amountNum);
      setNewExpense({ ...newExpense, amount: "", description: "" });
      return;
    }

    if (isBackendConnected && currentPlan) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/expenses`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            plan_id: currentPlan.plan_id,
            day_number: 1, // 模拟以第一天为基准
            category: newExpense.category,
            amount: amountNum,
            description: newExpense.description || `${newExpense.category} 支出`
          })
        });
        if (res.ok) {
          const data = await res.json();
          // 更新本地流水列表
          const updated = [...expenses, {
            id: data.expense_id,
            category: newExpense.category,
            amount: amountNum,
            description: newExpense.description || `${newExpense.category} 支出`
          }];
          setExpenses(updated);
          
          // 判定风控弹窗
          if (data.alert_triggered) {
            setAlertState({
              visible: true,
              level: data.alert_level,
              message: data.alert_message,
              category: newExpense.category
            });
            // 自动检索平替
            setLbsCategory(newExpense.category);
            fetchLbsPingti(newExpense.category);
          }
        }
      } catch (err) {
        console.error("Add expense API error, fallback to mock", err);
        runMockAddExpense(amountNum);
      }
    } else {
      runMockAddExpense(amountNum);
    }

    setNewExpense({ category: "food", amount: "", description: "" });
  };

  const runMockAddExpense = (amountNum) => {
    const newId = "mock-exp-" + Date.now();
    const newObj = {
      id: newId,
      category: newExpense.category,
      amount: amountNum,
      description: newExpense.description || `${newExpense.category} 支出`
    };
    const updated = [...expenses, newObj];
    setExpenses(updated);

    // 计算当前项的总支出
    const currentCategorySpent = updated
      .filter(item => item.category === newExpense.category)
      .reduce((sum, item) => sum + item.amount, 0);

    // 获取预算值
    const dayBudget = currentPlan?.daily_budgets[0];
    let budgetLimit = 100;
    if (dayBudget) {
      if (newExpense.category === "food") budgetLimit = dayBudget.food_budget;
      else if (newExpense.category === "lodging") budgetLimit = dayBudget.lodging_budget;
      else if (newExpense.category === "travel") budgetLimit = dayBudget.travel_budget;
      else if (newExpense.category === "play") budgetLimit = dayBudget.play_budget;
      else budgetLimit = dayBudget.reserve_budget;
    }

    const ratio = currentCategorySpent / budgetLimit;
    if (ratio >= 1.0) {
      setAlertState({
        visible: true,
        level: "red",
        message: `您的【${newExpense.category}】预算已超支！已开启红色熔断，系统已自动限制高额推荐并全力搜索平替商户。`,
        category: newExpense.category
      });
      setLbsCategory(newExpense.category);
      fetchLbsPingti(newExpense.category);
    } else if (ratio >= 0.8) {
      setAlertState({
        visible: true,
        level: "yellow",
        message: `注意！您的【${newExpense.category}】预算消耗已达 ${Math.round(ratio*100)}%！建议点击下方卡片开启平替模式。`,
        category: newExpense.category
      });
      setLbsCategory(newExpense.category);
      fetchLbsPingti(newExpense.category);
    }
  };

  const runStudyAddExpense = (amountNum) => {
    const cat = researchProject.budget.items.find((i) => i.key === newExpense.category);
    if (!cat) return;
    const updated = [
      ...expenses,
      {
        id: "study-exp-" + Date.now(),
        category: cat.key,
        amount: amountNum,
        description: newExpense.description || `${cat.label} 支出`,
      },
    ];
    setExpenses(updated);

    const spent = updated.filter((e) => e.category === cat.key).reduce((s, e) => s + e.amount, 0);
    const ratio = spent / cat.amount;
    if (ratio >= 1.0) {
      setAlertState({
        visible: true,
        level: "red",
        message: `您的【${cat.label}】预算已超支！已花 ¥${spent.toFixed(0)} / 预算 ¥${cat.amount.toFixed(0)}，建议到「物价库」对比平价物料或调整方案。`,
        category: cat.key,
      });
    } else if (ratio >= 0.8) {
      setAlertState({
        visible: true,
        level: "yellow",
        message: `注意！您的【${cat.label}】预算已使用 ${Math.round(ratio * 100)}%（¥${spent.toFixed(0)} / ¥${cat.amount.toFixed(0)}），请留意后续支出。`,
        category: cat.key,
      });
    }
  };

  // 3.1 撤回一笔记账（记错时可撤销，同步后端/本地数据层）
  const handleDeleteExpense = async (id) => {
    if (!String(id).startsWith("mock-") && !String(id).startsWith("study-")) {
      try {
        await fetch(`${API_BASE_URL}/api/v1/expenses/${encodeURIComponent(id)}`, { method: "DELETE" });
      } catch (err) {
        console.warn("撤回记账同步失败，仅更新本地视图", err);
      }
    }
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    if (editingExpenseId === id) setEditingExpenseId(null);
  };

  // 3.2 保存单笔记账修改（金额 / 备注）
  const handleSaveExpense = async (id) => {
    const amount = Number(editExpenseForm.amount);
    if (editExpenseForm.amount === "" || isNaN(amount) || amount < 0) return;
    const description = editExpenseForm.description;
    if (!String(id).startsWith("mock-") && !String(id).startsWith("study-")) {
      try {
        await fetch(`${API_BASE_URL}/api/v1/expenses/${encodeURIComponent(id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount, description }),
        });
      } catch (err) {
        console.warn("修改记账同步失败，仅更新本地视图", err);
      }
    }
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, amount, description } : e)));
    setEditingExpenseId(null);
  };

  // 3.3 进入编辑态
  const startEditExpense = (exp) => {
    setEditingExpenseId(exp.id);
    setEditExpenseForm({ amount: String(exp.amount), description: exp.description || "" });
  };

  // 4. LBS 平替推荐获取
  const fetchLbsPingti = async (cat) => {
    setLbsLoading(true);
    if (isBackendConnected) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/merchants/pingti?lat=${userLocation.lat}&lng=${userLocation.lng}&category=${cat}`);
        if (res.ok) {
          const data = await res.json();
          setPingtiList(data.pingti_list);
        }
      } catch (e) {
        console.error("LBS API failed, fallback to mock", e);
        runMockLbs(cat);
      }
    } else {
      setTimeout(() => {
        runMockLbs(cat);
      }, 500);
    }
  };

  const runMockLbs = (cat) => {
    // 筛选目的地ID。若选成都，ID为1；若井冈山，ID为2。
    const destId = destination === "井冈山" ? 2 : 1;
    const filtered = MOCK_MERCHANTS.filter(m => m.destination_id === destId && m.category === cat);
    
    // 计算假距离得分并排序
    const list = filtered.map(m => {
      // 模拟 100 - 2500m 之间的距离
      const dist = Math.floor(Math.random() * 2000) + 100;
      const saved = (m.normal_price || 100) - m.price_level;
      return {
        merchant_id: m.id,
        name: m.name,
        distance_meters: dist,
        price: m.price_level,
        rating: m.rating,
        saved_amount: saved,
        saved_percentage: saved / (m.normal_price || 100)
      };
    });
    setPingtiList(list);
    setLbsLoading(false);
  };

  // 5. 炫数盘财务复盘报告获取
  useEffect(() => {
    if (activeTab !== "report") return;
    if (researchProject) {
      buildStudyReport();
    } else if (currentPlan) {
      fetchReport();
    }
  }, [activeTab, expenses, researchProject]);

  const buildStudyReport = () => {
    const items = researchProject.budget.items;
    const spentBy = (key) => expenses.filter((e) => e.category === key).reduce((s, e) => s + e.amount, 0);
    const actual_spent = expenses.reduce((s, e) => s + e.amount, 0);
    const total_budget = researchProject.budget.total_budget;
    const saved_total = Math.max(0, total_budget - actual_spent);
    const saving_ratio = total_budget > 0 ? saved_total / total_budget : 0;

    let smart_score = 80;
    if (actual_spent <= total_budget) {
      smart_score += Math.round(saving_ratio * 100);
    } else {
      smart_score -= Math.round((actual_spent - total_budget) / total_budget * 100);
    }
    smart_score = Math.max(50, Math.min(100, smart_score));

    let badge = "理性消费达人";
    if (smart_score >= 95) badge = "神级省钱特工";
    else if (smart_score >= 85) badge = "平替挖掘大师";
    else if (smart_score >= 75) badge = "理性消费达人";
    else badge = "糊涂出游者";

    const category_breakdown = {};
    items.forEach((it) => {
      category_breakdown[it.key] = { budget: it.amount, spent: spentBy(it.key) };
    });

    setReportData({
      plan_id: researchProject.project_id,
      total_budget,
      actual_spent,
      saved_total,
      saving_ratio,
      smart_score,
      badge,
      category_breakdown,
    });
  };

  const fetchReport = async () => {
    if (isBackendConnected) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/plans/${currentPlan.plan_id}/report`);
        if (res.ok) {
          const data = await res.json();
          setReportData(data);
        }
      } catch (e) {
        runMockReport();
      }
    } else {
      runMockReport();
    }
  };

  const runMockReport = () => {
    if (!currentPlan) return;
    const daily = currentPlan.daily_budgets;
    const daysCount = daily.length;
    
    const total_lodging = daily.reduce((sum, d) => sum + d.lodging_budget, 0);
    const total_food = daily.reduce((sum, d) => sum + d.food_budget, 0);
    const total_travel = daily.reduce((sum, d) => sum + d.travel_budget, 0);
    const total_play = daily.reduce((sum, d) => sum + d.play_budget, 0);
    const total_reserve = daily.reduce((sum, d) => sum + d.reserve_budget, 0);

    const spent_lodging = expenses.filter(e => e.category === "lodging").reduce((s, e) => s + e.amount, 0);
    const spent_food = expenses.filter(e => e.category === "food").reduce((s, e) => s + e.amount, 0);
    const spent_travel = expenses.filter(e => e.category === "travel").reduce((s, e) => s + e.amount, 0);
    const spent_play = expenses.filter(e => e.category === "play").reduce((s, e) => s + e.amount, 0);
    const spent_other = expenses.filter(e => e.category === "other").reduce((s, e) => s + e.amount, 0);

    const actual_spent = spent_lodging + spent_food + spent_travel + spent_play + spent_other;
    const total_budget_limit = currentPlan.total_budget;
    const saved_total = Math.max(0, total_budget_limit - actual_spent);
    const saving_ratio = saved_total / total_budget_limit;

    let smart_score = 80;
    if (saved_total > 0) {
      smart_score += Math.round(saving_ratio * 100);
    } else {
      smart_score -= Math.round(Math.abs(total_budget_limit - actual_spent) / total_budget_limit * 100);
    }
    smart_score = Math.max(50, Math.min(100, smart_score));

    let badge = "理性消费达人";
    if (smart_score >= 95) badge = "神级省钱特工";
    else if (smart_score >= 85) badge = "平替挖掘大师";
    else if (smart_score >= 75) badge = "理性消费达人";
    else badge = "糊涂出游者";

    setReportData({
      plan_id: currentPlan.plan_id,
      total_budget: total_budget_limit,
      actual_spent: actual_spent,
      saved_total: saved_total,
      saving_ratio: saving_ratio,
      smart_score: smart_score,
      badge: badge,
      category_breakdown: {
        lodging: { budget: total_lodging, spent: spent_lodging },
        food: { budget: total_food, spent: spent_food },
        travel: { budget: total_travel, spent: spent_travel },
        play: { budget: total_play, spent: spent_play },
        other: { budget: total_reserve, spent: spent_other }
      }
    });
  };

  // ==========================================
  // H5 Canvas 社交战报生成绘制逻辑
  // ==========================================
  const drawShareReport = () => {
    setShowShareModal(true);
    // 等待 React 完成 Modal 的 DOM 渲染后进行 Canvas 绘制
    setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      
      const score = reportData?.smart_score || 85;
      const badge = reportData?.badge || "平替挖掘大师";
      const actual = reportData?.actual_spent || 1120;
      const budget = reportData?.total_budget || 1200;
      const saved = reportData?.saved_total || 80;
      
      // 清理背景
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // 根据风格渲染背景
      if (reportTheme === "cyberpunk") {
        // 竹韵墨金 (墨绿金线风格)
        ctx.fillStyle = "#102A20";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // 绘制霓虹边框
        ctx.strokeStyle = "#E6C87A";
        ctx.lineWidth = 6;
        ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
        
        ctx.strokeStyle = "#C9DAC6";
        ctx.lineWidth = 2;
        ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

        // 顶栏标识
        ctx.fillStyle = "#E6C87A";
        ctx.fillRect(30, 30, 240, 26);
        ctx.fillStyle = "#102A20";
        ctx.font = "bold 12px Songti SC, SimSun, serif";
        ctx.fillText(" TRAVELAGENT | 聪明旅行家", 40, 48);

        // 标题
        ctx.fillStyle = "#F2ECD9";
        ctx.font = "bold 20px Songti SC, SimSun, serif";
        ctx.fillText(`${userName} 的 ${researchProject?.destination || destination} 战报`, 30, 95);

        // 聪明值表盘
        ctx.beginPath();
        ctx.arc(175, 180, 50, 0, 2 * Math.PI);
        ctx.strokeStyle = "rgba(230,200,122,0.10)";
        ctx.lineWidth = 8;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(175, 180, 50, -0.5 * Math.PI, (2 * (score / 100) - 0.5) * Math.PI);
        ctx.strokeStyle = "#C9DAC6";
        ctx.lineWidth = 8;
        ctx.stroke();

        ctx.fillStyle = "#C9DAC6";
        ctx.font = "bold 28px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText(score.toString(), 175, 182);
        ctx.fillStyle = "#A8BFAE";
        ctx.font = "10px Songti SC, SimSun, serif";
        ctx.fillText("聪明分值", 175, 202);
        ctx.textAlign = "left"; // 还原对齐方式

        // 勋章徽章
        ctx.fillStyle = "rgba(230, 200, 122, 0.16)";
        ctx.fillRect(100, 250, 150, 30);
        ctx.strokeStyle = "#E6C87A";
        ctx.strokeRect(100, 250, 150, 30);
        ctx.fillStyle = "#E6C87A";
        ctx.font = "bold 13px Songti SC, SimSun, serif";
        ctx.fillText(badge, 140, 270);

        // 财务详情
        ctx.fillStyle = "#F2ECD9";
        ctx.font = "14px Songti SC, SimSun, serif";
        ctx.fillText(`计划预算: ¥${budget}`, 50, 320);
        ctx.fillText(`实际开销: ¥${actual}`, 50, 350);
        
        ctx.fillStyle = "#8FC3A3";
        ctx.font = "bold 16px Songti SC, SimSun, serif";
        ctx.fillText(`成功省下: ¥${saved}`, 50, 390);

        // 二维码区域（真实微信二维码）
        ctx.fillStyle = "#F6F3E7";
        ctx.fillRect(228, 296, 104, 104);
        const qr = getQrImage();
        const paintQr = () => {
          try { ctx.drawImage(qr, 232, 300, 96, 96); } catch (err) { /* 图片未就绪时忽略 */ }
        };
        if (qr.complete && qr.naturalWidth) paintQr();
        else qr.addEventListener("load", paintQr, { once: true });
        ctx.fillStyle = "#A8BFAE";
        ctx.font = "9px Songti SC, SimSun, serif";
        ctx.fillText("扫码测测你的省钱指数", 222, 418);
      } else if (reportTheme === "minimalist") {
        // 极简财务
        ctx.fillStyle = "#F6F3E7";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.strokeStyle = "#E3DCC6";
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

        ctx.fillStyle = "#243B30";
        ctx.font = "bold 18px Songti SC, SimSun, serif";
        ctx.fillText(`- ${userName} 的旅行复盘 -`, 40, 70);

        ctx.font = "bold 26px Georgia, serif";
        ctx.fillText(`性价比评分: ${score} 分`, 40, 120);
        
        ctx.font = "14px Songti SC, SimSun, serif";
        ctx.fillText(`总预算限额: ¥${budget}`, 40, 170);
        ctx.fillText(`实际出游花费: ¥${actual}`, 40, 200);
        ctx.fillText(`省钱差值: ¥${saved}`, 40, 230);

        ctx.fillStyle = "#E3DCC6";
        ctx.fillRect(40, 270, 270, 2);

        ctx.fillStyle = "#243B30";
        ctx.font = "bold 16px Songti SC, SimSun, serif";
        ctx.fillText(`荣获勋章: ${badge}`, 40, 310);
        ctx.font = "italic 12px Songti SC, SimSun, serif";
        ctx.fillStyle = "#6C7F73";
        ctx.fillText("极简视角，让每一笔旅游支出合理透明。", 40, 350);
      } else {
        // 复古国潮
        ctx.fillStyle = "#5A2A22";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // 绘制金色边框
        ctx.strokeStyle = "#C9A24B";
        ctx.lineWidth = 6;
        ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

        ctx.fillStyle = "#F6F0DC";
        ctx.font = "bold 20px Songti SC, SimSun, serif";
        ctx.fillText(`🏯 ${userName} · ${researchProject?.destination || destination}之行 🏯`, 30, 75);

        ctx.font = "bold 28px Georgia, serif";
        ctx.fillStyle = "#E6C87A";
        ctx.fillText(`聪明指数: ${score}`, 40, 130);
        
        ctx.fillStyle = "#F6F0DC";
        ctx.font = "14px Songti SC, SimSun, serif";
        ctx.fillText(`出行预算: ¥${budget}`, 40, 185);
        ctx.fillText(`实际耗资: ¥${actual}`, 40, 215);
        ctx.fillText(`总计节余: ¥${saved}`, 40, 245);

        ctx.fillStyle = "#C9A24B";
        ctx.fillRect(40, 280, 270, 2);

        ctx.fillStyle = "#F6F0DC";
        ctx.font = "bold 16px Songti SC, SimSun, serif";
        ctx.fillText(`敕封勋章: ${badge}`, 40, 320);
        ctx.font = "italic 12px Songti SC, SimSun, serif";
        ctx.fillStyle = "#D8A28F";
        ctx.fillText("国潮特色，反向消费，精打细算！", 40, 360);
      }
    }, 100);
  };

  // ==========================================
  // 物价数据库本地查阅逻辑
  // ==========================================
  const handleDbSearch = (e) => {
    e?.preventDefault();
    const filtered = MOCK_MERCHANTS.filter(m => {
      const destName = destination || "成都";
      const destId = destName === "井冈山" ? 2 : 1;
      return m.destination_id === destId && m.name.includes(dbSearchQuery);
    });
    setDbResults(filtered.length ? filtered : MOCK_MERCHANTS.filter(m => m.destination_id === (destination === "井冈山" ? 2 : 1)));
  };

  useEffect(() => {
    handleDbSearch();
  }, [destination, activeTab]);

  // 生成研学方案后，记账分类默认切换到研学预算科目
  useEffect(() => {
    if (!researchProject) return;
    const keys = researchProject.budget.items.map((i) => i.key);
    setNewExpense((prev) => (keys.includes(prev.category) ? prev : { ...prev, category: keys[0] }));
  }, [researchProject]);

  const budgetCategories = researchProject
    ? researchProject.budget.items.map((it) => ({
        key: it.key,
        name: `${STUDY_CATEGORY_ICON[it.key] || "•"} ${it.label}`,
        budget: it.amount,
      }))
    : currentPlan
      ? [
          { key: "food", name: "🍔 餐饮美食", budget: currentPlan.daily_budgets.reduce((s, d) => s + d.food_budget, 0) },
          { key: "lodging", name: "🏠 住宿酒店", budget: currentPlan.daily_budgets.reduce((s, d) => s + d.lodging_budget, 0) },
          { key: "travel", name: "🚌 行程交通", budget: currentPlan.daily_budgets.reduce((s, d) => s + d.travel_budget, 0) },
          { key: "play", name: "🎟️ 门票游玩", budget: currentPlan.daily_budgets.reduce((s, d) => s + d.play_budget, 0) },
          { key: "other", name: "🧰 备用金", budget: currentPlan.daily_budgets.reduce((s, d) => s + d.reserve_budget, 0) },
        ]
      : [];

  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <>
      <div className="ambient-bg">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
      </div>

      {/* 手机外壳容器 */}
      <div className="phone-wrapper">
        <div className="phone-island"></div>
        <div className="phone-screen">
          
          {/* 状态栏 */}
          <div className="status-bar">
            <span>21:45</span>
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
              <span>5G</span>
              <div style={{ width: '15px', height: '8px', border: '1px solid rgba(230,200,122,0.45)', borderRadius: '2px', padding: '1px' }}>
                <div style={{ width: '100%', height: '100%', backgroundColor: 'rgba(230,200,122,0.78)' }}></div>
              </div>
            </div>
          </div>
          
          {/* App 头部 */}
          <div className="app-header">
            <div className="app-title">
              <span>🎋</span> TravelAgent
            </div>
            <div className="db-status">
              <span className={`status-dot ${isBackendConnected ? 'active' : ''}`} style={{ backgroundColor: isBackendConnected ? 'var(--color-green)' : 'var(--color-yellow)' }}></span>
              <span>{backendStatus}</span>
            </div>
          </div>

          {/* 核心视口滚动区域 */}
          <div className="app-content">

            {/* TAB: 研学策划 */}
            {activeTab === "research" && (
              <ResearchPlanner
                apiBase={API_BASE_URL}
                project={researchProject}
                onProjectChange={setResearchProject}
                onOpenMaterials={() => setActiveTab("materials")}
              />
            )}

            {/* TAB: 物料工坊 */}
            {activeTab === "materials" && (
              <MaterialsStudio
                apiBase={API_BASE_URL}
                project={researchProject}
                onBackToResearch={() => setActiveTab("research")}
              />
            )}

            {/* TAB 1: 智算脑（行前规划） */}
            {activeTab === "planning" && (
              <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="glass-card">
                  <h3 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '12px', background: 'var(--primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    行前预算与行程智算
                  </h3>
                  
                  <div className="form-group">
                    <label className="form-label">目的地</label>
                    <select className="form-input" value={destination} onChange={(e) => setDestination(e.target.value)}>
                      <option value="成都">成都 (非遗研学首期试点)</option>
                      <option value="井冈山">井冈山 (红色研学试点)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">出行天数</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <button className="tag-btn" style={{ padding: '6px 14px', fontSize: '14px' }} onClick={() => setDays(Math.max(1, days-1))}>-</button>
                      <span style={{ fontSize: '14px', fontWeight: '600' }}>{days} 天</span>
                      <button className="tag-btn" style={{ padding: '6px 14px', fontSize: '14px' }} onClick={() => setDays(Math.min(10, days+1))}>+</button>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">总预算 (元)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={totalBudget} 
                      onChange={(e) => setTotalBudget(Number(e.target.value))} 
                    />
                    {totalBudget / days < 120 && (
                      <span style={{ fontSize: '10px', color: 'var(--color-yellow)', marginTop: '4px' }}>
                        ⚠️ 平均每天预算偏低，将开启极限穷游配置
                      </span>
                    )}
                    {recommendedDestinations.length > 0 && (
                      <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '11px', color: 'rgba(242,236,217,0.68)' }}>💡 该预算推荐去处（点击快速切换）：</span>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '2px' }}>
                          {recommendedDestinations.map(d => (
                            <button
                              key={d.id || d.name}
                              onClick={() => setDestination(d.name)}
                              className={`tag-btn ${destination === d.name ? 'active' : ''}`}
                              style={{ 
                                padding: '3px 8px', 
                                fontSize: '11px', 
                                minWidth: 'auto',
                                borderRadius: '6px',
                                border: destination === d.name ? '1px solid var(--primary)' : '1px solid rgba(230,200,122,0.22)'
                              }}
                            >
                              {d.name} (日均¥{d.avg_daily_cost})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label">旅行偏好</label>
                    <div className="tag-container">
                      {[
                        { key: "Budget", name: "极致穷游" },
                        { key: "Comfort", name: "舒适出行" },
                        { key: "Foodie", name: "美食饕餮" },
                        { key: "Active", name: "特种兵游" }
                      ].map(p => (
                        <button 
                          key={p.key} 
                          className={`tag-btn ${preference === p.key ? 'active' : ''}`}
                          onClick={() => setPreference(p.key)}
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button className="btn-primary" style={{ marginTop: '12px' }} onClick={handleGeneratePlan} disabled={isGenerating}>
                    {isGenerating ? "AI 正在生成精算方案..." : "一键 AI 智算行程"}
                  </button>
                </div>

                {/* 行程生成结果展示 */}
                {planGenerated && currentPlan && (
                  <div className="glass-card animate-fade-in" style={{ borderColor: 'var(--primary)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <h4 style={{ fontSize: '14px', fontWeight: '700' }}>🗺️ 智能精算路线图</h4>
                      <span style={{ fontSize: '10px', backgroundColor: 'rgba(230,200,122,0.10)', color: 'var(--primary)', padding: '2px 8px', borderRadius: '10px' }}>
                        可行评级: 高
                      </span>
                    </div>

                    {/* 每日预算自动拆分可视化 */}
                    <div style={{ fontSize: '11px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '10px', backgroundColor: 'rgba(230,200,122,0.05)', borderRadius: '8px', marginBottom: '12px' }}>
                      <div>🏠 住宿日预算: ¥{currentPlan.daily_budgets[0].lodging_budget}</div>
                      <div>🍔 美食日预算: ¥{currentPlan.daily_budgets[0].food_budget}</div>
                      <div>🚌 交通日预算: ¥{currentPlan.daily_budgets[0].travel_budget}</div>
                      <div>🎟️ 门票日预算: ¥{currentPlan.daily_budgets[0].play_budget}</div>
                    </div>

                    {/* 每日 Tab */}
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', overflowX: 'auto' }}>
                      {currentPlan.itinerary.map(item => (
                        <button 
                          key={item.day_number}
                          className={`tag-btn ${selectedDayItinerary === item.day_number ? 'active' : ''}`}
                          onClick={() => setSelectedDayItinerary(item.day_number)}
                        >
                          Day {item.day_number}
                        </button>
                      ))}
                    </div>

                    {/* 行程节点 */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {currentPlan.itinerary
                        .find(item => item.day_number === selectedDayItinerary)
                        ?.activities.map((act, index) => (
                          <div key={index} style={{ display: 'flex', gap: '10px', position: 'relative' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                              <div style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--secondary)' }}>{act.time}</div>
                              <div style={{ width: '2px', flex: 1, backgroundColor: 'rgba(230,200,122,0.22)', margin: '4px 0' }}></div>
                            </div>
                            <div style={{ flex: 1, padding: '8px', backgroundColor: 'rgba(230,200,122,0.06)', borderRadius: '6px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '600' }}>
                                <span>{act.title}</span>
                                <span style={{ color: 'var(--color-yellow)' }}>¥{act.estimated_cost}</span>
                              </div>
                              <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>{act.description}</p>
                              {act.purchase_url && (
                                <a 
                                  href={act.purchase_url} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  style={{ 
                                    display: 'inline-flex', 
                                    alignItems: 'center', 
                                    gap: '4px',
                                    fontSize: '9px', 
                                    color: 'var(--secondary)', 
                                    marginTop: '6px',
                                    textDecoration: 'none',
                                    backgroundColor: 'rgba(201, 218, 198, 0.10)',
                                    padding: '2px 8px',
                                    borderRadius: '10px',
                                    border: '1px solid rgba(201, 218, 198, 0.22)'
                                  }}
                                >
                                  🔗 预订购买直达
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: 控钱闸（行中风控及平替） */}
            {activeTab === "monitoring" && (
              <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {!currentPlan && !researchProject ? (
                  <div className="glass-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <div style={{ fontSize: '40px', marginBottom: '10px' }}>📭</div>
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>暂无进行中的方案。请先去「研学策划」生成一个研学方案！</p>
                  </div>
                ) : (
                  <>
                    {/* 实时分类预算条 */}
                    <div className="glass-card">
                      <h3 style={{ fontSize: '14px', fontWeight: '700' }}>📊 行中预算实时控闸</h3>
                      <p style={{ fontSize: '10px', color: 'var(--text-muted)', margin: '4px 0 12px' }}>
                        {researchProject
                          ? `${researchProject.destination} · ${researchProject.major} · ${researchProject.days} 天研学`
                          : `${destination} 行程`}
                      </p>
                      <p style={{ fontSize: '10px', color: 'var(--secondary)', margin: '-6px 0 12px' }}>
                        点击任一分类可查看每一笔明细，并可修改金额或撤回记错的账
                      </p>

                      {researchProject && (
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                          <div style={{ flex: 1, padding: '8px', borderRadius: '10px', background: 'rgba(230,200,122,0.12)', textAlign: 'center' }}>
                            <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>团队总预算</div>
                            <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--primary)' }}>¥{researchProject.budget.total_budget.toFixed(0)}</div>
                          </div>
                          <div style={{ flex: 1, padding: '8px', borderRadius: '10px', background: 'rgba(201,218,198,0.12)', textAlign: 'center' }}>
                            <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>已记账</div>
                            <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--secondary)' }}>¥{totalSpent.toFixed(0)}</div>
                          </div>
                          <div style={{ flex: 1, padding: '8px', borderRadius: '10px', background: 'rgba(230,200,122,0.08)', textAlign: 'center' }}>
                            <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>结余</div>
                            <div style={{ fontSize: '14px', fontWeight: '700', color: totalSpent > researchProject.budget.total_budget ? 'var(--color-red)' : 'var(--color-green)' }}>
                              ¥{(researchProject.budget.total_budget - totalSpent).toFixed(0)}
                            </div>
                          </div>
                        </div>
                      )}

                      {budgetCategories.map(cat => {
                        const catExpenses = expenses.filter(e => e.category === cat.key);
                        const spent = catExpenses.reduce((sum, e) => sum + e.amount, 0);
                        const ratio = cat.budget > 0 ? Math.min(1.0, spent / cat.budget) : 0;
                        let barColor = "var(--secondary)";
                        if (ratio >= 1.0) barColor = "var(--color-red)";
                        else if (ratio >= 0.8) barColor = "var(--color-yellow)";
                        const isOpen = expandedCategory === cat.key;

                        return (
                          <div key={cat.key} style={{ marginBottom: '12px' }}>
                            <div
                              onClick={() => setExpandedCategory(isOpen ? null : cat.key)}
                              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', cursor: 'pointer', padding: '2px 0' }}
                            >
                              <span>
                                {cat.name}
                                <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginLeft: '6px' }}>
                                  {catExpenses.length ? `${catExpenses.length} 笔 ${isOpen ? '▴' : '▾'}` : ''}
                                </span>
                              </span>
                              <span style={{ fontWeight: '500' }}>¥{spent.toFixed(0)} / ¥{cat.budget.toFixed(0)}</span>
                            </div>
                            <div className="progress-bar-container">
                              <div className="progress-bar-fill" style={{ width: `${ratio * 100}%`, backgroundColor: barColor }}></div>
                            </div>

                            {/* 展开后逐笔显示该分类的记账明细，支持修改与撤回 */}
                            {isOpen && (
                              <div style={{ marginTop: '8px', padding: '8px', borderRadius: '8px', background: 'rgba(230,200,122,0.06)', border: '1px solid var(--border)' }}>
                                <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '6px' }}>每一笔具体开销</div>
                                {catExpenses.length === 0 ? (
                                  <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>该分类暂无记账记录</p>
                                ) : catExpenses.map(exp => (
                                  <div key={exp.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 0', borderTop: '1px solid var(--border)' }}>
                                    {editingExpenseId === exp.id ? (
                                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap', width: '100%' }}>
                                        <input type="number" className="form-input" style={{ width: '76px', padding: '5px' }} value={editExpenseForm.amount}
                                          onChange={(e) => setEditExpenseForm({ ...editExpenseForm, amount: e.target.value })} />
                                        <input type="text" className="form-input" style={{ flex: 1, minWidth: '86px', padding: '5px' }} placeholder="备注" value={editExpenseForm.description}
                                          onChange={(e) => setEditExpenseForm({ ...editExpenseForm, description: e.target.value })} />
                                        <button type="button" className="tag-btn" style={{ padding: '4px 9px', fontSize: '10px' }} onClick={() => handleSaveExpense(exp.id)}>保存</button>
                                        <button type="button" className="tag-btn" style={{ padding: '4px 9px', fontSize: '10px' }} onClick={() => setEditingExpenseId(null)}>取消</button>
                                      </div>
                                    ) : (
                                      <>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                          <div style={{ fontSize: '11px', color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {exp.description || cat.name}
                                          </div>
                                          {exp.created_at && (
                                            <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '2px' }}>
                                              {new Date(exp.created_at).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                            </div>
                                          )}
                                        </div>
                                        <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--color-yellow)', whiteSpace: 'nowrap' }}>¥{Number(exp.amount).toFixed(0)}</span>
                                        <button type="button" className="tag-btn" style={{ padding: '3px 8px', fontSize: '10px' }} onClick={() => startEditExpense(exp)}>修改</button>
                                        <button type="button" className="tag-btn" style={{ padding: '3px 8px', fontSize: '10px' }} onClick={() => handleDeleteExpense(exp.id)}>撤回</button>
                                      </>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* 记账面板 */}
                    <div className="glass-card">
                      <h4 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '10px' }}>💰 记录今日消费</h4>
                      <form onSubmit={handleAddExpense} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <select 
                            className="form-input" 
                            style={{ width: '48%', padding: '8px' }}
                            value={newExpense.category}
                            onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                          >
                            {budgetCategories.map((c) => (
                              <option key={c.key} value={c.key}>{c.name}</option>
                            ))}
                          </select>
                          <input 
                            type="number" 
                            className="form-input" 
                            placeholder="金额 (元)"
                            value={newExpense.amount}
                            onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                          />
                        </div>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="备注 (如：特色抄手/地铁卡)" 
                          value={newExpense.description}
                          onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                        />
                        <button type="submit" className="btn-primary" style={{ padding: '8px' }}>记一笔</button>
                      </form>
                    </div>

                    {/* LBS平替推荐区（传统行程） */}
                    {!researchProject && (
                    <div className="glass-card" style={{ border: '1px solid rgba(201, 218, 198, 0.22)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <h4 style={{ fontSize: '13px', fontWeight: '700', color: 'var(--secondary)' }}>🔍 周边性价比平替推荐</h4>
                        <select 
                          style={{ background: 'none', border: 'none', color: 'var(--secondary)', fontSize: '11px', outline: 'none' }}
                          value={lbsCategory}
                          onChange={(e) => {
                            setLbsCategory(e.target.value);
                            fetchLbsPingti(e.target.value);
                          }}
                        >
                          <option value="food">筛选: 餐饮</option>
                          <option value="lodging">筛选: 住宿</option>
                          <option value="play">筛选: 游玩</option>
                        </select>
                      </div>

                      {lbsLoading ? (
                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}>检索 LBS 地理数据中...</p>
                      ) : pingtiList.length === 0 ? (
                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}>该范围内暂无平替数据，系统已自动同步云端物价。</p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {pingtiList.map(item => (
                            <div key={item.merchant_id} style={{ display: 'flex', gap: '10px', backgroundColor: 'rgba(230,200,122,0.05)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                              <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '600' }}>
                                  <span>{item.name}</span>
                                  <span style={{ color: 'var(--color-green)' }}>¥{item.price}/人</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>
                                  <span>📍 距离您 {item.distance_meters}m | ⭐ {item.rating}</span>
                                  <span style={{ color: 'var(--secondary)' }}>省了 ¥{item.saved_amount} (省 {Math.round(item.saved_percentage*100)}%)</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    )}

                    {researchProject && (
                      <div className="glass-card" style={{ border: '1px solid rgba(201, 218, 198, 0.22)' }}>
                        <h4 style={{ fontSize: '13px', fontWeight: '700', color: 'var(--secondary)', marginBottom: '10px' }}>🎋 研学物料采购参考</h4>
                        {['成都', '井冈山'].includes(researchProject.destination) ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {MOCK_MERCHANTS.filter(m => m.category === 'material' && m.destination_id === (researchProject.destination === '井冈山' ? 2 : 1)).map(m => (
                              <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px', backgroundColor: 'rgba(230,200,122,0.05)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontSize: '12px', fontWeight: '600' }}>{m.name}</div>
                                  <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '2px' }}>📍 {m.address} | ⭐ {m.rating}</div>
                                </div>
                                <div style={{ fontSize: '12px', color: 'var(--color-yellow)', fontWeight: 'bold' }}>¥{m.price_level}/人</div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.7' }}>
                            自定义目的地「{researchProject.destination}」暂无本地物价库条目，所需物料可在「补充需求描述」中写明，成果清单仍以研学手册为准。
                          </p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* TAB 3: 炫数盘（费用复盘 + 产业调研数据盘） */}
            {activeTab === "report" && (
              <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* 双模式切换：研学费用 / 产业调研基础数据 */}
                <div className="glass-card" style={{ padding: '10px' }}>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {[
                      { key: 'finance', label: '💰 费用复盘' },
                      { key: 'data', label: '🗂️ 产业数据盘' },
                    ].map((m) => (
                      <div
                        key={m.key}
                        onClick={() => setReportMode(m.key)}
                        style={{
                          flex: 1, padding: '8px 4px', textAlign: 'center', fontSize: '11px', cursor: 'pointer',
                          borderRadius: '8px',
                          border: reportMode === m.key ? '1px solid var(--gold-line)' : '1px solid var(--border)',
                          background: reportMode === m.key ? 'var(--cream)' : 'rgba(230,200,122,0.05)',
                          color: reportMode === m.key ? 'var(--text-dark)' : 'var(--text-muted)',
                          fontWeight: reportMode === m.key ? '700' : '400',
                        }}
                      >{m.label}</div>
                    ))}
                  </div>
                  <div style={{ fontSize: '9px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '7px', lineHeight: '1.6' }}>
                    {reportMode === 'data' ? '产业调研员的基础数据与学习资料' : '本次研学产生的费用与聪明指数复盘'}
                  </div>
                </div>

                {reportMode === 'data' ? (
                  <DataBoard />
                ) : (
                  <>
                {!currentPlan && !researchProject ? (
                  <div className="glass-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <div style={{ fontSize: '40px', marginBottom: '10px' }}>📈</div>
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>请先在「研学策划」生成方案，记账后这里会自动计算聪明指数报告。</p>
                  </div>
                ) : researchProject && expenses.length === 0 ? (
                  <>
                    <div className="glass-card">
                      <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '10px' }}>🧾 研学预算总览</h3>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                        <div style={{ flex: 1, padding: '10px', borderRadius: '10px', background: 'rgba(230,200,122,0.12)', textAlign: 'center' }}>
                          <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>团队总预算</div>
                          <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--primary)' }}>¥{researchProject.budget.total_budget.toFixed(0)}</div>
                        </div>
                        <div style={{ flex: 1, padding: '10px', borderRadius: '10px', background: 'rgba(201,218,198,0.12)', textAlign: 'center' }}>
                          <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>人均预算</div>
                          <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--secondary)' }}>¥{researchProject.budget.per_person.toFixed(0)}</div>
                        </div>
                        <div style={{ flex: 1, padding: '10px', borderRadius: '10px', background: 'rgba(230,200,122,0.08)', textAlign: 'center' }}>
                          <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>规模</div>
                          <div style={{ fontSize: '13px', fontWeight: '700', marginTop: '3px' }}>{researchProject.people_count}生+{researchProject.teacher_count}师</div>
                        </div>
                      </div>
                      <p style={{ fontSize: '10px', color: 'var(--text-muted)', lineHeight: '1.7' }}>
                        尚未产生消费记录。到「控钱闸」记一笔后，这里会自动生成聪明分、预算复盘与战报海报。
                      </p>
                    </div>
                    <div className="glass-card">
                      <h4 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '12px' }}>📊 预算构成（{researchProject.season}系数 {researchProject.budget.season_factor.toFixed(2)}）</h4>
                      {researchProject.budget.items.map((it) => (
                        <div key={it.key} style={{ marginBottom: '10px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '3px' }}>
                            <span>{STUDY_CATEGORY_ICON[it.key] || "•"} {it.label}</span>
                            <span style={{ color: 'var(--text-muted)' }}>¥{it.amount.toFixed(0)} · {(it.ratio * 100).toFixed(0)}%</span>
                          </div>
                          <div className="progress-bar-container" style={{ height: '5px' }}>
                            <div className="progress-bar-fill" style={{ width: `${it.ratio * 100}%`, background: 'linear-gradient(90deg, #B99A57, #E6C87A)' }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : !reportData ? (
                  <div className="glass-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>正在计算复盘数据…</p>
                  </div>
                ) : (
                  <>
                    {/* 聪明分值表盘 */}
                    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '12px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '0.5px' }}>财务精算复盘</div>
                      
                      <div style={{ position: 'relative', width: '120px', height: '120px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                        {/* 圆环 SVG */}
                        <svg width="120" height="120" viewBox="0 0 120 120" style={{ transform: 'rotate(-90deg)' }}>
                          <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(230,200,122,0.10)" strokeWidth="8" />
                          <circle 
                            cx="60" 
                            cy="60" 
                            r="50" 
                            fill="none" 
                            stroke="url(#gradient-ring)" 
                            strokeWidth="8" 
                            strokeDasharray={2 * Math.PI * 50}
                            strokeDashoffset={2 * Math.PI * 50 * (1 - reportData.smart_score / 100)}
                            strokeLinecap="round"
                          />
                          <defs>
                            <linearGradient id="gradient-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="var(--primary)" />
                              <stop offset="100%" stopColor="var(--secondary)" />
                            </linearGradient>
                          </defs>
                        </svg>
                        <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <span style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-main)' }}>{reportData.smart_score}</span>
                          <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>聪明分值</span>
                        </div>
                      </div>

                      <div style={{ backgroundColor: 'var(--primary-glow)', border: '1px solid var(--primary)', padding: '4px 14px', borderRadius: '30px', fontSize: '12px', fontWeight: '700', color: 'var(--text-main)' }}>
                        👑 {reportData.badge}
                      </div>

                      <p style={{ fontSize: '11px', color: 'var(--text-muted)', maxWidth: '85%' }}>
                        您在{researchProject?.destination || destination}的{researchProject ? "研学" : "行程"}共计预算 ¥{reportData.total_budget.toFixed(0)}，实际花费 ¥{reportData.actual_spent.toFixed(0)}，省钱比例达 {Math.round(reportData.saving_ratio*100)}%！
                      </p>
                    </div>

                    {/* SVG 柱状图复盘 */}
                    <div className="glass-card">
                      <h4 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '12px' }}>📊 预算 vs 实际花费明细</h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {Object.entries(reportData.category_breakdown).map(([key, data]) => {
                          const maxVal = Math.max(data.budget, data.spent, 100);
                          const budgetWidth = (data.budget / maxVal) * 100;
                          const spentWidth = (data.spent / maxVal) * 100;

                          const catNames = CATEGORY_SHORT;

                          return (
                            <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '12px', width: '20px', textAlign: 'center', fontWeight: 'bold' }}>
                                {catNames[key] || key}
                              </span>
                              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {/* 预算条 */}
                                <div style={{ height: '5px', backgroundColor: 'rgba(230,200,122,0.12)', borderRadius: '4px' }}>
                                  <div style={{ width: `${budgetWidth}%`, height: '100%', backgroundColor: 'var(--text-muted)', borderRadius: '4px' }}></div>
                                </div>
                                {/* 实际消费条 */}
                                <div style={{ height: '5px', backgroundColor: 'rgba(230,200,122,0.12)', borderRadius: '4px' }}>
                                  <div style={{ width: `${spentWidth}%`, height: '100%', backgroundColor: data.spent > data.budget ? 'var(--color-red)' : 'var(--color-green)', borderRadius: '4px' }}></div>
                                </div>
                              </div>
                              <span style={{ fontSize: '10px', width: '78px', textAlign: 'right', color: 'var(--text-muted)' }}>
                                ¥{Number(data.spent).toFixed(0)} / ¥{Number(data.budget).toFixed(0)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <button className="btn-primary" onClick={drawShareReport}>
                      一键渲染社交战报海报
                    </button>
                  </>
                )}
                  </>
                )}
              </div>
            )}

            {/* TAB 4: 个人中心与物价查阅 */}
            {activeTab === "database" && (
              <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <ProfileCenter
                  profile={profile}
                  onSave={(p) => { setProfile(p); setUserName(p.name || "晓萌"); }}
                />

                {/* 个人出行历史 */}
                <div className="glass-card">
                  <h4 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '10px' }}>📜 研学足迹</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ padding: '8px', backgroundColor: 'rgba(230,200,122,0.035)', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '600' }}>
                        <span>井冈山 3天红色研学</span>
                        <span style={{ color: 'var(--color-green)' }}>省 ¥80</span>
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>预算: ¥1200 | 实际花费: ¥1120 | 聪明分: 96分</div>
                    </div>
                    <div style={{ padding: '8px', backgroundColor: 'rgba(230,200,122,0.035)', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '600' }}>
                        <span>成都 2天青神竹编研学</span>
                        <span style={{ color: 'var(--color-green)' }}>省 ¥45</span>
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>预算: ¥800 | 实际花费: ¥755 | 聪明分: 88分</div>
                    </div>
                  </div>
                </div>

                {/* 目的地微观物价查询 */}
                <div className="glass-card">
                  <h4 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '10px' }}>🔍 目的地微观物价库查阅</h4>
                  <form onSubmit={handleDbSearch} style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="搜索商户名或类型" 
                      value={dbSearchQuery}
                      onChange={(e) => setDbSearchQuery(e.target.value)}
                    />
                    <button type="submit" className="tag-btn" style={{ padding: '0 16px' }}>搜索</button>
                  </form>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {dbResults.map(m => (
                      <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px', backgroundColor: 'rgba(230,200,122,0.035)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: '600' }}>{m.name}</div>
                          <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '2px' }}>类别: {CATEGORY_LABELS[m.category] || "其他"} | ⭐ {m.rating}</div>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--color-yellow)', fontWeight: 'bold' }}>
                          ¥{m.price_level || m.price}/人
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* 底部导航 Tab */}
          <div className="nav-bar">
            <div className={`nav-item ${activeTab === 'research' ? 'active' : ''}`} onClick={() => setActiveTab("research")}>
              <span className="nav-icon" style={{ fontSize: '20px' }}>🧭</span>
              <span>研学策划</span>
            </div>
            <div className={`nav-item ${activeTab === 'materials' ? 'active' : ''}`} onClick={() => setActiveTab("materials")}>
              <span className="nav-icon" style={{ fontSize: '20px' }}>🎨</span>
              <span>物料工坊</span>
            </div>
            <div className={`nav-item ${activeTab === 'monitoring' ? 'active' : ''}`} onClick={() => setActiveTab("monitoring")}>
              <span className="nav-icon" style={{ fontSize: '20px' }}>🚧</span>
              <span>控钱闸</span>
            </div>
            <div className={`nav-item ${activeTab === 'report' ? 'active' : ''}`} onClick={() => setActiveTab("report")}>
              <span className="nav-icon" style={{ fontSize: '20px' }}>📊</span>
              <span>炫数盘</span>
            </div>
            <div className={`nav-item ${activeTab === 'database' ? 'active' : ''}`} onClick={() => setActiveTab("database")}>
              <span className="nav-icon" style={{ fontSize: '20px' }}>👤</span>
              <span>个人中心</span>
            </div>
          </div>

          {/* 行中告警浮窗提示 */}
          {alertState.visible && (
            <div className="alert-overlay">
              <div className={`alert-modal ${alertState.level}`}>
                <div style={{ fontSize: '40px' }}>{alertState.level === 'red' ? '🚨' : '⚠️'}</div>
                <h4 style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--text-main)' }}>
                  {alertState.level === 'red' ? '预算熔断警告' : '预算告警提示'}
                </h4>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.6' }}>{alertState.message}</p>
                <button 
                  className="btn-primary" 
                  style={{ background: 'var(--cream)', color: 'var(--text-dark)', borderColor: 'var(--primary)', boxShadow: 'none', padding: '8px 24px', fontSize: '12px', width: 'auto' }}
                  onClick={() => setAlertState({ visible: false, level: "", message: "", category: "" })}
                >
                  我知道了
                </button>
              </div>
            </div>
          )}

          {/* 战报海报分享弹窗 */}
          {showShareModal && (
            <div className="alert-overlay" style={{ zIndex: 1000 }}>
              <div className="glass-card" style={{ width: '100%', maxWidth: '330px', display: 'flex', flexDirection: 'column', gap: '16px', backgroundColor: '#123025' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', fontWeight: 'bold' }}>🎨 社交分享海报预览</span>
                  <button style={{ border: 'none', background: 'none', color: 'var(--text-muted)', fontSize: '16px', cursor: 'pointer' }} onClick={() => setShowShareModal(false)}>×</button>
                </div>
                
                {/* 海报绘图 Canvas */}
                <canvas 
                  ref={canvasRef} 
                  width="350" 
                  height="450" 
                  style={{ width: '100%', height: '320px', borderRadius: '8px', border: '1px solid rgba(230,200,122,0.10)', backgroundColor: '#102A20' }}
                />

                <div style={{ display: 'flex', gap: '8px', fontSize: '10px' }}>
                  <button 
                    className={`tag-btn ${reportTheme === 'cyberpunk' ? 'active' : ''}`}
                    onClick={() => { setReportTheme("cyberpunk"); setTimeout(drawShareReport, 10); }}
                  >
                    竹韵墨金
                  </button>
                  <button 
                    className={`tag-btn ${reportTheme === 'minimalist' ? 'active' : ''}`}
                    onClick={() => { setReportTheme("minimalist"); setTimeout(drawShareReport, 10); }}
                  >
                    极简财务
                  </button>
                  <button 
                    className={`tag-btn ${reportTheme === 'national_style' ? 'active' : ''}`}
                    onClick={() => { setReportTheme("national_style"); setTimeout(drawShareReport, 10); }}
                  >
                    复古国潮
                  </button>
                </div>

                <button className="btn-primary" style={{ padding: '8px' }} onClick={() => {
                  alert("海报已成功模拟保存至您的系统相册，并已自动复制分享文案！");
                  setShowShareModal(false);
                }}>
                  💾 保存到相册并分享
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </>
  );
}
