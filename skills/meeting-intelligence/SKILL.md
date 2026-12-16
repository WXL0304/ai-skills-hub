---
name: meeting-intelligence
description: Turn a meeting transcript into minutes with owners, due dates and quoted evidence, then check every number and quote against the transcript. Use when the user shares a transcript or asks for minutes, action items or a follow-up draft. Not for live answers during a call, or for recording meetings.
metadata:
  version: "1.0.0"
license: MIT
---

# Meeting intelligence

**Input:** a text transcript with speaker labels, and optionally a file of approved facts. **Output:** minutes, an action table, and a list of points to check before sending.

## Steps
1. Read the whole transcript. Find out which label is our side (default `You`). If speakers are not labeled, say so and do not assign statements to people.
2. Write the minutes in the user's language, in the layout of `examples/minutes.md`: summary, actions, and points to check. Keep the action table headers in English: `Action | Owner | Due | Evidence`.
3. Copy each evidence quote word for word from the transcript. If no owner or date was said, write `not stated`.
4. Run `python scripts/check_minutes.py transcript.txt minutes.md --facts facts.json --speaker You`.
5. Fix every `NUMBER`, `ACTIONS`, `EVIDENCE`, `OWNER` and `DUE` finding. Report every `CONFLICT` to the user; it means our side said something that differs from an approved fact, and only they can decide which is right.
6. Draft a follow-up email only if asked. Never send it.

## Approved facts
`facts.json` is a list of `{"topic": "...", "keywords": ["..."], "allowed": [1, 2]}`. A sentence from our side is checked when it contains every keyword.

## If something goes wrong
- **A number was misheard:** keep the transcript's value and flag it. Do not correct it silently.
- **A number in other words, such as "a dozen":** the checker cannot read it. Confirm by eye and quote the passage.
- **Exit code 2:** the transcript is empty or a file is malformed. Fix the input first.
- **Long transcripts:** work in parts of about 5,000 words, then merge and check the result against the full transcript.

## Limits
Transcripts can contain confidential and personal information. Keep files on the user's computer, do not copy them into a repository, and do not send them to another service. The checker finds unsupported numbers, quotes, owners and due dates. In a planted-error test it did not find a reversed decision or two real numbers swapped, so a person compares the summary with the transcript before it is sent.

## Example
The files in `examples/` are synthetic. The checker reports one planned conflict: we quoted 400 a month, and the approved price is 450.

Tests: `python -m unittest discover tests`
