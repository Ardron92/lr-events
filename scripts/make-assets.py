"""Generates the app icon, adaptive icon and favicon (no external assets)."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
ASSETS.mkdir(exist_ok=True)

DISPLAY = ROOT / "node_modules/@expo-google-fonts/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf"
MONO = ROOT / "node_modules/@expo-google-fonts/jetbrains-mono/500Medium/JetBrainsMono_500Medium.ttf"

BG_TOP = (8, 21, 36)
BG_BOTTOM = (4, 10, 18)
GREEN = (67, 245, 165)
GREEN_DIM = (67, 245, 165, 46)
TRICOLOR = ((46, 107, 255), (255, 211, 77), (255, 77, 94))


def vertical_gradient(size: int, top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    image = Image.new("RGB", (size, size), bottom)
    pixels = image.load()
    for y in range(size):
        t = y / (size - 1)
        color = tuple(round(top[i] * (1 - t) + bottom[i] * t) for i in range(3))
        for x in range(size):
            pixels[x, y] = color
    return image.convert("RGBA")


def add_glow(image: Image.Image, center: tuple[int, int], radius: int) -> None:
    glow = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(glow)
    x, y = center
    draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=(30, 140, 110, 95))
    glow = glow.filter(ImageFilter.GaussianBlur(radius * 0.55))
    image.alpha_composite(glow)


def draw_spaced_text(
    draw: ImageDraw.ImageDraw,
    center: tuple[int, int],
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    spacing: int,
) -> None:
    widths = [draw.textlength(char, font=font) for char in text]
    total = sum(widths) + spacing * (len(text) - 1)
    x = center[0] - total / 2
    for char, width in zip(text, widths):
        draw.text((x, center[1]), char, font=font, fill=fill, anchor="lm")
        x += width + spacing


def tricolor_bar(image: Image.Image, center: tuple[int, int], width: int, height: int) -> None:
    bar = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(bar)
    segment = width / 3
    for index, color in enumerate(TRICOLOR):
        draw.rectangle(
            (round(index * segment), 0, round((index + 1) * segment), height),
            fill=(*color, 235),
        )
    mask = Image.new("L", (width, height), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, width - 1, height - 1), radius=height // 2, fill=255)
    bar.putalpha(Image.composite(bar.getchannel("A"), Image.new("L", (width, height), 0), mask))
    image.alpha_composite(bar, (center[0] - width // 2, center[1] - height // 2))


def make_icon(size: int = 1024, transparent: bool = False) -> Image.Image:
    if transparent:
        image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    else:
        image = vertical_gradient(size, BG_TOP, BG_BOTTOM)

    add_glow(image, (size // 2, size // 2), int(size * 0.5))

    rings = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(rings)
    center = size // 2
    for factor, alpha in ((0.46, 60), (0.35, 42), (0.24, 34), (0.13, 28)):
        radius = int(size * factor)
        draw.ellipse(
            (center - radius, center - radius, center + radius, center + radius),
            outline=(*GREEN, alpha),
            width=max(2, size // 340),
        )
    draw.line((center, int(size * 0.06), center, size - int(size * 0.06)), fill=(*GREEN, 22), width=2)
    draw.line((int(size * 0.06), center, size - int(size * 0.06), center), fill=(*GREEN, 22), width=2)

    sweep = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sweep_draw = ImageDraw.Draw(sweep)
    points = [(center, center)]
    for step in range(13):
        angle = math.radians(-112 + step * 2.2)
        points.append((center + math.cos(angle) * size * 0.52, center + math.sin(angle) * size * 0.52))
    sweep_draw.polygon(points, fill=(*GREEN, 22))
    tip = (center + math.cos(math.radians(-112)) * size * 0.46, center + math.sin(math.radians(-112)) * size * 0.46)
    sweep_draw.line((center, center, *tip), fill=(*GREEN, 120), width=max(2, size // 400))
    sweep = sweep.filter(ImageFilter.GaussianBlur(size * 0.004))
    image.alpha_composite(sweep)
    image.alpha_composite(rings)

    # A few radar blips.
    blips = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    blip_draw = ImageDraw.Draw(blips)
    for bx, by, color, radius in (
        (0.67, 0.33, GREEN, 0.012),
        (0.36, 0.67, GREEN, 0.009),
        (0.70, 0.66, (255, 194, 75), 0.008),
    ):
        r = size * radius
        blip_draw.ellipse(
            (size * bx - r, size * by - r, size * bx + r, size * by + r),
            fill=(*color, 235),
        )
    image.alpha_composite(blips)

    draw = ImageDraw.Draw(image)
    display = ImageFont.truetype(str(DISPLAY), int(size * 0.255))
    mono = ImageFont.truetype(str(MONO), int(size * 0.049))

    draw.text(
        (center, int(size * 0.455)),
        "LR",
        font=display,
        fill=(243, 248, 255, 255),
        anchor="mm",
    )
    draw_spaced_text(
        draw,
        (center, int(size * 0.625)),
        "EVENTS",
        mono,
        (*GREEN, 235),
        int(size * 0.011),
    )
    tricolor_bar(image, (center, int(size * 0.705)), int(size * 0.19), max(4, int(size * 0.008)))

    # Center dot on top of the type feels like a radar lock.
    r = size * 0.011
    draw.ellipse((center - r, center - r, center + r, center + r), fill=(*GREEN, 255))
    return image


icon = make_icon(1024)
icon.save(ASSETS / "icon.png", optimize=True)

adaptive = make_icon(1024, transparent=True)
adaptive.save(ASSETS / "adaptive-icon.png", optimize=True)

favicon = icon.resize((64, 64), Image.LANCZOS)
favicon.save(ASSETS / "favicon.png", optimize=True)

print("Wrote assets/icon.png, assets/adaptive-icon.png, assets/favicon.png")
