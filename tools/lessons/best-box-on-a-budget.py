import json
L = {
 "$comment": "Guided activity (Milestone 3B), Calculo 3D: The best box on a budget. Simulation 'box' (assets/kv/learn/sims/box.js): open box, xy + 2xz + 2yz = S, V = xyz; optimum x = y = √(S/3), z = x/2, V* = (S/3)^(3/2)/2, λ = √(S/3)/4 (S = 12: 2, 2, 1, V = 4, λ = 1/2). Progress is kept in Calculo 3D's own store. Development only until the 3A/3B release.",
 "id": "best-box-on-a-budget", "lab": "calculo-3d", "title": "The best box on a budget",
 "summary": "Make the biggest open box from a fixed amount of material: find the best shape, see why the gradients line up there, and read the Lagrange multiplier as the value of a little more material.",
 "subject": "multivariable-calculus", "level": "Intermediate", "minutes": 30, "sim": "box",
 "related": ["calculo/lagrange-multipliers", "calculo/gradient-directional", "calculo/extreme-values"],
 "prerequisites": ["Gradients, and the gradient as perpendicular to level curves and surfaces.", "Volume and surface area of a box."],
 "objectives": [
  "Set up a constrained optimization problem: an objective (the volume) and a constraint (the material).",
  "Find the optimum and check that ∇V and ∇g are parallel there, ∇V = λ∇g.",
  "Interpret λ as the rate at which the best volume grows with the budget."
 ],
 "misconceptions": [
  {"belief": "“The best box is a cube.”", "correction": "A closed box's best shape is a cube, but an open box needs no lid, so it is best with a square base and a height of half the side."},
  {"belief": "“λ has no meaning; it is just a helper variable.”", "correction": "λ is the rate of change of the best value with the constraint level: here, how much volume one more square metre of material buys."},
  {"belief": "“Every solution of the Lagrange equations is a maximum.”", "correction": "The equations give candidates. Here the volume is 0 at the edges of the possible shapes, so the single candidate inside is the maximum, but that needs checking."}
 ],
 "stages": [
  {"id": "intro", "kind": "intro", "title": "Twelve square metres", "blocks": [
   {"type": "text", "text": "You have S = 12 m² of sheet to make a box with no lid: a base x by y and four sides of height z. The material used is $xy + 2xz + 2yz$, so choosing x and y fixes the height: $z = (12 − xy)/(2(x + y))$. Which box holds the most?"},
   {"type": "callout", "kind": "note", "title": "How this activity works", "text": "Predict, explore, record what you find, then see why it works. Tasks are checked from what you set in the simulation; opening a stage completes nothing. The mastery check uses new numbers every time. Your progress is kept in this browser only."}
  ]},
  {"id": "predict", "kind": "predict", "title": "Make a prediction", "blocks": [
   {"type": "predict", "id": "p-shape", "kind": "choice", "prompt": "What shape holds the most?", "options": ["A cube", "A square base with height half the side", "A tall narrow box", "A wide flat tray"]},
   {"type": "predict", "id": "p-vol", "kind": "choice", "prompt": "About how much can it hold?", "options": ["About 2 m³", "About 4 m³", "About 8 m³"]},
   {"type": "predict", "id": "p-more", "kind": "choice", "prompt": "With one more square metre of material (13 m²), the best volume grows by about…", "options": ["1/12 of itself", "half a cubic metre", "one cubic metre"]}
  ]},
  {"id": "explore", "kind": "explore", "title": "Shapes", "blocks": [
   {"type": "text", "text": "Choose the base. The height is fixed by the budget; the map shows the volume for every choice of base, with your box as the orange curve and dot."},
   {"type": "sim", "config": {"set": {"x": 1, "y": 3, "S": 12}, "lock": ["S"], "hide": ["Vbest", "lam", "angle"]}},
   {"type": "task", "id": "t-good", "text": "Make a box that holds at least 3.9 m³.", "when": {"all": [{"expr": "V", "op": ">=", "value": 3.9}]}, "done": "Close. Notice the shape of the base."},
   {"type": "task", "id": "t-best", "text": "Find the best box: the largest volume the controls allow.", "hint": "Try a square base. The map's innermost curves surround the best choice.", "when": {"all": [{"expr": "V", "op": "=", "value": 4, "tol": 1e-9}]}, "done": "x = y = 2 and z = 1: volume exactly 4 m³. The height is half the side."}
  ]},
  {"id": "experiment", "kind": "experiment", "title": "Parallel gradients, and λ", "blocks": [
   {"type": "text", "text": "In (x, y, z), the volume V = xyz and the material g = xy + 2xz + 2yz have gradients ∇V = (yz, xz, xy) and ∇g = (y + 2z, x + 2z, 2x + 2y). The readout shows the angle between them."},
   {"type": "sim", "config": {"set": {"x": 1.5, "y": 2.5, "S": 27}, "lock": []}},
   {"type": "task", "id": "t-par", "text": "With a budget of 27 m², find the best box. What is the angle between ∇V and ∇g there?", "hint": "For 12 m² the best base was 2 by 2. Try a square base again.", "when": {"all": [{"expr": "S", "op": "=", "value": 27}, {"expr": "V", "op": "=", "value": 13.5, "tol": 1e-9}]}, "done": "x = y = 3, z = 3/2, volume 13.5 m³, and the angle is 0: ∇V and ∇g are parallel, ∇V = λ∇g with λ = 3/4."},
   {"type": "record", "id": "r-lam", "text": "Record the best volume and λ for several budgets.", "min": 3, "columns": [{"key": "s", "label": "Budget S", "expr": "S", "digits": 0}, {"key": "vbest", "label": "Best volume", "expr": "Vbest", "digits": 3}, {"key": "lam", "label": "λ", "expr": "lam", "digits": 3}]},
   {"type": "sim", "config": {"set": {"x": 2, "y": 2, "S": 13}, "lock": ["x", "y"]}},
   {"type": "task", "id": "t-rec", "text": "Record three budgets, including two that differ by 1 (12 and 13, say).", "when": {"records": "r-lam", "min": 3, "distinct": "s"}, "done": "From 12 to 13 m² the best volume grows by about 0.51 m³, close to λ = 1/2 at 12: λ is the extra volume per extra square metre."}
  ]},
  {"id": "observe", "kind": "observe", "title": "What did you find?", "blocks": [
   {"type": "reveal", "prediction": "p-shape", "after": ["t-best"], "text": "**A square base with height half the side:** 2 × 2 × 1 for 12 m². Not a cube: an open box saves on the lid."},
   {"type": "reveal", "prediction": "p-vol", "after": ["t-best"], "text": "**4 m³,** exactly."},
   {"type": "reveal", "prediction": "p-more", "after": ["t-rec"], "text": "**About half a cubic metre:** λ = 1/2 at 12 m²."},
   {"type": "question", "question": {"id": "q-obs", "kind": "choice", "type": "concept", "prompt": "At the best box, ∇V and ∇g are parallel. Why must they be?", "options": ["Otherwise some change of shape that uses the same material would increase the volume", "Because V and g are both polynomials", "They are parallel at every box"], "correct": 0, "feedback": ["Right: if ∇V had a part along the constraint surface, moving that way would gain volume at no cost.", "That is not the reason; the gradients line up only at special points.", "At most boxes the angle is not 0: you saw it in the readout."]}}
  ]},
  {"id": "explain", "kind": "explain", "title": "Why it works", "blocks": [
   {"type": "text", "text": "Maximize V(x, y, z) = xyz subject to g(x, y, z) = xy + 2xz + 2yz = S. At the best box, every direction that keeps g = S (along the constraint surface) must leave V unchanged to first order, so ∇V is perpendicular to the constraint surface, like ∇g: the two are parallel."},
   {"type": "math", "display": "∇V = λ ∇g:   yz = λ(y + 2z),   xz = λ(x + 2z),   xy = λ(2x + 2y)", "label": "grad V equals lambda grad g, component by component"},
   {"type": "text", "text": "Subtracting the first two equations gives z(y − x) = λ(y − x), so x = y (or z = λ, which leads to a contradiction). The third then gives x² = 4λx, so x = 4λ, and the first gives z = x/2. The budget x² + 4xz = 3x² = S gives $x = y = √(S/3)$, $z = x/2$, $V = x³/2$ and $λ = x/4$."},
   {"type": "callout", "kind": "proof", "title": "Why λ is the value of material", "text": "The best volume is V*(S) = (S/3)^(3/2)/2. Its derivative is dV*/dS = (3/2)(S/3)^(1/2)·(1/3)/2 = √(S/3)/4 = λ. So λ measures how fast the optimum improves as the budget grows: for S = 12, half a cubic metre per square metre."},
   {"type": "callout", "kind": "assumption", "title": "What the activity assumes", "text": "x and y move in steps of 0.05, so the best boxes for S = 12 (2 × 2 × 1) and S = 27 (3 × 3 × 3/2) are on the grid exactly; for other budgets the best base √(S/3) is not, and the readout gives it in closed form. The volume is 0 when the base uses all the material, so the single solution of the equations with positive sides is the maximum."}
  ]},
  {"id": "practice", "kind": "practice", "title": "Practise", "blocks": [
   {"type": "question", "question": {"id": "q-x", "kind": "number", "type": "computation", "prompt": "An open box is made from {S} m² of material. What base side x gives the largest volume?", "params": {"S": {"pick": [3, 12, 48, 75]}}, "answer": "sqrt(S/3)", "tol": {"rel": 0.001}, "misconceptions": [{"answer": "sqrt(S/5)", "feedback": "That treats it as a cube with five faces. At the optimum the height is half the side, so the material is x² + 4x·(x/2) = 3x²."}], "hints": ["At the optimum z = x/2.", "Then the material is 3x²."], "solution": "3x² = {S}, so x = √({S}/3) = {=sqrt(S/3)}."}},
   {"type": "question", "question": {"id": "q-vol", "kind": "number", "type": "computation", "prompt": "What is the largest volume of an open box made from {S} m²?", "params": {"S": {"pick": [3, 27, 48, 75]}}, "answer": "sqrt(S/3)^3/2", "tol": {"rel": 0.001}, "hints": ["x = y = √(S/3), z = x/2."], "solution": "x = {=sqrt(S/3)}, so V = x³/2 = {=sqrt(S/3)^3/2}."}},
   {"type": "question", "question": {"id": "q-lam", "kind": "choice", "type": "concept", "prompt": "At the optimum for S = 27, λ = 3/4. Increasing the budget to 28 m² increases the best volume by about…", "options": ["3/4 m³", "28/27 of itself", "nothing: the shape is already best"], "correct": 0, "feedback": ["Right: λ is the rate of change of the best volume with the budget.", "λ gives the change directly.", "A bigger budget allows a bigger best box."]}},
   {"type": "question", "question": {"id": "q-closed", "kind": "choice", "type": "concept", "prompt": "For a closed box (with a lid), the best shape for a given amount of material is…", "options": ["a cube", "a square base with height half the side", "a square base with height twice the side"], "correct": 0, "feedback": ["Right: with all six faces the problem is symmetric in x, y and z.", "That is the open box.", "That uses too much material on the sides."]}}
  ]},
  {"id": "mastery", "kind": "mastery", "title": "Mastery check", "blocks": [
   {"type": "mastery", "id": "m-box", "text": "Show that you can solve box problems with Lagrange multipliers. Each question has new numbers.", "items": 4, "pass": 3, "pool": [
    {"id": "m-open", "kind": "number", "type": "computation", "prompt": "An open box from {S} m² of material: what is the largest volume?", "params": {"S": {"pick": [12, 27, 48, 108]}}, "answer": "sqrt(S/3)^3/2", "tol": {"rel": 0.001}},
    {"id": "m-closed", "kind": "number", "type": "computation", "prompt": "A closed box (six faces) from {S} m² of material: what is the side of the best box?", "params": {"S": {"pick": [6, 24, 54, 96]}}, "answer": "sqrt(S/6)", "tol": {"rel": 0.001}},
    {"id": "m-lam", "kind": "number", "type": "computation", "prompt": "For the best open box from {S} m², what is the Lagrange multiplier λ (extra volume per extra square metre)?", "params": {"S": {"pick": [12, 27, 48, 75]}}, "answer": "sqrt(S/3)/4", "tol": {"rel": 0.001}},
    {"id": "m-par", "kind": "choice", "type": "concept", "prompt": "At a constrained maximum where ∇g ≠ 0, ∇V and ∇g are…", "options": ["perpendicular", "parallel", "unrelated"], "correct": 1},
    {"id": "m-cand", "kind": "choice", "type": "concept", "prompt": "A solution of the Lagrange equations is…", "options": ["always a maximum", "a candidate, which must still be checked", "always a minimum"], "correct": 1}
   ]}
  ]}
 ]
}
json.dump(L, open('./content/lessons/best-box-on-a-budget.json', 'w'), ensure_ascii=False, indent=1)
open('./content/lessons/best-box-on-a-budget.json', 'a').write('\n')
