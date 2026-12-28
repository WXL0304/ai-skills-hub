# LinkedIn carbon weekly: Carbon Intelligence

A weekly English LinkedIn column on carbon markets and carbon finance. Every figure is checked against its original source before publishing.

## Business problem

Carbon market news is plentiful, but figures are often repeated without the original source, date or limits, so readers cannot tell what is established and what is still pending.

## Solution

Carbon Intelligence is a weekly English LinkedIn column. Each issue takes one authoritative source, explains what it means for the industry, and checks every figure against the original text before publishing.

## Architecture

A fixed weekly workflow: scored topic selection from primary sources, drafting in English, an independent figure-by-figure check, a visual summary, and human approval before anything is published.

## Workflow

- Score candidate topics from primary sources
- Read the original source in full
- Draft the English post
- Check every figure against the source
- Make the visual summary
- Approve, then publish on LinkedIn

## Test results

- No.002, 1 December 2026: Article 6 supply and contracted volume
- No.003, 8 December 2026: the EU CRCF Buyers' Club first purchases
- No.004, 15 December 2026: Singapore's international carbon credit channel
- No.005, 22 December 2026: Carbon at Risk (Nature Climate Change)

## Business impact

A public, dated record of carbon market analysis that readers can trace back to the original source of every figure. Audience size has not been measured here.

## Limitations

- No.001 was produced but not published
- Post links are not listed here yet; the column lives on LinkedIn
- Analysis stays within what the original source supports; it is not investment advice

## Future improvements

- Publish No.006 in the next weekly cycle
- Add direct links to each published issue

## Technology

LinkedIn, ChatGPT (visuals)

## Test status

Partially Tested. Issues No.002 to No.005 were published on 1, 8, 15 and 22 December 2026, each after a figure-by-figure check against the original source.

Repository: <https://github.com/WXL0304/carbon-intelligence>

## LinkedIn maintenance

Alongside the weekly column, this project maintains the company page on LinkedIn: new posts on the company page are checked daily, duplicate-checked, then reposted without added comment and liked from the column author's account, verified in Activity, and reported to the author.

## Cover templates

Each issue's cover uses one of four templates, chosen by what the source contains: key number (one figure carries the story), data chart (official time-series data only), timeline (dated steps in order), or framework (fact → mechanism → industry impact, drawn with icons).

## Design standard

- Canvas: 1080×1350 portrait
- Brand colours: deep sea blue #102C3C, forest green #356B59, ivory #F5F2EB, champagne gold #B69A62
- Top-left: CARBON INTELLIGENCE + subtitle (Research · Markets · Policy · Finance); top-right: INSIGHT No.NNN + category
- Serif headline stating the finding plainly; centre graphic or icons; source line along the bottom
- Data: only figures from the original source, each traceable to a specific sentence or table, with unit and base period
- Write the full cover text list first and fact-check it with the post; generate with ChatGPT (every line given, exact spelling required), Python PIL as fallback
- Zoom in and verify every word and number character by character; fix or regenerate on any error, then independent re-check
- No third-party logos implying endorsement, no investment advice, no client names, no company-internal information
