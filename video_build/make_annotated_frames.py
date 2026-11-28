from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


ROOT = Path("/Users/jetson/Documents/aiTravel/travelAgent/video_build")
OUT = ROOT / "render" / "frames"
OUT.mkdir(parents=True, exist_ok=True)

FONT = "/System/Library/Fonts/STHeiti Medium.ttc"
TITLE_FONT = ImageFont.truetype(FONT, 38)
SUB_FONT = ImageFont.truetype(FONT, 37)
SMALL_FONT = ImageFont.truetype(FONT, 21)

SCENES = [
    ("ppt_render/slide-1.png", 6.0, "用 Vibe Coding 构建旅途智能体", "FF8A22",
     ["我们现在用 Vibe Coding，", "把旅游产品策划快速变成可验证的 AI 智能体。"]),
    ("captures/vscode_prompt.png", 12.0, "第一步 · 用提示词定义产品约束", "22D3EE",
     ["第一步，把产品需求交给 VSC 中的 AI 编程助手。", "明确四项任务，而不是只说“做一个旅游应用”。"]),
    ("captures/vscode_appjsx.png", 7.5, "第二步 · React 构建用户交互", "FF8A22",
     ["行前预算倒推和行程生成；", "行中记账与预算预警。"]),
    ("captures/vscode_mainpy.png", 6.5, "FastAPI 负责预算、行程与风控", "22D3EE",
     ["三公里内平替推荐；", "以及行后聪明分复盘。"]),
    ("captures/vscode_budget_matrix.png", 11.0, "规则先行 · 80% 黄警 / 100% 红警", "FF8A22",
     ["AI 先读取需求文档，再给出实施计划。", "React 负责交互，FastAPI 处理预算、行程和风控。"]),
    ("captures/vscode_initial.png", 10.0, "前后端服务启动 · 进入可验证原型", "22D3EE",
     ["用规则约束生成结果：", "80% 黄色预警，100% 红色熔断，并加入自动化测试。"]),
    ("captures/app_planning.png", 8.0, "启动服务 · 浏览器验证 TravelAgent", "FF8A22",
     ["启动前后端，TravelAgent 就可以在浏览器中运行。"]),
    ("ppt_render/slide-8.png", 8.5, "行前规划 · 成都 3 天 / 1500 元", "22D3EE",
     ["输入成都、3 天和 1500 元，", "系统自动拆分食、住、行、游预算并生成行程。"]),
    ("ppt_render/slide-10.png", 9.0, "行中管控 · 预警与 3 公里平替", "FF8A22",
     ["旅行中录入消费，系统实时计算预算占比；", "接近上限预警，超出上限推荐附近平替。"]),
    ("ppt_render/slide-11.png", 8.0, "旅行复盘 · 聪明分与分享", "22D3EE",
     ["旅行结束后，再生成聪明分和消费复盘。"]),
    ("ppt_render/slide-13.png", 3.5, "AI 让创意快速成为可验证的产品", "FF8A22",
     ["AI 不替代策划，", "而是让创意快速成为可验证的产品。"]),
]


def centered_text(draw, y, text, font, fill):
    box = draw.textbbox((0, 0), text, font=font)
    x = (1920 - (box[2] - box[0])) // 2
    draw.text((x + 2, y + 2), text, font=font, fill=(0, 0, 0, 220))
    draw.text((x, y), text, font=font, fill=fill)


for index, (relative, duration, title, accent_hex, subtitle_lines) in enumerate(SCENES, 1):
    source = Image.open(ROOT / relative).convert("RGB")
    source.thumbnail((1920, 1080), Image.Resampling.LANCZOS)
    frame = Image.new("RGB", (1920, 1080), "#07101A")
    frame.paste(source, ((1920 - source.width) // 2, (1080 - source.height) // 2))

    overlay = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    accent = tuple(bytes.fromhex(accent_hex)) + (255,)

    draw.rounded_rectangle((48, 42, 820, 122), radius=10, fill=(7, 16, 26, 218))
    draw.rounded_rectangle((48, 42, 58, 122), radius=5, fill=accent)
    draw.text((82, 61), title, font=TITLE_FONT, fill=(255, 255, 255, 255))
    draw.text((1762, 63), f"{index:02d} / 11", font=SMALL_FONT, fill=accent)

    line_height = 52
    box_height = 54 + line_height * len(subtitle_lines)
    box_top = 1080 - box_height - 28
    draw.rounded_rectangle((170, box_top, 1750, 1052), radius=16, fill=(3, 9, 17, 218))
    draw.rounded_rectangle((170, box_top, 1750, box_top + 5), radius=3, fill=accent)
    y = box_top + 27
    for line in subtitle_lines:
        centered_text(draw, y, line, SUB_FONT, (255, 255, 255, 255))
        y += line_height

    annotated = Image.alpha_composite(frame.convert("RGBA"), overlay).convert("RGB")
    annotated.save(OUT / f"{index:02d}.jpg", quality=94, subsampling=0)
    print(f"{index:02d}\t{duration}\t{OUT / f'{index:02d}.jpg'}")
