#!/usr/bin/env python3
"""Regenerate the Core Package - Irrigation Design certificate master.

Source: cer/CORE PACKAGE - IRRIGATION Design.webp (2000x1414)
Removes: old student name (very light blue), old certificate number (dark gray/black)
Preserves: all other design elements pixel-identically.
"""
import os
import sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
SRC = os.path.join(ROOT, 'cer', 'CORE PACKAGE - IRRIGATION Design.webp')
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'core-package-irrigation-clean.png')

# Template pixel space: 2000x1414
# Name region: very light blue text on white, x≈560-1434, y≈580-595 (text baseline only - avoids watermark)
NAME_REGION = (540, 580, 1460, 596)
# Number region: dark gray/black digits on white, x≈300-580, y≈1263-1285
NUMBER_REGION = (283, 1261, 600, 1292)


def dilate(mask: np.ndarray, px: int) -> np.ndarray:
    m = mask.copy()
    for _ in range(px):
        m2 = m.copy()
        m2[1:, :] |= m[:-1, :]
        m2[:-1, :] |= m[1:, :]
        m2[:, 1:] |= m[:, :-1]
        m2[:, :-1] |= m[:, 1:]
        m = m2
    return m


def restore(arr: np.ndarray, mask: np.ndarray) -> np.ndarray:
    h, w = mask.shape
    out = arr.copy()
    ys, xs = np.arange(h), np.arange(w)
    col_ok = np.zeros((h, w), bool)
    row_ok = np.zeros((h, w), bool)
    col_val = np.zeros_like(arr)
    row_val = np.zeros_like(arr)

    for x in range(w):
        m = mask[:, x]
        if not m.any():
            continue
        valid = ~m
        if valid.sum() < 2:
            continue
        for c in range(3):
            col_val[:, x, c] = np.interp(ys, ys[valid], arr[valid, x, c])
        col_ok[:, x] = True

    for y in range(h):
        m = mask[y]
        if not m.any():
            continue
        valid = ~m
        if valid.sum() < 2:
            continue
        for c in range(3):
            row_val[y, :, c] = np.interp(xs, xs[valid], arr[y, valid, c])
        row_ok[y, :] = True

    both = col_ok & row_ok
    out[both] = (col_val[both] + row_val[both]) / 2.0
    out[col_ok & ~row_ok] = col_val[col_ok & ~row_ok]
    out[row_ok & ~col_ok] = row_val[row_ok & ~col_ok]
    return out


def main() -> int:
    if not os.path.isfile(SRC):
        print(f'source template not found: {SRC}', file=sys.stderr)
        return 2

    image = Image.open(SRC).convert('RGB')
    data = np.asarray(image).astype(np.float64)
    clean = data.copy()

    # Name: very light blue ink (b - r between 5-80, luminance > 240)
    # Watermark has b-r > 100 and luminance < 200
    # Background is pure white (255,255,254) - just fill detected text with white
    nx0, ny0, nx1, ny1 = NAME_REGION
    sub = data[ny0:ny1, nx0:nx1]
    blue_ink = ((sub[:, :, 2] - sub[:, :, 0]) > 5) & ((sub[:, :, 2] - sub[:, :, 0]) < 80) & (sub.mean(axis=2) > 240)
    # Dilate to cover full text strokes
    text_mask = dilate(blue_ink, 3)
    # Fill with white
    clean[ny0:ny1, nx0:nx1][text_mask] = [255, 255, 254]

    # Number: dark gray/black digits on white - position-based mask
    # Digits are at x=300-580 within full image, which is x=17-297 within region (region starts at 283)
    ux0, uy0, ux1, uy1 = NUMBER_REGION
    sub2 = clean[uy0:uy1, ux0:ux1]
    # Create position mask: digits occupy x≈13 to x≈297 within region (extended left for edge artifacts)
    h, w = sub2.shape[:2]
    pos_mask = np.zeros((h, w), bool)
    pos_mask[:, 13:297] = True
    # Within that position, find dark pixels (gray < 200)
    dark_ink = (sub2.mean(axis=2) < 200) & pos_mask
    clean[uy0:uy1, ux0:ux1] = restore(sub2, dilate(dark_ink, 4))

    result = Image.fromarray(np.clip(np.rint(clean), 0, 255).astype(np.uint8))
    result.save(DST, optimize=True)

    # Verification
    fixed = np.asarray(result).astype(np.float64)
    # Name: light blue (b-r 5-80, lum>240)
    residual_name = int((((fixed[ny0:ny1, nx0:nx1, 2] - fixed[ny0:ny1, nx0:nx1, 0]) > 5)
                          & ((fixed[ny0:ny1, nx0:nx1, 2] - fixed[ny0:ny1, nx0:nx1, 0]) < 80)
                          & (fixed[ny0:ny1, nx0:nx1].mean(axis=2) > 240)).sum())
    # Number: dark pixels in digit position
    sub2_fixed = fixed[uy0:uy1, ux0:ux1]
    pos_mask = np.zeros(sub2_fixed.shape[:2], bool)
    pos_mask[:, 15:297] = True
    residual_number = int(((sub2_fixed.mean(axis=2) < 200) & pos_mask).sum())
    outside = np.ones(fixed.shape[:2], bool)
    outside[ny0:ny1, nx0:nx1] = False
    outside[uy0:uy1, ux0:ux1] = False
    delta = np.abs(data - fixed).max(axis=2)
    changed_outside = int((delta[outside] > 0).sum())
    rules = max(int(delta[1253:1261].max()), int(delta[1302:1321].max()))
    label = int(delta[1250:1301, 0:283].max())
    date = int(delta[1250:1300, 1200:2000].max())

    print(f'clean master written: {DST} ({os.path.getsize(DST)} bytes)')
    print(f'residual name ink: {residual_name}')
    print(f'residual number ink: {residual_number}')
    print(f'pixels changed outside the two regions: {changed_outside}')
    print(f'navy rules max delta: {rules} | label max delta: {label} | issue date max delta: {date}')

    ok = residual_name == 0 and residual_number == 0 and changed_outside == 0 \
        and rules == 0 and label == 0 and date == 0
    print(f'VERIFY: {"PASS" if ok else "FAIL"}')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())