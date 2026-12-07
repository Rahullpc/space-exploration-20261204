// Gambar saja: keadaan dunia dan layar masuk, piksel keluar. Bidang 1280x720 diskalakan
// agar pas di jendela dan dipusatkan; semua seni digambar dari kode canvas (bintang,
// nebula, planet, kapal) tanpa satu pun file gambar.
import { BELT, FIELD, FONT, MISSION_SOL, PALETTE, SCAN } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const LOG_LINES = 6;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function nebula(x, y, r, color) {
    const g = context.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(5,7,15,0)');
    context.fillStyle = g;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function drawSky(state) {
    const g = context.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, '#070b1d');
    g.addColorStop(0.55, PALETTE.deep);
    g.addColorStop(1, '#05070f');
    context.fillStyle = g;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    nebula(240, 140, 260, 'rgba(29,47,94,0.55)');
    nebula(1050, 620, 300, 'rgba(58,29,78,0.5)');
    nebula(980, 120, 220, 'rgba(18,58,51,0.45)');
    nebula(420, 640, 200, 'rgba(29,47,94,0.35)');
    for (const s of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.elapsed * 2 + s.tw);
      context.globalAlpha = twinkle;
      circle(s.x, s.y, s.r, '#dfe9ff');
    }
    context.globalAlpha = 1;
    // Cincin sabuk asteroid, tipis, sebagai penanda bahaya.
    context.strokeStyle = 'rgba(160,170,200,0.14)';
    context.lineWidth = 34;
    context.beginPath();
    context.ellipse(BELT.cx, BELT.cy, (BELT.inner + BELT.outer) / 2, ((BELT.inner + BELT.outer) / 2) * 0.82, 0, 0, Math.PI * 2);
    context.stroke();
    context.lineWidth = 1;
    text('SABUK ASTEROID', BELT.cx, BELT.cy + 252, 11, 'rgba(160,170,200,0.5)', 'center');
  }

  function drawAsteroids(state) {
    for (const a of state.asteroids) {
      const x = BELT.cx + Math.cos(a.angle) * a.radius;
      const y = BELT.cy + Math.sin(a.angle) * a.radius * 0.82;
      context.save();
      context.translate(x, y);
      context.rotate(a.rot);
      context.fillStyle = '#6d7488';
      context.beginPath();
      for (let i = 0; i < 7; i += 1) {
        const ang = (i / 7) * Math.PI * 2;
        const rr = a.size * (0.75 + 0.25 * Math.sin(i * 2.7));
        if (i === 0) context.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else context.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      context.closePath();
      context.fill();
      context.fillStyle = '#4a5064';
      context.beginPath();
      context.arc(-a.size * 0.2, a.size * 0.15, a.size * 0.3, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }

  function clippedCircle(x, y, r, drawInside) {
    context.save();
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.clip();
    drawInside();
    context.restore();
    context.strokeStyle = 'rgba(255,255,255,0.18)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.stroke();
  }

  function drawPlanet(p, state) {
    if (!p.revealed) return;
    const { x, y, radius: r } = p;
    if (p.kind === 'station') {
      context.strokeStyle = '#c8d4e8';
      context.lineWidth = 5;
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.stroke();
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x, y, r * 0.55, 0, Math.PI * 2);
      context.stroke();
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        context.beginPath();
        context.moveTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55);
        context.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        context.stroke();
      }
      circle(x, y, 5, '#f2c94c');
      const blink = Math.sin(state.elapsed * 4) > 0;
      if (blink) circle(x + r, y - r * 0.5, 3, '#ff5d5d');
      return;
    }
    if (p.kind === 'rock') {
      clippedCircle(x, y, r, () => {
        circle(x, y, r, '#8a5a3b');
        circle(x - r * 0.3, y - r * 0.2, r * 0.28, '#6e452c');
        circle(x + r * 0.35, y + r * 0.3, r * 0.2, '#6e452c');
        circle(x + r * 0.1, y - r * 0.45, r * 0.16, '#5d3a24');
      });
    } else if (p.kind === 'volcano') {
      clippedCircle(x, y, r, () => {
        circle(x, y, r, '#7a2d1d');
        circle(x, y, r * 0.62, '#a03d1e');
        context.strokeStyle = '#ffd23e';
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(x - r * 0.5, y + r * 0.4);
        context.lineTo(x - r * 0.1, y);
        context.lineTo(x + r * 0.4, y + r * 0.5);
        context.stroke();
        circle(x - r * 0.2, y - r * 0.3, r * 0.22, '#ff6b35');
      });
    } else if (p.kind === 'ice') {
      clippedCircle(x, y, r, () => {
        circle(x, y, r, '#7fc4e8');
        circle(x, y - r * 0.55, r * 0.7, '#eaf7ff');
        context.strokeStyle = 'rgba(255,255,255,0.75)';
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(x - r * 0.7, y + r * 0.1);
        context.lineTo(x - r * 0.1, y + r * 0.45);
        context.lineTo(x + r * 0.6, y + r * 0.15);
        context.stroke();
        circle(x + r * 0.4, y - r * 0.2, r * 0.18, '#bfe9ff');
      });
    } else if (p.kind === 'gas') {
      clippedCircle(x, y, r, () => {
        const bands = ['#d8a35d', '#b97e46', '#e8c88f', '#a86f3a', '#e0b878', '#c98f52'];
        for (let i = 0; i < 6; i += 1) {
          context.fillStyle = bands[i];
          context.fillRect(x - r, y - r + (i * 2 * r) / 6, 2 * r, (2 * r) / 6 + 1);
        }
        context.fillStyle = 'rgba(255,120,90,0.85)';
        context.beginPath();
        context.ellipse(x + r * 0.25, y + r * 0.3, r * 0.28, r * 0.16, 0, 0, Math.PI * 2);
        context.fill();
      });
      context.strokeStyle = 'rgba(220,200,160,0.6)';
      context.lineWidth = 3;
      context.beginPath();
      context.ellipse(x, y, r * 1.35, r * 0.32, -0.25, 0, Math.PI * 2);
      context.stroke();
    } else if (p.kind === 'jungle') {
      clippedCircle(x, y, r, () => {
        circle(x, y, r, '#2e7d4f');
        circle(x - r * 0.3, y - r * 0.25, r * 0.4, '#3f9c63');
        circle(x + r * 0.35, y + r * 0.3, r * 0.35, '#256b43');
        context.strokeStyle = 'rgba(255,255,255,0.55)';
        context.lineWidth = 4;
        context.beginPath();
        context.arc(x - r * 0.1, y - r * 0.5, r * 0.4, 0.2, 1.8);
        context.stroke();
      });
    } else if (p.kind === 'ruins') {
      clippedCircle(x, y, r, () => {
        circle(x, y, r, '#5d5470');
        context.fillStyle = '#453d58';
        context.fillRect(x - r * 0.6, y - r * 0.2, r * 0.35, r * 0.8);
        context.fillRect(x - r * 0.05, y - r * 0.55, r * 0.3, r * 0.6);
        context.fillRect(x + r * 0.4, y + r * 0.05, r * 0.3, r * 0.5);
        context.fillStyle = '#f2c94c';
        circle(x - r * 0.42, y - r * 0.35, 2.5, '#f2c94c');
        circle(x + r * 0.1, y - r * 0.7, 2.5, '#f2c94c');
        circle(x + r * 0.55, y - r * 0.1, 2.5, '#f2c94c');
      });
    } else if (p.kind === 'hidden') {
      clippedCircle(x, y, r, () => {
        circle(x, y, r, '#123a33');
        context.fillStyle = '#4fe3c1';
        context.beginPath();
        context.moveTo(x, y - r * 0.8);
        context.lineTo(x + r * 0.35, y + r * 0.2);
        context.lineTo(x - r * 0.35, y + r * 0.2);
        context.closePath();
        context.fill();
        context.fillStyle = '#8ff5dd';
        context.beginPath();
        context.moveTo(x - r * 0.5, y - r * 0.2);
        context.lineTo(x - r * 0.2, y + r * 0.5);
        context.lineTo(x - r * 0.75, y + r * 0.45);
        context.closePath();
        context.fill();
      });
      const tw = 0.5 + 0.5 * Math.sin(state.elapsed * 3);
      context.globalAlpha = tw;
      circle(x + r * 0.8, y - r * 0.7, 2.5, '#ffffff');
      circle(x - r * 0.9, y + r * 0.5, 2, '#ffffff');
      context.globalAlpha = 1;
    }
    // Label nama + status.
    text(p.name.toUpperCase(), x, y - r - 8, 13, PALETTE.text, 'center', true);
    if (p.surveyed) {
      text(`✓ ${p.resource} +${p.amount}`, x, y + r + 16, 12, PALETTE.teal, 'center');
    } else if (p.kind !== 'station') {
      text('BELUM DISURVEI', x, y + r + 16, 11, PALETTE.gold, 'center');
    } else {
      text('ISI BAHAN BAKAR', x, y + r + 16, 11, PALETTE.muted, 'center');
    }
  }

  function drawShip(state) {
    const s = state.ship;
    const blink = s.invulnerable > 0 && Math.floor(s.invulnerable * 10) % 2 === 0;
    if (blink) return;
    context.save();
    context.translate(s.x, s.y);
    context.rotate(s.angle + Math.PI / 2);
    if (state.thrusting) {
      const flick = 14 + Math.sin(state.elapsed * 40) * 5;
      context.fillStyle = '#ffb347';
      context.beginPath();
      context.moveTo(-6, 12);
      context.lineTo(0, 12 + flick + 8);
      context.lineTo(6, 12);
      context.closePath();
      context.fill();
      context.fillStyle = '#ffe08a';
      context.beginPath();
      context.moveTo(-3.5, 12);
      context.lineTo(0, 12 + flick);
      context.lineTo(3.5, 12);
      context.closePath();
      context.fill();
    }
    // Sayap surya kembar.
    context.fillStyle = '#2c4a7a';
    context.fillRect(-26, -2, 14, 7);
    context.fillRect(12, -2, 14, 7);
    context.fillStyle = '#4f7ec2';
    context.fillRect(-26, -2, 14, 2);
    context.fillRect(12, -2, 14, 2);
    // Lambung runcing khas kapal survei, garis emas di tengah.
    context.fillStyle = PALETTE.ship;
    context.beginPath();
    context.moveTo(0, -18);
    context.lineTo(7, 4);
    context.lineTo(4, 12);
    context.lineTo(-4, 12);
    context.lineTo(-7, 4);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.shipAccent;
    context.fillRect(-1.5, -12, 3, 20);
    context.fillStyle = '#123a5e';
    circle(0, -6, 3, '#123a5e');
    context.restore();
  }

  function drawScan(state) {
    const scan = state.scan;
    if (!scan.planet) return;
    const p = scan.planet;
    const pulse = 1 + 0.08 * Math.sin(state.elapsed * 6);
    context.strokeStyle = 'rgba(79,227,193,0.9)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(p.x, p.y, (p.radius + 14) * pulse, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = PALETTE.teal;
    context.lineWidth = 4;
    context.beginPath();
    context.arc(p.x, p.y, p.radius + 22, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(state.ship.x, state.ship.y);
    context.lineTo(p.x, p.y);
    context.strokeStyle = 'rgba(79,227,193,0.35)';
    context.lineWidth = 1;
    context.stroke();
    text(`MEMINDAI ${p.name.toUpperCase()} ${Math.floor(scan.progress * 100)}%`, p.x, p.y - p.radius - 46, 13, PALETTE.teal, 'center', true);
  }

  function drawCourse(state) {
    const c = state.course;
    if (!c) return;
    context.setLineDash([6, 6]);
    context.strokeStyle = 'rgba(242,201,76,0.7)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(state.ship.x, state.ship.y);
    context.lineTo(c.x, c.y);
    context.stroke();
    context.setLineDash([]);
    context.strokeStyle = PALETTE.gold;
    context.beginPath();
    context.arc(c.x, c.y, 10, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(c.x - 14, c.y);
    context.lineTo(c.x + 14, c.y);
    context.moveTo(c.x, c.y - 14);
    context.lineTo(c.x, c.y + 14);
    context.stroke();
  }

  function bar(x, y, w, h, frac, color, label) {
    context.fillStyle = 'rgba(0,0,0,0.55)';
    context.fillRect(x, y, w, h);
    context.fillStyle = color;
    context.fillRect(x + 1, y + 1, (w - 2) * clamp(frac, 0, 1), h - 2);
    context.strokeStyle = PALETTE.panelLine;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, w, h);
    // Teks putih dengan garis tepi gelap: terbaca di atas isi maupun bagian kosong.
    const key = '11b';
    if (!fonts.has(key)) fonts.set(key, `700 11px ${FONT}`);
    context.font = fonts.get(key);
    context.textAlign = 'left';
    context.lineWidth = 3;
    context.strokeStyle = 'rgba(5,7,15,0.85)';
    context.strokeText(label, x + 6, y + h - 5);
    context.fillStyle = '#ffffff';
    context.fillText(label, x + 6, y + h - 5);
  }

  function drawHud(state) {
    context.textBaseline = 'alphabetic';
    // Bilah atas.
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, 0, FIELD.width, 62);
    context.fillStyle = PALETTE.panelLine;
    context.fillRect(0, 62, FIELD.width, 1);
    text('KARTOGRAFER KEPULAUAN BINTANG', 16, 22, 15, PALETTE.text, 'left', true);
    bar(16, 30, 190, 16, state.fuel / 100, state.fuel < 25 ? '#ff5d5d' : PALETTE.gold, `BAHAN BAKAR ${Math.ceil(state.fuel)}`);
    bar(216, 30, 150, 16, state.hull / 100, state.hull < 30 ? '#ff5d5d' : '#7ec8ff', `LAMBUNG ${Math.ceil(state.hull)}`);
    const solText = `SOL ${Math.ceil(state.sol)} / ${MISSION_SOL}`;
    text(solText, 640, 26, 22, state.sol <= 5 ? '#ff5d5d' : PALETTE.text, 'center', true);
    text(state.flare.active ? '⚠ SUAR SURYA — PEMINDAIAN MATI' : `SURVEI ${state.surveyedCount}/7 SITUS`, 640, 48, 13, state.flare.active ? PALETTE.flare : PALETTE.muted, 'center');
    // Sumber daya, kanan atas.
    const res = state.resources;
    const items = [
      ['Titanium', res.Titanium, '#d8a35d'],
      ['Es Air', res['Es Air'], '#8fd8ff'],
      ['Helium-3', res['Helium-3'], '#c9a7ff'],
      ['Kristal', res['Kristal Lintang'], '#4fe3c1'],
    ];
    let rx = 800;
    for (const [name, value, color] of items) {
      text(name.toUpperCase(), rx, 22, 11, PALETTE.muted, 'left', true);
      text(String(value), rx, 48, 22, color, 'left', true);
      rx += name === 'Helium-3' ? 128 : 112;
    }
    // Log penemuan, kanan bawah.
    const lx = 968;
    const ly = 470;
    const lw = 296;
    context.fillStyle = PALETTE.panel;
    context.fillRect(lx, ly, lw, 234);
    context.strokeStyle = PALETTE.panelLine;
    context.strokeRect(lx + 0.5, ly + 0.5, lw, 234);
    text('LOG PENEMUAN', lx + 12, ly + 22, 13, PALETTE.gold, 'left', true);
    text(`${state.surveyedCount}/7 SITUS`, lx + lw - 12, ly + 22, 12, PALETTE.muted, 'right');
    const lines = state.log.slice(-LOG_LINES);
    for (let i = 0; i < lines.length; i += 1) {
      let line = `• ${lines[i]}`;
      const maxWidth = lw - 24;
      context.font = `12px ${FONT}`;
      while (line.length > 4 && context.measureText(line).width > maxWidth) {
        line = line.slice(0, -2) + '…';
      }
      text(line, lx + 12, ly + 46 + i * 30, 12, PALETTE.text, 'left');
    }
    if (lines.length === 0) text('Belum ada penemuan.', lx + 12, ly + 46, 12, PALETTE.muted, 'left');
    // Petunjuk bawah kiri.
    text('WASD / Panah: dorong   •   Klik: tetapkan kursus   •   Tahan SPASI: pindai planet   •   P: jeda', 16, 706, 13, PALETTE.muted, 'left');
    // Info target terdekat.
    if (state.scan.planet) {
      const p = state.scan.planet;
      text(p.blurb, 16, 682, 13, PALETTE.teal, 'left');
    }
    // Peringatan suar.
    if (state.flare.active) {
      context.fillStyle = 'rgba(255,179,71,0.14)';
      context.fillRect(0, 62, FIELD.width, 30);
      text(`SUAR SURYA AKTIF — ${Math.ceil(state.flare.left)} DETIK — PEMINDAIAN MATI, BAHAN BAKAR BOROS 2×`, 640, 83, 14, PALETTE.flare, 'center', true);
    }
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const height = 150 + lines.length * 30;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(5,7,15,0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = accent ?? PALETTE.gold;
    context.lineWidth = 2;
    context.strokeRect(x + 1, y + 1, width - 2, height - 2);
    text(title, FIELD.width / 2, y + 64, 40, PALETTE.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 112 + i * 30, 17, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 18, PALETTE.gold, 'center', true);
  }

  function drawField(state) {
    drawSky(state);
    drawAsteroids(state);
    for (const p of state.planets) drawPlanet(p, state);
    for (const part of state.particles) {
      context.globalAlpha = clamp(part.life / part.maxLife, 0, 1);
      circle(part.x, part.y, 2.5, part.color);
    }
    context.globalAlpha = 1;
    drawCourse(state);
    drawShip(state);
    drawScan(state);
  }

  /** Gambar satu frame: medan, lalu HUD atau panel layar yang sedang aktif. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('KARTOGRAFER', [
        'KEPULAUAN BINTANG',
        'Pilot kapal survei Nusantara. Petakan 7 situs dalam 30 Sol.',
        'Pindai planet, kumpulkan Titanium, Es Air, Helium-3 — dan',
        'temukan peta kuno yang hilang di Lembah Karang.',
        `Rekor survei terbaik: ${best}/7 situs`,
      ], 'Tekan SPASI atau klik untuk berangkat', PALETTE.teal);
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('JEDA', ['Kapal melayang tenang di antara bintang.'], 'Tekan P untuk lanjut', PALETTE.muted);
    } else if (screen === SCREEN_OVER) {
      const res = state.resources;
      if (state.won) {
        drawPanel('PETA KEPULAUAN LENGKAP!', [
          `Semua 7 situs terpetakan dalam ${Math.ceil(MISSION_SOL - state.sol)} Sol.`,
          `Titanium ${res.Titanium}  •  Es Air ${res['Es Air']}  •  Helium-3 ${res['Helium-3']}  •  Kristal ${res['Kristal Lintang']}`,
          'Kepulauan Bintang kini punya peta — atas namamu, Kartografer.',
        ], 'Tekan SPASI untuk berlayar lagi', PALETTE.teal);
      } else {
        const reason = state.overReason === 'fuel'
          ? 'Bahan bakar habis — kapal hanyut di gelap.'
          : state.overReason === 'hull'
            ? 'Lambung hancur oleh sabuk asteroid.'
            : 'SOL 0 — waktu survei habis.';
        drawPanel('MISI BERAKHIR', [
          reason,
          `Situs terpetakan: ${state.surveyedCount}/7  •  Titanium ${res.Titanium}  •  Es Air ${res['Es Air']}  •  Helium-3 ${res['Helium-3']}`,
          'Isi bahan bakar di Stasiun Pelita dan rencanakan rute yang hemat.',
        ], 'Tekan SPASI untuk mencoba lagi', PALETTE.coral);
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
