// M01 face display: draws an expression (see expressions.js) as vector shapes on a canvas used as the screen texture.
// No pictures of faces: every expression is the same few shapes with different numbers.
import { PALETTE } from "./palette.js";

export const FACE_W = 512, FACE_H = 280;

export function drawFace(ctx, e, opts = {}) {
  const W = FACE_W, H = FACE_H, mint = opts.mint || PALETTE.mint;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PALETTE.screen; ctx.fillRect(0, 0, W, H);
  // faint scanline glow, kept subtle
  const g = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.6);
  g.addColorStop(0, "rgba(110,227,178,0.07)"); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  const gx = e.gx * 26, gy = e.gy * 18, cy = H * 0.42 + gy;
  ctx.strokeStyle = mint; ctx.fillStyle = mint; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const side of [-1, 1]) {
    const big = side < 0 ? 1 + e.leftBig : 1;
    const cx = W / 2 + side * 112 + gx, s = e.size * big;
    eye(ctx, cx, cy, s, e, side);
    if (e.brow > 0.02) {
      const tilt = side < 0 ? e.browL : e.browR;
      ctx.save(); ctx.globalAlpha = Math.min(1, e.brow); ctx.lineWidth = 12;
      ctx.translate(cx, cy - 62 * s - e.browY * 30); ctx.rotate(side * -tilt);
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(0, -10, 30, 0); ctx.stroke(); ctx.restore();
    }
  }
  mouth(ctx, W / 2 + gx * 0.6, H * 0.74 + gy * 0.6, e);
  if (e.blush > 0.02) {
    ctx.save(); ctx.globalAlpha = e.blush; ctx.strokeStyle = PALETTE.coral; ctx.lineWidth = 7;
    for (const side of [-1, 1]) for (const o of [-10, 8]) { const x = W / 2 + side * 150 + o; ctx.beginPath(); ctx.moveTo(x + 6, H * 0.6); ctx.lineTo(x - 4, H * 0.6 + 16); ctx.stroke(); }
    ctx.restore();
  }
  symbol(ctx, e.symbol, e.symbolAlpha ?? 1, mint, opts.time || 0);
}

function eye(ctx, cx, cy, s, e, side) {
  const w = 34 * s, h = 64 * s * Math.max(0, e.open);
  const pill = 1 - Math.min(1, Math.abs(e.arc));
  ctx.save();
  if (e.lid > 0.01) { // flat upper lid: clip away the top of the eye
    ctx.beginPath(); ctx.rect(cx - 80, cy - 64 * s + e.lid * 64 * s * 1.0, 160, 200); ctx.clip();
  }
  if (pill > 0.01) {
    ctx.globalAlpha = pill;
    const hh = Math.max(h, 8);
    if (e.ring > 0.01) {
      ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(cx, cy, w * (0.9 + e.ring * 0.25), hh / 2 * (0.75 + e.ring * 0.05), 0, 0, Math.PI * 2);
      ctx.globalAlpha = pill * e.ring; ctx.stroke();
      ctx.globalAlpha = pill * (1 - e.ring);
    }
    if (h < 10) { ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(cx - w * 0.7, cy); ctx.lineTo(cx + w * 0.7, cy); ctx.stroke(); }
    else { roundRect(ctx, cx - w / 2, cy - hh / 2, w, hh, w / 2); ctx.fill(); }
  }
  if (Math.abs(e.arc) > 0.01) { // ^ for happy, u for sleeping
    ctx.globalAlpha = Math.min(1, Math.abs(e.arc)); ctx.lineWidth = 13;
    ctx.beginPath();
    if (e.arc > 0) { ctx.moveTo(cx - 34 * s, cy + 12); ctx.quadraticCurveTo(cx, cy - 36, cx + 34 * s, cy + 12); }
    else { ctx.moveTo(cx - 34 * s, cy - 2); ctx.quadraticCurveTo(cx, cy + 28, cx + 34 * s, cy - 2); }
    ctx.stroke();
  }
  ctx.restore();
}

function mouth(ctx, cx, cy, e) {
  const w = 40 * e.mouthW, c = e.mouth * 22;
  ctx.save(); ctx.lineWidth = 11; ctx.globalAlpha = 1;
  const skew = e.mouthSkew * 10;
  const line = Math.max(0, 1 - e.mouthOpen * 1.6 - e.mouthO * 2.6);
  if (line > 0.01) {
    ctx.globalAlpha = line; ctx.beginPath();
    if (e.mouthWave > 0.5) { ctx.moveTo(cx - w, cy); for (let i = 1; i <= 4; i++) ctx.quadraticCurveTo(cx - w + (i - 0.5) * w / 2, cy + (i % 2 ? -9 : 9), cx - w + i * w / 2, cy); }
    else { ctx.moveTo(cx - w, cy - skew); ctx.quadraticCurveTo(cx, cy + c * 1.4, cx + w, cy + skew); }
    ctx.stroke();
  }
  if (e.mouthOpen > 0.01) { // open "D" mouth: flat top, rounded bottom (or flipped for a frown)
    ctx.globalAlpha = Math.min(1, e.mouthOpen * 1.6);
    const ow = w * 0.95, oh = 34 * e.mouthOpen * (e.mouth >= 0 ? 1 : 0.8);
    ctx.beginPath();
    if (e.mouth >= 0) { ctx.moveTo(cx - ow, cy - 8); ctx.lineTo(cx + ow, cy - 8); ctx.quadraticCurveTo(cx + ow, cy + oh * 1.6, cx, cy + oh * 1.3); ctx.quadraticCurveTo(cx - ow, cy + oh * 1.6, cx - ow, cy - 8); }
    else if (e.mouthWave > 0.5) { ctx.moveTo(cx - ow, cy + 6); for (let i = 1; i <= 4; i++) ctx.quadraticCurveTo(cx - ow + (i - 0.5) * ow / 2, cy - 6 + (i % 2 ? -8 : 2), cx - ow + i * ow / 2, cy - 4); ctx.lineTo(cx + ow * 0.8, cy + oh); ctx.quadraticCurveTo(cx, cy + oh * 1.5, cx - ow * 0.8, cy + oh); }
    else { ctx.ellipse(cx, cy + 4, ow * 0.8, oh * 0.7, 0, 0, Math.PI * 2); }
    ctx.closePath(); ctx.fill();
  }
  if (e.mouthO > 0.01) { ctx.globalAlpha = Math.min(1, e.mouthO * 1.6); ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(cx, cy + 2, 11 + e.mouthO * 5, 13 + e.mouthO * 6, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}

function symbol(ctx, s, a, mint, time) {
  if (!s || a < 0.02) return;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = mint; ctx.strokeStyle = mint; ctx.lineWidth = 7; ctx.lineCap = "round";
  const W = FACE_W, H = FACE_H;
  if (s === "zzz") { ctx.font = "bold 34px system-ui, sans-serif"; const b = Math.sin(time * 2) * 4; ctx.fillText("z", W - 118, H * 0.38 + b); ctx.font = "bold 44px system-ui, sans-serif"; ctx.fillText("z", W - 92, H * 0.28 + b); ctx.font = "bold 56px system-ui, sans-serif"; ctx.fillText("Z", W - 62, H * 0.18 + b); }
  else if (s === "!") { for (const side of [-1, 1]) for (const k of [-1, 0, 1]) { const x = W / 2 + side * 205, y = H * 0.42 + k * 22; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * 20, y + k * 6); ctx.stroke(); } }
  else if (s === "?") { ctx.font = "bold 48px system-ui, sans-serif"; ctx.fillText("?", W - 76, H * 0.3 + Math.sin(time * 3) * 3); }
  else if (s === "...") { for (let i = 0; i < 3; i++) { const on = (Math.floor(time * 3) % 4) > i; ctx.globalAlpha = a * (on ? 1 : 0.3); ctx.beginPath(); ctx.arc(W - 110 + i * 26, H * 0.78, 7, 0, Math.PI * 2); ctx.fill(); } }
  else if (s === "sweat") { for (const side of [-1, 1]) for (const o of [0, 14]) { const x = W / 2 + side * (196 + o); ctx.beginPath(); ctx.moveTo(x, H * 0.5); ctx.lineTo(x, H * 0.62); ctx.stroke(); } }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
