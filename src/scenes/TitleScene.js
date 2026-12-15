import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS } from '../config.js';
import { setupCamera, text, goTo, fadeIn } from '../ui/base.js';
import { addRain } from '../fx/rain.js';
import { addWarmBackdrop } from '../fx/backdrop.js';
import { unlock } from '../audio.js';
import * as State from '../state.js';
import { TEKSTY } from '../content/teksty.js';

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    setupCamera(this);
    fadeIn(this, 800);

    addWarmBackdrop(this);
    // ciepła poświata za tytułem
    const glow = this.add.graphics();
    for (let r = 110; r > 0; r -= 10) {
      glow.fillStyle(0xffc86b, 0.03).fillCircle(GAME_W / 2, GAME_H / 2 - 14, r);
    }

    text(this, GAME_W / 2, GAME_H / 2 - 22, TEKSTY.tytul.nazwa, {
      size: 20,
      color: COLORS.paper,
      stroke: COLORS.ink,
    }).setOrigin(0.5);

    const hint = text(this, GAME_W / 2, GAME_H / 2 + 14, TEKSTY.tytul.start, {
      size: 8,
      color: COLORS.paperDark,
    }).setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0.25, yoyo: true, repeat: -1, duration: 900 });

    addRain(this);

    this.input.once('pointerdown', () => {
      unlock();
      goFullscreen();
      const s = State.get();
      if (!s.unlocked) goTo(this, 'Password');
      else if (!s.dogName) goTo(this, 'NameDog');
      else if (s.scene === 'Party' || !s.scene) goTo(this, 'Party');
      else if (s.scene === 'Belgijka') goTo(this, 'Belgijka');
      else if (['Telefon', 'Droga', 'Jezioro', 'Kino', 'Randki', 'Auto', 'Poznan', 'Final'].includes(s.scene)) goTo(this, s.scene);
      else goTo(this, 'Placeholder', { title: s.scene });
    });
  }
}

// Android/Chrome: pełny ekran bez paska przeglądarki + blokada poziomu.
// iPhone (Safari) tego nie obsługuje — tam po prostu nic się nie dzieje.
function goFullscreen() {
  const el = document.documentElement;
  if (!document.fullscreenEnabled || document.fullscreenElement || !el.requestFullscreen) return;
  el.requestFullscreen({ navigationUI: 'hide' })
    .then(() => screen.orientation?.lock?.('landscape'))
    .catch(() => {});
}
