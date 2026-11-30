// Entry: solve every cube of the set, as short as the node budget allows.
//
// One program answers 10 scrambled cubes in a single run of at most 60
// seconds, deterministic: the search is budgeted by nodes counted, never
// by the clock, so two executions write the same bytes. Method: Kociemba's
// two-phase algorithm (my own implementation in twophase.mjs), run in all
// 24 whole-cube orientations and on the inverse cube, keeping the shortest
// solution found; a first solution of at most 22 moves is found before
// any budgeted search, so every instance is always answered.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables } from './twophase.mjs';
import { solveCube } from './driver.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Nodes spent per oriented run (forward and inverse alike). */
const NODES_PER_RUN = 1000000;

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const { moves } = solveCube(cube, { nodes: NODES_PER_RUN, inverse: true });
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
