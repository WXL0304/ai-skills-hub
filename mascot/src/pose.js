// The pose contract: every movable part of XL-01 is one named number. Clips, the transform and the
// behaviour engine only ever write these numbers; rig.js is the only file that turns them into 3D.
// Angles in radians, distances in metres (the robot is about 2.1 m tall in model units).
export const HAND_REST = { Hx: 0.14, Hy: -0.4, Hz: 0.2, Hpitch: -0.45, Hyaw: -0.25, Hroll: 0, Hspin: 0, Claw: 0.55, ExitYaw: 0.35, ExitPitch: 0.55, Bend: 1,
  Attach: 0, Cx: 0, Cy: 0, Cz: 0, Cpitch: 0, Cyaw: 0, Croll: 0, Hinge: 0, Tuck: 0 };
export const ARM_KEYS = Object.keys(HAND_REST);
function armRest(k) { return Object.fromEntries(ARM_KEYS.map((n) => [k + n, HAND_REST[n]])); }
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
  // Flex arms (permanent structure since 2026-12-21): a corrugated telescoping tube from a fixed shoulder socket to a
  // claw. Each arm is driven by its claw, not by joints: hand position relative to its socket (metres, x positive =
  // outward on both sides), hand orientation (YXZ Euler: pitch, yaw, roll; the claw points down at 0), an independent
  // claw spin about its own axis, claw 0 closed .. 1 open, the tube's exit direction at the socket (yaw forward, pitch
  // down) and bend (tangent length). The tube follows a spline between socket and hand.
  // Attach (0..1) moves the hand onto a contact frame given in the book's frame (C*), optionally following one cover's
  // hinge (Hinge 0..1): this is how the claws keep contact with the book. Tuck 0..1 pulls the docked arm into the body.
  ...armRest("l"), ...armRest("r"),
  // Morph Arm (P2): right hand tool, 0 claw .. 1 magnifier (the claw head turns half a turn into the cuff, the magnifier out)
  rTool: 0,
  // right claw on a page corner (0..1): which sheet, where along that sheet's turn the claw is (0..1, equal to the
  // sheet's own turn while pinched), and how far the claw stands off the corner (m). pagePeel lifts the pinched corner.
  rPage: 0, rPageIdx: 0, rPageU: 0, rPageOff: 0, pagePeel: 0,
  // reading gaze (pet.js turns it into eye direction): on 0..1, page 0 = L page .. 1 = R page, line 0 top .. 1 bottom,
  // x 0 = start .. 1 = end of the line, turn 0..1 = follow the turning sheet instead
  readOn: 0, readPage: 0.5, readLine: 0.5, readX: 0.5, readTurn: 0,
  // the book: held (0 = resting in the drawer, 1 = at the keyed pose in the body frame), pose, cover opening, pages turned
  bookHeld: 0, bookX: 0, bookY: 0, bookZ: 0, bookPitch: 0, bookYaw: 0, bookRoll: 0, bookOpen: 0, pageTurn: 0,
  // M07 tilt-out pocket, hinge at the bottom: 0 closed flush, 40° normal, 60° max
  pocket: 0,
  // things kept on its back (patched look): held 0/1 in the right claw; bolt = how far the loose chest bolt has worked itself out
  // sprout = how far a touch bends the seedling
  pot: 0, sprout: 0, driver: 0, bolt: 0,
  // drive commands (not parts): forward speed m/s and turn rate rad/s; the tracks follow these
  driveV: 0, driveW: 0,
});

export const LIMITS = {
  headPitch: [-0.35, 0.35], headRoll: [-0.26, 0.26], pocket: [0, 1.05],
  lClaw: [0, 1], rClaw: [0, 1], rTool: [0, 1], lAttach: [0, 1], rAttach: [0, 1], lHinge: [0, 1], rHinge: [0, 1], rPage: [0, 1], rPageU: [0, 1], rPageOff: [0, 0.3], pagePeel: [0, 1], readOn: [0, 1], readPage: [0, 1], readLine: [0, 1], readX: [0, 1], readTurn: [0, 1], bookHeld: [0, 1], bookOpen: [0, 1], pageTurn: [0, 2],
  pot: [0, 1], driver: [0, 1], bolt: [0, 1], lBend: [0.2, 2.5], rBend: [0.2, 2.5],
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
