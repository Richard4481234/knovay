# Human review worksheet · Calculo 4A.3

Use the single HTML file for an offline review of the seven experiments. For the full local site, extract the ZIP and run `python -I preview.py` or open `Launch-Knovay.cmd` with Python 3.10 or newer installed. Use `python -I preview.py --port 8769` each time when checking progress across restarts. Browser storage is specific to a site and port. Some browsers also restrict persistence in downloaded files.

## Learner tasks

Write down a prediction before changing a control. For each task record the observation, any unclear wording and a pass or issue. Suggested answers appear below.

| Page | Experiment | Prediction and notes |
| --- | --- | --- |
| E1 | Choose More than one solution. Increase waiting time from 1 to 3. Which starting values or slopes change? | |
| E2 | Compare `exp(x/2)` and `2*exp(x/2)`. Switch the starting value from 1 to 2. | |
| E3 | Keep the point fixed as you compare the radial and vortex forms. What does the integral around the gold loop tell you? | |
| E4 | Start with Unstable steps. Compare the three solutions before and after halving the step size. | |
| E5 | Play Resonance, then increase damping from zero to 0.4. Compare late peaks and velocity. | |
| E6 | At x = 3, raise the sine series order from 5 to 11. Read the absolute difference. Open the coefficient table. What happens to even powers? | |
| E6 | Choose Hidden complex poles. Inspect x = 1.5. Increase the order from 8 to 16. Then set the starting value to zero. | |
| E6 | Try a center of 1 for the geometric series. Try the Legendre example at 0, first with the default data and then with value 1 and slope 0. | |
| E7 | On the sine wave, move s from 0.5 to 0. Compare area through t = 8 and area to infinity. | |
| E7 | Select Second derivative. What would happen if the initial slope were omitted? Compare the delayed inverse and the repeated pole examples. | |
| E7 | Enter `1/(s^2+2)` in the inverse control, then `1/(s^2+4)`. Check how the page handles each input. | |
| E7 | Set k to zero in Constant input. In Damped motion, set both r and ω to zero and the slope to 1. | |

## Suggested answers

1. The starting point and slope remain fixed. The time at which the second curve leaves the axis changes.
2. Both solve the equation. Only the one with the chosen initial value solves that initial-value problem.
3. The radial loop gives zero and the vortex gives 2π. The nonzero integral rules out a single-valued global potential. The explicit logarithmic potential proves the radial case.
4. Euler and improved Euler amplify perturbations initially. All three damp them after halving h. Their final errors still differ.
5. The undamped resonant envelope grows. With positive damping the response becomes bounded.
6. The difference falls from about 0.384 to less than 0.001. Even coefficients vanish for this sine solution.
7. The real curve is smooth, but its complex poles at ±i limit the series to radius 1. At 1.5, adding terms makes the approximation worse. The zero solution is an entire polynomial.
8. The geometric equation is singular at 1. The Legendre case initially has an unresolved exact radius in this explorer. The new data give the polynomial 1−3x².
9. At 0.5 the transform is 2/4.25. At zero the eight-second integral is finite but the indefinite accumulation keeps oscillating. The integral to infinity diverges.
10. For sin(2t) the derivative at zero is 2. Omitting it drops the −2 in the second-derivative rule. A delay moves the start of a signal. A repeated pole introduces powers of time.
11. The first inverse needs the irrational frequency √2, outside the supported rational rule set. The page reports unresolved. The second returns sin(2t)/2.
12. The first solution becomes 2t. The second becomes 1+t. Both should show successful initial-data verification.

## Devices and accessibility

For a physical phone, use `python -I phone.py --lan` on a trusted private Wi-Fi network. Select the host's private address and open the printed URL on the phone. Other devices on that network can access the single review HTML file during the session. Stop with Ctrl+C. The optional Physica link from this file opens the public lab.

Record device model, operating system, browser version, steps, expected and observed behavior, orientation and timing. Check touch near the graph edges, portrait and landscape, native keyboard input, 200% zoom, dark theme, reduced motion, keyboard-only controls, visible focus, error announcements and the coefficient table. Try fast edits followed by Stop and Reset. Verify that the newest result wins and saved investigations persist where storage is allowed. Do not record student data.

| Review | E1–E5 | E6 | E7 | Evidence or open issues |
| --- | --- | --- | --- | --- |
| Physical iPhone, Safari and VoiceOver | Pending | Pending | Pending | |
| Physical Android, Chrome and TalkBack | Pending | Pending | Pending | |
| Desktop screen reader and keyboard | Pending | Pending | Pending | |
| Human review of math and teaching copy | Pending | Pending | Pending | |

## Knovay 2.6 release checklist

- [x] Keep E1 through E7 in private Calculo development pages.
- [x] Independently verify the first three packages and preserve deliberately incorrect cases.
- [x] Exercise keyboard and emulated touch input, worker cancellation, fallbacks, local progress, reflow and visual baselines.
- [ ] Obtain representative phone measurements, human mathematics review and assistive technology observations. Include the isolated E4 timing delay from 4A.2.
- [ ] Complete 4A.4 with E8, including degenerate systems, stability distinctions and the Linearia connection. Verify mathematically before release.
- [ ] Complete the three guided activities, assessments, local progress and pathway integration.
- [ ] Run the full release suite with pinned dependencies, multiple browsers, accessibility audit and physical hardware.
- [ ] Review the registry, search, publication exclusions, licenses, public counts, release notes and rollback procedure.
- [ ] Obtain explicit final approval before merging or deploying.
