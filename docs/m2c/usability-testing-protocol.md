# Educational usability testing protocol: Linearia (Milestone 2C, brief §15)

A protocol for the owner (or a teacher working with the owner) to run with real learners. **No session has been run;
no participant, observation or result exists yet**, and none is reported anywhere in this milestone. The protocol
needs no new backend, no analytics and no accounts: the facilitator writes notes on paper or in a local document.

## 1. Purpose

Find out whether learners can use the explorers and activities to do six representative tasks, where they get
confused, whether they rely on automatic solving instead of thinking, and whether the visual representation helps
or misleads.

## 2. Participants and consent

- 5 to 8 learners who have met (or are meeting) matrices: for example, students in a first linear algebra course or
  in a precalculus course that covers matrices. Five sessions usually reveal most serious problems.
- Follow the school's or the organisation's rules. For anyone under 18, get permission from a parent or guardian
  and the school as those rules require. Participation is voluntary and can stop at any time.
- **Collect no personally identifying information.** Use codes (P1, P2, …). Do not record names, schools, ages,
  emails, faces or voices. If screen recording is used, record only the browser window, with consent, and delete it
  after notes are taken. Nothing is sent to Knovay or Firebase; the pages send no analytics.
- Tell participants that the site is being tested, not them, and that there are no wrong answers about the site.

## 3. Set-up

- A laptop or tablet with a current browser, at the branch preview (or a local copy); one session per participant,
  about 40 minutes. A second, optional round on a phone.
- Clear the site's local progress before each session (the erase button on /learn/, or a new private window).
- Facilitator script: read each task aloud, ask the participant to think aloud, do not help unless they are stuck
  for 3 minutes (then note "assisted" and give the smallest hint).

## 4. Tasks

Give each task in plain words, without naming the controls.

| # | Task | Where | Success means |
|---|---|---|---|
| 1 | "Build a matrix that squashes the whole plane onto a line. Then tell me why it does." | Matrix transformations | det 0 (any singular matrix); the explanation mentions dependent columns or det = 0 or areas becoming 0 |
| 2 | "Find a vector that cannot be made from these two vectors" (set u = (1, 2), v = (2, 4) beforehand). | Vectors and span | a vector off the line through (1, 2), with a reason |
| 3 | "Reduce this augmented matrix to reduced row echelon form, without using Finish automatically." (use #matrix=1,2,-1;2,4,1;3,6,0&rhs=1) | Gaussian elimination | RREF reached by the participant's own operations; they can say whether the system has solutions |
| 4 | "Find a vector that this matrix only stretches." ([[2, 1], [1, 2]]) | Eigenvalues | v along (1, 1) or (1, −1), and they state the stretch |
| 5 | "Find a vector that this matrix flips around. What does the eigenvalue tell you?" ([[1, 2], [2, 1]]) | Eigenvalues | v along (1, −1); they connect the negative eigenvalue with the reversal |
| 6 | "Change the basis. Did the vector move? What changed?" | Change of basis | they say the arrow stayed and only its coordinates changed |

Optional, if time allows: one guided activity from start to the mastery check.

## 5. What to record for each task

- Completed: yes / yes with help / no. Time taken (approximate).
- **Confusion points**: where they hesitated, what they clicked first, what they misread (quote their words).
- **Reliance on automatic solving**: did they use presets, "Suggest a next step", "Finish automatically", the
  eigenbasis button or "Show eigen-directions" instead of reasoning? Note when, and whether they could explain the
  result afterwards.
- **Did the visual help?** Ask: "What in the picture told you that?" Note whether they used the drawing, the
  numbers, or both.
- **Misinterpretations**: for example reading the first row as where î lands, thinking A·B means A first, thinking
  a basis change moves the vector, treating a ≈ value as exact.
- **Suggestions** in their own words.

A blank record sheet:

```
Participant code: P__   Device: ______   Date: ______
Task | Completed (Y / Y-help / N) | Time | Confusion points | Automatic help used? Could explain? | Visual helped? How? | Misinterpretations | Suggestions
1
2
3
4
5
6
After the session: three things that worked / three that did not:
```

## 6. After the sessions

- Put all notes in one table, by task. Count completions, and group confusion points by page and control.
- Separate problems with the interface (could not find, misread) from problems with the mathematics (a
  misconception the page should address), because they need different fixes.
- Turn each repeated problem into a proposed change, with the evidence (how many participants, which tasks), and
  bring it to the owner for a decision before anything is changed.
- Report results only from sessions that took place. Do not combine them with estimates or invented examples.

## 7. What this protocol cannot show

A handful of sessions shows usability problems, not learning gains. Measuring learning would need a different study
(pre and post tests, a comparison group) and its own approval.
