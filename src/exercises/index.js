// The exercise list shown on the home page. Each entry loads its own small module.
export const EXERCISES = [
  { id: 'split-squat-upright', name: 'Bulgarian split squat', style: 'Upright (more quads)', load: () => import('./split-squat-upright/exercise.js') },
  { id: 'split-squat-lean', name: 'Bulgarian split squat', style: 'Forward lean (more glutes)', load: () => import('./split-squat-lean/exercise.js') },
  { id: 'single-leg-rdl', name: 'Single-leg RDL', style: 'Dumbbell, left leg standing', load: () => import('./single-leg-rdl/exercise.js') },
  { id: 'pogo-hops', name: 'Pogo hops', style: 'Hands on hips, low effort', load: () => import('./pogo-hops/exercise.js') },
  { id: 'seated-calf-raise', name: 'Seated calf raise', style: 'Barbell on the knees', load: () => import('./seated-calf-raise/exercise.js') },
  { id: 'standing-calf-raise', name: 'Standing calf raise', style: 'Single leg, dumbbell', load: () => import('./standing-calf-raise/exercise.js') },
  { id: 'romanian-deadlift', name: 'Romanian deadlift', style: 'Barbell, both legs', load: () => import('./romanian-deadlift/exercise.js') },
  { id: 'trap-bar-deadlift', name: 'Trap bar deadlift', style: 'Low handles', load: () => import('./trap-bar-deadlift/exercise.js') },
  { id: 'lat-pulldown', name: 'Lat pulldown', style: 'Wide overhand grip', load: () => import('./lat-pulldown/exercise.js') },
  { id: 'pull-up', name: 'Pull-up', style: 'Overhand grip', load: () => import('./pull-up/exercise.js') },
  { id: 'seated-cable-row', name: 'Close-grip seated cable row', style: 'Neutral grip', load: () => import('./seated-cable-row/exercise.js') },
  { id: 'triceps-pushdown-bar', name: 'Triceps pushdown', style: 'Straight bar', load: () => import('./triceps-pushdown-bar/exercise.js') },
  { id: 'triceps-pushdown-rope', name: 'Triceps pushdown', style: 'Rope', load: () => import('./triceps-pushdown-rope/exercise.js') },
  { id: 'cable-chest-fly', name: 'Standing cable chest fly', style: 'Split stance', load: () => import('./cable-chest-fly/exercise.js') },
  { id: 'face-pull', name: 'Face pull', style: 'Rope, low pulley', load: () => import('./face-pull/exercise.js') },
];
