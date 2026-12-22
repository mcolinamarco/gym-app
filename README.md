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
  fingers through the palm, thumb pad toward the handle, grip contact, kinks in the movement).
- `tools/review.mjs` draws evenly lit close-ups of the body, arms and hands. Look at them before showing anyone:
  the page's dark style hides faults.

## Body, hands and arms

- `tools/body/build_body.py` builds `body_c.js` from the MakeHuman base mesh (CC0). It needs the MakeHuman data folder in
  `MH_DATA` and the body settings in `CFG` (`mh/BUILD_COMMAND.txt` in the project's source zip).
- The shoulder: `rig.js` hangs each arm from a collarbone that lifts and draws back as the arm is raised, by itself
  (exercises still pose the arm relative to the chest). `tools/shoulders.mjs` checks that the shoulder has no dent.
- `tools/solve-grip.mjs` closes the hand round each handle size (`grip-data.js`); `tools/solve-open-hands.mjs` lays the
  open hand on the hip and the wall (`hand-rest-data.js`).
- `tools/fit-body.mjs <earlier checkout> <exercise>` makes each `table.js`: legs and trunk from the earlier, video-measured
  version, arms solved as real joints (`src/core/anatomy.js`). What each hand holds is in `tools/fit-settings.mjs`.
  The tables here were made from commit 71de3a3, which also has the older per-exercise solvers.
- `tools/check-earlier.mjs <checkout> <exercise>` runs the arm and hand checks on an earlier version.
- `tools/build-preview.mjs <folder>` builds a review page with every exercise and hand close-ups.

## Checks

```
npm install
npm run check                 # all exercises
npm run check -- pogo-hops    # one exercise
```

## Run locally

```
npm run serve     # then open http://localhost:5173
```
