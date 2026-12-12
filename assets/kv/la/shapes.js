// Shapes in the input plane, shared by Linearia's 2 × 2 explorers (the same letter F as the matrix transformation
// explorer: no symmetry, so reflections and rotations are visible; exact area 39/20).
export const F_SHAPE = [[0, 0], [0.5, 0], [0.5, 0.9], [1.1, 0.9], [1.1, 1.4], [0.5, 1.4], [0.5, 1.9], [1.4, 1.9], [1.4, 2.4], [0, 2.4]];
export const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];
export const CIRCLE = Array.from({ length: 97 }, (_, i) => [Math.cos((i / 96) * 2 * Math.PI), Math.sin((i / 96) * 2 * Math.PI)]);
export const apply = (M, p) => [M[0][0] * p[0] + M[0][1] * p[1], M[1][0] * p[0] + M[1][1] * p[1]];
export const lerpI = (M, t) => [[1 - t + t * M[0][0], t * M[0][1]], [t * M[1][0], 1 - t + t * M[1][1]]];   // (1 − t)I + tM
export const mul2 = (A, B) => [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];
