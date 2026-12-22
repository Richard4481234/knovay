# Classroom investigations

Twenty short lessons use paired, bounded models for a single question. Every original simulation still has a Study route. The classroom panel stores its own A/B inputs. It does not claim to capture arbitrary state, playback, or drawings inside the original frames. The earlier ideal projectile comparison in Study keeps its separate native integration.

## Authoring

1. Give the existing lab ID a matching entry in `content/study/activities.mjs` and `content/study/experiments.mjs`. Specify units, valid slider steps, trial vectors, three measured outputs, the model assumptions, and an extension that can be answered even after a teacher changes A and B.
2. Implement the corresponding pure calculation in `assets/kv/class-model.js`. Geometry is in model units. Both plots use common bounds. Education examples that require equal horizontal and vertical scale set the last argument of the result function to true. An undefined quantity uses null, never a numerical zero.
3. Use `node tools/build.mjs` and `node tools/build.mjs --verify`. The generated page includes lesson data and a copy of the stylesheet for export. Classroom links appear in Learn, Study, Teachers and My notebook.
4. Run the tests in `tests/content/classroom.test.mjs` and `tests/e2e/classroom.spec.mjs` as well as the Study and projectile browser suites. The portable page embeds the two self-contained functions directly. When editing them, check the exported HTML with networking disabled.

## Data and assignments

The lab ID selects the lesson. A student link may include a fragment with two bounded input vectors and a class prompt. Teachers should leave personal data out of this link. Notes, attempts and measured history stay in the browser. Reopening My notebook resumes an entry. New assignments ask before replacing an earlier entry for the same lab. Reset pair restores the assigned starting values and preserves recorded evidence.

Each classroom entry keeps up to 60 changed pairs, one first prediction, one first exit response and the current note. CSV downloads contain the measurements and settings. Text downloads also contain the learner's note. A practice retry leaves the first response intact. Offline files use a separate storage key. Browser policies can limit local storage and file access. On shared devices, download a copy and use Clear this entry before handing the device back.

Teachers can change A and B and print a blank worksheet or worked key. A third reference trial is selected from the examples to differ from A and B. The extension uses a stated setup or a general result. Custom questions need teacher judgment. The model and practice explanations are available to learners, so use the questions for formative practice.

Class totals are manually entered, anonymous summaries. There is no class roster, automatic submission, new server endpoint or account dependency. The production review and the human evidence for Milestone 4A.0 remain separate.
