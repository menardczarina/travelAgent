import html
from typing import Any, Dict, Tuple
from .qr_data import QR_DATA_URI

GREEN = "#102A20"
BAMBOO = "#8FC3A3"
GOLD = "#E6C87A"
CREAM = "#F6F3E7"

MATERIAL_TYPES = ["handbook", "video_script", "poster", "cultural_product"]

MATERIAL_TITLES = {
    "handbook": "研学手册",
    "video_script": "短视频脚本",
    "poster": "宣传海报",
    "cultural_product": "数字文创原型",
}


def _e(text: Any) -> str:
    return html.escape(str(text or ""))


# 目的地叙事配置：不同研学项目使用各自的品牌与工艺叙事，避免物料文案串味
DESTINATION_NARRATIVE = {
    "井冈山": {
        "brand": "星火征途", "brand_en": "SPARK JOURNEY · 红色研学职业体验",
        "badge_en": "SPARK JOURNEY · STUDY TOUR", "badge": "红色研学徽章",
        "hook": "革命旧址寻访与红色讲解员跟岗的快剪", "closing": "星火征途，从井冈山出发。",
        "slogan": "以专业之名，赴一场红色之约",
        "notes": ["外环篾金细线环绕，呼应红色研学的星火脉络", "中部经纬编织网格为底纹，叠加结营信息", "色彩取自竹青、篾金与宣纸白，适配校园周边审美"],
    },
}
DEFAULT_NARRATIVE = {
    "brand": "竹梦新生", "brand_en": "BAMBOO DREAM · 大学生职业体验研学",
    "badge_en": "BAMBOO DREAM · STUDY TOUR", "badge": "竹纹徽章",
    "hook": "竹编手指穿篾的快剪", "closing": "竹梦新生，从青神出发。",
    "slogan": "以专业之名，赴一场职业之约",
    "notes": ["外环竹青撞色环形边，呼应青神竹编的竹篾经纬", "中部经纬编织网格为底纹，叠加结营信息", "色彩取自竹青、竹黄与宣纸白，适配校园周边审美"],
}


def _narrative(project: Dict[str, Any]) -> Dict[str, Any]:
    return DESTINATION_NARRATIVE.get(project.get("destination"), DEFAULT_NARRATIVE)


def _plan_title(project: Dict[str, Any]) -> str:
    return f"{_narrative(project)['brand']} · {project['destination']}职业体验研学"


# ==========================================
# 1. 研学手册（可打印 HTML）
# ==========================================
def build_handbook(project: Dict[str, Any]) -> Tuple[str, str, Dict[str, Any]]:
    n = _narrative(project)
    spec = project["spec"]
    budget = project["budget"]
    itinerary = project["itinerary"]
    title = f"{_plan_title(project)}手册"

    schedule_rows = ""
    for day in itinerary:
        for act in day["activities"]:
            schedule_rows += (
                f"<tr><td>D{day['day_number']}</td><td>{_e(act['time'])}</td>"
                f"<td>{_e(act['title'])}</td><td><span class='tag'>{_e(act['dimension'])}</span></td>"
                f"<td>{_e(act['task'])}</td></tr>"
            )

    task_cards = ""
    for day in itinerary:
        acts = "".join(
            f"<li><b>{_e(a['time'])}</b> {_e(a['title'])}<br/>"
            f"<span class='muted'>{_e(a['description'])}</span>"
            f"<div class='write'>现场记录：</div></li>"
            for a in day["activities"]
        )
        task_cards += (
            f"<div class='card'><h3>DAY {day['day_number']} · {_e(day['theme'])}</h3>"
            f"<ul class='tasks'>{acts}</ul></div>"
        )

    assess_rows = "".join(
        f"<tr><td>{_e(item)}</td><td class='blank'></td></tr>" for item in spec["assessment"]
    )
    cost_rows = "".join(
        f"<tr><td>{_e(i['label'])}</td><td>{i['ratio']*100:.0f}%</td><td>¥{i['amount']:.2f}</td></tr>"
        for i in budget["items"]
    )

    type_block = f"<p><b>研学类型：</b>{_e(spec.get('research_type', ''))}</p>" if spec.get('research_type') else ""
    _reqs = spec.get('custom_requirements') or []
    req_block = ("<h2>补充需求（带队填写）</h2><ul>" + "".join(f"<li>{_e(r)}</li>" for r in _reqs) + "</ul>") if _reqs else ""

    body = f"""
<h1 class="cover-title">{_e(n['brand'])}</h1>
<p class="cover-sub">{_e(project['destination'])} · 大学生职业体验研学手册</p>
<div class="cover-meta">
  <p>专业方向：{_e(project['major'])}</p>
  <p>研学时段：{_e(project['season'])} · {project['days']} 天</p>
  <p>团队规模：{project['people_count']} 名学生 + {project['teacher_count']} 名老师</p>
  <p>人均预算：¥{budget['per_person']:.2f}（团队总价 ¥{budget['total_budget']:.2f}）</p>
  <p class="fill">姓　　名：__________　　学　　校：__________　　日　　期：______</p>
</div>
<div class="page-break"></div>

<h2>一、研学目标</h2>
<p>本次研学围绕「{_e(project['major'])}」专业，结合 <b>{_e('、'.join(spec['interest_modules']))}</b> 兴趣主题，
面向 <b>{_e('、'.join(spec['careers']))}</b> 等职业方向，通过职业体验、专业拓展与硬核技能三类任务，
完成一次“能出成果”的职业体验研学。</p>
<ul>
  <li>职业体验：进入真实岗位，完成岗位观察与从业者访谈；</li>
  <li>专业拓展：围绕兴趣主题完成田野调研与案例分析；</li>
  <li>硬核技能：掌握 AI 工具、短视频、数据复盘等可迁移技能。</li>
</ul>
{type_block}{req_block}
<h2>二、日程总览</h2>
<table class="grid">
  <thead><tr><th>天</th><th>时间</th><th>活动</th><th>维度</th><th>任务产出</th></tr></thead>
  <tbody>{schedule_rows}</tbody>
</table>

<h2>三、每日任务卡</h2>
{task_cards}

<h2>四、成果清单</h2>
<ol>
  <li>岗位观察记录表 1 份（不少于 {project['days']} 个岗位）</li>
  <li>主题调研报告或课程设计 1 份</li>
  <li>研学 Vlog 短视频 1 条（30-60 秒）</li>
  <li>文创设计原型或研学手册样张 1 套</li>
  <li>结营 5 分钟路演 PPT</li>
</ol>

<h2>五、评分表</h2>
<table class="grid">
  <thead><tr><th>评价维度</th><th>得分（百分制）</th></tr></thead>
  <tbody>{assess_rows}</tbody>
</table>

<h2>六、费用构成</h2>
<table class="grid">
  <thead><tr><th>科目</th><th>占比</th><th>金额</th></tr></thead>
  <tbody>{cost_rows}</tbody>
</table>
<p class="muted">{_e('；'.join(budget['notes']))}</p>

<h2>七、安全须知</h2>
<ul>
  <li>全程跟随带队老师行动，不得私自离队；</li>
  <li>户外调研注意防晒补水，室内工作坊注意用电安全；</li>
  <li>保管好个人证件与贵重物品，紧急情况第一时间联系带队老师；</li>
  <li>尊重受访者与当地习俗，拍摄前征得对方同意。</li>
</ul>
<p class="muted">时段提示：{_e('；'.join(spec['season_tips']))}</p>

<h2>八、结营寄语</h2>
<p>愿你在真实世界的岗位上，看见专业的另一种打开方式。{_e(n['closing'])}</p>
"""

    content = f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"/>
<title>{title}</title>
<style>
  @page {{ size: A4; margin: 16mm; }}
  body {{ font-family: "Noto Sans SC","Microsoft YaHei",sans-serif; color:#1f2a24; line-height:1.7; background:#fff; }}
  .cover-title {{ font-size:64px; letter-spacing:12px; color:{GREEN}; margin:80px 0 8px; }}
  .cover-sub {{ font-size:20px; color:{BAMBOO}; margin-bottom:40px; }}
  .cover-meta p {{ font-size:15px; margin:10px 0; }}
  .fill {{ margin-top:48px !important; letter-spacing:2px; }}
  .page-break {{ page-break-after: always; }}
  h2 {{ color:{GREEN}; border-left:8px solid {BAMBOO}; padding-left:12px; margin-top:32px; }}
  .card {{ border:1px solid #d8e4dc; border-radius:10px; padding:16px 20px; margin:14px 0; background:{CREAM}; page-break-inside: avoid; }}
  .card h3 {{ margin:0 0 10px; color:{GREEN}; }}
  .tasks li {{ margin-bottom:14px; }}
  .muted {{ color:#5b6b61; font-size:13px; }}
  .write {{ border-bottom:1px dashed #a9bcae; height:26px; margin-top:6px; }}
  table.grid {{ width:100%; border-collapse:collapse; font-size:13px; }}
  table.grid th, table.grid td {{ border:1px solid #cfdcd3; padding:8px; text-align:left; vertical-align:top; }}
  table.grid th {{ background:{GREEN}; color:#fff; }}
  .tag {{ background:{BAMBOO}; color:#fff; border-radius:10px; padding:1px 8px; font-size:12px; white-space:nowrap; }}
  .blank {{ width:30%; }}
</style></head><body>{body}</body></html>"""

    meta = {
        "format": "html-print",
        "pages_estimate": 6 + project["days"],
        "audience": "学生",
        "usage": "浏览器打开后 Ctrl+P 打印或另存为 PDF，可直接进袋发放",
    }
    return title, content, meta


# ==========================================
# 2. 短视频脚本（Markdown 分镜）
# ==========================================
def build_video_script(project: Dict[str, Any]) -> Tuple[str, str, Dict[str, Any]]:
    n = _narrative(project)
    spec = project["spec"]
    itinerary = project["itinerary"]
    title = f"{_plan_title(project)}短视频脚本（抖音/视频号 60 秒）"
    day1 = itinerary[0]["theme"] if itinerary else "职业初见"
    highlights = "、".join(spec["interest_modules"][:2])
    careers = "、".join(spec["careers"][:2])

    shots = [
        ("1", "3s", "特写", f"{n['hook']} + 字幕“大学专业，还能这样学？”", "钩子：3 秒抓住同专业学生", "手持近景，加轻微快推"),
        ("2", "5s", "中景", f"学生在{project['destination']}工坊门口集合，字幕“{project['days']}天，把课堂搬进真实岗位”", "引出研学主线", "交代环境与人"),
        ("3", "10s", "跟拍", f"岗位见习：{careers} 跟随从业者操作，同期声访谈一句", "职业体验真实感", "同期声收音"),
        ("4", "10s", "快剪", f"{highlights}主题调研：问卷、拍照、记录表特写", "专业拓展有方法", "节奏鼓点卡点"),
        ("5", "12s", "屏幕录制", "AI 工具工作坊：提示词输入、短视频剪辑、数据看板生成", "硬核技能可迁移", "录屏+手部特写"),
        ("6", "10s", "全景转特写", "结营路演：小组展示手册与文创原型，导师点评", "成果可视化", "推拉镜头"),
        ("7", "10s", "口播", f"学生出镜：“{project['days']}天，我拿到了岗位观察报告和人生第一支 Vlog。”", "价值总结", "正对镜头，笑"),
        ("8", "5s", "定版", "海报定版 + 二维码 + 字幕“扫码加入下一期研学”", "行动号召", "与海报视觉统一"),
    ]
    table = "\n".join(
        f"| {i} | {dur} | {shot} | {vis} | {goal} | {tip} |" for i, dur, shot, vis, goal, tip in shots
    )

    content = f"""# {title}

## 一、投放定位
- 目标平台：抖音 / 视频号 / 小红书
- 目标受众：{project['major']}等相关专业大学生、带队老师、家长
- 视频时长：60 秒；画幅：9:16 竖屏
- 核心信息：{project['days']} 天真实岗位体验 + 专业调研 + 硬核技能，产出可带走

## 二、分镜脚本
| 镜号 | 时长 | 景别 | 画面内容 | 叙事目标 | 拍摄提示 |
| :-- | :-- | :-- | :-- | :-- | :-- |
{table}

## 三、口播文案
> 你的专业，只在教室里学吗？
> {project['days']} 天，我们把手伸出课本——进工坊、进岗位、进直播间。
> 跟{careers}学真本事，用 AI 和镜头把成果带走。
> {n['brand']}，下一期等你。

## 四、字幕与包装
- 花字关键词：真实岗位 / 硬核技能 / 可带走成果
- 封面标题：把课堂搬进岗位 · {project['days']} 天研学实录
- BGM：轻快节奏鼓点（前 3 秒强节拍，30 秒处转舒缓）

## 五、发布配文与话题
- 文案：{project['season']}不躺平，去{project['destination']}做一次“职业体验官”。{project['major']}的同学们，这份研学攻略请收好。
- 话题标签：#研学 #职业体验 #大学生实践 #{n['brand']} #{project['destination']}研学 #{project['major']}
"""
    meta = {
        "format": "markdown-storyboard",
        "platforms": ["抖音", "视频号", "小红书"],
        "duration_seconds": 60,
        "audience": "互联网营销团队",
        "usage": "复制到剪辑软件的时间线备注，按镜号逐条拍摄",
    }
    return title, content, meta


# ==========================================
# 3. 宣传海报（SVG）
# ==========================================
def build_poster_svg(project: Dict[str, Any]) -> Tuple[str, str, Dict[str, Any]]:
    n = _narrative(project)
    spec = project["spec"]
    budget = project["budget"]
    title = f"{_plan_title(project)}宣传海报"
    major = _e(project["major"])
    season = _e(project["season"])
    dest = _e(project["destination"])
    days = project["days"]
    tags = " · ".join(_e(m) for m in spec["interest_modules"][:2])

    def leaf(x: float, y: float, rot: int, scale: float) -> str:
        return (
            f'<g transform="translate({x},{y}) rotate({rot}) scale({scale})" opacity="0.85">'
            f'<path d="M0,0 C30,-46 96,-52 132,-6 C96,40 34,38 0,0 Z" fill="{BAMBOO}"/>'
            f'<path d="M4,0 C44,-4 92,-6 128,-6" stroke="{CREAM}" stroke-width="2.4" fill="none" opacity="0.7"/>'
            f"</g>"
        )

    content = f"""<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1440" viewBox="0 0 1080 1440">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{GREEN}"/>
      <stop offset="1" stop-color="#071F18"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="{GOLD}"/>
      <stop offset="1" stop-color="#F3E3AE"/>
    </linearGradient>
  </defs>
  <rect width="1080" height="1440" fill="url(#bg)"/>
  {leaf(60, 180, -18, 1.1)}
  {leaf(880, 300, 152, 0.9)}
  {leaf(120, 1180, 24, 0.8)}
  {leaf(920, 1080, 196, 1.0)}
  <text x="90" y="230" font-family="'Noto Serif SC',serif" font-size="96" fill="{CREAM}" letter-spacing="14">{_e(n['brand'])}</text>
  <text x="94" y="292" font-family="sans-serif" font-size="30" fill="{BAMBOO}" letter-spacing="6">{_e(n['brand_en'])}</text>
  <rect x="90" y="330" width="360" height="4" fill="url(#gold)"/>

  <text x="90" y="470" font-family="'Noto Sans SC',sans-serif" font-size="64" font-weight="800" fill="{CREAM}">{dest} · {major}</text>
  <text x="90" y="552" font-family="sans-serif" font-size="40" fill="url(#gold)">{days} 天职业体验营 · {season}班期</text>
  <text x="90" y="620" font-family="sans-serif" font-size="30" fill="#C9D8CE">主题：{tags}</text>

  <g font-family="sans-serif">
    <rect x="90" y="700" width="420" height="150" rx="18" fill="#ffffff14" stroke="{BAMBOO}" stroke-width="2"/>
    <text x="120" y="752" font-size="26" fill="{BAMBOO}">人均预算</text>
    <text x="120" y="818" font-size="52" font-weight="700" fill="{CREAM}">¥{budget['per_person']:.0f}</text>
    <rect x="540" y="700" width="450" height="150" rx="18" fill="#ffffff14" stroke="{BAMBOO}" stroke-width="2"/>
    <text x="570" y="752" font-size="26" fill="{BAMBOO}">团队规模</text>
    <text x="570" y="818" font-size="52" font-weight="700" fill="{CREAM}">{project['people_count']} 人 + {project['teacher_count']} 师</text>
  </g>

  <text x="90" y="960" font-family="sans-serif" font-size="34" fill="{CREAM}">真实岗位 · 专业调研 · 硬核技能 · 成果可带走</text>
  <text x="90" y="1018" font-family="sans-serif" font-size="26" fill="#A7BDB0">AI 工具实操 / 短视频创作 / 文创原型设计，全部进手册</text>

  <g transform="translate(90,1090)">
    <rect width="220" height="220" rx="16" fill="{CREAM}"/>
    <image href="{QR_DATA_URI}" x="21" y="8" width="178" height="178" preserveAspectRatio="xMidYMid meet"/>
    <text x="110" y="211" font-size="19" fill="{GREEN}" font-family="sans-serif" text-anchor="middle">扫码咨询报名</text>
  </g>
  <text x="350" y="1160" font-family="sans-serif" font-size="40" fill="url(#gold)" font-weight="700">{_e(n['slogan'])}</text>
  <text x="350" y="1216" font-family="sans-serif" font-size="26" fill="#A7BDB0">扫码获取完整研学手册与行程方案</text>
  <text x="90" y="1380" font-family="sans-serif" font-size="22" fill="#7E968A">TravelAgent × 文化与管理学院 · 赛前准备材料</text>
</svg>"""
    meta = {
        "format": "svg",
        "width": 1080,
        "height": 1440,
        "usage": "前端可直接预览并导出 PNG，用于公众号首图与线下展架",
    }
    return title, content, meta


# ==========================================
# 4. 数字文创原型（SVG）
# ==========================================
def build_cultural_product_svg(project: Dict[str, Any]) -> Tuple[str, str, Dict[str, Any]]:
    n = _narrative(project)
    spec = project["spec"]
    dest = _e(project["destination"])
    title = f"{_plan_title(project)}数字文创原型（{n['badge']}）"

    weave = ""
    for i in range(-8, 9):
        weave += f'<line x1="{400 + i*36}" y1="150" x2="{400 + i*36}" y2="650" stroke="{GREEN}" stroke-width="2" opacity="0.25"/>'
        weave += f'<line x1="150" y1="{400 + i*36}" x2="650" y2="{400 + i*36}" stroke="{GOLD}" stroke-width="2" opacity="0.30"/>'

    content = f"""<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <defs>
    <radialGradient id="ring" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.72" stop-color="{CREAM}"/>
      <stop offset="0.73" stop-color="{BAMBOO}"/>
      <stop offset="1" stop-color="{GREEN}"/>
    </radialGradient>
    <clipPath id="disc"><circle cx="400" cy="400" r="300"/></clipPath>
  </defs>
  <rect width="800" height="800" fill="#F2EFE4"/>
  <circle cx="400" cy="400" r="360" fill="url(#ring)"/>
  <circle cx="400" cy="400" r="306" fill="{CREAM}"/>
  <g clip-path="url(#disc)">{weave}</g>
  <circle cx="400" cy="400" r="230" fill="none" stroke="{GREEN}" stroke-width="3" stroke-dasharray="10 8"/>
  <text x="400" y="330" text-anchor="middle" font-family="'Noto Serif SC',serif" font-size="58" fill="{GREEN}" letter-spacing="10">{_e(n['brand'])}</text>
  <text x="400" y="392" text-anchor="middle" font-family="sans-serif" font-size="24" fill="{BAMBOO}" letter-spacing="4">{dest} · 职业体验研学</text>
  <text x="400" y="452" text-anchor="middle" font-family="sans-serif" font-size="26" fill="{GREEN}">{_e(project['major'])} · {_e(project['season'])}</text>
  <text x="400" y="508" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#6C7F73">{_e(' / '.join(spec['interest_modules'][:3]))}</text>
  <g font-family="sans-serif" font-size="17" fill="{GREEN}">
    <text x="400" y="132" text-anchor="middle" letter-spacing="6">{_e(n['badge_en'])}</text>
    <text x="400" y="682" text-anchor="middle" letter-spacing="4">{project['days']} 天 · 真实岗位 · 成果可带走</text>
  </g>
</svg>"""
    meta = {
        "format": "svg",
        "width": 800,
        "height": 800,
        "usage": "徽章/冰箱贴/帆布袋印花原型，可导出 PNG 交印厂打样",
        "design_notes": n['notes'],
    }
    return title, content, meta


BUILDERS = {
    "handbook": build_handbook,
    "video_script": build_video_script,
    "poster": build_poster_svg,
    "cultural_product": build_cultural_product_svg,
}
