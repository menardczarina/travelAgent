import logging
from typing import Dict, List, Any

from services.llm import generate_research_itinerary_with_llm

logger = logging.getLogger(__name__)

SEASON_FACTORS = {
    "平日": 1.0,
    "周末": 1.1,
    "寒假": 1.05,
    "暑假": 1.15,
    "五一": 1.25,
    "国庆": 1.25,
}

SEASON_TIPS = {
    "平日": ["工作日景区人流少，适合深度访谈与岗位见习", "部分场馆周一闭馆，需提前核对开放时间"],
    "周末": ["周末景区人流上升，建议错峰安排室内课程", "提前 3 天预订住宿可稳定均价"],
    "寒假": ["冬季早晚温差大，户外调研建议安排在午后", "寒假亲子客流多，职业体验需提前预约"],
    "暑假": ["暑期为研学旺季，住宿与门票价格上浮约 15%", "高温时段安排室内工作坊，注意防暑补水"],
    "五一": ["五一假期客流高峰，价格上浮约 25%，务必提前锁价", "热门景区建议预约早场，避开 10:00-15:00 高峰"],
    "国庆": ["国庆假期客流高峰，价格上浮约 25%，需提前 2 周预订", "交通票务紧张，建议统一购票并预留机动时间"],
}

MAJOR_LIBRARY = {
    "旅游管理": {
        "careers": ["文旅产品经理", "景区运营专员", "研学旅行指导师"],
        "skills": ["研学课程设计工作坊", "景区动线调研与复盘", "文旅直播带练"],
    },
    "酒店管理": {
        "careers": ["酒店运营主管", "民宿主理人", "会务统筹"],
        "skills": ["服务流程观察表实操", "房态与收益管理沙盘", "客户体验访谈技巧"],
    },
    "数字媒体艺术": {
        "careers": ["短视频编导", "视觉设计师", "新媒体运营"],
        "skills": ["短视频拍摄剪辑实操", "AI 生图与视觉合成", "账号内容矩阵设计"],
    },
    "数字媒体技术": {
        "careers": ["数字内容工程师", "交互设计师", "虚拟现实开发"],
        "skills": ["AI 数字人制作", "交互原型快速搭建", "多媒体素材自动化处理"],
    },
    "电子商务": {
        "careers": ["电商运营", "直播带货主播", "选品专员"],
        "skills": ["直播间搭建与话术演练", "选品与定价策略", "店铺数据复盘"],
    },
    "市场营销": {
        "careers": ["品牌策划", "市场调研分析师", "活动运营"],
        "skills": ["消费者访谈与问卷设计", "营销活动方案路演", "数据可视化复盘"],
    },
    "学前教育": {
        "careers": ["幼儿园教师", "研学活动带领员", "儿童内容策划"],
        "skills": ["儿童活动带领技巧", "研学手册儿童版设计", "安全预案演练"],
    },
    "大数据与会计": {
        "careers": ["财务分析专员", "成本核算员", "经营数据分析"],
        "skills": ["成本测算表搭建", "经营数据看板制作", "预算偏差分析"],
    },
    "计算机应用技术": {
        "careers": ["前端开发", "数据分析师", "AI 应用工程师"],
        "skills": ["AI 编程助手实操", "数据抓取与清洗", "原型工具快速开发"],
    },
    "汉语言文学": {
        "careers": ["内容编辑", "文案策划", "文化解说员"],
        "skills": ["解说词撰写工作坊", "故事化文案训练", "新媒体标题优化"],
    },
    "视觉传达设计": {
        "careers": ["品牌设计师", "文创产品设计", "插画师"],
        "skills": ["文创视觉提案", "海报版式实操", "AI 辅助设计工作流"],
    },
    "环境艺术设计": {
        "careers": ["展陈设计师", "空间软装设计", "文旅场景设计"],
        "skills": ["展陈动线测绘", "空间速写与提案", "材料与工艺认知"],
    },
    "会展策划与管理": {
        "careers": ["会展策划", "活动执行", "场馆运营"],
        "skills": ["活动流程排期表", "现场执行分工演练", "展会调研报告"],
    },
    "人工智能技术应用": {
        "careers": ["AI 训练师", "智能产品运营", "数据标注工程师"],
        "skills": ["提示词工程工作坊", "AI 数字人短视频制作", "模型效果评测"],
    },
}

DEFAULT_MAJOR = {
    "careers": ["文旅运营专员", "新媒体运营", "研学导师"],
    "skills": ["AI 工具实操", "短视频制作", "调研与复盘"],
}

INTEREST_LIBRARY = {
    "非遗手作": ("非遗技艺传承与创新", "竹编/蜀绣工坊动手体验，产出小样作品"),
    "乡村文旅": ("乡村文旅运营", "村落业态调研与主理人访谈"),
    "数字营销": ("数字营销与新媒体", "账号定位、选题与投放策略"),
    "短视频创作": ("短视频内容生产", "脚本-拍摄-剪辑全流程演练"),
    "直播电商": ("直播电商实操", "选品、话术与直播间搭建"),
    "AI工具": ("AI 工具提效", "提示词与自动化工作流"),
    "AI数字人": ("AI 数字人与虚拟形象", "数字人形象与口播视频制作"),
    "数据分析": ("数据复盘与分析", "消费数据整理与可视化"),
    "研学课程设计": ("研学课程设计", "任务卡与评价量规设计"),
    "文旅IP孵化": ("文旅 IP 孵化", "IP 形象与文创衍生设计"),
}

DESTINATION_SCENES = {
    "成都": [
        ("青神竹编非遗工坊", "中国竹编艺术之乡，跟随省级传承人学习竹编技艺与产品创新"),
        ("道明竹艺村", "观察竹艺村落的文旅运营、业态布局与村民共益模式"),
        ("宽窄巷子运营中心", "文旅街区商业动线与业态组合的岗位见习"),
        ("四川博物院文创部", "博物馆文创开发与 IP 授权案例研学"),
        ("东郊记忆数字文创园", "数字内容企业、短视频基地参观与访谈"),
        ("春熙路商圈", "青年消费市场田野调查与客群访谈"),
    ],
    "井冈山": [
        ("井冈山革命博物馆", "红色展陈叙事与研学课程设计案例"),
        ("茨坪毛泽东同志旧居", "红色讲解词撰写与现场解说岗位体验"),
        ("黄洋界哨口", "山岳型景区客流管理与研学动线设计"),
        ("茅坪八角楼与龙江书院", "红色文旅 IP 与文创衍生开发调研"),
        ("神山村", "乡村文旅运营、村民共益模式与主理人访谈"),
        ("大井朱毛旧居与红军标语", "红色史料田野采集与讲解词创作"),
    ],
}

# 研学类型优先于目的地：策划页显式选择的类型决定使用哪套场景库
RESEARCH_TYPE_SCENES = {
    "红色研学": DESTINATION_SCENES["井冈山"],
    "非遗研学": DESTINATION_SCENES["成都"],
}

DEFAULT_SCENES = [
    ("当地文旅局/文旅企业", "行业岗位见习与职业访谈"),
    ("研学实践工坊", "地方文化体验与从业者访谈"),
    ("文创园区", "数字文创企业考察"),
    ("知名景区", "景区运营模式调研"),
    ("新媒体直播基地", "短视频与直播实践"),
]

FOCUS_DIMENSIONS = ["职业体验", "专业拓展", "硬核技能"]

HARD_SKILL_WORKSHOPS = [
    ("AI 工具提效工作坊", "用 AI 完成资料检索、提纲生成与文案初稿", "产出一份 AI 辅助调研提纲"),
    ("短视频拍摄剪辑实操", "手机运镜、分镜设计与剪映快速成片", "产出 30 秒研学 Vlog 一条"),
    ("直播带货演练", "选品、话术与直播间流程模拟", "完成 10 分钟模拟直播"),
    ("数据复盘工作坊", "消费数据整理、图表制作与洞察输出", "产出一页数据看板"),
    ("AI 数字人制作", "数字人形象设定与口播视频生成", "产出 15 秒数字人口播视频"),
    ("研学手册排版工作坊", "图文排版与信息层级设计", "产出个人研学手册样张"),
]

BUDGET_ITEMS = [
    ("transport", "交通出行", 0.16),
    ("lodging", "住宿", 0.24),
    ("food", "餐饮", 0.18),
    ("course", "课程与门票", 0.20),
    ("insurance", "保险", 0.02),
    ("materials", "研学物料", 0.03),
    ("mentor", "导师与讲解", 0.09),
    ("reserve", "机动预备", 0.08),
]

DAY_THEMES = [
    "开营导入 · 职业初见",
    "职业体验 · 岗位跟随",
    "专业拓展 · 田野调研",
    "硬核技能 · 工具实战",
    "专业拓展 · 案例深研",
    "硬核技能 · 内容生产",
]


def _major_profile(major: str) -> Dict[str, List[str]]:
    return MAJOR_LIBRARY.get(major, DEFAULT_MAJOR)


def _interest_modules(interests: List[str]) -> List[Dict[str, str]]:
    modules = []
    for name in interests:
        if name in INTEREST_LIBRARY:
            module, hint = INTEREST_LIBRARY[name]
            modules.append({"name": name, "module": module, "hint": hint})
        elif str(name).strip():
            modules.append({
                "name": name,
                "module": f"{name}主题探究",
                "hint": f"围绕「{name}」开展实地调研、案例拆解与成果产出",
            })
    if not modules:
        for name in ["乡村文旅", "短视频创作"]:
            module, hint = INTEREST_LIBRARY[name]
            modules.append({"name": name, "module": module, "hint": hint})
    return modules


def build_spec(
    major: str, interests: List[str], focus: List[str], season: str,
    research_type: str = "", requirements: str = "",
) -> Dict[str, Any]:
    profile = _major_profile(major)
    modules = _interest_modules(interests)
    req_text = str(requirements or "")
    for _sep in "；;。":
        req_text = req_text.replace(_sep, chr(10))
    custom_requirements = [x.strip() for x in req_text.splitlines() if x.strip()]
    return {
        "major": major,
        "research_type": research_type or "",
        "custom_requirements": custom_requirements,
        "careers": profile["careers"],
        "interest_modules": [m["module"] for m in modules],
        "hard_skills": profile["skills"],
        "season": season,
        "season_tips": SEASON_TIPS.get(season, SEASON_TIPS["平日"]),
        "assessment": [
            "岗位观察记录完整性（30%）",
            "研学成果作品质量（30%）",
            "团队协作与表达（20%）",
            "数据与复盘严谨度（20%）",
        ],
    }


def build_budget(total_budget: float, people: int, teachers: int, season: str) -> Dict[str, Any]:
    factor = SEASON_FACTORS.get(season, 1.0)
    items = []
    for key, label, ratio in BUDGET_ITEMS:
        amount = round(total_budget * ratio, 2)
        items.append({"key": key, "label": label, "ratio": ratio, "amount": amount})

    notes = [
        f"{season}出行价格系数 {factor:.2f}，住宿、门票与课程已按旺季上浮计入",
        f"按 {people} 名学生 + {teachers} 名带队老师核算，人均 = 团队总价 / 学生人数",
        "导师与讲解费按团队整包计入，不随人数线性增长",
        "机动预备金用于临时加场、交通改签与应急支出",
    ]
    return {
        "total_budget": round(total_budget, 2),
        "per_person": round(total_budget / people, 2) if people else total_budget,
        "people_count": people,
        "teacher_count": teachers,
        "season_factor": factor,
        "items": items,
        "notes": notes,
    }


def _scenes_for(destination: str, research_type: str = "") -> List[tuple]:
    # 自定义目的地不套用其他城市的具体点位，改用通用场景避免串味
    if destination not in DESTINATION_SCENES:
        return DEFAULT_SCENES
    return RESEARCH_TYPE_SCENES.get(research_type) or DESTINATION_SCENES[destination]


def _activity_cost(course_daily: float, slot: int) -> float:
    if slot == 1:
        return round(course_daily * 0.5, 2)
    if slot == 2:
        return round(course_daily * 0.5, 2)
    return 0.0


def build_itinerary(
    destination: str, days: int, major: str, interests: List[str], focus: List[str],
    research_type: str = "", requirements: str = "",
) -> List[Dict[str, Any]]:
    profile = _major_profile(major)
    modules = _interest_modules(interests)
    scenes = _scenes_for(destination, research_type)
    type_text = f"按「{research_type}」研学类型" if research_type else ""
    req_text = str(requirements or "").strip()
    focus_set = set(focus) if focus else set(FOCUS_DIMENSIONS)

    career = profile["careers"]
    skills = profile["skills"]
    course_daily = 120.0

    itinerary = []
    for d in range(1, days + 1):
        if d == 1:
            theme = "开营导入 · 职业初见"
        elif d == days:
            theme = "成果汇报 · 结营发布"
        else:
            theme = DAY_THEMES[(d - 1) % len(DAY_THEMES)]

        scene_name, scene_desc = scenes[(d - 1) % len(scenes)]
        next_scene_name, next_scene_desc = scenes[d % len(scenes)]
        module = modules[(d - 1) % len(modules)]
        skill_name, skill_desc, skill_task = HARD_SKILL_WORKSHOPS[(d - 1) % len(HARD_SKILL_WORKSHOPS)]

        activities = []
        if d == 1:
            activities.append({
                "time": "09:30",
                "title": "开营破冰 · 研学目标共创",
                "dimension": "职业体验",
                "description": f"围绕「{major}」专业方向{type_text}明确本次研学目标与个人任务清单，完成团队分工。" + (f"带队补充需求：{req_text}。" if req_text else ""),
                "cost": 0.0,
                "task": "完成《研学目标与任务清单》并组内宣读",
            })
            activities.append({
                "time": "14:00",
                "title": f"{scene_name}：行业导入讲座",
                "dimension": "专业拓展",
                "description": scene_desc,
                "cost": _activity_cost(course_daily, 1),
                "task": "记录 3 个行业关键概念与 3 个待调研问题",
            })
        else:
            activities.append({
                "time": "09:30",
                "title": f"{scene_name}：{career[0]}岗位跟随",
                "dimension": "职业体验",
                "description": f"{scene_desc}。跟随一线从业者完成半日岗位见习，访谈职业成长路径。",
                "cost": 0.0,
                "task": f"完成《{career[0]}岗位观察记录表》",
            })
            activities.append({
                "time": "11:00",
                "title": f"{module['module']}：{next_scene_name}实地调研",
                "dimension": "专业拓展",
                "description": f"{module['hint']}。结合{next_scene_desc}，完成主题调研。",
                "cost": _activity_cost(course_daily, 2),
                "task": f"围绕「{module['module']}」产出调研提纲与现场照片 5 张",
            })

        activities.append({
            "time": "15:30" if d == 1 else "14:00",
            "title": skill_name,
            "dimension": "硬核技能",
            "description": f"{skill_desc}（关联专业能力：{skills[(d - 1) % len(skills)]}）。",
            "cost": _activity_cost(course_daily, 2),
            "task": skill_task,
        })

        if d == days:
            activities.append({
                "time": "16:00",
                "title": "成果路演 · 结营发布",
                "dimension": "专业拓展",
                "description": "各组展示研学成果（手册、短视频、文创原型），导师点评并颁发结营证书。",
                "cost": 0.0,
                "task": "完成 5 分钟成果路演与组间互评",
            })
        else:
            activities.append({
                "time": "16:30",
                "title": "每日复盘 · 手册填写",
                "dimension": "职业体验",
                "description": "整理当日观察记录、照片与数据，完成研学手册当日页面。",
                "cost": 0.0,
                "task": "完成研学手册当日页与明日问题清单",
            })

        if not focus_set >= set(FOCUS_DIMENSIONS):
            activities = [a for a in activities if a["dimension"] in focus_set] or activities

        itinerary.append({"day_number": d, "theme": theme, "activities": activities})

    return itinerary


async def build_research_plan(
    destination: str,
    days: int,
    major: str,
    interests: List[str],
    focus: List[str],
    season: str,
    total_budget: float,
    people: int,
    teachers: int,
    research_type: str = "",
    requirements: str = "",
) -> Dict[str, Any]:
    spec = build_spec(major, interests, focus, season, research_type, requirements)
    budget = build_budget(total_budget, people, teachers, season)

    itinerary = await generate_research_itinerary_with_llm(
        destination=destination,
        days=days,
        major=major,
        careers=spec["careers"],
        modules=spec["interest_modules"],
        season=season,
        people=people,
        teachers=teachers,
        research_type=research_type,
        requirements=requirements,
    )
    if not itinerary:
        itinerary = build_itinerary(destination, days, major, interests, focus, research_type, requirements)

    return {"spec": spec, "budget": budget, "itinerary": itinerary}
