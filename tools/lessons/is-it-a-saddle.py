import json
L = {
 "$comment": "Guided activity (Milestone 3B), Calculo 3D: Is it a saddle? Simulation 'saddle' (assets/kv/learn/sims/saddle.js): x² + kxy + y² (H = [[2, k], [k, 2]], D = 4 − k²), x³ − 3x + y² (critical points (±1, 0)), x⁴ ± y⁴ (H = 0). Progress is kept in Calculo 3D's own store. Development only until the 3A/3B release.",
 "id": "is-it-a-saddle", "lab": "calculo-3d", "title": "Is it a saddle?",
 "summary": "Classify critical points by the signs of the Hessian's eigenvalues, find the exact moment a bowl turns into a saddle, and meet the surfaces about which the test says nothing.",
 "subject": "multivariable-calculus", "level": "Intermediate", "minutes": 30, "sim": "saddle",
 "related": ["calculo/hessian-critical-points", "calculo/extreme-values", "calculo/gradient-directional"],
 "prerequisites": ["Critical points of a function of two variables: points where ∇f = 0.", "Second partial derivatives, and eigenvalues of a 2 × 2 symmetric matrix."],
 "objectives": [
  "Classify a critical point as a minimum, a maximum or a saddle from the signs of the Hessian's eigenvalues, or equivalently from D = f_xx f_yy − f_xy² and f_xx.",
  "Find the exact parameter value at which a minimum turns into a saddle, and say what happens there.",
  "Recognise when the second-derivative test is inconclusive, and that the point is still a critical point."
 ],
 "misconceptions": [
  {"belief": "“D = 0 means a saddle.”", "correction": "D = 0 means the test says nothing. x⁴ + y⁴ (a minimum) and x⁴ − y⁴ (a saddle) both have D = 0 at the origin."},
  {"belief": "“f_xx is positive, so it is a minimum.”", "correction": "f_xx only looks along the x-axis. x² + 3xy + y² has f_xx = 2 but D = −5: a saddle. The test needs D to be positive as well."},
  {"belief": "“Every critical point is a maximum or a minimum.”", "correction": "A saddle point is a critical point that is neither: f rises in some directions and falls in others."}
 ],
 "stages": [
  {"id": "intro", "kind": "intro", "title": "Flat, but which way?", "blocks": [
   {"type": "text", "text": "At a **critical point** the tangent plane is flat: ∇f = 0. The surface can still be a bowl (a minimum), a cap (a maximum) or a saddle, rising one way and falling another. The **Hessian** H, the matrix of second partial derivatives, usually tells which."},
   {"type": "callout", "kind": "note", "title": "How this activity works", "text": "Predict, explore, record what you find, then see why it works. Tasks are checked from what you set in the simulation; opening a stage completes nothing. The mastery check uses new numbers every time. Your progress is kept in this browser only."}
  ]},
  {"id": "predict", "kind": "predict", "title": "Make a prediction", "blocks": [
   {"type": "predict", "id": "p-cubic", "kind": "choice", "prompt": "x³ − 3x + y² has critical points at (−1, 0) and (1, 0). Along the x-axis it is x³ − 3x, with a local maximum at x = −1. What is (−1, 0) on the surface?", "options": ["A local maximum", "A saddle point", "A local minimum"]},
   {"type": "predict", "id": "p-k", "kind": "choice", "prompt": "x² + kxy + y² is a bowl when k = 0. As k grows, when does the origin stop being a minimum?", "options": ["As soon as k is not 0", "At some exact value of k", "Never"]},
   {"type": "predict", "id": "p-zero", "kind": "choice", "prompt": "If D = 0 at a critical point, the point is…", "options": ["a saddle", "a minimum", "not decided by the test"]}
  ]},
  {"id": "explore", "kind": "explore", "title": "Two critical points", "blocks": [
   {"type": "text", "text": "This is $f = x³ − 3x + y²$ near one of its critical points. The purple surface is the quadratic approximation f(p) + ½ dᵀHd; the purple lines are the Hessian's eigenvector directions. Read the Hessian and its eigenvalues, then give your verdict."},
   {"type": "sim", "config": {"set": {"surf": "cubic", "k": 1, "which": "right", "verdict": "none"}, "lock": ["surf", "k"]}},
   {"type": "task", "id": "t-right", "text": "At (1, 0), choose the verdict the second-derivative test gives.", "hint": "Both eigenvalues of H = [[6, 0], [0, 2]] are positive.", "when": {"all": [{"expr": "px", "op": "=", "value": 1}, {"expr": "right", "op": "=", "value": 1}]}, "done": "Both eigenvalues are positive: f curves up in every direction. A local minimum."},
   {"type": "task", "id": "t-left", "text": "Now go to the other critical point, (−1, 0), and give the test's verdict there.", "hint": "H = [[−6, 0], [0, 2]] has one negative and one positive eigenvalue.", "when": {"all": [{"expr": "px", "op": "=", "value": -1}, {"expr": "right", "op": "=", "value": 1}]}, "done": "The eigenvalues have opposite signs: f falls along the x-axis and rises along the y-axis. A saddle point, although the x-axis alone shows a maximum."}
  ]},
  {"id": "experiment", "kind": "experiment", "title": "From bowl to saddle, and silence", "blocks": [
   {"type": "text", "text": "Now $f = x² + kxy + y²$. Its only critical point is the origin (for most k). Change k and watch D and the eigenvalues."},
   {"type": "sim", "config": {"set": {"surf": "family", "k": 1, "which": "right", "verdict": "none"}, "lock": ["surf", "which"]}},
   {"type": "task", "id": "t-k", "text": "Find the exact positive value of k at which the origin stops being a minimum: where D becomes 0.", "hint": "D = f_xx f_yy − f_xy² = 2·2 − k².", "when": {"all": [{"expr": "k", "op": ">", "value": 0}, {"expr": "D", "op": "=", "value": 0}]}, "done": "At k = 2, D = 0 and one eigenvalue is 0. f = (x + y)²: zero along the whole line y = −x, a line of critical points. For k beyond 2 the origin is a saddle."},
   {"type": "task", "id": "t-saddle", "text": "Make the origin a saddle with a positive k, and give the test's verdict.", "when": {"all": [{"expr": "k", "op": ">", "value": 2}, {"expr": "right", "op": "=", "value": 1}]}, "done": "For k greater than 2, D = 4 − k² is negative: the eigenvalues 2 − k and 2 + k have opposite signs. A saddle."},
   {"type": "record", "id": "r-k", "text": "Record D and the eigenvalues for several values of k.", "min": 3, "columns": [{"key": "k", "label": "k", "expr": "k", "digits": 2}, {"key": "d", "label": "D", "expr": "D", "digits": 3}, {"key": "l1", "label": "λ₁", "expr": "l1", "digits": 3}, {"key": "l2", "label": "λ₂", "expr": "l2", "digits": 3}]},
   {"type": "sim", "config": {"set": {"surf": "family", "k": 0.5, "which": "right", "verdict": "none"}, "lock": ["surf", "which", "verdict"]}},
   {"type": "task", "id": "t-rec", "text": "Record at least three rows with different values of k.", "when": {"records": "r-k", "min": 3, "distinct": "k"}, "done": "In each row D = λ₁λ₂: D is negative exactly when the eigenvalues have opposite signs."},
   {"type": "text", "text": "Now the two quartics, where the Hessian at the origin is the zero matrix."},
   {"type": "sim", "config": {"set": {"surf": "quartic+", "k": 1, "which": "right", "verdict": "none"}, "lock": ["k", "which"]}},
   {"type": "task", "id": "t-quart", "text": "For x⁴ + y⁴, give the test's verdict at the origin.", "hint": "What does the test say when an eigenvalue is 0?", "when": {"all": [{"choice": "surf", "equals": "quartic+"}, {"expr": "right", "op": "=", "value": 1}]}, "done": "The test cannot tell: H is the zero matrix. Yet the surface is a bowl: x⁴ + y⁴ has a minimum at the origin."},
   {"type": "task", "id": "t-quart2", "text": "Now switch to x⁴ − y⁴ and give the test's verdict there.", "when": {"all": [{"choice": "surf", "equals": "quartic-"}, {"expr": "right", "op": "=", "value": 1}]}, "done": "Again the test cannot tell, with the same H = 0, but this surface is a saddle. Only f itself decides."}
  ]},
  {"id": "observe", "kind": "observe", "title": "What did you find?", "blocks": [
   {"type": "reveal", "prediction": "p-cubic", "after": ["t-left"], "text": "**A saddle point.** Along x it is a maximum, along y a minimum; the eigenvalues −6 and 2 have opposite signs."},
   {"type": "reveal", "prediction": "p-k", "after": ["t-k"], "text": "**At an exact value, k = 2,** where D = 4 − k² reaches 0; beyond it the origin is a saddle."},
   {"type": "reveal", "prediction": "p-zero", "after": ["t-quart", "t-quart2"], "text": "**Not decided by the test.** D = 0 can go with a minimum, a maximum or a saddle."},
   {"type": "question", "question": {"id": "q-obs", "kind": "choice", "type": "concept", "prompt": "The eigenvalues of H at a critical point are 3 and −1. What is the point?", "options": ["A local minimum", "A saddle point", "The test cannot tell"], "correct": 1, "feedback": ["One eigenvalue is negative: f falls in that direction.", "Right: opposite signs mean f rises one way and falls another.", "Neither eigenvalue is 0, so the test decides."]}}
  ]},
  {"id": "explain", "kind": "explain", "title": "Why it works", "blocks": [
   {"type": "text", "text": "Near a critical point p, where ∇f = 0, the second-order Taylor approximation is"},
   {"type": "math", "display": "f(p + d) ≈ f(p) + ½ dᵀ H d", "label": "f of p plus d is approximately f of p plus one half d transpose H d"},
   {"type": "text", "text": "H is symmetric, so it has real eigenvalues λ₁ ≤ λ₂ along perpendicular directions, and ½ dᵀHd ranges between ½λ₁|d|² and ½λ₂|d|². Both positive: f rises in every direction, a minimum. Both negative: a maximum. Opposite signs: a saddle. Since D = λ₁λ₂ and f_xx + f_yy = λ₁ + λ₂, this is the familiar rule: D positive with f_xx positive, a minimum; D positive with f_xx negative, a maximum; D negative, a saddle."},
   {"type": "callout", "kind": "proof", "title": "Why D = 0 says nothing", "text": "If an eigenvalue is 0, the quadratic approximation is flat in that direction, and what f does there is decided by higher-order terms that the Hessian does not see: x⁴ + y⁴ rises, x⁴ − y⁴ falls along y, and both have H = 0."},
   {"type": "callout", "kind": "assumption", "title": "What the activity assumes", "text": "The second partial derivatives are continuous near the critical point (here they are polynomials). k moves in steps of 0.25, so k = 2 is reached exactly. The eigenvalues are second derivatives of f along directions in the plane; they are not in general the curvatures of the surface, though at a critical point, where the tangent plane is horizontal, the two agree."}
  ]},
  {"id": "practice", "kind": "practice", "title": "Practise", "blocks": [
   {"type": "question", "question": {"id": "q-det", "kind": "number", "type": "computation", "prompt": "For f = ${a}x² + {b}xy + {c}y²$, what is D = f_xx f_yy − f_xy² at the origin?", "params": {"a": {"pick": [1, 2, 3]}, "b": {"pick": [1, 4, 6]}, "c": {"pick": [1, 2, 3]}}, "answer": "4*a*c - b^2", "tol": {"abs": 0.001}, "misconceptions": [{"answer": "a*c - b^2", "feedback": "f_xx = 2a and f_yy = 2c: the factor 2 matters."}], "hints": ["f_xx = 2a, f_xy = b, f_yy = 2c."], "solution": "D = (2·{a})(2·{c}) − {b}² = {=4*a*c - b^2}."}},
   {"type": "question", "question": {"id": "q-kk", "kind": "number", "type": "computation", "prompt": "For which positive k does $x² + kxy + {c}y²$ have D = 0 at the origin?", "params": {"c": {"pick": [1, 4, 9]}}, "answer": "2*sqrt(c)", "tol": {"rel": 0.001}, "hints": ["D = 2·2c − k² = 4c − k²."], "solution": "4·{c} − k² = 0 gives k = 2√{c} = {=2*sqrt(c)}."}},
   {"type": "question", "question": {"id": "q-fxx", "kind": "choice", "type": "concept", "prompt": "At a critical point, f_xx = 2, f_yy = 2 and f_xy = 3. The point is…", "options": ["a minimum, since f_xx is positive", "a saddle, since D = 4 − 9 is negative", "not decided"], "correct": 1, "feedback": ["f_xx alone is not enough: D must be positive too.", "Right.", "D ≠ 0, so the test decides."]}},
   {"type": "question", "question": {"id": "q-silent", "kind": "choice", "type": "concept", "prompt": "At the origin, x⁴ + y² has H = [[0, 0], [0, 2]]. What does the test say, and what is the point?", "options": ["Minimum, and it is a minimum", "Inconclusive; it is in fact a minimum", "Saddle"], "correct": 1, "feedback": ["The test cannot say minimum: an eigenvalue is 0.", "Right: D = 0, so the test is silent, but f ≥ 0 = f(0, 0) everywhere.", "Not a saddle: f ≥ 0 everywhere."]}}
  ]},
  {"id": "mastery", "kind": "mastery", "title": "Mastery check", "blocks": [
   {"type": "mastery", "id": "m-saddle", "text": "Show that you can classify critical points, and recognise when the test says nothing. Each question has new numbers.", "items": 4, "pass": 3, "pool": [
    {"id": "m-det", "kind": "number", "type": "computation", "prompt": "For f = ${a}x² + {b}xy + {c}y²$, what is D at the origin?", "params": {"a": {"pick": [1, 2, -1]}, "b": {"pick": [2, 3, 5]}, "c": {"pick": [1, 3, -2]}}, "answer": "4*a*c - b^2", "tol": {"abs": 0.001}},
    {"id": "m-crit", "kind": "number", "type": "computation", "prompt": "f = $x³ − {a}x + y²$ has two critical points. What is the x-coordinate of the one that is a local minimum?", "params": {"a": {"pick": [3, 12, 27]}}, "answer": "sqrt(a/3)", "tol": {"rel": 0.001}},
    {"id": "m-eig", "kind": "number", "type": "computation", "prompt": "At a critical point H = [[{a}, {b}], [{b}, {a}]]. What is its smaller eigenvalue?", "params": {"a": {"pick": [2, 3, 5]}, "b": {"pick": [1, 4, 6]}}, "answer": "a - b", "tol": {"abs": 0.001}},
    {"id": "m-silent", "kind": "choice", "type": "concept", "prompt": "Which of these has D = 0 at the origin, so that the test says nothing there?", "options": ["x² + y²", "x² − y²", "x⁴ + y⁴"], "correct": 2},
    {"id": "m-signs", "kind": "choice", "type": "concept", "prompt": "Eigenvalues −2 and 5 at a critical point mean…", "options": ["a local maximum", "a saddle point", "a local minimum"], "correct": 1}
   ]}
  ]}
 ]
}
json.dump(L, open('./content/lessons/is-it-a-saddle.json', 'w'), ensure_ascii=False, indent=1)
open('./content/lessons/is-it-a-saddle.json', 'a').write('\n')
