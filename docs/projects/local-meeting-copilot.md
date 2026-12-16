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
