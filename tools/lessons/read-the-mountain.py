import json
L = {
 "$comment": "Guided activity (Milestone 3A), Calculo 3D: Read the mountain. Simulation 'mountain' (assets/kv/learn/sims/mountain.js): f = h·e^(−((x−d)²+y²)) + h·e^(−((x+d)²+y²)); for d > 1/√2 the saddle at the origin has the exact height 2h·e^(−d²) (with h = 2, d = 1: 4/e ≈ 1.47152). Progress is kept in Calculo 3D's own store (kv-learn:lessons:calculo-3d), never in kv-learn. Development only until the 3A/3B release.",
 "id": "read-the-mountain",
 "lab": "calculo-3d",
 "title": "Read the mountain",
 "summary": "Slice a mountain with two peaks, read its contour map, find where the ground is steep, and find the saddle where the two peaks part company.",
 "subject": "multivariable-calculus",
 "level": "Introductory",
 "minutes": 25,
 "sim": "mountain",
 "related": ["calculo/contour-maps", "calculo/traces-quadrics", "calculo/functions-of-two-variables"],
 "prerequisites": [
  "The graph z = f(x, y) of a function of two variables as a surface above the plane.",
  "Reading a value of f at a point, and the idea of a horizontal plane z = c."
 ],
 "objectives": [
  "Read a level curve f(x, y) = c as the shadow of a horizontal slice of the surface at height c.",
  "Judge steepness from the spacing of equally spaced contour lines, and explain why the spacing changes.",
  "Find a saddle's level as the height where a level curve crosses itself, and say why contour lines of different heights never meet."
 ],
 "misconceptions": [
  {"belief": "“Where contour lines crowd together, the mountain is high.”", "correction": "Crowded lines mean the height changes quickly over a short distance: the ground is steep there. The top of a rounded peak has widely spaced lines."},
  {"belief": "“Contour lines drawn every 0.25 in height are equally spaced on the map.”", "correction": "They are equally spaced in height, not on the map. Their spacing on the map is about the height step divided by the steepness, so it changes as the slope changes."},
  {"belief": "“Contour lines can never meet.”", "correction": "Lines for different heights never meet: f cannot have two values at one point. But one level curve can cross itself, at the height of a saddle."}
 ],
 "stages": [
  {"id": "intro", "kind": "intro", "title": "A mountain and its map", "blocks": [
   {"type": "text", "text": "A hiking map shows a mountain without drawing it in 3D: it draws curves joining points at the same height. Each curve is a **level curve** of the height function f, the set where $f(x, y) = c$ for one height c."},
   {"type": "text", "text": "Here the mountain has two peaks of height about 2, side by side. You will slice it with a horizontal plane at height c, and see the slice as a curve on the surface and on the map below it."},
   {"type": "callout", "kind": "note", "title": "How this activity works", "text": "Predict, explore, record what you find, then see why it works. Tasks are checked from what you set in the simulation; opening a stage completes nothing. The mastery check uses new numbers every time. Your progress is kept in this browser only."}
  ]},
  {"id": "predict", "kind": "predict", "title": "Make a prediction", "blocks": [
   {"type": "predict", "id": "p-map", "kind": "choice", "prompt": "A contour map shows two sets of nested closed curves side by side, with larger curves going round both sets. Which surface does it belong to?", "options": ["One round hill", "Two peaks joined by a saddle", "A bowl", "A plane"]},
   {"type": "predict", "id": "p-crowd", "kind": "choice", "prompt": "On a contour map, the curves crowd close together in one place. There, the ground is…", "options": ["highest", "steepest", "flattest"]},
   {"type": "predict", "id": "p-meet", "kind": "choice", "prompt": "Can two contour lines of the same map ever touch?", "options": ["Never", "Yes, but only at special heights, such as a saddle's", "Yes, anywhere"]}
  ]},
  {"id": "explore", "kind": "explore", "title": "Slices", "blocks": [
   {"type": "text", "text": "The mountain is $f(x, y) = 2e^{−((x − 1)² + y²)} + 2e^{−((x + 1)² + y²)}$. Move the slice height c and the point; the slice is the blue plane, and the level curve f = c is orange on the surface and on the map."},
   {"type": "sim", "config": {"set": {"h": 2, "d": 1, "c": 2.2, "px": 0.5, "py": 0.5, "pick": "none"}, "lock": ["h", "d", "pick"]}},
   {"type": "task", "id": "t-two", "text": "The slice starts above the mountain, so it misses it. Lower it until the level curve is two separate loops, one round each peak.", "hint": "Two loops appear only between the saddle and the tops of the peaks. Watch the map.", "when": {"all": [{"expr": "pieces", "op": "=", "value": 2}]}, "done": "Above the saddle's height, the slice cuts each peak separately: two loops."},
   {"type": "task", "id": "t-one", "text": "Now lower the slice further, until a single curve goes round both peaks.", "when": {"all": [{"expr": "pieces", "op": "=", "value": 1}, {"expr": "c", "op": "<", "value": 1.4}, {"expr": "c", "op": ">", "value": 0.02}]}, "done": "Below the saddle, the slice cuts both peaks together: the two loops have merged into one curve."},
   {"type": "task", "id": "t-high", "text": "Move the point to a place where the elevation is above 1.9.", "hint": "The peaks are on the x-axis, a little inside x = ±1.", "when": {"all": [{"expr": "z", "op": ">", "value": 1.9}]}, "done": "You are near the top of a peak. On the map the point sits inside the innermost loops."}
  ]},
  {"id": "experiment", "kind": "experiment", "title": "The saddle and the slopes", "blocks": [
   {"type": "text", "text": "Between two loops and one curve there is a height where the loops just touch: the **saddle's level**. Find it as closely as the slider allows."},
   {"type": "sim", "config": {"set": {"h": 2, "d": 1, "c": 1.2, "px": 0, "py": 0, "pick": "none"}, "lock": ["h", "d"]}},
   {"type": "task", "id": "t-saddle", "text": "Set the slice to the saddle's height, to within 0.005: the level where the two loops touch at the origin.", "hint": "Watch the orange curve on the map near the origin as c changes in small steps. The elevation at the origin, with the point there, is the saddle's height.", "when": {"all": [{"expr": "hasSaddle", "op": "=", "value": 1}, {"expr": "gapSaddle", "op": "<", "value": 0.005}]}, "done": "The saddle's height is $2·2e^{−1} = 4/e ≈ 1.4715$. At exactly this level the level curve is a figure eight that crosses itself at the origin."},
   {"type": "task", "id": "t-steeper", "text": "Paths A (east) and B (north) both start at the right-hand peak and are equally long. Using the map alone, choose the steeper one.", "hint": "Count how many grey contour lines each path crosses: the lines are 0.25 apart in height.", "when": {"all": [{"expr": "pickRight", "op": "=", "value": 1}]}, "done": "The steeper path crosses more contour lines over the same length, because each line is another 0.25 of height."},
   {"type": "record", "id": "r-space", "text": "Record the spacing readout for a few mountains: change nothing but read it at different peak heights h.", "min": 3, "columns": [{"key": "h", "label": "h", "expr": "h", "digits": 1}, {"key": "near", "label": "Spacing near the top", "expr": "near", "digits": 3}, {"key": "far", "label": "Spacing lower down", "expr": "far", "digits": 3}]},
   {"type": "sim", "config": {"set": {"h": 2, "d": 1.5, "c": 1, "px": 0.5, "py": 0.5, "pick": "none"}, "lock": ["pick"]}},
   {"type": "task", "id": "t-rec", "text": "Record three rows with three different peak heights h.", "when": {"records": "r-space", "min": 3, "distinct": "h"}, "done": "In every row the two spacings differ: the same drop in height takes a different distance near the top and lower down. Equally spaced heights are not equally spaced on the map."},
   {"type": "task", "id": "t-merge", "text": "Now change d, the half-distance between the peaks, until there is no saddle: the two peaks merge into one.", "when": {"all": [{"expr": "hasSaddle", "op": "=", "value": 0}]}, "done": "For d ≤ 1/√2 ≈ 0.707 the two bumps overlap so much that there is only one peak, at the origin, and no saddle."}
  ]},
  {"id": "observe", "kind": "observe", "title": "What did you find?", "blocks": [
   {"type": "reveal", "prediction": "p-map", "after": ["t-two", "t-one"], "text": "**Two peaks joined by a saddle.** High slices give two loops, one per peak; low slices give one curve round both."},
   {"type": "reveal", "prediction": "p-crowd", "after": ["t-steeper"], "text": "**Steepest.** Each line is another step in height, so many lines in a short distance mean the height changes fast."},
   {"type": "reveal", "prediction": "p-meet", "after": ["t-saddle"], "text": "**Only at special heights.** Lines for different heights never meet, but the level curve through a saddle crosses itself there."},
   {"type": "question", "question": {"id": "q-obs", "kind": "choice", "type": "concept", "prompt": "Contour lines are drawn every 0.25 in height. Near a rounded peak they are far apart, lower down they are close together. What does that say?", "options": ["The peak is steep and the lower slopes gentle", "The peak is gentle and the lower slopes steep", "The map is drawn at two scales"], "correct": 1, "feedback": ["Far-apart lines mean a small change in height over a long distance: gentle.", "Right. The same 0.25 of height takes a long distance near the top and a short one lower down.", "The map has one scale; the spacing comes from the slope."]}}
  ]},
  {"id": "explain", "kind": "explain", "title": "Why it works", "blocks": [
   {"type": "text", "text": "**Slices and shadows.** The plane z = c meets the surface where $f(x, y) = c$. Dropping that curve straight down onto the xy-plane gives the level curve: the map is a stack of slices, flattened."},
   {"type": "text", "text": "**Spacing and steepness.** Walking straight downhill from one level to the next, the height drops by the step Δc. Over a short distance s it drops by about |∇f|·s, where |∇f| is the steepness. So the next level comes after about"},
   {"type": "math", "display": "s ≈ Δc / |∇f|", "label": "s is about delta c divided by the length of the gradient of f"},
   {"type": "text", "text": "Large steepness means small spacing. Only where |∇f| is the same everywhere, on a plane, are equally spaced levels equally spaced on the map."},
   {"type": "callout", "kind": "proof", "title": "Why lines of different heights never meet", "text": "A point on the level f = 1 and the level f = 2 would have f equal to 1 and to 2. A function has one value at each point, so no such point exists. One level can cross itself, though: at a saddle the surface goes down in two directions and up in two, so the level curve at its height is an X there."},
   {"type": "callout", "kind": "assumption", "title": "What the activity assumes", "text": "The curves are drawn from a grid: each crossing is found on f itself and joined by straight chords, so a curve can bend away from its chords between grid points. The saddle's height 2h·e^(−d²) is exact; the slider moves c in steps of 0.01, which is why the task allows 0.005."}
  ]},
  {"id": "practice", "kind": "practice", "title": "Practise", "blocks": [
   {"type": "question", "question": {"id": "q-saddle", "kind": "number", "type": "computation", "prompt": "The mountain $f = {h}e^{−((x − {d})² + y²)} + {h}e^{−((x + {d})² + y²)}$ has a saddle at the origin. What is its height? (Two decimals are enough.)", "params": {"h": {"pick": [1, 1.5, 2, 3]}, "d": {"pick": [1, 1.2, 1.5, 2]}}, "answer": "2*h*exp(-d^2)", "tol": {"rel": 0.01}, "misconceptions": [{"answer": "h", "feedback": "That is about the height of each peak. The saddle is f at the origin, where both bumps contribute $h·e^{−d²}$."}], "hints": ["Put x = 0 and y = 0 into f.", "Each term becomes $h·e^{−d²}$."], "solution": "$f(0, 0) = 2·{h}·e^{−{d}²} ≈ {=2*h*exp(-d^2)}$."}},
   {"type": "question", "question": {"id": "q-space", "kind": "number", "type": "computation", "prompt": "Contour lines are drawn every {s} in height. Where the steepness |∇f| is {g}, about how far apart are they on the map?", "params": {"s": {"pick": [0.25, 0.5, 1]}, "g": {"pick": [0.5, 2, 4]}}, "answer": "s/g", "tol": {"rel": 0.02}, "misconceptions": [{"answer": "s*g", "feedback": "Steeper ground brings the next level sooner, so the spacing is the height step divided by the steepness, not multiplied."}], "hints": ["Distance ≈ height step ÷ steepness."], "solution": "$s ≈ {s}/{g} = {=s/g}$."}},
   {"type": "question", "question": {"id": "q-cross", "kind": "choice", "type": "concept", "prompt": "A map seems to show the level f = 1 and the level f = 2 meeting at a point. What can you conclude?", "options": ["Nothing unusual", "The map is wrong: f cannot be 1 and 2 at one point", "The point is a saddle"], "correct": 1, "feedback": ["Two different heights cannot share a point.", "Right. A function has one value at each point.", "A saddle makes one level cross itself, not two levels meet."]}},
   {"type": "question", "question": {"id": "q-merge", "kind": "choice", "type": "concept", "prompt": "For which d does $2e^{−((x − d)² + y²)} + 2e^{−((x + d)² + y²)}$ have a saddle at the origin?", "options": ["Every d greater than 0", "Only d greater than 1/√2", "Only d less than 1/√2"], "correct": 1, "feedback": ["For close peaks the bumps merge into one hill with its top at the origin.", "Right. Below 1/√2 the origin is the top of a single merged peak.", "Then the peaks have merged, and the origin is the top."]}}
  ]},
  {"id": "mastery", "kind": "mastery", "title": "Mastery check", "blocks": [
   {"type": "mastery", "id": "m-mountain", "text": "Show that you can read mountains from their formulas and maps. Each question has new numbers.", "items": 4, "pass": 3, "pool": [
    {"id": "m-saddle", "kind": "number", "type": "computation", "prompt": "What is the height of the saddle of $f = {h}e^{−((x − {d})² + y²)} + {h}e^{−((x + {d})² + y²)}$, at the origin? (Two decimals are enough.)", "params": {"h": {"pick": [1, 2, 2.5, 3]}, "d": {"pick": [0.9, 1.1, 1.4, 1.8]}}, "answer": "2*h*exp(-d^2)", "tol": {"rel": 0.01}},
    {"id": "m-space", "kind": "number", "type": "computation", "prompt": "Levels are {s} apart in height and the steepness is {g}. About how far apart are the contour lines on the map?", "params": {"s": {"pick": [0.1, 0.2, 0.5]}, "g": {"pick": [0.25, 0.5, 2, 5]}}, "answer": "s/g", "tol": {"rel": 0.02}},
    {"id": "m-crowd", "kind": "choice", "type": "concept", "prompt": "Where contour lines are farthest apart, the surface is…", "options": ["steepest", "flattest", "highest"], "correct": 1},
    {"id": "m-meet", "kind": "choice", "type": "concept", "prompt": "Where can a single level curve cross itself?", "options": ["Anywhere on a steep slope", "At a saddle, at the saddle's height", "Only at a peak"], "correct": 1},
    {"id": "m-plane", "kind": "choice", "type": "concept", "prompt": "Which surface has equally spaced contour lines everywhere on its map?", "options": ["A plane", "A cone", "A paraboloid"], "correct": 0}
   ]}
  ]}
 ]
}
json.dump(L, open('./content/lessons/read-the-mountain.json', 'w'), ensure_ascii=False, indent=1)
open('./content/lessons/read-the-mountain.json', 'a').write('\n')
