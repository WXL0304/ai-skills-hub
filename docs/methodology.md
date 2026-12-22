# Method

## Counting

Skills, commands, MCP servers, scripts, prompt templates and workflows are separate types. "Total skills" counts skills only.

## Quality score

| Area | Points |
|---|---:|
| Clarity | 15 |
| Reusability | 20 |
| Automation | 15 |
| Documentation | 15 |
| Testing | 20 |
| Safety and reliability | 15 |

S is 90 to 100, A is 80 to 89, B is 65 to 79, and C is below 65. A score needs written evidence for all six areas. Without it, the record is Unrated. Scores are a structured judgment, not a benchmark. Full testing points require a Verified status.

## Test status

- **Verified:** a real run passed. The note states the scope.
- **Partially Tested:** some parts were run or used.
- **Untested:** no recorded run.
- **Failed** or **Blocked:** the run failed, or could not be done safely.

Tests use sample data in an isolated folder. Skills that delete files, send messages, pay or deploy are not run.

Each skill in `skills/` has its own automated tests. `data/evaluations.json` records how many passed, and the build fails if a fresh run differs from that record. Passing tests show that the scripts work as described. They do not show that Claude's written output is good.

## Repository score

Every project is checked against 100 points: documentation 15, reproducibility 20, testing 20, business value 20, security 15 and maintainability 10. The checks inside each area depend on the kind of project: a public repository, a private application or rendered media. `data/scorecards.json` lists them all.

The pass line starts at 75. It rises by 5 for each of these: customers pay for the result, a mistake is hard to take back, it handles private or restricted information, people may rely on its facts, or it publishes to the public web. A project passes when it reaches its line and meets its must-pass checks. The rule is to publish only what passes. A project below its line lists what to improve. Projects that were online before this rule stay online with their gaps shown.

`hub.py portfolio` runs the fixed checks on the public repositories and reports any difference from the published score. The other projects are checked by hand against dated records. Business value is a judgment and is zero without written evidence. `python scripts/scorecards.py` writes each score into the project's README.

## Duplicates

Records are compared by content hash, then name, then description wording. Findings are suggestions. Nothing is merged or removed without a separate decision.

## Growth history

The trend starts with the first published update. Earlier history is not reconstructed.
