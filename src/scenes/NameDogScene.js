import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, BROWNIE_NAMES } from '../config.js';
import { setupCamera, text, goTo, fadeIn } from '../ui/base.js';
import { BROWNIE_KEY } from '../gfx/brownie.js';
import Dialogue from '../ui/Dialogue.js';
import { addWarmBackdrop } from '../fx/backdrop.js';
import TextInput from '../ui/TextInput.js';
import { chime } from '../audio.js';
import * as State from '../state.js';
import { TEKSTY } from '../content/teksty.js';

// Wbiega jamnik bez imienia, Tosia go nazywa.
export default class NameDogScene extends Phaser.Scene {
  constructor() {
    super('NameDog');
  }

  async create() {
    setupCamera(this);
    fadeIn(this);

    // podłoga — tymczasowa, do podmiany na tileset
    addWarmBackdrop(this, { lights: 18 });
    const floor = this.add.graphics();
    // jasna, miodowa podłoga + czerwony dywan, żeby jamnik się odcinał
    floor.fillStyle(0xc08a58, 1).fillRect(-400, 110, GAME_W + 800, GAME_H - 110);
    floor.fillStyle(0xd9a46e, 1).fillRect(-400, 110, GAME_W + 800, 2);
    for (let x = -400; x < GAME_W + 400; x += 32) floor.fillStyle(0xa8744a, 1).fillRect(x, 112, 1, GAME_H);
    floor.fillStyle(0x8e2f2a, 1).fillRect(GAME_W / 2 - 70, 116, 140, 26);
    floor.fillStyle(0xb5443a, 1).fillRect(GAME_W / 2 - 67, 118, 134, 22);
    floor.fillStyle(0xe8c070, 1).fillRect(GAME_W / 2 - 62, 122, 124, 1).fillRect(GAME_W / 2 - 62, 135, 124, 1);

    this.dog = this.add.sprite(-40, 128, BROWNIE_KEY, 0).setOrigin(0.5, 1).setScale(2);
    this.dog.play('brownie-walk');
    await this.tween({ targets: this.dog, x: GAME_W / 2, duration: 1600, ease: 'Sine.Out' });
    this.dog.stop().setFrame(0);
    this.hop();

    const d = new Dialogue(this);
    await this.say(d, TEKSTY.imie.przywitanie, '???');
    d.hide();

    const name = await this.askName();
    const isBrownie = BROWNIE_NAMES.includes(name.toLowerCase());
    State.save({ dogName: name });
    chime();
    this.hop();
    this.hop(250);

    await this.say(d, isBrownie ? TEKSTY.imie.brownie : TEKSTY.imie.inne, name);
    await this.say(d, TEKSTY.imie.koniec, name);
    d.hide();
    goTo(this, 'Party', null, 900);
  }

  askName() {
    return new Promise((resolve) => {
      const q = text(this, GAME_W / 2, 20, TEKSTY.imie.pytanie, {
        size: 11,
        color: COLORS.paper,
        stroke: COLORS.ink,
      }).setOrigin(0.5);
      const input = new TextInput(this, { x: GAME_W / 2 - 70, y: 34, w: 140, placeholder: TEKSTY.imie.podpowiedzPola, maxLength: 14 });
      const ok = text(this, GAME_W / 2, 70, TEKSTY.imie.przycisk, { size: 9, color: COLORS.warm }).setOrigin(0.5).setInteractive();
      const submit = () => {
        const v = input.value;
        if (!v) {
          input.shake();
          return;
        }
        input.blur();
        input.destroy();
        q.destroy();
        ok.destroy();
        resolve(v.charAt(0).toUpperCase() + v.slice(1));
      };
      ok.on('pointerdown', submit);
      input.onSubmit(submit);
    });
  }

  // dialog z pliku tekstów: '{pies}' / '{PIES}' = imię jamnika
  async say(d, lines, dogName) {
    for (const [who, line] of lines) {
      const speaker = who === '{pies}' ? dogName : who;
      await d.say(speaker, line.replaceAll('{PIES}', String(dogName).toUpperCase()).replaceAll('{pies}', dogName));
    }
  }

  hop(delay = 0) {
    this.tweens.add({ targets: this.dog, y: '-=8', yoyo: true, duration: 140, delay, ease: 'Quad.Out' });
  }

  tween(cfg) {
    return new Promise((resolve) => this.tweens.add({ ...cfg, onComplete: resolve }));
  }
}
