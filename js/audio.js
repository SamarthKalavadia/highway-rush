export class AudioEngine {
  constructor(getSettings) {
    this.getSettings = getSettings;
    this.context = null;
    this.master = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.ambientOsc = null;
    this.ambientGain = null;
    this.musicOsc = null;
    this.musicGain = null;
    this.musicStep = 0;
    this.musicTimer = null;
    this.started = false;
  }

  start() {
    if (this.started) {
      if (this.context && this.context.state === "suspended") this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.connect(this.context.destination);
      this.engineOsc = this.context.createOscillator();
      this.engineOsc.type = "sawtooth";
      this.engineGain = this.context.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(this.engineGain).connect(this.master);
      this.engineOsc.start();

      this.ambientOsc = this.context.createOscillator();
      this.ambientOsc.type = "sine";
      this.ambientOsc.frequency.value = 55;
      this.ambientGain = this.context.createGain();
      this.ambientGain.gain.value = 0;
      this.ambientOsc.connect(this.ambientGain).connect(this.master);
      this.ambientOsc.start();
      this.musicOsc = this.context.createOscillator();
      this.musicOsc.type = "triangle";
      this.musicGain = this.context.createGain();
      this.musicGain.gain.value = 0;
      this.musicOsc.connect(this.musicGain).connect(this.master);
      this.musicOsc.start();
      const notes = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23];
      this.musicTimer = window.setInterval(() => {
        if (!this.context || !this.getSettings().music || !this.getSettings().sound) return;
        this.musicOsc.frequency.setTargetAtTime(notes[this.musicStep++ % notes.length], this.context.currentTime, .12);
      }, 620);
      this.started = true;
      this.refresh();
    } catch (error) {
      console.warn("Highway Rush audio could not be initialized.", error);
    }
  }

  refresh() {
    if (!this.context) return;
    const settings = this.getSettings();
    const now = this.context.currentTime;
    const enabled = settings.sound && settings.sfx;
    this.master.gain.setTargetAtTime(settings.sound ? settings.volume : 0, now, .05);
    this.engineGain.gain.setTargetAtTime(enabled && this.running ? .035 : 0, now, .08);
    this.ambientGain.gain.setTargetAtTime(settings.sound && settings.music ? .004 : 0, now, .15);
    this.musicGain.gain.setTargetAtTime(settings.sound && settings.music ? .009 : 0, now, .15);
  }

  setRunning(running, speed = 0) {
    this.running = running;
    if (!this.context) return;
    const now = this.context.currentTime;
    this.engineOsc.frequency.setTargetAtTime(45 + speed * .72, now, .08);
    this.refresh();
  }

  play(name) {
    if (!this.context) return;
    const settings = this.getSettings();
    if (!settings.sound || !settings.sfx || settings.volume <= 0) return;
    const presets = {
      coin: [880, 1320, .13, "sine"],
      power: [520, 960, .22, "triangle"],
      shield: [180, 90, .28, "sawtooth"],
      crash: [110, 42, .48, "sawtooth"],
      click: [480, 620, .05, "sine"],
      gameover: [340, 90, .55, "triangle"]
    };
    const preset = presets[name];
    if (!preset) return;
    const [from, to, duration, type] = preset;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), now + duration);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.16, now + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + .02);
  }

  dispose() {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    if (this.context) this.context.close();
  }
}
