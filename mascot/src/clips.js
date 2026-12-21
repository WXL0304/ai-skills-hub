// The P2 MVP clips (brief 9: 12 core actions). Deploy and stow are the transform (transform.js), not clips.
// Each clip: duration, mask (channels it owns), priority, cooldown, key lists [[time s, value]], optional
// `relative` channels (added to the value at clip start, for continuous yaw), events [[time, type, data]].
const T = Math.PI * 2;
const R_ARM = ["rShoulderPitch", "rShoulderRoll", "rShoulderTwist", "rElbow", "rWrist", "rClaw", "rExt"];
const L_ARM = R_ARM.map((c) => "l" + c.slice(1));
const ARMS = [...L_ARM, ...R_ARM];
const HEAD = ["headYaw", "headPitch", "headRoll"];
const BODY = ["bodyY", "bodyLean", "bodyRoll"];
const DRIVE = ["driveV", "driveW"];
const k = (...pairs) => { const out = []; for (let i = 0; i < pairs.length; i += 2) out.push([pairs[i], pairs[i + 1]]); return out; };

export const CLIPS = {
  move: { label: ["Move", "移动"], dur: 2.4, mask: [...DRIVE, "bodyLean"], priority: 2, cooldown: 0,
    keys: { driveV: k(0, 0, 0.4, 0.45, 2.0, 0.45, 2.4, 0), driveW: k(0, 0, 2.4, 0), bodyLean: k(0, 0, 0.4, 0.05, 2.0, 0.05, 2.2, -0.03, 2.4, 0) } },
  turn: { label: ["Turn", "转向"], dur: 1.8, mask: DRIVE, priority: 2, cooldown: 0,
    keys: { driveV: k(0, 0, 1.8, 0), driveW: k(0, 0, 0.3, 1.4, 1.5, 1.4, 1.8, 0) } },
  wave: { label: ["Wave", "招手"], dur: 2.4, mask: R_ARM, priority: 3, cooldown: 1,
    keys: { rShoulderPitch: k(0, 0.05, 0.45, 0.15, 2.0, 0.15, 2.4, 0.05), rShoulderRoll: k(0, 0.14, 0.45, 2.45, 0.75, 2.15, 1.05, 2.5, 1.35, 2.15, 1.65, 2.5, 2.0, 2.4, 2.4, 0.14),
      rElbow: k(0, -0.3, 0.45, -0.7, 0.75, -0.95, 1.05, -0.65, 1.35, -0.95, 1.65, -0.65, 2.0, -0.7, 2.4, -0.3), rWrist: k(0, 0, 2.4, 0), rClaw: k(0, 0.55, 0.45, 1, 2.0, 1, 2.4, 0.55), rExt: k(0, 0, 2.4, 0) },
    events: [[0.05, "face", "happy"], [2.3, "face", "neutral"]] },
  tilt: { label: ["Head tilt", "歪头"], dur: 1.8, mask: ["headRoll", "headPitch"], priority: 2, cooldown: 0.5,
    keys: { headRoll: k(0, 0, 0.35, 0.24, 1.4, 0.24, 1.8, 0), headPitch: k(0, 0, 0.35, -0.08, 1.4, -0.08, 1.8, 0) },
    events: [[0.05, "face", "curious"], [1.7, "face", "neutral"]] },
  observe: { label: ["Look around", "观察"], dur: 3.6, mask: [...HEAD, "bodyLean"], priority: 2, cooldown: 1, relative: ["headYaw"],
    keys: { headYaw: k(0, 0, 0.7, 0.9, 1.5, 0.9, 2.3, -0.9, 3.0, -0.9, 3.6, 0), headPitch: k(0, 0, 0.7, 0.1, 2.3, 0.12, 3.6, 0), headRoll: k(0, 0, 3.6, 0), bodyLean: k(0, 0, 0.7, 0.06, 3.0, 0.06, 3.6, 0) },
    events: [[0.05, "face", "thinking"], [3.5, "face", "neutral"]] },
  startle: { label: ["Startle", "惊吓退避"], dur: 1.6, mask: [...BODY, ...ARMS, ...DRIVE, "headPitch"], priority: 6, cooldown: 2,
    keys: { bodyY: k(0, 0, 0.12, 0.09, 0.3, 0, 1.6, 0), bodyLean: k(0, 0, 0.12, -0.16, 0.9, -0.1, 1.6, 0), bodyRoll: k(0, 0, 1.6, 0), headPitch: k(0, 0, 0.12, -0.2, 1.0, 0.1, 1.6, 0),
      driveV: k(0, 0, 0.15, -0.9, 0.8, -0.5, 1.2, 0, 1.6, 0), driveW: k(0, 0, 1.6, 0),
      lShoulderPitch: k(0, 0.05, 0.12, 0.9, 1.0, 0.6, 1.6, 0.05), rShoulderPitch: k(0, 0.05, 0.12, 0.9, 1.0, 0.6, 1.6, 0.05),
      lShoulderRoll: k(0, 0.14, 0.12, 0.6, 1.6, 0.14), rShoulderRoll: k(0, 0.14, 0.12, 0.6, 1.6, 0.14),
      lElbow: k(0, -0.3, 0.12, -1.3, 1.6, -0.3), rElbow: k(0, -0.3, 0.12, -1.3, 1.6, -0.3), lClaw: k(0, 0.55, 0.12, 1, 1.6, 0.55), rClaw: k(0, 0.55, 0.12, 1, 1.6, 0.55),
      lWrist: k(0, 0, 1.6, 0), rWrist: k(0, 0, 1.6, 0), lExt: k(0, 0, 1.6, 0), rExt: k(0, 0, 1.6, 0) },
    events: [[0, "face", "scared"], [1.5, "face", "neutral"]] },
  peek: { label: ["Peek", "偷看"], dur: 3.0, mask: [...BODY, "headRoll", "headPitch", ...L_ARM], priority: 3, cooldown: 1,
    keys: { bodyRoll: k(0, 0, 0.6, -0.2, 2.4, -0.2, 3.0, 0), bodyLean: k(0, 0, 0.6, 0.05, 2.4, 0.05, 3.0, 0), bodyY: k(0, 0, 0.6, -0.08, 2.4, -0.08, 3.0, 0),
      headRoll: k(0, 0, 0.6, -0.22, 1.2, -0.12, 1.8, -0.24, 2.4, -0.22, 3.0, 0), headPitch: k(0, 0, 3.0, 0),
      lShoulderPitch: k(0, 0.05, 0.6, 1.2, 2.4, 1.2, 3.0, 0.05), lShoulderRoll: k(0, 0.14, 0.6, 0.1, 3.0, 0.14), lElbow: k(0, -0.3, 0.6, -1.9, 2.4, -1.9, 3.0, -0.3),
      lWrist: k(0, 0, 3.0, 0), lClaw: k(0, 0.55, 0.6, 0.2, 2.4, 0.2, 3.0, 0.55), lExt: k(0, 0, 3.0, 0) },
    events: [[0.05, "face", "curious"], [1.2, "blush", 1], [2.8, "blush", 0], [2.9, "face", "neutral"]] },
  celebrate: { label: ["Celebrate", "庆祝"], dur: 2.6, mask: [...ARMS, ...BODY, "headRoll"], priority: 4, cooldown: 4,
    keys: { lShoulderRoll: k(0, 0.14, 0.35, 2.35, 0.7, 2.05, 1.05, 2.35, 1.4, 2.05, 1.75, 2.35, 2.2, 2.3, 2.6, 0.14), rShoulderRoll: k(0, 0.14, 0.35, 2.35, 0.7, 2.05, 1.05, 2.35, 1.4, 2.05, 1.75, 2.35, 2.2, 2.3, 2.6, 0.14),
      lShoulderPitch: k(0, 0.05, 0.35, 0.25, 2.2, 0.25, 2.6, 0.05), rShoulderPitch: k(0, 0.05, 0.35, 0.25, 2.2, 0.25, 2.6, 0.05),
      lElbow: k(0, -0.3, 0.35, -0.45, 2.2, -0.45, 2.6, -0.3), rElbow: k(0, -0.3, 0.35, -0.45, 2.2, -0.45, 2.6, -0.3),
      lClaw: k(0, 0.55, 0.35, 1, 2.2, 1, 2.6, 0.55), rClaw: k(0, 0.55, 0.35, 1, 2.2, 1, 2.6, 0.55), lWrist: k(0, 0, 2.6, 0), rWrist: k(0, 0, 2.6, 0), lExt: k(0, 0, 0.35, 0.2, 2.2, 0.2, 2.6, 0), rExt: k(0, 0, 0.35, 0.2, 2.2, 0.2, 2.6, 0),
      bodyY: k(0, 0, 0.35, 0.06, 0.55, 0, 0.8, 0.06, 1.0, 0, 1.25, 0.06, 1.45, 0, 2.6, 0), bodyLean: k(0, 0, 2.6, 0), bodyRoll: k(0, 0, 0.5, 0.08, 1.0, -0.08, 1.5, 0.08, 2.0, -0.04, 2.6, 0), headRoll: k(0, 0, 0.5, -0.12, 1.0, 0.12, 1.5, -0.12, 2.0, 0.06, 2.6, 0) },
    events: [[0.05, "face", "happy"], [2.5, "face", "neutral"]] },
  spin: { label: ["Spin dance", "旋转舞"], dur: 3.4, mask: ["baseYaw", "headYaw", ...ARMS], priority: 4, cooldown: 4, relative: ["baseYaw", "headYaw"],
    keys: { baseYaw: k(0, 0, 0.4, -0.3, 2.8, T, 3.4, T), headYaw: k(0, 0, 0.6, -0.4, 3.0, T, 3.4, T),
      lShoulderRoll: k(0, 0.14, 0.5, 1.5, 2.9, 1.5, 3.4, 0.14), rShoulderRoll: k(0, 0.14, 0.5, 1.5, 2.9, 1.5, 3.4, 0.14), lShoulderPitch: k(0, 0.05, 3.4, 0.05), rShoulderPitch: k(0, 0.05, 3.4, 0.05),
      lElbow: k(0, -0.3, 0.5, -0.15, 2.9, -0.15, 3.4, -0.3), rElbow: k(0, -0.3, 0.5, -0.15, 2.9, -0.15, 3.4, -0.3), lClaw: k(0, 0.55, 3.4, 0.55), rClaw: k(0, 0.55, 3.4, 0.55),
      lWrist: k(0, 0, 3.4, 0), rWrist: k(0, 0, 3.4, 0), lExt: k(0, 0, 3.4, 0), rExt: k(0, 0, 3.4, 0) },
    events: [[0.05, "face", "happy"], [3.3, "face", "neutral"]] },
  // Pocket Engine demo: open the tilt-out pocket, take the book with the right claw, read, put it back, close.
  book: { label: ["Book from pocket", "开舱取书还书"], dur: 7.6, mask: ["pocket", ...R_ARM, ...L_ARM, "headPitch", "bodyLean"], priority: 5, cooldown: 1,
    keys: { pocket: k(0, 0, 0.7, 0.7, 1.9, 0.7, 2.2, 0, 4.4, 0, 4.8, 0.7, 6.4, 0.7, 7.0, 0, 7.6, 0),
      rShoulderPitch: k(0, 0.05, 0.7, 0.05, 1.3, 0.62, 1.8, 0.62, 2.6, 0.95, 4.6, 0.95, 5.3, 0.62, 5.9, 0.62, 6.5, 0.05, 7.6, 0.05),
      rShoulderRoll: k(0, 0.14, 1.3, -0.12, 1.8, -0.12, 2.6, 0.14, 4.6, 0.14, 5.3, -0.12, 5.9, -0.12, 6.5, 0.14, 7.6, 0.14),
      rShoulderTwist: k(0, 0, 1.8, 0, 2.6, -1.4, 4.6, -1.4, 5.3, 0, 7.6, 0),
      rElbow: k(0, -0.3, 1.3, -0.85, 1.8, -0.85, 2.6, -1.25, 4.6, -1.25, 5.3, -0.85, 5.9, -0.85, 6.5, -0.3, 7.6, -0.3),
      rExt: k(0, 0, 1.3, 0.12, 1.8, 0.12, 2.6, 0, 4.6, 0, 5.3, 0.12, 5.9, 0.12, 6.5, 0, 7.6, 0),
      rWrist: k(0, 0, 7.6, 0), rClaw: k(0, 0.55, 1.0, 1, 1.6, 1, 1.8, 0.35, 5.6, 0.35, 5.8, 1, 6.5, 0.55, 7.6, 0.55),
      lShoulderPitch: k(0, 0.05, 2.1, 0.05, 2.6, 0.95, 4.5, 0.95, 5.0, 0.05, 7.6, 0.05), lShoulderRoll: k(0, 0.14, 7.6, 0.14),
      lShoulderTwist: k(0, 0, 2.1, 0, 2.6, -1.4, 4.5, -1.4, 5.0, 0, 7.6, 0),
      lElbow: k(0, -0.3, 2.1, -0.3, 2.6, -1.25, 4.5, -1.25, 5.0, -0.3, 7.6, -0.3), lClaw: k(0, 0.55, 2.1, 1, 2.6, 1, 2.8, 0.35, 4.3, 0.35, 4.5, 1, 5.0, 0.55, 7.6, 0.55), lWrist: k(0, 0, 7.6, 0), lExt: k(0, 0, 7.6, 0),
      headPitch: k(0, 0, 0.7, 0.15, 1.9, 0.18, 2.6, 0.22, 4.4, 0.22, 5.3, 0.18, 6.6, 0.15, 7.6, 0), bodyLean: k(0, 0, 0.7, 0.06, 6.6, 0.06, 7.6, 0) },
    events: [[0.05, "face", "curious"], [1.8, "grab", "book"], [2.62, "hold", "book"], [2.9, "face", "happy"], [4.4, "regrip", "book"], [5.8, "release", "book"], [7.0, "face", "neutral"]] },
  // Morph Arm demo (P2): raise the right arm, fold the claw into the wrist, turn the magnifier out, look through it, swap back.
  inspect: { label: ["Magnifier (Morph Arm)", "变形臂·放大镜"], dur: 4.4, mask: [...R_ARM, "rTool", "headRoll", "headPitch"], priority: 4, cooldown: 2,
    keys: { rShoulderPitch: k(0, 0.05, 0.6, 1.4, 3.7, 1.4, 4.4, 0.05), rShoulderRoll: k(0, 0.14, 0.6, 0.14, 4.4, 0.14),
      rShoulderTwist: k(0, 0, 0.6, -0.45, 3.7, -0.45, 4.4, 0), rElbow: k(0, -0.3, 0.6, -1.35, 3.7, -1.35, 4.4, -0.3),
      rExt: k(0, 0, 0.6, 0.3, 1.4, 0.45, 2.1, 0.38, 2.6, 0.47, 3.1, 0.45, 3.7, 0.3, 4.4, 0), rWrist: k(0, 0, 4.4, 0), rClaw: k(0, 0.55, 0.5, 0, 3.6, 0, 4.4, 0.55),
      rTool: k(0, 0, 0.6, 0, 1.4, 1, 2.9, 1, 3.6, 0, 4.4, 0),
      headRoll: k(0, 0, 1.4, 0, 1.8, -0.12, 2.6, 0.08, 3.1, 0, 4.4, 0), headPitch: k(0, 0, 1.4, 0, 1.9, 0.06, 3.0, 0.06, 3.6, 0, 4.4, 0) },
    events: [[0.05, "face", "curious"], [1.5, "face", "surprised"], [2.0, "face", "curious"], [3.9, "face", "neutral"]] },
};

for (const [name, clip] of Object.entries(CLIPS)) clip.name = name;

export const MVP_CLIPS = ["move", "turn", "wave", "tilt", "observe", "startle", "peek", "celebrate", "book"];
