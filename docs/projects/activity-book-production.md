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

- Little Bear's Sweet Surprise is on sale on Amazon.com at $7.99 (price of 22 December 2026)
- Its 64-page interior passed the print-rule check, with 12 images flagged under 300 DPI
- The public demo builds a 26-page book that passes the same checks

## Business impact

Estimated royalty is $1.16 per copy.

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
## Project evaluation

**On track. Performance 90, delivery 92, pass line 90** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Produce a print-ready picture-puzzle book whose art, checklists and answers all match.

The book's own production rules: 8 weighted criteria for each illustration, a line of 90, and faults that stop a book whatever its score.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Lowest score among the 24 illustrations. Criteria: style 20, characters 15, composition 15, puzzle accuracy 15, lines and coloring 10, story 10, hand-drawn feel 10, print 5 | 100 | At least 90 on every page | 90 (pages range from 90 to 94) | 90.0 | Met | Page-by-page quality report, 6 December 2026. The AI that made the art also scored it, so this is not an independent review. |

Gates, which no score can replace:

- Met: Every object to find is in the picture, once, and can be recognized. 144 of 144 objects located in the final art.
- Met: Answers match the art. Icons and answer circles are cut from the same final picture.
- Met: The interior follows the print rules. The 64-page interior of Little Bear's Sweet Surprise passed.
- Met: A person approved the final version. On sale on Amazon on 16 December 2026.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Some pages only just reach the line | Busy backgrounds and small objects | Redraw the pages that scored 90 when the book is next revised | Every redrawn page scores above 90 in a review by someone who did not make it | Open |
| 12 images print below 300 DPI | The image tool's largest picture is smaller than the print size | Replace or redraw the 12 images | The print check flags no image | Open |

Delivery, 92 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The README names the problem, gives four commands with their expected output, explains the method in four steps and lists three limits. A new reader can run it without asking. |
| Reproducibility | 20/20 | It needs only Python 3.10, with nothing to install. A sample book file is included, and the same input gives the same PDF, byte for byte. |
| Testing | 20/20 | 5 of 5 automated tests passed on 22 December 2026. They cover the print rules, the shape counts, overlapping shapes, repeat builds and bad input. GitHub runs them after every change to the main version. |
| Business value | 12/20 | The work was used for a real product: Little Bear's Sweet Surprise is on sale on Amazon. That earns the 12 points for real use and a finished result. The benefit has not been measured, and no reader feedback has been collected. |
| Security | 15/15 | The privacy check of 22 December 2026 found nothing. The license and the way to report a problem are stated, and the automatic tests can only read the files. |
| Maintainability | 10/10 | Version 1.0.0 is released with a changelog. The contributing notes say which tests to run, and generated files stay out of the repository. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | The time and cost of one book were not recorded | For the next book, log the hours for design, art, layout and checks. Compare them with one puzzle page and answer made by hand. | The time for each stage and the comparison are on this page |
| Business value | -4 | No feedback from readers has been collected | Ask at least 3 families to try the book. Record which objects were hard to find and whether pens showed through the paper. | A dated summary of the feedback and the changes made |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
