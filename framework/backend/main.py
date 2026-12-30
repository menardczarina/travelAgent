import os
import uuid
import json
import logging
from decimal import Decimal
from typing import List, Dict, Any
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, text

logger = logging.getLogger("uvicorn")

from database import engine, Base, get_db, IS_POSTGRES
from models import User, Destination, Merchant, TravelPlan, DailyBudget, Expense, ResearchProject, ResearchMaterial
from schemas import (
    UserCreate, UserOut, DestinationOut, PlanCreate, PlanGenerateResponse, DailyBudgetOut,
    ExpenseCreate, ExpenseResponse, PingtiResponse, PingtiResponseItem, PlanReportResponse, CategoryReportItem,
    ResearchPlanCreate, ResearchPlanOut, MaterialGenerateRequest, MaterialOut, MaterialListOut,
    ExpenseUpdate, ExpenseOut
)
from services.lbs import get_pingti_recommendations
from services.llm import generate_itinerary_with_llm
from services.research import build_research_plan
from services.materials import BUILDERS, MATERIAL_TITLES, MATERIAL_TYPES

# 初始化 FastAPI 应用
app = FastAPI(
    title="TravelAgent 旅途智能体 API",
    description="面向旅游与财务双专业的 AI 管家系统 API",
    version="1.0.0"
)

# 注册 CORS 中间件，允许前端跨域访问
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 黄金比例预设分配矩阵 (复制于 lbs.py 对应需求)
ALLOCATION_MATRIX = {
    "Budget": {"lodging": 0.30, "food": 0.25, "travel": 0.25, "play": 0.15, "reserve": 0.05},
    "Comfort": {"lodging": 0.45, "food": 0.20, "travel": 0.15, "play": 0.15, "reserve": 0.05},
    "Foodie": {"lodging": 0.25, "food": 0.40, "travel": 0.15, "play": 0.15, "reserve": 0.05},
    "Active": {"lodging": 0.25, "food": 0.20, "travel": 0.20, "play": 0.30, "reserve": 0.05}
}

def calculate_daily_budgets(total_budget: float, days: int, preference: str) -> Dict[str, float]:
    total = Decimal(str(total_budget))
    pref = preference if preference in ALLOCATION_MATRIX else "Budget"
    ratios = ALLOCATION_MATRIX[pref]
    
    daily_total = total / days
    
    daily_budget = {
        "lodging": round(float(daily_total * Decimal(str(ratios["lodging"]))), 2),
        "food": round(float(daily_total * Decimal(str(ratios["food"]))), 2),
        "travel": round(float(daily_total * Decimal(str(ratios["travel"]))), 2),
        "play": round(float(daily_total * Decimal(str(ratios["play"]))), 2),
        "reserve": round(float(daily_total * Decimal(str(ratios["reserve"]))), 2)
    }
    
    # 消除微小浮点误差，补偿到预备金
    sum_calculated = sum(daily_budget.values())
    diff = round(float(daily_total) - sum_calculated, 2)
    if diff != 0:
        daily_budget["reserve"] = round(daily_budget["reserve"] + diff, 2)
        
    return daily_budget

# ==========================================
# 数据库自动初始化与种子数据填充
# ==========================================
@app.on_event("startup")
def startup_event():
    # 1. 自动创表
    Base.metadata.create_all(bind=engine)
    
    # 2. 种子数据填充
    db = next(get_db())
    try:
        # 如果目的地表为空，填充基础目的地
        if db.query(Destination).count() == 0:
            cd = Destination(name="成都", province="四川", city="成都", lat=30.6574, lng=104.0658, avg_daily_cost=150.0)
            jgs = Destination(name="井冈山", province="江西", city="井冈山", lat=26.5730, lng=114.1780, avg_daily_cost=145.0)
            db.add(cd)
            db.add(cq)
            db.commit()
            db.refresh(cd)
            db.refresh(jgs)
            
            # 填充商户及平替映射数据
            # 2.1 成都商户
            # 常规高价景区商户
            cd_hotel = Merchant(destination_id=cd.id, name="春熙路豪华五星级大酒店", category="lodging", price_level=450.0, address="春熙路 1 号", lat=30.6580, lng=104.0660, rating=4.5, is_pingti=False)
            cd_food = Merchant(destination_id=cd.id, name="景区网红高价大牌川菜馆", category="food", price_level=150.0, address="宽窄巷子内", lat=30.6590, lng=104.0640, rating=4.1, is_pingti=False)
            cd_play = Merchant(destination_id=cd.id, name="网红高价剧场门票", category="play", price_level=180.0, address="锦里古街", lat=30.6700, lng=104.0800, rating=4.0, is_pingti=False)
            db.add_all([cd_hotel, cd_food, cd_play])
            db.commit()
            
            # 平替商户 (is_pingti = True)
            cd_pt_hotel = Merchant(destination_id=cd.id, name="大慈寺背包客青年旅舍", category="lodging", price_level=68.0, address="大慈寺旁", lat=30.6550, lng=104.0680, rating=4.6, is_pingti=True, pingti_target_id=cd_hotel.id)
            cd_pt_food = Merchant(destination_id=cd.id, name="奎星楼街老街坊抄手面馆", category="food", price_level=18.0, address="奎星楼街老巷", lat=30.6620, lng=104.0580, rating=4.8, is_pingti=True, pingti_target_id=cd_food.id)
            cd_pt_play = Merchant(destination_id=cd.id, name="人民公园鹤鸣茶社体验", category="play", price_level=25.0, address="人民公园内", lat=30.6520, lng=104.0530, rating=4.7, is_pingti=True, pingti_target_id=cd_play.id)
            db.add_all([cd_pt_hotel, cd_pt_food, cd_pt_play])
            
            # 2.2 井冈山商户
            jgs_hotel = Merchant(destination_id=jgs.id, name="茨坪景区景观度假酒店", category="lodging", price_level=480.0, address="茨坪镇中心", lat=26.5740, lng=114.1800, rating=4.4, is_pingti=False)
            jgs_food = Merchant(destination_id=jgs.id, name="景区红色主题宴席餐厅", category="food", price_level=128.0, address="井冈山游客服务中心旁", lat=26.5735, lng=114.1795, rating=4.1, is_pingti=False)
            jgs_play = Merchant(destination_id=jgs.id, name="红色实景演出套票", category="play", price_level=198.0, address="井冈山实景演出剧场", lat=26.5700, lng=114.1830, rating=4.0, is_pingti=False)
            db.add_all([jgs_hotel, jgs_food, jgs_play])
            db.commit()
            
            jgs_pt_hotel = Merchant(destination_id=jgs.id, name="茨坪老街研学客栈", category="lodging", price_level=62.0, address="茨坪老街", lat=26.5720, lng=114.1760, rating=4.6, is_pingti=True, pingti_target_id=jgs_hotel.id)
            jgs_pt_food = Merchant(destination_id=jgs.id, name="神山村客家农家菜", category="food", price_level=25.0, address="神山村", lat=26.5810, lng=114.1620, rating=4.8, is_pingti=True, pingti_target_id=jgs_food.id)
            jgs_pt_food2 = Merchant(destination_id=jgs.id, name="井冈山红米饭南瓜汤", category="food", price_level=15.0, address="大井村", lat=26.5760, lng=114.1700, rating=4.9, is_pingti=True, pingti_target_id=jgs_food.id)
            jgs_pt_play = Merchant(destination_id=jgs.id, name="黄洋界徒步研学线路（自助讲解）", category="play", price_level=20.0, address="黄洋界哨口", lat=26.5820, lng=114.1650, rating=4.7, is_pingti=True, pingti_target_id=jgs_play.id)
            db.add_all([jgs_pt_hotel, jgs_pt_food, jgs_pt_food2, jgs_pt_play])
            db.commit()
            
            # 针对 PostgreSQL 写入 PostGIS 点数据
            if IS_POSTGRES:
                from geoalchemy2.elements import WKTElement
                all_merchants = db.query(Merchant).all()
                for m in all_merchants:
                    # 使用 ST_GeomFromText 转换
                    db.execute(text("UPDATE merchants SET geom = ST_SetSRID(ST_MakePoint(:lng, :lat), 4326) WHERE id = :id"), 
                               {"lng": m.lng, "lat": m.lat, "id": m.id})
                db.commit()
                
            logger.info("Database seed data populated successfully.")
    except Exception as e:
        logger.error(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

# ==========================================
# API 路由实现
# ==========================================

@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "Welcome to TravelAgent API. Database fallback active: " + ("PostgreSQL" if IS_POSTGRES else "SQLite")
    }

# 1. 创建用户/登录模拟
@app.post("/api/v1/users", response_model=UserOut)
def get_or_create_user(user_in: UserCreate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.nickname == user_in.nickname).first()
    if not user:
        user = User(nickname=user_in.nickname, avatar_url=user_in.avatar_url)
        db.add(user)
        db.commit()
        db.refresh(user)
    return user

# 1.5 依据预算推荐目的地
@app.get("/api/v1/destinations/recommend", response_model=List[DestinationOut])
def recommend_destinations(budget: float, days: int = 3, db: Session = Depends(get_db)):
    # 按照 每日平均预算 = budget / days 计算
    # 筛选出 avg_daily_cost <= daily_budget 的目的地
    daily_budget = budget / days if days > 0 else budget
    destinations = db.query(Destination).filter(Destination.avg_daily_cost <= daily_budget).order_by(Destination.avg_daily_cost.asc()).all()
    # 如果没有找到低于均价的，作为兜底推荐所有目的地中最便宜的
    if not destinations:
        destinations = db.query(Destination).order_by(Destination.avg_daily_cost.asc()).limit(2).all()
    return destinations

# 2. 智能生成行程与预算计划
@app.post("/api/v1/plans/generate", response_model=PlanGenerateResponse)
async def generate_plan(plan_in: PlanCreate, db: Session = Depends(get_db)):
    # 获取目的地
    dest = db.query(Destination).filter(Destination.name == plan_in.destination_name).first()
    if not dest:
        # 如果物价库里没有该目的地，则动态生成一个（极值处理：降级为省级/邻近中值）
        dest = Destination(
            name=plan_in.destination_name,
            province="未知",
            city=plan_in.destination_name,
            lat=30.0,
            lng=104.0,
            avg_daily_cost=120.0
        )
        db.add(dest)
        db.commit()
        db.refresh(dest)

    # 1. 预算黄金比例分配
    daily_budgets_dict = calculate_daily_budgets(plan_in.total_budget, plan_in.days, plan_in.preference)
    
    # 2. 存入数据库旅行计划主表
    plan = TravelPlan(
        user_id=plan_in.user_id,
        destination_id=dest.id,
        total_budget=plan_in.total_budget,
        days=plan_in.days,
        preference=plan_in.preference,
        status="active"
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)

    # 3. 存入每日明细预算表
    db_daily_budgets = []
    for day in range(1, plan_in.days + 1):
        db_daily = DailyBudget(
            plan_id=plan.id,
            day_number=day,
            lodging_budget=daily_budgets_dict["lodging"],
            food_budget=daily_budgets_dict["food"],
            travel_budget=daily_budgets_dict["travel"],
            play_budget=daily_budgets_dict["play"],
            reserve_budget=daily_budgets_dict["reserve"]
        )
        db.add(db_daily)
        db_daily_budgets.append(db_daily)
    db.commit()

    # 4. 调用大模型（或 Mock Fallback）生成行程节点明细
    daily_budgets_list = []
    for db_b in db_daily_budgets:
        daily_budgets_list.append({
            "lodging_budget": float(db_b.lodging_budget),
            "food_budget": float(db_b.food_budget),
            "travel_budget": float(db_b.travel_budget),
            "play_budget": float(db_b.play_budget),
            "reserve_budget": float(db_b.reserve_budget),
        })
        
    itinerary_data = await generate_itinerary_with_llm(
        destination=plan_in.destination_name,
        days=plan_in.days,
        daily_budgets=daily_budgets_list,
        preference=plan_in.preference
    )

    # 封装返回格式
    daily_budgets_out = []
    for db_b in db_daily_budgets:
        daily_budgets_out.append(DailyBudgetOut(
            day_number=db_b.day_number,
            lodging_budget=float(db_b.lodging_budget),
            food_budget=float(db_b.food_budget),
            travel_budget=float(db_b.travel_budget),
            play_budget=float(db_b.play_budget),
            reserve_budget=float(db_b.reserve_budget)
        ))

    return PlanGenerateResponse(
        plan_id=plan.id,
        destination=plan_in.destination_name,
        total_budget=plan_in.total_budget,
        daily_budgets=daily_budgets_out,
        itinerary=itinerary_data
    )

# 3. 提交记账流水并核算风控告警
@app.post("/api/v1/expenses", response_model=ExpenseResponse)
def create_expense(expense_in: ExpenseCreate, db: Session = Depends(get_db)):
    # 查找主行程
    plan = db.query(TravelPlan).filter(TravelPlan.id == expense_in.plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Travel plan not found")

    # 1. 记录开销流水
    expense = Expense(
        plan_id=expense_in.plan_id,
        day_number=expense_in.day_number,
        category=expense_in.category,
        amount=expense_in.amount,
        description=expense_in.description
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)

    # 2. 风控机制核算
    # 计算当前天、当前类别下，已支出的额度之和
    spent_sum = db.query(func.sum(Expense.amount)).filter(
        Expense.plan_id == expense_in.plan_id,
        Expense.category == expense_in.category
    ).scalar() or Decimal(0.0)

    # 获取预算限制
    # 这里为了风控对比，我们对比整个行程在该类目的预算（或均摊到每日的预算）
    # 在本实现中，对比日均或者总计分类预算。我们对比每日的单项分类预算配置：
    daily_budget_item = db.query(DailyBudget).filter(
        DailyBudget.plan_id == expense_in.plan_id,
        DailyBudget.day_number == expense_in.day_number
    ).first()

    # 默认值保护
    budget_limit = Decimal(100.0)
    if daily_budget_item:
        if expense_in.category == "lodging":
            budget_limit = daily_budget_item.lodging_budget
        elif expense_in.category == "food":
            budget_limit = daily_budget_item.food_budget
        elif expense_in.category == "travel":
            budget_limit = daily_budget_item.travel_budget
        elif expense_in.category == "play":
            budget_limit = daily_budget_item.play_budget
        else:
            budget_limit = daily_budget_item.reserve_budget

    alert_triggered = False
    alert_level = "green"
    alert_message = "当前消费良好，继续保持！"

    # 计算占比百分比
    ratio = float(spent_sum / budget_limit) if budget_limit > 0 else 1.0

    if ratio >= 1.0:
        alert_triggered = True
        alert_level = "red"
        alert_message = f"您的【{expense_in.category}】预算已超支！已开启红色熔断，系统将为您限制高额推荐并全力搜索平替商户。"
    elif ratio >= 0.8:
        alert_triggered = True
        alert_level = "yellow"
        alert_message = f"注意！您的【{expense_in.category}】预算消耗已达 {int(ratio*100)}%！建议点击下方卡片开启平替模式。"

    return ExpenseResponse(
        expense_id=expense.id,
        category_budget=float(budget_limit),
        category_spent=float(spent_sum),
        alert_triggered=alert_triggered,
        alert_level=alert_level,
        alert_message=alert_message
    )

# 3.1 查询记账流水（可按方案筛选）
@app.get("/api/v1/expenses", response_model=List[ExpenseOut])
def list_expenses(plan_id: str = None, db: Session = Depends(get_db)):
    query = db.query(Expense)
    if plan_id:
        query = query.filter(Expense.plan_id == plan_id)
    return query.order_by(Expense.created_at).all()

# 3.2 修改单笔记账（金额 / 备注 / 分类）
@app.put("/api/v1/expenses/{expense_id}", response_model=ExpenseOut)
def update_expense(expense_id: str, expense_in: ExpenseUpdate, db: Session = Depends(get_db)):
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    if expense_in.amount is not None:
        expense.amount = expense_in.amount
    if expense_in.description is not None:
        expense.description = expense_in.description
    if expense_in.category is not None:
        expense.category = expense_in.category
    db.commit()
    db.refresh(expense)
    return expense

# 3.3 撤回单笔记账
@app.delete("/api/v1/expenses/{expense_id}")
def delete_expense(expense_id: str, db: Session = Depends(get_db)):
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    db.delete(expense)
    db.commit()
    return {"ok": True, "deleted_id": expense_id}

# 4. 获取 LBS 实时平替列表
@app.get("/api/v1/merchants/pingti", response_model=PingtiResponse)
def get_pingti(lat: float, lng: float, category: str, limit: int = 5, db: Session = Depends(get_db)):
    results = get_pingti_recommendations(db, lat, lng, category, limit)
    
    pingti_out = []
    for r in results:
        pingti_out.append(PingtiResponseItem(
            merchant_id=r["merchant_id"],
            name=r["name"],
            distance_meters=r["distance_meters"],
            price=r["price"],
            rating=r["rating"],
            saved_amount=r["saved_amount"],
            saved_percentage=r["saved_percentage"]
        ))
        
    return PingtiResponse(pingti_list=pingti_out)

# 5. 获取行后炫数盘多维战报
@app.get("/api/v1/plans/{plan_id}/report", response_model=PlanReportResponse)
def get_plan_report(plan_id: str, db: Session = Depends(get_db)):
    plan = db.query(TravelPlan).filter(TravelPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Travel plan not found")

    # 计算各项预算总额与实际消费总额
    # 预算总额
    budgets = db.query(DailyBudget).filter(DailyBudget.plan_id == plan_id).all()
    total_lodging_b = float(sum(b.lodging_budget for b in budgets) or 0.0)
    total_food_b = float(sum(b.food_budget for b in budgets) or 0.0)
    total_travel_b = float(sum(b.travel_budget for b in budgets) or 0.0)
    total_play_b = float(sum(b.play_budget for b in budgets) or 0.0)
    total_reserve_b = float(sum(b.reserve_budget for b in budgets) or 0.0)
    
    # 实际花费
    expenses = db.query(Expense).filter(Expense.plan_id == plan_id).all()
    spent_lodging = float(sum(e.amount for e in expenses if e.category == "lodging") or 0.0)
    spent_food = float(sum(e.amount for e in expenses if e.category == "food") or 0.0)
    spent_travel = float(sum(e.amount for e in expenses if e.category == "travel") or 0.0)
    spent_play = float(sum(e.amount for e in expenses if e.category == "play") or 0.0)
    spent_other = float(sum(e.amount for e in expenses if e.category == "other") or 0.0)
    
    total_spent = float(sum(e.amount for e in expenses) or 0.0)
    total_budget_limit = float(plan.total_budget)
    
    saved_total = float(max(0.0, total_budget_limit - total_spent))
    saving_ratio = float(saved_total / total_budget_limit) if total_budget_limit > 0 else 0.0
    
    # 计算“聪明分” (评分算法)
    # 基础分 80 分。省钱了加分，超支了扣分。平替点击率高加分。
    smart_score = 80
    if saved_total > 0:
        smart_score += int(saving_ratio * 100)
    else:
        smart_score -= int(abs(total_budget_limit - total_spent) / total_budget_limit * 100)
    
    smart_score = max(50, min(100, smart_score)) # 约束在 50-100 之间
    
    # 根据聪明分生成勋章徽章
    if smart_score >= 95:
        badge = "神级省钱特工"
    elif smart_score >= 85:
        badge = "平替挖掘大师"
    elif smart_score >= 75:
        badge = "理性消费达人"
    else:
        badge = "糊涂出游者"

    category_breakdown = {
        "lodging": CategoryReportItem(budget=float(total_lodging_b), spent=float(spent_lodging)),
        "food": CategoryReportItem(budget=float(total_food_b), spent=float(spent_food)),
        "travel": CategoryReportItem(budget=float(total_travel_b), spent=float(spent_travel)),
        "play": CategoryReportItem(budget=float(total_play_b), spent=float(spent_play)),
        "other": CategoryReportItem(budget=float(total_reserve_b), spent=float(spent_other))
    }

    return PlanReportResponse(
        plan_id=plan_id,
        total_budget=float(total_budget_limit),
        actual_spent=float(total_spent),
        saved_total=saved_total,
        saving_ratio=saving_ratio,
        smart_score=smart_score,
        badge=badge,
        category_breakdown=category_breakdown
    )


# ==========================================
# 研学产品设计 (Research Plan) 接口
# ==========================================
def _project_payload(project: ResearchProject) -> Dict[str, Any]:
    return {
        "project_id": project.id,
        "destination": project.destination,
        "days": project.days,
        "season": project.season,
        "major": project.major,
        "interests": json.loads(project.interests or "[]"),
        "focus_dimensions": json.loads(project.focus_dimensions or "[]"),
        "people_count": project.people_count,
        "teacher_count": project.teacher_count,
        "spec": json.loads(project.spec_json or "{}"),
        "budget": json.loads(project.budget_json or "{}"),
        "itinerary": json.loads(project.itinerary_json or "[]"),
    }


def _material_payload(material: ResearchMaterial) -> Dict[str, Any]:
    return {
        "id": material.id,
        "type": material.type,
        "title": material.title,
        "content": material.content,
        "meta": json.loads(material.meta_json or "{}"),
    }


@app.post("/api/v1/research/plans/generate", response_model=ResearchPlanOut)
async def generate_research_plan(payload: ResearchPlanCreate, db: Session = Depends(get_db)):
    data = await build_research_plan(
        destination=payload.destination_name,
        days=payload.days,
        major=payload.major,
        interests=payload.interests,
        focus=payload.focus_dimensions,
        season=payload.season,
        total_budget=payload.total_budget,
        people=payload.people_count,
        teachers=payload.teacher_count,
        research_type=payload.research_type,
        requirements=payload.requirements,
    )

    project = ResearchProject(
        user_id=payload.user_id,
        destination=payload.destination_name,
        days=payload.days,
        season=payload.season,
        major=payload.major,
        interests=json.dumps(payload.interests, ensure_ascii=False),
        focus_dimensions=json.dumps(payload.focus_dimensions, ensure_ascii=False),
        total_budget=payload.total_budget,
        people_count=payload.people_count,
        teacher_count=payload.teacher_count,
        status="generated",
        spec_json=json.dumps(data["spec"], ensure_ascii=False),
        budget_json=json.dumps(data["budget"], ensure_ascii=False),
        itinerary_json=json.dumps(data["itinerary"], ensure_ascii=False),
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _project_payload(project)


@app.get("/api/v1/research/plans/{project_id}", response_model=ResearchPlanOut)
def get_research_plan(project_id: str, db: Session = Depends(get_db)):
    project = db.query(ResearchProject).filter(ResearchProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Research project not found")
    return _project_payload(project)


@app.post("/api/v1/research/plans/{project_id}/materials", response_model=MaterialListOut)
def generate_research_materials(project_id: str, req: MaterialGenerateRequest, db: Session = Depends(get_db)):
    project = db.query(ResearchProject).filter(ResearchProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Research project not found")

    requested = req.types or MATERIAL_TYPES
    unknown = [t for t in requested if t not in BUILDERS]
    if unknown:
        raise HTTPException(status_code=400, detail=f"Unknown material types: {unknown}")

    bundle = _project_payload(project)
    results = []
    for mtype in requested:
        title, content, meta = BUILDERS[mtype](bundle)
        material = db.query(ResearchMaterial).filter(
            ResearchMaterial.project_id == project_id,
            ResearchMaterial.type == mtype,
        ).first()
        if not material:
            material = ResearchMaterial(project_id=project_id, type=mtype)
            db.add(material)
        material.title = title
        material.content = content
        material.meta_json = json.dumps(meta, ensure_ascii=False)
        db.commit()
        db.refresh(material)
        results.append(material)

    return {"project_id": project_id, "materials": [_material_payload(m) for m in results]}


@app.get("/api/v1/research/materials/{material_id}", response_model=MaterialOut)
def get_research_material(material_id: str, db: Session = Depends(get_db)):
    material = db.query(ResearchMaterial).filter(ResearchMaterial.id == material_id).first()
    if not material:
        raise HTTPException(status_code=404, detail="Material not found")
    return _material_payload(material)
