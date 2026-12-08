/* Interaction sounds follow the child's drawing, never a fixed video timeline. */
(function () {
  'use strict';
  class DrawingEffects {
    constructor(isNarrating) {
      this.isNarrating = isNarrating;
      this.enabled = true;
      this.players = new Map();
      this.timer = null;
      this.drawing = null;
    }
    configure(shape) {
      this.stopAll();
      this.shape = shape;
      const numbered = shape === 'kare' ? 4 : shape === 'ucgen' ? 3 : 0;
      this.drawFiles = numbered ? Array.from({length: numbered}, (_, i) => `${shape}-draw-${i + 1}`) : [`${shape}-draw`];
      this.cornerFiles = numbered ? Array.from({length: numbered}, (_, i) => `${shape}-corner-${i + 1}`) : shape === 'dikdortgen' ? ['dikdortgen-corner'] : [];
      [...this.drawFiles, ...this.cornerFiles, `${shape}-success`].forEach(name => this.player(name));
    }
    player(name) {
      if (!this.players.has(name)) {
        const audio = new Audio(`assets/effects/${name}.mp3`);
        audio.preload = 'auto';
        this.players.set(name, audio);
      }
      return this.players.get(name);
    }
    volume(value) { return value * (this.isNarrating() ? .35 : 1); }
    play(name, volume, kind) {
      if (!this.enabled || document.hidden) return null;
      const audio = this.player(name);
      audio.volume = this.volume(volume);
      audio.currentTime = 0;
      audio.play().catch(() => {});
      document.dispatchEvent(new CustomEvent('drawing-effect', {detail: {shape: this.shape, kind, file: name}}));
      return audio;
    }
    move(edge = 0) {
      if (!this.enabled || document.hidden) return;
      const name = this.drawFiles[edge % this.drawFiles.length];
      if (this.drawing !== name) {
        this.stopDrawing();
        this.drawing = name;
        const audio = this.play(name, .18, 'draw');
        if (audio) audio.loop = true;
      }
      this.player(name).volume = this.volume(.18);
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.stopDrawing(), 130);
    }
    corner(number) {
      if (this.cornerFiles.length) this.play(this.cornerFiles[(number - 1) % this.cornerFiles.length], .35, 'corner');
    }
    success() {
      this.stopDrawing();
      this.play(`${this.shape}-success`, .32, 'success');
    }
    stopDrawing() {
      clearTimeout(this.timer);
      this.timer = null;
      if (this.drawing) {
        const audio = this.player(this.drawing);
        audio.pause(); audio.loop = false; audio.currentTime = 0;
        this.drawing = null;
      }
    }
    stopAll() {
      this.stopDrawing();
      this.players.forEach(audio => { audio.pause(); audio.currentTime = 0; });
    }
    setEnabled(value) { this.enabled = value; if (!value) this.stopAll(); }
  }
  window.DrawingEffects = DrawingEffects;
})();
