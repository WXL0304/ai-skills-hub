# Project evaluation

Every project needs a scorecard before it starts. It answers one question: is the project doing what it was meant to do?

## The cycle

1. **Set the baseline.** Write the goal, the measures, their targets and the gates in the [project charter](templates/project-charter.md), then add them to `data/scorecards.json`. `python scripts/scorecards.py --new ID` prints an empty scorecard.
2. **Collect evidence.** Record the measured value, where it comes from and the date. A value without evidence earns nothing.
3. **Evaluate.** The script calculates both scores and the status. Nobody types a total by hand.
4. **Correct.** Every missed or unmeasured target needs a cause, a corrective action and a test for when it is done.
5. **Evaluate again.** Run `python scripts/scorecards.py --record`. The earlier result stays in `data/scorecard_history.json`.

## Where the rules come from

A project's own rules come first. Where they set weights, those weights are used. Where they set no weights, every measure counts the same. Changing a measure, target, weight, gate or pass line needs a new entry in `versions` with the reason and the approval date. The checks fail until it is there, and nothing is published until it is approved.

## Two scores

- **Performance:** the weight of each measure times the share of its target that was reached. The total is never rounded up.
- **Delivery:** documentation 15, reproducibility 20, testing 20, business value 20, security 15, maintainability 10. Business value gives up to 12 points for real use and a finished result, 4 for a measured benefit and 4 for feedback from other people.

A result that is already public, such as a video on YouTube, is listed under `videos` with its link, so the score can be checked against it. Look for published results before scoring business value.

A project that publishes videos is scored by their YouTube records. In YouTube Studio, open Insights, Advanced mode, Lifetime, Content, and copy views, average percentage viewed, impressions and click-through rate of each video to `videos`. The script calculates the three measures from them, and the checks fail when they differ:

| Measure | Target | Origin of the target |
|---|---|---|
| Views for each video | 100 | YouTube says that the click-through rate varies more below 100 views |
| Share of a video that was watched | 40% | vidIQ suggests about 30% for videos of 6 to 9 minutes, and more for shorter ones |
| How often a shown cover was opened | 3.5% | The channel's own result of November 2026 |

Production checks, such as subtitles and complete shots, are gates for these projects.

Every area states the reason for its score, also when it is full. Every lost point states the cause, the improvement and how to tell that it is done.

## Pass line

A line in the project's own rules is used first. Otherwise the line starts at 75 and rises by 5 for each risk: customers pay for the result, a mistake is hard to take back, it handles private or restricted information, people may rely on its facts, or it publishes to the public web. Both scores must reach the line.

## Status

The first row that applies is the status.

| Status | When |
|---|---|
| Not started | There are targets but no results. No score is shown |
| Blocked | A gate failed, whatever the scores are |
| Blocked: review again | The same, for a project that is already online |
| Evaluation overdue | The next evaluation date has passed |
| Not evaluated | Nothing was measured, or a gate has no result |
| Unverified | A result has no evidence |
| Attention | A score is below the pass line |
| On track | Both scores reach the line and every gate passes |

A new project may go online only when it is on track. Projects that were online before 22 December 2026 stay online with their gaps shown. A project that went online on that day is listed under `waiting`, with the reason and a date for its first evaluation. Its page says that it is not evaluated and shows no score.

## Automatic checks

`validate_inventory.py` fails when a public project has no scorecard, a planned project has no baseline, weights do not add up to 100, a value is impossible, a missed target has no corrective action, a score has no reason, a lost point has no improvement, the rules changed without a new version, or the latest result is not in the history. `site_check.py` fails when a page shows a different result from the data. The monthly Quality workflow fails when an evaluation is overdue.
