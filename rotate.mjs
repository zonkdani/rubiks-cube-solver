// Whole-cube rotations, for solving the same cube in every orientation.
//
// A rotation is a 3x3 signed permutation matrix (determinant +1); there
// are 24. Each facelet (face, row, col) has 3-D coordinates (x right,
// y up, z out of the front face), derived from the task's net: F sits at
// the bottom of U's picture and at the top of D's, and B is seen from
// outside, so its picture is mirrored left-to-right. Rotating the
// coordinates gives a permutation of the 54 facelets; the rotated cube's
// facelet string parses with the cube model, and a solution of it maps
// back move by move through the inverse face map (conjugation:
// R^-1 move_f R = move_{R^-1(f)}, same power, same order).

import { FACES } from './cube.mjs';

/** (x, y, z) of facelet (face, row, col), rows and cols 0..2. */
function faceletXYZ(face, r, c) {
  switch (face) {
    case 'U': return [c - 1, 1, r - 1];
    case 'D': return [c - 1, -1, 1 - r];
    case 'F': return [c - 1, 1 - r, 1];
    case 'B': return [1 - c, 1 - r, -1];
    case 'R': return [1, 1 - r, 1 - c];
    case 'L': return [-1, 1 - r, c - 1];
    default: throw new Error('bad face ' + face);
  }
}

/** The 54 facelet positions in the kit's facelet-string order. */
const POSITIONS = [];
for (let f = 0; f < 6; f++) for (let n = 0; n < 9; n++) POSITIONS.push([FACES[f], (n / 3) | 0, n % 3]);
const FACE_NORMAL = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0] };
// A facelet is its 3-D position plus its outward normal: three facelets
// share a corner position, two an edge position, so the position alone
// does not identify one.
const FACELET_KEY = new Map();
for (let p = 0; p < 54; p++) {
  const [face, r, c] = POSITIONS[p];
  FACELET_KEY.set(faceletXYZ(face, r, c).join(',') + '|' + FACE_NORMAL[face].join(','), p);
}

/** The 24 rotation matrices, as rows: new = M * old. */
function rotationMatrices() {
  const out = [];
  // Images of the x, y, z axes: pick x' (6 ways), y' (4 ways left), z' fixed by the cross product.
  const axes = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const x of axes) {
    for (const y of axes) {
      if (dot(x, y) !== 0) continue;
      const z = cross(x, y);
      out.push([x, y, z]);
    }
  }
  return out;
}

const NORMAL_FACE = new Map(Object.entries(FACE_NORMAL).map(([k, v]) => [v.join(','), k]));

/** All 24 rotations: {perm, faceMap, faceMapInv}. perm[p] is where facelet p goes. */
export function rotations() {
  return rotationMatrices().map((M) => {
    const apply = ([x, y, z]) => [
      M[0][0] * x + M[0][1] * y + M[0][2] * z,
      M[1][0] * x + M[1][1] * y + M[1][2] * z,
      M[2][0] * x + M[2][1] * y + M[2][2] * z,
    ];
    const perm = new Array(54);
    for (let p = 0; p < 54; p++) {
      const [face, r, c] = POSITIONS[p];
      const to = FACELET_KEY.get(apply(faceletXYZ(face, r, c)).join(',') + '|' + apply(FACE_NORMAL[face]).join(','));
      perm[p] = to;
    }
    // faceMap[f]: the face the normal of f is sent to.
    const faceMap = new Array(6);
    for (let f = 0; f < 6; f++) faceMap[f] = FACES.indexOf(NORMAL_FACE.get(apply(FACE_NORMAL[FACES[f]]).join(',')));
    const faceMapInv = new Array(6);
    for (let f = 0; f < 6; f++) faceMapInv[faceMap[f]] = f;
    return { perm, faceMap, faceMapInv };
  });
}

/** The facelet string of the cube rotated by `rot` (perm[p] is where facelet p goes). */
export function rotateFacelets(s, rot) {
  const out = new Array(54);
  for (let p = 0; p < 54; p++) out[rot.perm[p]] = s[p];
  return out.join('');
}

/** Map solution moves of the rotated cube back to the original cube's frame. */
export function mapMovesBack(moves, rot) {
  return moves.map((m) => rot.faceMapInv[(m / 3) | 0] * 3 + (m % 3));
}
