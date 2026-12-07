// Aturan dan keadaan permainan, tanpa gambar dan tanpa browser: kapal survei, bahan
// bakar, lambung, waktu (Sol), pemindaian planet, rantai penemuan, sabuk asteroid dan
// suar surya. step() memajukan satu langkah tetap dan mengembalikan apa yang terjadi
// sebagai bit flag, agar pemanggil bisa bereaksi (bunyi, pengumuman) tanpa dunia tahu
// soal layar atau suara.
import {
  ASTEROID_HIT_DAMAGE, BELT, FIELD, FLARE, FUEL_MAX, HULL_MAX, MISSION_SOL,
  PLANETS, REFUEL_RATE, SCAN, SECONDS_PER_SOL, SHIP,
} from './config.js';

export const EVENT_SCAN = 1;
export const EVENT_DISCOVER = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WIN = 16;
export const EVENT_FLARE = 32;

const RESOURCE_NAMES = ['Titanium', 'Es Air', 'Helium-3', 'Kristal Lintang'];

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const ship = { x: 128, y: 540, vx: 0, vy: 0, angle: -Math.PI / 2, invulnerable: 0 };
  const planets = PLANETS.map((p) => ({ ...p, surveyed: false, revealed: !p.hidden }));
  const asteroids = [];
  for (let i = 0; i < BELT.count; i += 1) {
    const angle = random() * Math.PI * 2;
    asteroids.push({
      angle,
      radius: BELT.inner + random() * (BELT.outer - BELT.inner),
      speed: (0.02 + random() * 0.03) * (random() < 0.5 ? 1 : -1),
      size: 6 + random() * 9,
      rot: random() * Math.PI * 2,
      spin: (random() - 0.5) * 1.2,
    });
  }
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * FIELD.height, r: 0.5 + random() * 1.4, tw: random() * Math.PI * 2 });
  }
  const particles = [];
  const state = {
    ship, planets, asteroids, stars, particles,
    fuel: FUEL_MAX, hull: HULL_MAX, sol: MISSION_SOL, elapsed: 0,
    resources: { Titanium: 0, 'Es Air': 0, 'Helium-3': 0, 'Kristal Lintang': 0 },
    log: [],
    scan: { planet: null, progress: 0 },
    course: null,
    deepScan: false,
    flare: { active: false, timer: FLARE.firstAt, left: 0 },
    over: false, overReason: '', won: false,
    surveyedCount: 0, thrusting: false, refuelNote: false,
  };

  function pushLog(text) {
    state.log.push(text);
    if (state.log.length > 8) state.log.shift();
  }

  function reset() {
    ship.x = 128; ship.y = 540; ship.vx = 0; ship.vy = 0; ship.angle = -Math.PI / 2; ship.invulnerable = 0;
    for (const p of planets) { p.surveyed = false; p.revealed = !p.hidden; }
    state.fuel = FUEL_MAX; state.hull = HULL_MAX; state.sol = MISSION_SOL; state.elapsed = 0;
    for (const name of RESOURCE_NAMES) state.resources[name] = 0;
    state.log.length = 0;
    state.scan.planet = null; state.scan.progress = 0;
    state.course = null; state.deepScan = false;
    state.flare.active = false; state.flare.timer = FLARE.firstAt; state.flare.left = 0;
    state.over = false; state.overReason = ''; state.won = false;
    state.surveyedCount = 0; state.thrusting = false; state.refuelNote = false;
    state.particles.length = 0;
    pushLog('SOL 30 — Berangkat dari Stasiun Pelita.');
    pushLog('Peta Kepulauan Bintang: 7 situs menunggu.');
  }

  function nearestScannable() {
    let best = null;
    let bestDist = Infinity;
    for (const p of planets) {
      if (!p.revealed || p.surveyed || p.kind === 'station') continue;
      const d = distance(ship.x, ship.y, p.x, p.y) - p.radius;
      if (d < SCAN.range && d < bestDist) { best = p; bestDist = d; }
    }
    return best;
  }

  function completeScan(planet) {
    planet.surveyed = true;
    state.surveyedCount += 1;
    if (planet.resource) state.resources[planet.resource] += planet.amount;
    let events = EVENT_SCAN;
    if (planet.chain === 'map') {
      state.deepScan = true;
      const hidden = planets.find((p) => p.hidden);
      if (hidden) hidden.revealed = true;
      pushLog('PETA KUNO ditemukan!');
      pushLog('Pemindai Dalam aktif — sinyal utara.');
      events |= EVENT_DISCOVER;
    } else if (planet.id === 'terapung') {
      pushLog('PULAU TERAPUNG terpetakan!');
      events |= EVENT_DISCOVER;
    } else {
      pushLog(`${planet.name} disurvei: ${planet.resource} +${planet.amount}.`);
    }
    const total = planets.filter((p) => p.kind !== 'station').length;
    if (state.surveyedCount >= total) {
      state.won = true;
      state.over = true;
      state.overReason = 'win';
      pushLog('PETA KEPULAUAN LENGKAP!');
      events |= EVENT_WIN;
    }
    return events;
  }

  function spawnParticle(x, y, vx, vy, life, color) {
    if (particles.length > 120) return;
    particles.push({ x, y, vx, vy, life, maxLife: life, color });
  }

  /**
   * Satu langkah tetap. input: { tx, ty } dorong -1..1, scan (tahan Spasi),
   * course (titik klik {x,y} atau null). Dengan course dan tanpa dorong manual,
   * kapal mengemudi sendiri ke titik itu.
   */
  function step(dt, input) {
    if (state.over) return 0;
    let events = 0;
    state.elapsed += dt;
    state.sol = Math.max(0, MISSION_SOL - state.elapsed / SECONDS_PER_SOL);
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    // Suar surya: peringatan, lalu beberapa detik pemindaian mati dan boros bahan bakar.
    const flare = state.flare;
    if (flare.active) {
      flare.left -= dt;
      if (flare.left <= 0) { flare.active = false; flare.timer = FLARE.interval; }
    } else {
      flare.timer -= dt;
      if (flare.timer <= 0) {
        flare.active = true;
        flare.left = FLARE.duration;
        events |= EVENT_FLARE;
        pushLog('SUAR SURYA! Pemindaian mati.');
      }
    }

    // Dorong: keyboard mengalahkan kursus; kursus mengemudi sendiri bila diam.
    let ax = 0;
    let ay = 0;
    const manual = input.tx !== 0 || input.ty !== 0;
    if (manual) {
      state.course = null;
      const len = Math.hypot(input.tx, input.ty) || 1;
      ax = (input.tx / len) * SHIP.accel;
      ay = (input.ty / len) * SHIP.accel;
    } else if (state.course) {
      const dx = state.course.x - ship.x;
      const dy = state.course.y - ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 18) state.course = null;
      else {
        const want = Math.min(SHIP.maxSpeed * 0.8, dist * 1.6);
        ax = (dx / dist) * want * 2.2 - ship.vx * 2.2;
        ay = (dy / dist) * want * 2.2 - ship.vy * 2.2;
        const aLen = Math.hypot(ax, ay);
        if (aLen > SHIP.accel) { ax = (ax / aLen) * SHIP.accel; ay = (ay / aLen) * SHIP.accel; }
      }
    }
    const thrusting = (ax !== 0 || ay !== 0) && state.fuel > 0;
    state.thrusting = thrusting;
    if (thrusting) {
      const burn = SHIP.thrustFuelPerSecond * (flare.active ? FLARE.fuelMultiplier : 1) * dt;
      state.fuel = Math.max(0, state.fuel - burn);
      ship.vx += ax * dt;
      ship.vy += ay * dt;
      ship.angle = Math.atan2(ay, ax);
      const backX = ship.x - Math.cos(ship.angle) * 16;
      const backY = ship.y - Math.sin(ship.angle) * 16;
      spawnParticle(backX, backY, -Math.cos(ship.angle) * 60 + (random() - 0.5) * 40, -Math.sin(ship.angle) * 60 + (random() - 0.5) * 40, 0.35, '#ffb347');
    }
    ship.vx *= Math.max(0, 1 - SHIP.drag * dt);
    ship.vy *= Math.max(0, 1 - SHIP.drag * dt);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) { ship.vx = (ship.vx / speed) * SHIP.maxSpeed; ship.vy = (ship.vy / speed) * SHIP.maxSpeed; }
    ship.x = Math.min(FIELD.width - 8, Math.max(8, ship.x + ship.vx * dt));
    ship.y = Math.min(FIELD.height - 8, Math.max(8, ship.y + ship.vy * dt));

    // Isi bahan bakar di dekat Stasiun Pelita.
    const station = planets[0];
    if (distance(ship.x, ship.y, station.x, station.y) < station.radius + 46) {
      if (state.fuel < FUEL_MAX) {
        state.fuel = Math.min(FUEL_MAX, state.fuel + REFUEL_RATE * dt);
        if (state.fuel >= FUEL_MAX && !state.refuelNote) {
          state.refuelNote = true;
          pushLog('Tangki penuh di Stasiun Pelita.');
        }
      }
    } else if (state.fuel < FUEL_MAX - 5) state.refuelNote = false;

    // Sabuk asteroid melayang; tabrakan melukai lambung dan memantulkan kapal.
    for (const a of asteroids) {
      a.angle += a.speed * dt;
      a.rot += a.spin * dt;
      const axp = BELT.cx + Math.cos(a.angle) * a.radius;
      const ayp = BELT.cy + Math.sin(a.angle) * a.radius * 0.82;
      if (ship.invulnerable === 0 && distance(ship.x, ship.y, axp, ayp) < a.size * 0.75 + SHIP.radius - 2) {
        state.hull = Math.max(0, state.hull - ASTEROID_HIT_DAMAGE);
        ship.invulnerable = 2;
        const dx = ship.x - axp;
        const dy = ship.y - ayp;
        const len = Math.hypot(dx, dy) || 1;
        ship.vx = (dx / len) * 240;
        ship.vy = (dy / len) * 240;
        pushLog(`Tabrakan asteroid! Lambung -${ASTEROID_HIT_DAMAGE}.`);
        events |= EVENT_HIT;
        for (let i = 0; i < 10; i += 1) {
          spawnParticle(ship.x, ship.y, (random() - 0.5) * 220, (random() - 0.5) * 220, 0.5, '#ff7a6b');
        }
      }
    }

    // Pemindaian: tahan Spasi di dekat planet yang belum disurvei.
    const target = nearestScannable();
    if (input.scan && target && !flare.active && state.fuel > 0) {
      if (state.scan.planet !== target) { state.scan.planet = target; state.scan.progress = 0; }
      state.scan.progress += dt / SCAN.seconds;
      state.fuel = Math.max(0, state.fuel - (SCAN.fuelCost / SCAN.seconds) * dt);
      if (random() < dt * 6) {
        spawnParticle(target.x + (random() - 0.5) * target.radius, target.y + (random() - 0.5) * target.radius, 0, -30, 0.4, '#4fe3c1');
      }
      if (state.scan.progress >= 1) {
        state.scan.planet = null;
        state.scan.progress = 0;
        events |= completeScan(target);
      }
    } else {
      state.scan.planet = null;
      state.scan.progress = 0;
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Akhir misi: bahan bakar habis, lambung hancur, atau Sol habis.
    if (!state.over) {
      if (state.fuel <= 0) { state.over = true; state.overReason = 'fuel'; events |= EVENT_OVER; pushLog('Bahan bakar habis — kapal hanyut.'); }
      else if (state.hull <= 0) { state.over = true; state.overReason = 'hull'; events |= EVENT_OVER; pushLog('Lambung hancur — misi berakhir.'); }
      else if (state.sol <= 0) { state.over = true; state.overReason = 'time'; events |= EVENT_OVER; pushLog('SOL 0 — waktu survei habis.'); }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
