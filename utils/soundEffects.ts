let audioCtx: AudioContext | null = null;
let idleSuspendTimer: number | null = null;
const AUDIO_IDLE_SUSPEND_MS = 15000;

const suspendAudioIfRunning = () => {
  if (idleSuspendTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(idleSuspendTimer);
    idleSuspendTimer = null;
  }
  if (audioCtx && audioCtx.state === 'running') {
    audioCtx.suspend().catch(() => {});
  }
};

const scheduleIdleSuspend = () => {
  if (typeof window === 'undefined') return;
  if (idleSuspendTimer !== null) {
    window.clearTimeout(idleSuspendTimer);
  }
  idleSuspendTimer = window.setTimeout(() => {
    idleSuspendTimer = null;
    if (audioCtx && audioCtx.state === 'running') {
      audioCtx.suspend().catch(() => {});
    }
  }, AUDIO_IDLE_SUSPEND_MS);
};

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

  // Immediately put mobile audio hardware to sleep when app goes into background
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      suspendAudioIfRunning();
    }
  });
}

export const getMasterVolume = (): number => masterVolume;
export const getSoundMuted = (): boolean => isMuted;

export const setMasterVolume = (vol: number): void => {
  masterVolume = Math.max(0, Math.min(1, vol));
  if (masterVolume <= 0.001) {
    suspendAudioIfRunning();
  }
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
  if (muted) {
    suspendAudioIfRunning();
  }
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
  if (audioCtx) {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    scheduleIdleSuspend();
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

let lastSnapTickTime = 0;

export const playPlaceSound = () => {
  playTone(280, 'sine', 0.09, 0, 0.14);
};

export const playSnapTickSound = () => {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (now - lastSnapTickTime < 38) return;
  lastSnapTickTime = now;
  playTone(680, 'triangle', 0.022, 0, 0.045);
};

export const playCancelDropSound = () => {
  playTone(240, 'sine', 0.055, 0, 0.06);
  playTone(180, 'sine', 0.065, 0.03, 0.05);
};

export const playClearSound = (lines: number, combo = 1) => {
  // Pentatonic escalation per consecutive combo for ultra-satisfying arcade cadence
  const comboSteps = [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25, 2.5];
  const pitchMult = comboSteps[Math.min(Math.max(0, combo - 1), comboSteps.length - 1)];
  const baseFreq = 523.25 * pitchMult;
  const intervals = [1, 1.25, 1.5, 2, 2.5];
  const count = Math.min(lines + 1, 5);

  for (let i = 0; i < count; i++) {
    playTone(baseFreq * intervals[i], 'triangle', 0.28 + i * 0.08, i * 0.045, 0.11);
  }
};

export const playHoldSound = () => {
  playTone(392, 'sine', 0.06, 0, 0.1);
  playTone(587.33, 'triangle', 0.09, 0.04, 0.11);
};

export const playFeverSound = () => {
  playTone(523.25, 'triangle', 0.12, 0, 0.11);
  playTone(659.25, 'triangle', 0.12, 0.06, 0.11);
  playTone(783.99, 'triangle', 0.16, 0.12, 0.12);
  playTone(1046.5, 'sine', 0.28, 0.18, 0.14);
};

export const playPerfectClearSound = () => {
  playTone(523.25, 'triangle', 0.18, 0, 0.11);
  playTone(659.25, 'triangle', 0.18, 0.07, 0.11);
  playTone(783.99, 'triangle', 0.22, 0.14, 0.12);
  playTone(1046.5, 'triangle', 0.28, 0.21, 0.13);
  playTone(1318.51, 'sine', 0.42, 0.28, 0.14);
};

export const playWheelTickSound = (stepIndex = 0) => {
  const freq = 820 + (stepIndex % 6) * 45;
  playTone(freq, 'triangle', 0.018, 0, 0.04);
};

export const playPetChimeSound = (petId?: string) => {
  const pitchShift = petId
    ? ((petId.charCodeAt(0) + (petId.charCodeAt(petId.length - 1) || 0)) % 5) * 32
    : 0;
  playTone(659.25 + pitchShift, 'sine', 0.09, 0, 0.08);
  playTone(880 + pitchShift, 'sine', 0.12, 0.05, 0.09);
  playTone(1046.5 + pitchShift, 'triangle', 0.15, 0.1, 0.08);
};

export const playGrandPrizeFanfare = () => {
  playTone(523.25, 'triangle', 0.15, 0, 0.12);
  playTone(659.25, 'triangle', 0.15, 0.07, 0.12);
  playTone(783.99, 'triangle', 0.18, 0.14, 0.12);
  playTone(1046.5, 'triangle', 0.25, 0.22, 0.14);
  playTone(1318.51, 'sine', 0.36, 0.3, 0.14);
  playTone(1567.98, 'sine', 0.48, 0.38, 0.13);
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

// Bespoke tactile audio feedback for each of the 10 interactive museum souvenirs
export const playSouvenirSound = (souvenirId: string) => {
  switch (souvenirId) {
    case 's_genesis_cube':
      // Crystalline harmonic triad
      playTone(523.25, 'sine', 0.22, 0, 0.11);
      playTone(783.99, 'triangle', 0.24, 0.05, 0.1);
      playTone(1046.5, 'sine', 0.34, 0.1, 0.12);
      break;
    case 's_golden_compass':
      // Brass click + delicate clockwork needle ticks
      playTone(1180, 'triangle', 0.05, 0, 0.11);
      playTone(1480, 'sine', 0.04, 0.07, 0.07);
      playTone(1320, 'sine', 0.04, 0.15, 0.06);
      playTone(1640, 'triangle', 0.14, 0.26, 0.08);
      break;
    case 's_crystal_prism':
      // Rainbow glass harp arpeggio
      playTone(659.25, 'sine', 0.2, 0, 0.09);
      playTone(830.61, 'sine', 0.2, 0.045, 0.09);
      playTone(987.77, 'sine', 0.22, 0.09, 0.09);
      playTone(1318.51, 'triangle', 0.32, 0.135, 0.11);
      break;
    case 's_placeholder_4':
      // Deep ancient stone rumble + mystic resonance
      playTone(125, 'triangle', 0.28, 0, 0.16);
      playTone(185, 'sine', 0.32, 0.04, 0.11);
      playTone(370, 'sine', 0.38, 0.09, 0.08);
      break;
    case 's_placeholder_5':
      // Glacial frost bell glisten
      playTone(880, 'sine', 0.18, 0, 0.09);
      playTone(1108.73, 'sine', 0.22, 0.05, 0.09);
      playTone(1318.51, 'sine', 0.25, 0.1, 0.09);
      playTone(1760, 'sine', 0.35, 0.15, 0.09);
      break;
    case 's_placeholder_6':
      // Mechanical lock tumbler + violet warp shimmer
      playTone(420, 'square', 0.045, 0, 0.06);
      playTone(620, 'triangle', 0.06, 0.06, 0.08);
      playTone(311.13, 'sine', 0.28, 0.11, 0.1);
      playTone(622.25, 'sine', 0.34, 0.15, 0.1);
      break;
    case 's_placeholder_7':
      // Glass turn + golden sand cascade
      playTone(587.33, 'sine', 0.15, 0, 0.09);
      playTone(493.88, 'sine', 0.15, 0.08, 0.08);
      playTone(740, 'triangle', 0.24, 0.16, 0.09);
      break;
    case 's_placeholder_8':
      // Victorious warm brass fanfare triad
      playTone(587.33, 'triangle', 0.14, 0, 0.11);
      playTone(783.99, 'triangle', 0.18, 0.08, 0.11);
      playTone(987.77, 'triangle', 0.32, 0.16, 0.13);
      break;
    case 's_placeholder_9':
      // Smooth orbital emerald chime loop
      playTone(440, 'sine', 0.22, 0, 0.09);
      playTone(554.37, 'sine', 0.24, 0.07, 0.09);
      playTone(659.25, 'sine', 0.26, 0.14, 0.09);
      playTone(554.37, 'sine', 0.28, 0.21, 0.08);
      break;
    case 's_placeholder_10':
    default:
      // Royal imperial 5-note chord shimmer
      playTone(523.25, 'triangle', 0.32, 0, 0.1);
      playTone(659.25, 'triangle', 0.34, 0.05, 0.1);
      playTone(783.99, 'triangle', 0.36, 0.1, 0.1);
      playTone(987.77, 'sine', 0.38, 0.15, 0.09);
      playTone(1046.5, 'triangle', 0.45, 0.2, 0.12);
      break;
  }
};

export const playLockedRelicSound = () => {
  playTone(190, 'triangle', 0.07, 0, 0.08);
  playTone(155, 'triangle', 0.09, 0.06, 0.07);
};
