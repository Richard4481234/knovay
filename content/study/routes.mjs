// Each entry is an editorial selection. No completeness or exam-board endorsement is implied.
export const courses = {
  'algebra-i': ['Algebra I', 'School', [
    ['Points and lines', 'geoproof/distance-midpoint geoproof/translation'],
    ['Ratios and graphs', 'geoproof/dilation physica/newton-second-law'],
    ['Quadratic relationships', 'physica/projectile geoproof/pythagorean-theorem']
  ]],
  geometry: ['Geometry', 'School', [
    ['Angles and proof', 'geoproof/vertical-angles geoproof/parallel-transversal geoproof/triangle-angle-sum'],
    ['Right triangles and similarity', 'geoproof/pythagorean-theorem geoproof/aa-similarity geoproof/sas-similarity'],
    ['Circles', 'geoproof/inscribed-angle geoproof/power-of-a-point geoproof/arc-sector'],
    ['Transformations', 'geoproof/reflection geoproof/rotation geoproof/dilation']
  ]],
  'algebra-ii': ['Algebra II', 'School', [
    ['Quadratics and distance', 'physica/projectile geoproof/distance-midpoint'],
    ['Systems', 'linear-algebra/row-reduction linear-algebra/vectors-span'],
    ['Exponential models', 'physica/radioactive-decay physica/rc']
  ]],
  precalculus: ['Precalculus', 'School', [
    ['Trigonometry', 'geoproof/law-of-cosines geoproof/law-of-sines-circumradius geoproof/triangle-area-sine'],
    ['Periodic motion', 'physica/spring physica/pendulum'],
    ['Representing curves', 'calculo/parametric-polar calculo/limits-continuity']
  ]],
  physics: ['Physics', 'School', [
    ['Motion and forces', 'physica/projectile physica/newton-first-law physica/newton-second-law physica/newton-third-law'],
    ['Energy and waves', 'physica/energy-conservation physica/standing-wave physica/doppler'],
    ['Electricity', 'physica/coulomb physica/circuit']
  ]],
  'ap-calculus-ab': ['AP Calculus AB', 'AP', [
    ['Limits and continuity', 'calculo/limits-continuity calculo/epsilon-delta'],
    ['Differentiation', 'calculo/derivative-tangent calculo/chain-rule calculo/implicit-differentiation'],
    ['Applications of derivatives', 'calculo/related-rates calculo/mean-value-theorem calculo/optimization'],
    ['Integration and change', 'calculo/area-riemann calculo/accumulation-ftc calculo/slope-fields calculo/direction-fields'],
    ['Applications of integrals', 'calculo/area-between calculo/volume-revolution calculo/average-value']
  ]],
  'ap-calculus-bc': ['AP Calculus BC', 'AP', [
    ['Core review', 'calculo/derivative-tangent calculo/accumulation-ftc calculo/slope-fields calculo/direction-fields'],
    ['Improper integrals and arc length', 'calculo/improper-integrals calculo/arc-length'],
    ['Parametric and polar curves', 'calculo/parametric-polar calculo/polar-area'],
    ['Sequences and series', 'calculo/infinite-series calculo/taylor-series']
  ]],
  'ap-physics-1': ['AP Physics 1', 'AP', [
    ['Kinematics and dynamics', 'physica/projectile physica/newton-second-law physica/friction-incline physica/circular-motion'],
    ['Energy and momentum', 'physica/energy-conservation physica/collision physica/center-of-mass'],
    ['Rotation and oscillations', 'physica/torque-lever physica/rolling physica/angular-momentum physica/spring'],
    ['Fluids', 'physica/buoyancy physica/bernoulli physica/pascal']
  ]],
  'ap-physics-2': ['AP Physics 2', 'AP', [
    ['Thermal models', 'physica/gas-laws physica/first-law'],
    ['Electricity and magnetism', 'physica/coulomb physica/circuit physica/capacitor physica/faraday'],
    ['Optics and waves', 'physica/refraction physica/lens physica/double-slit'],
    ['Modern physics', 'physica/photoelectric physica/bohr-model physica/radioactive-decay']
  ]],
  'ap-physics-c': ['AP Physics C', 'AP', [
    ['Mechanics · forces and energy', 'physica/newton-second-law physica/energy-conservation physica/gravitation physica/orbital'],
    ['Mechanics · rotation and oscillations', 'physica/torque-lever physica/angular-momentum physica/spring'],
    ['Electricity and magnetism · fields', 'physica/coulomb physica/capacitor physica/magnetic-force'],
    ['Electricity and magnetism · circuits', 'physica/rc physica/faraday physica/lc-oscillator']
  ]],
  'calculus-i': ['Calculus I', 'University', [
    ['Limits', 'calculo/limits-continuity calculo/epsilon-delta calculo/lhopital'],
    ['Derivatives', 'calculo/derivative-tangent calculo/chain-rule calculo/implicit-differentiation calculo/mean-value-theorem'],
    ['Applications', 'calculo/related-rates calculo/optimization calculo/newtons-method'],
    ['Integration', 'calculo/area-riemann calculo/accumulation-ftc calculo/average-value']
  ]],
  'calculus-ii': ['Calculus II', 'University', [
    ['Integrals and solids', 'calculo/improper-integrals calculo/area-between calculo/volume-revolution calculo/shell-method'],
    ['Curves', 'calculo/arc-length calculo/parametric-polar calculo/polar-area'],
    ['Series', 'calculo/infinite-series calculo/taylor-series']
  ]],
  'calculus-iii': ['Calculus III', 'University', [
    ['Geometry and motion', 'calculo/coordinates-distance calculo/traces-quadrics calculo/space-curves calculo/velocity-curvature'],
    ['Differentiation', 'calculo/partial-derivatives calculo/tangent-planes calculo/gradient-directional calculo/lagrange-multipliers'],
    ['Multiple integrals', 'calculo/iterated-integrals calculo/polar-double-integrals calculo/triple-integrals calculo/jacobian-transformations'],
    ['Vector calculus', 'calculo/vector-fields calculo/line-integrals calculo/greens-theorem calculo/stokes-theorem calculo/divergence-theorem']
  ]],
  'linear-algebra': ['Linear Algebra', 'University', [
    ['Linear systems', 'linear-algebra/vectors-span linear-algebra/row-reduction linear-algebra/fundamental-subspaces'],
    ['Linear maps', 'linear-algebra/matrix-transformations linear-algebra/composition-inverses linear-algebra/change-of-basis linear-algebra/determinants-volume'],
    ['Spectral directions', 'linear-algebra/eigenvalues-eigenvectors linear-algebra/singular-value-decomposition linear-algebra/low-rank-approximation'],
    ['Orthogonality', 'linear-algebra/orthogonality-projections linear-algebra/gram-schmidt-qr linear-algebra/least-squares']
  ]],
  'differential-equations': ['Differential Equations', 'University', [
    ['First-order equations', 'calculo/direction-fields calculo/first-order-equations calculo/exact-equations'],
    ['Approximation and motion', 'calculo/numerical-methods calculo/second-order-equations calculo/series-solutions'],
    ['Transforms and systems', 'calculo/laplace-transforms calculo/systems-phase-portraits'],
    ['Review of slopes and derivatives', 'calculo/slope-fields calculo/derivative-tangent'],
    ['Applications in physics and linear algebra', 'physica/radioactive-decay physica/rc physica/spring physica/driven-oscillator linear-algebra/eigenvalues-eigenvectors']
  ]]
};

export const collections = [
  ['Start here', 'geoproof/pythagorean-theorem physica/projectile calculo/derivative-tangent linear-algebra/matrix-transformations'],
  ['Unexpected results', 'physica/rolling geoproof/morley physica/double-slit calculo/infinite-series'],
  ['Patterns in motion', 'physica/double-pendulum calculo/space-curves physica/standing-wave physica/orbital'],
  ['Everyday mathematics', 'physica/lens physica/circuit geoproof/reflection calculo/optimization'],
  ['AP review', 'physica/newton-second-law physica/coulomb calculo/accumulation-ftc calculo/taylor-series'],
  ['Differential equations · predicting change', 'calculo/direction-fields calculo/numerical-methods calculo/second-order-equations calculo/systems-phase-portraits'],
  ['Vector calculus', 'calculo/greens-theorem calculo/surface-integrals calculo/stokes-theorem calculo/divergence-theorem']
];

// The shared idea is the explanation displayed alongside related experiments.
export const bridges = [
  ['A velocity describes how position changes. Compare a trajectory with a tangent line.', 'physica/projectile physica/projectile-drag calculo/derivative-tangent calculo/velocity-curvature'],
  ['A squared length can represent area, and the same sum of squares measures distance in more dimensions.', 'geoproof/pythagorean-theorem geoproof/distance-midpoint calculo/coordinates-distance linear-algebra/orthogonality-projections'],
  ['Compare area scaling in a dilation, a linear map and a change of variables.', 'geoproof/aa-similarity geoproof/dilation linear-algebra/matrix-transformations calculo/jacobian-transformations'],
  ['Principal directions simplify a transformation. Look for them in a matrix and in the local shape of a surface.', 'linear-algebra/eigenvalues-eigenvectors linear-algebra/change-of-basis calculo/hessian-critical-points linear-algebra/singular-value-decomposition'],
  ['The same trigonometry describes chords, rotating vectors and periodic motion.', 'geoproof/law-of-cosines geoproof/rotation physica/circular-motion physica/spring'],
  ['Think of a field as a rule assigning a vector to each point. How does work depend on the path?', 'physica/coulomb calculo/vector-fields calculo/line-integrals calculo/conservative-fields'],
  ['Connect an accumulated quantity to its instantaneous rate of change.', 'calculo/area-riemann calculo/accumulation-ftc physica/newton-second-law physica/energy-conservation'],
  ['Exponential decay describes how a quantity changes at a rate proportional to what remains.', 'physica/rc physica/radioactive-decay calculo/slope-fields calculo/direction-fields'],
  ['When does the best local approximation also work farther away?', 'calculo/taylor-series calculo/tangent-planes calculo/newtons-method'],
  ['Look for a maximum along a curve, then on a surface or under a constraint.', 'calculo/optimization calculo/extreme-values calculo/lagrange-multipliers'],
  ['Relate what happens at a boundary to the behavior throughout its interior.', 'calculo/greens-theorem calculo/stokes-theorem calculo/divergence-theorem'],
  ['Compare microscopic motion with macroscopic measurements.', 'physica/kinetic-theory physica/gas-laws physica/maxwell-boltzmann']
];
