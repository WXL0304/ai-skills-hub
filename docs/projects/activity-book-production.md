# Activity book production

Produces print-ready children's seek-and-find activity books, from puzzle design to cover.

## Business problem

A picture-puzzle book needs dozens of consistent pages whose checklists and answers must match the art exactly.

## Solution

Puzzle data is the single source. Icons and answer circles are cut from the final art, so they always match.

## Architecture

Structured puzzle data, image prompts, line-art vectorization, a ReportLab layout engine, then a human approval gate for each book.

## Workflow

- Design the puzzles as data
- Generate and clean the art
- Lay out pages and answers
- Check the print file
- Approve by hand
- Prepare the upload package

## Test results

- Three 64-page interiors with covers produced in December 2026
- 15 December 2026: all three interiors passed the print-rule checks, with 50 images flagged under 300 DPI
- The public demo builds a 26-page book that passes the same checks

## Business impact

Not measured yet. No sales or time-saving figures are claimed.

## Limitations

- Art needs a person to check every page
- Some art is enlarged and prints below 300 DPI
- Covers one book format

## Future improvements

- Replace low-resolution art
- Separate book settings from the scripts

## Technology

Python, ReportLab, Pillow, potrace, AI image generation

## Test status

Partially Tested. Project records, December 2026: three complete book packages were produced. On 2026-12-15 the finished interiors were checked again; the full pipeline was not re-run.

Repository: <https://github.com/WXL0304/ai-publishing-pipeline>
