// Renderer chase view: langit senja, laut Selat Sunda, pulau,
// Krakatau, ring target, landasan, pesawat di tengah bingkai,
// dan HUD instrumen menyala (altitude, speed, heading).

import { WORLD, ISLANDS, BOATS, CLOUDS, terrainHeight, headingName } from "./world.js";

export const W = 1280;
export const H = 720;
const HORIZON = 330;

// Proyeksi sederhana: titik dunia -> layar, relatif pesawat.
function project(state, x, y, z) {
  const dx = x - state.x;
  const dz = z - state.z;
  const sin = Math.sin(state.headingRad);
  const cos = Math.cos(state.headingRad);
  const fwd = dx * sin + dz * cos;
  const side = dx * cos - dz * sin;
  if (fwd < 12) return null;
  const scale = 620 / fwd;
  const rollShift = Math.tan(state.roll) * 240;
  return {
    sx: W / 2 + side * scale + rollShift * (fwd / (fwd + 900)),
    sy: HORIZON - (y - state.y) * scale + state.pitch * 260 - rollShift * 0.12,
    scale,
    fwd,
  };
}

function sky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 90);
  g.addColorStop(0, "#241245");
  g.addColorStop(0.38, "#5b2a72");
  g.addColorStop(0.66, "#c44b6d");
  g.addColorStop(0.88, "#f28c4b");
  g.addColorStop(1, "#ffd27a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 90);

  // Matahari rendah di barat laut, di atas Krakatau.
  const sunX = W * 0.36;
  const sunY = HORIZON - 58;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 260);
  glow.addColorStop(0, "rgba(255,226,150,0.95)");
  glow.addColorStop(0.25, "rgba(255,170,90,0.55)");
  glow.addColorStop(1, "rgba(255,140,80,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.fillStyle = "#ffe9b0";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Bintang awal di langit atas.
  ctx.fillStyle = "rgba(255,240,210,0.75)";
  let seed = 4242;
  for (let i = 0; i < 70; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const sx = (seed / 4294967296) * W;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const sy = (seed / 4294967296) * 150;
    ctx.fillRect(sx, sy, 2, 2);
  }
  void t;
}

function sea(ctx, state, t) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, "#e8764f");
  g.addColorStop(0.16, "#8e4468");
  g.addColorStop(0.45, "#33255e");
  g.addColorStop(1, "#171233");
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Jalur pantulan matahari di air.
  ctx.fillStyle = "rgba(255,190,100,0.20)";
  ctx.beginPath();
  ctx.moveTo(W * 0.33, HORIZON);
  ctx.lineTo(W * 0.39, HORIZON);
  ctx.lineTo(W * 0.52, H);
  ctx.lineTo(W * 0.18, H);
  ctx.closePath();
  ctx.fill();

  // Garis ombak yang bergerak mendekat memberi rasa kecepatan.
  ctx.strokeStyle = "rgba(255,210,170,0.28)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const depth = ((i * 173 + (state.z % 173)) % 2600) + 60;
    const p = project(state, state.x, 0, state.z + depth);
    if (!p) continue;
    const y = Math.min(H - 6, p.sy);
    if (y <= HORIZON + 4) continue;
    const wob = Math.sin(t * 1.4 + i * 2.1) * 26;
    ctx.beginPath();
    ctx.moveTo(W * 0.08 + wob, y);
    ctx.quadraticCurveTo(W * 0.5 - wob, y + 7, W * 0.94 + wob, y);
    ctx.stroke();
  }
}

function islandShape(ctx, state, isl) {
  const base = project(state, isl.x, 0, isl.z);
  const peak = project(state, isl.x, isl.h, isl.z);
  if (!base || !peak || base.fwd > 9000) return;
  const halfW = Math.max(14, isl.r * base.scale);
  const grad = ctx.createLinearGradient(0, peak.sy, 0, base.sy);
  grad.addColorStop(0, "#4a3566");
  grad.addColorStop(0.55, "#33234f");
  grad.addColorStop(1, "#20163c");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(base.sx - halfW, base.sy);
  ctx.quadraticCurveTo(base.sx - halfW * 0.42, peak.sy + (base.sy - peak.sy) * 0.25, peak.sx, peak.sy);
  ctx.quadraticCurveTo(base.sx + halfW * 0.42, peak.sy + (base.sy - peak.sy) * 0.25, base.sx + halfW, base.sy);
  ctx.closePath();
  ctx.fill();
  // Lampu kampung nelayan di kaki pulau.
  ctx.fillStyle = "rgba(255,205,120,0.9)";
  for (let i = -3; i <= 3; i++) {
    const lx = base.sx + i * halfW * 0.16;
    const ly = base.sy - Math.abs(i) * 1.6 - 3;
    if (base.scale > 0.05) ctx.fillRect(lx, ly, 3, 3);
  }
}

function volcano(ctx, state) {
  const v = WORLD.volcano;
  const base = project(state, v.x, 0, v.z);
  const peak = project(state, v.x, v.height, v.z);
  if (!base || !peak) return;
  const halfW = Math.max(30, v.radius * base.scale);
  const grad = ctx.createLinearGradient(0, peak.sy, 0, base.sy);
  grad.addColorStop(0, "#5e3a63");
  grad.addColorStop(0.5, "#3c2650");
  grad.addColorStop(1, "#241741");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(base.sx - halfW, base.sy);
  ctx.lineTo(peak.sx - halfW * 0.13, peak.sy);
  ctx.lineTo(peak.sx + halfW * 0.13, peak.sy);
  ctx.lineTo(base.sx + halfW, base.sy);
  ctx.closePath();
  ctx.fill();
  // Kepulan asap kawah.
  ctx.fillStyle = "rgba(240,220,235,0.35)";
  for (let i = 0; i < 5; i++) {
    const r = 12 + i * 9;
    ctx.beginPath();
    ctx.ellipse(peak.sx + i * 16, peak.sy - 16 - i * 13, r * 1.5, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  label(ctx, "KRAKATAU", peak.sx, peak.sy - 74, "rgba(255,225,190,0.85)", 15);
}

function label(ctx, text, x, y, color, size = 14) {
  ctx.font = `600 ${size}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(10,5,30,0.55)";
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function clouds(ctx, state, t) {
  for (const c of CLOUDS) {
    const x = c.x + ((t * c.drift) % 400);
    const p = project(state, x, c.y, c.z);
    if (!p || p.fwd > 8000 || p.fwd < 900) continue;
    const w = Math.min(340, c.w * p.scale);
    if (w < 8) continue;
    ctx.fillStyle = "rgba(255,170,140,0.16)";
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, w, w * 0.20, 0, 0, Math.PI * 2);
    ctx.ellipse(p.sx - w * 0.4, p.sy + w * 0.06, w * 0.6, w * 0.15, 0, 0, Math.PI * 2);
    ctx.ellipse(p.sx + w * 0.42, p.sy + w * 0.05, w * 0.55, w * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function boats(ctx, state, t) {
  for (const b of BOATS) {
    const x = b.x + Math.sin(t * 0.05 + b.phase) * b.drift * 6;
    const p = project(state, x, 4, b.z);
    if (!p || p.fwd > 6500 || p.sy > H) continue;
    const s = Math.max(1.4, 26 * p.scale);
    ctx.fillStyle = "#1d1438";
    ctx.beginPath();
    ctx.moveTo(p.sx - s * 2.2, p.sy);
    ctx.lineTo(p.sx + s * 2.2, p.sy);
    ctx.lineTo(p.sx + s * 1.4, p.sy + s * 0.8);
    ctx.lineTo(p.sx - s * 1.4, p.sy + s * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,214,130,0.95)";
    ctx.beginPath();
    ctx.arc(p.sx, p.sy - s * 0.9, Math.max(1.6, s * 0.42), 0, Math.PI * 2);
    ctx.fill();
  }
}

function lighthouse(ctx, state, t) {
  const lh = WORLD.lighthouse;
  const base = project(state, lh.x, 0, lh.z);
  const top = project(state, lh.x, lh.height, lh.z);
  if (!base || !top || base.fwd > 8000) return;
  const w = Math.max(3, 16 * base.scale);
  ctx.fillStyle = "#2c1e4e";
  ctx.beginPath();
  ctx.moveTo(base.sx - w, base.sy);
  ctx.lineTo(top.sx - w * 0.55, top.sy);
  ctx.lineTo(top.sx + w * 0.55, top.sy);
  ctx.lineTo(base.sx + w, base.sy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,240,200,0.9)";
  for (let i = 1; i <= 3; i++) {
    const yy = base.sy + (top.sy - base.sy) * (i / 4);
    ctx.fillRect(base.sx - w * 0.8, yy, w * 1.6, Math.max(2, w * 0.5));
  }
  // Sinar berputar.
  const ang = t * 0.7;
  ctx.fillStyle = "rgba(255,236,170,0.20)";
  ctx.beginPath();
  ctx.moveTo(top.sx, top.sy);
  ctx.lineTo(top.sx + Math.cos(ang) * 420, top.sy + Math.sin(ang) * 46 - 12);
  ctx.lineTo(top.sx + Math.cos(ang) * 420, top.sy + Math.sin(ang) * 46 + 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffeec0";
  ctx.beginPath();
  ctx.arc(top.sx, top.sy, Math.max(3, w * 0.8), 0, Math.PI * 2);
  ctx.fill();
  label(ctx, "MERCUSUAR ANYER", top.sx, top.sy - 26, "rgba(255,225,190,0.8)", 13);
}

export function drawRing(ctx, state, ring, isNext, done, t) {
  const p = project(state, ring.x, ring.y, ring.z);
  if (!p || p.fwd > 9000) return;
  const r = Math.max(7, ring.r * p.scale);
  const pulse = isNext ? 1 + Math.sin(t * 5) * 0.05 : 1;
  ctx.lineWidth = Math.max(3, r * 0.10);
  ctx.strokeStyle = done ? "rgba(120,255,190,0.55)" : isNext ? "#ffd166" : "rgba(255,180,120,0.65)";
  ctx.shadowColor = isNext ? "#ffb703" : "transparent";
  ctx.shadowBlur = isNext ? 26 : 0;
  ctx.beginPath();
  ctx.arc(p.sx, p.sy, r * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  if (isNext) {
    label(ctx, `RING ${Math.round(p.fwd)} m`, p.sx, p.sy - r - 14, "#ffe3a3", 16);
    // Penanda arah di tepi layar bila ring di luar bingkai.
    if (p.sx < 40 || p.sx > W - 40 || p.sy < 40 || p.sy > H - 40) {
      const cx = Math.max(46, Math.min(W - 46, p.sx));
      const cy = Math.max(46, Math.min(H - 46, p.sy));
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fill();
      label(ctx, "◎", cx, cy + 5, "#3a2403", 15);
    }
  }
}

export function drawRunway(ctx, state, t) {
  const r = WORLD.runway;
  const near = project(state, r.x, 4, r.z);
  const far = project(state, r.x, 4, r.z + r.length);
  if (!near || !far) return;
  const nw = Math.max(6, (r.width / 2) * near.scale * 2.4);
  const fw = Math.max(3, (r.width / 2) * far.scale * 2.4);
  // Apron rumput.
  ctx.fillStyle = "#2e4a3a";
  ctx.beginPath();
  ctx.moveTo(near.sx - nw * 3.4, near.sy);
  ctx.lineTo(far.sx - fw * 3.4, far.sy);
  ctx.lineTo(far.sx + fw * 3.4, far.sy);
  ctx.lineTo(near.sx + nw * 3.4, near.sy);
  ctx.closePath();
  ctx.fill();
  // Aspal.
  ctx.fillStyle = "#3a3f4d";
  ctx.beginPath();
  ctx.moveTo(near.sx - nw, near.sy);
  ctx.lineTo(far.sx - fw, far.sy);
  ctx.lineTo(far.sx + fw, far.sy);
  ctx.lineTo(near.sx + nw, near.sy);
  ctx.closePath();
  ctx.fill();
  // Garis tengah putus-putus.
  ctx.fillStyle = "#f4f1de";
  for (let i = 0; i < 9; i++) {
    const z1 = r.z + 60 + i * 95;
    const a = project(state, r.x, 5, z1);
    const b = project(state, r.x, 5, z1 + 46);
    if (!a || !b) continue;
    const w1 = Math.max(1, 2.2 * a.scale);
    const w2 = Math.max(1, 2.2 * b.scale);
    ctx.beginPath();
    ctx.moveTo(a.sx - w1, a.sy);
    ctx.lineTo(b.sx - w2, b.sy);
    ctx.lineTo(b.sx + w2, b.sy);
    ctx.lineTo(a.sx + w1, a.sy);
    ctx.closePath();
    ctx.fill();
  }
  // Lampu tepi landasan berkedip bergantian.
  for (let i = 0; i <= 8; i++) {
    const z = r.z + i * (r.length / 8);
    for (const side of [-1, 1]) {
      const p = project(state, r.x + side * (r.width / 2 + 7), 6, z);
      if (!p) continue;
      const on = Math.floor(t * 2 + i) % 2 === 0;
      ctx.fillStyle = on ? "#ffe9a8" : "rgba(255,200,110,0.35)";
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, Math.max(2, 5 * p.scale), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Ambang landasan + nomor.
  if (near.fwd < 2600) {
    label(ctx, "KASEMEN 36", near.sx, near.sy - 16, "#ffe3a3", 17);
  }
}

function aircraft(ctx, state, t) {
  const cx = W / 2;
  const cy = H * 0.66 + Math.sin(t * 2.2) * 3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(0.82, 0.82);
  ctx.rotate(-state.roll * 0.85);

  // Bayangan lembut di bawah.
  ctx.fillStyle = "rgba(8,4,24,0.30)";
  ctx.beginPath();
  ctx.ellipse(0, 86, 190, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sayap utama.
  const wingGrad = ctx.createLinearGradient(-260, 0, 260, 0);
  wingGrad.addColorStop(0, "#7a4a63");
  wingGrad.addColorStop(0.5, "#c96f4a");
  wingGrad.addColorStop(1, "#7a4a63");
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-268, 26);
  ctx.lineTo(-58, -6);
  ctx.lineTo(58, -6);
  ctx.lineTo(268, 26);
  ctx.lineTo(252, 46);
  ctx.lineTo(60, 22);
  ctx.lineTo(-60, 22);
  ctx.lineTo(-252, 46);
  ctx.closePath();
  ctx.fill();
  // Garis sayap + lampu navigasi.
  ctx.strokeStyle = "rgba(255,220,180,0.65)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-252, 38);
  ctx.lineTo(252, 38);
  ctx.stroke();
  ctx.fillStyle = "#ff4d5e";
  ctx.beginPath(); ctx.arc(-262, 34, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#3dff8e";
  ctx.beginPath(); ctx.arc(262, 34, 7, 0, Math.PI * 2); ctx.fill();

  // Ekor.
  ctx.fillStyle = "#8a5068";
  ctx.beginPath();
  ctx.moveTo(-96, 84);
  ctx.lineTo(-24, 62);
  ctx.lineTo(24, 62);
  ctx.lineTo(96, 84);
  ctx.lineTo(88, 98);
  ctx.lineTo(-88, 98);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#a55a5e";
  ctx.beginPath();
  ctx.moveTo(-7, 96);
  ctx.lineTo(0, 34);
  ctx.lineTo(9, 96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(0, 40, 5, 0, Math.PI * 2); ctx.fill();

  // Badan pesawat.
  const bodyGrad = ctx.createLinearGradient(-46, 0, 46, 0);
  bodyGrad.addColorStop(0, "#8a5068");
  bodyGrad.addColorStop(0.45, "#e8a06a");
  bodyGrad.addColorStop(0.58, "#f7c489");
  bodyGrad.addColorStop(1, "#7a4a63");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 26, 47, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hidung + baling-baling buram.
  ctx.fillStyle = "rgba(255,240,220,0.20)";
  ctx.beginPath();
  ctx.ellipse(0, -58, 74, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,240,220,0.45)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, -58, 74, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#5e3a52";
  ctx.beginPath(); ctx.arc(0, -56, 13, 0, Math.PI * 2); ctx.fill();

  // Kokpit kaca dengan instrumen menyala terlihat.
  const glass = ctx.createLinearGradient(0, -44, 0, 22);
  glass.addColorStop(0, "#bfe8ff");
  glass.addColorStop(0.55, "#4a7fa8");
  glass.addColorStop(1, "#274b73");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -12, 33, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.ellipse(-12, -30, 10, 20, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Titik lampu instrumen di panel.
  const lampColors = ["#ffd166", "#3dff8e", "#6ee7ff", "#ff9e6e", "#ffd166", "#3dff8e"];
  lampColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(-20 + i * 8, 16 + (i % 2) * 5, 2.6, 0, Math.PI * 2);
    ctx.fill();
  });
  // Pilot siluet.
  ctx.fillStyle = "rgba(24,14,40,0.85)";
  ctx.beginPath(); ctx.arc(0, -18, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 4, 15, 13, 0, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}

function gauge(ctx, x, y, r, title, value, unit, frac, color) {
  ctx.fillStyle = "rgba(12,8,32,0.72)";
  ctx.strokeStyle = "rgba(255,205,140,0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, r - 7, Math.PI * 0.75, Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5);
  ctx.stroke();
  label(ctx, title, x, y - 12, "#ffcf9e", 12);
  label(ctx, value, x, y + 12, "#ffffff", 21);
  label(ctx, unit, x, y + 28, "#cdb8e8", 11);
}

function hud(ctx, state, game) {
  // Pita kompas di atas.
  ctx.fillStyle = "rgba(12,8,32,0.66)";
  ctx.fillRect(W / 2 - 230, 16, 460, 44);
  ctx.strokeStyle = "rgba(255,205,140,0.7)";
  ctx.strokeRect(W / 2 - 230, 16, 460, 44);
  const heading = ((state.headingDeg % 360) + 360) % 360;
  for (let d = -60; d <= 60; d += 15) {
    const deg = Math.round(heading / 15) * 15 + d;
    const off = (deg - heading) * 3.4;
    const norm = ((deg % 360) + 360) % 360;
    const text = norm % 45 === 0 ? headingName(norm) : String(Math.round(norm / 10)).padStart(2, "0");
    label(ctx, text, W / 2 + off, 44, norm % 90 === 0 ? "#ffd166" : "#e8ddff", 15);
  }
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8, 62); ctx.lineTo(W / 2 + 8, 62); ctx.lineTo(W / 2, 72);
  ctx.closePath(); ctx.fill();
  label(ctx, `HDG ${String(Math.round(heading)).padStart(3, "0")}°`, W / 2, 88, "#ffe3a3", 15);

  // Tiga instrumen utama menyala.
  gauge(ctx, 96, H - 104, 62, "ALTITUDE", String(Math.max(0, Math.round(state.y))), "meter", state.y / 900, "#6ee7ff");
  gauge(ctx, 232, H - 104, 62, "SPEED", String(Math.round(state.speedKmh)), "km/jam", state.speedKmh / 320, "#3dff8e");
  gauge(ctx, W - 96, H - 104, 62, "THROTTLE", `${Math.round(state.throttle * 100)}%`, "mesin", state.throttle, "#ffd166");

  // Horizon buatan kecil.
  const hx = W - 232, hy = H - 104;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, 62, 0, Math.PI * 2); ctx.clip();
  ctx.translate(hx, hy);
  ctx.rotate(-state.roll);
  ctx.fillStyle = "#4a7fa8";
  ctx.fillRect(-80, -80 + state.pitch * 90, 160, 80);
  ctx.fillStyle = "#7a4a3a";
  ctx.fillRect(-80, state.pitch * 90, 160, 80);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-80, state.pitch * 90); ctx.lineTo(80, state.pitch * 90); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "rgba(255,205,140,0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx, hy, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hx - 34, hy); ctx.lineTo(hx - 10, hy); ctx.lineTo(hx, hy + 8);
  ctx.lineTo(hx + 10, hy); ctx.lineTo(hx + 34, hy);
  ctx.stroke();
  label(ctx, "HORIZON", hx, hy + 84, "#ffcf9e", 12);

  // Skor, ring, waktu, bahan bakar.
  ctx.fillStyle = "rgba(12,8,32,0.66)";
  ctx.fillRect(18, 16, 292, 104);
  ctx.strokeStyle = "rgba(255,205,140,0.7)";
  ctx.strokeRect(18, 16, 292, 104);
  ctx.textAlign = "left";
  ctx.font = "600 19px Georgia, serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`Skor ${game.score}`, 34, 46);
  ctx.font = "600 16px Georgia, serif";
  ctx.fillStyle = "#ffe3a3";
  ctx.fillText(`Ring ${game.ringsDone}/${game.ringsTotal}   Combo x${game.combo}`, 34, 74);
  ctx.fillStyle = "#cdb8e8";
  ctx.fillText(`Waktu ${game.timeLeft.toFixed(0)} dtk   Angin ${game.wind > 0 ? "→" : "←"} ${Math.abs(game.wind).toFixed(0)}`, 34, 100);

  // Petunjuk misi kanan atas.
  ctx.fillStyle = "rgba(12,8,32,0.66)";
  ctx.fillRect(W - 342, 16, 324, 72);
  ctx.strokeStyle = "rgba(255,205,140,0.7)";
  ctx.strokeRect(W - 342, 16, 324, 72);
  ctx.textAlign = "right";
  ctx.font = "600 17px Georgia, serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(game.mission, W - 34, 46);
  ctx.font = "15px Georgia, serif";
  ctx.fillStyle = "#cdb8e8";
  ctx.fillText(game.missionSub, W - 34, 70);

  if (game.warning) {
    label(ctx, game.warning, W / 2, 138, "#ff6b6b", 26);
  }
  if (game.toast) {
    label(ctx, game.toast, W / 2, H * 0.30, "#a7f3c9", 30);
  }
}

export function drawScene(ctx, state, game, t) {
  sky(ctx, t);
  sea(ctx, state, t);
  volcano(ctx, state);
  const sorted = [...ISLANDS].sort((a, b) =>
    Math.hypot(b.x - state.x, b.z - state.z) - Math.hypot(a.x - state.x, a.z - state.z));
  for (const isl of sorted) islandShape(ctx, state, isl);
  boats(ctx, state, t);
  lighthouse(ctx, state, t);
  drawRunway(ctx, state, t);
  clouds(ctx, state, t);
  game.rings.forEach((ring, i) => {
    if (i < game.nextRing) return; // ring selesai tidak digambar lagi
    drawRing(ctx, state, ring, i === game.nextRing, false, t);
  });
  aircraft(ctx, state, t);
  hud(ctx, state, game);
  void terrainHeight;
}

export function panel(ctx, title, lines, footer) {
  ctx.fillStyle = "rgba(10,6,28,0.58)";
  ctx.fillRect(0, 0, W, H);
  const pw = 760, ph = 470;
  const px = (W - pw) / 2, py = (H - ph) / 2;
  ctx.fillStyle = "rgba(24,14,52,0.94)";
  ctx.strokeStyle = "#ffb703";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 22);
  ctx.fill(); ctx.stroke();
  label(ctx, title, W / 2, py + 74, "#ffd166", 42);
  lines.forEach((line, i) => {
    label(ctx, line, W / 2, py + 132 + i * 36, i === 0 ? "#ffffff" : "#e8ddff", i === 0 ? 21 : 18);
  });
  if (footer) label(ctx, footer, W / 2, py + ph - 42, "#a7f3c9", 19);
}
