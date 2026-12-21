// The pose contract: every movable part of XL-01 is one named number. Clips, the transform and the
// behaviour engine only ever write these numbers; rig.js is the only file that turns them into 3D.
// Angles in radians, distances in metres (the robot is about 2.1 m tall in model units).
export const REST = Object.freeze({
  // M02 hidden head mount: yaw is continuous (any multiple of 2π), pitch ±20°, roll ±15°
  headYaw: 0, headPitch: 0, headRoll: 0, headSink: 0,
  // M08 base yaw: chassis and tracks turn under the upper body, continuous
  baseYaw: 0,
  // hidden suspension: body height offset, lean forward/back, sideways roll, small bob
  bodyY: 0, bodyLean: 0, bodyRoll: 0,
  // cube transform (storyboard 2026-12-21): side shrouds slide out (0..1), then extend top/bottom (0..1);
  // front/back skirts drop in front of the track ends (0..1). The tracks never move; the body drops on its rails (bodyY).
  shroud: 0, shroudExt: 0, skirt: 0,
  // M05/M06 arms: shoulder pitch (+ forward), shoulder roll (+ outward), elbow (− bends forward), extension 0..0.5 (1.5×),
  // wrist turn, claw 0 closed .. 1 open, tuck 0..1 into the side recess
  lShoulderPitch: 0.05, lShoulderRoll: 0.14, lShoulderTwist: 0, lElbow: -0.3, lExt: 0, lWrist: 0, lWristBend: 0, lClaw: 0.55, lTuck: 0,
  rShoulderPitch: 0.05, rShoulderRoll: 0.14, rShoulderTwist: 0, rElbow: -0.3, rExt: 0, rWrist: 0, rWristBend: 0, rClawExt: 0, rClaw: 0.55, rTuck: 0,
  // the pocket book: 0 closed .. 1 open about 150°
  bookOpen: 0,
  // Morph Arm (P2): right wrist tool, 0 claw .. 1 magnifier (the claw folds away, the magnifier turns in)
  rTool: 0,
  // M07 tilt-out pocket, hinge at the bottom: 0 closed flush, 40° normal, 60° max
  pocket: 0,
  // drive commands (not parts): forward speed m/s and turn rate rad/s; the tracks follow these
  driveV: 0, driveW: 0,
});

export const LIMITS = {
  headPitch: [-0.35, 0.35], headRoll: [-0.26, 0.26], pocket: [0, 1.05],
  lElbow: [-2.62, 0], rElbow: [-2.62, 0], lExt: [0, 1.8], rExt: [0, 1.8], lClaw: [0, 1], rClaw: [0, 1], rTool: [0, 1], lWristBend: [-1.6, 1.6], rWristBend: [-1.6, 1.6], rClawExt: [0, 0.3],
  lShoulderRoll: [-0.8, 2.7], rShoulderRoll: [-0.8, 2.7], lShoulderTwist: [-1.6, 1.6], rShoulderTwist: [-1.6, 1.6], lShoulderPitch: [-2.6, 2.6], rShoulderPitch: [-2.6, 2.6],
};

export const CHANNELS = Object.keys(REST);

export function clampPose(pose) {
  for (const [k, [lo, hi]] of Object.entries(LIMITS)) if (k in pose) pose[k] = Math.min(hi, Math.max(lo, pose[k]));
  return pose;
}

export const lerp = (a, b, t) => a + (b - a) * t;
// "Mechanical lock": a quick ease-in-out that overshoots by about 3% and settles, so a part seems to latch.
export const lockEase = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.82 ? 1.03 * smooth(t / 0.82) : 1.03 - 0.03 * smooth((t - 0.82) / 0.18));
export const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const nearestTurn = (a) => Math.round(a / (Math.PI * 2)) * Math.PI * 2;
