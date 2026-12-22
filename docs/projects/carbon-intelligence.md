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
## Project evaluation

**Attention. Performance 99, delivery 66, pass line 85** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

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
- Met: No restricted data in the public demo. Only totals are shown.
- Met: The acceptance list was approved. Approved on 20 December 2026.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| 1 of 30 records differs from the register | The source counts some credits twice while they move between registries | Keep the source figure and mark the amount that may be counted twice | The source corrects the record, or every affected project is marked | Open |

Delivery, 66 of 100:

| Area | Score | Missing |
|---|---:|---|
| Documentation | 15/15 | - |
| Reproducibility | 15/20 | Sample input data included 5 |
| Testing | 14/20 | Tests run on GitHub 6 |
| Business value | 10/20 | More evidence of real use 10 |
| Security | 10/15 | Security policy 2, Read-only workflow permissions by default 3 |
| Maintainability | 2/10 | Changelog 3, Versioned release 3, Contributing notes 2 |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
