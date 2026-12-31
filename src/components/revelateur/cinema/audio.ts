"use client";

/**
 * Synthesised sound design of the Révélateur (Web Audio, no files), ported from the approved prototype.
 * Kept quiet. The person can switch it off; the choice is remembered on this device.
 */

const KEY = "jg_rv_sound";
/** 0.1 s of silence (8 kHz, 8-bit mono WAV): played in a loop to put iOS in « playback » mode. */
const SILENT_WAV =
  "data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";

class CinemaAudio {
  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private on = true;

  constructor() {
    try {
      if (typeof window !== "undefined") this.on = window.localStorage.getItem(KEY) !== "off";
    } catch {}
  }

  get enabled() {
    return this.on;
  }

  setEnabled(v: boolean) {
    this.on = v;
    if (!v) this.stopBed();
    else this.startBed();
    try {
      window.localStorage.setItem(KEY, v ? "on" : "off");
    } catch {}
  }

  /**
   * Builds the audio engine and the noise ahead of time (allowed before any gesture: the
   * context simply stays suspended). Creating them on the tap froze the page for ~0.3 s.
   */
  prepare() {
    if (!this.on || typeof window === "undefined" || this.ctx) return;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    try {
      this.ctx = new Ctx();
    } catch {
      return;
    }
    this.makeNoise(this.ctx);
  }

  private makeNoise(ctx: AudioContext) {
    if (this.noise) return;
    const len = ctx.sampleRate * 1.2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
  }

  private ensure(): AudioContext | null {
    if (!this.on || typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      try {
        this.ctx = new Ctx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    this.makeNoise(this.ctx);
    return this.ctx;
  }

  private tone(ctx: AudioContext, type: OscillatorType, f: number, start: number, peak: number, dur: number, lp?: [number, number]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + Math.min(0.12, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    if (lp) {
      const fl = ctx.createBiquadFilter();
      fl.type = "lowpass";
      fl.frequency.setValueAtTime(lp[0], start);
      fl.frequency.exponentialRampToValueAtTime(lp[1], start + dur);
      o.connect(fl).connect(g);
    } else o.connect(g);
    g.connect(ctx.destination);
    o.start(start);
    o.stop(start + dur + 0.05);
  }

  /** Dry click for small controls. */
  playTick() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(320, now);
    o.frequency.exponentialRampToValueAtTime(180, now + 0.06);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.03, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    o.connect(g).connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.08);
  }

  /** Fine detent while moving across the five positions. */
  playDialTick(stop: number) {
    const ctx = this.ensure();
    if (!ctx || !this.noise) return;
    const now = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = this.noise;
    f.type = "bandpass";
    f.frequency.setValueAtTime(2400 + stop * 260, now);
    f.Q.setValueAtTime(6.5, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(now, Math.random() * 0.3, 0.025);
  }

  /** A soft air pass and a warm note when an answer is chosen. */
  playBeamPass(col: number) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.noise) {
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = this.noise;
      f.type = "bandpass";
      f.frequency.setValueAtTime(220 + col * 60, now);
      f.frequency.exponentialRampToValueAtTime(980 + col * 140, now + 0.24);
      f.frequency.exponentialRampToValueAtTime(240, now + 0.62);
      f.Q.setValueAtTime(1.8, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.05, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.66);
      src.connect(f).connect(g).connect(ctx.destination);
      src.start(now, 0, 0.7);
    }
    const root = ({ 1: 220, 2: 261.63, 3: 293.66, 4: 329.63, 5: 392 } as Record<number, number>)[col] ?? 293.66;
    this.tone(ctx, "sine", root, now + 0.02, 0.04, 0.95, [920, 300]);
    this.tone(ctx, "triangle", root * 1.5, now + 0.02, 0.016, 0.95, [920, 300]);
  }

  /** Low swell between two series. */
  playActInterlude() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(65.41, now);
    o.frequency.linearRampToValueAtTime(73.42, now + 1.2);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
    o.connect(g).connect(ctx.destination);
    o.start(now);
    o.stop(now + 1.6);
  }

  /**
   * Called on every real gesture until sound runs. Browsers only allow sound after a gesture they count as
   * « user activation »: on phones that is the finger lifting (pointerup / touchend / click), not pointerdown,
   * so the tap screen calls this on all of them. On iPhone, Web Audio also follows the silent switch unless the
   * page is a « playback » audio session: a silent media element (and audioSession where supported) sets that.
   */
  unlock() {
    if (!this.on) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      if (nav.audioSession) nav.audioSession.type = "playback";
    } catch {}
    if (!this.silent && typeof Audio !== "undefined") {
      try {
        this.silent = new Audio(SILENT_WAV);
        this.silent.loop = true;
        this.silent.setAttribute("playsinline", "");
        this.silent.volume = 0.01;
        this.silent.play().catch(() => {
          this.silent = null; // retried on the next gesture
        });
      } catch {}
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }
  private silent: HTMLAudioElement | null = null;
  private bed: { gain: GainNode; stop: () => void } | null = null;

  /** True once the browser lets this page play sound. */
  get audible() {
    return this.ctx?.state === "running";
  }

  /** First click / tap / key on the page: sound is unlocked and the quiet ambient bed starts (unless held). */
  wake() {
    if (!this.on) return;
    this.unlock();
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === "running") this.startBed();
    else ctx.resume().then(() => this.startBed()).catch(() => {});
  }

  private held = false;
  /** The opening film brings its own music: the ambient bed waits until it is over. */
  holdBed() {
    this.held = true;
  }
  releaseBed() {
    this.held = false;
    if (this.audible) this.startBed();
  }

  /** A very quiet, slowly breathing pad under the whole experience (two low voices + soft air). */
  startBed() {
    if (this.bed || this.held || !this.on) return;
    const ctx = this.ensure();
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime, gain = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.022, t + 6);
    lp.connect(gain).connect(ctx.destination);
    const voices = [65.41, 98.0, 130.81].map((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f * (1 + (i - 1) * 0.0015);
      g.gain.value = i === 0 ? 0.9 : 0.45;
      lfo.frequency.value = 0.05 + i * 0.03;
      lg.gain.value = 0.35;
      lfo.connect(lg).connect(g.gain);
      o.connect(g).connect(lp);
      o.start(t);
      lfo.start(t);
      return [o, lfo];
    });
    this.bed = {
      gain,
      stop: () => {
        const n = ctx.currentTime;
        gain.gain.cancelScheduledValues(n);
        gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), n);
        gain.gain.exponentialRampToValueAtTime(0.0001, n + 1.2);
        voices.flat().forEach((o) => o.stop(n + 1.3));
      },
    };
  }

  stopBed() {
    this.bed?.stop();
    this.bed = null;
  }

  /** Gentle chord when the answers are confirmed. */
  playReveal() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [130.81, 196, 261.63, 329.63, 392, 493.88].forEach((f, i) => this.tone(ctx, i < 2 ? "sine" : "triangle", f, now + i * 0.06, 0.024, 3.2, [1400, 420]));
  }
}

export const cinemaAudio = new CinemaAudio();
