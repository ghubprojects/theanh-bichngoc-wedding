#!/usr/bin/env python3
"""
Pre-bake SVG <feColorMatrix> paper tones, masks, and static multi-layer composites
into static WebP assets under `assets/template/toned/` so mobile browsers (Android Chrome,
iOS Safari, Zalo/Messenger WebView) run zero runtime SVG filters during scroll.
"""

import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "assets" / "template"
OUT_DIR = SRC_DIR / "toned"

# Exact 3x3 RGB matrices from index.html <feColorMatrix color-interpolation-filters="sRGB">
TONE_MATRICES = {
    "ivory": np.array([
        [0.94, 0.06, 0.00],
        [0.00, 1.30, -0.30],
        [0.02, 0.68, 0.30],
    ], dtype=np.float64),
    "wine": np.array([
        [0.99, 0.01, 0.00],
        [-0.045, 1.215, -0.17],
        [-0.035, 0.70, 0.335],
    ], dtype=np.float64),
    "couple": np.array([
        [0.91, 0.09, 0.00],
        [-0.018, 1.218, -0.20],
        [0.015, 0.71, 0.275],
    ], dtype=np.float64),
    "road": np.array([
        [0.62, 0.38, 0.00],
        [-0.095, 1.443, -0.31],
        [-0.085, 0.945, 0.14],
    ], dtype=np.float64),
    "cream": np.array([
        [0.88, 0.12, 0.00],
        [0.00, 1.23, -0.23],
        [0.06, 0.63, 0.31],
    ], dtype=np.float64),
}


def apply_srgb_matrix(img: Image.Image, tone_name: str) -> Image.Image:
    rgba = np.array(img.convert("RGBA"), dtype=np.float64)
    rgb = rgba[:, :, :3]
    mat = TONE_MATRICES[tone_name]
    toned_rgb = np.clip(rgb @ mat.T, 0.0, 255.0)
    out = np.empty_like(rgba, dtype=np.uint8)
    out[:, :, :3] = np.rint(toned_rgb).astype(np.uint8)
    out[:, :, 3] = np.rint(rgba[:, :, 3]).astype(np.uint8)
    return Image.fromarray(out, mode="RGBA")


def apply_vertical_fade_mask(img: Image.Image, fade_start_ratio: float = 0.77) -> Image.Image:
    """Replicates CSS `mask-image: linear-gradient(#000 77%, transparent 100%)`."""
    rgba = np.array(img.convert("RGBA"), dtype=np.float64)
    h = rgba.shape[0]
    y = np.linspace(0.0, 1.0, h, dtype=np.float64)
    mask = np.where(
        y <= fade_start_ratio,
        1.0,
        np.clip((1.0 - y) / max(1e-6, 1.0 - fade_start_ratio), 0.0, 1.0),
    )
    rgba[:, :, 3] *= mask[:, None]
    return Image.fromarray(np.rint(np.clip(rgba, 0.0, 255.0)).astype(np.uint8), mode="RGBA")


def compute_cover_eave_gold_rgb() -> tuple[int, int, int]:
    """
    Exact W3C Filter Effects 1.0 evaluation of:
    brightness(0) saturate(100%) invert(77%) sepia(30%) saturate(630%)
    hue-rotate(329deg) brightness(107%) contrast(86%)
    """
    c = np.array([0.77, 0.77, 0.77], dtype=np.float64)  # after brightness(0) -> invert(77%)

    s = 0.30
    sepia_m = np.array([
        [0.393 + 0.607 * (1 - s), 0.769 - 0.769 * (1 - s), 0.189 - 0.189 * (1 - s)],
        [0.349 - 0.349 * (1 - s), 0.686 + 0.314 * (1 - s), 0.168 - 0.168 * (1 - s)],
        [0.272 - 0.272 * (1 - s), 0.534 - 0.534 * (1 - s), 0.131 + 0.869 * (1 - s)],
    ])
    c = np.clip(sepia_m @ c, 0.0, 1.0)

    sat = 6.30
    sat_m = np.array([
        [0.2126 + 0.7874 * sat, 0.7152 - 0.7152 * sat, 0.0722 - 0.0722 * sat],
        [0.2126 - 0.2126 * sat, 0.7152 + 0.2848 * sat, 0.0722 - 0.0722 * sat],
        [0.2126 - 0.2126 * sat, 0.7152 - 0.7152 * sat, 0.0722 + 0.9278 * sat],
    ])
    c = np.clip(sat_m @ c, 0.0, 1.0)

    ang = math.radians(329.0)
    ca, sa = math.cos(ang), math.sin(ang)
    hue_m = np.array([
        [0.2126 + ca * 0.7874 - sa * 0.2126, 0.7152 - ca * 0.7152 - sa * 0.7152, 0.0722 - ca * 0.0722 + sa * 0.9278],
        [0.2126 - ca * 0.2126 + sa * 0.1430, 0.7152 + ca * 0.2848 + sa * 0.1400, 0.0722 - ca * 0.0722 - sa * 0.2830],
        [0.2126 - ca * 0.2126 - sa * 0.7874, 0.7152 - ca * 0.7152 + sa * 0.7152, 0.0722 + ca * 0.9278 + sa * 0.0722],
    ])
    c = np.clip(hue_m @ c, 0.0, 1.0)

    c = np.clip(c * 1.07, 0.0, 1.0)
    c = np.clip((c - 0.5) * 0.86 + 0.5, 0.0, 1.0)
    rgb255 = np.rint(c * 255.0).astype(int)
    return int(rgb255[0]), int(rgb255[1]), int(rgb255[2])


def quad_bezier(p0, p1, p2, steps: int = 32):
    pts = []
    for i in range(1, steps + 1):
        t = i / steps
        mt = 1.0 - t
        x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0]
        y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]
        pts.append((x, y))
    return pts


def build_ceremony_couple_composite() -> Image.Image:
    """
    Pre-composites #thoi-gian-dia-diem SVG:
    cap-doi.webp (631x565) + tay-ao-co-dau.webp (x=208, y=145, w=100, h=228)
    masked by blurred quadratic Bezier path #ceremony-sleeve-mask, then toned with `couple`.
    """
    base = Image.open(SRC_DIR / "cap-doi.webp").convert("RGBA")
    sleeve = Image.open(SRC_DIR / "tay-ao-co-dau.webp").convert("RGBA")
    if sleeve.size != (100, 228):
        sleeve = sleeve.resize((100, 228), Image.Resampling.LANCZOS)

    # Build 4x supersampled mask in full 631x565 userSpaceOnUse coordinates
    scale = 4
    w, h = base.size
    mask_hi = Image.new("L", (w * scale, h * scale), 0)
    draw = ImageDraw.Draw(mask_hi)

    # Path: M226 160 Q249 148 268 158 Q286 171 283 197 L280 254 L288 344 Q284 361 253 358 L226 322 L218 262 L219 193 Z
    poly = [(226.0, 160.0)]
    poly.extend(quad_bezier((226.0, 160.0), (249.0, 148.0), (268.0, 158.0)))
    poly.extend(quad_bezier((268.0, 158.0), (286.0, 171.0), (283.0, 197.0)))
    poly.extend([(280.0, 254.0), (288.0, 344.0)])
    poly.extend(quad_bezier((288.0, 344.0), (284.0, 361.0), (253.0, 358.0)))
    poly.extend([(226.0, 322.0), (218.0, 262.0), (219.0, 193.0)])

    draw.polygon([(x * scale, y * scale) for x, y in poly], fill=255)
    mask_full = mask_hi.resize((w, h), Image.Resampling.LANCZOS)
    mask_full = mask_full.filter(ImageFilter.GaussianBlur(radius=4.0))

    sleeve_mask = mask_full.crop((208, 145, 208 + 100, 145 + 228))
    sleeve_arr = np.array(sleeve, dtype=np.float64)
    sleeve_arr[:, :, 3] *= np.array(sleeve_mask, dtype=np.float64) / 255.0
    sleeve_masked = Image.fromarray(np.rint(sleeve_arr).astype(np.uint8), mode="RGBA")

    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    overlay.paste(sleeve_masked, (208, 145))
    merged = Image.alpha_composite(base, overlay)
    return apply_srgb_matrix(merged, "couple")


def build_procession_base() -> Image.Image:
    """
    Pre-composites static #gia-dinh background:
    nen-cau-giay (cream) + duong-qua-cau-01/02/03 (wine) into a single crisp 840x579 WebP.
    """
    canvas = apply_srgb_matrix(Image.open(SRC_DIR / "nen-cau-giay.webp"), "cream")
    for idx in ("01", "02", "03"):
        road = apply_srgb_matrix(Image.open(SRC_DIR / f"duong-qua-cau-{idx}.webp"), "wine")
        canvas = Image.alpha_composite(canvas, road)
    return canvas.resize((840, 579), Image.Resampling.LANCZOS)


def build_hero_engraving() -> Image.Image:
    """
    Pre-bakes #hero .hero-engraving:
    mai-hien-cham-go.webp + paper-tone-ivory + multiply against #f5e9db + 77%->100% bottom fade.
    """
    toned = apply_srgb_matrix(Image.open(SRC_DIR / "mai-hien-cham-go.webp"), "ivory")
    toned = toned.resize((690, 460), Image.Resampling.LANCZOS)
    rgba = np.array(toned, dtype=np.float64)
    cream = np.array([245.0, 233.0, 219.0], dtype=np.float64)
    rgba[:, :, :3] = (rgba[:, :, :3] * cream) / 255.0
    multiplied = Image.fromarray(np.rint(np.clip(rgba, 0.0, 255.0)).astype(np.uint8), mode="RGBA")
    return apply_vertical_fade_mask(multiplied, 0.77)


def build_cover_eave_gold() -> Image.Image:
    """
    Pre-bakes Premiere .cover-eave gold engraving + 77%->100% bottom fade.
    """
    src = Image.open(SRC_DIR / "mai-hien-cham-go.webp").convert("RGBA")
    src = src.resize((690, 460), Image.Resampling.LANCZOS)
    rgba = np.array(src, dtype=np.uint8)
    r, g, b = compute_cover_eave_gold_rgb()
    rgba[:, :, 0] = r
    rgba[:, :, 1] = g
    rgba[:, :, 2] = b
    return apply_vertical_fade_mask(Image.fromarray(rgba, mode="RGBA"), 0.77)


def save_webp(img: Image.Image, out_name: str, quality: int = 86, lossless: bool = False) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OUT_DIR / out_name
    img.save(out_path, "WEBP", quality=quality, lossless=lossless, method=6)
    kb = out_path.stat().st_size / 1024
    print(f"OK  {out_name:40s} {str(img.size):12s} {kb:6.1f} KB")


def main():
    # Standard single-image <feColorMatrix> bakes: (src_name, tone, out_name, optional_size)
    jobs = [
        ("cham-go-goc-phai.webp", "ivory", "cham-go-goc-phai-ivory.webp", (480, 123)),
        # Scene 02: #loi-moi
        ("loi-moi-bac-giay.webp", "couple", "loi-moi-bac-giay-couple.webp", None),
        ("loi-moi-mai-hien.webp", "ivory", "loi-moi-mai-hien-ivory.webp", None),
        ("khung-doc.webp", "couple", "khung-doc-couple.webp", None),
        ("nguong-cua.webp", "couple", "nguong-cua-couple.webp", None),
        ("loi-moi-canh-cua.webp", "wine", "loi-moi-canh-cua-wine.webp", None),
        ("loi-moi-den-hy.webp", "wine", "loi-moi-den-hy-wine.webp", None),
        ("loi-moi-dau-re-chinh-dien.webp", "couple", "loi-moi-dau-re-chinh-dien-couple.webp", None),
        # Scene 03: #gia-dinh
        ("nha-gai-canh-ruoc.webp", "cream", "nha-gai-canh-ruoc-cream.webp", None),
        ("nha-trai-canh-ruoc.webp", "cream", "nha-trai-canh-ruoc-cream.webp", None),
        ("cau-nha-gai.webp", "cream", "cau-nha-gai-cream.webp", None),
        ("cau-nha-trai.webp", "cream", "cau-nha-trai-cream.webp", None),
        ("cau-vom-giay.webp", "cream", "cau-vom-giay-cream.webp", None),
        ("nguoi-ruoc-sau.webp", "cream", "nguoi-ruoc-sau-cream.webp", None),
        ("nguoi-ruoc-truoc.webp", "cream", "nguoi-ruoc-truoc-cream.webp", None),
        ("don-khieng.webp", "wine", "don-khieng-wine.webp", None),
        ("kieu-qua-cau.webp", "wine", "kieu-qua-cau-wine.webp", None),
        ("rem-kieu-trai.webp", "cream", "rem-kieu-trai-cream.webp", None),
        ("rem-kieu-phai.webp", "cream", "rem-kieu-phai-cream.webp", None),
        # Scene 04: #thoi-gian-dia-diem
        ("mai-hien.webp", "cream", "mai-hien-cream.webp", None),
        ("duong-ruoc.webp", "road", "duong-ruoc-road.webp", None),
        ("voan.webp", "cream", "voan-cream.webp", None),
        # Scene 05: #thong-tin-tiec-cuoi
        ("ban-tiec-chan.webp", "wine", "ban-tiec-chan-wine.webp", None),
        ("ban-tiec-mat.webp", "wine", "ban-tiec-mat-wine.webp", None),
        # Scene 06: #lich-trinh
        ("tay-dau.webp", "ivory", "tay-dau-ivory.webp", None),
        ("ao-dau.webp", "ivory", "ao-dau-ivory.webp", None),
        ("tay-re.webp", "ivory", "tay-re-ivory.webp", None),
        ("ao-re.webp", "wine", "ao-re-wine.webp", None),
        ("nam-tay.webp", "ivory", "nam-tay-ivory.webp", None),
        # Scene 07: #album-anh (26px corner ornament -> 96x100 crisp 3.7x Retina)
        ("goc-khung-trai.webp", "ivory", "goc-khung-trai-ivory.webp", (96, 100)),
        # Scene 08: #xac-nhan
        ("eave-paper.webp", "ivory", "eave-paper-ivory.webp", None),
        ("den-long-do.webp", "wine", "den-long-do-wine.webp", None),
        ("hoi-dap-loi-giay.webp", "road", "hoi-dap-loi-giay-road.webp", None),
        ("bac-hien-hoi-dap.webp", "ivory", "bac-hien-hoi-dap-ivory.webp", None),
        ("hoi-dap-khach.webp", "couple", "hoi-dap-khach-couple.webp", None),
        ("hoi-dap-dau-re.webp", "couple", "hoi-dap-dau-re-couple.webp", None),
        # Scene 09: #loi-cam-on
        ("bac-them.webp", "ivory", "bac-them-ivory.webp", None),
        ("co-dau-chu-re-cui-chao.webp", "ivory", "co-dau-chu-re-cui-chao-ivory.webp", None),
    ]

    for src_name, tone, out_name, target_size in jobs:
        src_img = Image.open(SRC_DIR / src_name)
        toned_img = apply_srgb_matrix(src_img, tone)
        if target_size is not None:
            toned_img = toned_img.resize(target_size, Image.Resampling.LANCZOS)
        save_webp(toned_img, out_name, quality=86)

    # Multi-layer & masked composites
    save_webp(build_hero_engraving(), "mai-hien-cham-go-hero.webp", quality=86)
    save_webp(build_cover_eave_gold(), "mai-hien-cover-gold.webp", quality=86)
    save_webp(build_procession_base(), "procession-base.webp", quality=86)
    save_webp(build_ceremony_couple_composite(), "cap-doi-couple.webp", quality=88)

    # Exact 570x570 cotton paper textures matching CSS background-size: 570px
    for tex_name, out_tex in [
        ("giay-soi-nga.webp", "giay-soi-nga-570.webp"),
        ("giay-soi-do-ruou.webp", "giay-soi-do-ruou-570.webp"),
    ]:
        tex = Image.open(SRC_DIR / tex_name).convert("RGB").resize((570, 570), Image.Resampling.LANCZOS)
        save_webp(tex, out_tex, quality=85)


if __name__ == "__main__":
    main()
