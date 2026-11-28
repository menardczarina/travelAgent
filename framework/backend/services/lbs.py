import math
from sqlalchemy import text
from sqlalchemy.orm import Session
from database import IS_POSTGRES
from models import Merchant

# Haversine formula for calculating distance between two lat/lng coordinates in meters (SQLite Fallback)
def haversine_distance(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    R = 6371000.0  # Earth's radius in meters
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lng2 - lng1)
    
    a = (math.sin(delta_phi / 2.0) ** 2 + 
         math.cos(phi1) * math.cos(phi2) * 
         (math.sin(delta_lambda / 2.0) ** 2))
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return R * c

def get_pingti_recommendations(
    db: Session, 
    user_lat: float, 
    user_lng: float, 
    category: str,
    limit: int = 5
):
    """
    基于用户当前坐标推荐 3 公里内的平替商户，并按加权得分（距离、价格节省度、口碑评分）进行排序。
    """
    # 平均常规景区高消费商户单价基准，用以计算平替节省率
    AVG_NORMAL_PRICE = {
        "food": 120.00,
        "lodging": 350.00,
        "play": 150.00,
        "travel": 80.00
    }.get(category, 100.00)
    
    candidates = []
    
    if IS_POSTGRES:
        # PostgreSQL / PostGIS 模式下利用数据库原生空间查询 ST_DWithin 过滤并 ST_Distance 测距
        sql_query = text("""
            SELECT 
                id, 
                name, 
                price_level, 
                rating,
                lat,
                lng,
                ST_Distance(geom, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography) AS distance_meters
            FROM merchants
            WHERE 
                is_pingti = TRUE
                AND category = :category
                AND ST_DWithin(geom, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, 3000)
        """)
        results = db.execute(sql_query, {"lat": user_lat, "lng": user_lng, "category": category}).fetchall()
        
        for row in results:
            candidates.append({
                "id": str(row.id),
                "name": row.name,
                "price": float(row.price_level),
                "rating": float(row.rating),
                "distance": float(row.distance_meters)
            })
    else:
        # SQLite 降级模式：在 Python 代码层过滤和计算地理距离
        # 1. 过滤同类别的平替商户
        db_merchants = db.query(Merchant).filter(
            Merchant.is_pingti == True,
            Merchant.category == category
        ).all()
        
        # 2. 遍历并计算 Haversine 距离
        for m in db_merchants:
            dist = haversine_distance(user_lat, user_lng, m.lat, m.lng)
            if dist <= 3000.0: # 限制 3 公里范围内
                candidates.append({
                    "id": m.id,
                    "name": m.name,
                    "price": float(m.price_level),
                    "rating": float(m.rating),
                    "distance": dist
                })
                
    # 3. 按 PRD 中定义的权重公式计算得分进行加权排序
    # Score = 0.4 * s_dist + 0.4 * s_price + 0.2 * s_rating
    scored_candidates = []
    for c in candidates:
        dist = c["distance"]
        price = c["price"]
        rating = c["rating"]
        
        # 归一化得分 (1.0 代表最完美，0.0 最差)
        s_dist = 1.0 - (dist / 3000.0) if dist <= 3000.0 else 0.0
        s_price = (AVG_NORMAL_PRICE - price) / AVG_NORMAL_PRICE if price < AVG_NORMAL_PRICE else 0.0
        s_rating = (rating - 3.0) / 2.0 if rating >= 3.0 else 0.0
        
        # 综合计算
        score = (0.4 * s_dist) + (0.4 * s_price) + (0.2 * s_rating)
        
        saved_amount = max(0.0, AVG_NORMAL_PRICE - price)
        saved_percentage = saved_amount / AVG_NORMAL_PRICE
        
        scored_candidates.append({
            "merchant_id": c["id"],
            "name": c["name"],
            "distance_meters": int(dist),
            "price": price,
            "rating": rating,
            "saved_amount": round(saved_amount, 2),
            "saved_percentage": round(saved_percentage, 2),
            "score": score
        })
        
    # 按综合得分由高到低降序排列
    scored_candidates.sort(key=lambda x: x["score"], reverse=True)
    return scored_candidates[:limit]
