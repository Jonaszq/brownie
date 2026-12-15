import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS } from '../config.js';
import { setupCamera, text, goTo, fadeIn } from '../ui/base.js';
import { addRain } from '../fx/rain.js';
import { addWarmBackdrop } from '../fx/backdrop.js';
import Dialogue from '../ui/Dialogue.js';
import { BROWNIE_KEY } from '../gfx/brownie.js';
import { TEKSTY } from '../content/teksty.js';
import * as State from '../state.js';

// Przerywnik między kinem a autem: zrywany kalendarz przewija kolejne randki
// (coraz szybciej, na każdej kartce serduszko), potem napis „Kilka randek później”.

const TX = TEKSTY.randki;
const MIESIACE = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const DNI = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const CAL = { x: GAME_W / 2, y: 100, w: 78, h: 88 };

export default class RandkiScene extends Phaser.Scene {
  constructor() {
    super('Randki');
  }

  create() {
    setupCamera(this);
    State.save({ scene: 'Randki' });
    this.dogName = State.get().dogName || 'Brownie';
    addWarmBackdrop(this);
    addRain(this, { depth: 300 });
    this.dialogue = new Dialogue(this);
    fadeIn(this, 800);
    this.run();
  }

  async run() {
    const dates = TX.daty.map((d) => new Date(`${d}T12:00:00`));
    // kartki od ostatniej (spód bloku) do pierwszej (na wierzchu)
    this.drawBlockBase();
    const pages = dates.map((d, i) => this.makePage(d, i)).reverse();
    pages.forEach((p, i) => p.setDepth(10 + i));
    await this.wait(900);

    // zrywanie kartek: najpierw powoli, potem coraz szybciej
    const top = pages.slice(1).reverse(); // wszystkie poza ostatnią datą
    for (let i = 0; i < top.length; i++) {
      const pause = Math.max(140, 900 - i * 160);
      await this.tearOff(top[i], pause < 300 ? 320 : 520);
      await this.wait(pause);
    }
    await this.wait(700);

    // kalendarz odpływa, wchodzi napis
    const calParts = [pages[0], this.block];
    await new Promise((r) => this.tweens.add({ targets: calParts, alpha: 0, y: '-=10', duration: 700, onComplete: r }));
    const a = text(this, GAME_W / 2, GAME_H / 2 - (TX.card[1] ? 18 : 10), TX.card[0], { size: 16, color: COLORS.paper, stroke: COLORS.ink }).setOrigin(0.5).setDepth(320).setAlpha(0);
    const b = text(this, GAME_W / 2, GAME_H / 2 + 4, TX.card[1], { size: 9, color: COLORS.warm, stroke: COLORS.ink }).setOrigin(0.5).setDepth(320).setAlpha(0);
    await new Promise((r) => this.tweens.add({ targets: a, alpha: 1, duration: 800, onComplete: r }));
    if (TX.card[1]) {
      await this.wait(500);
      await new Promise((r) => this.tweens.add({ targets: b, alpha: 1, duration: 800, onComplete: r }));
    }
    await this.wait(1200);

    // jamnik dobiega i komentuje
    const dog = this.add.sprite(-20, 176, BROWNIE_KEY, 0).setOrigin(0.5, 1).setDepth(310);
    dog.play('brownie-walk');
    await new Promise((r) => this.tweens.add({ targets: dog, x: 70, duration: 1400, onComplete: r }));
    dog.stop().setFrame(0);
    await this.say(TX.pies);
    await this.wait(400);

    State.save({ scene: 'Auto' });
    goTo(this, 'Auto', null, 1000);
  }

  // ---------- kalendarz ----------
  drawBlockBase() {
    const { x, y, w, h } = CAL;
    const g = this.add.graphics().setDepth(5);
    g.fillStyle(0x000000, 0.25).fillRect(x - w / 2 + 3, y - h / 2 + 4, w, h); // cień
    g.fillStyle(0xbfae94, 1).fillRect(x - w / 2, y - h / 2 + 2, w, h); // grubość bloku
    // spirala / kółka na górze
    g.fillStyle(0x3a2a2a, 1).fillRect(x - w / 2 - 2, y - h / 2 - 6, w + 4, 6);
    for (let i = 0; i < 6; i++) g.fillStyle(0xd9c6a8, 1).fillRect(x - w / 2 + 6 + i * 13, y - h / 2 - 8, 3, 6);
    this.block = g;
  }

  makePage(date, i) {
    const { x, y, w, h } = CAL;
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0xf4e9d8, 1).fillRect(-w / 2, -h / 2, w, h);
    g.fillStyle(0xb5443a, 1).fillRect(-w / 2, -h / 2, w, 16); // czerwony pasek z miesiącem
    g.lineStyle(1, 0xd9c6a8, 1).lineBetween(-w / 2 + 6, h / 2 - 16, w / 2 - 6, h / 2 - 16);
    // serduszko tylko na ostatniej kartce (18 września)
    const last = i === TX.daty.length - 1;
    const hx = w / 2 - 11;
    const hy = h / 2 - 9;
    if (last) g.fillStyle(0xd94a5a, 1).fillCircle(hx - 2, hy - 1, 2.5).fillCircle(hx + 2, hy - 1, 2.5).fillTriangle(hx - 4.5, hy, hx + 4.5, hy, hx, hy + 5);
    const month = text(this, 0, -h / 2 + 8, MIESIACE[date.getMonth()], { size: 8, color: '#f4e9d8' }).setOrigin(0.5);
    const day = text(this, 0, -4, String(date.getDate()), { size: 32, color: '#3a2a2a' }).setOrigin(0.5);
    const wd = text(this, 0, 22, DNI[date.getDay()], { size: 7, color: '#8a6a5a' }).setOrigin(0.5);
    c.add([g, month, day, wd]);
    return c;
  }

  // kartka odrywa się od góry, obraca i spada
  tearOff(page, ms) {
    const dir = Math.random() < 0.5 ? -1 : 1;
    return new Promise((r) => {
      this.tweens.add({ targets: page, y: page.y - 6, angle: dir * 6, duration: ms * 0.3, ease: 'Quad.Out' });
      this.tweens.add({
        targets: page,
        x: page.x + dir * (90 + Math.random() * 60),
        y: GAME_H + 80,
        angle: dir * (40 + Math.random() * 40),
        alpha: 0.6,
        delay: ms * 0.3,
        duration: ms,
        ease: 'Quad.In',
        onComplete: () => page.destroy(),
      });
      this.time.delayedCall(ms * 0.3, r); // następna może ruszać, zanim ta spadnie
    });
  }

  // ---------- pomocnicze ----------
  wait(ms) {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  async say(lines) {
    for (const [who, line] of lines) {
      const name = who === '{pies}' ? this.dogName : who;
      await this.dialogue.say(name, line.replaceAll('{pies}', this.dogName));
    }
    this.dialogue.hide();
  }
}
