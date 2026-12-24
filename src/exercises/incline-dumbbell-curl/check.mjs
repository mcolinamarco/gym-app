// The dumbbells stay clear of floor, bench and each other; the body stays out of every drawn part of the bench.
import { extra as dumbbells } from '../../../tools/dumbbells.mjs';
import { extra as solid } from '../../../tools/solid-parts.mjs';
export const extra = (rig, inst, P) => [...dumbbells(rig, inst), ...solid(rig, inst, P)];
