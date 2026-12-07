// Adegan screenshot di balik ?shot=cover|jelajah|scan|penemuan. Setiap adegan memainkan
// aturan yang sebenarnya dari dunia baru, dikemudikan autopilot sederhana (terbang ke
// planet terdekat yang belum disurvei, isi bahan bakar di stasiun bila menipis, tahan
// Spasi saat sudah dalam jangkauan pindai), sehingga frame adalah apa yang sungguh
// terlihat dalam permainan dan benih yang sama selalu memberi frame yang sama.
import { BELT, SCAN, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;
const COVER_MIN_SURVEYED = 3;
const COVER_LIMIT_SECONDS = 240;
const JELAJAH_SECONDS = 26;
const SCAN_LIMIT_SECONDS = 240;
const END_LIMIT_SECONDS = 600;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Kemudi otomatis: ke planet terdekat yang belum disurvei (atau ke Stasiun Pelita bila
 * bahan bakar menipis), lalu berhenti di tempat dan memindai.
 */
function autopilot(state) {
  const ship = state.ship;
  const station = state.planets[0];
  let target = null;
  // Isi bahan bakar dengan histeresis: berangkat ke stasiun bila menipis, dan tetap
  // di sana sampai tangki hampir penuh — kalau tidak kapal bolak-balik tanpa sempat memindai.
  const nearStation = Math.hypot(ship.x - station.x, ship.y - station.y) < 120;
  if (state.fuel < 20 || (nearStation && state.fuel < 85)) {
    target = station;
  } else {
    let best = Infinity;
    for (const p of state.planets) {
      if (!p.revealed || p.surveyed || p.kind === 'station') continue;
      const d = Math.hypot(p.x - ship.x, p.y - ship.y);
      if (d < best) { best = d; target = p; }
    }
  }
  if (!target) return { tx: 0, ty: 0, scan: false };
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const arrive = target.kind === 'station' ? target.radius + 30 : target.radius + SCAN.range - 20;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (dist < arrive + 10 && speed < 60) {
    return {
      tx: clamp(-ship.vx / 60, -1, 1),
      ty: clamp(-ship.vy / 60, -1, 1),
      scan: target.kind !== 'station',
    };
  }
  const want = Math.min(260, dist * 1.4);
  let ax = (dx / dist) * want - ship.vx;
  let ay = (dy / dist) * want - ship.vy;
  // Menghindar: batu sabuk yang terlalu dekat mendorong kemudi ke samping.
  for (const a of state.asteroids) {
    const apx = BELT.cx + Math.cos(a.angle) * a.radius;
    const apy = BELT.cy + Math.sin(a.angle) * a.radius * 0.82;
    const adx = ship.x - apx;
    const ady = ship.y - apy;
    const ad = Math.hypot(adx, ady);
    if (ad < 95 && ad > 0.1) {
      const push = ((95 - ad) / 95) * 320;
      ax += (adx / ad) * push;
      ay += (ady / ad) * push;
    }
  }
  const len = Math.hypot(ax, ay) || 1;
  const mag = Math.min(1, len / 200);
  return { tx: (ax / len) * mag, ty: (ay / len) * mag, scan: false };
}

function stepPilot(world, seconds) {
  const events = world.step(SAMPLE, autopilot(world.state));
  return events;
}

/**
 * Atur `world` ke adegan bernama (cover, jelajah, scan atau penemuan; nama lain adalah
 * cover) dan kembalikan layar yang digambar di atasnya serta rekor terbaik yang tampil.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'jelajah') {
    for (let t = 0; t < JELAJAH_SECONDS / SAMPLE; t += 1) {
      if (stepPilot(world, 0) & EVENT_OVER) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.surveyedCount };
  }
  if (name === 'scan') {
    for (let t = 0; t < SCAN_LIMIT_SECONDS / SAMPLE; t += 1) {
      stepPilot(world, 0);
      const scan = world.state.scan;
      if (scan.planet && scan.progress > 0.55) break;
      if (world.state.over) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.surveyedCount };
  }
  if (name === 'penemuan') {
    for (let t = 0; t < END_LIMIT_SECONDS / SAMPLE; t += 1) {
      const events = stepPilot(world, 0);
      if (events & EVENT_WIN) break;
      if (events & EVENT_OVER) break;
    }
    const over = world.state.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.surveyedCount };
  }
  // cover: terbang dan survei sampai log terisi dan sumber daya terkumpul.
  for (let t = 0; t < COVER_LIMIT_SECONDS / SAMPLE; t += 1) {
    stepPilot(world, 0);
    if (world.state.surveyedCount >= COVER_MIN_SURVEYED && !world.state.scan.planet) {
      // Berhenti saat kapal sedang melaju ke situs berikutnya: peta, kapal, angka
      // sumber daya dan log semua tampak dalam satu frame.
      const speed = Math.hypot(world.state.ship.vx, world.state.ship.vy);
      if (speed > 120) break;
    }
    if (world.state.over) break;
  }
  return { screen: SCREEN_PLAY, best: world.state.surveyedCount };
}
