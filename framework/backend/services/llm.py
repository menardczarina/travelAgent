import os
import json
import logging
import httpx
from typing import Dict, List, Any

logger = logging.getLogger(__name__)

# LLM7 Keyless API Endpoint
LLM7_API_URL = "https://api.llm7.io/v1/chat/completions"

def get_mock_itinerary(destination: str, days: int, daily_budgets: List[Dict[str, float]]) -> List[Dict[str, Any]]:
    """
    内置高保真旅行路线 Mock 生成器，用于在 API 失败或离线时作为备用。
    """
    itinerary = []
    
    # 模拟景点推荐池
    attractions = {
        "成都": ["大熊猫繁育研究基地", "宽窄巷子", "锦里古街", "都江堰景区", "人民公园鹤鸣茶社", "春熙路太古里", "杜甫草堂", "武侯祠"],
        "井冈山": ["井冈山革命博物馆", "茨坪毛泽东同志旧居", "黄洋界哨口", "龙潭瀑布群", "茅坪八角楼", "大井朱毛旧居", "神山村", "井冈山会师纪念馆"]
    }
    
    dest_attractions = attractions.get(destination, ["本地特色老街", "城市中央公园", "地标建筑广场", "市井风情古镇", "当地博物馆"])
    
    # 餐饮推荐池
    food_recs = {
        "成都": ["地道老成都担担面", "蜀九香特色火锅", "奎星楼街冷锅串串", "建设路小吃街", "老字号龙抄手"],
        "井冈山": ["神山村客家农家菜", "井冈山红米饭南瓜汤", "客家擂茶体验餐", "井冈翠绿茶点", "茨坪老街米粉"]
    }
    dest_food = food_recs.get(destination, ["当地特色快餐", "本地口碑大排档", "招牌市井老店", "特色小吃街摊位"])
    
    for d in range(1, days + 1):
        day_budget = daily_budgets[d-1] if d-1 < len(daily_budgets) else daily_budgets[-1]
        
        # 分配当天的游玩预算和部分餐饮预算作为行程明细
        play_b = day_budget.get("play_budget", 50.0)
        food_b = day_budget.get("food_budget", 100.0)
        
        # 挑选两个不同的景点和两顿饭
        att1 = dest_attractions[(d * 2) % len(dest_attractions)]
        att2 = dest_attractions[(d * 2 + 1) % len(dest_attractions)]
        fd1 = dest_food[(d * 2) % len(dest_food)]
        fd2 = dest_food[(d * 2 + 1) % len(dest_food)]
        
        activities = [
            {
                "time": "09:30",
                "title": att1,
                "estimated_cost": round(play_b * 0.6, 2),
                "description": f"特惠门票游玩，体验{destination}的核心地标风貌。",
                "purchase_url": f"https://touch.qunar.com/hotel/list?city={destination}&keyword={att1}"
            },
            {
                "time": "12:30",
                "title": fd1,
                "estimated_cost": round(food_b * 0.4, 2),
                "description": "本地口碑极高的特色餐饮，好吃又便宜，避开网红消费溢价。",
                "purchase_url": f"https://h5.ele.me/msite/?key={fd1}"
            },
            {
                "time": "14:30",
                "title": att2,
                "estimated_cost": round(play_b * 0.4, 2),
                "description": "沿途漫步打卡，零门票或特惠学生门票，慢节奏深度体验。",
                "purchase_url": f"https://touch.qunar.com/hotel/list?city={destination}&keyword={att2}"
            },
            {
                "time": "18:30",
                "title": fd2,
                "estimated_cost": round(food_b * 0.6, 2),
                "description": "晚餐享受当地特色菜肴，推荐在市井深巷中探索平替美食。",
                "purchase_url": f"https://h5.ele.me/msite/?key={fd2}"
            },
            {
                "time": "20:30",
                "title": f"{destination}学生党平价住宿（青年旅舍/连锁酒店）",
                "estimated_cost": round(day_budget.get("lodging_budget", 150.0) * 0.6, 2),
                "description": "地铁沿线平价住宿方案，安全卫生，避开景区高价酒店。",
                "purchase_url": f"https://touch.qunar.com/hotel/list?city={destination}"
            }
        ]
        
        itinerary.append({
            "day_number": d,
            "activities": activities
        })
        
    return itinerary

def clean_and_parse_json(text: str) -> dict:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        # find the first newline and slice after it
        first_newline = cleaned.find("\n")
        if first_newline != -1:
            cleaned = cleaned[first_newline:]
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3]
        cleaned = cleaned.strip()
    return json.loads(cleaned)

async def generate_itinerary_with_llm(
    destination: str, 
    days: int, 
    daily_budgets: List[Dict[str, float]], 
    preference: str
) -> List[Dict[str, Any]]:
    """
    调用免费大模型接口生成完全符合预算与偏好的详细旅游路线。若调用失败或超时，自动降级为 Mock 生成器。
    """
    # 模拟微观物价参考，作为 Prompt 输入
    micro_prices_mock = [
        {"item": "本地特色面食", "price_range": "15-25元", "type": "food"},
        {"item": "市井九宫格火锅", "price_range": "50-80元/人", "type": "food"},
        {"item": "大众经济型快捷酒店", "price_range": "120-200元/晚", "type": "lodging"},
        {"item": "本地热门景区特惠门票", "price_range": "20-60元", "type": "play"},
        {"item": "地铁/公交一日卡", "price_range": "10-20元", "type": "travel"}
    ]
    
    # 构造 Prompt
    prompt = f"""
你是一个专业的“旅游+财务”双重AI规划助手。你站在用户的中立买方立场，拒绝一切商家竞价广告。
任务目标：在用户给定的每日预算约束下，规划出一条极具性价比且可执行的行程。

输入信息：
1. 目的地：{destination}
2. 行程天数：{days}
3. 每日各项详细预算限额：{json.dumps(daily_budgets, ensure_ascii=False)}
4. 目的地真实微观物价参考：{json.dumps(micro_prices_mock, ensure_ascii=False)}
5. 旅行风格偏好：{preference}

规划原则：
1. 每一天的各项活动估计支出(estimated_cost)总和必须严格小于或等于这一天的 food_budget 与 play_budget 的总和。
2. 尽可能推荐物价参考中列出的性价比较高、具有地方特色的非网红景点与美食。
3. 必须以 JSON 格式输出，不要包含任何额外的解释说明。

返回的 JSON 格式 Schema 必须严格如下：
{{
  "itinerary": [
    {{
      "day_number": 1,
      "activities": [
        {{
          "time": "09:00",
          "title": "活动或景点名称",
          "estimated_cost": 25.00,
          "description": "活动与省钱策略描述",
          "purchase_url": "模拟购买跳转链接，例如 https://touch.qunar.com/ 等"
        }}
      ]
    }}
  ]
}}
"""

    logger.info(f"Calling LLM7 API for destination: {destination}")
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            payload = {
                "model": "default",
                "messages": [
                    {"role": "system", "content": "You are a helpful travel planner assistant. Always return response in raw JSON format matching the schema requested. No explain text outside the JSON."},
                    {"role": "user", "content": prompt}
                ]
            }
            res = await client.post(LLM7_API_URL, json=payload)
            if res.status_code == 200:
                content = res.json()["choices"][0]["message"]["content"]
                data = clean_and_parse_json(content)
                if "itinerary" in data:
                    logger.info("Successfully generated itinerary via LLM7 API.")
                    return data["itinerary"]
                else:
                    raise ValueError("JSON returned from LLM7 missing 'itinerary' key.")
            else:
                raise ValueError(f"LLM7 returned status code: {res.status_code}")
                
    except Exception as e:
        logger.error(f"LLM7 API request failed or parsed error ({e}). Falling back to local Mock generator.")
        return get_mock_itinerary(destination, days, daily_budgets)


# ==========================================
# Research (研学) LLM Provider — 可插拔，未配置时返回 None 由离线生成器兜底
# ==========================================
def _llm_config():
    base = os.getenv("LLM_BASE_URL")
    key = os.getenv("LLM_API_KEY")
    model = os.getenv("LLM_MODEL", "gpt-4o-mini")
    if not base or not key:
        return None
    return base.rstrip("/"), key, model


async def generate_research_itinerary_with_llm(
    destination: str,
    days: int,
    major: str,
    careers: List[str],
    modules: List[str],
    season: str,
    people: int,
    teachers: int,
    research_type: str = "",
    requirements: str = "",
):
    cfg = _llm_config()
    if not cfg:
        return None

    base, key, model = cfg
    prompt = f"""
你是研学产品设计专家。为大学生设计 {days} 天「{destination}」研学行程（{season}，{people} 名学生 + {teachers} 名老师）。
专业：{major}；职业方向：{careers}；兴趣模块：{modules}。
研学类型：{research_type or '综合研学'}；带队补充需求：{requirements or '无'}。
每天 3-4 个活动，覆盖职业体验、专业拓展、硬核技能三类维度，必须可执行、与专业相关、区别于传统旅游，并尽量呼应研学类型与补充需求。
仅返回 JSON：{{"itinerary":[{{"day_number":1,"theme":"主题","activities":[{{"time":"09:30","title":"名称","dimension":"职业体验|专业拓展|硬核技能","description":"说明","cost":0.0,"task":"学生任务"}}]}}]}}
"""
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.post(
                f"{base}/chat/completions",
                headers={"Authorization": f"Bearer {key}"},
                json={
                    "model": model,
                    "temperature": 0.7,
                    "messages": [
                        {"role": "system", "content": "Return raw JSON only, no markdown."},
                        {"role": "user", "content": prompt},
                    ],
                },
            )
            res.raise_for_status()
            content = res.json()["choices"][0]["message"]["content"]
            data = clean_and_parse_json(content)
            itinerary = data.get("itinerary")
            if not isinstance(itinerary, list) or len(itinerary) != days:
                return None
            for day in itinerary:
                if not isinstance(day.get("activities"), list) or not day["activities"]:
                    return None
            logger.info("Research itinerary generated via configured LLM provider.")
            return itinerary
    except Exception as e:
        logger.warning(f"Research LLM provider failed ({e}), falling back to local generator.")
        return None
