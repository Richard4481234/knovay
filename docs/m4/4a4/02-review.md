# Knovay 2.6 · Private review worksheet

Reviewer ____________________     Date ____________________

Device, operating system, browser and version ________________________________________

## First pass

For each trial, record your prediction before moving a control. Write down an observation, your explanation and any confusing text or missing feedback. Resize the window or turn the phone sideways after one edit. Check that the calculation and your place survive.

| Trial | What to try | Prediction and evidence |
| --- | --- | --- |
| E1 | Select the example with two solutions from one start. Does the field determine just one curve? | |
| E2 | Compare exp(x/2) and 2 exp(x/2) in exponential growth. Check the initial value separately. | |
| E3 | Compare the punctured-plane examples. Why does one loop integral disagree with global exactness? | |
| E4 | At rate −5 and step 0.5, predict the next Euler value. Halve the step and try again. | |
| E5 | Compare the undamped driven system at resonance with positive damping. | |
| E6 | Move the probe to x = 1.5 in the complex-poles example. Raise the order. | |
| E7 | Reduce the sine example's transform parameter to zero. Compare the finite window with the improper integral. | |
| E8 | Choose Center. Predict the distance after a full rotation. Set both diagonal entries to −0.5 and replay. | |

## Investigate the flagship

1. Choose Saddle and put the initial point at (0, 1). Then change x(0) to 0.01. Which motion can be misleading about stability?
2. Choose the two repeated-root examples. Count the invariant directions. What term appears in the second solution?
3. Compare Attracting line, Zero roots · shear and Zero matrix. Turn on nullclines. Try an initial condition on an equilibrium line and another just off it.
4. Choose Transient growth. Move the time slider from 0 to 1 and then to 6. Could a learner infer stability from only the first second?
5. Send a nonzero vector and the matrix to both Linearia pages. Compare the direction of Au(0) with the time evolution shown in E8.

## Guided activities

Complete each activity with one intentionally wrong prediction. Try opening mastery early. Record one mismatched pair, then record a pair that changes just one variable. Remove a row before mastery. Try one incorrect practice answer. Complete the check and reload. Confirm that the pathway records progress in this browser.

| Activity | Case to compare | Result or concern |
| --- | --- | --- |
| Predict the future | Same start of 1, rates 1 and 2. Try a starting value of 6 as well. | |
| Why smaller steps matter | Hold the rate at 5 and compare three and four halvings. | |
| Will the system recover? | Use displacement 2 with damping −1, 0 and 2. | |

## Answer guide

E1 shows how a non-Lipschitz right hand side permits nonuniqueness. Both E2 candidates meet the equation and only one meets the specified start. The puncture in E3 allows nonzero circulation even where the mixed partials agree. For E4 the multipliers are −1.5 and −0.25. In E5 damping limits the resonant response. E6 has a radius limited by nonreal singularities. E7 has a finite window area at zero even though the ordinary improper integral diverges.

The center stays on a circle of radius 3. The changed solution has distance \(3e^{-t/2}\). A saddle contracts along one line, while arbitrarily close starts can escape. A scalar matrix preserves every direction. A defective matrix has one eigendirection and a generalized term \(t e^{\lambda t}\). A zero matrix fixes every point. A nonzero nilpotent matrix can cause linear drift. A stable nonnormal system can grow temporarily. Linearia's matrix product gives the initial velocity.

## Physical device and accessibility record

Real-phone status is pending. On a trusted private network, run `python -I phone.py --lan` in the extracted folder. Choose the private IPv4 address on that network and open the displayed URL on the phone. The optional server exposes the single preview file to that network while running. Use Ctrl+C to end it. The default launcher uses loopback. Review external references separately.

| Real device | Touch, drag, initial point, stop and reset | Rotation, zoom and keyboard | Screen reader and spoken math | Result |
| --- | --- | --- | --- | --- |
| iPhone / Safari | | | VoiceOver | Pending |
| Android / Chrome | | | TalkBack | Pending |

On both devices visit all eight explorers. Include E1 dragging, E4 refinement, E5 playback, E6 coefficient table, an E7 boundary and E8 playback, matrix inputs and near-edge dragging. Check table scrolling, dark mode, reduced motion, focus order, error recovery and a complete activity. Log the model, versions, time to update, unexpected pauses, missing labels and exact reproduction steps.

## Release checklist

- [ ] Human mathematics review covers the eight trials, the three activities, exact input restrictions and assessment feedback.
- [ ] Physical phone and assistive technology observations above are complete and outstanding issues resolved.
- [ ] Verify Safari and Firefox behavior, including storage, workers, fallback drawing and zoom.
- [ ] Run the full site release suite in the pinned environment, including accessibility checks, public search, registry, navigation, CSP, cache invalidation, back links and regression visuals.
- [ ] Review the changes from the four repository bases and reconcile any later upstream edits. Keep this private until the owner approves the public change set.
- [ ] Decide on public paths, discoverability, counts, canonical addresses, lesson placement and release notes. Test those changes on staging.
- [ ] Obtain explicit final approval for merge and deployment. Record the deployed versions, run smoke tests and retain a rollback point.

Decision ____________________     Blocking issues ________________________________________
