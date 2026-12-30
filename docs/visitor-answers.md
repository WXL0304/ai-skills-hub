# Visitor answers without an AI model

XL-01 answers visitors in their own browser. No AI model is called and no question is sent anywhere.

## How it works

1. `content/answers/facts.txt` holds short approved answers in English and Chinese. Each comes with examples of how visitors ask for it. Every answer comes from public text on this site.
2. `content/answers/words.txt` lists words that mean the same ("price", "cost", "how much"). `content/answers/subjects.txt` lists what visitors call each project.
3. `scripts/xl01_learn.mjs` learns from the examples which words point to which answer. The result is a small table of word weights, `content/answers/table.{zh,en}.bin` (about 1.2 MB in Chinese and 2.0 MB in English, fetched only when the guide is opened). With it, `dashboard/assets/answers.js` is ready in about a hundredth of a second. The build uses a table only if it fits the current answers; without one the browser learns from the examples itself, in small steps, in a second or more.
4. For a question it picks the closest answer. It splits two questions in one sentence, and reads a follow-up such as "how much is it?" together with the question before.
5. When two answers are too close to call, it gives both. An answer that starts with "yes" or "no" loses that word when the question asks how, why or how much. When nothing is close, or when the question asks for something the site does not say, XL-01 says that it does not know. For things people often ask and the site does not publish, such as income or personal details, it gives a short friendly reply about what this site is for, or names a page to look at (the entries under `none`).

It can pick the wrong answer, but it cannot write one: every sentence is an approved one.

## Score

An outside examiner, ChatGPT, reads the public site and writes 200 new questions: 100 Chinese and 100 English; single questions, follow-ups, two questions at once, questions the site does not answer, and small talk. XL-01 answers them once. ChatGPT then grades every answer. After grading, the misses are used to improve the answers, so a new score always needs a new exam.

| Measure | Goal | First version | Exam 8 | Exam 9 |
| --- | --- | --- | --- | --- |
| Answered completely (main score) | 95% | about 25% | 183 of 200 (91.5%) | 194 of 200 (97%) |
| Said something the site does not support (must be zero) | 0 | not graded | 2 | 0 |

Only exams 8 and 9 were graded by ChatGPT. The figure for the first version, and exams 2 to 7 (about 70% to 90%), were read by Claude.

`tests/answers/` holds past exams 1 to 12 and 19. They are practice now, and they show whether a change breaks something:

```
python scripts/generate_dashboard.py
node tests/answers/measure.mjs
node tests/answers/measure.mjs --show
node tests/answers/measure.mjs --talk
```

After exam 9 its six misses were improved, and one more fault was fixed that the exams cannot show, because they ask each question on its own: in a longer talk a new question was sometimes read as part of the last one. `--talk` checks this.

Then the first real try-out, by the site's owner, showed what the exams do not measure: answers that were right but stiff. The most asked answers were rewritten to name their subject and give the point first, and answers were added for visitors who want to start a project of their own. On 90 new, casually worded questions about these subjects, written by Claude, the first 40 gave 26 right answers and the next 50, after more examples, gave 38 (76%). That is closer to what to expect from real visitors than the exam score.

## Second standard: how good an answer sounds

The owner then asked for a stricter standard. Every answer gets up to 100 points: factual accuracy 25, relevance 20, natural spoken tone 15, completeness 15, warmth 10, use of the conversation so far 10, varied wording 5. An answer passes at 80, and the goal is an average of 90. An invented fact, fewer than two real sentences, an answer to another question, or a price question that does not state the facts first is a fail.

| Exam 12, graded by ChatGPT on 30 December 2026, first try | Result | Goal |
| --- | --- | --- |
| Average | 72.35 (Chinese 74.01, English 70.68) | 90 |
| Answers that pass | 77 of 200 (38.5%) | |
| Follow-up questions that pass | 11 of 44 | |
| Factual accuracy | 24.58 of 25, with 2 wrong facts | 0 wrong |

So the facts are nearly always right, but they are too often given to the wrong question. Exams 10 and 11 were written the same way; read by Claude, about 70% and two thirds of their answers were good. After exam 12 about 60 answers were added or rewritten, one for each project's price, and a question that could not be answered now still sets the subject for the next one. These same 200 questions are practice now, so the new version has no score yet: that needs a new exam.

Next, ChatGPT wrote about 1,000 more questions in practice sets, and the answers grew to 698, each with more ways of asking. Exam 13 (30 December 2026, 200 new questions) was graded only for its first 40 questions, all Chinese single ones, to learn what costs points: average 86.33, 32 of 40 passed. Right answers got 90 to 98; the low scores were answers to a neighbouring question, or two answers joined that did not belong together. Both were then improved. This is a sample, not an exam result.

Exams 14 to 18 repeated this. A random 40 of each were graded first, and only an average of 90 would have earned a full grading: exam 14 had 82.7, exam 16 had 88.8 and exam 17 had 85.2. Exams 15 and 18 were dropped before grading, because Claude could see too many wrong answers. After each one its misses were fixed. Two things helped most: more ways of asking for the facts that were missed, and joining 82 pairs of answers that said nearly the same.

| Exam 19, all 200 answers graded by ChatGPT on 30 December 2026, first try | Result | Goal |
| --- | --- | --- |
| Average | 91.76 | 90 |
| Answers that pass (80 or more) | 175 of 200 (87.5%) | |

Most of the 25 misses were answers to a neighboring question; one told a visitor that a test on real meetings had been done, which it had not. All 25 were then fixed, and 19 facts were added, so the version on the site has 824 facts and is slightly newer than the graded one. The graded result is not raised for that.

Limits of this result: one examiner wrote every exam, and its questions resemble each other from one exam to the next. Real visitors will ask in other ways, so expect a lower share. No outside visitor has tested it yet, and it has not been tried on a real phone.

## Adding a fact

Add it to `content/answers/facts.txt` in both languages, in a warm spoken tone and at least two sentences long, with five or more examples of how people ask, then run `node scripts/xl01_learn.mjs`, build the site and run the past exams. Write counts as `{projects}`, `{custom}`, `{official}` or `{verified}`, so that they never go out of date.
