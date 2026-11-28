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
