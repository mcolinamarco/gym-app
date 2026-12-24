// Muscle lines for the female body, in the format of core/strokes.js. Same muscles as the male's, placed on her own
// landmarks and fewer of them: no chest border (under the top), one abdominal band showing between top and shorts, one line per border on the legs.
const PI = Math.PI, L = (b, t, th) => ['L', b, t, th];
// the male's trunk heights -> hers, joint by joint (hip, spine, chest, shoulder, neck, head)
const M = [.9, .998, 1.093, 1.2225, 1.475, 1.582, 1.683], F = [.80, .894, .979, 1.134, 1.356, 1.444, 1.555];
const T = (x, y, s = 'f') => { let k = 0; while (k < M.length - 2 && y > M[k + 1]) k++; return ['T', x * .83, F[k] + (y - M[k]) * (F[k + 1] - F[k]) / (M[k + 1] - M[k]), s]; }, O = (x, y, s = 'f') => ['T', x, y, s];
const LIST = [
  { a: [O(0, 1.138), O(0, 1.09), O(0, 1.0)], once: true },                          // linea alba
  { a: [O(.004, 1.092), O(.022, 1.083), O(.045, 1.084), O(.068, 1.097)] },          // the band just above the navel
  { a: [O(.075, 1.138), O(.075, 1.10), O(.064, 1.04), O(.046, .99)] },               // outer edge of the abdominals
  { a: [O(.115, 1.138), O(.113, 1.10), O(.105, 1.04)] },                             // external oblique
  { a: [T(.02, 1.565), T(.045, 1.558), T(.07, 1.556)] },                           // collarbone
  { a: [T(.022, 1.57), T(.045, 1.6), T(.058, 1.645)] },                             // front of the neck
  { a: [T(.135, 1.548), T(.165, 1.49), L('upperarm', .3, .35), L('upperarm', .45, .8)] },   // front of the deltoid
  { a: [O(.026, 1.190), O(.05, 1.174), O(.078, 1.171), O(.108, 1.190)] },           // lower edge of the bust, a fold in the top
  { a: [O(0, 1.135, 'b'), O(0, 1.07, 'b'), O(0, 1.0, 'b')], once: true },           // spine
  { a: [O(.054, 1.135, 'b'), O(.052, 1.07, 'b'), O(.042, 1.0, 'b')] },              // erectors
  { a: [L('thigh', .42, .53), L('thigh', .5, .45), L('thigh', .86, .3)] },          // rectus femoris, outer
  { a: [L('thigh', .42, -.3), L('thigh', .6, -.42), L('thigh', .84, -.35)] },        // rectus femoris, inner
  { a: [L('thigh', .66, -1.05), L('thigh', .85, -1.0), L('thigh', .95, -.6)] },     // vastus medialis
  { a: [L('thigh', .42, 1.75), L('thigh', .6, 1.7), L('thigh', .92, 1.55)] },       // iliotibial band
  { a: [L('thigh', .42, PI), L('thigh', .6, PI + .05), L('thigh', .86, PI - .25)] }, // between the hamstrings
  { a: [L('thigh', .42, 2.2), L('thigh', .55, 2.25), L('thigh', .88, 2.35)] }, { a: [L('thigh', .42, -2.3), L('thigh', .5, -2.3), L('thigh', .86, -2.15)] },
  { a: [L('shin', .1, .22), L('shin', .5, .15), L('shin', .86, .05)] },             // shin bone
  { a: [L('shin', .06, -1.95), L('shin', .3, -2.0), L('shin', .56, -2.6)] }, { a: [L('shin', .06, 1.95), L('shin', .3, 2.0), L('shin', .5, 2.6)] }, { a: [L('shin', .08, PI), L('shin', .32, PI)] },   // calf
  { a: [L('upperarm', .08, .9), L('upperarm', .43, 1.3), L('upperarm', .12, 2.4)] },   // deltoid
  { a: [L('upperarm', .48, 1.6), L('upperarm', .86, 1.5)] }, { a: [L('upperarm', .4, -1.6), L('upperarm', .86, -1.5)] },
  { a: [L('upperarm', .32, 2.6), L('upperarm', .5, 2.75), L('upperarm', .7, 2.9)] },   // triceps
  { a: [L('forearm', .05, .9), L('forearm', .5, .6)] },
];
// heights above were set on the 170 cm version
const K = 1.676 / 1.70;
export const STROKES_F = LIST.map(l => ({ ...l, a: l.a.map(q => q[0] === 'T' ? ['T', q[1] * K, q[2] * K, q[3]] : q) }));
