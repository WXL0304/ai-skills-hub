---
name: project-risk-audit
description: Review a project for risks and produce a ranked, checked risk register with owners, actions and due dates. Use when the user asks for a risk review, risk register or pre-launch check, or asks what could go wrong with a project. Not for legal, safety or investment sign-off.
metadata:
  version: "1.0.0"
license: MIT
---

# Project risk audit

**Input:** project documents, a plan, or a description. **Output:** `register.csv` and a one-page summary of the top risks.

## Steps
1. Read the plan, decisions, open issues and recent records. List the goal, deadline, budget and dependencies. Ask only for what is missing and changes the result.
2. Look in each area: scope, schedule, cost, people, technology, data and privacy, suppliers, legal and licensing, market, and operations. Skip areas that do not apply.
3. Write each risk as cause, event and effect. Point to evidence: a file, a date or a statement. A worry without evidence goes in the summary as a question, not in the register.
4. Score probability and impact from 1 to 5 with the scale below. Choose avoid, reduce, transfer or accept.
5. Give each risk one named owner. If nobody has agreed to own it, leave the owner empty so the checker flags it.
6. Run `python scripts/check_register.py register.csv` and fix the findings. Never invent an owner or date to clear one.
7. Summarize the five highest risks, what each needs this week, and decisions that belong to the user.

## Scale
| Score | Probability | Impact |
|---|---|---|
| 1 | Rare | Small delay or cost |
| 2 | Unlikely | Absorbed within the plan |
| 3 | Possible | One milestone moves |
| 4 | Likely | Goal, budget or a key customer is at risk |
| 5 | Almost certain | Project fails, or harm cannot be undone |

Probability times impact gives the rank: 15 or more is high, 8 to 14 medium, below 8 low. The score orders attention. It is a judgment, not a measured probability. Mention a low-probability risk with impact 5 even if its score is medium.

## If something goes wrong
- **Missing columns or exit code 2:** start from `examples/register.csv`.
- **Documents disagree:** record the disagreement as a risk and name both sources.
- **Too many risks:** merge those with the same cause. More than about 20 rows is rarely managed.

## Limits
Reading is enough for this skill. Do not assign work, contact people or change project files without a separate yes. Keep confidential details out of any public register.

## Example
`examples/register.csv` is the real register for this repository.

Tests: `python -m unittest discover tests`
