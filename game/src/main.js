// Boot dan satu loop: input dibaca tiap frame, dunia maju dalam langkah tetap 1/60 dtk
// (beberapa dalam frame yang lambat, tidak ada dalam frame yang cepat), dan renderer
// melukis apa yang ada. Permainan berpindah di antara empat layar: judul, main, jeda,
// dan selesai (menang atau kalah).
//
// ?seed=N menetapkan pola permainan. ?shot=cover|jelajah|scan|penemuan (dengan &seed=N)
// menampilkan adegan itu, bukan menjalankan loop, melukisnya dua kali dan menyetel
// window.__shotReady untuk screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_DISCOVER, EVENT_FLARE, EVENT_HIT, EVENT_OVER, EVENT_SCAN, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** Frame terpanjang yang dikejar loop; jeda yang lebih lama (tab tersembunyi) dibuang. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Penyimpanan bisa mati (jendela privat): rekor terbaik hanya bertahan kunjungan ini.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastScanTick = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Bermain. Petakan 7 situs sebelum Sol habis.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.surveyedCount > best) {
      best = world.state.surveyedCount;
      saveBest(best);
    }
    if (world.state.won) audio.win();
    else audio.over();
    announce(world.state.won
      ? `Peta lengkap! ${world.state.surveyedCount} dari 7 situs terpetakan.`
      : `Misi berakhir. ${world.state.surveyedCount} dari 7 situs terpetakan.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.setThrust(false);
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Bermain.');
    }
    const course = input.takeCourse();
    if (course && screen === SCREEN_PLAY) world.state.course = course;
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const thrust = input.thrust();
    const events = world.step(STEP, { tx: thrust.x, ty: thrust.y, scan: input.scanning() });
    audio.setThrust(world.state.thrusting && screen === SCREEN_PLAY);
    if (events & EVENT_SCAN) audio.scanDone();
    if (events & EVENT_DISCOVER) audio.discover();
    if (events & EVENT_HIT) {
      audio.hit();
      announce(`Tabrakan asteroid. Lambung ${Math.ceil(world.state.hull)}.`);
    }
    if (events & EVENT_FLARE) {
      audio.flare();
      announce('Suar surya! Pemindaian mati.');
    }
    if (events & (EVENT_OVER | EVENT_WIN)) endGame();
    else if (world.state.scan.planet && world.state.elapsed - lastScanTick > 0.3) {
      lastScanTick = world.state.elapsed;
      audio.scanTick();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Meninggalkan tab menjeda permainan yang sedang berjalan, bukan membiarkan Sol habis tanpa terlihat.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.setThrust(false);
      announce('Jeda.');
    }
  });

  announce('Kartografer Kepulauan Bintang. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
