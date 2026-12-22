# Measured hand data (for the bar grip)

Source: DexYCB (Chao et al., CVPR 2021), real people grasping and lifting YCB objects, filmed by 8 calibrated
cameras, hand joints from a MANO fit. Per-frame export from github.com/szhang-stat/dexYCB_dataloader
(`dexYCB_dataset/left/<subject>/<sequence>/meta/NNNN.pkl`, left hands only).

Steps (Python, run from this folder with `python3 -I`):
1. `scan.py <dexYCB_dataset dir> . last.json`: the last frame of each of the 499 grasps (object lifted and held).
   `safepkl.py` loads the pickles with only numpy arrays allowed.
2. `angles.py last.json rows.json`: each grasp in a hand frame (u wrist to middle knuckle, a across the
   knuckles, v out of the palm) with finger and thumb joint angles.
3. `fit_palm_cylinder.py rows.json fit.json`: fits a cylinder to the finger joints AND the knuckle pads
   (skin offsets 14 / 8.5 / 7.5 / 6.5 mm), so only whole-hand wraps with the palm on the object fit well.
   Sanity check: the drill handle comes out 36-41 mm, the banana 27-41 mm.
4. Picked by hand from the good fits (rms < 4 mm): diameter 26-34 mm, all four fingers wrapped, thumb tip
   reaching the index finger line: 040_large_marker, 019_pitcher_base x2, 035_power_drill, 040_large_marker.
   They are in `src/core/hand-ref.js`.

Then `node tools/solve-hand-grip.mjs` fits them round the bars and writes `src/core/hand-grip-data.js`.

`build_body.py` is the MakeHuman build script with the hand fix (finger joints 25.8 mm lower, thumb skin weights),
for `src/core/body_c.js`. Needs the MakeHuman repo data (github.com/makehumancommunity/makehuman: data/3dobjs, rigs, targets/{macrodetails,eyebrows,mouth,eyes}) in MH_DATA and the CFG from the source bundle's BUILD_COMMAND.txt: `MH_DATA=... CFG=... python3 build_body.py src/core/body_c.js`.
