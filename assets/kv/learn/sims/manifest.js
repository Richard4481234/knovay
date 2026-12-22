// What each lesson simulation exposes to lessons: the values it reports (state) and the controls a lesson may set
// or lock. Lesson files are validated against this list, so a condition can only mention values that exist.
// type: 'number' | 'choice' (a fixed list of ids) | 'flag'.
export const SIMS = {
  odegrowth: {
    "title": "Two populations, one field",
    "controls": {
      "start": {
        "type": "number",
        "label": "Starting population",
        "min": 0,
        "max": 6,
        "step": 0.5,
        "unit": ""
      },
      "rate": {
        "type": "number",
        "label": "Growth rate",
        "min": 0.5,
        "max": 2,
        "step": 0.5,
        "unit": ""
      }
    },
    "state": {
      "start": "number",
      "rate": "number",
      "slope": "number",
      "final": "number",
      "gap": "number",
      "changes": "number"
    }
  },
  odesteps: {
    "title": "Approximate a decaying solution",
    "controls": {
      "level": {
        "type": "number",
        "label": "Number of halvings",
        "min": 0,
        "max": 5,
        "step": 1,
        "unit": ""
      },
      "rate": {
        "type": "number",
        "label": "Decay rate",
        "min": 2,
        "max": 8,
        "step": 1,
        "unit": ""
      }
    },
    "state": {
      "level": "number",
      "rate": "number",
      "h": "number",
      "gain": "number",
      "rkGain": "number",
      "euler": "number",
      "rk": "number",
      "exact": "number",
      "error": "number",
      "rkError": "number",
      "changes": "number"
    }
  },
  oderecovery: {
    "title": "An oscillator in the phase plane",
    "controls": {
      "damping": {
        "type": "number",
        "label": "Damping c",
        "min": -1,
        "max": 4,
        "step": 0.5,
        "unit": ""
      },
      "offset": {
        "type": "number",
        "label": "Starting position",
        "min": 0.5,
        "max": 3,
        "step": 0.5,
        "unit": ""
      }
    },
    "state": {
      "damping": "number",
      "offset": "number",
      "trace": "number",
      "delta": "number",
      "end": "number",
      "initial": "number",
      "real": "number",
      "stable": "number",
      "attracts": "number",
      "changes": "number"
    }
  },
  'right-triangle': {
    title: 'Triangle with squares on its sides',
    controls: {
      a: { type: 'number', min: 1, max: 12, step: 0.1, label: 'Side a', unit: '' },
      b: { type: 'number', min: 1, max: 12, step: 0.1, label: 'Side b', unit: '' },
      C: { type: 'number', min: 30, max: 150, step: 1, label: 'Angle C', unit: '°' },
      squares: { type: 'flag', label: 'Show the squares' },
      snap: { type: 'flag', label: 'Whole-number sides' },
    },
    state: { a: 'number', b: 'number', C: 'number', c: 'number', A: 'number', B: 'number', a2: 'number', b2: 'number', c2: 'number', sum: 'number', gap: 'number', area: 'number', right: 'flag', changes: 'number' },
  },
  projectile: {
    title: 'Launching a projectile',
    controls: {
      v: { type: 'number', min: 1, max: 50, step: 0.5, label: 'Launch speed v', unit: 'm/s' },
      theta: { type: 'number', min: 0, max: 90, step: 0.5, label: 'Launch angle θ', unit: '°' },
      g: { type: 'number', min: 1, max: 25, step: 0.01, label: 'Gravity g', unit: 'm/s²' },
      h: { type: 'number', min: 0, max: 30, step: 0.5, label: 'Launch height h', unit: 'm' },
      showBest: { type: 'flag', label: 'Show the best angle' },
    },
    state: { v: 'number', theta: 'number', g: 'number', h: 'number', T: 'number', H: 'number', R: 'number', best: 'number', launches: 'number', kept: 'number', changes: 'number' },
  },
  riemann: {
    title: 'Approximating an area with sums',
    controls: {
      fn: { type: 'choice', values: ['square', 'sqrt', 'sine', 'exp', 'recip', 'cubic'], label: 'Function' },
      method: { type: 'choice', values: ['left', 'right', 'mid', 'trap'], label: 'Method' },
      n: { type: 'number', min: 1, max: 1000, step: 1, label: 'Number of pieces n', unit: '' },
      compare: { type: 'flag', label: 'Compare all four methods' },
    },
    state: { fn: 'choice', method: 'choice', n: 'number', approx: 'number', exact: 'number', error: 'number', absError: 'number', ratio: 'number', changes: 'number' },
  },
  matrix2: {
    title: 'A 2×2 matrix acting on the plane',
    controls: {
      a: { type: 'number', min: -4, max: 4, step: 0.1, label: 'a (row 1, column 1)', unit: '' },
      b: { type: 'number', min: -4, max: 4, step: 0.1, label: 'b (row 1, column 2)', unit: '' },
      c: { type: 'number', min: -4, max: 4, step: 0.1, label: 'c (row 2, column 1)', unit: '' },
      d: { type: 'number', min: -4, max: 4, step: 0.1, label: 'd (row 2, column 2)', unit: '' },
      letter: { type: 'flag', label: 'Show the letter F' },
    },
    state: { a: 'number', b: 'number', c: 'number', d: 'number', det: 'number', area: 'number', rank: 'number', orient: 'number', changes: 'number' },
  },
  // Milestone 2C: the four Linearia guided activities
  subspaces23: {
    title: 'A 2×3 matrix: where the dimensions go',
    controls: Object.fromEntries([['a', 'row 1, column 1'], ['b', 'row 1, column 2'], ['c', 'row 1, column 3'], ['d', 'row 2, column 1'], ['e', 'row 2, column 2'], ['f', 'row 2, column 3']]
      .map(([k, where]) => [k, { type: 'number', min: -3, max: 3, step: 1, label: `${k} (${where})`, unit: '' }])),
    state: { a: 'number', b: 'number', c: 'number', d: 'number', e: 'number', f: 'number', rank: 'number', nullity: 'number', rowDim: 'number', colDim: 'number', leftNullity: 'number', total: 'number', changes: 'number' },
  },
  eigen2: {
    title: 'Turning a vector v and watching A·v',
    controls: {
      a: { type: 'number', min: -3, max: 3, step: 0.5, label: 'a (row 1, column 1)', unit: '' },
      b: { type: 'number', min: -3, max: 3, step: 0.5, label: 'b (row 1, column 2)', unit: '' },
      c: { type: 'number', min: -3, max: 3, step: 0.5, label: 'c (row 2, column 1)', unit: '' },
      d: { type: 'number', min: -3, max: 3, step: 0.5, label: 'd (row 2, column 2)', unit: '' },
      theta: { type: 'number', min: 0, max: 359, step: 1, label: 'Direction of v', unit: '°' },
      showDirs: { type: 'flag', label: 'Show the real eigen-directions' },
    },
    state: { a: 'number', b: 'number', c: 'number', d: 'number', theta: 'number', ratio: 'number', off: 'number', lenAv: 'number', trace: 'number', det: 'number', disc: 'number', realCount: 'number', l1: 'number', l2: 'number', swept: 'number', changes: 'number' },
  },
  compose2: {
    title: 'Two transformations, in both orders',
    controls: {
      A: { type: 'choice', values: ['rot90', 'shear', 'scale', 'stretch', 'reflect', 'proj'], label: 'A' },
      B: { type: 'choice', values: ['rot90', 'shear', 'scale', 'stretch', 'reflect', 'proj'], label: 'B' },
      both: { type: 'flag', label: 'Show the other order too' },
    },
    state: { A: 'choice', B: 'choice', same: 'number', distinct: 'number', detA: 'number', detB: 'number', detAB: 'number', detBA: 'number', rankAB: 'number', rankBA: 'number', shown: 'number', changes: 'number' },
  },
  basis2: {
    title: 'A basis, a vector and a map in new coordinates',
    controls: {
      p: { type: 'number', min: -3, max: 3, step: 0.5, label: 'b₁, first coordinate', unit: '' },
      q: { type: 'number', min: -3, max: 3, step: 0.5, label: 'b₁, second coordinate', unit: '' },
      r: { type: 'number', min: -3, max: 3, step: 0.5, label: 'b₂, first coordinate', unit: '' },
      s: { type: 'number', min: -3, max: 3, step: 0.5, label: 'b₂, second coordinate', unit: '' },
      map: { type: 'choice', values: ['sym', 'upper', 'shear'], label: 'The map A' },
    },
    state: { p: 'number', q: 'number', r: 'number', s: 'number', map: 'choice', detP: 'number', indep: 'number', c1: 'number', c2: 'number', m11: 'number', m12: 'number', m21: 'number', m22: 'number', off: 'number', diag: 'number', changes: 'number' },
  },
  fit2: {
    title: 'The closest point on a line, and the best line through data',
    controls: {
      view: { type: 'choice', values: ['line', 'fit'], label: 'What to adjust' },
      t: { type: 'number', min: -2, max: 3, step: 0.25, label: 't, where w = t·u on the line', unit: '' },
      data: { type: 'choice', values: ['A', 'B', 'C'], label: 'Data' },
      c0: { type: 'number', min: -2, max: 4, step: 0.25, label: 'Intercept c₀', unit: '' },
      c1: { type: 'number', min: -1, max: 3, step: 0.25, label: 'Slope c₁', unit: '' },
      showRes: { type: 'flag', label: 'Show the residuals' },
      showBest: { type: 'flag', label: 'Show the least-squares line' },
    },
    state: { view: 'choice', t: 'number', dist2: 'number', dot: 'number', tBest: 'number', near: 'number', data: 'choice', c0: 'number', c1: 'number', ssr: 'number', ssrBest: 'number', gap: 'number', best: 'number', b0: 'number', b1: 'number', sumRes: 'number', sumXRes: 'number', onLine: 'number', n: 'number', mx: 'number', my: 'number', changes: 'number' },
  },
  gs2: {
    title: 'Two tilted vectors made perpendicular, and rounding in three methods',
    controls: {
      view: { type: 'choice', values: ['tilt', 'rounding'], label: 'What to look at' },
      a1x: { type: 'number', min: -4, max: 4, step: 0.5, label: 'a₁, first coordinate', unit: '' },
      a1y: { type: 'number', min: -4, max: 4, step: 0.5, label: 'a₁, second coordinate', unit: '' },
      a2x: { type: 'number', min: -4, max: 4, step: 0.5, label: 'a₂, first coordinate', unit: '' },
      a2y: { type: 'number', min: -4, max: 4, step: 0.5, label: 'a₂, second coordinate', unit: '' },
      c: { type: 'number', min: -3, max: 3, step: 0.25, label: 'c: how much of the first vector to remove', unit: '' },
      s: { type: 'number', min: 0, max: 1, step: 0.05, label: 's: scale the first vector by', unit: '' },
      swap: { type: 'flag', label: 'Start with a₂ instead of a₁' },
      eps: { type: 'choice', values: ['e2', 'e4', 'e6', 'e8', 'e10'], label: 'ε in the nearly dependent columns' },
    },
    state: { view: 'choice', a1x: 'number', a1y: 'number', a2x: 'number', a2y: 'number', swap: 'number', c: 'number', s: 'number', w2x: 'number', w2y: 'number', dot: 'number', perp: 'number', cBest: 'number', len2: 'number', w2zero: 'number', firstLen2: 'number', slen2: 'number', unit: 'number', dep: 'number', eps: 'choice', epsv: 'number', cgs: 'number', mgs: 'number', hh: 'number', changes: 'number' },
  },
  svd2: {
    title: 'The directions a matrix stretches most and least, and a picture rebuilt from them',
    controls: {
      view: { type: 'choice', values: ['turn', 'rank'], label: 'What to look at' },
      a: { type: 'number', min: -3, max: 5, step: 0.5, label: 'a (row 1, column 1)', unit: '' },
      b: { type: 'number', min: -3, max: 5, step: 0.5, label: 'b (row 1, column 2)', unit: '' },
      c: { type: 'number', min: -3, max: 5, step: 0.5, label: 'c (row 2, column 1)', unit: '' },
      d: { type: 'number', min: -3, max: 5, step: 0.5, label: 'd (row 2, column 2)', unit: '' },
      theta: { type: 'number', min: 0, max: 359, step: 1, label: 'Direction of v', unit: '°' },
      showSV: { type: 'flag', label: 'Show the singular directions and the ellipse’s axes' },
      showEig: { type: 'flag', label: 'Show the real eigen-directions' },
      pic: { type: 'choice', values: ['cross', 'stripes', 'face'], label: 'Picture' },
      k: { type: 'number', min: 0, max: 6, step: 1, label: 'Rank k', unit: '' },
    },
    state: { view: 'choice', a: 'number', b: 'number', c: 'number', d: 'number', theta: 'number', stretch: 'number', off: 'number', s1: 'number', s2: 'number', isMax: 'number', isMin: 'number', eigdir: 'number', realEig: 'number', ratio: 'number', pic: 'choice', k: 'number', rank: 'number', relErr: 'number', energy: 'number', exactK: 'number', store: 'number', full: 'number', sk1: 'number', swept: 'number', changes: 'number' },
  },
  vol3: {
    title: 'A box in space: its volume, its orientation, and when it collapses',
    controls: {
      box: { type: 'choice', values: ['A', 'B', 'C'], label: 'The first two columns' },
      x: { type: 'number', min: -3, max: 3, step: 0.5, label: 'a₃, first coordinate (x)', unit: '' },
      y: { type: 'number', min: -3, max: 3, step: 0.5, label: 'a₃, second coordinate (y)', unit: '' },
      z: { type: 'number', min: -3, max: 3, step: 0.5, label: 'a₃, third coordinate (z)', unit: '' },
      s: { type: 'number', min: -3, max: 3, step: 0.5, label: 's: a₁ is multiplied by s', unit: '' },
    },
    state: { box: 'choice', x: 'number', y: 'number', z: 'number', s: 'number', det: 'number', det1: 'number', vol: 'number', sign: 'number', rank: 'number', a3zero: 'number', par: 'number', hex: 'number', changes: 'number' },
  },
  // Milestone 3A: the Calculo 3D activities (development only until release)
  mountain: {
    title: 'A mountain, its slices and its contour map',
    controls: {
      h: { type: 'number', min: 1, max: 3, step: 0.5, label: 'Height of each peak, h', unit: '' },
      d: { type: 'number', min: 0.5, max: 2, step: 0.1, label: 'Half the distance between the peaks, d', unit: '' },
      c: { type: 'number', min: 0, max: 6.5, step: 0.01, label: 'Height of the slice, c', unit: '' },
      px: { type: 'number', min: -3, max: 3, step: 0.05, label: 'Point, x', unit: '' },
      py: { type: 'number', min: -3, max: 3, step: 0.05, label: 'Point, y', unit: '' },
      pick: { type: 'choice', values: ['none', 'A', 'B'], label: 'Which marked path is steeper?' },
    },
    state: { h: 'number', d: 'number', c: 'number', px: 'number', py: 'number', z: 'number', peak: 'number', saddle: 'number', hasSaddle: 'number', gapSaddle: 'number', pieces: 'number', near: 'number', far: 'number', pick: 'choice', pickRight: 'number', changes: 'number' },
  },
  helix: {
    title: 'A point riding a helix',
    controls: {
      a: { type: 'number', min: 0.5, max: 3, step: 0.5, label: 'Radius a', unit: '' },
      b: { type: 'number', min: -2, max: 2, step: 0.25, label: 'Rise per radian b', unit: '' },
      t: { type: 'number', min: 0, max: 12, step: 0.05, label: 'Time t', unit: '' },
      kind: { type: 'choice', values: ['steady', 'speeding'], label: 'How the helix is traced' },
      vectors: { type: 'flag', label: 'Show velocity and acceleration' },
    },
    state: { a: 'number', b: 'number', t: 'number', kind: 'choice', speed: 'number', aT: 'number', aN: 'number', accel: 'number', kappa: 'number', tau: 'number', arc: 'number', changes: 'number' },
  },
  uphill: {
    title: 'Facing every direction on a hill',
    controls: {
      px: { type: 'number', min: -2, max: 2, step: 0.5, label: 'Point P, x', unit: '' },
      py: { type: 'number', min: -2, max: 2, step: 0.5, label: 'Point P, y', unit: '' },
      theta: { type: 'number', min: 0, max: 359, step: 1, label: 'Direction θ (degrees from the x-axis)', unit: '°' },
      showGrad: { type: 'flag', label: 'Show the gradient' },
    },
    state: { px: 'number', py: 'number', theta: 'number', z: 'number', gx: 'number', gy: 'number', grad: 'number', du: 'number', upErr: 'number', downErr: 'number', levelErr: 'number', ratio: 'number', showGrad: 'number', changes: 'number' },
  },
  saddle: {
    title: 'Critical points and the second-derivative test',
    controls: {
      surf: { type: 'choice', values: ['family', 'cubic', 'quartic+', 'quartic-'], label: 'The surface' },
      k: { type: 'number', min: -3, max: 3, step: 0.25, label: 'k in x² + kxy + y²', unit: '' },
      which: { type: 'choice', values: ['left', 'right'], label: 'Which critical point of x³ − 3x + y²' },
      verdict: { type: 'choice', values: ['none', 'minimum', 'maximum', 'saddle', 'inconclusive'], label: 'Your verdict' },
    },
    state: { surf: 'choice', k: 'number', which: 'choice', px: 'number', py: 'number', z: 'number', fxx: 'number', fxy: 'number', fyy: 'number', D: 'number', l1: 'number', l2: 'number', test: 'number', verdict: 'choice', right: 'number', line: 'number', changes: 'number' },
  },
  order2: {
    title: 'One region, two orders of integration',
    controls: {
      order: { type: 'choice', values: ['yx', 'xy'], label: 'Slices' },
      lo: { type: 'choice', values: ['0', 'y', 'y2', 'sqrty'], label: 'Each horizontal slice starts at x =' },
      hi: { type: 'choice', values: ['y', 'y2', 'sqrty', '1'], label: 'and ends at x =' },
      s: { type: 'number', min: 0, max: 1, step: 0.05, label: 'Slice at', unit: '' },
    },
    state: { order: 'choice', lo: 'choice', hi: 'choice', s: 'number', sliceT: 'number', sliceC: 'number', match: 'number', mirror: 'number', reversed: 'number', areaC: 'number', areaT: 'number', valueC: 'number', valueT: 'number', changes: 'number' },
  },
  fluid: {
    title: 'A small square in the field F = (ax − by, bx + ay)',
    controls: {
      a: { type: 'number', min: -2, max: 2, step: 0.25, label: 'a (expansion)', unit: '' },
      b: { type: 'number', min: -2, max: 2, step: 0.25, label: 'b (rotation)', unit: '' },
      cx: { type: 'number', min: -1.5, max: 1.5, step: 0.1, label: 'Square centred at x =', unit: '' },
      cy: { type: 'number', min: -1.5, max: 1.5, step: 0.1, label: 'and y =', unit: '' },
      h: { type: 'number', min: 0.1, max: 1.2, step: 0.1, label: 'Side of the square h', unit: '' },
    },
    state: { a: 'number', b: 'number', cx: 'number', cy: 'number', h: 'number', area: 'number', div: 'number', curl: 'number', circulation: 'number', fluxOut: 'number', circPerArea: 'number', fluxPerArea: 'number', speed: 'number', spreads: 'number', turns: 'number' },
  },
  boundary: {
    title: 'One circle, many surfaces',
    controls: {
      k: { type: 'number', min: -1.5, max: 1.5, step: 0.1, label: 'The cap\u2019s bulge k', unit: '' },
      field: { type: 'choice', values: ['spin', 'lift', 'both'], label: 'The field' },
      mode: { type: 'choice', values: ['cap', 'closed'], label: 'The surface' },
    },
    state: { k: 'number', field: 'choice', mode: 'choice', closed: 'number', curlZ: 'number', div: 'number', fluxCurl: 'number', work: 'number', shadow: 'number', volume: 'number', fluxCap: 'number', fluxDisc: 'number', fluxClosed: 'number', divVolume: 'number', sidesAgree: 'number', dependsOnK: 'number', bulge: 'number' },
  },
  paths: {
    title: 'Three paths between the same two points',
    controls: {
      field: { type: 'choice', values: ['gradient', 'rotation', 'vortex'], label: 'The field' },
      path: { type: 'choice', values: ['short', 'long', 'chord'], label: 'Your path' },
      r: { type: 'number', min: 0.4, max: 2, step: 0.2, label: 'Radius r', unit: '' },
      theta: { type: 'number', min: 0.2, max: 6, step: 0.2, label: 'Angle θ of the far end', unit: 'rad' },
    },
    state: { field: 'choice', path: 'choice', r: 'number', theta: 'number', curl: 'number', hole: 'number', work: 'number', workShort: 'number', workLong: 'number', workChord: 'number', phi: 'number', sameAsShort: 'number', loopShortLong: 'number', loopShortChord: 'number', encloses: 'number', independentHere: 'number' },
  },
  unwrap: {
    title: 'A disc cut into rings, unwrapped into strips',
    controls: {
      R: { type: 'number', min: 0.5, max: 3, step: 0.5, label: 'Radius R', unit: '' },
      n: { type: 'number', min: 1, max: 40, step: 1, label: 'Number of rings n', unit: '' },
      rule: { type: 'choice', values: ['inner', 'middle', 'outer'], label: 'Each strip is as long as the ring’s' },
      k: { type: 'number', min: 1, max: 40, step: 1, label: 'Highlighted ring', unit: '' },
    },
    state: { R: 'number', n: 'number', rule: 'choice', k: 'number', dr: 'number', area: 'number', strips: 'number', err: 'number', relerr: 'number', ring: 'number', ringApprox: 'number', ringRatio: 'number', first: 'number', noR: 'number', changes: 'number' },
  },
  box: {
    title: 'An open box made from a fixed amount of material',
    controls: {
      x: { type: 'number', min: 0.25, max: 3.4, step: 0.05, label: 'Length of the base, x', unit: 'm' },
      y: { type: 'number', min: 0.25, max: 3.4, step: 0.05, label: 'Width of the base, y', unit: 'm' },
      S: { type: 'number', min: 6, max: 48, step: 1, label: 'Budget of material, S', unit: 'm²' },
    },
    state: { x: 'number', y: 'number', S: 'number', z: 'number', V: 'number', feasible: 'number', angle: 'number', lamHere: 'number', Vbest: 'number', xbest: 'number', lam: 'number', gap: 'number', changes: 'number' },
  },
};
