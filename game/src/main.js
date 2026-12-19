// Senja di Selat Sunda — Terbang Rendah
// Game terbang lengkap: lewati 6 ring di atas Selat Sunda saat senja,
// lalu mendarat di landasan Kasemen sebelum gelap. Kontrol keyboard
// dan mouse, fisika sederhana (throttle, pitch, roll, stall, angin),
// skor + combo, dan tiga tingkat kesulitan yang naik tiap ronde.

import { WORLD, RINGS, terrainHeight } from "./world.js";
import { drawScene, panel, W, H } from "./render.js";
import {
  initAudio, setEngine, ringSound, missSound, stallSound,
  touchdownSound, crashSound, toggleMute,
} from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");

const keys = new Set();
let mouseX = W / 2;
let mouseY = H / 2;
let mouseDown = false;

const game = {
  phase: "menu", // menu | fly | landed | crashed | timeout
  round: 1,
  score: 0,
  best: Number(localStorage.getItem("senja-selat-best") || 0),
  combo: 1,
  nextRing: 0,
  ringsDone: 0,
  ringsTotal: RINGS.length,
  rings: RINGS,
  timeLeft: 150,
  wind: 0,
  mission: "",
  missionSub: "",
  warning: "",
  toast: "",
  toastUntil: 0,
  stallBeepAt: 0,
  resultLines: [],
};

const state = {
  x: 0, y: 340, z: 0,
  headingRad: 0,
  headingDeg: 0,
  pitch: 0,
  roll: 0,
  speedKmh: 185,
  throttle: 0.62,
  vy: 0,
};

function resetFlight() {
  state.x = 0;
  state.y = 340;
  state.z = 0;
  state.headingRad = 0;
  state.headingDeg = 0;
  state.pitch = 0;
  state.roll = 0;
  state.speedKmh = 185;
  state.throttle = 0.62;
  state.vy = 0;
  game.nextRing = 0;
  game.ringsDone = 0;
  game.combo = 1;
  game.timeLeft = Math.max(105, 155 - game.round * 12);
  game.wind = (game.round - 1) * 7 * (game.round % 2 ? 1 : -1);
  game.warning = "";
  game.toast = "";
  game.phase = "fly";
}

function toast(text, now) {
  game.toast = text;
  game.toastUntil = now + 2.2;
}

function finish(phase, title, lines, bonus) {
  game.phase = phase;
  game.score += bonus;
  if (game.score > game.best) {
    game.best = game.score;
    localStorage.setItem("senja-selat-best", String(game.best));
  }
  game.resultLines = [title, ...lines, `Skor akhir ${game.score}   •   Terbaik ${game.best}`];
  setEngine(0, 0, false);
}

function update(dt, now) {
  if (game.phase !== "fly") return;

  // --- input kemudi ---
  let pitchInput = 0;
  let rollInput = 0;
  if (keys.has("arrowup") || keys.has("w")) pitchInput -= 1; // hidung turun
  if (keys.has("arrowdown") || keys.has("s")) pitchInput += 1; // hidung naik (tarik)
  if (keys.has("arrowleft") || keys.has("a")) rollInput -= 1;
  if (keys.has("arrowright") || keys.has("d")) rollInput += 1;
  if (mouseDown) {
    rollInput += (mouseX - W / 2) / (W / 2);
    pitchInput += (mouseY - H / 2) / (H / 2);
  }
  if (keys.has("shift")) state.throttle = Math.min(1, state.throttle + dt * 0.55);
  if (keys.has("control") || keys.has(" ")) state.throttle = Math.max(0.08, state.throttle - dt * 0.7);

  state.roll += (Math.max(-1, Math.min(1, rollInput)) * 0.85 - state.roll) * Math.min(1, dt * 4.5);
  state.pitch += (Math.max(-1, Math.min(1, pitchInput)) * 0.42 - state.pitch) * Math.min(1, dt * 3.6);

  // --- fisika sederhana ---
  const targetSpeed = 70 + state.throttle * 235 - state.pitch * 95;
  state.speedKmh += (targetSpeed - state.speedKmh) * Math.min(1, dt * 0.55);
  const speedMs = state.speedKmh / 3.6;
  const stalled = state.speedKmh < 105;
  state.vy = state.pitch * speedMs * 0.62 - (stalled ? 26 : 0);
  state.headingRad += state.roll * dt * 0.62;
  state.headingDeg = (state.headingRad * 180) / Math.PI;
  state.x += Math.sin(state.headingRad) * speedMs * dt + game.wind * dt;
  state.z += Math.cos(state.headingRad) * speedMs * dt;
  state.y += state.vy * dt;
  state.y = Math.min(state.y, 1250);

  game.warning = stalled ? "⚠ STALL — turunkan hidung, tambah throttle (Shift)" : "";
  if (stalled && now > game.stallBeepAt) {
    stallSound();
    game.stallBeepAt = now + 0.9;
  }

  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    finish("timeout", "🌆 Gelap tiba", [
      `Ring dilewati ${game.ringsDone} dari ${game.ringsTotal}.`,
      "Lampu landasan Kasemen padam untuk malam ini.",
    ], 0);
    return;
  }

  // --- ring berikutnya ---
  if (game.nextRing < RINGS.length) {
    const ring = RINGS[game.nextRing];
    game.mission = `Lewati ring ${game.nextRing + 1} dari ${RINGS.length}`;
    game.missionSub = "Ikuti ring emas • combo naik bila bersih";
    if (state.z >= ring.z - 14 && state.z <= ring.z + speedMs * dt + 14) {
      const dist = Math.hypot(state.x - ring.x, state.y - ring.y);
      if (dist <= ring.r) {
        const gained = 150 * game.combo;
        game.score += gained;
        game.ringsDone += 1;
        toast(`◎ Ring bersih! +${gained}`, now);
        ringSound(game.combo);
        game.combo = Math.min(6, game.combo + 1);
      } else {
        toast("Ring terlewat — combo putus", now);
        missSound();
        game.combo = 1;
      }
      game.nextRing += 1;
    }
  } else {
    game.mission = "Mendarat di landasan Kasemen";
    game.missionSub = "Sejajar garis tengah • sentuh pelan < 165 km/jam";
  }

  // --- tanah / laut / landasan ---
  const ground = terrainHeight(state.x, state.z);
  const r = WORLD.runway;
  const onRunway =
    Math.abs(state.x - r.x) <= r.width / 2 &&
    state.z >= r.z && state.z <= r.z + r.length;
  if (state.y <= ground + 6) {
    if (onRunway && game.nextRing >= RINGS.length) {
      const soft = Math.abs(state.vy) < 9 && state.speedKmh < 175;
      const bonus = soft ? 600 : 300;
      touchdownSound(soft);
      finish("landed", soft ? "🛬 Pendaratan mulus!" : "🛬 Mendarat, agak keras", [
        `Ring ${game.ringsDone}/${game.ringsTotal} • kecepatan sentuh ${Math.round(state.speedKmh)} km/jam`,
        soft ? "Roda menyentuh aspal seperti kapas." : "Pesawat utuh, pilot berkeringat.",
        `Bonus pendaratan +${bonus}`,
      ], bonus);
    } else if (onRunway) {
      crashSound();
      finish("crashed", "💥 Mendarat terlalu dini", [
        "Landasan dicapai sebelum semua ring dilewati.",
        `Ring baru ${game.ringsDone} dari ${game.ringsTotal}.`,
      ], 0);
    } else {
      crashSound();
      finish("crashed", ground > 8 ? "💥 Menabrak pulau" : "💥 Mendarat di laut", [
        `Ketinggian habis di ${Math.round(state.speedKmh)} km/jam.`,
        "Jaga altitude di atas terrain dan air.",
      ], 0);
    }
    return;
  }

  if (game.toast && now > game.toastUntil) game.toast = "";
  setEngine(state.throttle, state.speedKmh, true);
}

function draw(now) {
  const t = shotMode ? 14.25 : now;
  drawScene(ctx, state, game, t);
  if (game.phase === "menu") {
    panel(ctx, "Senja di Selat Sunda", [
      "Terbang rendah di atas Selat Sunda saat matahari terbenam.",
      "Lewati 6 ring emas di atas pulau-pulau dan mercusuar Anyer,",
      "lalu mendarat di landasan Kasemen sebelum gelap tiba.",
      "",
      "← → / A D  belok (roll)      ↑ ↓ / W S  hidung turun / naik",
      "Shift  throttle naik      Spasi  throttle turun      M  suara",
      "Tahan mouse untuk mengemudi ke arah kursor.",
      `Skor terbaik ${game.best}   •   Ronde ${game.round} (angin makin kencang)`,
    ], "Klik atau tekan Enter untuk lepas landas");
  } else if (game.phase !== "fly") {
    panel(ctx, game.resultLines[0] || "Selesai", game.resultLines.slice(1), "Enter / klik — terbang lagi (ronde berikutnya)");
  }
}

// --- panggung screenshot (?shot=) : pose tetap, render asli game ---
function stageShot(mode) {
  game.phase = "fly";
  game.score = 1050;
  game.combo = 4;
  game.timeLeft = 96;
  game.wind = 7;
  if (mode === "start") {
    game.phase = "fly";
    game.score = 0; game.combo = 1;
    state.x = -40; state.y = 335; state.z = 560;
    state.roll = 0.16; state.pitch = 0.04;
    state.speedKmh = 205; state.throttle = 0.70;
    game.nextRing = 0; game.ringsDone = 0;
    game.mission = "Lewati ring 1 dari 6";
    game.missionSub = "Ikuti ring emas • combo naik bila bersih";
  } else if (mode === "play") {
    state.x = -140; state.y = 400; state.z = 1380;
    state.roll = -0.34; state.pitch = 0.10;
    state.speedKmh = 224; state.throttle = 0.78;
    game.nextRing = 1; game.ringsDone = 1;
    game.mission = "Lewati ring 2 dari 6";
    game.missionSub = "Ikuti ring emas • combo naik bila bersih";
    game.toast = "◎ Ring bersih! +300";
  } else if (mode === "ring") {
    state.x = 330; state.y = 318; state.z = 2380;
    state.roll = 0.22; state.pitch = -0.04;
    state.speedKmh = 238; state.throttle = 0.84;
    game.nextRing = 2; game.ringsDone = 2;
    game.mission = "Lewati ring 3 dari 6";
    game.missionSub = "Mercusuar Anyer di kiri • jaga altitude";
  } else if (mode === "land") {
    state.x = 10; state.y = 175; state.z = 4680;
    state.roll = 0.05; state.pitch = -0.06;
    state.speedKmh = 158; state.throttle = 0.34;
    game.nextRing = 6; game.ringsDone = 6;
    game.score = 2400;
    game.mission = "Mendarat di landasan Kasemen";
    game.missionSub = "Sejajar garis tengah • sentuh pelan < 165 km/jam";
  }
  state.headingDeg = state.headingRad * 180 / Math.PI;
  draw(14.25);
}

let last = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!shotMode) {
    update(dt, now);
    draw(now);
  }
  requestAnimationFrame(frame);
}

function startOrRestart() {
  initAudio();
  if (game.phase === "menu") {
    game.score = 0;
    resetFlight();
  } else if (game.phase !== "fly") {
    if (game.phase === "landed") game.round += 1;
    game.score = 0;
    resetFlight();
  }
}

window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  keys.add(key);
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) e.preventDefault();
  if (key === "enter") startOrRestart();
  if (key === "m") toggleMute();
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("mousedown", (e) => {
  mouseDown = true;
  const rect = canvas.getBoundingClientRect();
  mouseX = (e.clientX - rect.left) * (W / rect.width);
  mouseY = (e.clientY - rect.top) * (H / rect.height);
  if (game.phase !== "fly") startOrRestart();
  else initAudio();
});
window.addEventListener("mouseup", () => { mouseDown = false; });
canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = (e.clientX - rect.left) * (W / rect.width);
  mouseY = (e.clientY - rect.top) * (H / rect.height);
});
canvas.addEventListener("touchstart", (e) => {
  e.preventDefault();
  mouseDown = true;
  if (game.phase !== "fly") startOrRestart();
}, { passive: false });
canvas.addEventListener("touchend", () => { mouseDown = false; });

if (shotMode) stageShot(shotMode);
else {
  game.mission = "Lewati ring 1 dari 6";
  game.missionSub = "Ikuti ring emas • combo naik bila bersih";
  requestAnimationFrame(frame);
}
