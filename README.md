# TravelAgent 旅途智能体 - Z世代专属“旅游+财务”AI双管家系统

欢迎使用 **TravelAgent 旅途智能体**！本项目是一款专为 Z 世代（Gen-Z）量身定制的“旅游+财务”双专业级 AI 管家系统。系统采用 **FastAPI (Python) + React (Vite)** 构建，无缝衔接大模型与精准的 LBS 消费平替及风控阈值管理系统，彻底解决攻略耗时长、出游必超支的行业痛点。

---

## 目录

1. [项目系统架构](#1-项目系统架构)
2. [开发手册 (Developer Manual)](#2-开发手册-developer-manual)
   - [技术栈说明](#技术栈说明)
   - [核心目录结构](#核心目录结构)
   - [后端核心接口开发](#后端核心接口开发)
   - [前端 HSL 色彩与设计系统](#前端-hsl-色彩与设计系统)
3. [运维与部署文档 (Ops Manual)](#3-运维与部署文档-ops-manual)
   - [环境依赖安装](#环境依赖安装)
   - [配置参数定义](#配置参数定义)
   - [数据库初始化与自动降级](#数据库初始化与自动降级)
   - [服务启动指引](#服务启动指引)
   - [常见问题与故障排查](#常见问题与故障排查)
4. [测试规格文档 (Test Specification)](#4-测试规格文档-test-specification)
   - [自动化测试方案](#自动化测试方案)
   - [核心用例场景设计](#核心用例场景设计)
5. [系统测试报告 (Test Report)](#5-系统测试报告-test-report)
   - [测试通过率摘要](#测试通过率摘要)
   - [控制台执行日志](#控制台执行日志)

---

## 1. 项目系统架构

系统由移动模拟前端、API 网关中枢、AI 精算脑、地理排盘风控、本地/云端存储五大部分构成：

```mermaid
graph TD
    A[移动端前端 React/Vite] -->|HTTP/JSON| B[FastAPI 接口服务网关]
    B --> C[LLM 智算脑 llm.py / LLM7 API]
    B --> D[LBS 测距排盘 lbs.py]
    B --> E[风控计算核算 main.py]
    B --> F[数据库持久层 database.py]
    F -->|默认降级| G[SQLite 文件数据库]
    F -->|云端可选| H[PostgreSQL + PostGIS]
```

- **行前规划**：输入预算与天数，调用 **LLM7 接口** 智能黄金比例预算拆解与行程安排，且自动关联高保真跳转购买链接。
- **行中风控**：流水实时记账与核销，当单项累加超出 **80%** 触发黄色轻微预警，达到 **100%** 触发红色熔断全屏警告，并自动通过 LBS 地理计算搜索周边 **3公里内** 的低客单价“平替商户”。
- **行后复盘**：分析预算偏离度，Canvas 像素化输出“炫数盘”战报，计算“聪明分”并授予专属 Gen-Z 称号勋章。

---

## 2. 开发手册 (Developer Manual)

### 技术栈说明
- **后端**：Python 3.12+ / FastAPI / SQLAlchemy 2.0+ / Pydantic v2 / Uvicorn
- **大模型**：LLM7 API Gateway (`https://api.llm7.io/v1`)，兼容 OpenAI 格式的免 Key 极速模型通道，支持高保真本地 Mock 备用兜底。
- **前端**：React 18 / Vite / Lucide-React / Canvas API / HSL 样式体系 (不依赖 TailwindCSS)
- **数据库**：SQLite 默认 / PostgreSQL (可开启 PostGIS 以提供专业级地理运算)

### 核心目录结构
```text
travelAgent/
├── datas/                       # 物理数据库目录
│   └── travel_agent.db          # 统一的 SQLite 数据文件
├── docs/                        # 产品规格及需求设计目录
│   ├── 旅途智能体需求规格说明书.md
│   └── 旅途智能体产品需求文档.md
├── framework/                   # 项目主要代码库
│   ├── backend/                 # FastAPI 后端服务
│   │   ├── main.py              # API 网关、风控算法及路由
│   │   ├── database.py          # 数据库引擎与自动降级适配
│   │   ├── models.py            # SQLAlchemy 物理模型定义
│   │   ├── schemas.py           # Pydantic 数据过滤校验 Schema
│   │   ├── services/
│   │   │   ├── lbs.py           # LBS 经纬度 Haversine 平替排序算法
│   │   │   └── llm.py           # 大模型 Prompt 工程与异步网络请求
│   │   └── requirements.txt     # 后端 Python 依赖项
│   └── frontend/                # React 前端移动端模拟项目
│       ├── package.json         # 前端 Node 依赖配置
│       ├── index.html           # 前端单页入口
│       └── src/
│           ├── App.jsx          # 前端核心交互逻辑与三大 Tab 控制
│           └── index.css        # HSL 高端色彩配置、玻璃摩登特效、微动画
└── tests/                       # 自动化测试用例目录
    └── test_travel_agent.py     # 7 大核心业务流程集成测试集
```

### 后端核心接口开发

#### 1. 依据预算推荐目的地接口：`GET /api/v1/destinations/recommend`
计算用户每日均摊预算（`budget / days`），然后过滤所有平均日均开销低于该均摊预算的目的地，按价格升序排序。如果预算过于极端，采用库中消费最低的 2 个目的地作为兜底。
```python
@app.get("/api/v1/destinations/recommend", response_model=List[DestinationOut])
def recommend_destinations(budget: float, days: int = 3, db: Session = Depends(get_db)):
    daily_budget = budget / days if days > 0 else budget
    destinations = db.query(Destination).filter(Destination.avg_daily_cost <= daily_budget).order_by(Destination.avg_daily_cost.asc()).all()
    if not destinations:
        destinations = db.query(Destination).order_by(Destination.avg_daily_cost.asc()).limit(2).all()
    return destinations
```

#### 2. 行中记账与风控机制：`POST /api/v1/expenses`
流水平账录入，每次记账后自动累加单日内同类目的花费总额，与该日的此项预算上限对比：
- $Ratio \ge 1.0$：触发**红色熔断**，标记 `alert_level = "red"`，在前端弹窗提示并切换至极致平替状态。
- $Ratio \ge 0.8$：触发**黄色预警**，标记 `alert_level = "yellow"`，页面变色提示并拉取 LBS 平替流。

#### 3. LBS 平替推荐排序算法
当触发预警后，系统计算周边 3 公里内的平替商户评分，公式为：
$$Score = W_{\text{dist}} \cdot (1 - \frac{Dist}{3000}) + W_{\text{price}} \cdot S_{\text{price}} + W_{\text{rate}} \cdot \frac{Rating}{5.0}$$
后端对于 SQLite 数据库使用 Haversine 余弦公式计算球面两点距离：
```python
def haversine_distance(lat1, lng1, lat2, lng2):
    r = 6371000 # 地球半径 (米)
    phi1, phi2 = radians(lat1), radians(lat2)
    delta_phi = radians(lat2 - lat1)
    delta_lambda = radians(lng2 - lng1)
    a = sin(delta_phi/2)**2 + cos(phi1)*cos(phi2) * sin(delta_lambda/2)**2
    return 2 * r * atan2(sqrt(a), sqrt(1-a))
```

### 前端 HSL 色彩与设计系统
前端 UI 采用高质感 HSL 现代暗色玻璃质感主题（暗黑模式），主要色彩配置于 [index.css](file:///Users/jetson/Documents/aiTravel/travelAgent/framework/frontend/src/index.css)：
```css
:root {
  --background: 240 10% 4%;       /* 极深蓝黑 */
  --surface: 240 10% 9%;          /* 磨砂深灰面 */
  --primary: 263 90% 67%;         /* Z世代极光紫 */
  --secondary: 190 90% 50%;       /* 赛博青绿 */
  --color-yellow: 45 100% 50%;    /* 警戒黄 */
  --color-red: 0 100% 60%;        /* 熔断红 */
}
```
结合 `backdrop-filter: blur(16px)` 与微互动弹窗，确保高颜值与流畅的交互体验。

---

## 3. 运维与部署文档 (Ops Manual)

### 环境依赖安装
确保机器已安装 Python 3.10+ 和 Node.js 18+。

#### 后端依赖安装
```bash
cd framework/backend
pip3 install -r requirements.txt
```
*主要依赖项包括：fastapi, uvicorn, sqlalchemy, pydantic, httpx, geoalchemy2 等。*

#### 前端依赖安装
```bash
cd framework/frontend
npm install
```

### 配置参数定义
在后端可通过环境变量定制系统配置：
- `DATABASE_URL`：可选。配置 PostgreSQL 链接字符串（例如：`postgresql://postgres:pwd@localhost:5432/travel`）。如果不配置，系统自动降级使用 SQLite 文件库。
- `PORT`：后端运行端口（默认 `8000`）。

### 数据库初始化与自动降级
- 数据库连接在运行时（如应用启动或测试环境加载时）由 SQLAlchemy 驱动。
- 系统具备完全的**自动降级机制**：若外部 PostgreSQL 服务未启动或 PostGIS 未挂载，系统会在控制台发出 Warning 日志，并立刻在本地的 `datas/travel_agent.db` 目录自动创建 SQLite 数据库。
- 启动时自动完成各数据表的映射（`Base.metadata.create_all`）并向数据库中自动填充成都、井冈山试点目的地、常规商户以及 LBS 平替商户映射种子数据。

### 服务启动指引

#### 1. 运行后端服务
在 `framework/backend` 目录下执行：
```bash
python3 -m uvicorn main:app --port 8000 --reload
```
*启动后，可在浏览器中通过 `http://127.0.0.1:8000/docs` 访问自动生成的 Swagger API 调试控制台。*

#### 2. 运行前端开发服务
在 `framework/frontend` 目录下执行：
```bash
npm run dev
```
*启动后，可在浏览器中通过 `http://localhost:5173/` 访问移动端智能管家模拟控制台。*

### 常见问题与故障排查

#### 1. `attempt to write a readonly database` 异常
- **原因**：SQLite 数据库文件或其父目录 `datas` 没有写权限，导致 SQLite 写入或创建 journal 回滚日志失败。
- **排查与修复**：
  在系统根目录下为数据目录赋予读写权限：
  ```bash
  chmod -R 777 datas/
  ```

#### 2. 大模型 API 限制或离线模式调试
- **表现**：调用 `plans/generate` 时无响应或网络超时。
- **排查与修复**：后端已具备自动捕获超时异常机制，一旦 `api.llm7.io` 无法正常响应，系统将在控制台打印 Warn 日志，并无缝使用本地 Mock 数据生成行程。前端也有对应的降级备用数据，不影响功能的连贯与体验。

---

## 4. 测试规格文档 (Test Specification)

### 自动化测试方案
测试套件位于 [tests/test_travel_agent.py](file:///Users/jetson/Documents/aiTravel/travelAgent/tests/test_travel_agent.py)。
为保证在独立运行时也能实现隔离的数据重放，测试集利用 Python `unittest` 库，并结合 FastAPI 的 `TestClient` 进行端到端接口验证。通过重载 `setUpClass`，强制通过 client 触发 `app.on_event("startup")`，保证数据库表完全被创建，并填充商户与地理坐标的种子数据。

### 核心用例场景设计

| 用例编号 | 测试方法 | 测试业务目标 | 断言及核验内容 |
| :--- | :--- | :--- | :--- |
| 1 | `test_01_root_endpoint` | 网关健康探针检测 | 状态码为 200，返回 JSON 携带 API 联机标识。 |
| 2 | `test_02_create_user` | 行前准备：用户注册登录 | 返回分配的用户唯一 UUID，昵称核验。 |
| 3 | `test_02b_recommend_destinations` | 行前决策：输入预算目的地推荐 | 传入 2000 元预算，天数 3 天。核验结果包含“成都”或“井冈山”，且按日均成本升序排列。 |
| 4 | `test_03_generate_plan_2000_budget` | 行前规划：黄金比例行程智算 | 选择前一步推荐的目的地，传入 2000 元总预算，天数 3 天。断言每日各项预算均分正确；核验大模型返回的行程节点中，每项活动必须包含 `time`、`estimated_cost`、`description`、以及用于购买预订的直达构想链接 `purchase_url`。同时校验必须包含酒店/住宿推荐。 |
| 5 | `test_04_realtime_expense_and_warning_system` | 行中控制：实时记账风控黄色与熔断红警机制 | 单日内多次餐饮记账。第一次（120元内花费 50元）绿灯良好；第二次追加（达到预算占比 80%~99%）黄色预警警报；第三次追加（超出 100% 额度）触发全屏红色熔断阻断。 |
| 6 | `test_05_lbs_pingti_recommendations` | 行中控制：LBS 周边低客单价平替推荐 | 传入当前坐标，核查是否能检索出 3 公里内的平替商户（`distance_meters <= 3000`），且返回结构包含省下金额 `saved_amount` 及星级等。 |
| 7 | `test_06_post_trip_report` | 行后复盘：炫数盘指标核算 | 根据累加流水平账计算偏离度和“聪明分”（50~100分制），核算是否合理授予专属 Z 世代勋章。 |

---

## 5. 系统测试报告 (Test Report)

### 测试通过率摘要
- **测试执行命令**：`python3 -m unittest tests/test_travel_agent.py`
- **总测试用例数**：7
- **测试通过数**：7
- **测试失败数**：0
- **总通过率**：**100%**
- **单次测试总耗时**：14.914 秒 (含 LLM7 API 大模型生成行程的网关网络耗时)

### 控制台执行日志

```text
INFO:database:Using SQLite database at: sqlite:////Users/jetson/Documents/aiTravel/travelAgent/datas/travel_agent.db
INFO:httpx:HTTP Request: GET http://testserver/ "HTTP/1.1 200 OK"
.INFO:httpx:HTTP Request: POST http://testserver/api/v1/users "HTTP/1.1 200 OK"
.INFO:httpx:HTTP Request: GET http://testserver/api/v1/destinations/recommend?budget=2000.0&days=3 "HTTP/1.1 200 OK"
.INFO:services.llm:Calling LLM7 API for destination: 井冈山
INFO:httpx:HTTP Request: POST https://api.llm7.io/v1/chat/completions "HTTP/1.1 200 OK"
INFO:services.llm:Successfully generated itinerary via LLM7 API.
INFO:httpx:HTTP Request: POST http://testserver/api/v1/plans/generate "HTTP/1.1 200 OK"
.INFO:httpx:HTTP Request: POST http://testserver/api/v1/expenses "HTTP/1.1 200 OK"
INFO:httpx:HTTP Request: POST http://testserver/api/v1/expenses "HTTP/1.1 200 OK"
INFO:httpx:HTTP Request: POST http://testserver/api/v1/expenses "HTTP/1.1 200 OK"
.INFO:httpx:HTTP Request: GET http://testserver/api/v1/merchants/pingti?lat=30.6574&lng=104.0658&category=food&limit=5 "HTTP/1.1 200 OK"
.INFO:httpx:HTTP Request: GET http://testserver/api/v1/plans/86db9a6f-1797-4e3b-b558-39615f5c14a0/report "HTTP/1.1 200 OK"
.
----------------------------------------------------------------------
Ran 7 tests in 14.914s

OK
```
*(报告更新时间：2026年06月16日)*
