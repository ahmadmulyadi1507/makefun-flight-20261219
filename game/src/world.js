// Dunia Selat Sunda versi game: laut, pulau-pulau, kerucut Krakatau,
// pantai Banten, mercusuar Anyer, dan landasan kecil di Kasemen.
// Semua koordinat dalam meter dunia; pesawat terbang di bidang x/z
// dengan ketinggian y. Sumbu z bertambah ke utara (arah terbang awal).

export const WORLD = {
  seaLevel: 0,
  runway: { x: 0, z: 5200, length: 900, width: 46, heading: 0 },
  lighthouse: { x: -1450, z: 2600, height: 190 },
  volcano: { x: -2600, z: 6800, radius: 1500, height: 780 },
};

// Pulau-pulau tetap: lingkaran dengan tinggi puncak.
export const ISLANDS = [
  { x: -900, z: 900, r: 620, h: 120, name: "Pulau Panjang" },
  { x: 1150, z: 1500, r: 520, h: 95, name: "Pulau Lima" },
  { x: -1750, z: 3300, r: 700, h: 150, name: "Pulau Sangiang" },
  { x: 1500, z: 3400, r: 640, h: 110, name: "Tanjung Pontang" },
  { x: 900, z: 4700, r: 480, h: 80, name: "Pulau Burung" },
  { x: -1200, z: 5400, r: 560, h: 130, name: "Pulau Tunda" },
];

// Ring target yang harus dilewati berurutan sebelum mendarat.
export const RINGS = [
  { x: 0, y: 320, z: 1100, r: 95 },
  { x: -420, y: 420, z: 1900, r: 90 },
  { x: 380, y: 300, z: 2700, r: 88 },
  { x: -260, y: 520, z: 3500, r: 85 },
  { x: 220, y: 380, z: 4250, r: 82 },
  { x: 0, y: 240, z: 4850, r: 80 },
];

// Perahu nelayan dengan lampu: titik-titik cahaya di laut senja.
export const BOATS = [];
{
  let seed = 20261219;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 46; i++) {
    BOATS.push({
      x: -2400 + rnd() * 4800,
      z: 300 + rnd() * 5600,
      drift: 2 + rnd() * 5,
      phase: rnd() * Math.PI * 2,
    });
  }
}

// Awan senja yang melayang pelan.
export const CLOUDS = [];
{
  let seed = 99173;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 38; i++) {
    CLOUDS.push({
      x: -3200 + rnd() * 6400,
      y: 620 + rnd() * 520,
      z: 200 + rnd() * 7000,
      w: 260 + rnd() * 520,
      drift: 3 + rnd() * 6,
    });
  }
}

// Tinggi terrain di satu titik: pulau + gunung + pantai timur (x besar).
export function terrainHeight(x, z) {
  let h = 0;
  for (const isl of ISLANDS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d < isl.r) {
      const t = 1 - d / isl.r;
      h = Math.max(h, isl.h * t * t * (3 - 2 * t));
    }
  }
  const v = WORLD.volcano;
  const dv = Math.hypot(x - v.x, z - v.z);
  if (dv < v.radius) {
    const t = 1 - dv / v.radius;
    h = Math.max(h, v.height * Math.pow(t, 1.6));
  }
  // Daratan Banten di sisi timur jauh.
  if (x > 2100) h = Math.max(h, Math.min(90, (x - 2100) * 0.09));
  // Apron landasan diratakan.
  const r = WORLD.runway;
  if (Math.abs(x - r.x) < 260 && z > r.z - 500 && z < r.z + r.length + 320) {
    h = Math.min(h, 4);
  }
  return h;
}

export function headingName(deg) {
  const names = ["U", "TL", "T", "TG", "S", "BD", "B", "BL"];
  return names[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}
