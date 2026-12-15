import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS } from '../config.js';
import { setupCamera, text, fadeIn } from '../ui/base.js';
import { addRain } from '../fx/rain.js';
import { addWarmBackdrop } from '../fx/backdrop.js';
import * as State from '../state.js';
import { TEKSTY } from '../content/teksty.js';

// Zaślepka: tu w kolejnym kroku wejdzie Scena 1 — Osiemnastka Mateusza.
export default class PlaceholderScene extends Phaser.Scene {
  constructor() {
    super('Placeholder');
  }

  create(data = {}) {
    setupCamera(this);
    addWarmBackdrop(this);
    fadeIn(this, 900);
    addRain(this);
    const s = State.get();
    text(this, GAME_W / 2, GAME_H / 2 - 16, data.title || TEKSTY.zaslepki.ciagDalszy, {
      size: 10,
      color: COLORS.paper,
    }).setOrigin(0.5);
    text(this, GAME_W / 2, GAME_H / 2 + 4, data.subtitle || TEKSTY.zaslepki.wBudowie, {
      size: 8,
      color: COLORS.paperDark,
    }).setOrigin(0.5);
    text(this, GAME_W / 2, GAME_H / 2 + 20, `(jamnik: ${s.dogName ?? '—'})`, { size: 7, color: COLORS.warm }).setOrigin(0.5);
  }
}
