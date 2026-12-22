# Carbon Intelligence

Brings carbon credit supply, auction prices and policy together, with a source for every figure in the brief.

## Business problem

Carbon market facts are spread over registries, auction reports and legal texts, and figures are often repeated without a source or date.

## Solution

One local tool for supply, prices and policy, where every figure in the brief is tied to a source.

## Architecture

Python reads the original files into a local DuckDB database. Streamlit shows six pages in two languages.

## Workflow

- Check the terms of use
- Store the original file
- Read and compare totals
- Tie each figure to a source
- Draft the brief
- Review by a person

## Test results

- 84 automated tests passed on Linux
- 12 totals recalculated separately, all matched
- 52 auction records match the official summary
- 30 sampled records reviewed by a second AI; I checked the 3 it could not open

## Business impact

Supply, prices and policy can be read in one place, with the source beside each figure. Time saved has not been measured.

## Limitations

- Puro.earth is not covered
- Abandoned mines are not marked in the source, so the count is a minimum
- Policy records are not a complete list

## Future improvements

- Check the terms for Puro.earth data
- Check United States abandoned mine projects one by one
- Add a Chinese brief

## Technology

Python, DuckDB, Streamlit

## Test status

Partially Tested. 2026-12-19 to 20: 84 automated tests passed on Linux, and all six pages were opened with real data on Windows.

Demo: <https://wxl0304.github.io/demos/carbon.html>

<!-- self-check:start -->
## Self-check

**66 of 100. Pass line: 85. Below the line** (checked 2026-12-22).

Readers may rely on its figures, and some data sources limit how they may be used. The line starts at 75 for every project, +5 because it handles private or restricted information, +5 because people may rely on its facts.

| Area | Score | Met | Missing |
|---|---:|---|---|
| Documentation | 15/15 | README 5, Steps to start it 4, Method described on this site 3, Limits stated 3 | - |
| Reproducibility | 15/20 | Requirements stated 5, Tests pass from a clean copy of the code 10 | Sample input data included 5 |
| Testing | 14/20 | Automated tests exist 6, Automated tests pass 8 | Tests run on GitHub 6 |
| Business value | 10/20 | The MVP passed its acceptance list, and all six pages work with real data. | More evidence of real use 10 |
| Security | 10/15 | No secrets or private terms in the public page and demo 7, Terms of use recorded for each data source 3 | Security policy 2, Read-only workflow permissions by default 3 |
| Maintainability | 2/10 | .gitignore 2 | Changelog 3, Versioned release 3, Contributing notes 2 |

Must pass, whatever the total:

- Met: No source, no figure. One mismatch stops the brief.
- Met: Totals match a separate calculation. 12 of 12 totals matched.

Room to improve:

- Run the tests on GitHub after every change (+6)
- Add a small invented data set, so the tool can be tried without the original files (+5)
- Set read-only permissions when the GitHub tests are added (+3)
- Start a changelog (+3)
- Mark the finished MVP as version 1 (+3)
- Add a security policy (+2)
- Add notes on how to change the code (+2)
- Business value: use the brief in regular research and collect feedback from readers
- Coverage: check the terms for Puro.earth data

[How projects are scored](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
