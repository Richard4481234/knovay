# Educational usability testing protocol: Linearia, Milestone 2D (brief §16)

**Status: prepared, not run.** No sessions have taken place, there are no participants, and there are no results,
quotations or learning outcomes. Nothing in this document may be read as evidence that Linearia teaches anything.
The protocol collects nothing through the site: Linearia stores progress only in the learner's own browser, sends
no progress anywhere, and this protocol adds no data collection to the site.

## 1. Purpose

To find out, by watching a small number of students use the pages, whether they can do six things the 2D explorers
and activities are built for (the brief's list), and where the pages get in the way:

1. Explain why a projection minimizes distance.
2. Perform Gram–Schmidt without automatic completion.
3. Interpret a least-squares residual.
4. Explain the components of an SVD.
5. Choose an appropriate low-rank approximation.
6. Connect the determinant to volume and to rank.

It also re-runs two short tasks on 2B and 2C explorers, so problems that the new pages share with the old ones show up.

This is a usability study, not an experiment: it can show where students get stuck and what they say, not whether
Linearia works better than anything else.

## 2. Participants and consent

- Five to eight students who have met vectors and matrices (for example, in a first linear algebra course or the end
  of a strong high-school course). Five sessions usually find most of the larger problems.
- **Consent first.** The organizer (a teacher or the owner, not Knovay's software) explains what will happen and
  obtains consent in the way their school or institution requires. For anyone under 18, parental or guardian consent
  as well, and the school's own rules apply. If those rules cannot be met, do not run the session.
- Participants can stop at any time, skip any task, and ask for their notes to be destroyed.
- **What is recorded**: the observer's handwritten or typed notes about what happened on the screen and what the
  participant said, under a code such as P1, P2. **Not recorded**: names, schools, ages, grades, contact details,
  screen or audio recordings, or anything typed into the site. Notes are kept by the organizer, not uploaded to Knovay.
- No reward is promised in this protocol; if the organizer offers one, it must not depend on performance.

## 3. Set-up

- Any laptop or phone with a current browser. Use a fresh browser profile (or a private window) so that no earlier
  progress is shown, and close it afterwards: Linearia's progress lives only in that browser.
- Open the pages from the links below (the review preview, or production after release).
- About 45 minutes per participant: 5 minutes introduction, 35 minutes tasks, 5 minutes questions.
- Say: "We are testing the pages, not you. Please think aloud: say what you are looking at and what you expect to
  happen. If you get stuck, that tells us something about the pages."
- The observer does not help, except to repeat the task or to move on after about five minutes without progress.

## 4. Tasks

| # | Task (read aloud) | Where | Success means |
|---|---|---|---|
| 1 | "Here is a vector v and a line through the origin. Find the point of the line closest to v. Then tell me how you know it is the closest." (v = (2, 3), s₁ = (3, 1)) | Orthogonality and projections, in the plane | p = (27/10, 9/10) found (preset or by reasoning); the explanation mentions the right angle between v − p and the line, or uses the closest-point slider to show every other point is farther |
| 2 | "Orthogonalize these three vectors yourself, one step at a time. Do not use Play all steps or Show the result." (the page's default 3 × 3 matrix) | Gram–Schmidt and QR | each step taken with Next, and before each subtraction the participant says what is being removed and why; Q reached; they can say what QᵀQ = I means |
| 3 | "This line is the least-squares fit. What do the red dashed segments mean? Which point is fitted worst?" Then: "Would the best line change if I moved this point up by 1?" (preset "One far-off point") | Least squares, fitting data | residuals described as vertical differences between the data and the line (not perpendicular distances); the point with the largest |residual| named; predicts that the line moves toward the moved point |
| 4 | "This matrix turns the circle into an ellipse. Use the page to explain what Vᵀ, Σ and U each do." (preset "A stretch and a turn", Step by step) | The singular value decomposition | Vᵀ described as turning (or reflecting) the input so the special directions lie on the axes; Σ as stretching along the axes by σ₁ and σ₂; U as turning (or reflecting) into place; σ₁ linked to the longest semi-axis |
| 5 | "Choose the smallest rank that still looks acceptable to you for this picture, and tell me what you are giving up." Then the noisy version: "Does the best rank change?" | Low-rank approximation, built-in picture | a rank chosen with a reason that refers to the picture, the error or the energy; the trade-off stated (fewer numbers to store against more error); for the noisy picture, notices that a smaller rank can remove noise |
| 6 | "Make the volume of the box zero without making any column zero. What happened to the cube? What is the rank now?" | Determinants and volume | det A = 0 reached with nonzero columns; describes the cube as flattened into a plane (or a line); states the rank and connects det = 0 with dependent columns |
| 7 | (2B) "Build a matrix that squashes the whole plane onto a line." | Matrix transformations | any singular nonzero matrix; mentions dependent columns or det = 0 |
| 8 | (2C) "Find a vector that this matrix only stretches." ([[2, 1], [1, 2]]) | Eigenvalues and eigenvectors | v along (1, 1) or (1, −1), with the stretch |

Optional, if time allows: one stage of a guided activity (*Undo the tilt*, experiment stage), to see whether
participants read the task texts and notice when a task is done.

## 5. What to record for each task

- Completed without help / completed after the task was repeated / not completed.
- Time on task (rough, to the half minute).
- Where the participant looked first and what they tried first.
- Every point of confusion, in the participant's words where possible (paraphrased if long).
- Misconceptions said aloud, for example: "least squares minimizes the distance to the line"; "the singular values
  are the eigenvalues"; "a smaller error always means a better model"; "the determinant is the volume" (without sign).
- Interface problems: missed controls, misread labels, unexpected results, anything on a phone that was hard to tap.

## 6. After the sessions

- Summarize by task: how many completed, the main confusions, and the interface problems, each with how many
  participants met it. Report counts, not percentages, with so few participants.
- Separate problems with the pages from difficulties with the mathematics.
- Propose changes, and keep them separate from the findings.
- Delete the notes when the summary is done, unless the consent given allows keeping them.

## 7. What this protocol cannot show

- Whether students learn more or remember longer with Linearia than without it: that needs a different, larger
  study with comparison groups and ethical review.
- How Linearia works for students unlike the participants (other ages, other courses, assistive technology users).
  A separate session with screen-reader users is described in `accessibility.md` §5.
