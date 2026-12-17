import json
L = {
 "$comment": "Guided activity (Milestone 3B), Calculo 3D: Walk uphill fastest. Simulation 'uphill' (assets/kv/learn/sims/uphill.js): f = 6 − x² − 2y², ∇f = (−2x, −4y), D_u f = ∇f · u. Progress is kept in Calculo 3D's own store (kv-learn:lessons:calculo-3d). Development only until the 3A/3B release.",
 "id": "walk-uphill-fastest", "lab": "calculo-3d", "title": "Walk uphill fastest",
 "summary": "Stand on a hill and turn to face every direction: find the steepest way up, the way that stays level, and how steep the steepest way is.",
 "subject": "multivariable-calculus", "level": "Intermediate", "minutes": 25, "sim": "uphill",
 "related": ["calculo/gradient-directional", "calculo/contour-maps", "calculo/partial-derivatives"],
 "prerequisites": ["Partial derivatives as slopes of traces (∂f/∂x with y held fixed).", "Vectors in the plane: length, unit vectors and the dot product."],
 "objectives": [
  "Compute the directional derivative D_u f = ∇f · u for a unit vector u, and read it as the slope of the walk in that direction.",
  "Find the direction of steepest ascent (along ∇f) and its slope |∇f|, and the directions in which f does not change.",
  "Explain why the gradient is perpendicular to the level curve through the point."
 ],
 "misconceptions": [
  {"belief": "“The steepest way up runs along the contour lines.”", "correction": "Along a contour line the height does not change at all: the slope there is 0. The steepest way crosses the contour lines at right angles."},
  {"belief": "“Any vector pointing the right way gives the directional derivative.”", "correction": "u must be a unit vector. With a longer vector the dot product is multiplied by its length, and is no longer a slope per unit distance."},
  {"belief": "“The gradient is a vector on the surface, pointing up the hill.”", "correction": "∇f is a vector in the (x, y)-plane, like a direction on the map. The steepest path on the surface rises above it."}
 ],
 "stages": [
  {"id": "intro", "kind": "intro", "title": "Standing on a hill", "blocks": [
   {"type": "text", "text": "The hill is $f(x, y) = 6 − x² − 2y²$: its top is at the origin, at height 6. You stand at a point P and face a direction u, a unit vector at angle θ from the x-axis. Walking that way, the ground rises or falls with a slope, the **directional derivative** $D_u f$."},
   {"type": "callout", "kind": "note", "title": "How this activity works", "text": "Predict, explore, record what you find, then see why it works. Tasks are checked from what you set in the simulation; opening a stage completes nothing. The mastery check uses new numbers every time. Your progress is kept in this browser only."}
  ]},
  {"id": "predict", "kind": "predict", "title": "Make a prediction", "blocks": [
   {"type": "predict", "id": "p-steep", "kind": "choice", "prompt": "On a hiking map, the steepest way up from where you stand goes…", "options": ["along the contour line through you", "across the contour lines, at right angles to them", "at 45° to the contour lines"]},
   {"type": "predict", "id": "p-level", "kind": "choice", "prompt": "How many directions are there in which the ground is momentarily level (slope 0)?", "options": ["None", "Exactly one", "Two, opposite each other", "Infinitely many"]},
   {"type": "predict", "id": "p-max", "kind": "choice", "prompt": "Turning round on the spot, the slopes you meet range from some least value to some greatest. How do the two compare?", "options": ["The greatest is twice the least", "They are equal and opposite", "They are unrelated"]}
  ]},
  {"id": "explore", "kind": "explore", "title": "Turning on the spot", "blocks": [
   {"type": "text", "text": "Turn the direction θ and watch the slope. The green curve on the surface is your walk; the orange line is its tangent, whose slope is $D_u f$. The gradient is hidden for now."},
   {"type": "sim", "config": {"set": {"px": 1, "py": 0.5, "theta": 0, "showGrad": False}, "lock": ["px", "py", "showGrad"]}},
   {"type": "task", "id": "t-up", "text": "Find the direction in which the slope is greatest, to within 1°.", "hint": "Turn in small steps and watch the slope readout: it rises and then falls again as you pass the steepest direction.", "when": {"all": [{"expr": "upErr", "op": "<=", "value": 1}]}, "done": "This is the direction of steepest ascent. Note the slope: it is the largest you can find at this point."},
   {"type": "task", "id": "t-level", "text": "Now find a direction in which the ground is level: the slope is 0 (face within 1° of such a direction).", "hint": "Level means walking along the contour line through P. On the map, face along the orange curve.", "when": {"all": [{"expr": "levelErr", "op": "<=", "value": 1}]}, "done": "Along the level curve f does not change, so the slope is 0. The opposite direction works too."}
  ]},
  {"id": "experiment", "kind": "experiment", "title": "The gradient", "blocks": [
   {"type": "text", "text": "Now show the gradient ∇f = (∂f/∂x, ∂f/∂y) = (−2x, −4y), the navy arrow, and move P."},
   {"type": "sim", "config": {"set": {"px": -1, "py": 1, "theta": 0, "showGrad": True}, "lock": ["showGrad"]}},
   {"type": "task", "id": "t-down", "text": "At P = (−1, 1), face the direction of steepest descent, to within 1°.", "hint": "Steepest descent is exactly opposite to steepest ascent, which the gradient shows.", "when": {"all": [{"expr": "px", "op": "=", "value": -1}, {"expr": "py", "op": "=", "value": 1}, {"expr": "downErr", "op": "<=", "value": 1}]}, "done": "The slope is now the most negative it can be here: −|∇f|."},
   {"type": "record", "id": "r-grad", "text": "At three different points, face uphill as steeply as you can and record the slope beside the length of the gradient.", "min": 3, "columns": [{"key": "px", "label": "x", "expr": "px", "digits": 1}, {"key": "py", "label": "y", "expr": "py", "digits": 1}, {"key": "du", "label": "Greatest slope you found", "expr": "du", "digits": 3}, {"key": "grad", "label": "|∇f|", "expr": "grad", "digits": 3}]},
   {"type": "sim", "config": {"set": {"px": 1, "py": -1, "theta": 90, "showGrad": True}, "lock": ["showGrad"]}},
   {"type": "task", "id": "t-rec", "text": "Record three rows, at points with three different x-coordinates.", "when": {"records": "r-grad", "min": 3, "distinct": "px"}, "done": "Wherever you faced the steepest way up, the slope in your row equals |∇f|: the length of the gradient is the steepness."}
  ]},
  {"id": "observe", "kind": "observe", "title": "What did you find?", "blocks": [
   {"type": "reveal", "prediction": "p-steep", "after": ["t-up", "t-level"], "text": "**Across the contour lines, at right angles to them.** The steepest direction and the level direction are perpendicular."},
   {"type": "reveal", "prediction": "p-level", "after": ["t-level"], "text": "**Two, opposite each other** (wherever ∇f ≠ 0): along the level curve, either way."},
   {"type": "reveal", "prediction": "p-max", "after": ["t-down"], "text": "**Equal and opposite:** the greatest slope is |∇f| (facing along ∇f), the least −|∇f| (facing the other way)."},
   {"type": "question", "question": {"id": "q-obs", "kind": "choice", "type": "concept", "prompt": "At a point, |∇f| = 5. What is the greatest slope you can meet by turning round there?", "options": ["5", "25", "It depends on the direction you start facing"], "correct": 0, "feedback": ["Right: the steepest slope is the length of the gradient.", "That is |∇f|², not a slope.", "The greatest slope over all directions does not depend on where you start turning."]}}
  ]},
  {"id": "explain", "kind": "explain", "title": "Why it works", "blocks": [
   {"type": "text", "text": "Where f is differentiable, the slope in direction u is the dot product of the gradient with u:"},
   {"type": "math", "display": "D_u f = ∇f · u = |∇f| |u| cos θ = |∇f| cos θ", "label": "D u f equals grad f dot u, which is the length of grad f times cos theta, since u has length 1"},
   {"type": "text", "text": "θ is the angle between ∇f and u. cos θ is largest, 1, when u points along ∇f: the steepest slope is |∇f|. It is −1 facing the other way, and 0 at right angles: those are the level directions. So **∇f is perpendicular to the level curve** through P, and points uphill."},
   {"type": "callout", "kind": "proof", "title": "Why |u| = 1 matters", "text": "With v = 2u, ∇f · v = 2(∇f · u): twice the slope, because v measures distance in half-units. A directional derivative is a slope per unit distance, so u is always a unit vector. A direction given as (3, 4) is first divided by its length 5."},
   {"type": "callout", "kind": "assumption", "title": "What the activity assumes", "text": "f = 6 − x² − 2y² is a polynomial, so it is differentiable everywhere and D_u f = ∇f · u holds at every point. The angle moves in steps of 1°, which is why the tasks allow 1°; the slopes shown are exact up to the rounding of cos θ and sin θ. At the top, ∇f = 0, and every direction is level."}
  ]},
  {"id": "practice", "kind": "practice", "title": "Practise", "blocks": [
   {"type": "question", "question": {"id": "q-du", "kind": "number", "type": "computation", "prompt": "For f = $6 − x² − 2y²$ at P = ({p}, {q}), what is $D_u f$ in the direction u = (3/5, 4/5)?", "params": {"p": {"pick": [1, -1, 2]}, "q": {"pick": [1, -1, 0.5]}}, "answer": "-2*p*3/5 - 4*q*4/5", "tol": {"abs": 0.01}, "misconceptions": [{"answer": "-2*p*3 - 4*q*4", "feedback": "(3, 4) is not a unit vector: divide by its length 5 first."}], "hints": ["∇f = (−2x, −4y).", "Then take the dot product with (3/5, 4/5)."], "solution": "∇f = ({=-2*p}, {=-4*q}), and $D_u f = {=-2*p}·3/5 + {=-4*q}·4/5 = {=-2*p*3/5 - 4*q*4/5}$."}},
   {"type": "question", "question": {"id": "q-steep", "kind": "number", "type": "computation", "prompt": "For f = $x² + 3xy$ at P = ({p}, {q}), what is the greatest slope over all directions?", "params": {"p": {"pick": [1, 2]}, "q": {"pick": [1, -1, 2]}}, "answer": "sqrt((2*p + 3*q)^2 + (3*p)^2)", "tol": {"rel": 0.01}, "misconceptions": [{"answer": "(2*p + 3*q) + 3*p", "feedback": "The greatest slope is the length of the gradient, not the sum of its components."}], "hints": ["∇f = (2x + 3y, 3x).", "The greatest slope is |∇f|."], "solution": "∇f = ({=2*p+3*q}, {=3*p}), so the greatest slope is $|∇f| ≈ {=sqrt((2*p+3*q)^2+(3*p)^2)}$."}},
   {"type": "question", "question": {"id": "q-perp", "kind": "choice", "type": "concept", "prompt": "The level curve through P has tangent direction (2, −1). Which could be ∇f at P?", "options": ["(2, −1)", "(1, 2)", "(−2, 1)"], "correct": 1, "feedback": ["That is along the level curve, where the slope is 0.", "Right: (1, 2) · (2, −1) = 0, so it is perpendicular to the level curve.", "That is also along the level curve, just the other way."]}},
   {"type": "question", "question": {"id": "q-flat", "kind": "choice", "type": "concept", "prompt": "At a point where ∇f = (0, 0) (f differentiable), which is true?", "options": ["The slope is 0 in every direction", "The steepest direction is along the x-axis", "f has no directional derivatives there"], "correct": 0, "feedback": ["Right: ∇f · u = 0 for every u. There is no direction of steepest ascent.", "No direction is steeper than another there.", "They exist, and are all 0."]}}
  ]},
  {"id": "mastery", "kind": "mastery", "title": "Mastery check", "blocks": [
   {"type": "mastery", "id": "m-uphill", "text": "Show that you can find gradients, directional derivatives and steepest directions. Each question has new numbers.", "items": 4, "pass": 3, "pool": [
    {"id": "m-du", "kind": "number", "type": "computation", "prompt": "For f = ${a}x² + {b}y²$ at P = ({p}, {q}), what is $D_u f$ for u = (4/5, 3/5)?", "params": {"a": {"pick": [1, 2, 3]}, "b": {"pick": [1, -1, 2]}, "p": {"pick": [1, -1, 2]}, "q": {"pick": [1, 2, -2]}}, "answer": "2*a*p*4/5 + 2*b*q*3/5", "tol": {"abs": 0.01}},
    {"id": "m-steep", "kind": "number", "type": "computation", "prompt": "For f = $xy + {a}y$ at P = ({p}, {q}), what is the greatest slope over all directions?", "params": {"a": {"pick": [1, 2, 3]}, "p": {"pick": [1, 2, -1]}, "q": {"pick": [1, 3, -2]}}, "answer": "sqrt(q^2 + (p + a)^2)", "tol": {"rel": 0.01}},
    {"id": "m-down", "kind": "number", "type": "computation", "prompt": "For f = ${a}x + {b}y$, what is the slope in the direction of steepest descent?", "params": {"a": {"pick": [3, 5, 8]}, "b": {"pick": [4, 12, 6]}}, "answer": "-sqrt(a^2 + b^2)", "tol": {"rel": 0.01}},
    {"id": "m-level", "kind": "choice", "type": "concept", "prompt": "In which directions is the slope 0, at a point where ∇f ≠ 0?", "options": ["Along ∇f", "At right angles to ∇f, along the level curve", "At 45° to ∇f"], "correct": 1},
    {"id": "m-unit", "kind": "choice", "type": "concept", "prompt": "To use D_u f = ∇f · u with the direction (1, 1), take u =", "options": ["(1, 1)", "(1/√2, 1/√2)", "(1/2, 1/2)"], "correct": 1}
   ]}
  ]}
 ]
}
json.dump(L, open('./content/lessons/walk-uphill-fastest.json', 'w'), ensure_ascii=False, indent=1)
open('./content/lessons/walk-uphill-fastest.json', 'a').write('\n')
