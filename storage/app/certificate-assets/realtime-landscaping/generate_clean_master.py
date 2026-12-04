#!/usr/bin/env python3
"""Regenerate the RealTime Landscaping certificate master.

Source: cer/RealTime Landscaping.webp (2000x1414)
Removes: old student name (blue), old certificate number (dark gray)
Preserves: all other design elements pixel-identically.
"""
import os
import sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
SRC = os.path.join(ROOT, 'cer', 'RealTime Landscaping.webp')
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'realtime-landscaping-clean.png')

# Template pixel space: 2000x1414
# Name region: blue text on white, x≈550-1450, y≈591-626 (lower, overlaps watermark)
NAME_REGION = (200, 536, 1450, 634)
TEXT_X_RANGE = (550, 1460)
TEXT_Y_RANGE = (591, 627)
# Number region: dark gray/black digits on white, x≈289-579, y≈1264-1289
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

    # Name: blue ink (b - r > 50, luminance 50-240)
    nx0, ny0, nx1, ny1 = NAME_REGION
    tx0, tx1 = TEXT_X_RANGE
    ty0, ty1 = TEXT_Y_RANGE
    
    # Create mask for text area within NAME_REGION
    text_mask = np.zeros((ny1 - ny0, nx1 - nx0), bool)
    text_mask[ty0 - ny0:ty1 - ny0, tx0 - nx0:tx1 - nx0] = True
    
    # Detect blue text within the text area
    sub = data[ny0:ny1, nx0:nx1]
    blue_diff = sub[:, :, 2] - sub[:, :, 0]
    gray = sub.mean(axis=2)
    blue_ink = (blue_diff > 50) & (blue_diff < 150) & (gray > 50) & (gray < 240) & text_mask
    
    # Dilate to cover text strokes
    blue_ink = dilate(blue_ink, 4)
    
    # Background is white - fill detected text with white
    clean[ny0:ny1, nx0:nx1][blue_ink] = [255, 255, 255]

    # Number: dark gray/black digits on white - position-based mask
    ux0, uy0, ux1, uy1 = NUMBER_REGION
    sub2 = clean[uy0:uy1, ux0:ux1]
    h, w = sub2.shape[:2]
    pos_mask = np.zeros((h, w), bool)
    pos_mask[:, 6:300] = True  # x=289-579 in full image = 6-296 in region, extend to 299
    dark_ink = (sub2.mean(axis=2) < 200) & pos_mask
    clean[uy0:uy1, ux0:ux1] = restore(sub2, dilate(dark_ink, 3))

    result = Image.fromarray(np.clip(np.rint(clean), 0, 255).astype(np.uint8))
    result.save(DST, optimize=True)

    # Verification
    fixed = np.asarray(result).astype(np.float64)
    # Name: check text area is clean (white)
    name_sub = fixed[ny0:ny1, nx0:nx1]
    text_area = name_sub[ty0 - ny0:ty1 - ny0, tx0 - nx0:tx1 - nx0]
    residual_name = int((((text_area[:, :, 2] - text_area[:, :, 0]) > 50)
                          & (text_area.mean(axis=2) > 50)).sum())
    # Number: dark pixels in digit position
    sub2_fixed = fixed[uy0:uy1, ux0:ux1]
    pos_mask = np.zeros(sub2_fixed.shape[:2], bool)
    pos_mask[:, 6:300] = True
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