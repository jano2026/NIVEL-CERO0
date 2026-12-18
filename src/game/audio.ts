import type { MageStatusEffect } from './types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private laserGain: GainNode | null = null;
  private laserOscA: OscillatorNode | null = null;
  private laserOscB: OscillatorNode | null = null;
  private laserFilter: BiquadFilterNode | null = null;
  private flamethrowerGain: GainNode | null = null;
  private flamethrowerFilter: BiquadFilterNode | null = null;
  private flamethrowerOsc: OscillatorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private activeHum = false;
  private activeLaser = false;
  private activeFlamethrower = false;
  private laserWidthRatio = 0.2;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.45;
    master.connect(ctx.destination);

    // Reusable short white-noise buffer
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Subtle iconic fluorescent 60Hz/120Hz hum
    const humGain = ctx.createGain();
    humGain.gain.value = 0;
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 190;

    const osc60 = ctx.createOscillator();
    osc60.type = 'sawtooth';
    osc60.frequency.value = 60;
    const osc120 = ctx.createOscillator();
    osc120.type = 'triangle';
    osc120.frequency.value = 120.4;

    const osc60Gain = ctx.createGain();
    osc60Gain.gain.value = 0.045;
    const osc120Gain = ctx.createGain();
    osc120Gain.gain.value = 0.03;

    osc60.connect(osc60Gain).connect(humFilter);
    osc120.connect(osc120Gain).connect(humFilter);
    humFilter.connect(humGain).connect(master);
    osc60.start();
    osc120.start();

    // Continuous optic laser synth
    const laserGain = ctx.createGain();
    laserGain.gain.value = 0;
    const laserFilter = ctx.createBiquadFilter();
    laserFilter.type = 'lowpass';
    laserFilter.frequency.value = 1100;
    laserFilter.Q.value = 2.8;

    const laserOscA = ctx.createOscillator();
    laserOscA.type = 'sawtooth';
    laserOscA.frequency.value = 165;
    const laserOscB = ctx.createOscillator();
    laserOscB.type = 'triangle';
    laserOscB.frequency.value = 82.5;

    const lGainA = ctx.createGain();
    lGainA.gain.value = 0.55;
    const lGainB = ctx.createGain();
    lGainB.gain.value = 0.7;

    laserOscA.connect(lGainA).connect(laserFilter);
    laserOscB.connect(lGainB).connect(laserFilter);
    laserFilter.connect(laserGain).connect(master);
    laserOscA.start();
    laserOscB.start();

    // Continuous roaring flamethrower synth (looping filtered noise + soft rumble)
    const flamethrowerGain = ctx.createGain();
    flamethrowerGain.gain.value = 0;
    const flamethrowerFilter = ctx.createBiquadFilter();
    flamethrowerFilter.type = 'bandpass';
    flamethrowerFilter.frequency.value = 460;
    flamethrowerFilter.Q.value = 0.72;

    const flameNoise = ctx.createBufferSource();
    flameNoise.buffer = buf;
    flameNoise.loop = true;

    const flamethrowerOsc = ctx.createOscillator();
    flamethrowerOsc.type = 'sawtooth';
    flamethrowerOsc.frequency.value = 56;
    const flameOscGain = ctx.createGain();
    flameOscGain.gain.value = 0.24;

    const flameLfo = ctx.createOscillator();
    flameLfo.type = 'sine';
    flameLfo.frequency.value = 11.5;
    const flameLfoGain = ctx.createGain();
    flameLfoGain.gain.value = 145;
    flameLfo.connect(flameLfoGain).connect(flamethrowerFilter.frequency);

    flameNoise.connect(flamethrowerFilter);
    flamethrowerOsc.connect(flameOscGain).connect(flamethrowerFilter);
    flamethrowerFilter.connect(flamethrowerGain).connect(master);
    flameNoise.start();
    flamethrowerOsc.start();
    flameLfo.start();

    this.ctx = ctx;
    this.masterGain = master;
    this.humGain = humGain;
    this.laserGain = laserGain;
    this.laserOscA = laserOscA;
    this.laserOscB = laserOscB;
    this.laserFilter = laserFilter;
    this.flamethrowerGain = flamethrowerGain;
    this.flamethrowerFilter = flamethrowerFilter;
    this.flamethrowerOsc = flamethrowerOsc;
    this.noiseBuffer = buf;

    if (this.activeHum) {
      this.setHum(true);
    }
    if (this.activeLaser) {
      this.setLaser(true, this.laserWidthRatio);
    }
    if (this.activeFlamethrower) {
      this.setFlamethrower(true);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.03);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setHum(on: boolean): void {
    this.activeHum = on;
    if (!this.humGain || !this.ctx) return;
    this.humGain.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.2);
  }

  public setLaser(on: boolean, widthRatio = 0.2): void {
    const r = Math.max(0, Math.min(1, widthRatio));
    this.activeLaser = on;
    this.laserWidthRatio = r;
    if (
      !this.laserGain ||
      !this.laserOscA ||
      !this.laserOscB ||
      !this.laserFilter ||
      !this.ctx
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const baseFreq = 200 - r * 95;
    this.laserOscA.frequency.setTargetAtTime(baseFreq, now, 0.03);
    this.laserOscB.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.03);
    this.laserFilter.frequency.setTargetAtTime(850 + r * 900, now, 0.03);
    this.laserGain.gain.setTargetAtTime(
      on ? 0.16 + r * 0.09 : 0,
      now,
      on ? 0.025 : 0.045
    );
  }

  public setFlamethrower(on: boolean): void {
    this.activeFlamethrower = on;
    if (!this.flamethrowerGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.flamethrowerGain.gain.setTargetAtTime(
      on ? 0.34 : 0,
      now,
      on ? 0.035 : 0.06
    );
  }

  public playLaserTick(widthRatio: number): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const r = Math.max(0, Math.min(1, widthRatio));
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 + r * 420, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playStep(wet: boolean, sprinting: boolean): void {
    if (this.muted || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = wet ? 920 + Math.random() * 240 : 280 + Math.random() * 90;
    filter.Q.value = wet ? 1.8 : 1.1;

    const gain = this.ctx.createGain();
    const vol = sprinting ? (wet ? 0.14 : 0.09) : wet ? 0.08 : 0.05;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (wet ? 0.08 : 0.055));

    src.connect(filter).connect(gain).connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.09);
  }

  public playDash(): void {
    if (this.muted || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.16);
    filter.Q.value = 0.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    src.connect(filter).connect(gain).connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.18);
  }

  public playFlashlightClick(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.025);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playPickup(kind: 'almond' | 'battery' | 'tape' | 'beacon' | 'totem'): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes =
      kind === 'totem'
        ? [587, 740, 880, 1175, 1480]
        : kind === 'beacon'
          ? [523, 659, 784, 1046]
          : kind === 'almond'
            ? [440, 554, 659]
            : kind === 'battery'
              ? [392, 587]
              : [523, 659];

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = kind === 'totem' ? 'sine' : 'triangle';
      const step = kind === 'totem' ? 0.065 : 0.055;
      const dur = kind === 'totem' ? 0.28 : 0.14;
      osc.frequency.setValueAtTime(freq, now + idx * step);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(kind === 'totem' ? 0.14 : 0.16, now + idx * step);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * step + dur);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now + idx * step);
      osc.stop(now + idx * step + dur + 0.02);
    });
  }

  public playAlert(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.28);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 680;
    filter.Q.value = 3;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(filter).connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playSmilerRecoil(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.2);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playGhostGrab(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [
      [520, 235, 0.12],
      [548, 220, 0.08],
    ].forEach(([startFreq, endFreq, peak]) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.34);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.4);
    });
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.28);
      filter.Q.value = 1.6;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.12, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      src.connect(filter).connect(nGain).connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.32);
    }
  }

  public playGhostRelease(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(690, now + 0.18);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playHeartbeat(intensity: number): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.26, 0.08 + intensity * 0.18);
    [0, 0.14].forEach((offset, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 0 ? 64 : 52, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.11);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(i === 0 ? vol : vol * 0.72, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    });
  }

  public playHit(): void {
    if (this.muted || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.26);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.24, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(nGain).connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.18);
  }

  public playShot(
    kind: 'pistol' | 'ak47' | 'iceAk47' | 'minigun' | 'adminCannon' | 'iceAdminCannon' = 'pistol'
  ): void {
    if (this.muted || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    if (kind === 'iceAdminCannon') {
      const sub = this.ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(240, now);
      sub.frequency.exponentialRampToValueAtTime(75, now + 0.14);
      const subGain = this.ctx.createGain();
      subGain.gain.setValueAtTime(0.14, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      sub.connect(subGain).connect(this.masterGain);
      sub.start(now);
      sub.stop(now + 0.16);

      const chime = this.ctx.createOscillator();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(2150, now);
      chime.frequency.exponentialRampToValueAtTime(920, now + 0.16);
      const chimeGain = this.ctx.createGain();
      chimeGain.gain.setValueAtTime(0.13, now);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      chime.connect(chimeGain).connect(this.masterGain);
      chime.start(now);
      chime.stop(now + 0.18);

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(2800, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.11, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      src.connect(filter).connect(nGain).connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.12);
      return;
    }
    if (kind === 'adminCannon') {
      const sub = this.ctx.createOscillator();
      sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(195, now);
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      const subGain = this.ctx.createGain();
      subGain.gain.setValueAtTime(0.18, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      sub.connect(subGain).connect(this.masterGain);
      sub.start(now);
      sub.stop(now + 0.16);

      const zap = this.ctx.createOscillator();
      zap.type = 'triangle';
      zap.frequency.setValueAtTime(1480, now);
      zap.frequency.exponentialRampToValueAtTime(320, now + 0.13);
      const zapGain = this.ctx.createGain();
      zapGain.gain.setValueAtTime(0.14, now);
      zapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      zap.connect(zapGain).connect(this.masterGain);
      zap.start(now);
      zap.stop(now + 0.15);

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(600, now + 0.09);
      filter.Q.value = 1.4;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.16, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      src.connect(filter).connect(nGain).connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.11);
      return;
    }

    const isMini = kind === 'minigun';
    const isIceAk = kind === 'iceAk47';
    const isAk = kind === 'ak47' || isIceAk;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isIceAk ? 1180 : isAk ? 920 : isMini ? 1420 : 1150, now);
    filter.frequency.exponentialRampToValueAtTime(
      isIceAk ? 280 : isAk ? 210 : 320,
      now + (isMini ? 0.065 : 0.11)
    );
    filter.Q.value = isIceAk ? 1.05 : isMini ? 1.2 : 0.8;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isMini ? 0.17 : isIceAk ? 0.25 : isAk ? 0.3 : 0.25, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (isMini ? 0.07 : 0.12));
    src.connect(filter).connect(nGain).connect(this.masterGain);
    src.start(now);
    src.stop(now + (isMini ? 0.08 : 0.13));

    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(isIceAk ? 185 : isAk ? 165 : isMini ? 260 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(
      isIceAk ? 48 : isAk ? 40 : 56,
      now + (isMini ? 0.05 : 0.09)
    );
    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(isMini ? 0.09 : isIceAk ? 0.15 : isAk ? 0.19 : 0.14, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + (isMini ? 0.055 : 0.095));
    osc.connect(oGain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (isMini ? 0.06 : 0.1));

    if (isIceAk) {
      const frost = this.ctx.createOscillator();
      frost.type = 'triangle';
      frost.frequency.setValueAtTime(1560, now);
      frost.frequency.exponentialRampToValueAtTime(620, now + 0.095);
      const fGain = this.ctx.createGain();
      fGain.gain.setValueAtTime(0.095, now);
      fGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      frost.connect(fGain).connect(this.masterGain);
      frost.start(now);
      frost.stop(now + 0.11);
    }
  }

  public playIceShot(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [1320, 1760].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.025);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.18 + i * 0.025);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.14, now + i * 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2 + i * 0.025);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now + i * 0.025);
      osc.stop(now + 0.22 + i * 0.025);
    });
  }

  public playBossRoar(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.65);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(filter).connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  public playSafeSpawn(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const thud = this.ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(140, now);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    const tGain = this.ctx.createGain();
    tGain.gain.setValueAtTime(0.28, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thud.connect(tGain).connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.2);

    const ping = this.ctx.createOscillator();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(880, now + 0.05);
    const pGain = this.ctx.createGain();
    pGain.gain.setValueAtTime(0.14, now + 0.05);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    ping.connect(pGain).connect(this.masterGain);
    ping.start(now + 0.05);
    ping.stop(now + 0.3);
  }

  public playSafeOpen(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.22);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.24);
    });
  }

  public playEntityDefeat(isBoss = false): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = isBoss ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isBoss ? 190 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(isBoss ? 28 : 62, now + (isBoss ? 0.65 : 0.22));
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isBoss ? 0.3 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isBoss ? 0.7 : 0.24));
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (isBoss ? 0.72 : 0.25));
  }

  public playPurchase(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [523, 784].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.09, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.11);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.12);
    });
  }

  public playPetChirp(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.075);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.14);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playFireball(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(1120, now + 0.055);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.17);
      filter.Q.value = 1.1;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      src.connect(filter).connect(gain).connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.19);
    }
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.11);
    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(0.1, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(oGain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playFireballHit(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(780, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + 0.11);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      src.connect(filter).connect(gain).connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.13);
    }
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(250, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.08);
    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(0.075, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(oGain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playMageBolt(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [784, 1175];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sine';
      const t0 = now + i * 0.022;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.38, t0 + 0.06);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t0 + 0.14);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.085, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
      osc.connect(gain).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.16);
    });
  }

  public playMageBoltHit(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(960, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.085);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playMageEffect(effect: MageStatusEffect): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (effect === 'electric') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.07);
      osc.frequency.setValueAtTime(980, now + 0.075);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      filter.Q.value = 1.4;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(filter).connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.18);
      return;
    }
    if (effect === 'dizzy') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.linearRampToValueAtTime(420, now + 0.07);
      osc.frequency.linearRampToValueAtTime(680, now + 0.14);
      osc.frequency.linearRampToValueAtTime(360, now + 0.24);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.095, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.26);
      return;
    }
    if (effect === 'poison') {
      [290, 440, 360].forEach((freq, i) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        const t0 = now + i * 0.045;
        osc.frequency.setValueAtTime(freq, t0);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.65, t0 + 0.065);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.08, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
        osc.connect(gain).connect(this.masterGain);
        osc.start(t0);
        osc.stop(t0 + 0.09);
      });
      return;
    }
    if (effect === 'ice') {
      [1175, 1568, 2093].forEach((freq, i) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        const t0 = now + i * 0.03;
        osc.frequency.setValueAtTime(freq, t0);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t0 + 0.14);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.075, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
        osc.connect(gain).connect(this.masterGain);
        osc.start(t0);
        osc.stop(t0 + 0.16);
      });
      return;
    }
    // Fire pulse
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.18);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playElectricZap(heavy = false): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const freqs = heavy ? [1960, 1120, 2480, 840, 1760] : [1680, 2320, 980, 1880];
    const step = heavy ? 0.024 : 0.02;
    freqs.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t0 = now + i * step;
      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.62, t0 + step * 1.45);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(heavy ? 0.075 : 0.058, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + step * 1.5);
      osc.connect(gain).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + step * 1.6);
    });
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(2400, now);
      const nGain = this.ctx.createGain();
      const dur = heavy ? 0.14 : 0.085;
      nGain.gain.setValueAtTime(heavy ? 0.11 : 0.075, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter).connect(nGain).connect(this.masterGain);
      src.start(now);
      src.stop(now + dur + 0.01);
    }
  }

  public playFloppaScratch(isBaby = false): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const dur = isBaby ? 0.065 : 0.095;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isBaby ? 3400 : 2500, now);
      filter.frequency.exponentialRampToValueAtTime(isBaby ? 1300 : 900, now + dur);
      filter.Q.setValueAtTime(1.8, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(isBaby ? 0.065 : 0.11, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter).connect(nGain).connect(this.masterGain);
      src.start(now);
      src.stop(now + dur + 0.01);
    }
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isBaby ? 680 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(isBaby ? 310 : 175, now + dur * 0.9);
    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(isBaby ? 0.025 : 0.04, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(oGain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  public playFloppaPop(isClone = false): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const base = isClone ? 560 : 460;
    const notes = [base, base * 1.28, base * 1.56];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t0 = now + i * 0.032;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.92, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, t0 + 0.065);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(isClone ? 0.065 : 0.09, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.095);
      osc.connect(gain).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.11);
    });
  }

  public playDirtPlace(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const jitter = 0.9 + Math.random() * 0.22;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520 * jitter, now);
      filter.frequency.exponentialRampToValueAtTime(240 * jitter, now + 0.055);
      filter.Q.setValueAtTime(1.1, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      src.connect(filter).connect(gain).connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.07);
    }
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(72 * jitter, now + 0.05);
    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(0.085, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(oGain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playDirtBreak(destroyed = true): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const jitter = 0.88 + Math.random() * 0.24;
    const dur = destroyed ? 0.095 : 0.048;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime((destroyed ? 680 : 480) * jitter, now);
      filter.frequency.exponentialRampToValueAtTime((destroyed ? 210 : 280) * jitter, now + dur);
      filter.Q.setValueAtTime(0.95, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(destroyed ? 0.14 : 0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter).connect(gain).connect(this.masterGain);
      src.start(now);
      src.stop(now + dur + 0.015);
    }
    if (destroyed) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(52 * jitter, now + 0.08);
      const oGain = this.ctx.createGain();
      oGain.gain.setValueAtTime(0.09, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(oGain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.095);
    }
  }

  public playDragonSummon(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Deep stylized End dragon growl
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(132, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.42);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.42);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    osc.connect(filter).connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.48);

    // Subtle Ender-portal shimmer chime
    const notes = [392, 523.3, 622.3, 784];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t0 = now + 0.05 + i * 0.045;
      const chime = this.ctx.createOscillator();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(freq, t0);
      const cGain = this.ctx.createGain();
      cGain.gain.setValueAtTime(0.001, t0);
      cGain.gain.linearRampToValueAtTime(0.075, t0 + 0.015);
      cGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      chime.connect(cGain).connect(this.masterGain);
      chime.start(t0);
      chime.stop(t0 + 0.26);
    });
  }

  public playMageSummon(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.3, 659.3, 784, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const t0 = now + i * 0.042;
      osc.frequency.setValueAtTime(freq, t0);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.11, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
      osc.connect(gain).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.32);
    });
  }

  public playGodSummon(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t0 = now + i * 0.048;
      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.115, t0 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.48);
      osc.connect(gain).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.5);
    });
    const bass = this.ctx.createOscillator();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(196, now);
    bass.frequency.exponentialRampToValueAtTime(261.63, now + 0.38);
    const bGain = this.ctx.createGain();
    bGain.gain.setValueAtTime(0.001, now);
    bGain.gain.linearRampToValueAtTime(0.1, now + 0.05);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    bass.connect(bGain).connect(this.masterGain);
    bass.start(now);
    bass.stop(now + 0.58);
  }

  public playGiftCollect(count: number): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const shift = Math.min(9, Math.max(0, count - 1)) * 26;
    const notes = [880 + shift, 1318.5 + shift * 0.75];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t0 = now + i * 0.05;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.11, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
      osc.connect(gain).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    });
  }

  public playChristmasUnlock(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Festive jingle-bell fanfare arpeggio
    const notes = [659.25, 659.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    const times = [0, 0.09, 0.18, 0.3, 0.39, 0.48, 0.58];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t0 = now + times[i];
      const osc = this.ctx.createOscillator();
      osc.type = i >= 4 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.125, t0 + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + (i === notes.length - 1 ? 0.56 : 0.26));
      osc.connect(gain).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + (i === notes.length - 1 ? 0.58 : 0.28));
    });
  }

  public playStandSummon(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Deep dramatic bass swell
    const bass = this.ctx.createOscillator();
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(118, now);
    bass.frequency.exponentialRampToValueAtTime(52, now + 0.28);
    const bFilter = this.ctx.createBiquadFilter();
    bFilter.type = 'lowpass';
    bFilter.frequency.setValueAtTime(420, now);
    bFilter.frequency.exponentialRampToValueAtTime(120, now + 0.3);
    const bGain = this.ctx.createGain();
    bGain.gain.setValueAtTime(0.001, now);
    bGain.gain.linearRampToValueAtTime(0.14, now + 0.025);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    bass.connect(bFilter).connect(bGain).connect(this.masterGain);
    bass.start(now);
    bass.stop(now + 0.34);

    // Shimmering spirit chord
    const notes = [330, 494, 659, 988];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.96, now + i * 0.028);
      osc.frequency.exponentialRampToValueAtTime(freq, now + i * 0.028 + 0.09);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + i * 0.028);
      gain.gain.linearRampToValueAtTime(0.055, now + i * 0.028 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.028 + 0.26);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now + i * 0.028);
      osc.stop(now + i * 0.028 + 0.28);
    });
  }

  public playStandPunch(step: number, metallic = false): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const pitchShift = step % 3 === 0 ? 1.12 : step % 3 === 1 ? 0.94 : 1.03;

    // Tight punchy sub-thump (short decay so 18/s barrage stays crisp and punchy)
    const osc = this.ctx.createOscillator();
    osc.type = metallic ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime((metallic ? 920 : 245) * pitchShift, now);
    osc.frequency.exponentialRampToValueAtTime((metallic ? 420 : 64) * pitchShift, now + 0.044);
    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(metallic ? 0.065 : 0.11, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    osc.connect(oGain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.052);

    // Crisp air-snap / fist impact crack
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime((metallic ? 2400 : 1550) * pitchShift, now);
      filter.Q.value = metallic ? 2.8 : 1.25;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.075, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      src.connect(filter).connect(nGain).connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.036);
    }
  }

  public playMacheteThrow(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(480, now);
      filter.frequency.exponentialRampToValueAtTime(1450, now + 0.09);
      filter.frequency.exponentialRampToValueAtTime(380, now + 0.22);
      filter.Q.value = 1.8;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      src.connect(filter).connect(gain).connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.24);
    }
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(820, now);
    osc.frequency.exponentialRampToValueAtTime(1260, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.14);
    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(0.075, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(oGain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playMacheteSlash(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1680, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.12);
      filter.Q.value = 1.4;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      src.connect(filter).connect(gain).connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.14);
    }
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.09);
    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(0.07, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(oGain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playMacheteHit(metallic = false): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = metallic ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(metallic ? 1560 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(metallic ? 780 : 190, now + 0.085);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(metallic ? 0.1 : 0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playSoulCollect(isBoss = false): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = isBoss ? [587, 880, 1175] : [740, 1109];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + i * 0.045);
      gain.gain.linearRampToValueAtTime(isBoss ? 0.11 : 0.075, now + i * 0.045 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.22);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.24);
    });
  }

  public playAngelSummon(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Resonant golden brass/choir chord with deep thunder base
    const bass = this.ctx.createOscillator();
    bass.type = 'triangle';
    bass.frequency.setValueAtTime(146.8, now);
    bass.frequency.exponentialRampToValueAtTime(73.4, now + 0.9);
    const bGain = this.ctx.createGain();
    bGain.gain.setValueAtTime(0.001, now);
    bGain.gain.linearRampToValueAtTime(0.26, now + 0.06);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    bass.connect(bGain).connect(this.masterGain);
    bass.start(now);
    bass.stop(now + 1.05);

    const chord = [293.7, 440, 587.3, 740, 880, 1174.7];
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      const t0 = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t0);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.11, t0 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.85);
      osc.connect(gain).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.9);
    });
  }

  public playDivineOrb(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [880, 1318.5].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const t0 = now + i * 0.025;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.62, t0 + 0.16);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.11, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
      osc.connect(gain).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.2);
    });
  }

  public playHeavenTeleport(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const arp = [392, 493.9, 587.3, 784, 987.8, 1174.7, 1568];
    arp.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const t0 = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t0);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.12, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.95);
      osc.connect(gain).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 1.0);
    });
    // Soft radiant pad swell
    [196, 293.7, 392].forEach((freq) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, now);
      filter.frequency.exponentialRampToValueAtTime(1800, now + 0.6);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
      osc.connect(filter).connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.5);
    });
  }

  public playBlessingClaim(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.3, 659.3, 784, 1046.5, 1318.5, 1568];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const t0 = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t0);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.14, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
      osc.connect(gain).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.7);
    });
  }

  public playGameOver(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.95);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 0.95);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

    osc.connect(filter).connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.05);
  }

  public playV1BloodHeal(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Crisp high mechanical ping (ULTRAKILL blood absorption)
    const ping = this.ctx.createOscillator();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(1280, now);
    ping.frequency.exponentialRampToValueAtTime(1760, now + 0.04);
    ping.frequency.exponentialRampToValueAtTime(880, now + 0.16);
    const pGain = this.ctx.createGain();
    pGain.gain.setValueAtTime(0.001, now);
    pGain.gain.linearRampToValueAtTime(0.18, now + 0.01);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    ping.connect(pGain).connect(this.masterGain);
    ping.start(now);
    ping.stop(now + 0.19);

    // Vital blood-syphon harmonic resonance
    const chime = this.ctx.createOscillator();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(587, now + 0.02);
    chime.frequency.exponentialRampToValueAtTime(880, now + 0.12);
    chime.frequency.exponentialRampToValueAtTime(1174, now + 0.24);
    const cGain = this.ctx.createGain();
    cGain.gain.setValueAtTime(0.001, now + 0.02);
    cGain.gain.linearRampToValueAtTime(0.12, now + 0.05);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    chime.connect(cGain).connect(this.masterGain);
    chime.start(now + 0.02);
    chime.stop(now + 0.29);
  }

  public playJojoStandWarp(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.32);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.32);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(filter).connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public dispose(): void {
    this.activeLaser = false;
    this.activeFlamethrower = false;
    this.laserGain = null;
    this.laserOscA = null;
    this.laserOscB = null;
    this.laserFilter = null;
    this.flamethrowerGain = null;
    this.flamethrowerFilter = null;
    this.flamethrowerOsc = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
