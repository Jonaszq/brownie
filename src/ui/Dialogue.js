import { GAME_W, GAME_H, COLORS } from '../config.js';
import { text } from './base.js';
import { blip } from '../audio.js';
import * as State from '../state.js';
import { makePortrait } from '../gfx/portraits.js';

// Okno dialogowe na dole ekranu.
// Użycie:
//   const d = new Dialogue(scene);
//   await d.say('Brownie', 'Cześć!');
//   const i = await d.choose('Brownie', 'I co?', ['Tak', 'Nie']);
//
// Tap: gdy tekst się pisze — pokazuje całość; gdy gotowy — przechodzi dalej.

const SPEAKERS = {
  Brownie: { color: '#e8a65d', pitch: 760 },
  Jonasz: { color: '#8fb4e0', pitch: 360 },
  Tosia: { color: '#e88a7a', pitch: 560 },
  Mateusz: { color: '#a9d18e', pitch: 420 },
  default: { color: COLORS.paperDark, pitch: 500 },
};

const PAD = 8;
const BOX_H = 52;
const CPS = 40; // znaki na sekundę

export default class Dialogue {
  constructor(scene, { depth = 400 } = {}) {
    this.scene = scene;
    this.depth = depth;
    const y = GAME_H - BOX_H - 6;
    this.y = y;

    this.box = scene.add.graphics().setDepth(depth);
    this.drawBox(y);

    this.nameText = text(scene, 14 + PAD, y - 7, '', { size: 8, color: COLORS.ink }).setDepth(depth + 2);
    this.nameBg = scene.add.graphics().setDepth(depth + 1);
    this.body = text(scene, 14 + PAD, y + 9, '', {
      size: 9,
      color: COLORS.ink,
      wrap: GAME_W - 28 - PAD * 2,
    }).setDepth(depth + 2);
    this.arrow = text(scene, GAME_W - 30, y + BOX_H - 14, '▼', { size: 8, color: COLORS.ink }).setDepth(depth + 2);
    this.arrowTween = scene.tweens.add({ targets: this.arrow, alpha: 0.3, yoyo: true, repeat: -1, duration: 400 });

    // portret mówiącej postaci (lewa część okna)
    this.portraits = {}; // imię → klucz arkusza postaci, ustawia scena
    this.portraitBg = scene.add.graphics().setDepth(depth + 1);
    this.portrait = scene.add.image(0, 0, '__DEFAULT').setDepth(depth + 2).setVisible(false);
    this.hasPortrait = false;

    this.choiceObjs = [];
    this.setVisible(false);
  }

  // Przenosi okno na górę albo dół ekranu (żeby nie zasłaniało postaci)
  setTop(top) {
    const y = top ? 22 : GAME_H - BOX_H - 6;
    if (y === this.y) return;
    this.y = y;
    this.drawBox(y);
    this.nameText.setY(y - 7);
    this.body.setY(y + 9);
    this.arrow.setY(y + BOX_H - 14);
    this.layoutPortrait();
  }

  // Portret stoi nad oknem (gdy okno jest na dole) albo pod nim (gdy na górze),
  // a plakietka z imieniem przesuwa się obok portretu.
  layoutPortrait() {
    this.portraitBg.clear();
    const bottom = this.y > GAME_H / 2;
    const pw = this.hasPortrait ? this.portrait.displayWidth : 0;
    this.nameText.setX(14 + PAD + (this.hasPortrait ? pw + 6 : 0));
    if (!this.hasPortrait) return;
    if (bottom) this.portrait.setOrigin(0, 1).setPosition(20, this.y - 2);
    else this.portrait.setOrigin(0, 0).setPosition(20, this.y + BOX_H + 3);
  }

  drawBox(y) {
    const g = this.box;
    g.clear();
    g.fillStyle(0x3a2a2a, 1).fillRect(12, y - 2, GAME_W - 24, BOX_H + 4);
    g.fillStyle(0xf4e9d8, 1).fillRect(14, y, GAME_W - 28, BOX_H);
    g.fillStyle(0xd9c6a8, 1).fillRect(14, y + BOX_H - 3, GAME_W - 28, 3);
  }

  setVisible(v) {
    [this.box, this.body, this.arrow, this.nameText, this.nameBg].forEach((o) => o.setVisible(v));
    this.portrait.setVisible(v && this.hasPortrait);
    this.portraitBg.setVisible(v && this.hasPortrait);
  }

  setSpeaker(name) {
    // portret
    const key = name && (this.portraits[name] || (name === State.get().dogName || name === '???' ? 'brownie' : null));
    const pk = key ? makePortrait(this.scene, key) : null;
    this.hasPortrait = !!pk;
    if (pk) {
      const t = this.scene.textures.get(pk).getSourceImage();
      this.portrait.setTexture(pk).setScale(Math.max(2, Math.floor(Math.min(78 / t.width, 60 / t.height))));
    }
    this.layoutPortrait();
    this.portrait.setVisible(this.hasPortrait);
    this.portraitBg.setVisible(this.hasPortrait);
    const isDog = name && (name === State.get().dogName || name === '???');
    const s = isDog ? SPEAKERS.Brownie : SPEAKERS[name] || SPEAKERS.default;
    this.pitch = s.pitch;
    if (!name) {
      this.nameText.setVisible(false);
      this.nameBg.setVisible(false);
      return;
    }
    this.nameText.setText(name).setVisible(true);
    const w = Math.ceil(this.nameText.width) + 10;
    this.nameBg
      .clear()
      .fillStyle(0x3a2a2a, 1)
      .fillRect(this.nameText.x - 5, this.y - 9, w + 2, 13)
      .fillStyle(Phaser_hex(s.color), 1)
      .fillRect(this.nameText.x - 4, this.y - 8, w, 11)
      .setVisible(true);
  }

  // Pisze tekst litera po literze. Zwraca Promise, który kończy się po tapnięciu.
  say(speaker, str) {
    return new Promise((resolve) => {
      this.setVisible(true);
      this.clearChoices();
      this.setSpeaker(speaker);
      this.arrow.setVisible(false);
      this.body.setText('');

      let i = 0;
      let done = false;
      const chars = [...str];
      const timer = this.scene.time.addEvent({
        delay: 1000 / CPS,
        loop: true,
        callback: () => {
          i++;
          this.body.setText(chars.slice(0, i).join(''));
          if (i % 2 === 0 && chars[i - 1] !== ' ') blip(this.pitch);
          if (i >= chars.length) finish();
        },
      });

      const finish = () => {
        if (done) return;
        done = true;
        timer.remove();
        this.body.setText(str);
        this.arrow.setVisible(true);
        // drugi tap = dalej (małe opóźnienie, żeby nie przeskoczyć przypadkiem)
        this.scene.time.delayedCall(120, () => {
          this.scene.input.once('pointerdown', () => {
            this.arrow.setVisible(false);
            resolve();
          });
        });
      };

      this.scene.time.delayedCall(80, () => {
        this.scene.input.once('pointerdown', () => finish());
      });
    });
  }

  // Pytanie z przyciskami. Zwraca indeks wybranej odpowiedzi.
  // onPick(i) może zwrócić false, żeby zablokować wybór (np. "Nie" w aucie).
  async choose(speaker, str, options, { onPick } = {}) {
    await this.typeOnly(speaker, str);
    return new Promise((resolve) => {
      const n = options.length;
      const bw = Math.min(110, (GAME_W - 40 - (n - 1) * 8) / n);
      const total = n * bw + (n - 1) * 8;
      const x0 = (GAME_W - total) / 2;
      // przyciski nad oknem, a gdy okno jest na górze ekranu — pod nim
      const by = this.y < GAME_H / 2 ? this.y + BOX_H + 6 : this.y - 26;
      options.forEach((label, i) => {
        const x = x0 + i * (bw + 8);
        const bg = this.scene.add.graphics().setDepth(this.depth + 3);
        const draw = (hover) => {
          bg.clear()
            .fillStyle(0x3a2a2a, 1)
            .fillRect(x - 1, by - 1, bw + 2, 18)
            .fillStyle(hover ? 0xe8a65d : 0xf4e9d8, 1)
            .fillRect(x, by, bw, 16);
        };
        draw(false);
        const t = text(this.scene, x + bw / 2, by + 8, label, { size: 8, color: COLORS.ink })
          .setOrigin(0.5)
          .setDepth(this.depth + 4);
        const zone = this.scene.add.zone(x, by, bw, 16).setOrigin(0).setInteractive().setDepth(this.depth + 5);
        zone.on('pointerdown', (p, lx, ly, ev) => {
          ev?.stopPropagation?.();
          draw(true);
          const ok = onPick ? onPick(i) : true;
          if (ok === false) return;
          this.scene.time.delayedCall(150, () => {
            this.clearChoices();
            resolve(i);
          });
        });
        this.choiceObjs.push(bg, t, zone);
        this.choiceObjs[`btn${i}`] = { bg, t, zone, draw, x, y: by, w: bw };
      });
    });
  }

  // Pisze tekst bez czekania na tap (przed wyborem)
  typeOnly(speaker, str) {
    return new Promise((resolve) => {
      this.setVisible(true);
      this.clearChoices();
      this.setSpeaker(speaker);
      this.arrow.setVisible(false);
      let i = 0;
      const chars = [...str];
      const timer = this.scene.time.addEvent({
        delay: 1000 / CPS,
        loop: true,
        callback: () => {
          i++;
          this.body.setText(chars.slice(0, i).join(''));
          if (i % 2 === 0) blip(this.pitch);
          if (i >= chars.length) {
            timer.remove();
            resolve();
          }
        },
      });
    });
  }

  clearChoices() {
    this.choiceObjs.forEach((o) => o.destroy?.());
    this.choiceObjs = [];
  }

  hide() {
    this.clearChoices();
    this.setVisible(false);
  }
}

function Phaser_hex(css) {
  return parseInt(css.replace('#', ''), 16);
}
