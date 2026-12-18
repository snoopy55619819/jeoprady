import { usePrefs } from "../game/prefs";

export type SoundName = "select" | "reveal" | "correct" | "wrong" | "double" | "final" | "tick" | "fanfare";

interface Engine {
  ctx: AudioContext;
  out: GainNode;
  noise: AudioBuffer;
}

interface Tone {
  f: number;
  to?: number;
  at?: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
  attack?: number;
  lowpass?: number;
  detune?: number;
}

interface Noise {
  at?: number;
  dur: number;
  gain: number;
  attack?: number;
  from: number;
  to?: number;
  q?: number;
  type?: BiquadFilterType;
}

let engine: Engine | null = null;

function getEngine(): Engine | null {
  if (typeof window === "undefined" || typeof window.AudioContext !== "function") return null;
  if (!engine) {
    const ctx = new AudioContext();
    const out = ctx.createGain();
    out.gain.value = 0.25;
    out.connect(ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    engine = { ctx, out, noise };
  }
  if (engine.ctx.state === "suspended") void engine.ctx.resume();
  return engine;
}

function envelope(e: Engine, start: number, dur: number, peak: number, attack: number): GainNode {
  const g = e.ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  g.connect(e.out);
  return g;
}

function tone(e: Engine, t: number, s: Tone): void {
  const start = t + (s.at ?? 0);
  const g = envelope(e, start, s.dur, s.gain ?? 0.3, Math.min(s.attack ?? 0.01, s.dur * 0.5));
  const osc = e.ctx.createOscillator();
  osc.type = s.type ?? "sine";
  osc.frequency.setValueAtTime(s.f, start);
  if (s.to) osc.frequency.exponentialRampToValueAtTime(s.to, start + s.dur);
  if (s.detune) osc.detune.value = s.detune;
  let node: AudioNode = osc;
  if (s.lowpass) {
    const filter = e.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = s.lowpass;
    osc.connect(filter);
    node = filter;
  }
  node.connect(g);
  osc.onended = () => g.disconnect();
  osc.start(start);
  osc.stop(start + s.dur + 0.05);
}

function noise(e: Engine, t: number, s: Noise): void {
  const start = t + (s.at ?? 0);
  const g = envelope(e, start, s.dur, s.gain, Math.min(s.attack ?? 0.005, s.dur * 0.8));
  const src = e.ctx.createBufferSource();
  src.buffer = e.noise;
  const filter = e.ctx.createBiquadFilter();
  filter.type = s.type ?? "bandpass";
  filter.Q.value = s.q ?? 1;
  filter.frequency.setValueAtTime(s.from, start);
  if (s.to) filter.frequency.exponentialRampToValueAtTime(s.to, start + s.dur);
  src.connect(filter).connect(g);
  src.onended = () => g.disconnect();
  src.start(start, Math.random());
  src.stop(start + s.dur + 0.05);
}

function sleighBells(e: Engine, t: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const at = i * 0.07 + Math.random() * 0.02;
    const gain = 0.05 * (1 - i / (count + 2));
    noise(e, t, { at, dur: 0.09, gain: gain * 1.6, from: 7500, type: "highpass" });
    tone(e, t, { at, f: 2600 + Math.random() * 1600, dur: 0.16, type: "triangle", gain, attack: 0.002 });
    tone(e, t, { at, f: 5200 + Math.random() * 1800, dur: 0.1, gain: gain * 0.6, attack: 0.002 });
  }
}

const SPARKLE = [1568, 1760, 2093, 2349, 2637, 3136];

const recipes: Record<SoundName, (e: Engine, t: number) => void> = {
  select: (e, t) => {
    tone(e, t, { f: 920, to: 700, dur: 0.09, type: "triangle", gain: 0.28, attack: 0.002 });
  },
  reveal: (e, t) => {
    tone(e, t, { f: 659, dur: 0.4, type: "triangle", gain: 0.22, attack: 0.008 });
    tone(e, t, { at: 0.1, f: 988, dur: 0.6, type: "triangle", gain: 0.22, attack: 0.008 });
  },
  correct: (e, t) => {
    [1047, 1319, 1568, 2093].forEach((f, i) =>
      tone(e, t, { at: i * 0.07, f, dur: i === 3 ? 0.8 : 0.35, type: "triangle", gain: 0.24, attack: 0.004 }),
    );
    tone(e, t, { at: 0.21, f: 4186, dur: 0.6, gain: 0.04, attack: 0.004 });
  },
  wrong: (e, t) => {
    tone(e, t, { f: 150, to: 112, dur: 0.5, type: "sawtooth", gain: 0.26, attack: 0.015, lowpass: 520 });
    tone(e, t, { f: 156, to: 116, dur: 0.5, type: "triangle", gain: 0.22, attack: 0.015 });
  },
  double: (e, t) => {
    noise(e, t, { dur: 0.75, gain: 0.5, attack: 0.45, from: 280, to: 4200, q: 1.4 });
    tone(e, t, { f: 196, to: 784, dur: 0.7, type: "sawtooth", gain: 0.1, attack: 0.4, lowpass: 1800 });
    tone(e, t, { at: 0.62, f: 392, dur: 0.6, type: "triangle", gain: 0.22, attack: 0.005 });
    tone(e, t, { at: 0.62, f: 587, dur: 0.6, type: "triangle", gain: 0.16, attack: 0.005 });
    SPARKLE.forEach((f, i) => tone(e, t, { at: 0.62 + i * 0.05, f, dur: 0.35, gain: 0.07, attack: 0.003 }));
  },
  final: (e, t) => {
    [110, 164.8, 220, 277.2].forEach((f, i) => {
      tone(e, t, { f, dur: 2.8, type: "sawtooth", gain: 0.06, attack: 0.9, lowpass: 700, detune: -6 });
      tone(e, t, { f, dur: 2.8, type: "sawtooth", gain: 0.06, attack: 0.9, lowpass: 700, detune: 6 + i });
    });
  },
  tick: (e, t) => {
    tone(e, t, { f: 1600, dur: 0.035, type: "square", gain: 0.12, attack: 0.001, lowpass: 3200 });
    noise(e, t, { dur: 0.02, gain: 0.12, from: 4000, q: 3 });
  },
  fanfare: (e, t) => {
    [392, 523, 659, 784].forEach((f, i) => {
      tone(e, t, { at: i * 0.12, f, dur: 0.2, type: "sawtooth", gain: 0.14, attack: 0.01, lowpass: 2600 });
      tone(e, t, { at: i * 0.12, f, dur: 0.2, type: "triangle", gain: 0.12, attack: 0.01 });
    });
    [523, 659, 784, 1047].forEach((f) => {
      tone(e, t, { at: 0.5, f, dur: 1.05, type: "sawtooth", gain: 0.08, attack: 0.02, lowpass: 2400 });
      tone(e, t, { at: 0.5, f, dur: 1.05, type: "triangle", gain: 0.08, attack: 0.02 });
    });
  },
};

const BELLS: Partial<Record<SoundName, number>> = { correct: 5, double: 9, fanfare: 12 };

export function playSound(name: SoundName): void {
  if (!usePrefs.getState().sound) return;
  const e = getEngine();
  if (!e) return;
  const t = e.ctx.currentTime + 0.01;
  recipes[name](e, t);
  const bells = BELLS[name];
  if (bells && document.documentElement.dataset.theme === "winter") sleighBells(e, t + 0.05, bells);
}
