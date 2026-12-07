// Emberwick Cup — all sound is synthesised with WebAudio.
// No audio files, no network: whistle, kick, pass, cheer and click.
export class SoundBoard {
  constructor() {
    this.context = null;
    this.muted = false;
    this.cheerGain = null;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(frequency, duration, type, volume, when = 0) {
    if (!this.context || this.muted) return;
    try {
      const start = this.context.currentTime + when;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      oscillator.connect(gain);
      gain.connect(this.context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    } catch {
      // Sound is garnish; a silent game still plays.
    }
  }

  noiseBurst(duration, volume, filterFrequency) {
    if (!this.context || this.muted) return;
    try {
      const start = this.context.currentTime;
      const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      const source = this.context.createBufferSource();
      source.buffer = buffer;
      const filter = this.context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFrequency;
      const gain = this.context.createGain();
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.context.destination);
      source.start(start);
    } catch {
      // Ignore audio failures.
    }
  }

  playKick(power) {
    this.noiseBurst(0.09, 0.25 + power * 0.35, 320);
    this.tone(120, 0.1, 'sine', 0.3);
  }

  playPass() {
    this.noiseBurst(0.06, 0.18, 700);
  }

  playBounce() {
    this.tone(180, 0.06, 'sine', 0.12);
  }

  playWhistle(blasts) {
    for (let i = 0; i < blasts; i++) {
      this.tone(2350, 0.28, 'square', 0.08, i * 0.36);
    }
  }

  playClick() {
    this.tone(880, 0.05, 'sine', 0.12);
  }

  playGoalCheer() {
    if (!this.context || this.muted) return;
    try {
      const start = this.context.currentTime;
      const duration = 1.8;
      const length = Math.floor(this.context.sampleRate * duration);
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = this.context.createBufferSource();
      source.buffer = buffer;
      const filter = this.context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      filter.Q.value = 0.6;
      const gain = this.context.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.4, start + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.context.destination);
      source.start(start);
      this.tone(523, 0.5, 'triangle', 0.12, 0.1);
      this.tone(659, 0.5, 'triangle', 0.12, 0.25);
      this.tone(784, 0.7, 'triangle', 0.14, 0.4);
    } catch {
      // Ignore audio failures.
    }
  }
}
