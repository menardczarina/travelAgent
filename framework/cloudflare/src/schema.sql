-- TravelAgent D1 (SQLite) 数据库结构
-- 与原 SQLAlchemy models.py 完全对应，Numeric->REAL, DateTime->TEXT, Boolean->INTEGER

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    nickname TEXT NOT NULL,
    avatar_url TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS destinations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    province TEXT NOT NULL,
    city TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    avg_daily_cost REAL NOT NULL DEFAULT 150.00
);

CREATE TABLE IF NOT EXISTS merchants (
    id TEXT PRIMARY KEY,
    destination_id INTEGER NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price_level REAL NOT NULL,
    address TEXT,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    rating REAL DEFAULT 4.0,
    is_pingti INTEGER NOT NULL DEFAULT 0,
    pingti_target_id TEXT REFERENCES merchants(id) ON DELETE SET NULL,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS travel_plans (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    destination_id INTEGER NOT NULL REFERENCES destinations(id),
    total_budget REAL NOT NULL,
    days INTEGER NOT NULL,
    preference TEXT NOT NULL,
    status TEXT DEFAULT 'planning',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS daily_budgets (
    id TEXT PRIMARY KEY,
    plan_id TEXT NOT NULL REFERENCES travel_plans(id) ON DELETE CASCADE,
    day_number INTEGER NOT NULL,
    lodging_budget REAL NOT NULL,
    food_budget REAL NOT NULL,
    travel_budget REAL NOT NULL,
    play_budget REAL NOT NULL,
    reserve_budget REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    plan_id TEXT NOT NULL REFERENCES travel_plans(id) ON DELETE CASCADE,
    day_number INTEGER NOT NULL,
    category TEXT NOT NULL,
    amount REAL NOT NULL,
    description TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

-- ==========================================
-- 种子数据：18 个目的地
-- ==========================================
INSERT OR IGNORE INTO destinations (id, name, province, city, lat, lng, avg_daily_cost) VALUES
(1, '成都', '四川', '成都', 30.6574, 104.0658, 150.0),
(2, '井冈山', '江西', '井冈山', 26.5730, 114.1780, 145.0),
(3, '西安', '陕西', '西安', 34.3416, 108.9398, 140.0),
(4, '长沙', '湖南', '长沙', 28.2282, 112.9388, 145.0),
(5, '武汉', '湖北', '武汉', 30.5928, 114.3055, 150.0),
(6, '南京', '江苏', '南京', 32.0603, 118.7969, 170.0),
(7, '杭州', '浙江', '杭州', 30.2741, 120.1551, 190.0),
(8, '苏州', '江苏', '苏州', 31.2989, 120.5853, 180.0),
(9, '厦门', '福建', '厦门', 24.4798, 118.0894, 185.0),
(10, '广州', '广东', '广州', 23.1291, 113.2644, 175.0),
(11, '深圳', '广东', '深圳', 22.5431, 114.0579, 220.0),
(12, '上海', '上海', '上海', 31.2304, 121.4737, 230.0),
(13, '北京', '北京', '北京', 39.9042, 116.4074, 220.0),
(14, '青岛', '山东', '青岛', 36.0671, 120.3826, 165.0),
(15, '大理', '云南', '大理', 25.6065, 100.2676, 160.0),
(16, '丽江', '云南', '丽江', 26.8721, 100.2330, 170.0),
(17, '桂林', '广西', '桂林', 25.2736, 110.2900, 150.0),
(18, '三亚', '海南', '三亚', 18.2528, 109.5119, 240.0);

-- ==========================================
-- 种子数据：成都商户（常规高价 + 平替）
-- 使用固定 UUID 风格 id，保证引用关系稳定
-- ==========================================
INSERT OR IGNORE INTO merchants (id, destination_id, name, category, price_level, address, lat, lng, rating, is_pingti, pingti_target_id) VALUES
('cd-hotel-001', 1, '春熙路豪华五星级大酒店', 'lodging', 450.0, '春熙路 1 号', 30.6580, 104.0660, 4.5, 0, NULL),
('cd-food-001',  1, '景区网红高价大牌川菜馆', 'food', 150.0, '宽窄巷子内', 30.6590, 104.0640, 4.1, 0, NULL),
('cd-play-001',  1, '网红高价剧场门票', 'play', 180.0, '锦里古街', 30.6700, 104.0800, 4.0, 0, NULL),
('cd-pt-hotel',  1, '大慈寺背包客青年旅舍', 'lodging', 68.0, '大慈寺旁', 30.6550, 104.0680, 4.6, 1, 'cd-hotel-001'),
('cd-pt-food',   1, '奎星楼街老街坊抄手面馆', 'food', 18.0, '奎星楼街老巷', 30.6620, 104.0580, 4.8, 1, 'cd-food-001'),
('cd-pt-play',   1, '人民公园鹤鸣茶社体验', 'play', 25.0, '人民公园内', 30.6520, 104.0530, 4.7, 1, 'cd-play-001');

-- ==========================================
-- 种子数据：井冈山商户（常规高价 + 平替）
-- ==========================================
INSERT OR IGNORE INTO merchants (id, destination_id, name, category, price_level, address, lat, lng, rating, is_pingti, pingti_target_id) VALUES
('jgs-hotel-001', 2, '茨坪景区景观度假酒店', 'lodging', 480.0, '茨坪镇中心', 26.5740, 114.1800, 4.4, 0, NULL),
('jgs-food-001',  2, '景区红色主题宴席餐厅', 'food', 128.0, '井冈山游客服务中心旁', 26.5735, 114.1795, 4.1, 0, NULL),
('jgs-play-001',  2, '红色实景演出套票', 'play', 198.0, '井冈山实景演出剧场', 26.5700, 114.1830, 4.0, 0, NULL),
('jgs-pt-hotel',  2, '茨坪老街研学客栈', 'lodging', 62.0, '茨坪老街', 26.5720, 114.1760, 4.6, 1, 'jgs-hotel-001'),
('jgs-pt-food',   2, '神山村客家农家菜', 'food', 25.0, '神山村', 26.5810, 114.1620, 4.8, 1, 'jgs-food-001'),
('jgs-pt-food2',  2, '井冈山红米饭南瓜汤', 'food', 15.0, '大井村', 26.5760, 114.1700, 4.9, 1, 'jgs-food-001'),
('jgs-pt-play',   2, '黄洋界徒步研学线路（自助讲解）', 'play', 20.0, '黄洋界哨口', 26.5820, 114.1650, 4.7, 1, 'jgs-play-001');

-- ==========================================
-- 研学产品设计模块（对应 models.py 新增表）
-- ==========================================
CREATE TABLE IF NOT EXISTS research_projects (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    destination TEXT NOT NULL,
    days INTEGER NOT NULL,
    season TEXT NOT NULL,
    major TEXT NOT NULL,
    interests TEXT NOT NULL DEFAULT '[]',
    focus_dimensions TEXT NOT NULL DEFAULT '[]',
    total_budget REAL NOT NULL,
    people_count INTEGER NOT NULL DEFAULT 1,
    teacher_count INTEGER NOT NULL DEFAULT 0,
    status TEXT DEFAULT 'generated',
    spec_json TEXT,
    budget_json TEXT,
    itinerary_json TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS research_materials (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES research_projects(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    meta_json TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);
