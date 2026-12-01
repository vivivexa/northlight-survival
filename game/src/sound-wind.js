// Synthesized sound: wind that rises with the blizzard, chop thocks, pickup
// chimes, a bear growl and a rescue chord. No audio files, all WebAudio.
export class SoundKit {
  constructor() {
    this.ctx = null;
    this.windGain = null;
    this.master = null;
  }

  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    // Looping filtered noise = arctic wind.
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.03;
    source.connect(filter).connect(this.windGain).connect(this.master);
    source.start();
  }

  setWind(amount) {
    if (!this.ctx || !this.windGain) return;
    this.windGain.gain.setTargetAtTime(0.02 + amount * 0.16, this.ctx.currentTime, 0.4);
  }

  tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noiseBurst(dur, freq, gain = 0.2) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    source.connect(filter).connect(g).connect(this.master);
    source.start(t);
  }

  swing() { this.noiseBurst(0.12, 2400, 0.07); }
  chop() { this.noiseBurst(0.09, 700, 0.24); this.tone(95, 0.09, 'triangle', 0.14, 60); }
  thud() { this.tone(70, 0.16, 'sine', 0.3, 42); }
  pickup() { this.tone(880, 0.09, 'sine', 0.12); this.tone(1318, 0.12, 'sine', 0.1); }
  craft() { this.tone(523, 0.1, 'triangle', 0.14); this.tone(784, 0.14, 'triangle', 0.12); }
  denied() { this.tone(196, 0.14, 'square', 0.06, 147); }
  splash() { this.noiseBurst(0.2, 1500, 0.1); }
  hurt() { this.tone(220, 0.16, 'sawtooth', 0.14, 110); }
  growl() { this.tone(82, 0.5, 'sawtooth', 0.2, 55); this.noiseBurst(0.4, 300, 0.12); }
  steal() { this.tone(1046, 0.08, 'sine', 0.1, 1568); }
  win() {
    for (const [i, f] of [523, 659, 784, 1046].entries()) {
      setTimeout(() => this.tone(f, 0.4, 'triangle', 0.16), i * 130);
    }
  }
  lose() { this.tone(330, 0.5, 'triangle', 0.16, 165); }
}
