# Local meeting copilot

Suggests answers and next questions during live meetings, using models that run on the local computer.

## Business problem

Answering detailed questions live, in a second language, without sending the conversation to a cloud service.

## Solution

A local middle layer decides when to answer, retrieves approved facts, and removes sentences it cannot support.

## Architecture

The open-source Meetingly app handles capture and transcription. A Python proxy adds BM25 retrieval, the agenda and output checks in front of a local 7B model.

## Workflow

- Transcribe the call locally
- Detect a question
- Retrieve approved answer cards
- Draft with a local model
- Remove unsupported sentences
- Write the minutes

## Test results

- Private version: 59 answers in the last simulation, with no invented facts and 4 that needed care
- Private version: typically 2 to 2.4 seconds to the first sentence, with synthetic speech
- Public demo: the right card ranked first for 39 of 45 synthetic questions

## Business impact

Gives an approved answer during the call, with no fee for each question.

## Limitations

- Matches words, so unusual phrasing can miss the right card
- Needs a computer that can run a 7B model
- Checks numbers and banned phrases, not every claim

## Future improvements

- Test search by meaning against the same questions
- Add more ways of asking to the missed cards

## Technology

Python, Ollama, Meetingly (Apache-2.0)

## Test status

Partially Tested. Project records, 10 to 11 December 2026: tested in a real Google Meet call and in local simulations. On 2026-12-15 only the retrieval script was re-run.

Repository: <https://github.com/WXL0304/local-meeting-copilot>

<!-- self-check:start -->
## Self-check

**91 of 100. Pass line: 85. Passed** (checked 2026-12-22).

It listens to private conversations, and a wrong answer is spoken in a live meeting. The line starts at 75 for every project, +5 because it handles private or restricted information, +5 because people may rely on its facts.

| Area | Score | Met | Missing |
|---|---:|---|---|
| Documentation | 15/15 | README 5, Quick start 4, Architecture or method described 3, Limits stated 3 | - |
| Reproducibility | 20/20 | Requirements stated 5, Sample data included 5, Tests pass from the repository files alone 10 | - |
| Testing | 20/20 | Automated tests exist 6, Automated tests pass 8, Tests run on GitHub 6 | - |
| Business value | 11/20 | The private version was used in a real Google Meet call. | More evidence of real use 9 |
| Security | 15/15 | No secrets, personal paths or private terms 7, License 3, Security policy 2, Read-only workflow permissions by default 3 | - |
| Maintainability | 10/10 | Changelog 3, Versioned release 3, Contributing notes 2, .gitignore 2 | - |

Must pass, whatever the total:

- Met: No invented facts in the latest simulation. 59 answers, none invented, 4 that needed care.
- Met: Stays silent when nobody asks a question. 5 of 5 statements in the public test.

Room to improve:

- Business value: use it in more real calls and record which answers helped
- Accuracy: 6 of 45 test questions missed the right card; add more ways of asking
- Caution: 1 of 5 questions without an answer card was not declined

[How projects are scored](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
