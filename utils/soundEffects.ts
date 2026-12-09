let audioCtx: AudioContext | null = null;

// Persisted master audio settings
let masterVolume = 0.8;
let isMuted = false;

if (typeof window !== 'undefined') {
  try {
    const savedVol = localStorage.getItem('blockfit-sfx-volume');
    if (savedVol !== null) {
      const parsed = parseFloat(savedVol);
      if (!Number.isNaN(parsed)) {
        masterVolume = Math.max(0, Math.min(1, parsed));
      }
    }
    isMuted = localStorage.getItem('blockfit-sfx-muted') === 'true';
  } catch {
    // Ignore storage errors
  }
}

export const getMasterVolume = (): number => masterVolume;
export const getSoundMuted = (): boolean => isMuted;

export const setMasterVolume = (vol: number): void => {
  masterVolume = Math.max(0, Math.min(1, vol));
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('blockfit-sfx-volume', String(masterVolume));
    } catch {
      // Ignore
    }
  }
};

export const setSoundMuted = (muted: boolean): void => {
  isMuted = muted;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('blockfit-sfx-muted', String(muted));
    } catch {
      // Ignore
    }
  }
};

const getEffectiveGain = (baseVol: number): number => {
  if (isMuted || masterVolume <= 0.001) return 0;
  return baseVol * masterVolume;
};

const getAudioContext = () => {
  if (!audioCtx && typeof window !== 'undefined') {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
};

const playTone = (
  freq: number,
  type: OscillatorType,
  duration: number,
  startTime = 0,
  vol = 0.1
) => {
  const effectiveVol = getEffectiveGain(vol);
  if (effectiveVol <= 0.0005) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startTime);

  gain.gain.setValueAtTime(effectiveVol, ctx.currentTime + startTime);
  gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(ctx.currentTime + startTime);
  osc.stop(ctx.currentTime + startTime + duration);
};

export const playVolumeTestSound = () => {
  playTone(523.25, 'sine', 0.11, 0, 0.14);
  playTone(659.25, 'sine', 0.14, 0.06, 0.12);
};

export const playPlaceSound = () => {
  playTone(280, 'sine', 0.09, 0, 0.14);
};

export const playLockPreviewSound = () => {
  playTone(420, 'sine', 0.06, 0, 0.08);
};

export const playClearSound = (lines: number) => {
  const baseFreq = 523.25; // C5
  const intervals = [1, 1.25, 1.5, 2, 2.5];
  const count = Math.min(lines + 1, 5);

  for (let i = 0; i < count; i++) {
    playTone(baseFreq * intervals[i], 'triangle', 0.28 + i * 0.08, i * 0.045, 0.11);
  }
};

export const playBombSound = () => {
  const effectiveVol = getEffectiveGain(0.18);
  if (effectiveVol <= 0.0005) return;

  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(160, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(36, ctx.currentTime + 0.35);
  gain.gain.setValueAtTime(effectiveVol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.35);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.35);
};

export const playBonusMoveSound = () => {
  playTone(659.25, 'sine', 0.12, 0, 0.1);
  playTone(880, 'sine', 0.2, 0.08, 0.12);
};

export const playGameOverSound = () => {
  const effectiveVol = getEffectiveGain(0.12);
  if (effectiveVol <= 0.0005) return;

  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(380, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.9);

  gain.gain.setValueAtTime(effectiveVol, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.9);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start();
  osc.stop(ctx.currentTime + 0.9);
};

export const playShuffleSound = () => {
  playTone(220, 'sine', 0.08, 0, 0.09);
  playTone(280, 'sine', 0.08, 0.04, 0.09);
  playTone(340, 'sine', 0.12, 0.08, 0.09);
};

export const playLevelWinSound = () => {
  playTone(523.25, 'triangle', 0.18, 0, 0.12);
  playTone(659.25, 'triangle', 0.18, 0.12, 0.12);
  playTone(783.99, 'triangle', 0.3, 0.24, 0.12);
  playTone(1046.5, 'triangle', 0.45, 0.36, 0.14);
};

export const playLevelFailSound = () => {
  playTone(360, 'sawtooth', 0.25, 0, 0.09);
  playTone(310, 'sawtooth', 0.35, 0.18, 0.09);
};

let noiseBufferCache: AudioBuffer | null = null;

const getNoiseBuffer = (ctx: AudioContext): AudioBuffer => {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = Math.floor(ctx.sampleRate * 0.06);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    // Exponentially decaying noise envelope baked into buffer for crisp wood impact
    const env = Math.exp(-i / (ctx.sampleRate * 0.006));
    data[i] = (Math.random() * 2 - 1) * env;
  }
  noiseBufferCache = buffer;
  return buffer;
};

// Authentic hollow hardwood temple wooden fish (經典清脆木魚「篤！」聲學合成)
export const playWoodenFishSound = () => {
  const baseGain = getEffectiveGain(1);
  if (baseGain <= 0.0005) return;

  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Tiny organic per-hit variation so rhythmic auto-tapping feels like a real wooden fish
  const pitchJitter = 0.985 + Math.random() * 0.03;
  const velJitter = 0.94 + Math.random() * 0.12;
  const master = ctx.createGain();
  master.gain.setValueAtTime(baseGain * velJitter, now);
  master.connect(ctx.destination);

  // Layer 1: Primary hollow wood cavity fundamental (~555 Hz — crisp, steady, zero cartoon pitch bend)
  const bodyOsc = ctx.createOscillator();
  const bodyFilter = ctx.createBiquadFilter();
  const bodyGain = ctx.createGain();
  bodyOsc.type = 'sine';
  bodyOsc.frequency.setValueAtTime(562 * pitchJitter, now);
  bodyOsc.frequency.exponentialRampToValueAtTime(548 * pitchJitter, now + 0.014);
  bodyFilter.type = 'bandpass';
  bodyFilter.frequency.setValueAtTime(555 * pitchJitter, now);
  bodyFilter.Q.setValueAtTime(4.5, now);
  bodyGain.gain.setValueAtTime(0.001, now);
  bodyGain.gain.linearRampToValueAtTime(0.46, now + 0.0025);
  bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.135);

  bodyOsc.connect(bodyFilter);
  bodyFilter.connect(bodyGain);
  bodyGain.connect(master);
  bodyOsc.start(now);
  bodyOsc.stop(now + 0.145);

  // Layer 2: Hollow camphor-wood upper shell mode (~860 Hz, characteristic ~1.55x inharmonic ratio)
  const shellOsc = ctx.createOscillator();
  const shellGain = ctx.createGain();
  shellOsc.type = 'triangle';
  shellOsc.frequency.setValueAtTime(865 * pitchJitter, now);
  shellGain.gain.setValueAtTime(0.001, now);
  shellGain.gain.linearRampToValueAtTime(0.18, now + 0.002);
  shellGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.052);

  shellOsc.connect(shellGain);
  shellGain.connect(master);
  shellOsc.start(now);
  shellOsc.stop(now + 0.06);

  // Layer 3: Subtle deep wooden chamber air resonance (~278 Hz) for hollow warmth
  const airOsc = ctx.createOscillator();
  const airGain = ctx.createGain();
  airOsc.type = 'sine';
  airOsc.frequency.setValueAtTime(278 * pitchJitter, now);
  airGain.gain.setValueAtTime(0.001, now);
  airGain.gain.linearRampToValueAtTime(0.16, now + 0.003);
  airGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);

  airOsc.connect(airGain);
  airGain.connect(master);
  airOsc.start(now);
  airOsc.stop(now + 0.105);

  // Layer 4: Real wooden mallet-on-hardwood strike click (bandpass-filtered transient burst)
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = getNoiseBuffer(ctx);
  const strikeFilter = ctx.createBiquadFilter();
  strikeFilter.type = 'bandpass';
  strikeFilter.frequency.setValueAtTime(1650 * pitchJitter, now);
  strikeFilter.Q.setValueAtTime(3.2, now);
  const strikeGain = ctx.createGain();
  strikeGain.gain.setValueAtTime(0.32, now);
  strikeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

  noiseSrc.connect(strikeFilter);
  strikeFilter.connect(strikeGain);
  strikeGain.connect(master);
  noiseSrc.start(now);
  noiseSrc.stop(now + 0.03);
};
