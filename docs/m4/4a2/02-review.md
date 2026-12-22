# Calculo 4A.2 review worksheet

Use the HTML for a quick check. For testing the full local pages, extract the ZIP and open `Launch-Knovay.cmd` on Windows, or run `python -I preview.py`. To check saved investigations across restarts, use `python -I preview.py --port 8769` each time. A random port creates a new storage origin. Browsers may restrict storage in a downloaded file.

## Learner review

Before touching a control, write down the expected result. Record what the graph showed, whether the corresponding numbers agreed and any wording that needed explanation. The answer key follows the review tasks.

| Explorer | Task | Prediction and observations |
| --- | --- | --- |
| E1 · More than one solution | Start at (−2, 0). Move the delay from 1 to 3. Where does the second curve leave the horizontal axis? What are the two slopes there? | |
| E2 · Exponential growth | Compare `exp(x/2)` with `2*exp(x/2)`. Switch the starting value from 1 to 2. Enter `1+x` in the candidate box as a control. | |
| E3 · Punctured plane | Keep the same point off the origin. Switch between the radial and vortex examples. What does one circuit tell you about each? | |
| E4 · Unstable steps | Start with λ = −5 and h = 0.5. Compare all three methods at the final time. Halve h. Compare the local and global views at a later step. | |
| E4 · Boundary and escape | At h = 0.25, set λ = −8 in the decay equation. Then select Finite escape. Find the last time offered. | |
| E5 · Damped spring | Start with m = 1 and k = 9. Try c = 0.5, 6 and 10. Predict the root types. Check x and v at time zero. | |
| E5 · Resonance | Play, pause and inspect a late peak. Set c = 0.4. Compare the shape of the envelope with the undamped response and the beats example. | |
| E5 · Physica | Try the forced example with m = 1.5, k = 16, c = 0.6 and Ω = 4. Open the linked lab in the full preview. Which properties transfer? | |

## Answer key

1. E1 leaves at x = −1, then x = 1. Both curves have slope zero at departure. The differential equation and the same initial data admit more than one solution.
2. Both exponentials satisfy the equation. The coefficient picks the value at x = 0. The linear candidate fails substitution.
3. The counterclockwise radial integral is zero. A single-valued logarithmic potential proves exactness. The vortex integral is 2π, which rules out a global potential even though the mixed derivatives agree away from the hole.
4. Euler and improved Euler amplify errors at h = 0.5. RK4 damps them. At 0.25 all three damp errors with different accuracy. Local error starts a step from the exact solution. Global error includes the effect of previous steps.
5. For z = −2 the Euler multiplier is −1 and Heun's is 1. In Finite escape the default solution has a pole at 2.5. The last grid point is 2.25.
6. Complex conjugates, one repeated root and two real roots occur in that order. The default start is x = 1 and v = 0.
7. Undamped resonant peaks grow. Damping limits the response. Nearby frequencies can produce alternating high and low peaks.
8. The Physica controls should show 1.5 kg, 16 N/m, 0.6 N·s/m and about 0.64 Hz. Physica uses its own starting state and a 2 N drive.

## Accessibility and physical devices

On a trusted private Wi-Fi network, run `python -I phone.py --lan` in the extracted ZIP. Select the host's private address and open the printed URL on the phone. Other devices on the network can access this one HTML file while the server runs. The preview does not submit form values. Stop it with Ctrl+C. The optional Physica link in this single file visits the public lab.

Use portrait and landscape, light and dark themes, 200% zoom, the on-screen keyboard and a screen reader. Test graph edges and scrolling, the time cursor, rapid edits, invalid numbers, Stop, reset, Back and a reload. Check that updated values are announced without drowning out speech. With reduced motion enabled, ensure nothing begins playing on load. On desktop, repeat the tasks with a keyboard alone. Document the device, browser version, repeatable steps, expected result, observed behavior and any elapsed times. Omit student data.

| Review | E1–E3 | E4 | E5 | Notes and evidence |
| --- | --- | --- | --- | --- |
| iPhone, Safari and VoiceOver | Pending | Pending | Pending | |
| Android phone, Chrome and TalkBack | Pending | Pending | Pending | |
| Keyboard and desktop screen reader | Pending | Pending | Pending | |
| Human review of mathematics and teaching copy | Pending | Pending | Pending | |

## Knovay 2.6 release checklist

- [x] Keep five explorers in the private Calculo preview and leave the public Slope Fields page intact.
- [x] Independently check the 4A.1 and 4A.2 mathematics, including negative controls and known numerical limits.
- [x] Check the shared field solver, visual comparisons, local progress, cancellation, narrow screens and the Physica link.
- [ ] Collect physical-device and human review evidence. Repeat timing checks on representative hardware, including the E4 delay described in the validation report.
- [ ] Complete and independently verify 4A.3, covering series solutions and Laplace transforms.
- [ ] Complete 4A.4 with systems and phase portraits, the three guided activities, the pathway and integration. Verify degenerate cases and the Linearia connection.
- [ ] Run the complete release suite with pinned dependencies, supported browsers, the full accessibility audit and representative hardware.
- [ ] Review release notes, licensing, registry, search, publication exclusions, public counts and the rollback plan on the final candidate.
- [ ] Obtain explicit owner approval before merging or deploying.
