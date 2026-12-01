#!/usr/bin/env python3
"""
Script tối ưu ảnh tự động cho Website Thiệp Cưới "Hỷ Duyên Hoàng Kim".

Cách dùng:
1. Khi đã có ảnh retouch từ studio:
   - Bỏ ảnh vào thư mục `photos-input/key-slots/` và `photos-input/gallery/...`
   - Chạy: python scripts/optimize_photos.py
   Script sẽ giữ nguyên khung hình retouch, tự nén sang WebP siêu nhẹ cho mobile & desktop.

2. Chế độ dựng demo từ thư mục ảnh thô `../My Images`:
   - Chạy: python scripts/optimize_photos.py --from-raw
   Script sẽ tự crop gọn các mép tường/máy lạnh của ảnh gốc để hiển thị đẹp ngay.
"""

import argparse
import json
import os
import sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT.parent / "My Images"
INPUT_DIR = ROOT / "photos-input"
OUT_IMAGES = ROOT / "assets" / "images"
MANIFEST_JS = ROOT / "js" / "config" / "gallery-manifest.js"

# Crop fractions (left, top, right, bottom) ONLY used in --from-raw mode to hide raw studio edges/AC/floor tape
RAW_CROPS = {
    "245A1634.JPG": (0.09, 0.00, 1.00, 0.96),
    "245A1665.JPG": (0.09, 0.00, 1.00, 0.96),
    "245A1742.JPG": (0.04, 0.00, 0.97, 0.96),
    "245A1793.JPG": (0.04, 0.00, 1.00, 0.95),
    "245A1826.JPG": (0.00, 0.045, 1.00, 1.00),
    "245A1998.JPG": (0.00, 0.055, 1.00, 1.00),
    "245A2108.JPG": (0.04, 0.055, 0.99, 0.99),
    "245A2174.JPG": (0.00, 0.065, 1.00, 0.99),
    "245A2179.JPG": (0.00, 0.045, 1.00, 1.00),
    "245A2328.JPG": (0.02, 0.14, 0.90, 0.98),
    "245A2530.JPG": (0.00, 0.035, 0.96, 0.955),
    "245A2588.JPG": (0.00, 0.02, 0.98, 0.99),
    "245A2610.JPG": (0.00, 0.02, 0.89, 0.92),
    "245A2665.JPG": (0.00, 0.045, 0.95, 0.94),
    "245A2677.JPG": (0.06, 0.02, 0.92, 0.935),
    "245A2704.JPG": (0.00, 0.06, 0.89, 0.94),
}

KEY_SLOT_RAW_MAP = {
    "hero/hero-main": ("245A2089.JPG", "hero-main"),
    "couple/bride-trad": ("245A2771.JPG", "bride-trad"),
    "couple/groom-trad": ("245A2839 (1).JPG", "groom-trad"),
    "couple/bride-modern": ("245A2371.JPG", "bride-modern"),
    "couple/groom-modern": ("245A2473.JPG", "groom-modern"),
    "highlights/save-the-date": ("245A1772.JPG", "save-the-date"),
    "highlights/rsvp-invite": ("245A2179.JPG", "rsvp-invite"),
    "highlights/finale-bow": ("245A2174.JPG", "finale-bow"),
    "hero/og-source": ("245A2089.JPG", "og-cover"),
}

GALLERY_RAW_MAP = {
    "do-co-dien": [
        ("245A2328.JPG", "Vũ điệu dưới mưa hoa trắng"),
        ("245A2108.JPG", "Nâng niu em trên hành trình mới"),
        ("245A1953.JPG", "Kề vai sát cánh — Hạnh phúc giản đơn"),
        ("245A2048.JPG", "Khoảnh khắc tinh nghịch đầy yêu chiều"),
        ("245A1826.JPG", "Rạng rỡ cổ điển trong sắc đỏ rượu vang"),
        ("245A1998.JPG", "Gửi trọn yêu thương trong từng nhịp tim"),
        ("245A2442.JPG", "Lịch lãm dưới ánh nắng chiều xiên"),
        ("245A2429.JPG", "Gửi nụ hôn ngọt ngào ngày chung đôi"),
        ("245A2089.JPG", "Nụ cười rạng ngời bên nhau"),
    ],
    "tinh-khoi": [
        ("245A1750.JPG", "Nắm chặt tay nhau đi hết chặng đường dài"),
        ("245A1772.JPG", "Khoảnh khắc dịu dàng bên nhau"),
        ("245A1742.JPG", "Năng lượng trẻ trung và nụ cười rạng rỡ"),
        ("245A1793.JPG", "Những phút giây hồn nhiên bên nhau"),
        ("245A1634.JPG", "Ánh nhìn dịu dàng ngày đầu chung bước"),
        ("245A1665.JPG", "Tinh khôi và thanh lịch trong sắc trắng ngà"),
    ],
    "viet-phuc": [
        ("245A2650.JPG", "Nét duyên Việt phục dưới ánh nắng chiều"),
        ("245A2588.JPG", "Hạnh phúc vẹn tròn trong sắc son Việt phục"),
        ("245A2665.JPG", "Trái tim đồng điệu — Trăm năm gắn kết"),
        ("245A2704.JPG", "Cánh hoa rơi chúc phúc ngày hỷ sự"),
        ("245A2610.JPG", "Ánh mắt trao nhau đầy yêu thương"),
        ("245A2677.JPG", "Tinh nghịch và vững vàng bên nhau"),
        ("245A2530.JPG", "Áo Nhật Bình & Áo Tấc — Nét duyên hiện đại"),
        ("245A2800.JPG", "Nét dịu dàng tân nương trong tà Nhật Bình"),
        ("245A2853.JPG", "Phong thái rạng rỡ của tân lang"),
    ],
}

VALID_EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def open_oriented(path: Path) -> Image.Image:
    img = Image.open(path)
    img = ImageOps.exif_transpose(img)
    if img.mode not in ("RGB",):
        img = img.convert("RGB")
    return img


def apply_raw_crop(img: Image.Image, filename: str) -> Image.Image:
    if filename not in RAW_CROPS:
        return img
    l, t, r, b = RAW_CROPS[filename]
    w, h = img.size
    return img.crop((int(w * l), int(h * t), int(w * r), int(h * b)))


def save_webp(img: Image.Image, out_path: Path, max_dim: int, quality: int = 84) -> tuple[int, int, int]:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    copy = img.copy()
    copy.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    copy.save(out_path, "WEBP", quality=quality, method=6)
    return copy.width, copy.height, out_path.stat().st_size


def save_og_cover(img: Image.Image, out_path: Path) -> tuple[int, int, int]:
    """Create a 1200x630 Open Graph JPEG centered on upper-middle faces (for Zalo/Facebook share card)."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    w, h = img.size
    target_ratio = 1200 / 630
    crop_w = w
    crop_h = int(w / target_ratio)
    if crop_h > h:
        crop_h = h
        crop_w = int(h * target_ratio)
    left = (w - crop_w) // 2
    # Bias top toward upper third so couple's faces are centered nicely
    top = max(0, min(h - crop_h, int(h * 0.14)))
    cropped = img.crop((left, top, left + crop_w, top + crop_h))
    resized = cropped.resize((1200, 630), Image.Resampling.LANCZOS)
    resized.save(out_path, "JPEG", quality=88, optimize=True, progressive=True)
    return 1200, 630, out_path.stat().st_size


def find_input_slot(slot_basename: str) -> Path | None:
    slot_dir = INPUT_DIR / "key-slots"
    if not slot_dir.exists():
        return None
    for ext in VALID_EXTS:
        candidate = slot_dir / f"{slot_basename}{ext}"
        if candidate.exists():
            return candidate
        candidate_upper = slot_dir / f"{slot_basename}{ext.upper()}"
        if candidate_upper.exists():
            return candidate_upper
    return None


def process_from_raw():
    if not RAW_DIR.exists():
        print(f"Không tìm thấy thư mục ảnh gốc: {RAW_DIR}", file=sys.stderr)
        sys.exit(1)

    tasks = []

    # Key slots
    for rel_out, (raw_name, _slot) in KEY_SLOT_RAW_MAP.items():
        src = RAW_DIR / raw_name
        if not src.exists():
            print(f"[Cảnh báo] Thiếu ảnh: {src}")
            continue
        if rel_out == "hero/og-source":
            tasks.append(("og", src, OUT_IMAGES / "hero" / "og-cover.jpg", raw_name, None))
        else:
            tasks.append(("key", src, OUT_IMAGES / f"{rel_out}.webp", raw_name, None))

    # Gallery chapters
    manifest = {"viet-phuc": [], "do-co-dien": [], "tinh-khoi": []}
    for chapter, items in GALLERY_RAW_MAP.items():
        for idx, (raw_name, caption) in enumerate(items, start=1):
            src = RAW_DIR / raw_name
            if not src.exists():
                print(f"[Cảnh báo] Thiếu ảnh gallery: {src}")
                continue
            stem = f"{idx:02d}"
            full_rel = f"assets/images/gallery/{chapter}/{stem}.webp"
            thumb_rel = f"assets/images/gallery/{chapter}/{stem}-thumb.webp"
            tasks.append(("gallery", src, (OUT_IMAGES / "gallery" / chapter / f"{stem}.webp", OUT_IMAGES / "gallery" / chapter / f"{stem}-thumb.webp"), raw_name, (chapter, stem, full_rel, thumb_rel, caption)))

    def worker(task):
        kind, src, out_target, raw_name, meta = task
        img = open_oriented(src)
        img = apply_raw_crop(img, raw_name)
        if kind == "og":
            w, h, sz = save_og_cover(img, out_target)
            return f"OG    {out_target.relative_to(ROOT)} ({w}x{h}, {sz//1024} KB)", None
        elif kind == "key":
            w, h, sz = save_webp(img, out_target, max_dim=1500, quality=85)
            return f"KEY   {out_target.relative_to(ROOT)} ({w}x{h}, {sz//1024} KB)", None
        else:
            full_p, thumb_p = out_target
            fw, fh, fsz = save_webp(img, full_p, max_dim=1450, quality=84)
            tw, th, tsz = save_webp(img, thumb_p, max_dim=720, quality=80)
            chapter, stem, full_rel, thumb_rel, caption = meta
            entry = {
                "id": f"{chapter}-{stem}",
                "src": full_rel,
                "thumb": thumb_rel,
                "w": fw,
                "h": fh,
                "caption": caption,
                "sourceHint": raw_name,
            }
            return f"GAL   {full_p.relative_to(ROOT)} ({fw}x{fh}, {fsz//1024} KB + thumb {tsz//1024} KB)", (chapter, entry)

    with ThreadPoolExecutor(max_workers=6) as ex:
        results = list(ex.map(worker, tasks))

    for msg, gal_info in results:
        print(msg)
        if gal_info:
            chapter, entry = gal_info
            manifest[chapter].append(entry)

    # Sort entries by id
    for ch in manifest:
        manifest[ch].sort(key=lambda x: x["id"])

    write_manifest(manifest)


def process_from_retouched_input():
    """Process user-provided retouched photos in photos-input/ without cropping."""
    processed_any = False

    # 1. Key slots
    for rel_out, (_raw_name, slot_basename) in KEY_SLOT_RAW_MAP.items():
        src = find_input_slot(slot_basename)
        if not src:
            continue
        processed_any = True
        img = open_oriented(src)
        if rel_out == "hero/og-source":
            out_p = OUT_IMAGES / "hero" / "og-cover.jpg"
            w, h, sz = save_og_cover(img, out_p)
            print(f"OG    {out_p.relative_to(ROOT)} <- {src.name} ({w}x{h}, {sz//1024} KB)")
        else:
            out_p = OUT_IMAGES / f"{rel_out}.webp"
            w, h, sz = save_webp(img, out_p, max_dim=1600, quality=86)
            print(f"KEY   {out_p.relative_to(ROOT)} <- {src.name} ({w}x{h}, {sz//1024} KB)")

    # 2. Gallery folders (only overwrite chapters that actually have files dropped in)
    existing_manifest = load_existing_manifest()
    updated_gallery = False
    for chapter in ("viet-phuc", "do-co-dien", "tinh-khoi"):
        ch_dir = INPUT_DIR / "gallery" / chapter
        if not ch_dir.exists():
            continue
        files = sorted([p for p in ch_dir.iterdir() if p.is_file() and p.suffix.lower() in VALID_EXTS])
        if not files:
            continue
        processed_any = True
        updated_gallery = True
        # Clean old generated webps in this chapter
        out_ch = OUT_IMAGES / "gallery" / chapter
        out_ch.mkdir(parents=True, exist_ok=True)
        for old in out_ch.glob("*.webp"):
            old.unlink()
        entries = []
        default_captions = [c for _, c in GALLERY_RAW_MAP.get(chapter, [])]
        for idx, src in enumerate(files, start=1):
            img = open_oriented(src)
            stem = f"{idx:02d}"
            full_p = out_ch / f"{stem}.webp"
            thumb_p = out_ch / f"{stem}-thumb.webp"
            fw, fh, fsz = save_webp(img, full_p, max_dim=1500, quality=85)
            tw, th, tsz = save_webp(img, thumb_p, max_dim=720, quality=80)
            caption = default_captions[idx - 1] if idx - 1 < len(default_captions) else "Khoảnh khắc trăm năm"
            entries.append({
                "id": f"{chapter}-{stem}",
                "src": f"assets/images/gallery/{chapter}/{stem}.webp",
                "thumb": f"assets/images/gallery/{chapter}/{stem}-thumb.webp",
                "w": fw,
                "h": fh,
                "caption": caption,
                "sourceHint": src.name,
            })
            print(f"GAL   {full_p.relative_to(ROOT)} <- {src.name} ({fw}x{fh}, {fsz//1024} KB)")
        existing_manifest[chapter] = entries

    if updated_gallery:
        write_manifest(existing_manifest)

    if not processed_any:
        print("Chưa thấy ảnh mới nào trong thư mục `photos-input/`.")
        print("Hãy chép ảnh retouch vào `photos-input/key-slots/` hoặc `photos-input/gallery/<chuong>/` rồi chạy lại lệnh này.")
        print("Hoặc chạy `python scripts/optimize_photos.py --from-raw` để tạo lại ảnh tạm từ `../My Images`.")


def load_existing_manifest():
    if not MANIFEST_JS.exists():
        return {"viet-phuc": [], "do-co-dien": [], "tinh-khoi": []}
    text = MANIFEST_JS.read_text(encoding="utf-8")
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1:
        try:
            return json.loads(text[start:end + 1])
        except Exception:
            pass
    return {"viet-phuc": [], "do-co-dien": [], "tinh-khoi": []}


def write_manifest(manifest: dict):
    MANIFEST_JS.parent.mkdir(parents=True, exist_ok=True)
    content = (
        "// File được tạo tự động bởi scripts/optimize_photos.py\n"
        "// Không cần sửa thủ công trừ khi bạn muốn đổi chú thích ảnh.\n"
        "export const GALLERY_MANIFEST = "
        + json.dumps(manifest, ensure_ascii=False, indent=2)
        + ";\n"
    )
    MANIFEST_JS.write_text(content, encoding="utf-8")
    total = sum(len(v) for v in manifest.values())
    print(f"\nĐã xuất manifest ({total} ảnh gallery) -> {MANIFEST_JS.relative_to(ROOT)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Tối ưu ảnh cưới sang WebP cho web thiệp cưới.")
    parser.add_argument("--from-raw", action="store_true", help="Tạo ảnh tạm từ thư mục ../My Images (có tự crop mép studio).")
    args = parser.parse_args()
    if args.from_raw:
        process_from_raw()
    else:
        process_from_retouched_input()
