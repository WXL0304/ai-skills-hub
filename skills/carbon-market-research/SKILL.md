---
name: carbon-market-research
description: Research carbon markets (CORSIA, voluntary and compliance markets, crediting programmes, methodologies, Article 6) from primary sources, with a checked evidence ledger. Use when the user asks for carbon market research, a market or policy brief, or a check of carbon market figures. Not for investment advice, price forecasts, or verifying a project's credits.
metadata:
  version: "1.0.0"
license: MIT
---

# Carbon market research

**Input:** a question, and optionally a region, market and date range. **Output:** a short note with citations, and `evidence.csv`.

## Steps
1. Turn the request into one question that a source could answer. State the date of the research.
2. Find primary sources first: ICAO, UNFCCC, the regulator, the crediting programme's own documents and registry. Use news and vendors only to find primary sources or to show a disagreement.
3. Open each source. A search summary is not evidence. Record what the source says, its own date, and the date you opened it.
4. Fill in `evidence.csv` with the columns of `examples/evidence.csv`. Put every figure the note will use in `figures`, separated by semicolons.
5. Write the note: answer first, then evidence, where sources disagree, and limits. Cite as `[E1]`. Say who produced each estimate and what interest they have.
6. Run `python scripts/check_evidence.py note.md evidence.csv` and fix every finding. Remove a claim that has no source.

## Points that often go wrong in this field
- Programme approval is not unit eligibility. For CORSIA, check the vintage, the activity's start date, exclusions and the host-country letter of authorization.
- Eligible, labelled, issued and available units are four different quantities.
- Approved programme lists differ by compliance period and change during the year. Give the edition date.
- Keep units exact: tonnes, Mt, units, and the currency and year for prices.

## If something goes wrong
- **A source cannot be opened:** say so and lower the confidence. Do not fill the gap from memory.
- **Sources disagree:** show both values with their dates. Do not average them.
- **Data older than a year:** the checker flags it. Confirm it is still current, or label it as historical.

## Limits
This is research, not investment, legal or tax advice. Do not recommend buying, selling or pricing credits. Keep the user's own deals, partners and documents out of notes meant for publication. The checker compares the note with the ledger; it does not open the sources.

## Example
`examples/note.md` is a real note on CORSIA unit supply, researched on 2026-12-15 from ICAO and IATA documents.

Tests: `python -m unittest discover tests`
