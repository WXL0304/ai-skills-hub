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
