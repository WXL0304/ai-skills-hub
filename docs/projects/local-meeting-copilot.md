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
## Project evaluation

**Attention. Performance 78, delivery 91, pass line 85** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Give a useful, approved answer during a live meeting without sending the conversation to a cloud service.

The project plan's own score table: 6 weighted criteria, each marked from 1 to 5.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Google Meet capture, and telling the speakers apart | 25 | 5 of 5 | 4 | 20.0 | Below target | Real call, 10 December 2026: 11 of 11 sentences from the other side were labeled correctly; 1 lost its beginning |
| Time to the first sentence | 20 | 5 of 5; typical time of 3 seconds or less | 4 (2 to 2.4 seconds) | 16.0 | Below target | Two simulations of about 28 minutes, 11 December 2026, with synthetic speech; the slowest took about 5 seconds |
| Quality of answers and transitions | 20 | 5 of 5 | 4 | 16.0 | Below target | 59 answers in the last simulation: none invented, 4 that needed care |
| Uses the approved answer cards | 15 | 5 of 5 | 4 | 12.0 | Below target | The right card ranked first for 39 of 45 questions in the public test |
| Chinese and mixed-language meetings | 10 | 5 of 5 | 3 | 6.0 | Below target | Chinese search and answers worked in a replay; no real Chinese meeting has been tested |
| Privacy and stability | 10 | 5 of 5; 30 minutes without a crash | 4 | 8.0 | Below target | The app stayed open for more than an hour through two simulations without a crash; no outside connection was seen |

Gates, which no score can replace:

- Met: The other side's words arrive without copying. Shown in a real Google Meet call on 10 December 2026.
- Met: The typical first sentence takes 3 seconds or less. 2 to 2.4 seconds, with synthetic speech.
- Met: No invented facts in the latest simulation. 0 in 59 answers.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| One sentence lost its beginning | The microphone also picked up the speakers during the test | Repeat the test in a real call with a headset | Every sentence is complete and has the right speaker | Open |
| Measured only with synthetic speech | No timed real call since the last changes | Time a real 30-minute call | Typical time is 3 seconds or less in a real call | Open |
| 4 of 59 answers needed care | A small local model overstates some points | Add these cases to the output checks and test again | A new simulation has none that need care | Open |
| 6 of 45 questions missed the right card | The search matches words, not meaning | Add more ways of asking and compare a search by meaning | At least 43 of 45 rank the right card first | Open |
| No real Chinese meeting tested | The Chinese wording is still a draft | Have a person confirm the Chinese cards, then test a real call | The cards are approved and one real call is recorded | Open |
| Outgoing traffic was only sampled | No full network recording was made | Record all network traffic during one simulation | No meeting content leaves the computer | Open |

Delivery, 91 of 100:

| Area | Score | Missing |
|---|---:|---|
| Documentation | 15/15 | - |
| Reproducibility | 20/20 | - |
| Testing | 20/20 | - |
| Business value | 11/20 | More evidence of real use 9 |
| Security | 15/15 | - |
| Maintainability | 10/10 | - |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
