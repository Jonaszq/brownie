import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS } from '../config.js';
import { setupCamera, text, goTo, fadeIn } from '../ui/base.js';
import Dialogue from '../ui/Dialogue.js';
import { addRain } from '../fx/rain.js';
import { textureFromRows } from '../gfx/pixels.js';
import { CAR_ROWS, CAR_PAL, rng } from '../gfx/nature.js';
import { BROWNIE_KEY } from '../gfx/brownie.js';
import { TEKSTY } from '../content/teksty.js';
import { chime, blip, rainLoop } from '../audio.js';
import * as State from '../state.js';

// Scena 5 — szare Megane pod latarnią naprzeciwko liceum, wieczór, deszcz.
// Najpierw ujęcie z góry (auto parkuje), potem widok z tylnego siedzenia:
// krople na szybie, stojące wycieraczki, zegar na desce. Długa rozmowa (dymki na zmianę),
// zegar idzie do przodu, a na końcu pada pytanie. „Nie” nie wchodzi w grę.

const TX = TEKSTY.auto;
const W = 640; // tło ulicy szersze niż ekran
const OX = (W - GAME_W) / 2;
const PARK = { x: 214, y: 137 };
// przednia szyba (trapez): góra y=18, dół y=100
const GLASS = { top: 18, bottom: 100, tl: 78, tr: 306, bl: 42, br: 342 };
const SEAT = { jonasz: 124, tosia: 262, y: 134 };

export default class AutoScene extends Phaser.Scene {
  constructor() {
    super('Auto');
  }

  create() {
    setupCamera(this);
    State.save({ scene: 'Auto' });
    this.dogName = State.get().dogName || 'Brownie';
    this.stopRain = rainLoop(0.05);
    this.events.once('shutdown', () => this.stopRain());
    this.dialogue = new Dialogue(this);
    this.dialogue.portraits = { Jonasz: 'jonasz', Tosia: 'tosia' };
    fadeIn(this, 800);
    this.run();
  }

  async run() {
    await this.exterior();
    this.interior();
    fadeIn(this, 900);
    await this.wait(1200);
    await this.say(TX.intro);
    await this.topics();
    await this.say(TX.przedPytaniem);
    // jamnik się kładzie, zostaje tylko deszcz
    await this.tween({ targets: this.dog, y: this.dog.y + 14, duration: 700, ease: 'Sine.In' });
    await this.wait(1800);
    await this.question();
    await this.afterYes();
    await this.endCard();
    State.save({ scene: 'Poznan' });
    goTo(this, 'Poznan', null, 1200);
  }

  // ---------- ujęcie z góry: ulica, liceum, latarnia ----------
  async exterior() {
    this.makeStreet();
    const objs = [];
    objs.push(this.add.image(-OX, 0, 'street-night').setOrigin(0).setDepth(-10));
    objs.push(text(this, 192, 47, TX.szyld, { size: 6, color: '#d9c6a8' }).setOrigin(0.5).setDepth(-9));
    if (!this.textures.exists('car')) textureFromRows(this, 'car', CAR_ROWS, CAR_PAL);
    const car = this.add.image(-70, PARK.y, 'car').setScale(2).setAngle(90).setDepth(10);
    const beam = this.add.graphics().setDepth(11).setBlendMode(Phaser.BlendModes.ADD);
    const drawBeam = () => {
      beam.clear().fillStyle(0xfff0b4, 0.12).fillTriangle(car.x + 16, car.y - 6, car.x + 70, car.y - 22, car.x + 70, car.y + 14);
      beam.fillStyle(0xfff0b4, 0.12).fillTriangle(car.x + 16, car.y + 6, car.x + 70, car.y - 10, car.x + 70, car.y + 26);
    };
    this.events.on('update', drawBeam);
    // latarnia nad autem: słup przed autem, ciepła plama światła na mokrym asfalcie
    const lamp = this.add.graphics().setDepth(20);
    lamp.fillStyle(0x1a1418, 1).fillRect(PARK.x + 12, 104, 3, 56).fillRect(PARK.x - 2, 102, 17, 3);
    lamp.fillStyle(0xffe2a8, 1).fillRect(PARK.x - 2, 105, 6, 2);
    const pool = this.add.graphics().setDepth(12).setBlendMode(Phaser.BlendModes.ADD);
    for (let r = 46; r > 0; r -= 6) pool.fillStyle(0xffb24a, 0.035).fillEllipse(PARK.x, 128, r * 2.2, r * 1.3);
    this.tweens.add({ targets: pool, alpha: 0.8, yoyo: true, repeat: -1, duration: 1700, ease: 'Sine.InOut' });
    const rain = addRain(this, { count: 120, depth: 50 });
    const ripples = this.time.addEvent({ delay: 90, loop: true, callback: () => this.ripple() });
    objs.push(car, beam, lamp, pool);

    await this.titleCard(TX.card);
    await this.tween({ targets: car, x: PARK.x, duration: 2600, ease: 'Quad.Out' });
    await this.wait(500);
    this.events.off('update', drawBeam);
    beam.clear(); // światła gasną
    await this.wait(1200);
    await this.fadeOut(900);
    ripples.remove();
    rain.setVisible(false);
    objs.forEach((o) => o.destroy());
    this.children.list.filter((o) => o.getData?.('ripple')).forEach((o) => o.destroy());
  }

  ripple() {
    const r = Math.random;
    const x = -OX + r() * W;
    const y = 86 + r() * 62;
    const e = this.add.ellipse(x, y, 2, 1).setStrokeStyle(1, 0x9aa8c0, 0.5).setDepth(8).setData('ripple', true);
    this.tweens.add({ targets: e, scaleX: 4, scaleY: 3, alpha: 0, duration: 600, onComplete: () => e.destroy() });
  }

  makeStreet() {
    if (this.textures.exists('street-night')) return;
    const c = this.textures.createCanvas('street-night', W, GAME_H);
    const ctx = c.getContext();
    const r = rng(77);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    // liceum: długa fasada z rzędami okien
    px(0, 0, W, 72, '#1a1620');
    px(OX - 150, 6, 684, 66, '#4a3c3c');
    px(OX - 150, 6, 684, 4, '#2e2428');
    for (let row = 0; row < 2; row++) {
      for (let x = OX - 140; x < OX + 520; x += 22) {
        if (Math.abs(x + 6 - (OX + 192)) < 18) continue; // miejsce na drzwi
        const lit = r() < 0.18;
        px(x, 16 + row * 26, 12, 14, '#241c20');
        px(x + 1, 17 + row * 26, 10, 12, lit ? '#e8b864' : '#2a3040');
        if (lit) px(x + 1, 17 + row * 26, 10, 2, '#ffe2a8');
        px(x + 5, 17 + row * 26, 1, 12, '#241c20');
      }
    }
    // drzwi, schodki i tabliczka
    px(OX + 180, 52, 24, 20, '#241c20');
    px(OX + 182, 54, 9, 18, '#3a2a22');
    px(OX + 193, 54, 9, 18, '#3a2a22');
    px(OX + 174, 41, 36, 11, '#241c20');
    px(OX + 175, 42, 34, 9, '#3a3236');
    // płot i chodnik
    px(0, 72, W, 12, '#3e3a44');
    for (let x = 0; x < W; x += 6) px(x, 70, 1, 6, '#1a1418');
    px(0, 70, W, 1, '#1a1418');
    px(0, 83, W, 2, '#2a2630');
    // mokry asfalt z odbiciami
    px(0, 85, W, 64, '#24242c');
    for (let i = 0; i < 260; i++) px(Math.floor(r() * W), 85 + Math.floor(r() * 64), 2 + Math.floor(r() * 4), 1, r() < 0.5 ? '#2e2e38' : '#1e1e26');
    for (let x = 0; x < W; x += 24) px(x, 116, 12, 2, '#6a6a60');
    // odbicia świateł okien na mokrej jezdni
    for (let i = 0; i < 30; i++) px(Math.floor(r() * W), 88 + Math.floor(r() * 10), 1, 6 + Math.floor(r() * 6), '#3a3440');
    // dolny chodnik, krawężnik, trawnik z krzakami
    px(0, 149, W, 2, '#2a2630');
    px(0, 151, W, 13, '#3e3a44');
    px(0, 164, W, GAME_H - 164, '#16201a');
    for (let i = 0; i < 40; i++) {
      const x = Math.floor(r() * W);
      const y = 172 + Math.floor(r() * 36);
      ctx.fillStyle = '#1e2c22';
      ctx.beginPath();
      ctx.arc(x, y, 5 + r() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    c.refresh();
  }

  // ---------- wnętrze auta ----------
  interior() {
    this.makeWindshieldView();
    this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x18121a).setDepth(-20);
    this.add.image(0, 0, 'auto-szyba').setOrigin(0).setDepth(0);
    // światło latarni nad autem (lewy górny róg szyby)
    this.lampGlow = this.add.graphics().setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
    for (let r = 70; r > 0; r -= 7) this.lampGlow.fillStyle(0xffb24a, 0.03).fillCircle(120, 6, r);
    this.lampGlow.setAlpha(0.8);

    // deszcz za szybą i krople na szybie
    this.outRain = this.add.graphics().setDepth(2);
    this.glassG = this.add.graphics().setDepth(5);
    this.drops = Array.from({ length: 80 }, () => this.newDrop(true));
    this.streaks = Array.from({ length: 40 }, () => this.newStreak(true));
    this.events.on('update', this.updateGlass, this);
    this.events.once('shutdown', () => this.events.off('update', this.updateGlass, this));

    // rama, podsufitka, słupki
    const g = this.add.graphics().setDepth(10);
    const { top, bottom, tl, tr, bl, br } = GLASS;
    g.fillStyle(0x221a22, 1).fillRect(-500, -60, GAME_W + 1000, top + 60);
    g.fillStyle(0x18121a, 1).fillPoints([{ x: -500, y: top }, { x: tl, y: top }, { x: bl, y: bottom }, { x: -500, y: bottom }], true);
    g.fillStyle(0x18121a, 1).fillPoints([{ x: tr, y: top }, { x: GAME_W + 500, y: top }, { x: GAME_W + 500, y: bottom }, { x: br, y: bottom }], true);
    g.lineStyle(3, 0x2e242c, 1).lineBetween(tl, top, bl, bottom).lineBetween(tr, top, br, bottom).lineBetween(tl, top, tr, top);
    // lusterko
    g.fillStyle(0x0e0a0e, 1).fillRect(190, 10, 4, 12);
    g.fillStyle(0x0e0a0e, 1).fillRoundedRect(172, 20, 40, 11, 3);
    g.fillStyle(0x2a3040, 1).fillRoundedRect(174, 22, 36, 7, 2);
    // wycieraczki (stoją)
    g.lineStyle(2, 0x0a080c, 1).lineBetween(96, 99, 176, 91).lineBetween(206, 99, 286, 91);
    // deska rozdzielcza
    g.fillStyle(0x241c24, 1).fillRect(-500, 98, GAME_W + 1000, 40);
    g.fillStyle(0x2e242e, 1).fillRect(-500, 98, GAME_W + 1000, 3);
    g.fillStyle(0x1a141a, 1).fillRect(152, 104, 80, 16);
    g.fillStyle(0x0c0a0e, 1).fillRect(174, 106, 36, 12);
    [158, 214].forEach((x) => g.fillStyle(0x120e12, 1).fillRect(x, 107, 12, 9));
    // kierownica przed Jonaszem
    g.lineStyle(4, 0x0c080c, 1).strokeCircle(SEAT.jonasz - 4, 126, 26);
    this.clockMin = toMin(TX.zegarStart);
    this.clock = text(this, 192, 112, fmt(this.clockMin), { size: 8, color: '#7fe0a0' }).setOrigin(0.5).setDepth(11);

    // ludzie (od tyłu), jamnik między fotelami, oparcia
    this.jonasz = this.personFromBehind(SEAT.jonasz, 'jonasz').setDepth(20);
    this.tosia = this.personFromBehind(SEAT.tosia, 'tosia').setDepth(20);
    this.dog = this.add.sprite(192, 164, BROWNIE_KEY, 0).setOrigin(0.5, 1).setDepth(25);
    this.tweens.add({ targets: this.dog, y: 163, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.InOut' });
    const seats = this.add.graphics().setDepth(30);
    [SEAT.jonasz, SEAT.tosia].forEach((x) => {
      seats.fillStyle(0x0e0a0e, 1).fillRoundedRect(x - 40, 152, 80, 90, 10);
      seats.fillStyle(0x2a2430, 1).fillRoundedRect(x - 38, 154, 76, 90, 9);
      seats.fillStyle(0x352e3c, 1).fillRoundedRect(x - 32, 157, 64, 5, 2);
    });
    // ciepłe światło na koniec (na razie niewidoczne)
    this.warm = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0xffb24a, 0).setDepth(40).setBlendMode(Phaser.BlendModes.ADD);
  }

  // głowa i ramiona widziane z tylnego siedzenia
  personFromBehind(x, who) {
    const c = this.add.container(x, SEAT.y);
    const g = this.add.graphics();
    const OUT = 0x0e0a0e;
    if (who === 'jonasz') {
      g.fillStyle(OUT, 1).fillEllipse(0, 36, 68, 44);
      g.fillStyle(0x2e3a4a, 1).fillEllipse(0, 36, 64, 40);
      g.fillStyle(OUT, 1).fillRect(-7, 8, 14, 12);
      g.fillStyle(0xe0b090, 1).fillRect(-5, 8, 10, 12);
      g.fillStyle(OUT, 1).fillCircle(-16, -2, 4).fillCircle(16, -2, 4);
      g.fillStyle(0xe8b898, 1).fillCircle(-16, -2, 3).fillCircle(16, -2, 3);
      g.fillStyle(OUT, 1).fillCircle(0, -4, 17);
      g.fillStyle(0x3a2418, 1).fillCircle(0, -4, 16);
      g.fillStyle(0x4a3020, 1).fillCircle(-4, -9, 8);
      // blond końcówki na czubku
      // blond końcówki: kilka jaśniejszych kosmyków na czubku, nie równy wianek
      [[-6, -19, 2, 1], [-3, -20, 1, 2], [1, -20, 2, 1], [4, -19, 1, 2], [7, -18, 2, 1], [-1, -18, 1, 1], [3, -17, 1, 1]].forEach(([dx, dy, w, h]) => g.fillStyle(0xb8904e, 1).fillRect(dx, dy, w, h));
    } else {
      g.fillStyle(OUT, 1).fillEllipse(0, 36, 68, 44);
      g.fillStyle(0xb5443a, 1).fillEllipse(0, 36, 64, 40);
      g.fillStyle(0x8a2e28, 1).fillEllipse(0, 20, 34, 12); // kaptur
      // włosy do łopatek z blond pasemkami
      g.fillStyle(OUT, 1).fillRoundedRect(-21, -6, 42, 40, 10);
      g.fillStyle(0x5a3a2a, 1).fillRoundedRect(-20, -5, 40, 38, 9);
      [[-16, 4], [-11, 8], [10, 6], [15, 3]].forEach(([dx, dy]) => g.fillStyle(0xb08a58, 1).fillRect(dx, dy, 1, 22));
      g.fillStyle(OUT, 1).fillCircle(0, -4, 17);
      g.fillStyle(0x5a3a2a, 1).fillCircle(0, -4, 16);
      g.fillStyle(0x6a4632, 1).fillCircle(-4, -9, 8);
      [[-9, -12, 9], [6, -13, 11], [-2, -17, 6]].forEach(([dx, dy, h]) => g.fillStyle(0xb08a58, 1).fillRect(dx, dy, 1, h));
    }
    c.add(g);
    return c;
  }

  makeWindshieldView() {
    if (this.textures.exists('auto-szyba')) return;
    const c = this.textures.createCanvas('auto-szyba', GAME_W, 104);
    const ctx = c.getContext();
    const r = rng(5);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    // niebo
    for (let y = 0; y < 62; y++) px(0, y, GAME_W, 1, y < 30 ? '#10141e' : '#161a26');
    // domy i drzewa na horyzoncie
    for (let x = 0; x < GAME_W; x += 14 + Math.floor(r() * 12)) {
      const h = 10 + Math.floor(r() * 18);
      px(x, 62 - h, 12 + Math.floor(r() * 10), h, '#0c0e16');
      if (r() < 0.5) px(x + 3, 62 - h + 4, 3, 3, '#e8b864');
    }
    // jezdnia w perspektywie
    ctx.fillStyle = '#1c1c24';
    ctx.beginPath();
    ctx.moveTo(30, 104);
    ctx.lineTo(186, 62);
    ctx.lineTo(198, 62);
    ctx.lineTo(354, 104);
    ctx.closePath();
    ctx.fill();
    px(0, 62, GAME_W, 1, '#22222c');
    for (let i = 0; i < 6; i++) {
      const y = 66 + i * i * 1.3;
      px(191, y, 2, 1 + i, '#5a5a50');
    }
    // latarnie wzdłuż drogi, z odbiciami na mokrym asfalcie
    [[232, 56, 1], [262, 50, 2], [312, 40, 3]].forEach(([x, y, s]) => {
      px(x, y, s, 62 - y + s * 4, '#0a0a10');
      px(x - s, y - 1, s * 3, s, '#ffe2a8');
      px(x - 6 - s * 8, 70 + s * 6, s + 1, 8 + s * 6, '#5a4632');
    });
    c.refresh();
  }

  inGlass(x, y) {
    const { top, bottom, tl, tr, bl, br } = GLASS;
    if (y < top + 2 || y > bottom - 2) return false;
    const k = (y - top) / (bottom - top);
    return x > tl + (bl - tl) * k + 3 && x < tr + (br - tr) * k - 3;
  }

  newDrop(anywhere) {
    let x;
    let y;
    do {
      x = GLASS.bl + Math.random() * (GLASS.br - GLASS.bl);
      y = GLASS.top + Math.random() * (anywhere ? GLASS.bottom - GLASS.top : 50);
    } while (!this.inGlass(x, y));
    return { x, y, r: Math.random() < 0.7 ? 1 : 1.6, vy: 0, life: Math.random() * 6000 };
  }

  newStreak(anywhere) {
    return { x: GLASS.bl + Math.random() * (GLASS.br - GLASS.bl + 20), y: anywhere ? GLASS.top + Math.random() * 80 : GLASS.top - 4, v: 90 + Math.random() * 60 };
  }

  updateGlass(_t, dtMs) {
    const dt = dtMs / 1000;
    // deszcz za szybą (pod kroplami)
    const o = this.outRain.clear().lineStyle(1, 0x8a96b0, 0.35);
    for (const s of this.streaks) {
      s.y += s.v * dt;
      s.x -= s.v * 0.12 * dt;
      if (s.y > GLASS.bottom) Object.assign(s, this.newStreak(false));
      if (this.inGlass(s.x, s.y) && this.inGlass(s.x, s.y - 5)) o.lineBetween(s.x, s.y, s.x + 0.6, s.y - 5);
    }
    // krople na szybie: większość stoi, co jakiś czas któraś spływa
    const g = this.glassG.clear();
    for (const d of this.drops) {
      d.life -= dtMs;
      if (d.vy === 0 && d.life < 0 && d.r > 1) d.vy = 12 + Math.random() * 20;
      if (d.vy) {
        d.y += d.vy * dt;
        d.x += Math.sin(d.y * 0.3) * 0.08;
        g.fillStyle(0x8a9ab8, 0.25).fillRect(d.x - 0.5, d.y - 8, 1, 7);
      }
      if (!this.inGlass(d.x, d.y)) {
        Object.assign(d, this.newDrop(false));
        continue;
      }
      g.fillStyle(0xa8b8d0, 0.45).fillCircle(d.x, d.y, d.r);
      g.fillStyle(0xf0f4ff, 0.7).fillRect(d.x - 0.5, d.y - 0.5, 1, 1);
    }
  }

  // ---------- rozmowa ----------
  // rozmowa bez wymyślonych tematów: dymki „…” nad nimi na zmianę, zegar leci, jamnik się wtrąca
  async topics() {
    const cap = text(this, GAME_W / 2, 62, TX.napisRozmowy, { size: 9, color: '#ffd27a', stroke: COLORS.ink }).setOrigin(0.5).setDepth(480).setAlpha(0);
    this.tweens.add({ targets: cap, alpha: 1, duration: 800 });
    for (let i = 0; i < TX.przerwy.length; i++) {
      await Promise.all([this.chatter(2600), this.advanceClock(TX.przerwy[i], 2600)]);
      if (i === 0) this.tweens.add({ targets: cap, alpha: 0, duration: 800 });
      if (i < TX.piesKomentarze.length) await this.say([TX.piesKomentarze[i]]);
    }
    cap.destroy();
  }

  // dymki z kropkami nad głowami, na zmianę
  async chatter(ms) {
    const heads = [this.jonasz, this.tosia];
    const t0 = this.time.now;
    let k = Math.random() < 0.5 ? 0 : 1;
    while (this.time.now - t0 < ms) {
      const h = heads[k];
      const x = h.x + (k ? -10 : 10);
      const g = this.add.graphics().setDepth(470);
      g.fillStyle(0xf4e9d8, 1).fillRoundedRect(x - 9, 98, 18, 9, 3).fillTriangle(x - 2, 107, x + 2, 107, h.x, 111);
      const dots = text(this, x, 101.5, '…', { size: 7, color: COLORS.ink }).setOrigin(0.5);
      dots.setDepth(471);
      blip(k ? 560 : 360, 0.02);
      await this.wait(560);
      g.destroy();
      dots.destroy();
      await this.wait(90);
      k = 1 - k;
    }
  }

  async advanceClock(minutes, ms = 0) {
    const steps = Math.max(1, Math.round(minutes / 5));
    const from = this.clockMin;
    for (let i = 1; i <= steps; i++) {
      this.clockMin = from + Math.round((minutes * i) / steps);
      this.clock.setText(fmt(this.clockMin));
      blip(1400, 0.015);
      await this.wait(ms ? ms / steps : 90);
    }
    this.tweens.add({ targets: this.clock, alpha: 0.4, yoyo: true, duration: 200, repeat: 1 });
    await this.wait(500);
  }

  async question() {
    this.tween({ targets: this.dog, y: this.dog.y - 14, duration: 500, ease: 'Sine.Out' }); // jamnik zerka
    let answered = false;
    let noUsed = false;
    const pick = this.dialogue.choose('Jonasz', TX.pytanieJonasza, TX.odpowiedzi, {
      onPick: (i) => {
        if (i === 0) {
          answered = true;
          return true;
        }
        if (!noUsed) {
          noUsed = true;
          this.tooLate(() => answered, () => (answered = true));
        }
        return false;
      },
    });
    await pick;
    this.dialogue.hide();
  }

  // „Za późno, głupolu.”, a potem kursor sam jedzie na „Tak” i klika
  async tooLate(isAnswered, markAnswered) {
    const btns = this.dialogue.choiceObjs;
    const yes = btns.btn0;
    const no = btns.btn1;
    const t = text(this, GAME_W / 2, 64, TX.zaPozno, { size: 14, color: '#ffd27a', stroke: COLORS.ink }).setOrigin(0.5).setDepth(480).setScale(0.3);
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.Out' });
    this.cameras.main.shake(200, 0.004);
    await this.wait(1300);
    if (isAnswered()) return t.destroy();
    no.draw(false);
    const cur = this.makeCursor(no.x + no.w / 2, no.y + 10);
    await this.tween({ targets: cur, x: yes.x + yes.w / 2, y: yes.y + 10, duration: 1000, ease: 'Sine.InOut' });
    if (isAnswered()) {
      cur.destroy();
      return t.destroy();
    }
    await this.tween({ targets: cur, scale: 0.8, duration: 90, yoyo: true });
    markAnswered();
    yes.zone.emit('pointerdown', null, 0, 0, null);
    this.time.delayedCall(400, () => {
      cur.destroy();
      this.tweens.add({ targets: t, alpha: 0, duration: 500, onComplete: () => t.destroy() });
    });
  }

  makeCursor(x, y) {
    const g = this.add.graphics().setDepth(490);
    // pixelowa strzałka myszki
    const rows = ['k', 'kk', 'kwk', 'kwwk', 'kwwwk', 'kwwwwk', 'kwwwwwk', 'kwwwkkk', 'kwkwk', 'kk.kwk', 'k..kwk', '....kk'];
    rows.forEach((row, ry) => [...row].forEach((ch, rx) => {
      if (ch === 'k') g.fillStyle(0x1a1418, 1).fillRect(rx, ry, 1, 1);
      if (ch === 'w') g.fillStyle(0xffffff, 1).fillRect(rx, ry, 1, 1);
    }));
    g.setPosition(x, y);
    return g;
  }

  async afterYes() {
    chime();
    this.tweens.add({ targets: this.warm, fillAlpha: 0.1, duration: 2500 });
    this.tweens.add({ targets: this.lampGlow, alpha: 1.6, duration: 2500 });
    // Tosia opiera głowę o Jonasza
    this.tween({ targets: this.tosia, x: this.tosia.x - 14, angle: -9, duration: 1600, ease: 'Sine.InOut' });
    await this.wait(3000);
    await this.say(TX.piesPowaznie);
    await this.wait(800);
    const a = text(this, GAME_W / 2, 50, TX.data, { size: 16, color: COLORS.paper, stroke: COLORS.ink }).setOrigin(0.5).setDepth(480).setAlpha(0);
    const b = text(this, GAME_W / 2, 70, TX.dataPodpis, { size: 8, color: '#ffd27a', stroke: COLORS.ink }).setOrigin(0.5).setDepth(480).setAlpha(0);
    await this.tween({ targets: a, alpha: 1, duration: 1400 });
    await this.tween({ targets: b, alpha: 1, duration: 1000 });
    await this.wait(4500);
  }

  // ---------- pomocnicze ----------
  wait(ms) {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  tween(cfg) {
    return new Promise((r) => this.tweens.add({ ...cfg, onComplete: r }));
  }

  fadeOut(ms) {
    return new Promise((r) => {
      this.cameras.main.fadeOut(ms, 42, 20, 24);
      this.cameras.main.once('camerafadeoutcomplete', r);
    });
  }

  async say(lines) {
    for (const [who, line] of lines) {
      const name = who === '{pies}' ? this.dogName : who;
      await this.dialogue.say(name, line.replaceAll('{pies}', this.dogName));
    }
    this.dialogue.hide();
  }

  async titleCard([l1, l2]) {
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x2a1418, 0.9).setDepth(500);
    const a = text(this, GAME_W / 2, GAME_H / 2 - 8, l1, { size: 14, color: COLORS.paper }).setOrigin(0.5).setDepth(501);
    const b = text(this, GAME_W / 2, GAME_H / 2 + 10, l2, { size: 9, color: COLORS.warm }).setOrigin(0.5).setDepth(501);
    await this.wait(1800);
    await this.tween({ targets: [bg, a, b], alpha: 0, duration: 700 });
    [bg, a, b].forEach((o) => o.destroy());
  }

  async endCard() {
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x2a1418, 0).setDepth(700);
    await this.tween({ targets: bg, fillAlpha: 1, duration: 1200 });
    const lines = TX.koniec.map((l, i) => text(this, GAME_W / 2, GAME_H / 2 - 8 + i * 16, l, { size: 11, color: i ? COLORS.warm : COLORS.paper }).setOrigin(0.5).setDepth(701).setAlpha(0));
    for (const l of lines) {
      await this.tween({ targets: l, alpha: 1, duration: 600 });
      await this.wait(500);
    }
    await this.wait(1500);
    this.stopRain(1.2);
  }
}

const toMin = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};
const fmt = (min) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
