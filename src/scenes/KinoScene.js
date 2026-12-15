import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS } from '../config.js';
import { setupCamera, text, goTo, fadeIn } from '../ui/base.js';
import Dialogue from '../ui/Dialogue.js';
import { makeCharAnims } from '../world/Actor.js';
import { BROWNIE_KEY } from '../gfx/brownie.js';
import { TEKSTY } from '../content/teksty.js';
import { tone, clap, getCtx } from '../audio.js';
import * as State from '../state.js';

// Scena 4 — kino. Widok od strony ekranu na widownię; film widać w okienku u góry
// (własny pixelowy potwór, nie postacie z filmu). Przy straszakach Jonasz podskakuje
// i chowa się za Tosią, a gracz tapie, żeby się z niego śmiać. Nie da się przegrać.

const TX = TEKSTY.kino;
const ROW = { back: 120, mid: 156, front: 194 }; // rzędy foteli (linia stóp)
const FILM = { x: 132, y: 8, w: 120, h: 62 }; // okienko z filmem

export default class KinoScene extends Phaser.Scene {
  constructor() {
    super('Kino');
  }

  create() {
    setupCamera(this);
    State.save({ scene: 'Kino' });
    this.dogName = State.get().dogName || 'Brownie';
    ['tosia', 'jonasz', 'gosc1', 'gosc2', 'gosc3', 'gosc4', 'gosc5', 'typ1'].forEach((k) => makeCharAnims(this, k));

    this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x120a10).setDepth(-50);
    // widownia: osoby w rzędach, przed nimi oparcia foteli
    const people = [
      ['gosc2', 70, ROW.back], ['gosc4', 110, ROW.back], ['typ1', 300, ROW.back], ['gosc3', 334, ROW.back],
      ['gosc1', 92, ROW.mid], ['gosc5', 290, ROW.mid],
      ['gosc4', 150, ROW.front], ['gosc2', 240, ROW.front],
    ];
    this.audience = people.map(([k, x, y], i) => this.add.sprite(x, y, k, i % 2 ? 0 : 8).setOrigin(0.5, 27 / 32).setDepth(y));
    this.tosia = this.add.sprite(176, ROW.mid, 'tosia', 8).setOrigin(0.5, 27 / 32).setDepth(ROW.mid);
    this.jonasz = this.add.sprite(204, ROW.mid, 'jonasz', 0).setOrigin(0.5, 27 / 32).setDepth(ROW.mid);
    this.jBase = { x: this.jonasz.x, y: this.jonasz.y };
    this.dog = this.add.sprite(150, ROW.mid - 4, BROWNIE_KEY, 0).setOrigin(0.5, 1).setDepth(ROW.mid);
    this.drawPopcorn(162, ROW.mid - 10);
    [ROW.back, ROW.mid, ROW.front].forEach((y) => this.seatRow(y));

    // światło z ekranu na widownię
    this.screenLight = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x6a8ad4, 0.08).setDepth(300).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: this.screenLight, fillAlpha: 0.14, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.InOut' });
    this.makeFilm();

    this.dialogue = new Dialogue(this);
    this.dialogue.portraits = { Jonasz: 'jonasz', Tosia: 'tosia' };
    fadeIn(this, 800);
    this.run();
  }

  async run() {
    await this.titleCard(TX.card);
    await this.say(TX.przed);
    await this.seans();
    await this.say(TX.wyjscie);
    await this.endCard();
    State.save({ scene: 'Randki' });
    goTo(this, 'Randki', null, 900);
  }

  // ---------- seans: 4 straszaki ----------
  async seans() {
    this.meter = this.makeMeter();
    this.hintT = text(this, GAME_W / 2, 206, TX.hint, { size: 7, color: '#ffd27a', stroke: COLORS.ink }).setOrigin(0.5, 1).setDepth(460);
    this.tweens.add({ targets: this.hintT, alpha: 0.4, yoyo: true, repeat: -1, duration: 600 });
    this.input.on('pointerdown', this.laugh, this);
    for (let i = 0; i < 4; i++) {
      await this.tension(i === 3 ? 4200 : 3000 + i * 300);
      await this.scare(i);
      if (i < 3) this.bubble(TX.piesDymki[i]);
      await this.wait(1800);
    }
    this.bubble(TX.piesDymki[3]);
    this.input.off('pointerdown', this.laugh, this);
    this.hintT.destroy();
    this.meter.set(1);
    const w = text(this, GAME_W / 2, 92, TX.wynik, { size: 10, color: '#ffd27a', stroke: COLORS.ink }).setOrigin(0.5).setDepth(470);
    await this.wait(2200);
    w.destroy();
    this.film.setVisible(false);
  }

  // drzwi na ekranie powoli się uchylają, bije serce
  async tension(ms) {
    this.scaring = false;
    this.drawFilm(0);
    const t0 = this.time.now;
    const beat = this.time.addEvent({
      delay: 600,
      loop: true,
      callback: () => {
        // bicie serca: dwa niskie uderzenia
        tone(55, this.audioNow(), 0.12, { type: 'sine', vol: 0.12 });
        this.time.delayedCall(150, () => tone(50, this.audioNow(), 0.12, { type: 'sine', vol: 0.09 }));
      },
    });
    await new Promise((r) => {
      const ev = this.time.addEvent({
        delay: 50,
        loop: true,
        callback: () => {
          const k = Math.min(1, (this.time.now - t0) / ms);
          this.drawFilm(k);
          if (k >= 1) {
            ev.remove();
            r();
          }
        },
      });
    });
    beat.remove();
  }

  async scare(i) {
    this.scaring = true;
    this.scareIndex = i;
    // błysk i potwór na ekranie
    this.drawFilm(1, true);
    const flash = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0xffffff, 0.5).setDepth(450);
    this.tweens.add({ targets: flash, alpha: 0, duration: 250, onComplete: () => flash.destroy() });
    this.cameras.main.shake(i === 3 ? 500 : 250, i === 3 ? 0.012 : 0.006);
    const t = this.audioNow();
    tone(880 + i * 60, t, 0.35, { type: 'sawtooth', vol: 0.06 });
    tone(932 + i * 60, t, 0.35, { type: 'square', vol: 0.04 });
    clap(t, 0.2);
    // Jonasz: podskok, krzyk, chowa się za Tosią
    const big = i === 3;
    const scream = text(this, this.jonasz.x + 6, this.jonasz.y - 34, TX.jonaszKrzyk[i], { size: big ? 14 : 9, color: '#ffffff', stroke: '#3a1a1a' })
      .setOrigin(0.5)
      .setDepth(470);
    this.tweens.add({ targets: scream, y: scream.y - 10, alpha: 0, duration: big ? 1800 : 1100, onComplete: () => scream.destroy() });
    await new Promise((r) => this.tweens.add({ targets: this.jonasz, y: this.jBase.y - 10, duration: 120, yoyo: true, ease: 'Quad.Out', onComplete: r }));
    this.tweens.add({ targets: this.jonasz, x: this.tosia.x + 6, duration: 200 }); // za Tosię
    this.jonasz.setDepth(this.tosia.depth - 1);
    this.flyPopcorn(big ? 14 : 5);
    if (big) this.audience.forEach((a) => this.tweens.add({ targets: a, y: a.y - 3, yoyo: true, duration: 120, onComplete: () => a.setFrame(a.x < 192 ? 8 : 0) }));
    await this.wait(1500);
    this.scaring = false;
    this.tweens.add({ targets: this.jonasz, x: this.jBase.x, duration: 400 });
    this.jonasz.setDepth(ROW.mid);
    this.drawFilm(0);
  }

  // tap: Tosia śmieje się z Jonasza
  laugh() {
    const i = this.scareIndex ?? 0;
    const strength = this.scaring ? 0.09 : 0.02;
    this.meter.add(strength);
    const t = text(this, this.tosia.x - 8 + Math.random() * 8, this.tosia.y - 30, TX.tosiaSmiech[Math.min(i, 3)], { size: this.scaring ? 8 : 6, color: '#ffd27a', stroke: COLORS.ink })
      .setOrigin(0.5)
      .setDepth(470);
    this.tweens.add({ targets: t, y: t.y - 12, alpha: 0, duration: 700, onComplete: () => t.destroy() });
    this.tweens.add({ targets: this.tosia, y: ROW.mid - 2, yoyo: true, duration: 80 });
  }

  // ---------- film w okienku ----------
  makeFilm() {
    this.add.rectangle(FILM.x + FILM.w / 2, FILM.y + FILM.h / 2, FILM.w + 6, FILM.h + 6, 0x3a2a2a).setDepth(400);
    this.film = this.add.graphics().setDepth(401);
    this.add.rectangle(GAME_W / 2, FILM.y + FILM.h + 10, FILM.w + 60, 10, 0x6a8ad4, 0.12).setDepth(399).setBlendMode(Phaser.BlendModes.ADD);
  }

  // k: 0..1 jak bardzo uchylone drzwi; scare: potwór na ekranie
  drawFilm(k, scare = false) {
    const g = this.film.clear();
    const { x, y, w, h } = FILM;
    g.fillStyle(0x10141c, 1).fillRect(x, y, w, h);
    g.fillStyle(0x1a2230, 1).fillRect(x, y + h - 14, w, 14); // podłoga
    // korytarz w perspektywie
    g.fillStyle(0x161c28, 1).fillTriangle(x, y, x + 30, y + 14, x, y + h);
    g.fillStyle(0x161c28, 1).fillTriangle(x + w, y, x + w - 30, y + 14, x + w, y + h);
    // drzwi
    const dx = x + w / 2 - 12;
    g.fillStyle(0x05060a, 1).fillRect(dx, y + 14, 24, 34);
    g.fillStyle(0x4a3a2a, 1).fillRect(dx, y + 14, 24 * (1 - k * 0.7), 34);
    g.fillStyle(0x2a2018, 1).fillRect(dx + 24 * (1 - k * 0.7) - 2, y + 14, 2, 34);
    if (k > 0.5 && !scare) {
      g.fillStyle(0xe8f0ff, 1).fillRect(dx + 21, y + 26, 1, 1).fillRect(dx + 23, y + 26, 1, 1); // oczy w szparze
    }
    if (scare) {
      // własny potwór: blada twarz, czarne oczy, długie włosy — na cały ekran
      g.fillStyle(0x05060a, 1).fillRect(x, y, w, h);
      g.fillStyle(0x1a1018, 1).fillEllipse(x + w / 2, y + h / 2 + 6, 70, 74);
      g.fillStyle(0xc8ccd8, 1).fillEllipse(x + w / 2, y + h / 2 + 4, 40, 50);
      g.fillStyle(0x05060a, 1).fillEllipse(x + w / 2 - 9, y + h / 2 - 2, 9, 12).fillEllipse(x + w / 2 + 9, y + h / 2 - 2, 9, 12);
      g.fillStyle(0xd94a5a, 1).fillRect(x + w / 2 - 1, y + h / 2 - 3, 2, 2).fillRect(x + w / 2 + 8, y + h / 2 - 3, 2, 2);
      g.fillStyle(0x05060a, 1).fillEllipse(x + w / 2, y + h / 2 + 18, 12, 8);
    }
  }

  // ---------- elementy sali ----------
  seatRow(y) {
    const g = this.add.graphics().setDepth(y + 1);
    for (let x = -120; x < GAME_W + 120; x += 26) {
      // niskie oparcie: zasłania tylko nogi, widać ludzi od pasa w górę
      g.fillStyle(0x3a0e14, 1).fillRoundedRect(x, y - 1, 24, 9, 3);
      g.fillStyle(0x5a1a22, 1).fillRoundedRect(x + 2, y, 20, 3, 2);
    }
  }

  drawPopcorn(x, y) {
    const g = this.add.graphics().setDepth(ROW.mid + 2);
    g.fillStyle(0xf4e9d8, 1).fillRect(x - 5, y - 2, 10, 10);
    for (let i = 0; i < 3; i++) g.fillStyle(0xd94a5a, 1).fillRect(x - 4 + i * 3, y - 2, 1, 10);
    g.fillStyle(0xfff4c8, 1).fillCircle(x - 2, y - 3, 2).fillCircle(x + 2, y - 4, 2).fillCircle(x, y - 5, 2);
  }

  flyPopcorn(n) {
    for (let i = 0; i < n; i++) {
      const p = this.add.rectangle(this.jonasz.x, this.jonasz.y - 16, 2, 2, 0xfff4c8).setDepth(460);
      this.tweens.add({
        targets: p,
        x: p.x + (Math.random() * 60 - 30),
        y: p.y - 10 - Math.random() * 20,
        duration: 300,
        ease: 'Quad.Out',
        onComplete: () => this.tweens.add({ targets: p, y: ROW.mid + 10, duration: 400, ease: 'Quad.In', onComplete: () => p.destroy() }),
      });
    }
  }

  makeMeter() {
    const label = text(this, 12, 8, TX.pasek, { size: 7, color: COLORS.paper }).setDepth(460);
    const g = this.add.graphics().setDepth(460);
    let v = 0;
    const draw = () => {
      g.clear().fillStyle(0x3a2a2a, 1).fillRect(12, 20, 92, 8).fillStyle(0x1e1a20, 1).fillRect(13, 21, 90, 6);
      g.fillStyle(0xffd27a, 1).fillRect(13, 21, Math.round(90 * v), 6);
    };
    draw();
    return {
      add: (d) => {
        v = Math.min(1, v + d);
        draw();
      },
      set: (x) => {
        v = x;
        draw();
        label.setText(`${TX.pasek}: 100%`);
      },
    };
  }

  bubble(line) {
    const str = line.replaceAll('{pies}', this.dogName);
    const t = text(this, 70, 170, str, { size: 6, color: COLORS.ink, wrap: 110 }).setOrigin(0.5, 1).setDepth(470);
    const b = t.getBounds();
    const g = this.add.graphics().setDepth(469);
    g.fillStyle(0xf4e9d8, 1).fillRoundedRect(b.x - 4, b.y - 3, b.width + 8, b.height + 6, 3);
    g.fillTriangle(b.x + b.width - 10, b.bottom + 3, b.x + b.width, b.bottom + 3, 146, ROW.mid - 14);
    this.time.delayedCall(2600, () => {
      t.destroy();
      g.destroy();
    });
  }

  // ---------- pomocnicze ----------
  // czas z tego samego kontekstu audio, w którym grają tone() i clap()
  audioNow() {
    const ctx = getCtx();
    return ctx ? ctx.currentTime : 0;
  }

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

  async titleCard([l1, l2]) {
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x2a1418, 0.95).setDepth(500);
    const a = text(this, GAME_W / 2, GAME_H / 2 - 8, l1, { size: 14, color: COLORS.paper }).setOrigin(0.5).setDepth(501);
    const b = text(this, GAME_W / 2, GAME_H / 2 + 10, l2, { size: 9, color: COLORS.warm }).setOrigin(0.5).setDepth(501);
    await this.wait(1800);
    await new Promise((r) => this.tweens.add({ targets: [bg, a, b], alpha: 0, duration: 700, onComplete: r }));
    [bg, a, b].forEach((o) => o.destroy());
  }

  async endCard() {
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x2a1418, 0).setDepth(700);
    await new Promise((r) => this.tweens.add({ targets: bg, fillAlpha: 1, duration: 800, onComplete: r }));
    const lines = TX.koniec.map((l, i) => text(this, GAME_W / 2, GAME_H / 2 - 8 + i * 16, l, { size: 11, color: i ? COLORS.warm : COLORS.paper }).setOrigin(0.5).setDepth(701).setAlpha(0));
    for (const l of lines) {
      await new Promise((r) => this.tweens.add({ targets: l, alpha: 1, duration: 600, onComplete: r }));
      await this.wait(500);
    }
    await this.wait(1200);
  }
}
