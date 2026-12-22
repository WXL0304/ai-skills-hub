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

## Project evaluation

Each project has two scores out of 100. Performance compares measured values with the project's own targets. Delivery checks documentation 15, reproducibility 20, testing 20, business value 20, security 15 and maintainability 10; the checks inside each area depend on the kind of project. Gates must pass whatever the scores say.

The [evaluation process](project-evaluation.md) explains the rules, the status words and when a project may be published. [All scorecards](scorecards.md) are generated from `data/scorecards.json`.

`hub.py portfolio` runs the fixed delivery checks on the public repositories and reports any difference from the published score. The other projects are checked by hand against dated records. Business value is a judgment and is zero without written evidence.

## Duplicates

Records are compared by content hash, then name, then description wording. Findings are suggestions. Nothing is merged or removed without a separate decision.

## Growth history

The trend starts with the first published update. Earlier history is not reconstructed.
