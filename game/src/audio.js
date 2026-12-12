// Procedural WebAudio sound effects with zero external audio assets.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'triangle', gainPeak = 0.08, sweepTo = null, delay = 0) {
    const audio = ensureCtx();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (sweepTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, sweepTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playHover() {
      tone(420, 0.045, 'sine', 0.025, 520);
    },
    playSelect() {
      tone(540, 0.08, 'triangle', 0.05, 680);
    },
    playAttack() {
      tone(220, 0.16, 'sawtooth', 0.08, 72);
      tone(440, 0.1, 'triangle', 0.05, 160, 0.02);
    },
    playBlock() {
      tone(340, 0.14, 'sine', 0.07, 460);
      tone(680, 0.16, 'triangle', 0.04, 620, 0.03);
    },
    playPower() {
      tone(330, 0.18, 'triangle', 0.06, 440);
      tone(495, 0.24, 'sine', 0.06, 660, 0.06);
    },
    playHitPlayer() {
      tone(140, 0.22, 'sawtooth', 0.09, 48);
    },
    playBell() {
      tone(520, 0.36, 'sine', 0.07, 515);
      tone(780, 0.28, 'triangle', 0.035, 770, 0.01);
    },
    playCoin() {
      tone(920, 0.08, 'sine', 0.05, 1240);
      tone(1240, 0.12, 'sine', 0.045, 1480, 0.06);
    },
    playVictory() {
      tone(392, 0.18, 'triangle', 0.06);
      tone(494, 0.18, 'triangle', 0.06, null, 0.12);
      tone(587, 0.34, 'sine', 0.07, null, 0.24);
    },
  };
}
