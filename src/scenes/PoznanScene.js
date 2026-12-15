import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS } from '../config.js';
import { setupCamera, text, goTo, fadeIn } from '../ui/base.js';
import { addRain } from '../fx/rain.js';
import { makeCharAnims } from '../world/Actor.js';
import { BROWNIE_KEY } from '../gfx/brownie.js';
import { rng } from '../gfx/nature.js';
import { TEKSTY } from '../content/teksty.js';
import { chime, clap, tone, blip, getCtx } from '../audio.js';
import * as State from '../state.js';

// Scena 6 — odległość. Pętla powtarza się 3 razy:
//   pokój w Poznaniu (kalendarz, smutny jamnik) → pociąg z Gorzowa (widok z boku)
//   → peron w Poznaniu (czekanie, przyjazd, uścisk).
// Za każdym razem inny szczegół: pora roku za oknem, spóźniony pociąg, deszcz na peronie.

const TX = TEKSTY.poznan;
const FEET = 27 / 32;
const WIDE = GAME_W + 900; // tła szersze niż ekran (długie telefony)
// kolory pór roku za oknem pociągu: [niebo góra, niebo dół, wzgórza, drzewa jasne, drzewa ciemne, pole]
const SEASONS = [
  ['#7a9cc8', '#c8d4dc', '#6a8a5a', '#c8a040', '#7a8a3a', '#9aa04a'], // wczesna jesień
  ['#8a8aa8', '#d8b48a', '#7a6a4a', '#d07a30', '#a0482a', '#8a7a4a'], // złota jesień
  ['#4a5060', '#7a808a', '#4a4a48', '#5a4a3a', '#3a3230', '#5a5a4a'], // późna jesień, szaro
];

export default class PoznanScene extends Phaser.Scene {
  constructor() {
    super('Poznan');
  }

  create() {
    setupCamera(this);
    State.save({ scene: 'Poznan' });
    this.dogName = State.get().dogName || 'Brownie';
    ['tosia', 'jonasz'].forEach((k) => makeCharAnims(this, k));
    this.layer = [];
    this.bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, WIDE, GAME_H + 60, 0x2a1418).setDepth(-100);
    fadeIn(this, 800);
    this.run();
  }

  async run() {
    await this.titleCard(TX.card);
    for (let v = 0; v < 3; v++) {
      await this.room(v);
      await this.switchTo(() => this.train(v));
      await this.switchTo(() => this.platform(v));
      await this.fadeOut(700);
    }
    await this.endCard();
    State.save({ scene: 'Final' });
    goTo(this, 'Final', null, 1000);
  }

  // ściemnia, czyści warstwę, buduje kolejną część i ją odpala
  async switchTo(part) {
    await this.fadeOut(600);
    await part();
  }

  keep(o) {
    this.layer.push(o);
    return o;
  }

  clearLayer() {
    this.time.removeAllEvents();
    this.layer.forEach((o) => {
      this.tweens.killTweensOf(o);
      o.destroy();
    });
    this.layer = [];
    this.input.removeAllListeners('pointerdown');
  }

  // ======================= POKÓJ W POZNANIU =======================
  async room(v) {
    this.clearLayer();
    const g = this.keep(this.add.graphics().setDepth(0));
    // ściana, listwa, podłoga z desek
    g.fillStyle(0x4a3a3a, 1).fillRect(-500, -40, WIDE, 210);
    for (let x = -500; x < GAME_W + 500; x += 16) g.fillStyle(0x52403e, 1).fillRect(x, -40, 6, 210);
    g.fillStyle(0x2e2220, 1).fillRect(-500, 166, WIDE, 5);
    g.fillStyle(0x6a4a32, 1).fillRect(-500, 171, WIDE, 80);
    for (let y = 178; y < GAME_H + 20; y += 9) g.fillStyle(0x5a3e2a, 1).fillRect(-500, y, WIDE, 1);
    // okno (kolor nieba zależy od pory roku)
    const sky = [0x3a4a6a, 0x3a3048, 0x1a2030][v];
    g.fillStyle(0x2e2220, 1).fillRect(32, 32, 82, 74);
    g.fillStyle(sky, 1).fillRect(36, 36, 74, 66);
    const r = rng(40 + v);
    for (let i = 0; i < 14; i++) {
      const by = 74 + Math.floor(r() * 14);
      g.fillStyle(0x0e1018, 1).fillRect(36 + Math.floor(r() * 66), by, 8, 102 - by);
    }
    for (let i = 0; i < 10; i++) g.fillStyle(0xe8b864, 1).fillRect(38 + Math.floor(r() * 68), 82 + Math.floor(r() * 16), 1, 1);
    if (v === 2) for (let i = 0; i < 22; i++) g.fillStyle(0x8a96b0, 0.6).fillRect(38 + Math.floor(r() * 70), 38 + Math.floor(r() * 58), 1, 4);
    g.fillStyle(0x2e2220, 1).fillRect(72, 36, 3, 66).fillRect(36, 67, 74, 3);
    g.fillStyle(0x5a4636, 1).fillRect(28, 104, 90, 5);
    // biurko z notatkami z kosmetologii, lampka (niskie, na wzrost postaci)
    g.fillStyle(0x3a2a1e, 1).fillRect(204, 154, 4, 18).fillRect(300, 154, 4, 18);
    g.fillStyle(0x5a3e28, 1).fillRect(262, 154, 38, 14);
    g.fillStyle(0x7a5a3a, 1).fillRect(278, 160, 6, 2);
    g.fillStyle(0x8a6a44, 1).fillRect(198, 144, 112, 10);
    g.fillStyle(0x6a4a30, 1).fillRect(198, 152, 112, 2);
    g.fillStyle(0xf4e9d8, 1).fillRect(214, 145, 30, 6); // zeszyt
    g.fillStyle(0xd9c6a8, 1).fillRect(228, 145, 1, 6);
    for (let i = 0; i < 2; i++) g.fillStyle(0xb8a890, 1).fillRect(231, 146 + i * 3, 10, 1);
    g.lineStyle(1, 0x8a6a5a, 1).strokeCircle(221, 148, 2); // szkic twarzy
    g.fillStyle(0xe8e0f0, 1).fillRect(248, 146, 16, 5);
    g.fillStyle(0xf0d060, 1).fillRect(268, 147, 8, 2);
    g.fillStyle(0xe880a0, 1).fillRect(268, 150, 8, 1);
    g.fillStyle(0x2a2428, 1).fillRect(290, 142, 10, 2).fillRect(294, 124, 2, 18).fillRect(282, 122, 14, 3);
    g.fillStyle(0xffe2a8, 1).fillRect(283, 125, 8, 1);
    const glow = this.keep(this.add.graphics().setDepth(40).setBlendMode(Phaser.BlendModes.ADD));
    for (let rr = 54; rr > 0; rr -= 6) glow.fillStyle(0xffb24a, 0.03).fillCircle(286, 142, rr);
    // krzesło (za Tosią): oparcie, siedzisko, nogi
    const ch = this.keep(this.add.graphics().setDepth(9));
    ch.fillStyle(0x2a2a30, 1).fillRect(178, 136, 3, 36).fillRect(178, 138, 6, 2).fillRect(178, 146, 6, 2);
    ch.fillStyle(0x2a2a30, 1).fillRect(178, 158, 26, 3).fillRect(200, 161, 2, 11).fillRect(181, 161, 2, 11);
    ch.fillStyle(0x3a3a44, 1).fillRect(178, 158, 26, 1);
    // Tosia siedzi: sprite ucięty w biodrach (wiersz 29 klatki), zgięte nogi dorysowane
    const tosia = this.keep(this.add.sprite(190, 156, 'tosia', 8).setOrigin(0.5, FEET).setCrop(0, 0, 32, 29).setDepth(10));
    this.tweens.add({ targets: tosia, y: 155, yoyo: true, repeat: -1, duration: 500, hold: 300 }); // pisze
    const legs = this.keep(this.add.graphics().setDepth(11));
    legs.fillStyle(0x92b4d4, 1).fillRect(186, 155, 12, 3); // uda na siedzisku
    legs.fillStyle(0x5c7496, 1).fillRect(186, 157, 12, 1);
    legs.fillStyle(0x92b4d4, 1).fillRect(196, 157, 3, 11); // łydki w dół
    legs.fillStyle(0x5c7496, 1).fillRect(198, 157, 1, 11);
    legs.fillStyle(0xf2eee8, 1).fillRect(196, 168, 5, 2); // buty na podłodze
    legs.fillStyle(0x5c5658, 1).fillRect(196, 170, 5, 1);
    // jamnik leży smutny na podłodze
    const dog = this.keep(this.add.sprite(104, 190, BROWNIE_KEY, 0).setOrigin(0.5, 1).setScale(1, 0.85).setFlipX(true).setDepth(12));
    this.tweens.add({ targets: dog, scaleY: 0.8, yoyo: true, repeat: -1, duration: 1400, ease: 'Sine.InOut' });

    // kalendarz na ścianie
    const cal = this.drawCalendar(v);
    fadeIn(this, 600);
    await this.wait(700);
    this.bubble(TX.ileJeszcze[v], 104, 174);
    const hint = this.hint(TX.hintPokoj);

    // dni się skreślają same, tapnięcie przyspiesza
    await new Promise((done) => {
      let last = 0;
      const step = () => {
        if (cal.left() <= 0) return;
        cal.cross();
        blip(900, 0.02);
        if (cal.left() === Math.floor(TX.dni[v] / 2)) this.bubble(TX.ileJeszcze[v], 104, 174);
        if (cal.left() <= 0) {
          ev.remove();
          this.input.off('pointerdown', onTap);
          done();
        }
      };
      const ev = this.time.addEvent({ delay: 700, loop: true, callback: step });
      const onTap = () => {
        if (this.time.now - last < 110) return;
        last = this.time.now;
        step();
      };
      this.input.on('pointerdown', onTap);
    });
    hint.destroy();
    // ostatni dzień: serduszko pulsuje, jamnik się podnosi
    cal.pulse();
    this.tweens.killTweensOf(dog);
    dog.setScale(1);
    await this.tween({ targets: dog, y: 182, yoyo: true, duration: 180 });
    await this.wait(1100);
  }

  drawCalendar(v) {
    const x0 = 318;
    const y0 = 36;
    const g = this.keep(this.add.graphics().setDepth(5));
    g.fillStyle(0x000000, 0.25).fillRect(x0 + 2, y0 + 2, 56, 66);
    g.fillStyle(0xf4e9d8, 1).fillRect(x0, y0, 56, 66);
    g.fillStyle(0xb5443a, 1).fillRect(x0, y0, 56, 11);
    g.fillStyle(0x2e2220, 1).fillRect(x0 + 26, y0 - 4, 4, 4);
    this.keep(text(this, x0 + 28, y0 + 5.5, TX.miesiace[v], { size: 6, color: '#f4e9d8' }).setOrigin(0.5).setDepth(6));
    const cell = (i) => ({ x: x0 + 4 + (i % 7) * 7, y: y0 + 15 + Math.floor(i / 7) * 9 });
    for (let i = 0; i < 35; i++) {
      const c = cell(i);
      g.fillStyle(0xd9c6a8, 1).fillRect(c.x, c.y, 6, 8);
    }
    const start = 2 + v * 3;
    const n = TX.dni[v];
    const target = cell(start + n);
    const heart = this.keep(this.add.graphics().setDepth(7));
    heart.fillStyle(0xd94a5a, 1).fillCircle(-1.2, -0.5, 1.6).fillCircle(1.2, -0.5, 1.6).fillTriangle(-2.8, 0, 2.8, 0, 0, 3);
    heart.setPosition(target.x + 3, target.y + 3.5);
    const marks = this.keep(this.add.graphics().setDepth(7));
    let crossed = 0;
    return {
      left: () => n - crossed,
      cross: () => {
        const c = cell(start + crossed);
        marks.lineStyle(1, 0xb5443a, 1).lineBetween(c.x + 1, c.y + 1, c.x + 5, c.y + 7).lineBetween(c.x + 5, c.y + 1, c.x + 1, c.y + 7);
        crossed++;
      },
      pulse: () => {
        chime();
        this.tweens.add({ targets: heart, scale: 2.2, yoyo: true, repeat: 2, duration: 220 });
      },
    };
  }

  // ======================= POCIĄG Z GORZOWA =======================
  async train(v) {
    this.clearLayer();
    const s = SEASONS[v];
    const k = `pz-${v}`;
    this.makeLandscape(k, s);
    const vb = WIDE;
    const sky = this.keep(this.add.graphics().setDepth(0));
    for (let i = 0; i < 20; i++) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(hex(s[0]), hex(s[1]), 19, i);
      sky.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1).fillRect(-500, i * 5 - 10, vb, 6);
    }
    const hills = this.keep(this.add.tileSprite(GAME_W / 2, 92, vb, 40, `${k}-hills`).setDepth(1));
    const trees = this.keep(this.add.tileSprite(GAME_W / 2, 118, vb, 50, `${k}-trees`).setDepth(2));
    this.keep(this.add.rectangle(GAME_W / 2, 176, vb, 132, hex(s[5]).color).setDepth(1.5));
    const poles = this.keep(this.add.tileSprite(GAME_W / 2, 124, vb, 70, 'pz-poles').setDepth(4));
    const track = this.keep(this.add.tileSprite(GAME_W / 2, 176, vb, 8, 'pz-track').setDepth(5));
    // wagon z Jonaszem w oknie
    const car = this.makeCarriage(192, 170, true);
    this.tweens.add({ targets: car, y: 169, yoyo: true, repeat: -1, duration: 260 });
    const route = this.keep(text(this, 12, 8, TX.trasa, { size: 7, color: COLORS.paper, stroke: COLORS.ink }).setDepth(60));
    void route;
    if (v === 2) this.keep(addRain(this, { count: 110, depth: 50 }));

    // mijana stacyjka z tabliczką
    const st = this.makeStation(TX.stacje[v]);
    st.setPosition(GAME_W + 360, 0);
    this.tweens.add({ targets: st, x: -360, duration: 5200, delay: 1600 });

    // stukot kół: ta-dam ta-dam
    const rhythm = this.time.addEvent({
      delay: 520,
      loop: true,
      callback: () => {
        const ctx = getCtx();
        if (!ctx) return;
        clap(ctx.currentTime, 0.05);
        clap(ctx.currentTime + 0.12, 0.04);
      },
    });
    const scroll = () => {
      hills.tilePositionX += 0.15;
      trees.tilePositionX += 0.7;
      poles.tilePositionX += 3.2;
      track.tilePositionX += 4;
    };
    this.events.on('update', scroll);
    fadeIn(this, 600);
    await this.wait(7000);
    rhythm.remove();
    this.events.off('update', scroll);
  }

  makeLandscape(k, s) {
    if (this.textures.exists(`${k}-hills`)) return;
    const W = 256;
    const r = rng(k.length * 31 + s[2].length);
    const h = this.textures.createCanvas(`${k}-hills`, W, 40);
    const hc = h.getContext();
    hc.fillStyle = s[2];
    for (let x = 0; x < W; x++) {
      const y = 14 + Math.sin((x / W) * Math.PI * 4) * 6 + Math.sin((x / W) * Math.PI * 10) * 2;
      hc.fillRect(x, Math.round(y), 1, 40);
    }
    h.refresh();
    const t = this.textures.createCanvas(`${k}-trees`, W, 50);
    const tc = t.getContext();
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(r() * W);
      const rad = 5 + Math.floor(r() * 6);
      const y = 30 + Math.floor(r() * 10);
      const col = r() < 0.5 ? s[3] : s[4];
      const bare = s === SEASONS[2] && r() < 0.7;
      [x - W, x, x + W].forEach((xx) => {
        tc.fillStyle = '#3a2a20';
        tc.fillRect(xx - 1, y, 2, 20);
        if (bare) {
          // gołe gałęzie
          tc.fillRect(xx - 4, y - 4, 1, 5);
          tc.fillRect(xx + 3, y - 6, 1, 7);
          tc.fillRect(xx - 4, y - 4, 8, 1);
          return;
        }
        tc.fillStyle = col;
        tc.beginPath();
        tc.arc(xx, y - 2, rad, 0, Math.PI * 2);
        tc.fill();
      });
    }
    tc.fillStyle = s[5];
    tc.fillRect(0, 44, W, 6);
    t.refresh();
    if (!this.textures.exists('pz-poles')) {
      const p = this.textures.createCanvas('pz-poles', 200, 70);
      const pc = p.getContext();
      pc.fillStyle = '#2a2220';
      pc.fillRect(20, 4, 3, 66);
      pc.fillRect(14, 8, 15, 2);
      pc.fillStyle = 'rgba(30,24,24,0.7)';
      for (let x = 0; x < 200; x++) pc.fillRect(x, 9 + Math.round(Math.sin((x / 200) * Math.PI) * 5), 1, 1);
      p.refresh();
      const tr = this.textures.createCanvas('pz-track', 32, 8);
      const trc = tr.getContext();
      trc.fillStyle = '#4a3a30';
      trc.fillRect(0, 2, 32, 6);
      trc.fillStyle = '#2a201a';
      for (let x = 0; x < 32; x += 8) trc.fillRect(x, 3, 4, 5);
      trc.fillStyle = '#8a8a90';
      trc.fillRect(0, 1, 32, 2);
      tr.refresh();
    }
  }

  makeStation(name) {
    const c = this.keep(this.add.container(0, 0).setDepth(4));
    const g = this.add.graphics();
    g.fillStyle(0x5a5a60, 1).fillRect(-120, 150, 240, 12); // peron za torem
    g.fillStyle(0x3a3236, 1).fillRect(-40, 104, 3, 46).fillRect(37, 104, 3, 46);
    g.fillStyle(0x2a2428, 1).fillRect(-48, 100, 96, 6); // daszek wiaty
    g.fillStyle(0x2a2428, 1).fillRect(-62, 78, 2, 72).fillRect(-14, 78, 2, 72);
    g.fillStyle(0x1a3a7a, 1).fillRect(-68, 70, 62, 12); // tabliczka
    g.fillStyle(0xffffff, 1).fillRect(-68, 70, 62, 1).fillRect(-68, 81, 62, 1);
    const t = text(this, -37, 76, name, { size: 6, color: '#ffffff' }).setOrigin(0.5);
    c.add([g, t]);
    return c;
  }

  // wagon widziany z boku; okno z Jonaszem opcjonalnie. Zwraca kontener (x = środek wagonu, y = szyna)
  makeCarriage(x, y, withJonasz) {
    const c = this.keep(this.add.container(x, y).setDepth(20));
    const back = this.add.graphics();
    const body = this.add.graphics();
    const L = 280;
    const top = -50;
    const winY = -40;
    const winH = 16;
    const wins = [-110, -76, -42, 22, 56, 90];
    back.fillStyle(0x1a1418, 1).fillRoundedRect(-L / 2 - 1, top - 1, L + 2, 46, 5); // obrys
    back.fillStyle(0x1a1c24, 1);
    wins.forEach((wx) => back.fillRect(wx, winY, 26, winH));
    back.fillStyle(0x2a2c34, 1).fillRect(-10, winY - 2, 22, 40); // drzwi (wnętrze)
    // pudło wagonu dookoła okien
    body.fillStyle(0xd8d4cc, 1).fillRect(-L / 2, top + 4, L, winY - top - 4);
    body.fillStyle(0xb8b4ac, 1).fillRoundedRect(-L / 2, top, L, 6, 4);
    body.fillStyle(0xd8d4cc, 1).fillRect(-L / 2, winY + winH, L, -winY - winH - 6);
    body.fillStyle(0xb5443a, 1).fillRect(-L / 2, winY + winH + 6, L, 6); // czerwony pas
    body.fillStyle(0xd8d4cc, 1).fillRect(-L / 2, winY + winH + 12, L, 2);
    let px = -L / 2;
    [...wins, L / 2].forEach((wx) => {
      body.fillStyle(0xd8d4cc, 1).fillRect(px, winY, wx - px, winH);
      px = wx + 26;
    });
    // drzwi
    body.fillStyle(0x1a1418, 1).fillRect(-11, winY - 3, 24, 41);
    const door = this.add.graphics();
    door.fillStyle(0x8a8a8a, 1).fillRect(-10, winY - 2, 22, 38);
    door.fillStyle(0x2a3040, 1).fillRect(-7, winY + 1, 16, 14);
    // podwozie i koła
    body.fillStyle(0x2a2428, 1).fillRect(-L / 2 + 6, -6, L - 12, 3);
    [-100, -80, 80, 100].forEach((wx) => body.fillStyle(0x1a1418, 1).fillCircle(wx, -2, 5).fillStyle(0x4a4448, 1).fillCircle(wx, -2, 2));
    // odblask na szybach
    const glare = this.add.graphics();
    wins.forEach((wx) => glare.fillStyle(0xffffff, 0.12).fillTriangle(wx + 4, winY, wx + 12, winY, wx + 4, winY + 8));
    const parts = [back];
    if (withJonasz) {
      const j = this.add.sprite(-42 + 13, winY + winH / 2 - 3, 'jonasz', 8);
      parts.push(j);
    }
    parts.push(body, door, glare);
    c.add(parts);
    c.door = door;
    return c;
  }

  // ======================= PERON W POZNANIU =======================
  async platform(v) {
    this.clearLayer();
    const g = this.keep(this.add.graphics().setDepth(0));
    // ściana dworca, tory, peron
    g.fillStyle(0x3e383e, 1).fillRect(-500, -40, WIDE, 160);
    for (let y = 30; y < 118; y += 8) for (let x = -500 + ((y / 8) % 2) * 8; x < GAME_W + 500; x += 16) g.fillStyle(0x463e44, 1).fillRect(x, y, 14, 6);
    g.fillStyle(0x2a2428, 1).fillRect(-500, 120, WIDE, 34);
    g.fillStyle(0x8a8a90, 1).fillRect(-500, 146, WIDE, 2);
    g.fillStyle(0x6a666e, 1).fillRect(-500, 154, WIDE, 80);
    g.fillStyle(0xe8c040, 1).fillRect(-500, 158, WIDE, 2);
    g.fillStyle(0x5a5660, 1).fillRect(-500, 154, WIDE, 3);
    // zadaszenie z lampami
    g.fillStyle(0x221c22, 1).fillRect(-500, -40, WIDE, 58);
    for (let x = -480; x < GAME_W + 480; x += 64) {
      g.fillStyle(0x1a1418, 1).fillRect(x + 30, 18, 3, 136);
      g.fillStyle(0xffe2a8, 1).fillRect(x + 4, 18, 14, 2);
    }
    // tabliczka z nazwą stacji
    g.fillStyle(0x1a1418, 1).fillRect(66, 18, 2, 12).fillRect(132, 18, 2, 12);
    g.fillStyle(0x1a3a7a, 1).fillRect(56, 30, 88, 14);
    g.fillStyle(0xffffff, 1).fillRect(56, 30, 88, 1).fillRect(56, 43, 88, 1);
    this.keep(text(this, 100, 37, TX.peron, { size: 7, color: '#ffffff' }).setOrigin(0.5).setDepth(1));
    // tablica przyjazdów
    g.fillStyle(0x0c0a0c, 1).fillRect(258, 26, 104, 36);
    g.fillStyle(0x1a1418, 1).fillRect(306, 18, 2, 8);
    this.keep(text(this, 264, 30, TX.tablica.skad, { size: 7, color: '#ffb24a' }).setDepth(1));
    const board = this.keep(text(this, 264, 41, '', { size: 7, color: '#ffb24a' }).setDepth(1));
    const late = v === TX.opozniony;
    if (late) this.keep(text(this, 264, 51, TX.tablica.opoznienie, { size: 6, color: '#ff6a5a' }).setDepth(1));
    const light = this.keep(this.add.graphics().setDepth(45).setBlendMode(Phaser.BlendModes.ADD));
    for (let x = -480; x < GAME_W + 480; x += 64) for (let rr = 40; rr > 0; rr -= 8) light.fillStyle(0xffc86b, 0.02).fillEllipse(x + 11, 30, rr * 1.6, rr * 2);
    if (v === TX.deszczNaPeronie) this.keep(addRain(this, { count: 120, depth: 50 }));

    const tosia = this.keep(this.add.sprite(150, 190, 'tosia', 0).setOrigin(0.5, FEET).setDepth(190));
    const dog = this.keep(this.add.sprite(122, 194, BROWNIE_KEY, 0).setOrigin(0.5, 1).setFlipX(true).setDepth(194));
    fadeIn(this, 600);
    await this.wait(600);
    if (late) this.bubble(TX.piesOpoznienie, 122, 178);
    if (v === TX.deszczNaPeronie) this.bubble(TX.piesDeszcz, 122, 178);
    const hint = this.hint(TX.hintPeron);

    // odliczanie minut; tapnięcie przyspiesza
    let min = TX.czekanie[v];
    board.setText(TX.tablica.za.replace('{n}', min));
    await new Promise((done) => {
      let last = 0;
      const step = () => {
        if (min <= 0) return;
        min--;
        board.setText(min > 0 ? TX.tablica.za.replace('{n}', min) : TX.tablica.wjezdza);
        if (min <= 0) {
          ev.remove();
          this.input.off('pointerdown', onTap);
          done();
        }
      };
      const ev = this.time.addEvent({ delay: 650, loop: true, callback: step });
      const onTap = () => {
        if (this.time.now - last < 110) return;
        last = this.time.now;
        step();
        this.tweens.add({ targets: tosia, y: 188, yoyo: true, duration: 70 });
      };
      this.input.on('pointerdown', onTap);
    });
    hint.destroy();

    // pociąg wjeżdża z lewej i hamuje
    const car = this.makeCarriage(-400, 150, false);
    car.setDepth(30);
    const t = getCtx()?.currentTime ?? 0;
    tone(1800, t + 1.2, 1.1, { type: 'sawtooth', vol: 0.015 });
    tone(1700, t + 1.3, 1.0, { type: 'square', vol: 0.01 });
    await this.tween({ targets: car, x: 250, duration: 2600, ease: 'Quad.Out' });
    await this.wait(300);
    // drzwi się otwierają, wysiada Jonasz (z pustymi rękami)
    await this.tween({ targets: car.door, x: 22, duration: 400 });
    const jonasz = this.keep(this.add.sprite(251, 138, 'jonasz', 0).setOrigin(0.5, FEET).setDepth(31));
    await this.wait(300);
    await this.tween({ targets: jonasz, y: 190, x: 244, duration: 350, ease: 'Quad.In' });
    jonasz.setDepth(190);
    tosia.setFrame(8);
    jonasz.play('jonasz-left');
    tosia.play('tosia-right');
    dog.setFlipX(false);
    this.tween({ targets: tosia, x: 172, duration: 500 }).then(() => tosia.stop().setFrame(8));
    await this.tween({ targets: jonasz, x: 184, duration: 800 });
    jonasz.stop().setFrame(0);

    // uścisk z podniesieniem
    chime();
    this.hearts(178, 160);
    if (v === 0) this.crazyDog(dog);
    await this.tween({ targets: tosia, y: 180, x: 176, duration: 300, ease: 'Quad.Out' });
    await this.wait(1100);
    await this.tween({ targets: tosia, y: 190, x: 172, duration: 300, ease: 'Quad.In' });
    await this.wait(400);

    if (v === 0) {
      await this.wait(1200);
      dog.setFlipX(true);
      this.bubble(TX.piesObrazony, dog.x, 178, 3200);
      await this.wait(3400);
    } else {
      // Jonasz podnosi też jamnika
      await this.tween({ targets: dog, x: 166, y: 192, duration: 400 });
      this.hearts(170, 168);
      chime();
      await this.tween({ targets: dog, x: 180, y: 172, duration: 300, ease: 'Quad.Out' });
      this.bubble(TX.piesPodniesiony[v - 1], 180, 156, 2600);
      await this.wait(2400);
      await this.tween({ targets: dog, x: 160, y: 194, duration: 300, ease: 'Quad.In' });
      await this.wait(800);
    }
  }

  // jamnik wariuje ze szczęścia: skoki i obroty
  crazyDog(dog) {
    const hop = (i) => {
      if (i >= 6 || !dog.active) return;
      dog.setFlipX(i % 2 === 0);
      this.tweens.add({ targets: dog, y: dog.y - 8, x: dog.x + (i % 2 ? 6 : -6), yoyo: true, duration: 160, onComplete: () => hop(i + 1) });
    };
    hop(0);
  }

  hearts(x, y) {
    for (let i = 0; i < 6; i++) {
      const h = this.keep(this.add.graphics().setDepth(300));
      h.fillStyle(0xd94a5a, 1).fillCircle(-1.5, -0.5, 2).fillCircle(1.5, -0.5, 2).fillTriangle(-3.4, 0, 3.4, 0, 0, 4);
      h.setPosition(x + (Math.random() * 30 - 15), y);
      this.tweens.add({ targets: h, y: y - 26 - Math.random() * 16, alpha: 0, duration: 1300, delay: i * 120, onComplete: () => h.destroy() });
    }
  }

  // ======================= POMOCNICZE =======================
  bubble(line, x, y, ms = 2600) {
    const str = line.replaceAll('{pies}', this.dogName);
    const t = text(this, x, y - 6, str, { size: 6, color: COLORS.ink, wrap: 130 }).setOrigin(0.5, 1).setDepth(471);
    const b = t.getBounds();
    const g = this.add.graphics().setDepth(470);
    g.fillStyle(0xf4e9d8, 1).fillRoundedRect(b.x - 4, b.y - 3, b.width + 8, b.height + 6, 3);
    g.fillTriangle(x - 3, b.bottom + 3, x + 3, b.bottom + 3, x, y);
    this.keep(t);
    this.keep(g);
    this.time.delayedCall(ms, () => {
      if (t.active) t.destroy();
      if (g.active) g.destroy();
    });
  }

  hint(str) {
    const h = this.keep(text(this, GAME_W / 2, 210, str, { size: 7, color: '#ffd27a', stroke: COLORS.ink }).setOrigin(0.5, 1).setDepth(460));
    this.tweens.add({ targets: h, alpha: 0.4, yoyo: true, repeat: -1, duration: 600 });
    return h;
  }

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

  async titleCard([l1, l2]) {
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, WIDE, GAME_H + 60, 0x2a1418, 1).setDepth(500);
    const a = text(this, GAME_W / 2, GAME_H / 2 - 8, l1, { size: 14, color: COLORS.paper }).setOrigin(0.5).setDepth(501);
    const b = text(this, GAME_W / 2, GAME_H / 2 + 10, l2, { size: 9, color: COLORS.warm }).setOrigin(0.5).setDepth(501);
    await this.wait(2000);
    await this.tween({ targets: [a, b], alpha: 0, duration: 600 });
    await this.fadeOut(300);
    [bg, a, b].forEach((o) => o.destroy());
  }

  async endCard() {
    this.clearLayer();
    const lines = TX.koniec.filter(Boolean).map((l, i) => text(this, GAME_W / 2, GAME_H / 2 - 4 + i * 16, l, { size: 11, color: i ? COLORS.warm : COLORS.paper }).setOrigin(0.5).setDepth(701).setAlpha(0));
    fadeIn(this, 10);
    for (const l of lines) {
      await this.tween({ targets: l, alpha: 1, duration: 800 });
      await this.wait(500);
    }
    await this.wait(1600);
  }
}

function hex(css) {
  return Phaser.Display.Color.HexStringToColor(css);
}
