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

Repository: <https://github.com/WXL0304/carbon-intelligence>

Demo: <https://wxl0304.github.io/demos/carbon.html>

<!-- self-check:start -->
## Project evaluation

**Attention. Performance 99, delivery 56, pass line 85** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Bring supply, prices and policy together, with a source for every figure.

The project plan's acceptance list. It sets pass conditions but no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Pages that work with real data | 12 | 6 | 6 | 12.5 | Met | Opened one by one on Windows, 20 December 2026 |
| Figures in the brief with a source | 12 | 100% | 100% | 12.5 | Met | The program writes no brief when a figure does not match |
| Sampled records that match the source register | 12 | 30 of 30 | 29 | 12.1 | Below target | Reviewed on 19 and 20 December 2026: 26 matched in a second AI's check, 3 were checked by hand, 1 differed |
| Totals that match a separate calculation | 12 | At least 10 | 12 | 12.5 | Met | 12 of 12 matched |
| Automated tests passed | 12 | At least 25 | 84 | 12.5 | Met | All passed on Linux |
| New records after importing the same file twice | 12 | 0 | 0 | 12.5 | Met | Covered by an automated test |
| Time to filter, for 95 of 100 tries | 12 | 3 seconds or less | 0.05 seconds | 12.5 | Met | 60 tries, without the browser's drawing time |
| Time to draft the brief | 12 | 10 minutes or less | 0.42 seconds | 12.5 | Met | Middle value of 5 runs, with the data already imported |
| Comparison with making the brief by hand | - | 3 timed tries | - | - | Waived | Dropped on 20 December 2026, so no time saving is claimed |

Gates, which no score can replace:

- Met: No source, no figure. One mismatch stops the brief.
- Met: No restricted data in the public demo. Only totals are shown, and the public code holds no data files.
- Met: The acceptance list was approved. Approved on 20 December 2026.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| 1 of 30 records differs from the register | The source counts some credits twice while they move between registries | Keep the source figure and mark the amount that may be counted twice | The source corrects the record, or every affected project is marked | Done |

Delivery, 56 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The README gives the start steps, the commands, the sources with credit and what is not supported. This page explains the method in five steps and lists four limits. |
| Reproducibility | 15/20 | The required packages are listed, and the tests passed from a clean copy of the code on 22 December 2026. No sample input is included, so a new user must first download the original files. |
| Testing | 14/20 | 84 automated tests passed on Linux on 19 December 2026. They still have to be started by hand, so a change could be saved without being tested. |
| Business value | 10/20 | The first version passed its acceptance list, and all six pages work with real data. It is not yet part of regular research, so it earns 10 of the 12 points for use and result. The comparison with manual work was dropped, and there is no reader feedback. |
| Security | 0/15 | The code is public since 22 December 2026. It holds no secrets and no downloaded data, but the privacy check asks for two lines to be reworded. There is no license, no written way to report a problem, and no automatic run with limited permissions. |
| Maintainability | 2/10 | Downloaded data and generated files stay out of the repository. There is no changelog, version number or note on how to change the code, so progress is hard to follow. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Reproducibility | -5 | The tool cannot be tried without the original files | Add a small invented data set for supply, prices and policy, clearly marked as invented, with one command to load it. | All six pages open on a new computer without any download |
| Testing | -6 | The tests must be started by hand | Add a GitHub workflow that installs the packages and runs all tests after every change, with test files that may be stored there. | A change with an error is stopped by a failed check |
| Business value | -4 | There is no measured benefit; the comparison with manual work was dropped | Over 4 weeks of use, count the errors the source check stops and the figures found without opening the original files. | Both counts are on this page; no time saving is claimed |
| Business value | -4 | No feedback from readers has been collected | Send one brief to 3 readers who follow carbon markets. Ask which figure was useful and which source was unclear. | The answers and the changes made are recorded |
| Business value | -2 | The brief is not yet used in regular research | Draft one brief a week for 4 weeks and use it for real questions. | 4 dated briefs, each with the question it answered |
| Security | -7 | The privacy check asks for two lines in the planning notes to be reworded | Merge the corrected wording, then run the privacy check on every file in the repository. | The check finds nothing |
| Security | -3 | The code is public, but the repository does not say how others may use it | Choose a license and add the file. To keep all rights, say so in the README. | The repository page shows the terms of use |
| Security | -3 | There is no automatic run, so no limited permission has been set | When the GitHub workflow is added, give it permission to read files only. | The workflow file states read-only access |
| Security | -2 | There is no written way to report a security problem | Add a short security file: how to report a problem, which data must never be stored, and that the tool runs only on the local computer. | The file is linked from the README |
| Maintainability | -3 | Changes are not recorded in one place | Start a changelog. For each change to the tool, write the date, what changed and why, beginning with the changes already known. | Every later change has a dated entry |
| Maintainability | -3 | The finished first version has no number | Mark the accepted code of 20 December 2026 as version 1.0.0 and write the version on each brief. | A brief can be traced to the code that made it |
| Maintainability | -2 | There is no note on how to change the code | Explain how to add a source: check its terms, add a reader, add a test and compare the totals. | A new source can be added by following the note |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
