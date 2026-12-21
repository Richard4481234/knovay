// Each check has a question, three possible answers and the zero-based correct index.
// Keep pre- and post-checks separate. The first attempt is retained, even after practice.
export const activities = {
  'geoproof/euler-line': [
    'Three centers, one line',
    ['Locate the circumcenter O, centroid G and orthocenter H. Start with a scalene triangle.', 'Move a vertex until the triangle becomes obtuse. Check whether G is still between O and H.'],
    'The vertex mean is G. Taking O as origin gives H = A + B + C = 3G. When the centers are distinct, GH is twice OG. In an equilateral triangle all three coincide.',
    ['Which center lies between the other two in a scalene triangle?', 'Circumcenter', 'Centroid', 'Orthocenter', 1],
    ['If OG is 3 units, how long is GH?', '1.5', '3', '6', 2],
    'Which two centers can leave the triangle as one angle becomes obtuse?'
  ],
  'physica/collision': [
    'What survives a collision?',
    ['Send one cart into a stationary cart of equal mass. Start with an elastic collision.', 'Repeat with the carts sticking together. Compare total momentum and kinetic energy before and after.'],
    'With negligible external impulse, total momentum stays constant. For equal masses sticking together, the final speed is half the incoming speed and half the initial kinetic energy remains.',
    ['Equal carts stick after one hits the other at rest. The final speed is…', 'the incoming speed', 'half the incoming speed', 'zero', 1],
    ['Which quantity always stays constant in an isolated collision?', 'Total momentum', 'Kinetic energy', 'Each velocity', 0],
    'Can one cart reverse direction while total momentum stays positive?'
  ],
  'physica/capacitor': [
    'What sets the electric field?',
    ['Keep parallel plates connected to a fixed voltage. Use an air gap and record the field.', 'Double the gap. Then change the plate area while keeping the voltage and gap fixed.'],
    'Ignoring edge effects, the uniform field magnitude between ideal plates is |V|/d. Area affects capacitance. The field at a fixed voltage and spacing is independent of area.',
    ['Double the gap at fixed voltage. The field magnitude…', 'halves', 'doubles', 'stays fixed', 0],
    ['What field does 12 V across 3 mm produce?', '4 V/m', '36 V/m', '4000 V/m', 2],
    'Disconnect a charged capacitor. What changes if you then increase the gap?'
  ],
  'linear-algebra/matrix-transformations': [
    'How does a square change area?',
    ['Apply a diagonal stretch to the unit square and record the transformed basis vectors.', 'Change one off-diagonal entry to shear the square. Compare area and orientation.'],
    'For the matrix with rows (a,b) and (c,d), the signed area factor is ad − bc. Its magnitude scales area. A negative sign means reversed orientation. A zero determinant collapses the square.',
    ['Stretch the two axes by 2 and 3. What is the new area of a unit square?', '5', '6', '9', 1],
    ['A map has determinant −2. What happens?', 'Area doubles and orientation reverses', 'Area halves', 'Area is unchanged', 0],
    'Can a transformation preserve area but change every angle of a square?'
  ],
  'linear-algebra/eigenvalues-eigenvectors': [
    'Which directions survive?',
    ['Start with a diagonal matrix with unequal nonzero entries. Compare an axis vector with a diagonal vector.', 'Reverse one stretch and follow the image of its axis.'],
    'An eigenvector is nonzero and satisfies Av = λv. A negative eigenvalue reverses direction along the same line. If Av = 0, the eigenvalue is zero.',
    ['Which is an eigenvector of diag(2,3)?', '(1,1)', '(0,0)', '(1,0)', 2],
    ['If Av = −3v for a nonzero v, the eigenvalue is…', '3', '−3', '0', 1],
    'Can a real two-dimensional rotation have no real eigenvectors?'
  ],
  'linear-algebra/orthogonality-projections': [
    'Where is the closest point?',
    ['Project a vector onto a line through the origin. Draw the residual from the projected point to the vector tip.', 'Rotate the line and compare the residual with the new direction.'],
    'The projection onto a line with nonzero direction u is p = u(v·u)/(u·u). Its residual v − p is perpendicular to u. Moving p along the line adds a positive square to the distance squared.',
    ['Where does (3,4) project onto the x-axis?', '(3,0)', '(0,4)', '(3,4)', 0],
    ['What is the dot product of the residual and the line direction?', '1', 'The distance', '0', 2],
    'Does replacing the direction vector by its negative move the projected point?'
  ],
  'calculo/gradient-directional': [
    'Which way is steepest?',
    ['Pick a point with nonzero gradient. Rotate a unit direction toward the gradient.', 'Compare directions parallel, perpendicular and opposite to the gradient.'],
    'For a differentiable function the directional derivative is ∇f·u for unit u. Its maximum is the gradient length. At a stationary point all directional derivatives vanish.',
    ['Which unit direction gives the largest slope when the gradient is nonzero?', 'Perpendicular', 'Along the gradient', 'Opposite', 1],
    ['For gradient (3,4), the steepest slope is…', '5', '7', '25', 0],
    'How can a horizontal first-order slope coexist with a changing height?'
  ],
  'calculo/vector-fields': [
    'Expansion or rotation?',
    ['Inspect a planar radial field near the origin. Look for outward flow.', 'Switch to a rotational field. Compare the divergence and scalar curl at the same point.'],
    'For a planar field (P,Q), divergence is Pₓ + Qᵧ and scalar curl is Qₓ − Pᵧ. Radial expansion and rotation contribute independently.',
    ['What is the divergence of (x,y)?', '0', '1', '2', 2],
    ['What is the scalar curl of (−y,x)?', '2', '0', '−2', 0],
    'Can a field rotate and expand at the same time?'
  ],
  'physica/projectile': [
    'Which angle wins?',
    ['Launch at 20 m/s from ground level on Earth. Record range and peak height for 30° and 60°.', 'Keep the speed fixed. Compare 45° with your first two trials, then raise the launch point by 10 m.'],
    'For equal launch and landing heights, range is v² sin(2θ)/g. Complementary angles have equal sine factors. At 20 m/s the 30° and 60° shots each travel about 35.3 m. The steeper shot stays aloft longer. With a raised start, the extra time in the air breaks the tie.',
    ['On level ground without drag, which reaches farther at equal speed?', '30°', '60°', 'They tie', 2],
    ['Which angle maximizes the ideal level-ground range?', '45°', '60°', '75°', 0],
    'What if the speed doubles but the angle and launch height of zero stay fixed? Predict the new range before launching.'
  ],
  'physica/newton-second-law': [
    'Two routes to the same acceleration',
    ['Set a nonzero net force. Record force, mass and acceleration.', 'Double the mass at fixed force. Now double the force as well. Compare with the first trial.'],
    'Newton’s second law gives a = Fnet / m. Doubling only mass halves acceleration. Scaling both quantities by the same factor restores it. Zero net force means constant velocity, which may be nonzero.',
    ['What acceleration does 12 N give a 3 kg cart?', '4 m/s²', '9 m/s²', '36 m/s²', 0],
    ['A 4 kg cart accelerates at 3 m/s². What net force acts?', '7 N', '12 N', '1.33 N', 1],
    'Keep the mass fixed. What change in net force would reverse the acceleration while keeping its magnitude?'
  ],
  'physica/energy-conservation': [
    'Where did the height go?',
    ['Release the ball from rest. Sketch the kinetic and potential energy bars near the top and bottom.', 'Choose a height that the ball crosses twice. Compare speed and direction at those two instants.'],
    'On a frictionless track, mgΔh becomes ½mv² for a release from rest. Equal drops give equal speeds even when the directions differ. Multiplying the drop by four doubles the speed.',
    ['Where is the speed greatest after release?', 'Highest point', 'Lowest point', 'Everywhere equally', 1],
    ['If the vertical drop quadruples, the speed from rest is…', 'unchanged', 'four times as large', 'twice as large', 2],
    'Would doubling the mass double the final speed? Show where mass appears on each side of the energy equation.'
  ],
  'physica/coulomb': [
    'A field that cancels',
    ['Place equal positive charges apart. Sketch both field contributions at the midpoint.', 'Reverse the sign of one charge. Compare the directions at the same midpoint.'],
    'Each point charge produces a field of magnitude k|q|/r². The two contributions at the midpoint of equal like charges cancel. With opposite signs they point the same way, from positive to negative.',
    ['At the midpoint of two equal positive charges the net field is…', 'zero', 'toward the left', 'toward the right', 0],
    ['What happens to the field magnitude of one point charge at twice the distance?', 'It doubles', 'It halves', 'It drops to a quarter', 2],
    'If one positive charge grows, should the zero-field point move toward the weaker charge or the stronger one?'
  ],
  'physica/circuit': [
    'Two paths for current',
    ['Build a closed loop with a battery and a resistor. Record the current and voltage.', 'Add an equal resistor in series. Then put the two resistors in parallel across the same battery and compare total current.'],
    'For ideal resistors and a fixed voltage, I = V/R. Two equal resistors give 2R in series and R/2 in parallel. The total parallel current is four times the series current.',
    ['At fixed voltage, doubling resistance makes current…', 'double', 'halve', 'stay the same', 1],
    ['Two 6 Ω resistors in parallel have equivalent resistance…', '3 Ω', '6 Ω', '12 Ω', 0],
    'In the parallel arrangement, remove one branch. Predict the change in battery current and in the remaining branch current.'
  ],
  'geoproof/pythagorean-theorem': [
    'One unit away from a right angle',
    ['Set the sides to 3, 4 and 5. Compare the largest square with the two smaller squares together.', 'Use 300, 400 and 499. Repeat for 500 and 501. Record the sign each time, even when the diagram barely changes.'],
    'For longest side c, a² + b² − c² is positive for acute, zero for right and negative for obtuse triangles. Here the differences are 999, 0 and −1001. Rounding the angle first can hide the distinction.',
    ['Which is the hypotenuse for right-triangle legs 6 and 8?', '7', '10', '14', 1],
    ['A triangle has sides 5, 12, 14. Its largest angle is…', 'acute', 'right', 'obtuse', 2],
    'How would multiplying every side by 10 affect the squared difference and its sign?'
  ],
  'geoproof/aa-similarity': [
    'Same angles, different areas',
    ['Match the corresponding vertices by angle. Record three corresponding pairs of lengths.', 'Change the scale. Divide each new length by its partner. Use a base and its height to predict the area ratio.'],
    'Two equal angle pairs force the third pair to match. All corresponding lengths scale by the same factor k. A base and its altitude each scale by k, so area scales by k².',
    ['With two pairs of equal angles, the triangles must be…', 'congruent', 'right', 'similar', 2],
    ['A similar triangle has three times the perimeter. Its area is…', 'three times as large', 'nine times as large', 'unchanged', 1],
    'Can two similar triangles have the same area and different perimeters? Explain using the scale factor.'
  ],
  'geoproof/law-of-cosines': [
    'Find the missing cosine',
    ['Choose an acute included angle C. Compare c² with a² + b².', 'Try a right angle and an obtuse angle. Record how the sign of the difference changes.'],
    'The relation c² = a² + b² − 2ab cos C explains all three cases. The cosine is positive below 90° and negative above it. Substituting a = b = 1 gives a chord identity, c² = 2 − 2 cos C = 4 sin²(C/2).',
    ['Which angle makes the cosine term vanish in a triangle?', '60°', '90°', '120°', 1],
    ['In a unit isosceles triangle with included angle 60°, what is c²?', '1', '2', '3', 0],
    'Set a = b on paper. Use the altitude from C to express c through sin(C/2) and derive the cosine double-angle identity.'
  ],
  'calculo/derivative-tangent': [
    'When does a secant become a tangent?',
    ['Choose x² and set the contact point near x = 1. Compare a nearby secant with the tangent.', 'Repeat near x = −1. Record the two heights and the two slopes.'],
    'For f(x) = x² the difference quotient simplifies to 2x + h for h ≠ 0. Its limit is 2x. At ±1 the heights agree but the slopes have opposite signs.',
    ['For x² at x = 1 the tangent slope is…', '0', '1', '2', 2],
    ['For x² at x = −2 the tangent slope is…', '−4', '−2', '4', 0],
    'Which two points on the parabola have tangents with slopes 6 and −6?'
  ],
  'calculo/accumulation-ftc': [
    'Height becomes slope',
    ['Select sin x. Compare the accumulated area as the moving endpoint passes through 0.', 'Find a place where the original graph is below the axis. Record whether the accumulation graph rises or falls there.'],
    'If A(x) is the integral of a continuous f from a fixed base to x, then A′(x) = f(x). A negative integrand makes the total decrease. The total can still be positive.',
    ['Where f is positive, A is…', 'increasing', 'always positive', 'decreasing', 0],
    ['If f(2) = −3 and f is continuous, what is A′(2)?', '3', '−3', '0', 1],
    'Move the lower limit on paper. Does that change the derivative of the accumulation function?'
  ],
  'calculo/optimization': [
    'The sign change test',
    ['Choose x³ − 3x. Locate both horizontal tangents and estimate their x-coordinates.', 'Read the slope sign on either side of each candidate. Classify both points, then compare the values at x = −3 and x = 3.'],
    'The derivative 3(x² − 1) changes from positive to negative at −1 and negative to positive at 1. These are a local maximum and minimum. On a closed interval the endpoints also compete. For x³ alone, zero slope at 0 gives no extremum.',
    ['A slope change from positive to negative signals a local…', 'minimum', 'maximum', 'vertical asymptote', 1],
    ['For x³ − 3x, which point gives the largest value on [−3, 3]?', '−1', '1', '3', 2],
    'What if the interval shrinks to [−1.5, 1.5]? Compare the endpoint values to the interior candidates again.'
  ],
  'calculo/taylor-series': [
    'How local is a polynomial?',
    ['Choose eˣ centered at 0. Compare degrees one and two close to the origin.', 'Inspect the same polynomials farther away. Then try sin x near 0 and compare degrees one and two.'],
    'At 0 the quadratic for eˣ is 1 + x + x²/2. For sin x the second derivative vanishes at 0, so its degree-two Taylor polynomial is still x. An extra degree need not change the approximation.',
    ['The constant term of the Maclaurin polynomial for eˣ is…', '1', '0', '2', 0],
    ['Which degree first adds a term after x for sin x at 0?', '2', '3', '4', 1],
    'What if the function is 1/(1−x)? Compare increasing degree at x = 0.5 with x = 1.5.'
  ]
};
