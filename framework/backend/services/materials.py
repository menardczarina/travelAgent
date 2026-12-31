import html
from typing import Any, Dict, Tuple
from .qr_data import QR_DATA_URI

GREEN = "#102A20"
BAMBOO = "#8FC3A3"
GOLD = "#E6C87A"
CREAM = "#F6F3E7"

MATERIAL_TYPES = ["handbook", "video_script", "live_script", "poster", "cultural_product"]

MATERIAL_TITLES = {
    "handbook": "研学手册",
    "video_script": "短视频脚本",
    "live_script": "直播脚本",
    "poster": "宣传海报",
    "cultural_product": "数字文创",
}


def _e(text: Any) -> str:
    return html.escape(str(text or ""))


# 目的地叙事配置：不同研学项目使用各自的品牌与工艺叙事，避免物料文案串味
DESTINATION_NARRATIVE = {
    "井冈山": {
        "brand": "星火征途", "brand_en": "SPARK JOURNEY · 红色研学职业体验", "emblem": "star",
        "badge_en": "SPARK JOURNEY · STUDY TOUR", "badge": "红色研学徽章",
        "hook": "革命旧址寻访与红色讲解员跟岗的快剪", "closing": "星火征途，从井冈山出发。",
        "slogan": "以专业之名，赴一场红色之约",
        "notes": ["外环篾金 48 刻线与星芒底纹，呼应红色研学的星火脉络", "弧形英文与结营信息沿圆环排布，中央篾金宋体品牌字为视觉焦点", "深墨绿主盘配米金细线，适配徽章 / 冰箱贴 / 帆布袋印花"],
    },
}
DEFAULT_NARRATIVE = {
    "brand": "竹梦新生", "brand_en": "BAMBOO DREAM · 大学生职业体验研学", "emblem": "bamboo",
    "badge_en": "BAMBOO DREAM · STUDY TOUR", "badge": "竹纹徽章",
    "hook": "竹编手指穿篾的快剪", "closing": "竹梦新生，从青神出发。",
    "slogan": "以专业之名，赴一场职业之约",
    "notes": ["外环篾金 48 刻线与竹叶徽记，呼应青神竹编的经纬秩序", "弧形英文与结营信息沿圆环排布，中央篾金宋体品牌字为视觉焦点", "深墨绿主盘配米金细线，适配徽章 / 冰箱贴 / 帆布袋印花"],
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
# 3. 直播脚本（Markdown 场次流程）
# ==========================================
def build_live_script(project: Dict[str, Any]) -> Tuple[str, str, Dict[str, Any]]:
    n = _narrative(project)
    spec = project["spec"]
    budget = project["budget"]
    itinerary = project["itinerary"]
    title = f"{_plan_title(project)}直播脚本（抖音 / 视频号 90 分钟专场）"
    day1 = itinerary[0]["theme"] if itinerary else "职业初见"
    highlights = "、".join(spec["interest_modules"][:2])
    careers = "、".join(spec["careers"][:2])
    rtype = spec.get("research_type") or "职业体验研学"
    per = round(float(budget.get("per_person") or 0))
    req = f"；带队补充需求：{spec.get('custom_requirements')}" if spec.get("custom_requirements") else ""

    def cell(v: Any) -> str:
        return str(v or "").replace("|", "／").replace("\n", " ")

    segments = [
        ("00:00-05:00", "暖场留人", "目的地空镜 + 研学手册封面贴片", f"自报家门，点出「{project['days']} 天 / {project['major']} / {project['destination']}」三个关键词", "评论扣「专业」领行程表，预告整点福袋"),
        ("05:00-15:00", "方案总览", "行程总览图 + 方案页投屏", f"讲清「{rtype}」定位：{project['days']} 天怎么排、首日主题「{day1}」、可带走哪些成果", "投票：最想听行程 / 费用 / 成果"),
        ("15:00-28:00", "专业与岗位解读", "岗位工作照 + 兴趣模块卡片", f"结合「{highlights}」讲专业拓展，说明跟随「{careers}」做岗位观察的任务单", "评论区收集专业问题，助播汇总"),
        ("28:00-42:00", "行程拆解", "每日行程表 + 手册内页特写", "按首日 / 次日 / 结营拆上午、下午、晚间复盘，说明任务清单与考核方式", "扣「手册」领手册目录页"),
        ("42:00-55:00", "费用与安全保障", "预算结构图 + 住宿交通实拍", f"说明人均约 {per} 元的构成、师生配比、保险与雨天备选{req}", "答疑：费用包含与不含项目"),
        ("55:00-68:00", "嘉宾连麦", "研学导师 / 往期学员连线", "3 分钟真实体验分享，讲一次岗位观察里的具体问题与收获", "连麦提问，弹幕点选下一个问题"),
        ("68:00-78:00", "成果展示", "手册、海报与数字文创设计稿", "展示可带走成果：研学手册、岗位观察记录、短视频作品、数字文创设计稿", "扣「成果」领成果清单"),
        ("78:00-86:00", "预约引导", "报名二维码 + 咨询表单", "讲清预约动作与后续流程，说明名额与时间以正式通知为准", "整点福袋，引导主页预约 / 私信关键词"),
        ("86:00-90:00", "收尾预告", "海报定版 + 下场预告贴片", f"回扣「{n['brand']}」与下一场短视频选题，感谢并引导关注", "关注 + 预约，评论区留问题"),
    ]
    table = "\n".join("| " + " | ".join(cell(c) for c in row) + " |" for row in segments)

    content = f"""# {title}

## 一、直播定位
- 目标平台：抖音 / 视频号（可同步小红书直播）
- 场次时长：90 分钟；场次主题：{project['season']}研学预热 / 报名咨询专场
- 目标受众：{project['major']} 等相关专业大学生、带队老师与家长
- 研学类型：{rtype}；目的地：{project['destination']}；行程：{project['days']} 天
- 核心目标：讲清方案 → 建立信任 → 引导预约咨询（当场登记意向）
- 主播配置：主播 1 名 + 助播 / 场控 1 名 + 研学导师或往期学员 1 名
- 人均预算参考：约 {per} 元/人（以正式方案与报名合同为准）{req}

## 二、90 分钟场次流程
| 时段 | 环节 | 画面与道具 | 话术要点 | 互动动作 |
| :-- | :-- | :-- | :-- | :-- |
{table}

## 三、可直接照读的重点话术
> 【开场】同学们好，这里是「{n['brand']}」研学专场。{project['days']} 天、{project['destination']}、{project['major']}，今天用 90 分钟把方案讲清楚。
> 【价值主张】不只是走一趟，而是带着任务单进真实岗位：做观察、做记录、做成果，最后把手册和作品带回去。
> 【行程拆解】首日「{day1}」建立目标，之后按主题模块推进，每天有任务、每晚有复盘，结营做小组路演。
> 【信任建立】费用按项列清、师生配比与保险写进方案，雨天也有备选；具体以正式方案与合同为准。
> 【转化引导】想看完整行程与成果清单，主页预约或私信「研学」，我们会按场次统一回访。
> 【收尾预告】关注不迷路，下一支短视频讲「{highlights}」，我们直播间见。

## 四、互动与留存设计
- 评论关键词：扣「专业」领行程表、扣「手册」领目录、扣「成果」领成果清单
- 整点抽奖 / 福袋：每 30 分钟一轮，奖品为数字文创设计稿或手册样张
- 答疑清单：费用包含与不含、住宿标准、师生比、保险、雨天备选、成果认定方式
- 连麦环节：研学导师或往期学员 3 分钟分享，弹幕点选下一个问题

## 五、转化与合规提示
- 引导动作：主页预约 / 表单登记 / 私信关键词，不使用绝对化承诺
- 费用、行程与名额以正式方案及报名合同为准；不承诺升学、就业或学分结果
- 未成年人出镜需取得监护人授权；不使用未经授权的图片、音乐与第三方素材
- 涉及地方文化与历史内容以官方公开资料为准，表述保持客观克制

## 六、直播复盘指标
- 流量：累计观看、峰值在线、平均停留时长
- 互动：评论率、点赞、福袋参与、答疑问题数
- 转化：预约咨询数、表单留资数、后续报名数
- 内容沉淀：高频问题 Top5 回填下一次短视频选题与研学手册答疑页
"""
    meta = {
        "format": "markdown-live-script",
        "platforms": ["抖音", "视频号", "小红书"],
        "duration_minutes": 90,
        "audience": "互联网营销团队",
        "usage": "按场次时段排播，重点话术可直接照读；配合短视频脚本做预热与回流",
    }
    return title, content, meta


# ==========================================
# 4. 宣传海报（SVG）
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
# 5. 数字文创（SVG）
# 纪念章式构图：深墨绿主盘 + 篾金刻度双环 + 弧形文字 + 主题徽记，竹编经纬仅作极淡底纹
# ==========================================
def build_cultural_product_svg(project: Dict[str, Any]) -> Tuple[str, str, Dict[str, Any]]:
    import math
    n = _narrative(project)
    spec = project["spec"]
    dest = _e(project["destination"])
    title = f"{_plan_title(project)}数字文创（{n['badge']}）"
    is_star = n.get("emblem") == "star"
    research_type = _e(spec.get("research_type") or "职业体验研学")

    # 极淡竹编经纬与放射星芒：只做质感，不压文字
    weave = ""
    for i in range(-9, 10):
        p = 400 + i * 30
        weave += f'<line x1="{p}" y1="100" x2="{p}" y2="700" stroke="{GOLD}" stroke-width="1" opacity="0.055"/>'
        weave += f'<line x1="100" y1="{p}" x2="700" y2="{p}" stroke="{GOLD}" stroke-width="1" opacity="0.055"/>'
    rays = "".join(
        f'<line x1="{400 + 140 * math.cos(a):.1f}" y1="{400 + 140 * math.sin(a):.1f}" x2="{400 + 300 * math.cos(a):.1f}" y2="{400 + 300 * math.sin(a):.1f}" stroke="{GOLD}" stroke-width="1" opacity="0.09"/>'
        for a in (i * 10 * math.pi / 180 for i in range(36))
    )
    # 外环 48 刻线，每 6 格一根长刻度
    ticks = "".join(
        f'<line x1="{400 + (336 if i % 6 == 0 else 346) * math.cos((i * 7.5 - 90) * math.pi / 180):.1f}" '
        f'y1="{400 + (336 if i % 6 == 0 else 346) * math.sin((i * 7.5 - 90) * math.pi / 180):.1f}" '
        f'x2="{400 + 356 * math.cos((i * 7.5 - 90) * math.pi / 180):.1f}" '
        f'y2="{400 + 356 * math.sin((i * 7.5 - 90) * math.pi / 180):.1f}" '
        f'stroke="{GOLD}" stroke-width="{2 if i % 6 == 0 else 1}" opacity="{0.85 if i % 6 == 0 else 0.38}"/>'
        for i in range(48)
    )
    # 主题徽记：井冈山为星火，青神竹编为竹叶
    if is_star:
        star_rays = "".join(
            f'<line x1="{400 + 27 * math.cos(a):.1f}" y1="{238 + 27 * math.sin(a):.1f}" '
            f'x2="{400 + 38 * math.cos(a):.1f}" y2="{238 + 38 * math.sin(a):.1f}"/>'
            for a in (i * 45 * math.pi / 180 for i in range(8))
        )
        emblem = (f'<g fill="none" stroke="{GOLD}" stroke-width="1.4" opacity="0.9">'
                  f'<circle cx="400" cy="238" r="20"/>{star_rays}</g>'
                  f'<path d="M400 224 l4.3 9.6 10.4 1.1 -7.8 7 2.1 10.3 -9-5.3 -9 5.3 2.1-10.3 -7.8-7 10.4-1.1z" fill="{GOLD}"/>')
    else:
        emblem = (f'<g stroke="{GOLD}" stroke-width="1.5" fill="none" opacity="0.9">'
                  f'<path d="M400 260 V220"/>'
                  f'<path d="M400 238 C384 232 376 222 374 210 C388 212 398 222 400 238Z" fill="{GOLD}" opacity="0.7" stroke="none"/>'
                  f'<path d="M400 230 C416 224 424 214 426 202 C412 204 402 214 400 230Z" fill="{GOLD}" opacity="0.7" stroke="none"/>'
                  f'<path d="M400 220 C390 212 388 202 390 192 C400 198 404 208 400 220Z" fill="{GOLD}" opacity="0.45" stroke="none"/></g>')
    # 兴趣模块做成三枚细金线胶囊
    modules = []
    for m in (spec.get("interest_modules") or [])[:3]:
        t = _e(m)
        modules.append(t[:8] + "…" if len(t) > 8 else t)
    chips = "".join(
        f'<rect x="{400 - (len(modules) * 148 - 8) / 2 + i * 148:.1f}" y="490" width="140" height="34" rx="17" '
        f'fill="none" stroke="{GOLD}" stroke-width="1" opacity="0.65"/>'
        f'<text x="{400 - (len(modules) * 148 - 8) / 2 + i * 148 + 70:.1f}" y="512" text-anchor="middle" '
        f'font-family="\'Songti SC\',\'Noto Serif SC\',serif" font-size="15" fill="{BAMBOO}" letter-spacing="1">{m}</text>'
        for i, m in enumerate(modules)
    )

    content = f"""<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="800" height="800" viewBox="0 0 800 800">
  <defs>
    <radialGradient id="disc" cx="0.42" cy="0.34" r="0.82"><stop offset="0" stop-color="#1B4533"/><stop offset="0.62" stop-color="#102A20"/><stop offset="1" stop-color="#081B14"/></radialGradient>
    <clipPath id="inner"><circle cx="400" cy="400" r="296"/></clipPath>
    <path id="arcTop" d="M 140 400 A 260 260 0 0 1 660 400" fill="none"/>
    <path id="arcBottom" d="M 150 400 A 250 250 0 0 0 650 400" fill="none"/>
  </defs>
  <rect width="800" height="800" fill="{CREAM}"/>
  <g stroke="{GOLD}" stroke-width="1.4" opacity="0.6" fill="none">
    <path d="M40 96 V40 H96"/><path d="M704 40 H760 V96"/><path d="M40 704 V760 H96"/><path d="M704 760 H760 V704"/>
  </g>
  <circle cx="400" cy="400" r="372" fill="none" stroke="{GOLD}" stroke-width="1.5" opacity="0.55"/>
  <circle cx="400" cy="400" r="362" fill="none" stroke="{GOLD}" stroke-width="0.8" opacity="0.32"/>
  <path d="M400 21 l7 7 -7 7 -7 -7z M779 400 l7 7 -7 7 -7 -7z M400 765 l7 7 -7 7 -7 -7z M21 400 l7 7 -7 7 -7 -7z" fill="{GOLD}" opacity="0.8"/>
  {ticks}
  <circle cx="400" cy="400" r="330" fill="url(#disc)"/>
  <circle cx="400" cy="400" r="330" fill="none" stroke="{GOLD}" stroke-width="2" opacity="0.9"/>
  <circle cx="400" cy="400" r="312" fill="none" stroke="{GOLD}" stroke-width="0.8" opacity="0.42"/>
  <g clip-path="url(#inner)">{weave}{rays}</g>
  <circle cx="400" cy="400" r="296" fill="none" stroke="{GOLD}" stroke-width="1" opacity="0.5"/>
  <text font-family="Georgia,'Times New Roman',serif" font-size="19" fill="{GOLD}" letter-spacing="7" opacity="0.92"><textPath xlink:href="#arcTop" startOffset="50%" text-anchor="middle">{_e(n['badge_en'])}</textPath></text>
  <text font-family="'Songti SC','Noto Serif SC',serif" font-size="17" fill="{GOLD}" letter-spacing="5" opacity="0.88"><textPath xlink:href="#arcBottom" startOffset="50%" text-anchor="middle">{project['days']} 天 · 真实岗位 · 成果可带走</textPath></text>
  {emblem}
  <text x="400" y="352" text-anchor="middle" font-family="'Songti SC','Noto Serif SC',serif" font-size="66" fill="#06150F" opacity="0.55" letter-spacing="14">{_e(n['brand'])}</text>
  <text x="400" y="350" text-anchor="middle" font-family="'Songti SC','Noto Serif SC',serif" font-size="66" fill="{GOLD}" letter-spacing="14">{_e(n['brand'])}</text>
  <g stroke="{GOLD}" stroke-width="1.2" opacity="0.8"><line x1="250" y1="382" x2="382" y2="382"/><line x1="418" y1="382" x2="550" y2="382"/></g>
  <path d="M400 374 l8 8 -8 8 -8 -8z" fill="{GOLD}"/>
  <text x="400" y="426" text-anchor="middle" font-family="'Songti SC','Noto Serif SC',serif" font-size="25" fill="{BAMBOO}" letter-spacing="5">{dest} · {research_type}</text>
  <text x="400" y="464" text-anchor="middle" font-family="'Songti SC','Noto Serif SC',serif" font-size="20" fill="{CREAM}" letter-spacing="3" opacity="0.9">{_e(project['major'])} · {_e(project['season'])}</text>
  {chips}
  <text x="400" y="566" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="{GOLD}" letter-spacing="4" opacity="0.75">TRAVELAGENT · STUDY TOUR</text>
  <text x="400" y="782" text-anchor="middle" font-family="'Songti SC','Noto Serif SC',serif" font-size="15" fill="{GREEN}" letter-spacing="6" opacity="0.7">研学产品策划 · 数字文创设计稿</text>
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
    "live_script": build_live_script,
    "poster": build_poster_svg,
    "cultural_product": build_cultural_product_svg,
}
