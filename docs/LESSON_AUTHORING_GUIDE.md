# Lesson authoring

**Status: not started.** The lesson framework (Learn, Explore, Experiment, Practice, Master) is Milestone 2 and was deliberately left out of Milestone 1.

What exists today that lessons will build on:

- GeoProof's eight guided paths (`geoproof.knovay.com/paths.html`): ordered sequences of explorers, already shown on the homepage from the registry.
- Self-checking quizzes in GeoProof and Calculo.
- Each simulation's own "About" explanation.

Plan for Milestone 2, to be confirmed:

1. Lesson data as JSON next to the registry (`data/lessons/<id>.json`): objectives, the simulation and its starting parameters, prediction prompts, questions with worked explanations, and mastery problems.
2. Reusable components rendering those modes around an existing simulation, without rewriting it.
3. Five to ten pilot lessons, chosen from the most-used simulations once event analytics exist.

This guide will document the lesson schema, writing style for explanations, and how answers are checked.
