// Synthesised WebAudio sound: no audio files, everything is oscillators
// and filtered noise. Created lazily on the first user gesture, because
// browsers block audio before interaction.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.muted = false;
  }

  // Call from a keydown / click handler. Safe to call repeatedly.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'sine';
      this.engineOsc2.frequency.value = 110;
      const g2 = this.ctx.createGain();
      g2.gain.value = 0.4;
      this.engineOsc.connect(this.engineGain);
      this.engineOsc2.connect(g2);
      g2.connect(this.engineGain);
      this.engineOsc.start();
      this.engineOsc2.start();
    } catch (err) {
      this.ctx = null; // audio is decoration; the game plays fine without it
    }
  }

  // Engine hum follows the throttle: louder and higher when you push it.
  setEngine(throttle, airborne) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const vol = 0.02 + throttle * 0.05 + (airborne ? 0.01 : 0);
    this.engineGain.gain.setTargetAtTime(vol, t, 0.1);
    this.engineOsc.frequency.setTargetAtTime(52 + throttle * 68, t, 0.1);
    this.engineOsc2.frequency.setTargetAtTime(104 + throttle * 136, t, 0.1);
  }

  _blip(freq, dur, type, vol, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // Bright two-note chime when a ring is threaded.
  chime() {
    this._blip(880, 0.25, 'sine', 0.16);
    this._blip(1318, 0.4, 'sine', 0.14, 0.08);
  }

  // Short noise burst for splashes and spray.
  splash(big = false) {
    if (!this.ctx || this.muted) return;
    const dur = big ? 0.5 : 0.22;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = big ? 900 : 1600;
    const g = this.ctx.createGain();
    g.gain.value = big ? 0.3 : 0.12;
    src.connect(f);
    f.connect(g);
    g.connect(this.ctx.destination);
    src.start();
  }

  // Low thud for a touchdown.
  thud() {
    this._blip(70, 0.3, 'sine', 0.3);
  }

  // Happy blip for a pickup (sailor, fuel).
  pickup() {
    this._blip(660, 0.15, 'triangle', 0.15);
    this._blip(990, 0.2, 'triangle', 0.15, 0.07);
  }
}
