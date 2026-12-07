(function (global) {
  'use strict';

  const BF = (global.BeatFreeze = global.BeatFreeze || {});

  class HipHopGrooveEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muteGain = null;
      this.sessionGain = null;
      this.muted = false;
      this.noiseBuffer = null;
      this.groove = 'BoomBap';
      this.scheduledAudioEvents = 0;
      this._previewToken = 0;
      this._lastLockSnapMs = 0;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createDynamicsCompressor();
        this.master.threshold.setValueAtTime(-10, this.ctx.currentTime);
        this.master.ratio.setValueAtTime(4, this.ctx.currentTime);
        this.master.connect(this.ctx.destination);

        this.muteGain = this.ctx.createGain();
        this.muteGain.gain.setValueAtTime(this.muted ? 0 : 1, this.ctx.currentTime);
        this.muteGain.connect(this.master);

        this.sessionGain = this.ctx.createGain();
        this.sessionGain.gain.setValueAtTime(1, this.ctx.currentTime);
        this.sessionGain.connect(this.muteGain);

        const length = Math.floor(this.ctx.sampleRate * 0.65);
        this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(m) {
      this.muted = m;
      if (this.ctx && this.muteGain) {
        this.muteGain.gain.setValueAtTime(m ? 0 : 1, this.ctx.currentTime);
      }
    }

    setGroove(g) {
      this.groove = g;
    }

    resetSessionBus() {
      if (!this.ctx || !this.muteGain) return;
      if (this.sessionGain) {
        try { this.sessionGain.disconnect(); } catch (_) {}
      }
      this.sessionGain = this.ctx.createGain();
      this.sessionGain.gain.setValueAtTime(1, this.ctx.currentTime);
      this.sessionGain.connect(this.muteGain);
    }

    getOut() {
      return this.sessionGain || this.muteGain || this.master || this.ctx.destination;
    }

    triggerKick(time, gainVal = 0.85, tail = 0.34, startFreq = 148, endFreq = 42) {
      if (this.muted || !this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, time);
      osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.12);
      gain.gain.setValueAtTime(gainVal, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + tail);
      osc.connect(gain);
      gain.connect(this.getOut());
      osc.start(time);
      osc.stop(time + tail + 0.02);
    }

    triggerSnare(time, gainVal = 0.48, toneFreq = 215) {
      if (this.muted || !this.ctx || !this.noiseBuffer) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2000, time);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(gainVal, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOut());
      noise.start(time);
      noise.stop(time + 0.18);

      const body = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(toneFreq, time);
      body.frequency.exponentialRampToValueAtTime(105, time + 0.07);
      bGain.gain.setValueAtTime(0.3, time);
      bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
      body.connect(bGain);
      bGain.connect(this.getOut());
      body.start(time);
      body.stop(time + 0.1);
    }

    triggerClap(time, gainVal = 0.42) {
      if (this.muted || !this.ctx || !this.noiseBuffer) return;
      [0, 0.011, 0.022].forEach((offset, idx) => {
        const n = this.ctx.createBufferSource();
        n.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1400, time + offset);
        bp.Q.setValueAtTime(1.8, time + offset);
        const g = this.ctx.createGain();
        const dur = idx === 2 ? 0.13 : 0.028;
        g.gain.setValueAtTime(gainVal * (idx === 2 ? 1 : 0.7), time + offset);
        g.gain.exponentialRampToValueAtTime(0.001, time + offset + dur);
        n.connect(bp);
        bp.connect(g);
        g.connect(this.getOut());
        n.start(time + offset);
        n.stop(time + offset + dur + 0.01);
      });
    }

    triggerHiHat(time, gainVal = 0.15, duration = 0.045) {
      if (this.muted || !this.ctx || !this.noiseBuffer) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(7800, time);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(gainVal, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
      noise.connect(hp);
      hp.connect(gain);
      gain.connect(this.getOut());
      noise.start(time);
      noise.stop(time + duration + 0.015);
    }

    triggerChordStab(time, freqs = [220, 261.6, 329.6, 392], gainVal = 0.07) {
      if (this.muted || !this.ctx) return;
      const master = this.ctx.createGain();
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1350, time);
      master.gain.setValueAtTime(gainVal, time);
      master.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
      lp.connect(master);
      master.connect(this.getOut());
      freqs.forEach((f) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, time);
        osc.connect(lp);
        osc.start(time);
        osc.stop(time + 0.26);
      });
    }

    triggerShutter(time) {
      if (this.muted || !this.ctx || !this.noiseBuffer) return;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3600, time);
      bp.Q.setValueAtTime(2.6, time);
      bp.connect(this.getOut());
      [0, 0.052].forEach((offset, i) => {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(i === 0 ? 0.78 : 0.45, time + offset);
        g.gain.exponentialRampToValueAtTime(0.001, time + offset + 0.05);
        src.connect(g);
        g.connect(bp);
        src.start(time + offset);
        src.stop(time + offset + 0.06);
      });
    }

    /**
     * 黑胶搓碟声（出招预告与 DROP 切拍氛围）
     */
    playVinylScratch(timeOffsetSec = 0.01) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime + Math.max(0.005, timeOffsetSec);
      const osc = this.ctx.createOscillator();
      const bp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(920, t + 0.055);
      osc.frequency.exponentialRampToValueAtTime(190, t + 0.13);

      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, t);
      bp.Q.setValueAtTime(3.2, t);

      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.145);

      osc.connect(bp);
      bp.connect(gain);
      gain.connect(this.getOut());
      osc.start(t);
      osc.stop(t + 0.16);
    }

    /**
     * 腕部双锁定清脆弹指提示音（内置冷却防吵闹）
     */
    playLockSnap() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = performance.now();
      if (now - this._lastLockSnapMs < 900) return;
      this._lastLockSnapMs = now;

      const t = this.ctx.currentTime + 0.008;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(1560, t + 0.055);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(this.getOut());
      osc.start(t);
      osc.stop(t + 0.1);
    }

    /**
     * 街头围观欢呼 & 哨音激励（PERFECT / Combo / S 级结算）
     */
    playCrowdHype(level = 1) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.noiseBuffer) return;
      const t = this.ctx.currentTime + 0.02;
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(950, t);
      bp.frequency.linearRampToValueAtTime(1750, t + 0.22);
      bp.Q.setValueAtTime(1.4, t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.01, t);
      g.gain.linearRampToValueAtTime(Math.min(0.26, 0.12 * level), t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      n.connect(bp);
      bp.connect(g);
      g.connect(this.getOut());
      n.start(t);
      n.stop(t + 0.48);

      if (level >= 2) {
        const whistle = this.ctx.createOscillator();
        const wg = this.ctx.createGain();
        whistle.type = 'sine';
        whistle.frequency.setValueAtTime(1320, t + 0.04);
        whistle.frequency.exponentialRampToValueAtTime(1760, t + 0.18);
        wg.gain.setValueAtTime(0.07, t + 0.04);
        wg.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        whistle.connect(wg);
        wg.connect(this.getOut());
        whistle.start(t + 0.04);
        whistle.stop(t + 0.25);
      }
    }

    triggerFinishFanfare(isTopGrade = false) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime + 0.03;
      [261.63, 329.63, 392.0, 523.25].forEach((freq, idx) => {
        this.triggerChordStab(t + idx * 0.075, [freq, freq * 1.5], 0.06);
      });
      if (isTopGrade) this.playCrowdHype(2);
    }

    playBeatAt(time, beatInBar, beatDur, isPrepare = false, roundIndex = 0) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
      this.scheduledAudioEvents++;
      const half = beatDur * 0.5;
      const quarter = beatDur * 0.25;

      if (isPrepare) {
        this.triggerKick(time, beatInBar === 1 ? 0.72 : 0.45, 0.22);
        this.triggerHiHat(time, 0.2, 0.05);
        this.triggerHiHat(time + half, 0.11, 0.04);
        return true;
      }

      if (this.groove === 'Trap808') {
        if (beatInBar === 1) {
          this.triggerKick(time, 0.95, 0.52, 130, 34);
          this.triggerHiHat(time, 0.16);
          this.triggerHiHat(time + half, 0.14);
          this.triggerHiHat(time + quarter * 3, 0.12);
        } else if (beatInBar === 2) {
          this.triggerClap(time, 0.48);
          this.triggerSnare(time, 0.35, 250);
          this.triggerHiHat(time, 0.14);
          this.triggerHiHat(time + quarter, 0.12);
          this.triggerHiHat(time + half, 0.16);
          this.triggerHiHat(time + quarter * 3, 0.13);
        } else if (beatInBar === 3) {
          this.triggerKick(time, 0.85, 0.42, 125, 36);
          for (let k = 0; k < 4; k++) this.triggerHiHat(time + k * quarter, 0.14 + k * 0.02, 0.035);
        } else {
          this.triggerKick(time, 0.98, 0.55, 145, 34);
          this.triggerClap(time, 0.55);
          this.triggerShutter(time);
        }
      } else if (this.groove === 'FunkOld') {
        const chord = roundIndex % 2 === 0 ? [220, 261.6, 329.6, 392] : [196, 246.9, 293.7, 349.2];
        if (beatInBar === 1) {
          this.triggerKick(time, 0.9, 0.26, 165, 48);
          this.triggerChordStab(time, chord, 0.08);
          this.triggerHiHat(time + half, 0.15);
        } else if (beatInBar === 2) {
          this.triggerClap(time, 0.46);
          this.triggerSnare(time, 0.36);
          this.triggerKick(time + quarter * 3, 0.55, 0.2);
          this.triggerHiHat(time + half, 0.16);
        } else if (beatInBar === 3) {
          this.triggerKick(time, 0.82, 0.25);
          this.triggerChordStab(time + half, chord.map((f) => f * 1.12), 0.065);
          this.triggerHiHat(time, 0.18, 0.07);
        } else {
          this.triggerKick(time, 0.95, 0.32);
          this.triggerClap(time, 0.55);
          this.triggerShutter(time);
        }
      } else {
        const swingHalf = beatDur * 0.56;
        const chord = roundIndex === 3 ? [261.6, 311.1, 392, 466.2] : [220, 261.6, 329.6, 392];
        if (beatInBar === 1) {
          this.triggerKick(time, 0.92, 0.34);
          this.triggerChordStab(time, chord, 0.065);
          this.triggerHiHat(time, 0.17, 0.05);
          this.triggerHiHat(time + swingHalf, 0.13, 0.045);
        } else if (beatInBar === 2) {
          this.triggerSnare(time, 0.52);
          this.triggerHiHat(time, 0.15, 0.05);
          this.triggerKick(time + swingHalf, 0.58, 0.24);
          this.triggerHiHat(time + swingHalf, 0.13, 0.045);
        } else if (beatInBar === 3) {
          this.triggerKick(time, 0.88, 0.32);
          this.triggerHiHat(time, 0.2, 0.08);
          this.triggerKick(time + beatDur * 0.78, 0.5, 0.2);
          this.triggerHiHat(time + swingHalf, 0.17, 0.05);
        } else {
          this.triggerKick(time, 0.96, 0.38);
          this.triggerSnare(time, 0.62);
          this.triggerShutter(time);
        }
      }
      return true;
    }

    playBeatNow(beatInBar, beatDur, isPrepare = false, roundIndex = 0) {
      if (!this.ctx) return false;
      return this.playBeatAt(this.ctx.currentTime + 0.012, beatInBar, beatDur, isPrepare, roundIndex);
    }

    previewOneBar(bpm = 96) {
      this.ensureContext();
      if (this.muted || !this.ctx) return;
      const token = ++this._previewToken;
      const scheduleBar = () => {
        if (token !== this._previewToken || this.muted || !this.ctx || this.ctx.state !== 'running') return;
        const beatDur = 60 / bpm;
        const t0 = this.ctx.currentTime + 0.02;
        for (let b = 1; b <= 4; b++) {
          this.playBeatAt(t0 + (b - 1) * beatDur, b, beatDur, false, 0);
        }
      };
      if (this.ctx.state === 'running') {
        scheduleBar();
      } else if (this.ctx.state === 'suspended') {
        this.ctx.resume().then(scheduleBar).catch(() => {});
      }
    }
  }

  BF.HipHopGrooveEngine = HipHopGrooveEngine;
})(window);
