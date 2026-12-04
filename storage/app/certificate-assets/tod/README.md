# TOD certificate assets (raster background branch)

This folder holds everything the `background_image_path` render branch of
`App\Services\PdfCertificateService` needs to print the TOD certificate from the
official design image instead of an uploaded PDF.

| Path | Purpose |
| --- | --- |
| `TOD-clean.png` | 2000×1414 master used as the A4-landscape background. Generated from `cer/TOD.webp` with the two dynamic regions removed. **Do not edit by hand.** |
| `layout-config.json` | `layout_config` for the certificate template (text/QR geometry in mm, `render_only` whitelist, cleaning metadata). |
| `generate_clean_master.py` | Reproducible generator + verifier for `TOD-clean.png`. |
| `../fonts/` | `Anton-Regular` (OFL) for the student name, `Liberation Sans` for the number, both with FPDF `.json`/`.z` metrics. |

## Regenerating the master

```bash
python3 storage/app/certificate-assets/tod/generate_clean_master.py
```

The script exits non-zero unless:

* no residual ink is left inside the name / number rectangles,
* no pixel outside those rectangles changed (bit-identical),
* the `Certificate No.:` label, both navy rules and `Issued in: November 2026`
  are untouched.

Removed regions (template pixel space, 2000×1414):

| Region | Bounds | Mask |
| --- | --- | --- |
| old student name | x 424–1578, y 536–634 | navy ink only (`b - r > 25`, luminance < 235), 3 px dilation |
| old certificate number | x 283–617, y 1261–1292 | dark ink only (luminance < 235), 3 px dilation |

Masked pixels are restored by averaging the horizontal and vertical linear
interpolations of the nearest unmasked neighbours, which keeps paper texture and
the faint watermark continuous.

## Geometry (mm, 297 × 210 page)

Scale used: `1 template px = 0.1485 mm`.

| Field | Value |
| --- | --- |
| student name | baseline `y = 93.41`, centred on `x = 148.574`, box `180` wide, `max_width 176`, `43.1 pt`, colour `#013375` |
| certificate number | left `x = 42.58`, baseline `y = 191.36`, `15.1 pt`, prefix `LTO-`, colour `#020202` |
| QR code | `x = 246.88`, `y = 34.34`, size `39.72` (white area marked on the approved design) |

The name is drawn with `baseline_y` + `Text()` so it sits exactly on the design
baseline, and it shrinks (never stretches) when a name is wider than
`max_width`. `render_only` keeps every other dynamic field off the artwork, so
the printed course text, logos and issue date stay exactly as designed.

## Printing quality note

The master is a 2000 px-wide raster, i.e. ≈171 dpi across A4 landscape. Text and
logos are soft when printed at 300 dpi compared with a vector template; the
vector import branch (`uploaded_template_path`) remains available for
pixel-perfect output if a vector master is supplied later.
