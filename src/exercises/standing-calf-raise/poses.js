// Standing single-leg calf raise (left leg standing). Angles in radians, sagittal plane, see the solver for sources.
// trunk: forward pitch of the pelvis/torso; sigma: shin tilt (knee ahead of ankle); knee: stance knee flexion;
// psi: pitch of the stance foot (heel up +), toes stay flat on the plate; add: stance hip adduction (pelvis over the foot).
export function scr({ trunk, sigma, knee, psi, add = 0, neck = 0.12, head = 0.18, freeHip = 0.07, freeKnee = 0.61, freeFoot = 0.35, armZ = 0.03 }) {
  const thighW = knee - sigma; // knee ahead of hip (+)
  return {
    hips: { x: trunk },
    thighL: { x: -trunk - thighW, z: add }, shinL: { x: knee }, footL: { x: psi - sigma, z: -add }, toesL: { x: -psi },
    thighR: { x: -trunk + freeHip, z: add }, shinR: { x: freeKnee }, footR: { x: freeFoot, z: -add },
    upperarmL: { x: -trunk, z: armZ },
    neck: { x: neck }, head: { x: head },
  };
}
