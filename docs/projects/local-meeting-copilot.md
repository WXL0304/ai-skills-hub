# Local meeting copilot

Listens to a live meeting and suggests replies from answers you approved. The models run on your own computer.

## Business problem

Answering detailed questions live, in a second language, without sending the conversation to a cloud service.

## Solution

A local middle layer decides when to answer, retrieves approved facts, and removes sentences it cannot support.

## Architecture

Public version 2.0 is plain Python: a table learned in advance finds the fact, phrase blocks word it, and only sentences from approved facts pass. The private version adds live audio through the open-source Meetingly app and still uses the first method, with a local 7B model.

## Workflow

- Transcribe the call locally (private version)
- Detect a question
- Find the approved fact
- Word it from approved phrases
- Remove unsupported sentences
- Write the minutes (private version)

## Test results

- Version 2.0, three new simulated meetings: 46 of 52 questions answered right, against 12 for the first version without a language model
- Version 2.0, six earlier simulated meetings: 91 of 103 answers on the right topic, against 35, and no sentence outside the approved facts
- Private version: 59 answers in the last simulation, with no invented facts and 4 that needed care
- Private version: typically 2 to 2.4 seconds to the first sentence, with synthetic speech
- Used on this site: XL-01 answers visitors with the same method; its answers averaged 91.8 of 100 on 200 new questions

## Business impact

Gives an approved answer during the call, with no fee for each question.

## Limitations

- It knows words and phrases, not meaning, so an unusual question can get the wrong fact, said with confidence
- Version 2.0 has only been tested with typed questions and invented meetings, not in a real call
- The version that listens to live calls still uses the first method and needs a computer that can run a 7B model

## Future improvements

- Have a person judge the wording in both languages
- Bring version 2.0 into the version that listens to live calls, and time it in a real one
- Test whether a small model that compares meanings finds more of the unusual questions

## Technology

Python, Ollama, Meetingly (Apache-2.0)

## Test status

Partially Tested. Private version, 10 to 11 December 2026: tested in a real Google Meet call and in local simulations. Public version 2.0, 30 December 2026: tested with typed questions and simulated meetings only.

Repository: <https://github.com/WXL0304/local-meeting-copilot>

<!-- self-check:start -->
## Project evaluation

**Attention. Performance 81, delivery 91, pass line 85** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Give a useful, approved answer during a live meeting without sending the conversation to a cloud service.

The project plan's own score table: 6 weighted criteria, each marked from 1 to 5.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Google Meet capture, and telling the speakers apart | 25 | 5 of 5 | 4 | 20.0 | Below target | Real call, 10 December 2026: 11 of 11 sentences from the other side were labeled correctly; 1 lost its beginning |
| Time to the first sentence | 20 | 5 of 5; typical time of 3 seconds or less | 4 (2 to 2.4 seconds) | 16.0 | Below target | Two simulations of about 28 minutes, 11 December 2026, with synthetic speech; the slowest took about 5 seconds |
| Quality of answers and transitions | 20 | 5 of 5 | 4 | 16.0 | Below target | 59 answers in the last simulation: none invented, 4 that needed care |
| Uses the approved answer cards | 15 | 5 of 5 | 5 | 15.0 | Met | Public version with a local model, 22 December 2026: the right card for 43 of 45 questions, and for 57 of 60 new ones |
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
| 4 of 59 answers needed care | A small local model overstates some points. Stricter checks and fixed card wording were both tried on 22 December 2026; each still left answers that need care | Compare a larger local model on the same questions | A new simulation has none that need care | Open |
| No real Chinese meeting tested | The Chinese wording is still a draft | Have a person confirm the Chinese cards, then test a real call | The cards are approved and one real call is recorded | Open |
| Outgoing traffic was only sampled | No full network recording was made | Record all network traffic during one simulation | No meeting content leaves the computer | Open |

Delivery, 91 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The README gives the commands and a sample answer, explains the five steps from question to answer, and states four limits, including that live audio is not part of the public version. |
| Reproducibility | 20/20 | It needs only Python 3.10. The answer cards and test questions are included, so anyone can repeat the result of 39 out of 45. |
| Testing | 20/20 | 5 of 5 automated tests passed on 22 December 2026. One of them fails if the measured accuracy drops. GitHub runs them after every change to the main version. |
| Business value | 11/20 | The private version was used in a real Google Meet call, and a working public version exists. One call is not regular use, so it earns 11 of the 12 points for use and result. Benefit and feedback have not been recorded. |
| Security | 15/15 | Every card and question in the public version is invented, so no meeting content can leak. The privacy check of 22 December 2026 found nothing, and the automatic tests can only read the files. |
| Maintainability | 10/10 | Version 1.0.0 is released with a changelog. The contributing notes ask for a test with each change and allow invented data only. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | The benefit during a call was not measured | For each call, count the questions, the answers used, the answers corrected and the time to the first sentence. | Totals for at least 3 calls are on this page |
| Business value | -4 | Nobody else has tried it | Ask 2 people to install the public version and ask it 10 questions of their own. | Their results and problems are recorded, and the wrong answers are added to the tests |
| Business value | -1 | It has been used in only one real call | Use it in at least 3 more calls, with the other side's consent, and note each suggested answer that was used. | A log of 3 dated calls, without private content |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
