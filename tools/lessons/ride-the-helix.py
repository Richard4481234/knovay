import json
L = {
 "$comment": "Guided activity (Milestone 3A), Calculo 3D: Ride the helix. Simulation 'helix' (assets/kv/learn/sims/helix.js): r(t) = (a cos t, a sin t, bt), or the same helix traced with t replaced by t²/2. Closed forms: speed √(a² + b²) (steady), κ = a/(a² + b²), τ = b/(a² + b²), a_N = κ·speed², a_T = 0 when steady and √(a² + b²) when speeding up. a and b move on grids (halves and quarters), so κ = 1/2 with a = 1 is hit exactly at b = ±1. Progress is kept in Calculo 3D's own store, never in kv-learn. Development only until the 3A/3B release.",
 "id": "ride-the-helix",
 "lab": "calculo-3d",
 "title": "Ride the helix",
 "summary": "Ride a point round a helix at constant speed and find that it still accelerates; then change the radius and the rise, and see how curvature, torsion and the two parts of the acceleration respond.",
 "subject": "multivariable-calculus",
 "level": "Intermediate",
 "minutes": 30,
 "sim": "helix",
 "related": ["calculo/velocity-curvature", "calculo/tangents-arc-length", "calculo/space-curves"],
 "prerequisites": [
  "A curve in space as r(t) = (x(t), y(t), z(t)), and its derivative r′(t) found component by component.",
  "The length of a vector, and the idea that velocity is a vector whose length is the speed."
 ],
 "objectives": [
  "Explain why a point moving at constant speed along a bending path accelerates, and where that acceleration points.",
  "Split acceleration into a tangential part a_T, which changes the speed, and a normal part a_N = κ·speed², which turns the path.",
  "Compute the curvature a/(a² + b²) and torsion b/(a² + b²) of a helix, and tell the parameter t from the distance travelled."
 ],
 "misconceptions": [
  {"belief": "“Constant speed means zero acceleration.”", "correction": "Acceleration measures any change of velocity, in direction as well as in size. Going round a bend at constant speed changes the direction, so the acceleration is not zero; it points toward the inside of the bend."},
  {"belief": "“A curve's curvature depends on how fast you trace it.”", "correction": "Curvature is measured per unit of distance along the curve, so it belongs to the curve itself. Tracing faster makes a_N = κ·speed² larger, not κ."},
  {"belief": "“The parameter t is the distance travelled.”", "correction": "t is just the clock. The distance travelled is the integral of the speed; for the steady helix it is √(a² + b²)·t, not t."}
 ],
 "stages": [
  {"id": "intro", "kind": "intro", "title": "A ride round a helix", "blocks": [
   {"type": "text", "text": "The helix $r(t) = (a \\cos t, a \\sin t, bt)$ winds round the z-axis: a is its radius and b its rise for each radian turned. A point riding it has velocity $v = r′(t)$ and acceleration $a = r″(t)$."},
   {"type": "callout", "kind": "note", "title": "How this activity works", "text": "Predict, explore, record what you find, then see why it works. Tasks are checked from what you set in the simulation; opening a stage completes nothing. The mastery check uses new numbers every time. Your progress is kept in this browser only."}
  ]},
  {"id": "predict", "kind": "predict", "title": "Make a prediction", "blocks": [
   {"type": "predict", "id": "p-accel", "kind": "choice", "prompt": "A point rides round a helix at constant speed. Its acceleration is…", "options": ["zero, because the speed is constant", "not zero, pointing toward the helix's axis", "not zero, pointing along the path"]},
   {"type": "predict", "id": "p-wide", "kind": "choice", "prompt": "With b = 0 the helix is a flat circle of radius a. Doubling a makes its curvature…", "options": ["double", "halve", "stay the same"]},
   {"type": "predict", "id": "p-fast", "kind": "choice", "prompt": "The same helix is now traced faster and faster. Its curvature at a point…", "options": ["grows with the speed", "stays the same", "shrinks"]}
  ]},
  {"id": "explore", "kind": "explore", "title": "Constant speed", "blocks": [
   {"type": "text", "text": "The helix with a = 1 and b = 1/4 is traced steadily. Move t and watch the readouts; the green arrow is the velocity, the brown one the acceleration."},
   {"type": "sim", "config": {"set": {"a": 1, "b": 0.25, "t": 1, "kind": "steady", "vectors": True}, "lock": ["kind"]}},
   {"type": "task", "id": "t-steady", "text": "Move to another moment and compare: is the speed changing? Is the acceleration zero?", "hint": "Change t, then look at the speed, a_T and |a|.", "when": {"all": [{"expr": "changes", "op": ">", "value": 0}, {"expr": "aT", "op": "=", "value": 0}, {"expr": "accel", "op": ">", "value": 0}]}, "done": "The speed stays √17/4 ≈ 1.03 and a_T = 0, but |a| is not zero: the brown arrow points straight at the z-axis."},
   {"type": "task", "id": "t-flat", "text": "Flatten the helix into a circle by setting the rise b to 0.", "when": {"all": [{"expr": "b", "op": "=", "value": 0}]}, "done": "With b = 0 the point goes round a circle of radius a, and κ = 1/a: the familiar curvature of a circle."},
   {"type": "task", "id": "t-wide", "text": "Keep b = 0 and make the circle's curvature exactly 1/2.", "when": {"all": [{"expr": "b", "op": "=", "value": 0}, {"expr": "kappa", "op": "=", "value": 0.5}]}, "done": "Radius 2, curvature 1/2: a circle twice as wide bends half as sharply."}
  ]},
  {"id": "experiment", "kind": "experiment", "title": "Radius, rise and speed", "blocks": [
   {"type": "text", "text": "Now both the radius a and the rise b are yours. Curvature measures how sharply the path bends per unit of distance; torsion how fast it twists out of its plane."},
   {"type": "sim", "config": {"set": {"a": 2, "b": 0.5, "t": 1, "kind": "steady", "vectors": True}, "lock": ["kind"]}},
   {"type": "task", "id": "t-half", "text": "With a = 1, make the curvature exactly 1/2.", "hint": "κ = a/(a² + b²). With a = 1, which b gives 1/2?", "when": {"all": [{"expr": "a", "op": "=", "value": 1}, {"expr": "kappa", "op": "=", "value": 0.5}]}, "done": "b = 1 or b = −1: κ = 1/(1 + 1) = 1/2. A steeper rise straightens the path, and the sign of b only decides which way it winds."},
   {"type": "record", "id": "r-k", "text": "Record a few helixes with their curvature and torsion.", "min": 4, "columns": [{"key": "a", "label": "a", "expr": "a", "digits": 2}, {"key": "b", "label": "b", "expr": "b", "digits": 2}, {"key": "kappa", "label": "κ", "expr": "kappa", "digits": 4}, {"key": "tau", "label": "τ", "expr": "tau", "digits": 4}]},
   {"type": "task", "id": "t-rec", "text": "Record four helixes with four different curvatures.", "when": {"records": "r-k", "min": 4, "distinct": "kappa"}, "done": "In every row κ = a/(a² + b²) and τ = b/(a² + b²). Both are constant along the whole helix."},
   {"type": "sim", "config": {"set": {"a": 1, "b": 0.5, "t": 1, "kind": "steady", "vectors": True}, "lock": []}},
   {"type": "task", "id": "t-speed", "text": "Switch to the helix traced faster and faster, and find a moment when a_N is larger than 4.", "hint": "a_N = κ·speed². The speed grows with t.", "when": {"all": [{"expr": "aT", "op": ">", "value": 0}, {"expr": "aN", "op": ">", "value": 4}]}, "done": "Now a_T is no longer 0: the speed grows. And a_N grows with the square of the speed, although κ has not changed: the same bend taken faster needs a harder sideways push."}
  ]},
  {"id": "observe", "kind": "observe", "title": "What did you find?", "blocks": [
   {"type": "reveal", "prediction": "p-accel", "after": ["t-steady"], "text": "**Not zero, pointing toward the axis.** The speed is constant, but the direction of motion keeps turning, and turning needs acceleration."},
   {"type": "reveal", "prediction": "p-wide", "after": ["t-wide"], "text": "**It halves.** A circle of radius a has curvature 1/a."},
   {"type": "reveal", "prediction": "p-fast", "after": ["t-speed"], "text": "**It stays the same.** Curvature belongs to the curve. What grows with the speed is a_N = κ·speed²."},
   {"type": "question", "question": {"id": "q-obs", "kind": "choice", "type": "concept", "prompt": "On the steady helix, which part of the acceleration is zero?", "options": ["a_T, the part along the path", "a_N, the part toward the axis", "Neither"], "correct": 0, "feedback": ["Right. The speed does not change, so nothing pushes along the path.", "a_N is what turns the path, and the path keeps turning.", "a_T is zero: the speed is constant."]}}
  ]},
  {"id": "explain", "kind": "explain", "title": "Why it works", "blocks": [
   {"type": "text", "text": "**Two parts of acceleration.** Write the velocity as speed times direction, v = |v|T. Its derivative has two parts: the change of the speed, along T, and the change of the direction, which is perpendicular to T, along N:"},
   {"type": "math", "display": "a = (d|v|/dt) T + κ|v|² N", "label": "a equals the derivative of the speed times T, plus kappa times speed squared times N"},
   {"type": "text", "text": "For the steady helix, $v = (−a \\sin t, a \\cos t, b)$ has constant length $\\sqrt{a² + b²}$, so the first part is 0, and $a = (−a \\cos t, −a \\sin t, 0)$ points straight at the z-axis. Dividing its length a by the speed squared gives $κ = a/(a² + b²)$."},
   {"type": "callout", "kind": "proof", "title": "Why curvature does not depend on speed", "text": "Curvature is |dT/ds|: how fast the direction turns per unit of distance s. Tracing faster covers more distance per second, so dT/dt grows, but dT/ds does not change. In the formula κ = |r′ × r″|/|r′|³ the speed cancels."},
   {"type": "callout", "kind": "assumption", "title": "What the activity assumes", "text": "a moves in halves and b in quarters, so a task's answer lies exactly on the controls' grid. All readouts come from the closed forms above, which the tests check against the general formulas for curvature, torsion and the components of acceleration. t is time, not distance: the distance travelled is √(a² + b²)·t for the steady helix."}
  ]},
  {"id": "practice", "kind": "practice", "title": "Practise", "blocks": [
   {"type": "question", "question": {"id": "q-kappa", "kind": "number", "type": "computation", "prompt": "What is the curvature of the helix $(\\,{a} \\cos t, {a} \\sin t, {b}t\\,)$?", "params": {"a": {"pick": [1, 2, 3]}, "b": {"pick": [1, 2, 4]}}, "answer": "a/(a^2+b^2)", "tol": {"rel": 0.005}, "misconceptions": [{"answer": "1/a", "feedback": "That is the curvature of the flat circle of radius {a}. The rise {b} straightens the path: κ = a/(a² + b²)."}], "hints": ["κ = a/(a² + b²) for this helix."], "solution": "$κ = {a}/({a}² + {b}²) = {=a/(a^2+b^2)}$."}},
   {"type": "question", "question": {"id": "q-circle", "kind": "number", "type": "computation", "prompt": "A point goes round a circle of radius {R} at constant speed {s}. How large is its acceleration?", "params": {"R": {"pick": [2, 3, 5]}, "s": {"pick": [3, 4, 6]}}, "answer": "s^2/R", "tol": {"rel": 0.005}, "misconceptions": [{"answer": "0", "feedback": "The speed is constant, but the direction is not: the acceleration points at the centre."}, {"answer": "s/R", "feedback": "a_N = κ·speed² = (1/R)·s²: the speed is squared."}], "hints": ["κ = 1/R for a circle, and a_N = κ·speed²."], "solution": "$|a| = a_N = {s}²/{R} = {=s^2/R}$, pointing at the centre."}},
   {"type": "question", "question": {"id": "q-tau", "kind": "choice", "type": "concept", "prompt": "What is the torsion of a flat circle (b = 0)?", "options": ["0", "1/a", "It is not defined"], "correct": 0, "feedback": ["Right. A plane curve never twists out of its plane.", "That is its curvature.", "With κ = 1/a ≠ 0 the frame exists, and τ = b/(a² + b²) = 0."]}},
   {"type": "question", "question": {"id": "q-dist", "kind": "number", "type": "computation", "prompt": "On the steady helix with a = {a} and b = {b}, how far has the point travelled from t = 0 to t = {t}? (Two decimals are enough.)", "params": {"a": {"pick": [1, 2]}, "b": {"pick": [1, 2, 3]}, "t": {"pick": [2, 3, 5]}}, "answer": "sqrt(a^2+b^2)*t", "tol": {"rel": 0.005}, "misconceptions": [{"answer": "t", "feedback": "t is time, not distance. The speed is √(a² + b²), so the distance is √(a² + b²)·t."}], "hints": ["Distance = speed × time when the speed is constant."], "solution": "$\\sqrt{{a}² + {b}²}·{t} ≈ {=sqrt(a^2+b^2)*t}$."}}
  ]},
  {"id": "mastery", "kind": "mastery", "title": "Mastery check", "blocks": [
   {"type": "mastery", "id": "m-helix", "text": "Show that you can work with velocity, acceleration and curvature. Each question has new numbers.", "items": 4, "pass": 3, "pool": [
    {"id": "m-kappa", "kind": "number", "type": "computation", "prompt": "What is the curvature of the helix $(\\,{a} \\cos t, {a} \\sin t, {b}t\\,)$?", "params": {"a": {"pick": [1, 2, 3, 4]}, "b": {"pick": [1, 2, 3]}}, "answer": "a/(a^2+b^2)", "tol": {"rel": 0.005}},
    {"id": "m-tau", "kind": "number", "type": "computation", "prompt": "What is the torsion of the helix $(\\,{a} \\cos t, {a} \\sin t, {b}t\\,)$?", "params": {"a": {"pick": [1, 2, 3]}, "b": {"pick": [1, 2, 4]}}, "answer": "b/(a^2+b^2)", "tol": {"rel": 0.005}},
    {"id": "m-an", "kind": "number", "type": "computation", "prompt": "A point goes round a circle of radius {R} at constant speed {s}. What is a_N?", "params": {"R": {"pick": [2, 4, 5]}, "s": {"pick": [2, 3, 6]}}, "answer": "s^2/R", "tol": {"rel": 0.005}},
    {"id": "m-speedup", "kind": "number", "type": "computation", "prompt": "$r(t) = ({R} \\cos(t²), {R} \\sin(t²), 0)$ goes round a circle faster and faster; its speed is 2{R}t. What is a_T, the rate at which the speed grows?", "params": {"R": {"pick": [1, 2, 3, 5]}}, "answer": "2*R", "tol": {"rel": 0.005}},
    {"id": "m-const", "kind": "choice", "type": "concept", "prompt": "A point moves along a curve at constant speed. What must be true?", "options": ["Its acceleration is zero", "Its acceleration is perpendicular to its velocity (or zero)", "Its curvature is zero"], "correct": 1}
   ]}
  ]}
 ]
}
json.dump(L, open('./content/lessons/ride-the-helix.json', 'w'), ensure_ascii=False, indent=1)
open('./content/lessons/ride-the-helix.json', 'a').write('\n')
