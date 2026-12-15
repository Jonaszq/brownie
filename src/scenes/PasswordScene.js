import * as Phaser from 'phaser';
import { GAME_W, COLORS, PASSWORD_ACCEPT } from '../config.js';
import { setupCamera, text, goTo, fadeIn } from '../ui/base.js';
import { addRain } from '../fx/rain.js';
import { addWarmBackdrop } from '../fx/backdrop.js';
import TextInput from '../ui/TextInput.js';
import { chime, buzz } from '../audio.js';
import * as State from '../state.js';
import { TEKSTY } from '../content/teksty.js';

// Kłódka: "Kiedy to się zaczęło?" — data osiemnastki.
export default class PasswordScene extends Phaser.Scene {
  constructor() {
    super('Password');
  }

  create() {
    setupCamera(this);
    addWarmBackdrop(this);
    fadeIn(this);
    addRain(this, { count: 40, alpha: 0.35 });

    this.lock = this.drawLock(GAME_W / 2, 40);

    text(this, GAME_W / 2, 74, TEKSTY.haslo.pytanie, { size: 12, color: COLORS.paper, stroke: COLORS.ink }).setOrigin(0.5);

    this.input_ = new TextInput(this, { x: GAME_W / 2 - 70, y: 90, w: 140, placeholder: TEKSTY.haslo.podpowiedzPola, inputmode: 'numeric' });

    const btn = this.makeButton(GAME_W / 2, 132, TEKSTY.haslo.przycisk, () => this.check());
    this.input_.onSubmit(() => this.check());

    this.hint = text(this, GAME_W / 2, 158, '', { size: 8, color: COLORS.warm }).setOrigin(0.5);
    this.tries = 0;
    this.btn = btn;
  }

  check() {
    const v = this.input_.value;
    if (PASSWORD_ACCEPT(v)) {
      chime();
      this.input_.blur();
      State.save({ unlocked: true });
      this.tweens.add({ targets: this.lock.shackle, y: '-=6', duration: 250, ease: 'Back.Out' });
      this.time.delayedCall(700, () => goTo(this, 'NameDog'));
      return;
    }
    buzz();
    this.tries++;
    this.input_.shake();
    this.tweens.add({ targets: this.lock.root, x: { from: -3, to: 0 }, duration: 260, ease: 'Elastic.Out' });
    const lines = TEKSTY.haslo.zlaData;
    this.hint.setText(`${TEKSTY.haslo.ktoMowi}: ${lines[Math.min(this.tries - 1, lines.length - 1)]}`);
  }

  drawLock(x, y) {
    const root = this.add.container(0, 0);
    const shackle = this.add.graphics();
    shackle.lineStyle(3, 0x3a2a2a, 1).strokeRoundedRect(x - 8, y - 14, 16, 18, 7);
    shackle.lineStyle(1, 0xd9c6a8, 1).strokeRoundedRect(x - 8, y - 14, 16, 18, 7);
    const body = this.add.graphics();
    body.fillStyle(0x3a2a2a, 1).fillRect(x - 13, y - 3, 26, 22);
    body.fillStyle(0xe8a65d, 1).fillRect(x - 11, y - 1, 22, 18);
    body.fillStyle(0xc4813f, 1).fillRect(x - 11, y + 13, 22, 4);
    body.fillStyle(0x3a2a2a, 1).fillRect(x - 2, y + 4, 4, 7);
    root.add([shackle, body]);
    return { root, shackle };
  }

  makeButton(cx, cy, label, onClick) {
    const w = 80;
    const h = 18;
    const g = this.add.graphics();
    const draw = (down) =>
      g
        .clear()
        .fillStyle(0x3a2a2a, 1)
        .fillRect(cx - w / 2 - 1, cy - h / 2 - 1, w + 2, h + 2)
        .fillStyle(down ? 0xe8a65d : 0xf4e9d8, 1)
        .fillRect(cx - w / 2, cy - h / 2, w, h);
    draw(false);
    text(this, cx, cy, label, { size: 9, color: COLORS.ink }).setOrigin(0.5);
    const z = this.add.zone(cx, cy, w, h).setInteractive();
    z.on('pointerdown', () => draw(true));
    z.on('pointerup', () => {
      draw(false);
      onClick();
    });
    z.on('pointerout', () => draw(false));
    return z;
  }
}
