// What each lesson simulation exposes to lessons: the values it reports (state) and the controls a lesson may set
// or lock. Lesson files are validated against this list, so a condition can only mention values that exist.
// type: 'number' | 'choice' (a fixed list of ids) | 'flag'.
export const SIMS = {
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
};
