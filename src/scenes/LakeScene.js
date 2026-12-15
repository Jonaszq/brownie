import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS } from '../config.js';
import { setupCamera, text, goTo, fadeIn } from '../ui/base.js';
import Dialogue from '../ui/Dialogue.js';
import Actor, { makeCharAnims } from '../world/Actor.js';
import { lakePolaroidParts } from '../gfx/polaroid.js';
import { BROWNIE_KEY } from '../gfx/brownie.js';
import { textureFromRows } from '../gfx/pixels.js';
import { grass, tree, rng, disc, px, CAR_ROWS, CAR_PAL } from '../gfx/nature.js';
import { TEKSTY } from '../content/teksty.js';
import { chime } from '../audio.js';
import * as State from '../state.js';

// Scena 3b — jezioro w lesie. Ścieżka na cypelek (rozmowy po drodze), koc, uno,
// polaroid „którego nie ma”, Brownie obraża się na jezioro.

const TX = TEKSTY.jezioro;
const W = 640;
const OX = (W - GAME_W) / 2;
const PATH = [[44, 74], [90, 94], [140, 112], [190, 124], [240, 131], [292, 134]];
const SPIT = { x: 302, y: 135, rx: 50, ry: 15 };
const BLANKET = { x: 294, y: 126, w: 24, h: 16 };

function shoreX(y) {
  return 236 + Math.sin(y / 28) * 14;
}
function inSpit(x, y) {
  const a = (x - SPIT.x) / SPIT.rx;
  const b = (y - SPIT.y) / SPIT.ry;
  return a * a + b * b < 1;
}
function neck(x, y) {
  if (x < 140 || x > 270) return false;
  const cy = 118 + (x - 140) * 0.13;
  return Math.abs(y - cy) < 9;
}
function isWater(x, y) {
  if (inSpit(x, y) || neck(x, y)) return false;
  return x > shoreX(y) || (x > 150 && y > 112 + Math.sin(x / 22) * 6);
}
function distToPath(x, y) {
  let best = 1e9;
  for (let i = 1; i < PATH.length; i++) {
    const [ax, ay] = PATH[i - 1];
    const [bx, by] = PATH[i];
    const t = Phaser.Math.Clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
    best = Math.min(best, Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay))));
  }
  return best;
}

const CARD_COL = { R: 0xd94a5a, Y: 0xe8c04a, G: 0x5aa86a, B: 0x4a7ad9 };

export default class LakeScene extends Phaser.Scene {
  constructor() {
    super('Jezioro');
  }

  create() {
    setupCamera(this);
    State.save({ scene: 'Jezioro' });
    this.dogName = State.get().dogName || 'Brownie';
    this.makeLake();
    this.add.image(-OX, 0, 'lake-bg').setOrigin(0).setDepth(-10);
    this.sparkles();
    if (!this.textures.exists('car')) textureFromRows(this, 'car', CAR_ROWS, CAR_PAL);
    this.add.image(40, 50, 'car').setScale(2).setAngle(100).setDepth(5);

    this.tosia = new Actor(this, 'tosia', 60, 80, { facing: 'right' });
    this.tosia.blocked = (x, y) => isWater(x, y) || (distToPath(x, y) > 9 && !inSpit(x, y)) || x < 4 || y < 40 || y > GAME_H - 4;
    makeCharAnims(this, 'jonasz');
    this.jonasz = this.add.sprite(48, 76, 'jonasz', 8).setOrigin(0.5, 27 / 32);
    this.dog = this.add.sprite(36, 80, BROWNIE_KEY, 0).setOrigin(0.5, 1);
    this.trail = [];
    this.events.on('update', this.follow, this);

    this.dialogue = new Dialogue(this);
    this.dialogue.portraits = { Jonasz: 'jonasz', Tosia: 'tosia' };
    this.hint = this.makeHint();
    this.talks = [false, false, false];
    this.step = 'arrive';
    this.busy = true;
    this.input.on('pointerdown', (p) => this.onTap(p));
    fadeIn(this, 800);
    this.run();
  }

  async run() {
    await this.say(TEKSTY.droga.woda);
    await this.say(TX.parking);
    this.step = 'walk';
    this.setHint(TX.hintIdz);
    this.busy = false;
  }

  onTap(p) {
    if (this.busy) return;
    const { worldX: x, worldY: y } = p;
    if (this.step === 'koc' && x > BLANKET.x - 6 && x < BLANKET.x + BLANKET.w + 6 && y > BLANKET.y - 10 && y < BLANKET.y + BLANKET.h + 6) return this.sitDown();
    const c = this.add.circle(x, y, 4, 0xf4e9d8, 0).setStrokeStyle(1, 0xf4e9d8, 0.9).setDepth(300);
    this.tweens.add({ targets: c, scale: 0.3, alpha: 0, duration: 350, onComplete: () => c.destroy() });
    this.tosia.walkTo(x, y);
  }

  // Jonasz i Brownie idą śladem Tosi; po drodze rozmowy
  follow() {
    const t = this.tosia;
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(last[0] - t.x, last[1] - t.y) > 0.8) this.trail.push([t.x, t.y]);
    if (this.trail.length > 300) this.trail.shift();
    this.followSprite(this.jonasz, 22, 'jonasz');
    this.followSprite(this.dog, 38, null);
    this.tosia.sprite.setDepth(t.y);

    if (this.step === 'walk' && !this.busy) {
      [2, 3, 4].forEach((pi, i) => {
        if (!this.talks[i] && Math.hypot(t.x - PATH[pi][0], t.y - PATH[pi][1]) < 16) this.talk(i);
      });
      if (inSpit(t.x, t.y) && this.talks.every(Boolean)) {
        this.step = 'koc';
        this.setHint(TX.hintKoc);
      }
    }
  }

  followSprite(s, lag, key) {
    if (this.trail.length <= lag || s.pinned) return;
    const [x, y] = this.trail[this.trail.length - 1 - lag];
    const dx = x - s.x;
    const moving = Math.hypot(dx, y - s.y) > 0.3;
    s.setPosition(x, y).setDepth(y - (key ? 0 : 1));
    if (key) {
      if (moving) s.play(`${key}-${dx < 0 ? 'left' : 'right'}`, true);
      else if (s.anims.isPlaying) s.stop();
    } else {
      if (moving && !s.anims.isPlaying) s.play('brownie-walk');
      if (!moving && s.anims.isPlaying) s.stop().setFrame(0);
      if (Math.abs(dx) > 0.2) s.setFlipX(dx < 0);
    }
  }

  async talk(i) {
    this.talks[i] = true;
    this.busy = true;
    this.tosia.stop();
    this.jonasz.stop();
    await this.say(TX.rozmowy[i]);
    this.busy = false;
  }

  async sitDown() {
    this.busy = true;
    this.setHint('');
    await this.tosia.walkTo(BLANKET.x + 6, BLANKET.y + 10);
    this.jonasz.pinned = true;
    this.dog.pinned = true;
    await new Promise((r) => this.tweens.add({ targets: this.jonasz, x: BLANKET.x + 20, y: BLANKET.y + 10, duration: 400, onComplete: r }));
    this.jonasz.stop().setFrame(0);
    this.tosia.face('right');
    this.dog.setPosition(BLANKET.x + 12, BLANKET.y + 22).setFlipX(false).stop().setFrame(0);
    await this.say(TX.koc);
    await this.uno();
    await this.polaroid();
    await this.dogAndWater();
    await this.endCard();
    State.save({ scene: 'Kino' });
    goTo(this, 'Kino', null, 900);
  }

  // ---------- UNO ----------
  uno() {
    return new Promise((resolve) => {
      const tosiaWins = TX.zwyciezca !== 'Jonasz';
      const ui = this.add.container(0, 0).setDepth(380); // pod oknem dialogowym (400)
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.45).fillRect(-400, -20, GAME_W + 800, GAME_H + 40);
      g.fillStyle(0x6a4a30, 1).fillRoundedRect(44, 14, 296, 188, 10);
      g.fillStyle(0x2e5a3a, 1).fillRoundedRect(50, 20, 284, 176, 8);
      ui.add(g);
      ui.add(text(this, GAME_W / 2, 24, TX.unoPodpowiedz, { size: 6, color: '#d8e8d0' }).setOrigin(0.5, 0));
      ui.add(text(this, 62, 58, 'Jonasz', { size: 6, color: '#8fb4e0' }));
      ui.add(text(this, 62, 140, 'Tosia', { size: 6, color: '#e88a7a' }));
      this.unoUi = ui;

      const R = rng(42);
      const colors = ['R', 'Y', 'G', 'B'];
      const rand = () => ({ c: colors[Math.floor(R() * 4)], n: Math.floor(R() * 9) + 1 });
      const st = {
        top: { c: 'R', n: 5 },
        tosia: tosiaWins ? [{ c: 'R', n: 2 }, { c: 'B', n: 2 }, { c: 'B', n: 7 }, { c: 'G', n: 7 }] : [{ c: 'R', n: 3 }, { c: 'Y', n: 3 }, { c: 'Y', n: 8 }, { c: 'G', n: 1 }, { c: 'B', n: 6 }],
        jonasz: tosiaWins ? [{ c: 'R', n: 9 }, { c: 'Y', n: 4 }, { c: 'G', n: 3 }, { c: 'B', n: 1 }, { c: 'Y', n: 9 }, { c: 'R', n: 4 }] : [{ c: 'R', n: 7 }, { c: 'G', n: 7 }, { c: 'G', n: 2 }],
        drew: false,
        comment: 0,
      };
      const fits = (a) => a.c === st.top.c || a.n === st.top.n;
      const objs = [];
      const clear = () => objs.splice(0).forEach((o) => o.destroy());

      const card = (x, y, cd, up = true) => {
        const c = this.add.container(x, y);
        const b = this.add.graphics();
        b.fillStyle(0x1e1a20, 1).fillRoundedRect(-12, -17, 24, 34, 3);
        if (up) {
          b.fillStyle(CARD_COL[cd.c], 1).fillRoundedRect(-11, -16, 22, 32, 3);
          b.fillStyle(0xffffff, 1).fillEllipse(0, 0, 16, 22);
          c.add([b, text(this, 0, 0, String(cd.n), { size: 10, color: '#2a2024' }).setOrigin(0.5)]);
        } else {
          b.fillStyle(0x2a2428, 1).fillRoundedRect(-11, -16, 22, 32, 3);
          b.fillStyle(0xd94a5a, 1).fillEllipse(0, 0, 14, 20);
          c.add([b, text(this, 0, 0, '?', { size: 8, color: '#ffe9b0' }).setOrigin(0.5)]);
        }
        ui.add(c);
        objs.push(c);
        return c;
      };

      const render = (myTurn) => {
        clear();
        card(GAME_W / 2 - 30, 104, null, false); // talia
        card(GAME_W / 2 + 10, 104, st.top);
        st.jonasz.forEach((_, i) => card(GAME_W / 2 - ((st.jonasz.length - 1) * 14) / 2 + i * 14, 70, null, false));
        st.tosia.forEach((cd, i) => {
          const x = GAME_W / 2 - ((st.tosia.length - 1) * 28) / 2 + i * 28;
          const ok = myTurn && fits(cd);
          const c = card(x, ok ? 164 : 168, cd);
          if (ok) {
            c.setSize(24, 34).setInteractive();
            c.on('pointerdown', () => play(i, c));
          } else if (myTurn) c.setAlpha(0.6);
        });
        if (st.tosia.length === 1) {
          const u = text(this, GAME_W - 70, 150, 'UNO!', { size: 10, color: '#ffd27a', stroke: '#1e1a20' }).setOrigin(0.5);
          ui.add(u);
          objs.push(u);
        }
      };

      const finish = async (winner) => {
        render(false);
        chime();
        await new Promise((r) => this.time.delayedCall(700, r));
        await this.say(winner === 'Tosia' ? TX.wygranaTosia : TX.wygranaJonasz);
        clear();
        await new Promise((r) => this.tweens.add({ targets: ui, alpha: 0, duration: 400, onComplete: r }));
        ui.destroy();
        resolve();
      };

      const tosiaTurn = async () => {
        if (!st.tosia.some(fits)) {
          // dobiera i zawsze trafia pasującą (nie da się utknąć)
          st.tosia.push({ c: st.top.c, n: Math.floor(R() * 9) + 1 });
          render(false);
          if (!st.drew) {
            st.drew = true;
            await this.say(TX.unoDobierz);
          }
        }
        render(true);
      };

      const play = async (i, c) => {
        const cd = st.tosia.splice(i, 1)[0];
        await new Promise((r) => this.tweens.add({ targets: c, x: GAME_W / 2 + 10, y: 104, duration: 250, onComplete: r }));
        st.top = cd;
        render(false);
        if (!st.tosia.length) return finish('Tosia');
        await new Promise((r) => this.time.delayedCall(700, r));
        await jonaszTurn();
      };

      const jonaszTurn = async () => {
        let idx = st.jonasz.findIndex(fits);
        // gdy ma wygrać Tosia, Jonasz „zapomina” położyć ostatnią kartę
        if (tosiaWins && st.jonasz.length === 1) idx = -1;
        if (idx < 0) {
          if (tosiaWins) st.jonasz.push(rand());
          else st.jonasz.push({ c: st.top.c, n: st.top.n === 9 ? 1 : st.top.n + 1 });
          render(false);
          await new Promise((r) => this.time.delayedCall(500, r));
          if (!tosiaWins) idx = st.jonasz.length - 1;
        }
        if (idx >= 0) {
          st.top = st.jonasz.splice(idx, 1)[0];
          render(false);
          if (!st.jonasz.length) return finish('Jonasz');
        }
        if (st.comment < TX.unoPies.length && Math.random() < 0.6) await this.say([TX.unoPies[st.comment++]]);
        await tosiaTurn();
      };

      render(true);
    });
  }

  // ---------- polaroid „zdjęcia, którego nie ma” ----------
  async polaroid() {
    const dim = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x0e0610, 0).setDepth(600);
    await new Promise((r) => this.tweens.add({ targets: dim, fillAlpha: 0.7, duration: 500, onComplete: r }));
    const c = this.add.container(GAME_W / 2, 92).setDepth(610).setAlpha(0).setScale(0.7);
    c.add(lakePolaroidParts(this, TX.polaroidPodpis));
    await new Promise((r) => this.tweens.add({ targets: c, alpha: 1, scale: 1, angle: 2, duration: 500, ease: 'Back.Out', onComplete: r }));
    const lines = TX.polaroidNapis.map((l, i) => text(this, GAME_W / 2, 168 + i * 14, l, { size: 9, color: i ? '#ffd27a' : COLORS.paper }).setOrigin(0.5).setDepth(611).setAlpha(0));
    for (const l of lines) {
      await new Promise((r) => this.tweens.add({ targets: l, alpha: 1, duration: 700, onComplete: r }));
      await new Promise((r) => this.time.delayedCall(600, r));
    }
    await new Promise((r) => this.time.delayedCall(300, () => this.input.once('pointerdown', r)));
    await new Promise((r) => this.tweens.add({ targets: [c, dim, ...lines], alpha: 0, duration: 500, onComplete: r }));
    [c, dim, ...lines].forEach((o) => o.destroy());
  }

  async dogAndWater() {
    await this.say([TX.pies[0]]);
    this.dog.play('brownie-walk');
    await new Promise((r) => this.tweens.add({ targets: this.dog, x: SPIT.x + SPIT.rx - 6, y: SPIT.y + 6, duration: 1200, onComplete: r }));
    this.dog.stop().setFrame(0);
    for (let i = 0; i < 8; i++) {
      const s = this.add.rectangle(this.dog.x + 10, this.dog.y - 2, 2, 2, 0xc9e4f4).setDepth(this.dog.y + 1);
      this.tweens.add({ targets: s, x: s.x + (Math.random() * 16 - 4), y: s.y - 6 - Math.random() * 8, alpha: 0, duration: 450, ease: 'Quad.Out', onComplete: () => s.destroy() });
    }
    this.tweens.add({ targets: this.dog, y: '-=6', yoyo: true, duration: 120 });
    await this.say([TX.pies[1]]);
    this.dog.setFlipX(true).play('brownie-walk');
    await new Promise((r) => this.tweens.add({ targets: this.dog, x: BLANKET.x + 12, y: BLANKET.y + 22, duration: 900, onComplete: r }));
    this.dog.stop().setFrame(0);
  }

  // ---------- tło ----------
  makeLake() {
    if (this.textures.exists('lake-bg')) return;
    const H = GAME_H;
    const t = this.textures.createCanvas('lake-bg', W, H);
    const ctx = t.getContext();
    grass(ctx, 0, 0, W, H, 31);
    // woda i piasek przy brzegu
    const R = rng(77);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const gx = x - OX;
        if (isWater(gx, y)) {
          const deep = isWater(gx - 6, y) && isWater(gx, y - 6) && isWater(gx + 6, y) && isWater(gx, y + 6);
          px(ctx, x, y, 1, 1, deep ? (R() < 0.04 ? '#6aa8cc' : '#4f8fb8') : '#6aa8cc');
        } else if (isWater(gx + 2, y) || isWater(gx - 2, y) || isWater(gx, y + 2) || isWater(gx, y - 2)) {
          px(ctx, x, y, 1, 1, R() < 0.5 ? '#e2c890' : '#d4b67a');
        }
      }
    }
    // ścieżka
    for (let i = 1; i < PATH.length; i++) {
      const [ax, ay] = PATH[i - 1];
      const [bx, by] = PATH[i];
      for (let k = 0; k <= 20; k++) {
        const x = ax + ((bx - ax) * k) / 20;
        const y = ay + ((by - ay) * k) / 20;
        disc(ctx, OX + x, y, 6, '#c4a070');
      }
    }
    for (let i = 0; i < 500; i++) {
      const x = 30 + R() * 280;
      const y = 60 + R() * 90;
      if (distToPath(x, y) < 5) px(ctx, OX + x, y, 1, 1, R() < 0.5 ? '#b08a5a' : '#d4b080');
    }
    // koc w kratkę na cypelku
    for (let yy = 0; yy < BLANKET.h; yy++)
      for (let xx = 0; xx < BLANKET.w; xx++) {
        const red = (Math.floor(xx / 4) + Math.floor(yy / 4)) % 2 === 0;
        px(ctx, OX + BLANKET.x + xx, BLANKET.y + yy, 1, 1, red ? '#c8443a' : '#f4e9d8');
      }
    px(ctx, OX + BLANKET.x, BLANKET.y + BLANKET.h, BLANKET.w, 1, '#7a2a24');
    // las (z dala od wody, ścieżki i auta)
    const trees = [];
    for (let i = 0; i < 300; i++) {
      const gx = R() * W - OX;
      const y = R() * (H + 20) - 10;
      const rad = 7 + Math.floor(R() * 7);
      const nearWater = isWater(gx, y) || isWater(gx + rad, y) || isWater(gx, y + rad) || isWater(gx - rad, y);
      if (nearWater || distToPath(gx, y) < rad + 8 || inSpit(gx, y) || Math.hypot(gx - 40, y - 50) < 26) continue;
      trees.push([gx, y, rad, Math.floor(R() * 1000), R() < 0.4]);
    }
    trees.sort((a, b) => a[1] - b[1]).forEach(([gx, y, rad, s, pine]) => tree(ctx, Math.round(OX + gx), Math.round(y), rad, s, pine));
    t.refresh();
  }

  sparkles() {
    const r = rng(9);
    for (let i = 0; i < 40; i++) {
      const x = 150 + r() * 330;
      const y = r() * GAME_H;
      if (!isWater(x, y)) continue;
      const s = this.add.rectangle(x, y, 2, 1, 0xffffff, 0).setDepth(-5);
      this.tweens.add({ targets: s, fillAlpha: 0.9, yoyo: true, repeat: -1, duration: 500 + r() * 900, delay: r() * 2000 });
    }
  }

  // ---------- pomocnicze ----------
  async say(lines) {
    this.dialogue.setTop(this.tosia.y > 128);
    for (const [who, line] of lines) {
      const name = who === '{pies}' ? this.dogName : who;
      await this.dialogue.say(name, line.replaceAll('{pies}', this.dogName));
    }
    this.dialogue.hide();
  }

  makeHint() {
    const t = text(this, 10, 6, '', { size: 8, color: COLORS.ink }).setDepth(451);
    const bg = this.add.graphics().setDepth(450);
    return { t, bg };
  }

  setHint(str) {
    const { t, bg } = this.hint;
    t.setText(str ? `★ ${str}` : '');
    bg.clear();
    if (!str) return;
    bg.fillStyle(0x3a2a2a, 1).fillRect(5, 3, t.width + 12, 15);
    bg.fillStyle(0xf4e9d8, 1).fillRect(6, 4, t.width + 10, 13);
  }

  async endCard() {
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x2a1418, 0).setDepth(700);
    await new Promise((r) => this.tweens.add({ targets: bg, fillAlpha: 1, duration: 800, onComplete: r }));
    const lines = TX.koniec.map((l, i) => text(this, GAME_W / 2, GAME_H / 2 - 8 + i * 16, l, { size: 11, color: i ? COLORS.warm : COLORS.paper }).setOrigin(0.5).setDepth(701).setAlpha(0));
    for (const l of lines) {
      await new Promise((r) => this.tweens.add({ targets: l, alpha: 1, duration: 600, onComplete: r }));
      await new Promise((r) => this.time.delayedCall(500, r));
    }
    await new Promise((r) => this.time.delayedCall(1200, r));
  }
}
