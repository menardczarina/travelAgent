import sys
import os
import unittest
from decimal import Decimal

# Adjust system path to import backend modules
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../framework/backend')))

from fastapi.testclient import TestClient
from main import app
from database import get_db, Base, engine, DATAS_DIR
from sqlalchemy.orm import Session
from models import Destination, Merchant

class TestTravelAgent(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Explicitly ensure tables exist
        Base.metadata.create_all(bind=engine)
        # Use TestClient context manager to trigger FastAPI startup event (seeding data)
        cls.client_context = TestClient(app)
        cls.client = cls.client_context.__enter__()
        
    @classmethod
    def tearDownClass(cls):
        cls.client_context.__exit__(None, None, None)
        
    def test_01_root_endpoint(self):
        """测试根路径"""
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("Welcome to TravelAgent API", response.json()["message"])

    def test_02_create_user(self):
        """测试用户创建"""
        payload = {
            "nickname": "测试小王",
            "avatar_url": "https://example.com/avatar.jpg"
        }
        response = self.client.post("/api/v1/users", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["nickname"], "测试小王")
        self.assertIn("id", data)
        self.user_id = data["id"]
        # Save user_id for subsequent tests
        TestTravelAgent.user_id = self.user_id

    def test_02b_recommend_destinations(self):
        """测试依据预算推荐目的地"""
        # 2000元预算，3天出行，日均约666.67元
        response = self.client.get("/api/v1/destinations/recommend", params={"budget": 2000.0, "days": 3})
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(len(data) >= 1)
        
        # 验证返回的目的地包含成都或井冈山，且价格升序排列
        names = [dest["name"] for dest in data]
        self.assertTrue("成都" in names or "井冈山" in names)
        
        if len(data) >= 2:
            self.assertTrue(data[0]["avg_daily_cost"] <= data[1]["avg_daily_cost"])
            
        # 保存推荐的第一个目的地给后续规划测试使用
        TestTravelAgent.recommended_destination = data[0]["name"]

    def test_03_generate_plan_2000_budget(self):
        """测试行前规划：2000元预算生成行程与酒店推荐"""
        dest_name = getattr(self, "recommended_destination", "成都")
        payload = {
            "user_id": getattr(self, "user_id", "test-user-id"),
            "destination_name": dest_name,
            "total_budget": 2000.0,
            "days": 3,
            "preference": "Budget"
        }
        response = self.client.post("/api/v1/plans/generate", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        
        # 验证行前预算拆分
        self.assertIn("plan_id", data)
        self.assertEqual(data["destination"], dest_name)
        self.assertEqual(data["total_budget"], 2000.0)
        self.assertEqual(len(data["daily_budgets"]), 3)
        
        # 每一天的总预算应当与 2000/3 元相等（四舍五入）
        day_total_budget = float(data["daily_budgets"][0]["lodging_budget"]) + \
                           float(data["daily_budgets"][0]["food_budget"]) + \
                           float(data["daily_budgets"][0]["travel_budget"]) + \
                           float(data["daily_budgets"][0]["play_budget"]) + \
                           float(data["daily_budgets"][0]["reserve_budget"])
        self.assertAlmostEqual(day_total_budget, 2000.0 / 3, places=2)
        
        # 验证行程路线的生成和推荐详情
        self.assertIn("itinerary", data)
        self.assertTrue(len(data["itinerary"]) >= 1)
        
        # 校验行程中是否包含活动描述、时间、估计支出以及跳转预订购买直达链接 (purchase_url)
        day_1 = data["itinerary"][0]
        self.assertTrue(len(day_1["activities"]) > 0)
        
        activity = day_1["activities"][0]
        self.assertIn("time", activity)
        self.assertIn("title", activity)
        self.assertIn("estimated_cost", activity)
        self.assertIn("description", activity)
        self.assertIn("purchase_url", activity) # 包含跳转预订购买的链接
        
        # 确保酒店推荐包含在活动中
        has_lodging_rec = False
        for day in data["itinerary"]:
            for act in day["activities"]:
                title_lower = act["title"].lower()
                desc_lower = act["description"].lower()
                if "酒店" in title_lower or "旅社" in title_lower or "住宿" in title_lower or \
                   "酒店" in desc_lower or "旅社" in desc_lower or "宿" in desc_lower:
                    has_lodging_rec = True
                    break
        self.assertTrue(has_lodging_rec, "行程规划中必须包含住宿/酒店推荐")
        
        # 保存 plan_id 供行中测试使用
        TestTravelAgent.plan_id = data["plan_id"]
        # 保存第一天美食和住宿的每日限额
        TestTravelAgent.day_1_food_budget = data["daily_budgets"][0]["food_budget"]

    def test_04_realtime_expense_and_warning_system(self):
        """测试行中实时记账与80%黄色超支预警/100%红色熔断警告"""
        plan_id = getattr(self, "plan_id", None)
        if not plan_id:
            # If previous test failed, create a quick mock plan_id
            plan_id = "test-plan-id"
            
        food_budget = getattr(self, "day_1_food_budget", 125.0) # 默认 125
        
        # 1. 记一笔消费，使其接近但未达 80% (例如，50元)
        payload1 = {
            "plan_id": plan_id,
            "day_number": 1,
            "category": "food",
            "amount": 50.0,
            "description": "午餐吃炒手"
        }
        res1 = self.client.post("/api/v1/expenses", json=payload1)
        self.assertEqual(res1.status_code, 200)
        data1 = res1.json()
        self.assertFalse(data1["alert_triggered"])
        self.assertEqual(data1["alert_level"], "green")
        
        # 2. 累加消费达到 80% 但小于 100% (比如在 125 预算下，追加 50 元，总额 100 元，占比 80%)
        # 动态计算能够触发 80% 警告的金额
        target_yellow_amount = float(food_budget) * 0.85 - 50.0 # 达到 85%
        payload2 = {
            "plan_id": plan_id,
            "day_number": 1,
            "category": "food",
            "amount": max(10.0, target_yellow_amount),
            "description": "下午茶甜品"
        }
        res2 = self.client.post("/api/v1/expenses", json=payload2)
        self.assertEqual(res2.status_code, 200)
        data2 = res2.json()
        self.assertTrue(data2["alert_triggered"])
        self.assertEqual(data2["alert_level"], "yellow")
        self.assertIn("消耗已达", data2["alert_message"])

        # 3. 累加消费达到 >= 100%，触发红色熔断警告
        payload3 = {
            "plan_id": plan_id,
            "day_number": 1,
            "category": "food",
            "amount": float(food_budget) * 0.3, # 加上之前的消费，必定超支
            "description": "豪华晚餐火锅"
        }
        res3 = self.client.post("/api/v1/expenses", json=payload3)
        self.assertEqual(res3.status_code, 200)
        data3 = res3.json()
        self.assertTrue(data3["alert_triggered"])
        self.assertEqual(data3["alert_level"], "red")
        self.assertIn("已超支", data3["alert_message"])

    def test_05_lbs_pingti_recommendations(self):
        """测试行中超支后，拉取周边 3 公里内的平替商户推荐"""
        # 以成都春熙路坐标进行拉取
        response = self.client.get("/api/v1/merchants/pingti", params={
            "lat": 30.6574,
            "lng": 104.0658,
            "category": "food",
            "limit": 5
        })
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("pingti_list", data)
        self.assertTrue(len(data["pingti_list"]) > 0)
        
        # 校验平替商户详情（包含距离、对比原店省下的金额及比率等）
        pt_item = data["pingti_list"][0]
        self.assertIn("merchant_id", pt_item)
        self.assertIn("name", pt_item)
        self.assertIn("distance_meters", pt_item)
        self.assertIn("price", pt_item)
        self.assertIn("rating", pt_item)
        self.assertIn("saved_amount", pt_item)
        self.assertIn("saved_percentage", pt_item)
        self.assertTrue(pt_item["distance_meters"] <= 3000)

    def test_06_post_trip_report(self):
        """测试行后：炫数盘财务复盘与聪明分计算"""
        plan_id = getattr(self, "plan_id", None)
        if not plan_id:
            plan_id = "test-plan-id"
            
        response = self.client.get(f"/api/v1/plans/{plan_id}/report")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["plan_id"], plan_id)
        self.assertIn("total_budget", data)
        self.assertIn("actual_spent", data)
        self.assertIn("saved_total", data)
        self.assertIn("saving_ratio", data)
        self.assertIn("smart_score", data)
        self.assertIn("badge", data)
        self.assertIn("category_breakdown", data)

if __name__ == "__main__":
    unittest.main()
