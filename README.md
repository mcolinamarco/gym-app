# Gym App

Interactive 3D exercise animations for runners (stress-fracture prevention).

Open `index.html` to pick an exercise. Each exercise plays on `exercise.html?ex=<id>`.
No build step: it is a static site.

## Layout

- `src/core/` is shared by every exercise, so a change here applies to all of them:
  - `body_c.js` the body model (MakeHuman CC0, "Option C"), `rig.js` skeleton, posing and muscle masks,
    `view.js` renderer (toon fill, outlines, muscle shading), `strokes.js` anatomical lines,
    `props.js` dumbbell and bench, `props-barbell.js` barbell, floor plate and taller bench, `props-trapbar.js` trap bar with plates,
    `motion.js` tempo and keyframe sampling, `player.js` the page controls and animation loop.
- `src/exercises/<id>/` holds one exercise each: `exercise.js` (name, muscle weights, tempo, props, camera)
  and `table.js` (keyframes measured from the coach video).
- `src/exercises/index.js` is the list shown on the home page.
- `vendor/three/` is three.js 0.160.0, served from the site so it doesn't depend on a CDN.
- `tools/check.mjs` re-checks every exercise using the exact poses the app shows:
  self-clipping, props, floor, balance, and arms and hands (`tools/hands.mjs`: joint ranges, elbows that only hinge,
  legs that turn or bend sideways (`tools/legs.mjs`), legs sinking into the trunk (`tools/leg-trunk.mjs`), fingers through the palm, thumb pad toward the handle, grip contact, kinks in the movement).
- `tools/review.mjs` draws evenly lit close-ups of the body, arms and hands. Look at them before showing anyone:
  the page's dark style hides faults.

## Body, hands and arms

- `tools/body/build_body.py` builds `body_c.js` from the MakeHuman base mesh (CC0). It needs the MakeHuman data folder in
  `MH_DATA` and the body settings in `CFG` (`mh/BUILD_COMMAND.txt` in the project's source zip).
- The shoulder: `rig.js` hangs each arm from a collarbone that lifts and draws back as the arm is raised, by itself
  (exercises still pose the arm relative to the chest). `tools/shoulders.mjs` checks that the shoulder has no dent.
  With the arm above 95 degrees `shoulder-smooth.js` relaxes the skin round the joint, which would otherwise fold. An exercise that
  reaches straight ahead (press lockout, row, fly) should start it lower: `prepareRig: rig => rig.smooth.from(45, 80)`.
- `tools/body/fit-arms.mjs <body from build_body.py> <output>` then corrects the arm and hand proportions from published measurements;
  `tools/body/measure.mjs` prints the body next to those measurements. Run it after any change to the body.
- `tools/build-body-compare.mjs` builds a review page that switches between two versions of the body.
- `tools/solve-grip.mjs` closes the hand round each handle size (`grip-data.js`); `tools/solve-open-hands.mjs` lays the
  open hand on the hip and the wall (`hand-rest-data.js`).
- `tools/fit-body.mjs <earlier checkout> <exercise>` makes each `table.js`: legs and trunk from the earlier, video-measured
  version, arms solved as real joints (`src/core/anatomy.js`). What each hand holds is in `tools/fit-settings.mjs`.
  The tables here were made from commit 71de3a3, which also has the older per-exercise solvers.
- `tools/check-earlier.mjs <checkout> <exercise>` runs the arm and hand checks on an earlier version.
- `tools/build-preview.mjs <folder>` builds a review page with every exercise and hand close-ups.
- `tools/build-grid.mjs <folder> [ids to leave out]` builds a desktop review page with eight exercises moving at once.

## Adding an exercise

`create()` returns `placed`, `table`, `poseAt(t)` and `update(t)` like the others, plus `supports()`, `loads()` and `handles(side)`,
described at the top of `tools/contact.mjs`. From those the check tests, in every pose, that nothing sinks into a support, that
the hands stay on their handles, and that the body is in balance: standing, seated, lying on a bench, in a push-up, hanging
from a bar, or pulled by a cable. It treats each pose as still, so it can't judge speed or effort.

- Handle sizes with a solved grip: `bar28` (barbell, straight or lat bar, rope), `handle29`, `db32` (dumbbell, cable handle, pull-up bar).
- Pressing: import `src/core/press-grip.js` for `bar28press` and `db32press`, where the handle rests in the palm over the forearm.
- Shading: besides `delt` and `trap` there are `deltf`, `delts`, `deltr` (front, side, rear shoulder), `midback` (rhomboids, middle trapezius)
  and `pecu` (upper chest).
- Hands flat on the floor under load: return `palmsLoaded: true`, which allows the wrist to bend back 95 degrees and turn 16.
- `tools/solve-supported-pulls.mjs` makes the machine row, the chest-supported dumbbell row and the assisted pull-up from measured angles:
  a pad laid against the body, and a lever, a riding knee pad or free dumbbells for the hands.
- Anything special to one exercise goes in `src/exercises/<id>/check.mjs` (`export const extra = (rig, inst, P, t) => [[fault, value]]`).

- `tools/fit-bench-curls.mjs` makes the incline and concentration curl tables; `tools/standing/run.mjs <id>` makes the EZ-bar curl,
  barbell shrug and upright row, like the other standing lifts (settings in `tools/standing/lifts.mjs`).
- `tools/solve-legs-more.mjs` makes the calf raise machine, the bodyweight squat and the Nordic curl. `tools/fit-machine.mjs` also does a calf raise
  on the leg press when measured.js has `calf` (heel angle, knee bend) instead of `press`.

- `tools/standing/run.mjs <id>` also makes the Pendlay row, good morning, rack pull and reverse curl. The push press and the barbell lunge go
  up and down differently, so `tools/standing/push-press.mjs` and `barbell-lunge.mjs` make tables evenly spaced in time (`table.seconds`),
  which `standingLift` plays with `phases` instead of `tempo`. The kink check skips exercises without a tempo.

## Checks

```
npm install
npm run check                 # all exercises
npm run check -- pogo-hops    # one exercise
npm run test:checks           # tests of the contact and balance rule itself
```

## Run locally

```
npm run serve     # then open http://localhost:5173
```
- `tools/solve-pullover.mjs`, `tools/solve-inverted-row.mjs` and `tools/solve-woodchop.mjs` make those three tables from measured angles;
  `tools/fit-dumbbell.mjs dumbbell-front-raise` makes the front raise.
