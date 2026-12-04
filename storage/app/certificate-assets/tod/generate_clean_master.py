#!/usr/bin/env python3
"""Regenerate the TOD certificate master used as the PDF background.

The official design (cer/TOD.webp, 2000x1414 px) contains two pieces of dynamic
text baked into the artwork: the old student name and the old certificate
number. This script removes ONLY those two regions and restores the local
background (white paper + the faint watermark) by interpolating from the
surrounding unmasked pixels, so that nothing else changes by even one bit.

Everything else - header bands, logos, the "Certificate No.:" label, both navy
rules, all course text and "Issued in: November 2026" - is left pixel-identical.

Usage:
    python3 storage/app/certificate-assets/tod/generate_clean_master.py

Exit code 0 means the verification block passed (no residual ink, zero changes
outside the two rectangles).
"""
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
SRC = os.path.join(ROOT, 'cer', 'TOD.webp')
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'TOD-clean.png')

# Measured ink bounds in template pixel space (2000x1414):
#   name   : x 430..1571, y 540..629   (baseline ~629.4, cap height ~88.6 px)
#   number : x 289..605,  y 1264..1288 (digits only; label ends at x 272,
#            navy rules at y 1253..1260 and y >= 1302)
NAME_REGION = (424, 536, 1578, 634)      # x0, y0, x1, y1 (exclusive)
NUMBER_REGION = (283, 1261, 617, 1292)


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
    """Fill masked pixels from the nearest unmasked pixel in the same row and
    column (mean of both estimates). Preserves gradients and the watermark."""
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
        print('source template not found: %s' % SRC, file=sys.stderr)
        return 2

    image = Image.open(SRC).convert('RGB')
    data = np.asarray(image).astype(np.float64)
    clean = data.copy()

    # name: blue ink only (b - r is large for the navy, ~0 for the grey watermark)
    nx0, ny0, nx1, ny1 = NAME_REGION
    sub = data[ny0:ny1, nx0:nx1]
    blue_ink = ((sub[:, :, 2] - sub[:, :, 0]) > 25) & (sub.mean(axis=2) < 235)
    clean[ny0:ny1, nx0:nx1] = restore(sub, dilate(blue_ink, 3))

    # number: dark ink only, inside a rectangle that excludes label and rules
    ux0, uy0, ux1, uy1 = NUMBER_REGION
    sub2 = clean[uy0:uy1, ux0:ux1]
    dark_ink = sub2.mean(axis=2) < 235
    clean[uy0:uy1, ux0:ux1] = restore(sub2, dilate(dark_ink, 3))

    result = Image.fromarray(np.clip(np.rint(clean), 0, 255).astype(np.uint8))
    result.save(DST, optimize=True)

    # ---- verification
    fixed = np.asarray(result).astype(np.float64)
    residual_name = int(((((fixed[ny0:ny1, nx0:nx1, 2] - fixed[ny0:ny1, nx0:nx1, 0]) > 25)
                          & (fixed[ny0:ny1, nx0:nx1].mean(axis=2) < 235))).sum())
    residual_number = int((fixed[uy0:uy1, ux0:ux1].mean(axis=2) < 235).sum())
    outside = np.ones(fixed.shape[:2], bool)
    outside[ny0:ny1, nx0:nx1] = False
    outside[uy0:uy1, ux0:ux1] = False
    delta = np.abs(data - fixed).max(axis=2)
    changed_outside = int((delta[outside] > 0).sum())
    rules = max(int(delta[1253:1261].max()), int(delta[1302:1321].max()))
    label = int(delta[1250:1301, 0:283].max())
    date = int(delta[1250:1300, 1200:2000].max())

    print('clean master written: %s (%d bytes)' % (DST, os.path.getsize(DST)))
    print('residual name ink: %d' % residual_name)
    print('residual number ink: %d' % residual_number)
    print('pixels changed outside the two regions: %d' % changed_outside)
    print('navy rules max delta: %d | label max delta: %d | issue date max delta: %d'
          % (rules, label, date))

    ok = residual_name == 0 and residual_number == 0 and changed_outside == 0 \
        and rules == 0 and label == 0 and date == 0
    print('VERIFY: %s' % ('PASS' if ok else 'FAIL'))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
