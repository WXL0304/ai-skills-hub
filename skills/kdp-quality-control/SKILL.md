---
name: kdp-quality-control
description: Check a paperback interior PDF against Amazon KDP print rules before upload - page count, trim size, embedded fonts, image resolution and blank-page runs. Use when the user asks to check, QA or validate a KDP book, interior or print PDF, or before they upload one. Not for ebooks, cover design, or uploading to KDP.
metadata:
  version: "1.0.0"
license: MIT
---

# KDP quality control

**Input:** an interior PDF and its trim size. **Output:** a pass or fail result with page numbers, then a short list of fixes.

## Steps
1. Ask for the trim size only if it is not in the project files. The default is 8.5 x 11 in.
2. Run `python scripts/check_interior.py <file.pdf> --trim 8.5x11`. Exit code 0 means no failures, 1 means failures, and 2 means the file could not be read.
3. Open the pages it names. Say which image or font is the cause and how large it prints.
4. Check by eye what the script cannot: text near the spine, spelling, answer pages that match their puzzles, and art quality.
5. Report failures first, then warnings. State the date of the rules below.

## Rules used
Read from KDP Help on 2026-12-15. Read them again if that is more than 90 days ago.

| Rule | Value | Level | Source |
|---|---|---|---|
| Page count | 24 to 828; narrower for some paper and trim sizes | fail | [Submission guidelines](https://kdp.amazon.com/en_US/help/topic/G201857950) |
| Page size | Equals the trim size (no-bleed books) | fail | Same page |
| Fonts | Embedded | fail | Same page |
| Blank pages in a row | Up to 4 at the start or middle, up to 10 at the end | fail | [Formatting issues](https://kdp.amazon.com/en_US/help/topic/G201834260) |
| Image resolution | At least 300 DPI at printed size | warn | [Submission guidelines](https://kdp.amazon.com/en_US/help/topic/G201857950) |
| Spine text | KDP pages give 79 or 80 pages as the minimum; 80 is used here | note | [Cover guide](https://kdp.amazon.com/en_US/help/topic/G201953020) |

Resolution is a warning because KDP's pages set the minimum but do not say that a lower value blocks submission.

## If something goes wrong
- **Exit code 2:** the file is encrypted, damaged or uses an unsupported filter. Ask for a fresh export; do not guess the result.
- **Bleed books:** pages are larger than the trim. Pass the full page size, such as `--trim 8.625x11.25`, and say so in the report.
- **Enlarged art:** scaling up a small image raises its DPI without adding detail. The script cannot see this, so ask how the art was made.

## Limits
The script only reads the PDF. Never upload, publish, change a price or edit the book file without a separate yes. A pass does not guarantee KDP's approval.

## Example
"Check the interior before I upload it" runs the script, opens the flagged pages, and returns: "No failures. 12 images on 7 pages are below 300 DPI. The largest is the title art at 139 DPI. Export it again at about twice the size."

Tests: `python -m unittest discover tests`
