// What the low-rank page reports about A_k, the best rank-k approximation (Milestone 2D): pure arithmetic, no page code,
// so the independent cross-check can test exactly what the page shows.
// S: the singular values, largest first. direct: ‖A − A_k‖_F computed from A − A_k itself (the check on the formula).
// Eckart–Young–Mirsky: ‖A − A_k‖₂ = σ_{k+1} and ‖A − A_k‖_F = √(σ_{k+1}² + …), and no matrix of rank ≤ k is closer.
// store: k(m + n + 1) numbers (k columns of U, k of V and k singular values) against mn for A itself: a count of
// numbers, never a file size.
export function errorFacts(S, k, m, n, direct) {
  const tot = S.reduce((s, x) => s + x * x, 0), left = S.slice(k).reduce((s, x) => s + x * x, 0);
  return { e2: S[k] || 0, ef: Math.sqrt(left), rel: tot ? Math.sqrt(left / tot) : 0, energy: tot ? 1 - left / tot : 1, direct, store: k * (m + n + 1), full: m * n, normF: Math.sqrt(tot) };
}
