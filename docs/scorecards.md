# Project scorecards

Written by `scripts/scorecards.py` from `data/scorecards.json`. See the [evaluation process](project-evaluation.md).

| Project | Status | Performance | Delivery | Pass line | Open actions | Next evaluation |
|---|---|---:|---:|---:|---:|---|
| Activity book production | On track | 90 | 92 | 90 | 2 | 2027-01-22 |
| Local meeting copilot | Attention | 78 | 91 | 85 | 6 | 2027-01-22 |
| 2D animated explainer video | On track | 83 | 89 | 75 | 1 | 2027-01-22 |
| 3D host explainer video | Attention | 50 | 73 | 75 | 7 | 2027-01-22 |
| 3D character creation | Attention | 33 | 73 | 75 | 8 | 2027-01-22 |
| Carbon Intelligence | Attention | 99 | 66 | 85 | 8 | 2027-01-22 |
| Skills hub maintenance | Attention | 84 | 92 | 85 | 1 | 2027-01-22 |
| AI project manager | Not started | - | - | 80 | - | - |
| Book production skill | Not started | - | - | 90 | - | - |

## Activity book production

### Project evaluation

**On track. Performance 90, delivery 92, pass line 90** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Produce a print-ready picture-puzzle book whose art, checklists and answers all match.

The book's own production rules: 8 weighted criteria for each illustration, a line of 90, and faults that stop a book whatever its score.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Lowest score among the 24 illustrations. Criteria: style 20, characters 15, composition 15, puzzle accuracy 15, lines and coloring 10, story 10, hand-drawn feel 10, print 5 | 100 | At least 90 on every page | 90 (pages range from 90 to 94) | 90.0 | Met | Page-by-page quality report, 6 December 2026. The AI that made the art also scored it, so this is not an independent review. |

Gates, which no score can replace:

- Met: Every object to find is in the picture, once, and can be recognized. 144 of 144 objects located in the final art.
- Met: Answers match the art. Icons and answer circles are cut from the same final picture.
- Met: The interior follows the print rules. The 64-page interior of Little Bear's Sweet Surprise passed.
- Met: A person approved the final version. On sale on Amazon on 16 December 2026.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Some pages only just reach the line | Busy backgrounds and small objects | Redraw the pages that scored 90 when the book is next revised | Every redrawn page scores above 90 in a review by someone who did not make it | Open |
| 12 images print below 300 DPI | The image tool's largest picture is smaller than the print size | Replace or redraw the 12 images | The print check flags no image | Open |

Delivery, 92 of 100:

| Area | Score | Missing |
|---|---:|---|
| Documentation | 15/15 | - |
| Reproducibility | 20/20 | - |
| Testing | 20/20 | - |
| Business value | 12/20 | More evidence of real use 8 |
| Security | 15/15 | - |
| Maintainability | 10/10 | - |

## Local meeting copilot

### Project evaluation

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

## 2D animated explainer video

### Project evaluation

**On track. Performance 83, delivery 89, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Turn one storyboard into correct videos in every planned language and format, without paid tools.

Taken from the project's brief and its built-in quality check. The brief sets no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Videos completed from one storyboard | 17 | 4 | 4 | 16.7 | Met | Test render, 16 December 2026 |
| Layout warnings | 17 | 0 | 0 | 16.7 | Met | Automatic report of the same render |
| Languages rendered | 17 | 2 (English and Chinese) | 2 | 16.7 | Met | Test film, 1 December 2026 |
| Screen formats rendered | 17 | 3 (wide, vertical and square) | 3 | 16.7 | Met | Test film, 1 December 2026 |
| Paid services called | 17 | 0 | 0 | 16.7 | Met | All tools run on the local computer |
| Statements checked against a source | 17 | 100% | - | 0.0 | Not evaluated | No count was kept during the tests |

Gates, which no score can replace:

- Met: No layout or timing warning is left. 0 warnings in the render of 16 December 2026.
- Met: Planted errors are caught. 4 of 4 kinds found in the tests.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Accuracy of the statements was not measured | The storyboard has no field for a source | Add a source to every factual line and count them in the check | The report shows 100% of factual lines with a source | Open |

Delivery, 89 of 100:

| Area | Score | Missing |
|---|---:|---|
| Documentation | 15/15 | - |
| Reproducibility | 20/20 | - |
| Testing | 20/20 | - |
| Business value | 9/20 | More evidence of real use 11 |
| Security | 15/15 | - |
| Maintainability | 10/10 | - |

## 3D host explainer video

### Project evaluation

**Attention. Performance 50, delivery 73, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Finish an explainer film with a 3D host who speaks naturally beside correct charts.

Taken from the project's render records. They set no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Frames of the sample rendered | 17 | 386 | 386 | 16.7 | Met | Render of 16 December 2026 |
| Shots of a full film completed | 17 | 31 | 31 | 16.7 | Met | Film of 5 minutes 46 seconds, finished 9 December 2026 |
| Damaged shots left in the film | 17 | 0 | 0 | 16.7 | Met | Pictures checked by eye on 9 December 2026 |
| Beak movement matches the sound | 17 | Difference measured in every shot | - | 0.0 | Not evaluated | The beak follows loudness; the difference was never measured |
| Viewers find the movement natural | 17 | Rated by at least 3 viewers | - | 0.0 | Not evaluated | No viewer has been asked |
| Render time for one second of the host | 17 | A target must be set first | - | 0.0 | Not evaluated | About 3 minutes; there is no target to compare with |

Gates, which no score can replace:

- Met: The sample is complete, with voice and charts. 3 shots, 386 frames, 13 seconds.
- Met: Damaged shots are replaced. 4 shots with a black cup were rendered again.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Beak timing was not measured | The method uses loudness only | Compare the beak opening with the sound in each shot | A difference is recorded for every shot | Open |
| No viewer rating | Only the maker has judged the movement | Ask at least 3 viewers to rate the sample | The ratings and the comments are recorded | Open |
| Render time has no target | It was never set at the start | Set a target, then try fewer light samples | A test meets the target without visible noise | Open |

Delivery, 73 of 100:

| Area | Score | Missing |
|---|---:|---|
| Documentation | 15/15 | - |
| Reproducibility | 15/20 | Script or sample files public 5 |
| Testing | 14/20 | An automatic check after every render 6 |
| Business value | 10/20 | More evidence of real use 10 |
| Security | 15/15 | - |
| Maintainability | 4/10 | Changelog 3, Versioned release 3 |

## 3D character creation

### Project evaluation

**Attention. Performance 33, delivery 73, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Build one 3D character that looks the same from every side and can be used in every video.

Taken from the project's test records. They set no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Views rendered around the character | 17 | 24 | 24 | 16.7 | Met | Rendered again on 16 December 2026 |
| Speaking test completed | 17 | 1 | 1 | 16.7 | Met | First test on 3 December 2026 |
| Known faults visible from the side | 17 | 0 | 2 | 0.0 | Below target | The bow tie floats in front of the fur, and the faces look flat |
| Matches the approved concept picture | 17 | Every listed feature present | - | 0.0 | Not evaluated | No feature list was written or checked |
| Model structure is sound | 17 | No broken or overlapping surfaces | - | 0.0 | Not evaluated | The structure has not been inspected |
| Every expression renders without a fault | 17 | 16 of 16 | - | 0.0 | Not evaluated | Expressions exist, but no check of all 16 was recorded |

Gates, which no score can replace:

- Met: The model renders from every side. 24 of 24 views.
- Met: The character can speak. First speaking test on 3 December 2026.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Two faults are visible from the side | The bow tie is not attached to the body, and the faces were drawn for a front view | Attach the bow tie and draw side views | The 24 views show no fault | Open |
| Likeness was not checked | The approved features were not written down | List the features and compare them with the renders | Every feature is marked as present or fixed | Open |
| Model structure was not inspected | The work was judged by pictures only | Run Blender's mesh checks | The report shows no broken or overlapping surface | Open |
| No record for all 16 expressions | There is no automatic render check | Add a script that renders every expression | 16 of 16 pictures are checked | Open |

Delivery, 73 of 100:

| Area | Score | Missing |
|---|---:|---|
| Documentation | 15/15 | - |
| Reproducibility | 15/20 | Script or sample files public 5 |
| Testing | 14/20 | An automatic check after every render 6 |
| Business value | 10/20 | More evidence of real use 10 |
| Security | 15/15 | - |
| Maintainability | 4/10 | Changelog 3, Versioned release 3 |

## Carbon Intelligence

### Project evaluation

**Attention. Performance 99, delivery 66, pass line 85** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Bring supply, prices and policy together, with a source for every figure.

The project plan's acceptance list. It sets pass conditions but no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Pages that work with real data | 12 | 6 | 6 | 12.5 | Met | Opened one by one on Windows, 20 December 2026 |
| Figures in the brief with a source | 12 | 100% | 100% | 12.5 | Met | The program writes no brief when a figure does not match |
| Sampled records that match the source register | 12 | 30 of 30 | 29 | 12.1 | Below target | Reviewed on 19 and 20 December 2026: 26 matched in a second AI's check, 3 were checked by hand, 1 differed |
| Totals that match a separate calculation | 12 | At least 10 | 12 | 12.5 | Met | 12 of 12 matched |
| Automated tests passed | 12 | At least 25 | 84 | 12.5 | Met | All passed on Linux |
| New records after importing the same file twice | 12 | 0 | 0 | 12.5 | Met | Covered by an automated test |
| Time to filter, for 95 of 100 tries | 12 | 3 seconds or less | 0.05 seconds | 12.5 | Met | 60 tries, without the browser's drawing time |
| Time to draft the brief | 12 | 10 minutes or less | 0.42 seconds | 12.5 | Met | Middle value of 5 runs, with the data already imported |
| Comparison with making the brief by hand | - | 3 timed tries | - | - | Waived | Dropped on 20 December 2026, so no time saving is claimed |

Gates, which no score can replace:

- Met: No source, no figure. One mismatch stops the brief.
- Met: No restricted data in the public demo. Only totals are shown.
- Met: The acceptance list was approved. Approved on 20 December 2026.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| 1 of 30 records differs from the register | The source counts some credits twice while they move between registries | Keep the source figure and mark the amount that may be counted twice | The source corrects the record, or every affected project is marked | Open |

Delivery, 66 of 100:

| Area | Score | Missing |
|---|---:|---|
| Documentation | 15/15 | - |
| Reproducibility | 15/20 | Sample input data included 5 |
| Testing | 14/20 | Tests run on GitHub 6 |
| Business value | 10/20 | More evidence of real use 10 |
| Security | 10/15 | Security policy 2, Read-only workflow permissions by default 3 |
| Maintainability | 2/10 | Changelog 3, Versioned release 3, Contributing notes 2 |

## Skills hub maintenance

### Project evaluation

**Attention. Performance 84, delivery 92, pass line 85** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Keep this site correct and current without publishing anything private or unapproved.

Taken from the site's own release checks and roadmap. They set no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Tests of the original skills passed | 20 | 27 of 27 | 27 | 20.0 | Met | Run again on 22 December 2026 |
| Privacy check findings | 20 | 0 | 0 | 20.0 | Met | Security check, 22 December 2026 |
| Page and link problems | 20 | 0 | 0 | 20.0 | Met | Site check, 22 December 2026 |
| Records published without approval | 20 | 0 | 0 | 20.0 | Met | The publishing step exports only approved wording |
| Most-used official skills tested | 20 | 5 | 1 | 4.0 | Below target | 1 official skill has a recorded, partial test |

Gates, which no score can replace:

- Met: The privacy check has no findings. 0 findings on 22 December 2026.
- Met: Every public record is approved word by word. A changed record is held back until it is approved again.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| 4 of the 5 most-used official skills have no test | Original skills were tested first | Run the other 4 on sample files | 5 of 5 have a dated result | Open |

Delivery, 92 of 100:

| Area | Score | Missing |
|---|---:|---|
| Documentation | 15/15 | - |
| Reproducibility | 20/20 | - |
| Testing | 20/20 | - |
| Business value | 12/20 | More evidence of real use 8 |
| Security | 15/15 | - |
| Maintainability | 10/10 | - |

## AI project manager

Not started, so there is no score. Pass line 80. Goal: Keep plans, meeting actions and risks in one place.

| Measure | Target |
|---|---|
| Meeting actions with an owner and a date | 100% |
| Risks with a score and an owner | 100% |
| Missed targets with a corrective action | 100% |
| Figures without a source | 0 |

## Book production skill

Not started, so there is no score. Pass line 90. Goal: Let another book be made without touching private files.

| Measure | Target |
|---|---|
| Private settings left in the scripts | 0 |
| Sample books made by changing only the settings file | 1 |
| Lowest illustration score, by the same 8 criteria | At least 90 on every page |
| Puzzles whose answers match the art | 100% |
