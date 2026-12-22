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

- Little Bear's Sweet Surprise was on sale on Amazon.com at $9.99 on 16 December 2026
- Its 64-page interior passed the print-rule check, with 12 images flagged under 300 DPI
- The public demo builds a 26-page book that passes the same checks

## Business impact

Estimated royalty is $3.15 per copy.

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

Partially Tested. Project records, December 2026: complete book packages were produced. On 2026-12-15 the finished interiors were checked again; the full pipeline was not re-run.

Repository: <https://github.com/WXL0304/ai-publishing-pipeline>

<!-- self-check:start -->
## Self-check

**92 of 100. Pass line: 85. Passed** (checked 2026-12-22).

A printed book reaches paying customers and cannot be corrected after it ships. The line starts at 75 for every project, +5 because customers pay for the result, +5 because a mistake is hard to take back.

| Area | Score | Met | Missing |
|---|---:|---|---|
| Documentation | 15/15 | README 5, Quick start 4, Architecture or method described 3, Limits stated 3 | - |
| Reproducibility | 20/20 | Requirements stated 5, Sample data included 5, Tests pass from the repository files alone 10 | - |
| Testing | 20/20 | Automated tests exist 6, Automated tests pass 8, Tests run on GitHub 6 | - |
| Business value | 12/20 | Little Bear's Sweet Surprise is on sale on Amazon. | More evidence of real use 8 |
| Security | 15/15 | No secrets, personal paths or private terms 7, License 3, Security policy 2, Read-only workflow permissions by default 3 | - |
| Maintainability | 10/10 | Changelog 3, Versioned release 3, Contributing notes 2, .gitignore 2 | - |

Must pass, whatever the total:

- Met: The interior has no print-rule failures. The 64-page interior of Little Bear's Sweet Surprise passed.
- Met: Puzzle counts match the answers. 8 of 8 puzzles in the public sample book.

Room to improve:

- Business value: record how long one book takes with and without this workflow
- Quality: replace the 12 images printed under 300 DPI
- Scope: support a second book format

[How projects are scored](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
