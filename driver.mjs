// Driver: solve one cube in several orientations (and inverted), keep the
// shortest solution. A whole-cube rotation R acts on a state by
// conjugation: the oriented state is R C R^-1, and a solution S' of it
// maps back to R^-1 S' R, which sends each move's face f to faceMap[f]
// (verified: conjugating a move by the rotation state sends its face
// through the rotation's inverse face map, and conjugating back uses
// faceMap). The inverse cube solves the same problem from the other
// side: a solution of C^-1, reversed with each move inverted, solves C.
// Every run is node-budgeted, never clocked, so the output is
// deterministic.

import { Cube } from './cube.mjs';
import { rotations, rotateFacelets } from './rotate.mjs';
import { solve } from './twophase.mjs';

const SOLVED = new Cube().toFacelets();
const ROTS = rotations();
const RSTATES = ROTS.map((r) => ({ r, S: Cube.fromFaceletsUncentered(rotateFacelets(SOLVED, r)) }));

const mul = (A, B) => A.clone().cornerMultiply(B).edgeMultiply(B);
const invMove = (m) => ((m / 3) | 0) * 3 + (m % 3 === 1 ? 1 : 2 - (m % 3));

/**
 * Best solution found for `cube` over the chosen orientations and the
 * inverse, each run node-budgeted. `oris` indexes into the 24 rotations
 * (default all). Returns {moves, nodes}.
 */
export function solveCube(cube, { nodes = 1000000, oris = null, inverse = true, maxLength = 22 } = {}) {
  const list = oris ?? RSTATES.map((_, i) => i);
  let best = null;
  let bestLen = maxLength + 1;
  let spent = 0;
  const consider = (moves) => {
    if (moves && moves.length < bestLen) {
      best = moves;
      bestLen = moves.length;
    }
  };
  // A guaranteed solution first (the house baseline's own rule: the
  // first solution of at most 22 moves), so the entry always answers.
  const first = solve(cube, { maxLength, first: true });
  spent += first.nodes;
  consider(first.moves);
  for (const oi of list) {
    const { r, S } = RSTATES[oi];
    const Sinv = S.inverse();
    const oriented = mul(mul(S, cube), Sinv);
    const r1 = solve(oriented, { maxLength: bestLen - 1 < maxLength ? bestLen - 1 : maxLength, nodes });
    spent += r1.nodes;
    if (r1.moves) consider(r1.moves.map((m) => r.faceMap[(m / 3) | 0] * 3 + (m % 3)));
    if (inverse) {
      const r2 = solve(oriented.inverse(), { maxLength: bestLen - 1 < maxLength ? bestLen - 1 : maxLength, nodes });
      spent += r2.nodes;
      if (r2.moves) {
        const back = r2.moves.slice().reverse().map(invMove).map((m) => r.faceMap[(m / 3) | 0] * 3 + (m % 3));
        consider(back);
      }
    }
    if (bestLen <= 14) break; // at par already; cannot do much better
  }
  return { moves: best, nodes: spent };
}
