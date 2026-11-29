# -*- coding: utf-8 -*-
"""把 6 张风格图拼成一张对比总览。"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(ROOT, "shots")
items = [
    ("01-catalog", "01  编目室 · Catalog Room", "骨白 · 墨 · 朱 / 宋体"),
    ("02-terminal", "02  终端台 · Terminal Ops", "深墨 · 荧光绿 / 等宽"),
    ("03-ledger", "03  账簿 · Ledger", "暖米 · 赭墨 / 衬线"),
    ("04-editorial", "04  瑞士编辑 · Swiss Editorial", "白 · 黑 · 单点红 / 无衬线"),
    ("05-cards", "05  卡片盒 · Index Cards", "暖白 · 牛皮纸 / 衬线"),
    ("06-nocturne", "06  夜间阅览 · Nocturne", "暖黑 · 纸色 · 琥珀 / 衬线"),
]

TW = 460  # thumb width
TH = int(TW * 960 / 1440)
GAP = 18
MARGIN = 28
HEADER = 68
LABEL = 34
COLS = 3
ROWS = 2

W = MARGIN * 2 + TW * COLS + GAP * (COLS - 1)
H = HEADER + MARGIN + ROWS * (TH + LABEL) + GAP * (ROWS - 1) + MARGIN

BG = (243, 241, 234)
INK = (25, 26, 18)
MUTED = (94, 97, 82)
CARD = (251, 250, 241)

img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img)

def font(size, bold=False):
    cands = [
        r"C:\Windows\Fonts\msyhbd.ttc" if bold else r"C:\Windows\Fonts\msyh.ttc",
        r"C:\Windows\Fonts\msyh.ttc",
        r"C:\Windows\Fonts\simhei.ttf",
        r"C:\Windows\Fonts\arial.ttf",
    ]
    for c in cands:
        if os.path.exists(c):
            try:
                return ImageFont.truetype(c, size)
            except Exception:
                pass
    return ImageFont.load_default()

f_title = font(26, True)
f_label = font(16, True)
f_sub = font(13)

# header
d.text((MARGIN, 22), "记忆库 · UI 风格探索", font=f_title, fill=INK)
d.text((W - MARGIN - 360, 28), "依据 product-core.md · 同一屏同一数据，只换视觉语言", font=f_sub, fill=MUTED)

for i, (key, label, sub) in enumerate(items):
    r, c = divmod(i, COLS)
    x = MARGIN + c * (TW + GAP)
    y = HEADER + r * (TH + LABEL + GAP)
    # card bg
    d.rectangle([x - 1, y - 1, x + TW, y + TH], fill=CARD, outline=(201, 202, 182))
    thumb = Image.open(os.path.join(SHOTS, key + ".png")).convert("RGB")
    thumb = thumb.resize((TW, TH), Image.LANCZOS)
    img.paste(thumb, (x, y))
    d.rectangle([x, y, x + TW, y + TH], outline=(201, 202, 182))
    # label
    d.text((x + 2, y + TH + 8), label, font=f_label, fill=INK)
    d.text((x + 2, y + TH + 9 + 18), sub, font=f_sub, fill=MUTED)

out = os.path.join(SHOTS, "00-overview.png")
img.save(out, "PNG")
print("saved", out, img.size)
