| Matrix | Truth | Old tolerance rank | New numerical rank | σ_max | σ_min | κ | Level |
|---|---|---|---|---|---|---|---|
| [[1e12, 0], [0, 1]] | rank 2, κ = 1e12 | 1 | 2 | 1 × 10¹² | 1 | 1 × 10¹² | severe |
| [[1, 0], [0, 1e-8]] | rank 2, κ = 1e8 | 2 | 2 | 1 | 1 × 10⁻⁸ | 1 × 10⁸ | severe |
| [[1e-12, 0], [0, 1e-12]] | rank 2, κ = 1 (a scaled identity) | 0 | 2 | 1 × 10⁻¹² | 1 × 10⁻¹² | 1 | well |
| 10^-12 × [[1, 2], [3, 4]] | rank 2, κ ≈ 14.9 (same as unscaled) | 0 | 2 | 5.46 × 10⁻¹² | 3.66 × 10⁻¹³ | 14.9 | moderate |
| 10^12 × [[1, 2], [3, 4]] | rank 2, κ ≈ 14.9 | 2 | 2 | 5.46 × 10¹² | 3.66 × 10¹¹ | 14.9 | moderate |
| mixed: [[1e8, 1], [1, 1e-8]] | singular: det = 1 − 1 = 0 (as decimals the product 1e8 · 1e-8 rounds to 1) | 1 | 1 | 1 × 10⁸ | 0 | ∞ | singular |
| mixed: [[1e6, 2], [3, 1e-6]] | det = 1 − 6 = −5, κ ≈ 2e11 | 1 | 2 | 1 × 10⁶ | 5 × 10⁻⁶ | 2 × 10¹¹ | severe |
| nearly dependent rows [[1, 2], [1, 2 + 1e-9]] | rank 2 (det = 1e-9 as typed), κ ≈ 2.5e10 | 2 | 2 | 3.16 | 3.16 × 10⁻¹⁰ | 1 × 10¹⁰ | severe |
| nearly dependent rows [[1, 2], [1, 2 + 1e-15]] | det = 1e-15 is below double rounding of 2 | 1 | 1 | 3.16 | 3.14 × 10⁻¹⁶ | 1.01 × 10¹⁶ | singular |
| exactly singular [[1, 2], [2, 4]] | rank 1 | 1 | 1 | 5 | 0 | ∞ | singular |
| approximately singular [[cos 30°, 1/2], [√3, 1]] | rank 1 in exact arithmetic (row 2 = 2 × row 1) | 1 | 1 | 2.24 | 4.97 × 10⁻¹⁷ | 4.5 × 10¹⁶ | singular |
| Hilbert 5 × 5 (as decimals) | rank 5, κ ≈ 4.8e5 | 5 | 5 | 1.57 | 3.29 × 10⁻⁶ | 477000 | ill |
| Hilbert 8 × 8 (as decimals) | rank 8, κ ≈ 1.5e10 | 8 | 8 | 1.7 | 1.11 × 10⁻¹⁰ | 1.53 × 10¹⁰ | severe |
exact ["1e12","0","0","1"]: rank 2, det 1000000000000
exact ["1","0","0","1/100000000"]: rank 2, det 1/100000000
exact ["1/1000000000000","0","0","1/1000000000000"]: rank 2, det 1/1000000000000000000000000
exact ["1","2","1","2000000001/1000000000"]: rank 2, det 1/1000000000
rref of 10^-12 × A matches rref of A: largest difference 1.4e-14
rref of 10^12 × A matches rref of A: largest difference 7.1e-15
rref of 10^15 × A matches rref of A: largest difference 3.6e-15
