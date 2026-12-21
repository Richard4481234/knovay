# Study and classroom preview

This is a local work branch on top of the simulation repairs. Existing simulation addresses, the public release process and the Milestone 4A.0 review remain in place. The course directory points to available material. It does not introduce a differential equations engine.

## Study

- The registry supplies all 210 frame targets. Each question in `content/study/*.txt` maps to one simulation ID. The builder checks origin, links and lesson references. A visitor can choose an ID, mode or comparison in the query string. The frame URL always comes from the registry.
- `content/study/routes.mjs` groups selected topics into courses and collections. Connections are curated where provided. The other recommendations use related registry items. An individual device's visit history determines its own frequently opened items.
- `content/study/activities.mjs` holds 12 short investigations. Each has a prediction, experiment, reasoning, exit question and extension. The original 22 full lessons retain their own progress system.
- The notebook uses one local entry per simulation under `knovay.study.v1:`. Saving pins a setup until an explicit update. Visits, first attempts, observations and measurements are local to the browser profile. Erasing these entries leaves the full lesson store alone. A shared activity can contain the teacher's question. Do not include a name or student information in that field.
- Only the ideal projectile lab exchanges validated launch settings and numerical results with Study. Other links restore a lab, mode, comparison choice and any shared question. Controls and animation stay within each lab. Avoid comparing pixel heights across the independently scaled plots.
- Teachers can print the student sheet separately from the worked key. Questions are for practice. Answers reside in the static client and are unsuitable for secure assessments. Paired totals are manually entered, last only for this page session and cannot by themselves demonstrate the effect of instruction.

## Development

1. With the usual sibling checkouts present, run `node tools/build.mjs`, then `node tools/build.mjs --verify`. Edit the content and builder sources, keeping the generated output in sync.
2. For changes to the standalone entry point, use `node tools/study-links.mjs --sync` from the Knovay checkout. This updates files in the three sibling repositories. Read-only checks are `node tools/study-links.mjs` and `node tools/shared-nav.mjs check`.
3. Run `node --test "tests/unit/*.test.mjs" "tests/content/*.test.mjs"`. Include `tests/e2e/study.spec.mjs` and the homepage, site and visual suites when testing the site with Playwright. Compare screenshots in the browser used by CI before accepting further changes.
4. Review all four repositories together. If a release is later approved, check the home route and all three frame origins together in staging before sharing classroom links. Verify keyboard, touch, print and narrow layouts on real devices. The existing device and release requirements still apply.
