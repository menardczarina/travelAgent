from pydantic import BaseModel, Field
from typing import List, Optional, Dict
from datetime import datetime

# ==========================================
# User Schemas
# ==========================================
class UserCreate(BaseModel):
    nickname: str
    avatar_url: Optional[str] = None

class UserOut(BaseModel):
    id: str
    nickname: str
    avatar_url: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

# ==========================================
# Destination Schemas
# ==========================================
class DestinationCreate(BaseModel):
    name: str
    province: str
    city: str
    lat: float
    lng: float
    avg_daily_cost: float

class DestinationOut(BaseModel):
    id: int
    name: str
    province: str
    city: str
    lat: float
    lng: float
    avg_daily_cost: float

    class Config:
        from_attributes = True

# ==========================================
# TravelPlan Generation Schemas
# ==========================================
class PlanCreate(BaseModel):
    user_id: str
    destination_name: str
    total_budget: float = Field(..., gt=0)
    days: int = Field(..., ge=1, le=30)
    preference: str = Field("Budget", description="Budget, Comfort, Foodie, Active")

class DailyBudgetOut(BaseModel):
    day_number: int
    lodging_budget: float
    food_budget: float
    travel_budget: float
    play_budget: float
    reserve_budget: float

    class Config:
        from_attributes = True

class ActivityItem(BaseModel):
    time: str
    title: str
    estimated_cost: float
    description: str
    purchase_url: Optional[str] = None

class DayItinerary(BaseModel):
    day_number: int
    activities: List[ActivityItem]

class PlanGenerateResponse(BaseModel):
    plan_id: str
    destination: str
    total_budget: float
    daily_budgets: List[DailyBudgetOut]
    itinerary: List[DayItinerary]

# ==========================================
# Expense / Budget Check Schemas
# ==========================================
class ExpenseCreate(BaseModel):
    plan_id: str
    day_number: int
    category: str = Field(..., description="lodging, food, travel, play, other")
    amount: float = Field(..., gt=0)
    description: Optional[str] = None

class ExpenseResponse(BaseModel):
    expense_id: str
    category_budget: float
    category_spent: float
    alert_triggered: bool
    alert_level: str
    alert_message: str

class ExpenseUpdate(BaseModel):
    amount: Optional[float] = None
    description: Optional[str] = None
    category: Optional[str] = None

class ExpenseOut(BaseModel):
    id: str
    plan_id: str
    day_number: int
    category: str
    amount: float
    description: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ==========================================
# LBS Pingti Schemas
# ==========================================
class PingtiResponseItem(BaseModel):
    merchant_id: str
    name: str
    distance_meters: int
    price: float
    rating: float
    saved_amount: float
    saved_percentage: float

class PingtiResponse(BaseModel):
    pingti_list: List[PingtiResponseItem]

# ==========================================
# Plan Report Schemas
# ==========================================
class CategoryReportItem(BaseModel):
    budget: float
    spent: float

class PlanReportResponse(BaseModel):
    plan_id: str
    total_budget: float
    actual_spent: float
    saved_total: float
    saving_ratio: float
    smart_score: int
    badge: str
    category_breakdown: Dict[str, CategoryReportItem]


# ==========================================
# Research (研学) Schemas
# ==========================================
class ResearchPlanCreate(BaseModel):
    user_id: Optional[str] = None
    destination_name: str = Field(..., description="研学目的地")
    research_type: str = Field("", description="研学类型，如红色研学/非遗研学")
    requirements: str = Field("", description="带队补充需求描述，用于弥补选项不足")
    days: int = Field(..., ge=1, le=15)
    season: str = Field("平日", description="寒假/暑假/五一/国庆/周末/平日")
    major: str = Field(..., description="学生专业")
    interests: List[str] = Field(default_factory=list)
    focus_dimensions: List[str] = Field(default_factory=list, description="职业体验/专业拓展/硬核技能")
    total_budget: float = Field(..., gt=0)
    people_count: int = Field(1, ge=1, le=500)
    teacher_count: int = Field(0, ge=0, le=50)


class ResearchActivity(BaseModel):
    time: str
    title: str
    dimension: str
    description: str
    cost: float
    task: Optional[str] = None


class ResearchDay(BaseModel):
    day_number: int
    theme: str
    activities: List[ResearchActivity]


class CostItem(BaseModel):
    key: str
    label: str
    ratio: float
    amount: float


class ResearchBudget(BaseModel):
    total_budget: float
    per_person: float
    people_count: int
    teacher_count: int
    season_factor: float
    items: List[CostItem]
    notes: List[str]


class ResearchSpec(BaseModel):
    major: str
    careers: List[str]
    interest_modules: List[str]
    hard_skills: List[str]
    season: str
    season_tips: List[str]
    assessment: List[str]


class ResearchPlanOut(BaseModel):
    project_id: str
    destination: str
    days: int
    season: str
    major: str
    interests: List[str]
    focus_dimensions: List[str]
    people_count: int
    teacher_count: int
    spec: ResearchSpec
    budget: ResearchBudget
    itinerary: List[ResearchDay]


class MaterialGenerateRequest(BaseModel):
    types: Optional[List[str]] = Field(None, description="默认生成全部四类物料")


class MaterialOut(BaseModel):
    id: str
    type: str
    title: str
    content: str
    meta: Dict = Field(default_factory=dict)


class MaterialListOut(BaseModel):
    project_id: str
    materials: List[MaterialOut]
