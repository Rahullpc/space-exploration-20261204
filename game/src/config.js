// Semua angka tuning, warna, dan data dunia "Kartografer Kepulauan Bintang" dalam
// satu tempat. Peta bermain adalah satu bidang tetap 1280x720: seluruh gugus bintang
// terlihat dalam satu frame, jadi renderer tidak perlu kamera.
export const FIELD = { width: 1280, height: 720 };

/** Langkah simulasi tetap, dalam detik: 60 update per detik apa pun laju layar. */
export const STEP = 1 / 60;

/** Satu Sol = 6 detik nyata; misi berakhir saat Sol habis. */
export const MISSION_SOL = 30;
export const SECONDS_PER_SOL = 6;

export const SHIP = {
  radius: 14,
  accel: 300,
  maxSpeed: 330,
  drag: 0.55,
  thrustFuelPerSecond: 2,
  flareFuelMultiplier: 2,
};

export const SCAN = {
  range: 78,
  seconds: 1.4,
  fuelCost: 2,
};

export const HULL_MAX = 100;
export const FUEL_MAX = 100;
export const ASTEROID_HIT_DAMAGE = 8;
export const REFUEL_RATE = 26;

/** Suar surya: tiap interval, selama durasi ini pemindaian mati dan bahan bakar boros. */
export const FLARE = { firstAt: 42, interval: 48, duration: 7, fuelMultiplier: 2 };

/** Sabuk asteroid: cincin di sekitar pusat peta, tempat batu-batu melayang. */
export const BELT = { cx: 640, cy: 360, inner: 235, outer: 305, count: 14 };

export const PLANETS = [
  {
    id: 'pelita', name: 'Stasiun Pelita', kind: 'station',
    x: 128, y: 606, radius: 26,
    blurb: 'Pangkalan survei. Isi bahan bakar di sini.',
    resource: null, amount: 0,
  },
  {
    id: 'rinjani', name: 'Rinjani', kind: 'rock',
    x: 296, y: 208, radius: 34,
    blurb: 'Gunung batu menjulang, kawah tua penuh titanium.',
    resource: 'Titanium', amount: 6,
  },
  {
    id: 'bromo', name: 'Bromo', kind: 'volcano',
    x: 460, y: 120, radius: 30,
    blurb: 'Bumi berapi aktif; laharnya mengeras jadi titanium.',
    resource: 'Titanium', amount: 5,
  },
  {
    id: 'karimun', name: 'Karimun', kind: 'ice',
    x: 920, y: 168, radius: 38,
    blurb: 'Laut beku berkilau; es air di bawah keraknya.',
    resource: 'Es Air', amount: 8,
  },
  {
    id: 'sumbawa', name: 'Sumbawa', kind: 'gas',
    x: 1070, y: 380, radius: 52,
    blurb: 'Raksasa gas berpita; awannya kaya helium-3.',
    resource: 'Helium-3', amount: 7,
  },
  {
    id: 'ternate', name: 'Ternate', kind: 'jungle',
    x: 820, y: 610, radius: 36,
    blurb: 'Hutan lumut raksasa di bawah kabut hijau.',
    resource: 'Es Air', amount: 6,
  },
  {
    id: 'karang', name: 'Lembah Karang', kind: 'ruins',
    x: 380, y: 540, radius: 30,
    blurb: 'Reruntuhan kuno. Ada yang terkubur di sini.',
    resource: 'Titanium', amount: 4,
    chain: 'map',
  },
  {
    id: 'terapung', name: 'Pulau Terapung', kind: 'hidden',
    x: 1006, y: 120, radius: 24,
    blurb: 'Pulau yang tak ada di peta lama; kristalnya bernyanyi.',
    resource: 'Kristal Lintang', amount: 3,
    hidden: true,
  },
];

export const PALETTE = {
  backdrop: '#05070f',
  deep: '#0a1024',
  nebulaA: '#1d2f5e',
  nebulaB: '#3a1d4e',
  nebulaC: '#123a33',
  text: '#eef3ff',
  muted: '#9fb0d0',
  gold: '#f2c94c',
  teal: '#4fe3c1',
  coral: '#ff7a6b',
  ice: '#8fd8ff',
  panel: 'rgba(10, 16, 36, 0.88)',
  panelLine: '#2c3a5e',
  ship: '#e8f4ff',
  shipAccent: '#f2c94c',
  flare: '#ffb347',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Rekor terbaik disimpan di browser ini saja. */
export const BEST_KEY = 'kepulauan-bintang.best';
