# Project scorecards

Written by `scripts/scorecards.py` from `data/scorecards.json`. See the [evaluation process](project-evaluation.md).

| Project | Status | Performance | Delivery | Pass line | Open actions | Next evaluation |
|---|---|---:|---:|---:|---:|---|
| Activity book production | On track | 90 | 92 | 90 | 4 | 2027-01-22 |
| Local meeting copilot | Attention | 81 | 91 | 85 | 8 | 2027-01-22 |
| 2D animated explainer video | On track | 78 | 93 | 75 | 4 | 2027-01-22 |
| 3D host explainer video | Attention | 73 | 93 | 75 | 5 | 2027-01-22 |
| 3D character creation | Attention | 33 | 75 | 75 | 10 | 2027-01-22 |
| Carbon Intelligence | On track | 99 | 90 | 85 | 3 | 2027-01-22 |
| Skills hub maintenance | On track | 100 | 92 | 85 | 3 | 2027-01-22 |
| LinkedIn weekly: Carbon Intelligence | On track | 100 | 92 | 85 | 3 | 2027-01-22 |
| XL-01 desk pet and site guide | On track | 84 | 85 | 80 | 6 | 2027-01-22 |
| Website design | On track | 100 | 89 | 80 | 3 | 2027-01-22 |
| LinkedIn Benchmark: What High-Engagement Carbon Posts Do Differently | Not evaluated | - | - | - | - | 2027-01-05 |
| LinkedIn Engagement: Peer Comments & Replies | Not evaluated | - | - | - | - | 2027-01-05 |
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

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The README names the problem, gives four commands with their expected output, explains the method in four steps and lists three limits. A new reader can run it without asking. |
| Reproducibility | 20/20 | It needs only Python 3.10, with nothing to install. A sample book file is included, and the same input gives the same PDF, byte for byte. |
| Testing | 20/20 | 5 of 5 automated tests passed on 22 December 2026. They cover the print rules, the shape counts, overlapping shapes, repeat builds and bad input. GitHub runs them after every change to the main version. |
| Business value | 12/20 | The work was used for a real product: Little Bear's Sweet Surprise is on sale on Amazon. That earns the 12 points for real use and a finished result. The benefit has not been measured, and no reader feedback has been collected. |
| Security | 15/15 | The privacy check of 22 December 2026 found nothing. The license and the way to report a problem are stated, and the automatic tests can only read the files. |
| Maintainability | 10/10 | Version 1.0.0 is released with a changelog. The contributing notes say which tests to run, and generated files stay out of the repository. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | The time and cost of one book were not recorded | For the next book, log the hours for design, art, layout and checks. Compare them with one puzzle page and answer made by hand. | The time for each stage and the comparison are on this page |
| Business value | -4 | No feedback from readers has been collected | Ask at least 3 families to try the book. Record which objects were hard to find and whether pens showed through the paper. | A dated summary of the feedback and the changes made |

## Local meeting copilot

### Project evaluation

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

## 2D animated explainer video

### Project evaluation

**On track. Performance 78, delivery 93, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Publish correct explainer videos that people choose to open and keep watching, without paid tools.

The YouTube records of the published videos are the standard. The three measures count the same. Production checks are gates.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Views for each video | 33 | 100 | 35.5 | 11.8 | Below target | 462 views of 13 videos. The target is the point from which YouTube calls the opening rate more stable |
| Share of a video that was watched | 33 | 40% | 42.2% | 33.3 | Met | Average percentage viewed, weighted by views and length. An industry guide suggests about 30% for videos of 6 to 9 minutes and more for shorter ones |
| How often a shown cover was opened | 33 | 3.5% | 5.1% | 33.3 | Met | 3,031 times shown. The target is the channel's own result of November 2026; YouTube gives 2% to 10% as usual |

Gates, which no score can replace:

- Met: No layout or timing warning is left. 0 warnings in the render of 16 December 2026.
- Met: Planted errors are caught. 4 of 4 kinds found in the tests.
- Met: Every published video has subtitles in three languages. 13 of 13: English, Chinese and Spanish.
- Met: One storyboard gives every planned version. 4 of 4 videos on 16 December 2026.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| 35.5 views for each video, below 100 | The covers were shown only 3,031 times; three videos have fewer than 13 views | Give the five least viewed videos a title that answers a search question, link them from the most viewed one, and compare after 28 days | The average reaches 100 views | Open |
| Accuracy of the statements was not measured | The storyboard has no field for a source | Add a source to every factual line and count them in the check | The report shows 100% of factual lines with a source | Open |

Delivery, 93 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The README gives the commands, explains how one storyboard becomes four pages, links to a finished sample, and states that the public version has no sound or MP4 export. |
| Reproducibility | 20/20 | It needs only Python 3.10. The storyboard and its finished output are both included, and a test confirms that they still match. |
| Testing | 20/20 | 5 of 5 automated tests passed on 22 December 2026. They build every version and confirm that four kinds of planted error are found. GitHub runs them after every change to the main version. |
| Business value | 13/20 | 13 videos made with the 2D method are public on YouTube, published from 18 November to 17 December 2026. That earns the full 12 points for use and result. One viewer wrote that a video was useful, which earns 1 of the 4 points for feedback. The time saved has not been measured. |
| Security | 15/15 | The privacy check of 22 December 2026 found nothing. The finished pages load no outside files, and text is made safe before it is shown. The license and the automatic tests' read-only access are stated. |
| Maintainability | 10/10 | Version 1.0.0 is released with a changelog. The contributing notes say which tests to run, and generated files stay out of the repository except for the chosen sample. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | The time saved was not measured | Change one sentence in all four versions, once with this workflow and once in a normal video editor. Time both. | Both times are on this page |
| Business value | -3 | Only one viewer has written a comment | Show the video to at least 5 people. Ask each to repeat the main point and name one unclear scene. | The answers and the changes made are recorded |

## 3D host explainer video

### Project evaluation

**Attention. Performance 73, delivery 93, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Publish films with a 3D host that people choose to open and keep watching.

The YouTube records of the published videos are the standard. The three measures count the same. Production checks are gates.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Views for each video | 33 | 100 | 19.0 | 6.3 | Below target | 38 views of 2 videos. The target is the point from which YouTube calls the opening rate more stable |
| Share of a video that was watched | 33 | 40% | 47.9% | 33.3 | Met | Average percentage viewed, weighted by views and length. An industry guide suggests about 30% for videos of 6 to 9 minutes and more for shorter ones |
| How often a shown cover was opened | 33 | 3.5% | 5.9% | 33.3 | Met | 240 times shown. The target is the channel's own result of November 2026; YouTube gives 2% to 10% as usual |

Gates, which no score can replace:

- Met: The sample is complete, with voice and charts. 3 shots, 386 frames, 13 seconds.
- Met: Damaged shots are replaced. 4 shots with a black cup were rendered again.
- Met: Every shot of the film is complete and undamaged. 31 of 31 shots, checked by eye on 9 December and by script on 22 December 2026.
- Met: Every published film has subtitles in three languages. 2 of 2: English, Chinese and Spanish.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| 19.0 views for each video, below 100 | Only two films are public, and their covers were shown 240 times | Publish the vertical short of under 60 seconds cut from each film, link it to the full film, and compare after 28 days | The average reaches 100 views | Open |
| Beak timing had not been measured | The method uses loudness only | Compare the beak opening with the sound in each shot | Done on 22 December 2026: in all 47 shots the beak is at most 1 frame (0.03 seconds) away from the sound | Done |
| No viewer rating | Only the maker has judged the movement | Ask at least 3 viewers to rate the sample | The ratings and the comments are recorded | Open |
| Render time has no target | It was never set at the start | Set a target, then try fewer light samples | A test meets the target without visible noise | Open |

Delivery, 93 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | This page explains the five production steps, gives a guide to making your own, records three mistakes with their fixes, and lists three limits. |
| Reproducibility | 20/20 | The tools are listed, and saved files have been rendered again: a 386-frame sample on 16 December 2026, and 3 frames of an older shot on 22 December. A small public scene with a plain figure, a spoken line and both scripts can be rendered with Blender alone. The owl itself stays private. |
| Testing | 20/20 | The test render has a date, a frame count and a time, and all 3 planned shots were finished. Since 22 December 2026 a script checks every shot for missing, black or empty pictures and for a dark cup. It found the 4 shots that had a black cup, and every fault planted on purpose. |
| Business value | 13/20 | Two complete films with this host are public on YouTube, published on 4 and 9 December 2026. That earns the full 12 points for use and result. One viewer pointed out an unclear figure and a correction was published, which earns 1 of the 4 points for feedback. The work saved has not been measured. |
| Security | 15/15 | The privacy check of 22 December 2026 found nothing on this page. The rights are stated, and the voice, host and film are all made on a local computer. |
| Maintainability | 10/10 | The host and studio were built once and used again, and the next steps are listed. Both now have version numbers, a changelog and an unchanged copy, which are kept on the local computer. An older shot was rendered again from that copy. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | The work saved by reusing the studio was not recorded | For the next film, log the hours for the script, performance, charts and checking apart from the render time. | Hours for the first and the next film can be compared |
| Business value | -3 | Only one viewer's comment has been used | Ask at least 5 viewers to compare the host with a version that shows charts only, for clarity and interest. | The ratings and comments are on this page |

## 3D character creation

### Project evaluation

**Attention. Performance 33, delivery 75, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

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

Delivery, 75 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | This page explains the six production steps, gives a guide to making your own, records three mistakes with their fixes, and lists three limits. |
| Reproducibility | 15/20 | The tools are listed, and on 16 December 2026 the saved model script produced all 24 views again. Other people cannot repeat it, because the script is not public. |
| Testing | 14/20 | The render has a date and a time, 4 minutes 14 seconds, and all 24 planned views were finished. The 16 expressions are checked only by eye, so a later change could break one unnoticed. |
| Business value | 12/20 | The owl hosts two films that are public on YouTube and appears on their covers. That earns the full 12 points for use and result. The benefit over drawing each picture and the opinion of other people have not been recorded. |
| Security | 15/15 | The privacy check of 22 December 2026 found nothing on this page. The rights are stated, and both the concept pictures and the model were made on a local computer. |
| Maintainability | 4/10 | The character was built once and is used again, and the next steps are listed. There is no changelog or version number, although the eyes were already replaced once. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Reproducibility | -5 | The model script is private | Publish a simple version that builds the body, glasses and one expression, without the finished owl's exact design. | Another person builds the figure by following the README |
| Testing | -6 | The expressions are checked only by eye | Write a script that renders all 16 expressions from the same camera and marks any picture that differs from the approved one. | 16 of 16 pictures are compared, and a change made on purpose is found |
| Business value | -4 | The benefit over drawing each picture was not measured | Make the same 5 poses with the model and with an AI picture tool. Compare the time and count the changed features. | The time and the count for both methods are on this page |
| Business value | -4 | No opinion from other people has been collected | Show 5 people the happy, sad and surprised faces without labels and ask which feeling they see. | The share of correct answers is recorded, and unclear faces are redrawn |
| Maintainability | -3 | Changes are not recorded in one place | Start a changelog. For each change to the character, write the date, what changed and why, beginning with the changes already known. | Every later change has a dated entry |
| Maintainability | -3 | The versions of the character are not numbered | Number the glass-eye owl 1.0 and the drawn-eye owl 2.0, and keep an unchanged copy of each. | Every new picture names the version it used |

## Carbon Intelligence

### Project evaluation

**On track. Performance 99, delivery 90, pass line 85** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Bring supply, prices and policy together, with a source for every figure.

The project plan's acceptance list. It sets pass conditions but no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Pages that work with real data | 12 | 6 | 6 | 12.5 | Met | Opened one by one on Windows, 20 December 2026 |
| Figures in the brief with a source | 12 | 100% | 100% | 12.5 | Met | The program writes no brief when a figure does not match |
| Sampled records that match the source register | 12 | 30 of 30 | 29 | 12.1 | Below target | Reviewed on 19 and 20 December 2026: 26 matched in a second AI's check, 3 were checked by hand, 1 differed |
| Totals that match a separate calculation | 12 | At least 10 | 12 | 12.5 | Met | 12 of 12 matched |
| Automated tests passed | 12 | At least 25 | 104 | 12.5 | Met | All passed on Linux and Windows on 22 December 2026; 1 more was skipped because it needs an original report |
| New records after importing the same file twice | 12 | 0 | 0 | 12.5 | Met | Covered by an automated test |
| Time to filter, for 95 of 100 tries | 12 | 3 seconds or less | 0.05 seconds | 12.5 | Met | 60 tries, without the browser's drawing time |
| Time to draft the brief | 12 | 10 minutes or less | 0.42 seconds | 12.5 | Met | Middle value of 5 runs, with the data already imported |
| Comparison with making the brief by hand | - | 3 timed tries | - | - | Waived | Dropped on 20 December 2026, so no time saving is claimed |

Gates, which no score can replace:

- Met: No source, no figure. One mismatch stops the brief.
- Met: No restricted data in the public demo. Only totals are shown, and the public code holds no data files.
- Met: The acceptance list was approved. Approved on 20 December 2026.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| 1 of 30 records differs from the register | The source counts some credits twice while they move between registries | Keep the source figure and mark the amount that may be counted twice | The source corrects the record, or every affected project is marked | Done |

Delivery, 90 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The README gives the start steps, the commands, the sources with credit and what is not supported. This page explains the method in five steps and lists four limits. |
| Reproducibility | 20/20 | The required packages are listed, and the tests pass on GitHub from the repository files alone. One command makes an invented sample and opens all six pages without any download. |
| Testing | 20/20 | 104 automated tests pass on Linux and Windows, and GitHub runs them after every change. One more test is skipped there, because it needs an original report. |
| Business value | 10/20 | The first version passed its acceptance list, and all six pages work with real data. It is not yet part of regular research, so it earns 10 of the 12 points for use and result. The comparison with manual work was dropped, and there is no reader feedback. |
| Security | 15/15 | The code holds no secrets, private terms or downloaded data. It has the MIT license, a security note and written terms for each source, and the automatic runs may only read the repository. |
| Maintainability | 10/10 | Version 0.3.0 is published with a changelog and a note on how to contribute, and every brief states the version that made it. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | There is no measured benefit; the comparison with manual work was dropped | Over 4 weeks of use, count the errors the source check stops and the figures found without opening the original files. | Both counts are on this page; no time saving is claimed |
| Business value | -4 | No feedback from readers has been collected | Send one brief to 3 readers who follow carbon markets. Ask which figure was useful and which source was unclear. | The answers and the changes made are recorded |
| Business value | -2 | The brief is not yet used in regular research | Draft one brief a week for 4 weeks and use it for real questions. | 4 dated briefs, each with the question it answered |

## Skills hub maintenance

### Project evaluation

**On track. Performance 100, delivery 92, pass line 85** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Keep this site correct and current without publishing anything private or unapproved.

Taken from the site's own release checks and roadmap. They set no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Tests of the original skills passed | 20 | 27 of 27 | 27 | 20.0 | Met | Run again on 22 December 2026 |
| Privacy check findings | 20 | 0 | 0 | 20.0 | Met | Security check, 22 December 2026 |
| Page and link problems | 20 | 0 | 0 | 20.0 | Met | Site check, 22 December 2026 |
| Records published without approval | 20 | 0 | 0 | 20.0 | Met | The publishing step exports only approved wording |
| Most-used official skills tested | 20 | 5 | 5 | 20.0 | Met | dataviz, xlsx, pdf, docx and pptx each have a dated, partial test. The skills were chosen by hand, because use is not counted |

Gates, which no score can replace:

- Met: The privacy check has no findings. 0 findings on 22 December 2026.
- Met: Every public record is approved word by word. A changed record is held back until it is approved again.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| All five tests are partial: docx and pptx were tested by editing existing files only | Their own scripts and new files need add-on packages that are not installed on this computer | Install the packages in a separate folder, then make one new document and one new deck with the skills' scripts | Both new files open without a repair message, and the skills' own check passes | Open |

Delivery, 92 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The README explains the site, its five steps and its labels, and links to separate guides for use, maintenance, design and method. Three limits are stated. |
| Reproducibility | 20/20 | It needs only Python 3.10. The reviewed data is in the repository, so the whole site can be built and tested from these files alone. |
| Testing | 20/20 | The site's own tests and all 27 skill tests passed on 22 December 2026, together with 155 page views in a real browser. GitHub runs the checks before each deployment. |
| Business value | 12/20 | It maintains this whole website, which is public and in regular use. That earns the 12 points for real use and a finished result. The time saved has not been measured, and nobody else has set it up. |
| Security | 15/15 | Private and public data are kept apart, and a changed record is held back until its wording is approved again. The privacy check of 22 December 2026 found nothing. Automatic runs are read-only by default. |
| Maintainability | 10/10 | Versions 2.0.0 and 3.0.0 are released with a changelog. The contributing notes list the checks to run, and private and generated files stay out of the repository. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | The time saved was not measured | Time the next 3 updates, from scan to publication, and one update of the same list by hand. | The 3 times and the manual time are on this page |
| Business value | -4 | Nobody else has set it up | Ask one person to follow the user guide on another computer. Note every step where they stop. | A second person builds the site, and the guide is corrected |

## LinkedIn weekly: Carbon Intelligence

### Project evaluation

**On track. Performance 100, delivery 92, pass line 85** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Publish one sourced English insight on carbon markets and finance every week.

The column's own rules: topics scored out of 100 from primary sources, every figure checked against the original text, human approval before publishing.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Issues published in the weekly cycle | 25 | 4 of 4 | 4 | 25.0 | Met | No.002 to No.005 published on 1, 8, 15 and 22 December 2026 |
| Issues with every figure checked against the source before publishing | 25 | 4 of 4 | 4 | 25.0 | Met | Project record: each of No.002 to No.005 was checked figure by figure before publishing |
| Issues with recorded audience engagement | 25 | 4 of 4 | 4 | 25.0 | Met | Engagement recorded 22 December 2026 for No.002 to No.005: likes 3, 2, 5, 0; comments and reposts 0; views tracked from No.006 |
| Published issues with a direct link listed | 25 | 4 of 4 | 4 | 25.0 | Met | Direct LinkedIn links for No.002 to No.005 recorded 22 December 2026 |

Gates, which no score can replace:

- Met: Nothing is published without human approval of the seen version. Weekly workflow: approve, then publish.
- Met: No investment advice, client names or company-internal information. Design standard red lines on the project page.
- Met: Every figure traces to a specific sentence or table in the source. Design standard data rule on the project page.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Audience engagement was not measured | Engagement data was not recorded for No.002 to No.005 | Record views and engagement for the next 4 issues | 4 dated engagement records exist | Done |
| No direct links to published issues | Post links were not collected on the project page | Add the link for each published issue | 4 of 4 issues link directly to the post | Done |

Delivery, 92 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The project page explains the workflow, maintenance, cover templates, design standard and limits; a redacted operating manual is public. |
| Reproducibility | 20/20 | The redacted manual and a sample issue archive are public, and the figure-check tests pass from the repository files alone. |
| Testing | 20/20 | Automated figure-check tests exist, pass, and run in CI on GitHub; the first CI run succeeded on 22 December 2026. |
| Business value | 14/20 | Four issues are published, direct links and an engagement baseline are recorded, and likes, comments and views are the agreed measures. The trend and reader feedback are not yet measured. |
| Security | 15/15 | No secrets or internal information in public files; source terms and a complete workflow permissions record are public. |
| Maintainability | 8/10 | Changelog, version 0.2.0 and contributing notes are public; no .gitignore is recorded for this workflow. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | No reader feedback has been collected | Ask 3 readers which figure was useful and which source was unclear | The answers and changes made are recorded |
| Business value | -2 | Engagement baseline is recorded, but the trend over time is not yet measured | Record likes, comments and views one week after each issue for 4 weeks | 4 dated weekly engagement records show the trend |
| Maintainability | -2 | No .gitignore is recorded for this workflow | Add a .gitignore when the manual is published | Generated and private files stay out of the repository |

## XL-01 desk pet and site guide

### Project evaluation

**On track. Performance 84, delivery 85, pass line 80** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Greet visitors and lead them to the right page, without covering the page or inventing an answer.

Taken from the acceptance list in the robot's own project brief. It sets no weights, so every measure counts the same. The question test was added because the robot now guides visitors.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Expressions that work | 11 | 8 | 8 | 11.1 | Met | Lab browser check, 22 December 2026 |
| Core movements that work | 11 | 12 | 12 | 11.1 | Met | Lab browser check and logic tests, 22 December 2026 |
| Folding rounds in a row that end where they started | 11 | 20 | 20 | 11.1 | Met | Lab browser check, 22 December 2026 |
| Overlapping parts while it folds | 11 | 0 | 0 | 11.1 | Met | 188 pairs of parts at 51 moments, 22 December 2026 |
| Download size, compressed (KB) | 11 | At most 2,048 | 209 | 11.1 | Met | Measured from the built site, 22 December 2026 |
| Frames a second on a desktop computer | 11 | 60 | 132 | 11.1 | Met | 10 seconds of movement on one computer with a graphics card, 22 December 2026 |
| Frames a second on a real phone | 11 | 30 | - | 0.0 | Not evaluated |  |
| Links or buttons the robot covers for good | 11 | 0 | 0 | 11.1 | Met | Every page scrolled to its end at two widths, 22 December 2026. Before the fix, it covered the last link on wide pages |
| New questions that lead to the right page | 11 | 18 of 20 | 11 | 6.8 | Below target | 20 questions in two languages that were not used to improve the guide, 22 December 2026 |

Gates, which no score can replace:

- Met: What a visitor types is not sent anywhere. 40 questions caused 0 requests on 22 December 2026.
- Met: A visitor can put it away, and it stays away. Checked in a browser before every release.
- Met: The guide works without 3D graphics, and the robot keeps still when less motion is asked for. Browser checks passed on 22 December 2026.
- Met: The look follows the approved picture. Version 3.1 of the picture is the only reference.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Speed on a real phone is not known | So far it has run only in a phone-sized window on a computer | Open the site on one iPhone and one Android phone and record 10 seconds of movement | Both phones reach 30 frames a second, or the robot is made lighter | Open |
| 9 of 20 new questions did not reach the right page | The guide compares words and misses other ways to ask, such as single Chinese characters | Add more everyday words for every page, then test with 20 questions written by somebody else | At least 18 of the 20 new questions lead to the right page | Open |

Delivery, 85 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The robot's README explains how to start the Lab, what each file does, the requirements and four limits. Separate notes describe the arms, the fold and the site version. |
| Reproducibility | 20/20 | All code, the 3D library and the saved arm paths are in the repository. A fixed starting number replays the same behavior, and the tests passed from a new copy. |
| Testing | 20/20 | 20 logic tests and 34 Lab checks passed on 22 December 2026, together with the robot checks on the site. GitHub now runs all of them for every change. |
| Business value | 8/20 | It is finished and on every page of this site, which earns 8 of the 12 points for use and a finished result. No visitor's use is on record, and neither a benefit nor opinions have been collected. |
| Security | 15/15 | It uses no outside service, stores only whether it is put away and folded, and sends nothing. The only library is included with its license. |
| Maintainability | 7/10 | The changelog and contributing notes cover it, and a later model can replace this one if it keeps the same part names. It has no numbered release of its own yet. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | It is on every page, but no visitor's use of it is on record | Ask 5 people to find a project with XL-01's help, and note what they typed and where they landed. | 5 dated trials are summarized on this page |
| Business value | -4 | It was not measured whether visitors find pages faster with it | In the same trial, time the search for one project with XL-01 and one with the menu. | Both times are on this page |
| Business value | -4 | No opinions from visitors have been collected | Ask the same 5 people whether the robot helped, and whether it was in the way. | The answers and the changes made are recorded |
| Maintainability | -3 | The current version is not a numbered release yet | Publish version 3.1.0 on GitHub after this page is approved. | Version 3.1.0 is on the releases page |

## Website design

### Project evaluation

**On track. Performance 100, delivery 89, pass line 80** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Let a visitor see what this site is, find a project and read it easily on any screen.

Taken from the site's own design rules and release checks. They set no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Lowest Lighthouse score: speed | 14 | At least 90 | 90 | 14.3 | Met | 7 pages on phone and desktop settings, 22 December 2026 |
| Lowest Lighthouse score: accessibility | 14 | At least 95 | 96 | 14.3 | Met | 7 pages on phone and desktop settings, 22 December 2026 |
| Lowest Lighthouse score: best practices | 14 | At least 90 | 100 | 14.3 | Met | 7 pages on phone and desktop settings, 22 December 2026 |
| Lowest Lighthouse score: search | 14 | At least 90 | 100 | 14.3 | Met | 7 pages on phone and desktop settings, 22 December 2026 |
| Page views with sideways scrolling, an error or a missing file | 14 | 0 | 0 | 14.3 | Met | 205 views in Chrome at four widths, 22 December 2026 |
| Phone buttons lower than 44 pixels | 14 | 0 | 0 | 14.3 | Met | 424 buttons on 41 pages, 22 December 2026. Before the fix, more than half were lower |
| Pages that exist in both languages | 14 | 100% | 100% | 14.3 | Met | Site check, 22 December 2026. The stand-alone animation demo is not counted |

Gates, which no score can replace:

- Met: A new layout is approved from a preview before it goes online. The showcase, the tool pages and the merged site were each approved.
- Met: The text can be read without scripts. Browser check, 22 December 2026.
- Met: Motion stops when a device asks for less. Browser check, 22 December 2026.

Gaps: none. Every target is met.

Delivery, 89 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The design rules list every color, font, distance and part, and explain the two modes. The README shows how to build the site, and three limits of the design are stated. |
| Reproducibility | 20/20 | Fonts, styles and reviewed data are in the repository. Python 3.10 builds the whole site from these files alone. |
| Testing | 20/20 | Every page is opened in a real browser at four widths and in both themes before each release. Lighthouse runs once a month, and a new script measures buttons and covered links. |
| Business value | 12/20 | This whole website uses the design and is public, which earns the 12 points for real use and a finished result. Neither the benefit for visitors nor their opinions have been collected. |
| Security | 15/15 | Pages load nothing from other companies unless a visitor opens the comments. There are no cookies, and a strict rule blocks foreign scripts. |
| Maintainability | 7/10 | One file holds all design values, and the changelog covers the changes since version 3.0.0. The current design is not a numbered release yet. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | It was not measured whether visitors find things faster | Ask 5 people who have not seen the site to find one project and its score. Time each one. | The 5 times are on this page |
| Business value | -4 | No opinions from visitors have been collected | Ask the same 5 people what the site is about after 10 seconds, and what confused them. | The answers and the changes made are recorded |
| Maintainability | -3 | The current version is not a numbered release yet | Publish version 3.1.0 on GitHub after this page is approved. | Version 3.1.0 is on the releases page |

## LinkedIn Benchmark: What High-Engagement Carbon Posts Do Differently

Not evaluated yet. This page was added on 22 December 2026. Its targets have not been agreed and its results have not been checked, so no score is shown. First evaluation by 2027-01-05.

## LinkedIn Engagement: Peer Comments & Replies

Not evaluated yet. This page was added on 22 December 2026. Its targets have not been agreed and its results have not been checked, so no score is shown. First evaluation by 2027-01-05.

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
