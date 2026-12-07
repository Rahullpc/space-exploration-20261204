// Suara sintetis WebAudio saja: tidak ada file suara, tidak ada unduhan. Semua bunyi
// dibuat dari osilator saat kejadian terjadi; konteks audio baru dibuka pada gestur
// pertama pemain, jadi tidak ada suara sebelum permainan dimulai.
export function createAudio() {
  let context = null;
  let master = null;
  let thrustNodes = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (!ensure()) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  /** Dengung dorong yang mengikuti throttle; panggil tiap frame saat bermain. */
  function setThrust(on) {
    if (!on) {
      if (thrustNodes) {
        try { thrustNodes.gain.gain.setTargetAtTime(0, context.currentTime, 0.08); } catch { /* tutup */ }
        const nodes = thrustNodes;
        thrustNodes = null;
        window.setTimeout(() => { try { nodes.osc.stop(); } catch { /* sudah berhenti */ } }, 400);
      }
      return;
    }
    if (!ensure()) return;
    if (thrustNodes) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 58;
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(0.05, context.currentTime, 0.1);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    thrustNodes = { osc, gain };
  }

  return {
    unlock() { ensure(); },
    setThrust,
    scanTick() { tone(880, 0.07, 'sine', 0.25); },
    scanDone() { tone(660, 0.12, 'sine', 0.3); tone(990, 0.2, 'sine', 0.3, 1320); },
    discover() {
      tone(523, 0.16, 'triangle', 0.35);
      window.setTimeout(() => tone(659, 0.16, 'triangle', 0.35), 110);
      window.setTimeout(() => tone(784, 0.3, 'triangle', 0.35), 220);
    },
    hit() { tone(140, 0.25, 'square', 0.3, 60); },
    flare() { tone(220, 0.4, 'sawtooth', 0.2, 440); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => window.setTimeout(() => tone(f, 0.35, 'triangle', 0.3), i * 140));
    },
    over() { tone(330, 0.5, 'sine', 0.3, 110); },
  };
}
