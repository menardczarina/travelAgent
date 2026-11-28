import uuid
from sqlalchemy import Column, String, Integer, Numeric, Boolean, DateTime, ForeignKey, Float, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base, IS_POSTGRES

# Dynamically import Geometry if PostgreSQL is used
if IS_POSTGRES:
    from geoalchemy2 import Geometry
else:
    Geometry = None

class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    nickname = Column(String(64), nullable=False)
    avatar_url = Column(String(256))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    plans = relationship("TravelPlan", back_populates="user")


class Destination(Base):
    __tablename__ = "destinations"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(64), nullable=False, unique=True)
    province = Column(String(64), nullable=False)
    city = Column(String(64), nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    avg_daily_cost = Column(Numeric(10, 2), nullable=False, default=150.00)
    
    merchants = relationship("Merchant", back_populates="destination")
    plans = relationship("TravelPlan", back_populates="destination")


class Merchant(Base):
    __tablename__ = "merchants"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(128), nullable=False)
    category = Column(String(32), nullable=False) # food, lodging, travel, play
    price_level = Column(Numeric(10, 2), nullable=False)
    address = Column(String(256))
    
    # Store lat and lng directly for easy access and SQLite compatibility
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    
    # Conditionally define geom for PostgreSQL
    if IS_POSTGRES:
        geom = Column(Geometry(geometry_type="POINT", srid=4326), nullable=False)
    else:
        geom = Column(String, nullable=True) # unused in SQLite fallback
        
    rating = Column(Numeric(2, 1), default=4.0)
    is_pingti = Column(Boolean, nullable=False, default=False)
    pingti_target_id = Column(String, ForeignKey("merchants.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    destination = relationship("Destination", back_populates="merchants")
    
    # Self-referential relationship for pingti targets
    pingti_target = relationship("Merchant", remote_side=[id])


class TravelPlan(Base):
    __tablename__ = "travel_plans"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    destination_id = Column(Integer, ForeignKey("destinations.id"), nullable=False)
    total_budget = Column(Numeric(10, 2), nullable=False)
    days = Column(Integer, nullable=False)
    preference = Column(String(32), nullable=False) # Budget, Comfort, Foodie, Active
    status = Column(String(16), default="planning") # planning, active, completed
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    user = relationship("User", back_populates="plans")
    destination = relationship("Destination", back_populates="plans")
    daily_budgets = relationship("DailyBudget", back_populates="plan", cascade="all, delete-orphan")
    expenses = relationship("Expense", back_populates="plan", cascade="all, delete-orphan")


class DailyBudget(Base):
    __tablename__ = "daily_budgets"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    plan_id = Column(String, ForeignKey("travel_plans.id", ondelete="CASCADE"), nullable=False)
    day_number = Column(Integer, nullable=False)
    lodging_budget = Column(Numeric(10, 2), nullable=False)
    food_budget = Column(Numeric(10, 2), nullable=False)
    travel_budget = Column(Numeric(10, 2), nullable=False)
    play_budget = Column(Numeric(10, 2), nullable=False)
    reserve_budget = Column(Numeric(10, 2), nullable=False)
    
    plan = relationship("TravelPlan", back_populates="daily_budgets")


class Expense(Base):
    __tablename__ = "expenses"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    plan_id = Column(String, ForeignKey("travel_plans.id", ondelete="CASCADE"), nullable=False)
    day_number = Column(Integer, nullable=False)
    category = Column(String(32), nullable=False) # lodging, food, travel, play, other
    amount = Column(Numeric(10, 2), nullable=False)
    description = Column(String(256))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    plan = relationship("TravelPlan", back_populates="expenses")


class ResearchProject(Base):
    __tablename__ = "research_projects"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(64))
    destination = Column(String(64), nullable=False)
    days = Column(Integer, nullable=False)
    season = Column(String(16), nullable=False)
    major = Column(String(64), nullable=False)
    interests = Column(Text, nullable=False, default="[]")
    focus_dimensions = Column(Text, nullable=False, default="[]")
    total_budget = Column(Numeric(10, 2), nullable=False)
    people_count = Column(Integer, nullable=False, default=1)
    teacher_count = Column(Integer, nullable=False, default=0)
    status = Column(String(16), default="generated")
    spec_json = Column(Text)
    budget_json = Column(Text)
    itinerary_json = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    materials = relationship("ResearchMaterial", back_populates="project", cascade="all, delete-orphan")


class ResearchMaterial(Base):
    __tablename__ = "research_materials"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(String, ForeignKey("research_projects.id", ondelete="CASCADE"), nullable=False)
    type = Column(String(32), nullable=False)  # handbook, video_script, poster, cultural_product
    title = Column(String(128), nullable=False)
    content = Column(Text, nullable=False)
    meta_json = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("ResearchProject", back_populates="materials")
