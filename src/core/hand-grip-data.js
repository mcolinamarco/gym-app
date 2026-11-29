// Written by tools/solve-hand-grip.mjs: the measured grasp fitted round each bar (see that file).
// grasp: index in hand-ref.js GRASPS; k: closing factor per finger (1 = as measured); turn: thumb turn at its base;
// bar: centre and axis in the left hand bone's space (metres; mirror x for the right hand).
export const HAND_GRIPS = {
 "bar28": {
  "grasp": 3,
  "r": 0.014,
  "k": {
   "1": 1,
   "2": 0.899,
   "3": 0.842,
   "4": 0.877,
   "5": 1.079
  },
  "turn": [
   [
    -0.4794,
    0.8776,
    0
   ],
   0.347
  ],
  "bar": {
   "c": [
    0.01001,
    -0.09786,
    0.0731
   ],
   "ax": [
    0.24119,
    -0.27774,
    -0.92989
   ]
  },
  "gapsMm": {
   "f22": -0.1,
   "f21": 2.5,
   "f31": 5,
   "f23": -0.3,
   "hand": 0.6,
   "f32": 0.3,
   "f33": -0.3,
   "f42": 4.9,
   "f41": 11.9,
   "f43": -0.3,
   "f52": 11,
   "f51": 14.8,
   "f53": -0.3,
   "f12": 0.2,
   "f13": -0.3,
   "f11": 21.1
  },
  "tipToIndexMm": 50.2
 },
 "handle29": {
  "grasp": 3,
  "r": 0.0145,
  "k": {
   "1": 1,
   "2": 0.88,
   "3": 0.825,
   "4": 0.854,
   "5": 1.055
  },
  "turn": [
   [
    -0.4794,
    0.8776,
    0
   ],
   0.3599
  ],
  "bar": {
   "c": [
    0.00963,
    -0.09819,
    0.0731
   ],
   "ax": [
    0.24119,
    -0.27774,
    -0.92989
   ]
  },
  "gapsMm": {
   "f22": 0,
   "f21": 2.5,
   "f31": 5,
   "f23": -0.3,
   "hand": 0.6,
   "f32": 0.4,
   "f33": -0.3,
   "f42": 5.4,
   "f41": 12,
   "f43": -0.3,
   "f52": 11.1,
   "f51": 14.7,
   "f53": -0.3,
   "f12": 0.2,
   "f13": -0.3,
   "f11": 20.9
  },
  "tipToIndexMm": 51.6
 }
};
