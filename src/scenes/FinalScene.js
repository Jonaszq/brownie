import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS } from '../config.js';
import { setupCamera, text, goTo, fadeIn, viewBounds } from '../ui/base.js';
import Dialogue from '../ui/Dialogue.js';
import Actor, { makeCharAnims } from '../world/Actor.js';
import { addRain } from '../fx/rain.js';
import { BROWNIE_KEY } from '../gfx/brownie.js';
import { OKLADKA, ZDJECIA } from '../content/album.js';
import { TEKSTY } from '../content/teksty.js';
import { chime, tone, getCtx } from '../audio.js';
import * as State from '../state.js';

// Scena 7 — finał: święta. Dom wieczorem → salon z choinką (Tosia podchodzi tapnięciami)
// → prezent → album → czarny ekran, leci piosenka, zdjęcia same przelatują w głąb ekranu
// → jamnik w legowisku mówi coś poważnego, zasypia i mruczy przez sen swoje imię → Koniec.
//
// Zdjęcia: wrzuć je do src/assets/album/ (kolejność = nazwy plików). Piosenka: public/assets/music/
// (nazwa pliku w teksty.js → final.album.piosenka). Pokaz trwa tyle, co piosenka.

const TX = TEKSTY.final;
const FLOOR = 186;
const TREE_X = 318;
const WIDE = GAME_W + 900;

// „Cicha noc” (melodia ludowa, domena publiczna) — [nuta, ósemki]
const CICHA_NOC = [
  ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6], ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['D5', 4], ['D5', 2], ['B4', 6], ['C5', 4], ['C5', 2], ['G4', 6],
  ['A4', 4], ['A4', 2], ['C5', 3], ['B4', 1], ['A4', 2], ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['A4', 4], ['A4', 2], ['C5', 3], ['B4', 1], ['A4', 2], ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['D5', 4], ['D5', 2], ['F5', 3], ['D5', 1], ['B4', 2], ['C5', 6], ['E5', 6],
  ['C5', 3], ['G4', 1], ['E4', 2], ['G4', 3], ['F4', 1], ['D4', 2], ['C4', 12],
];
const FREQ = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46 };
const EIGHTH = 0.32;

// pokaz zdjęć „w głąb”: kamera leci do przodu, zdjęcia stoją co GAP na osi z
const FOCAL = 100; // odległość, w której zdjęcie ma swój normalny rozmiar
const GAP = 100; // odstęp między zdjęciami
const NEAR = 38; // bliżej = zdjęcie przeleciało obok kamery
const FAR = FOCAL + GAP * 3.2; // dalej = jeszcze niewidoczne
const SLOW = 0.86; // jak mocno kamera zwalnia, gdy zdjęcie jest w centrum (0–1)
const PHOTO_BOX = { w: 192, h: 150 }; // rozmiar zdjęcia w centrum (piksele gry)
const SLIDE_MAX = 720; // zdjęcia zmniejszamy do tylu pikseli (iPhone ma mało pamięci)

export default class FinalScene extends Phaser.Scene {
  constructor() {
    super('Final');
  }

  preload() {
    // brakujący plik to nie błąd — po prostu go nie będzie
    this.load.on('loaderror', () => {});
    if (OKLADKA && !this.textures.exists('slide-okladka')) this.load.image('foto-okladka', OKLADKA.url);
    ZDJECIA.forEach((z, i) => {
      if (!this.textures.exists(`slide-${i}`)) this.load.image(`foto-${i}`, z.url);
    });
    const song = TX.album.piosenka;
    if (song && !this.cache.audio.exists('m-final')) this.load.audio('m-final', `assets/music/${encodeURIComponent(song)}`);
  }

  create() {
    setupCamera(this);
    State.save({ scene: 'Final' });
    this.dogName = State.get().dogName || 'Brownie';
    ['tosia', 'jonasz'].forEach((k) => makeCharAnims(this, k));
    this.add.rectangle(GAME_W / 2, GAME_H / 2, WIDE, GAME_H + 60, 0x2a1418).setDepth(-100);
    this.preparePhotos();
    this.dialogue = new Dialogue(this);
    this.dialogue.portraits = { Jonasz: 'jonasz', Tosia: 'tosia' };
    this.layer = [];
    this.events.once('shutdown', () => {
      this.stopMusic();
      this.song?.stop();
    });
    fadeIn(this, 800);
    this.run();
  }

  async run() {
    await this.titleCard(TX.card);
    this.startMusic();
    this.dialogue.setTop(true); // postacie stoją na dole ekranu
    await this.outside();
    await this.fadeOut(700);
    await this.livingRoom();
    this.dialogue.setTop(false); // album jest na środku
    await this.albumCover();
    await this.slideshow();
    await this.ending();
  }

  keep(o) {
    this.layer.push(o);
    return o;
  }

  clearLayer() {
    this.layer.forEach((o) => {
      this.tweens.killTweensOf(o);
      o.destroy?.();
    });
    this.layer = [];
  }

  // ---------- zdjęcia: zmniejszone z wygładzaniem, filtrowane płynnie (to nie pixel art) ----------
  preparePhotos() {
    const fit = (key, out) => {
      if (this.textures.exists(out)) return true;
      if (!this.textures.exists(key)) return false;
      const src = this.textures.get(key).getSourceImage();
      const k = Math.min(1, SLIDE_MAX / Math.max(src.width, src.height));
      const w = Math.max(1, Math.round(src.width * k));
      const h = Math.max(1, Math.round(src.height * k));
      const c = this.textures.createCanvas(out, w, h);
      const ctx = c.getContext();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, 0, 0, w, h);
      c.refresh();
      c.setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.textures.remove(key); // oryginał w pełnej rozdzielczości nie jest już potrzebny
      return true;
    };
    this.hasCover = fit('foto-okladka', 'slide-okladka');
    this.slides = ZDJECIA.map((z, i) => ({ key: fit(`foto-${i}`, `slide-${i}`) ? `slide-${i}` : null, podpis: TX.album.podpisy[z.name] || '' })).filter((z) => z.key);
  }

  // ---------- dom wieczorem ----------
  async outside() {
    const vb = viewBounds(this);
    const g = this.keep(this.add.graphics().setDepth(0));
    g.fillStyle(0x141826, 1).fillRect(vb.x - 10, -40, vb.w + 20, 300);
    for (let i = 0; i < 40; i++) g.fillStyle(0xe8e0f0, 0.5).fillRect(vb.x + Math.random() * vb.w, Math.random() * 60, 1, 1);
    // dom
    g.fillStyle(0x3a2a2e, 1).fillRect(60, 60, 264, 130);
    g.fillStyle(0x2a1a1e, 1).fillTriangle(44, 62, 340, 62, 192, 8);
    g.fillStyle(0x4a2a24, 1).fillRect(176, 128, 32, 58); // drzwi
    g.fillStyle(0xe8a65d, 1).fillRect(202, 156, 2, 2);
    [[84, 96], [128, 96], [236, 96], [280, 96]].forEach(([x, y]) => {
      g.fillStyle(0x1a1012, 1).fillRect(x - 2, y - 2, 30, 34);
      g.fillStyle(0xf0b860, 1).fillRect(x, y, 26, 30);
      g.fillStyle(0xffe2a8, 1).fillRect(x, y, 26, 4);
      g.fillStyle(0x1a1012, 1).fillRect(x + 12, y, 2, 30).fillRect(x, y + 14, 26, 2);
    });
    // światło z okien na śniegu / chodniku
    const glow = this.keep(this.add.graphics().setDepth(1).setBlendMode(Phaser.BlendModes.ADD));
    [[97, 112], [141, 112], [249, 112], [293, 112]].forEach(([x, y]) => {
      for (let r = 30; r > 0; r -= 6) glow.fillStyle(0xffb24a, 0.035).fillCircle(x, y, r);
    });
    g.fillStyle(TX.pogoda === 'snieg' ? 0xd8dce8 : 0x2a2a34, 1).fillRect(vb.x - 10, FLOOR, vb.w + 20, 60);
    this.lightsGarland(52, 64, 332, 64, 14);
    this.weather();

    const tosia = this.keep(this.add.sprite(-30, FLOOR, 'tosia', 8).setOrigin(0.5, 27 / 32).setDepth(10));
    const jon = this.keep(this.add.sprite(-50, FLOOR, 'jonasz', 8).setOrigin(0.5, 27 / 32).setDepth(10));
    const dog = this.keep(this.add.sprite(-70, FLOOR + 1, BROWNIE_KEY, 0).setOrigin(0.5, 1).setDepth(11));
    tosia.play('tosia-right');
    jon.play('jonasz-right');
    dog.play('brownie-walk');
    fadeIn(this, 700);
    await this.wait(300);
    await Promise.all([
      this.tween({ targets: tosia, x: 186, duration: 3600 }),
      this.tween({ targets: jon, x: 198, duration: 3800 }),
      this.tween({ targets: dog, x: 166, duration: 3500 }),
    ]);
    [tosia, jon].forEach((s) => s.stop().setFrame(8));
    dog.stop().setFrame(0);
    await this.say(TX.intro);
    // wchodzą do środka
    await this.tween({ targets: [tosia, jon, dog], alpha: 0, duration: 500 });
  }

  // ---------- salon z choinką ----------
  async livingRoom() {
    this.clearLayer();
    const vb = viewBounds(this);
    const g = this.keep(this.add.graphics().setDepth(0));
    g.fillStyle(0x5a3a32, 1).fillRect(vb.x - 10, -40, vb.w + 20, FLOOR + 40);
    for (let x = Math.floor(vb.x / 18) * 18; x < vb.x + vb.w + 18; x += 18) g.fillStyle(0x62423a, 1).fillRect(x, -40, 8, FLOOR + 40);
    g.fillStyle(0x3a2420, 1).fillRect(vb.x - 10, FLOOR - 6, vb.w + 20, 6);
    g.fillStyle(0x7a5236, 1).fillRect(vb.x - 10, FLOOR, vb.w + 20, 60);
    for (let y = FLOOR + 8; y < GAME_H + 20; y += 9) g.fillStyle(0x6a4630, 1).fillRect(vb.x - 10, y, vb.w + 20, 1);
    // okno z pogodą
    g.fillStyle(0x2e1e1a, 1).fillRect(150, 50, 70, 70);
    g.fillStyle(0x1a2030, 1).fillRect(154, 54, 62, 62);
    if (TX.pogoda === 'snieg') g.fillStyle(0xd8dce8, 1).fillRect(154, 108, 62, 8);
    g.fillStyle(0x2e1e1a, 1).fillRect(184, 54, 2, 62).fillRect(154, 84, 62, 2);
    this.windowWeather(154, 54, 62, 62);
    // kanapa
    g.fillStyle(0x6a2a2a, 1).fillRoundedRect(30, 146, 90, 30, 6);
    g.fillStyle(0x7a3430, 1).fillRoundedRect(24, 158, 102, 22, 6);
    g.fillStyle(0x3a1a18, 1).fillRect(32, 180, 4, 6).fillRect(114, 180, 4, 6);
    g.fillStyle(0xe8a65d, 1).fillRoundedRect(36, 152, 16, 12, 3);
    // choinka
    this.drawTree(TREE_X, FLOOR);
    this.lightsGarland(vb.x + 4, 14, vb.x + vb.w - 4, 14, 22);
    // prezent
    const gift = this.keep(this.add.container(TREE_X - 22, FLOOR).setDepth(FLOOR + 2));
    const gb = this.add.graphics();
    gb.fillStyle(0x1a1012, 1).fillRect(-11, -17, 22, 17);
    gb.fillStyle(0xb5443a, 1).fillRect(-10, -16, 20, 16);
    gb.fillStyle(0xe8c050, 1).fillRect(-2, -16, 4, 16);
    const lid = this.add.graphics();
    lid.fillStyle(0x1a1012, 1).fillRect(-12, -21, 24, 6);
    lid.fillStyle(0xc8544a, 1).fillRect(-11, -20, 22, 4);
    lid.fillStyle(0xe8c050, 1).fillRect(-2, -20, 4, 4).fillTriangle(-1, -20, -7, -26, -5, -20).fillTriangle(1, -20, 7, -26, 5, -20);
    gift.add([gb, lid]);
    this.tweens.add({ targets: gift, y: FLOOR - 1, yoyo: true, repeat: -1, duration: 500, hold: 600 });

    // postacie
    const world = { bounds: { x0: 14, y0: FLOOR - 1, x1: TREE_X - 36, y1: FLOOR + 1 }, solids: [] };
    this.tosia = new Actor(this, 'tosia', 40, FLOOR, { facing: 'right', world });
    this.jon = new Actor(this, 'jonasz', 20, FLOOR, { facing: 'right', world });
    this.dog = this.keep(this.add.sprite(10, FLOOR + 1, BROWNIE_KEY, 0).setOrigin(0.5, 1).setDepth(FLOOR + 1));
    this.layer.push({ destroy: () => [this.tosia, this.jon].forEach((a) => a.destroy()) });
    fadeIn(this, 700);
    await this.wait(600);

    // tapnięcia = Tosia idzie; Jonasz i jamnik idą za nią
    const hint = this.hint(TX.hintIdz);
    const follow = this.time.addEvent({
      delay: 250,
      loop: true,
      callback: () => {
        const tx = this.tosia.x;
        if (Math.abs(this.jon.x - (tx - 16)) > 6) this.jon.walkTo(tx - 16, FLOOR);
        const dx = tx - 30;
        if (Math.abs(this.dog.x - dx) > 4) {
          this.dog.setFlipX(dx < this.dog.x);
          if (!this.dog.anims.isPlaying) this.dog.play('brownie-walk');
          this.tweens.killTweensOf(this.dog);
          this.tweens.add({ targets: this.dog, x: dx, duration: Math.abs(this.dog.x - dx) * 14, onComplete: () => this.dog.stop().setFrame(0) });
        }
      },
    });
    await new Promise((done) => {
      const onTap = (p) => {
        this.tosia.walkTo(Phaser.Math.Clamp(p.worldX, 20, TREE_X - 36), FLOOR);
      };
      this.input.on('pointerdown', onTap);
      const check = () => {
        if (this.tosia.x >= TREE_X - 46) {
          this.events.off('update', check);
          this.input.off('pointerdown', onTap);
          done();
        }
      };
      this.events.on('update', check);
    });
    hint.destroy();
    await this.wait(700);
    follow.remove();
    this.tosia.face('right');
    await this.say(TX.prezent);

    // otwieranie prezentu: tapnij w pudełko (albo gdziekolwiek)
    const hint2 = this.hint(TX.hintOtworz);
    await new Promise((r) => this.time.delayedCall(200, () => this.input.once('pointerdown', r)));
    hint2.destroy();
    this.tweens.killTweensOf(gift);
    chime();
    this.sparkles(gift.x, FLOOR - 20);
    await this.tween({ targets: lid, y: -14, x: 10, angle: 40, duration: 450, ease: 'Quad.Out' });
    await this.wait(500);
  }

  drawTree(x, y) {
    const g = this.keep(this.add.graphics().setDepth(FLOOR - 1));
    g.fillStyle(0x4a2a1a, 1).fillRect(x - 4, y - 12, 8, 12);
    g.fillStyle(0x7a2a2a, 1).fillRect(x - 10, y - 6, 20, 6);
    const tiers = [[y - 10, 38, 30], [y - 34, 30, 28], [y - 56, 22, 24], [y - 74, 14, 20]];
    tiers.forEach(([by, hw, h]) => {
      g.fillStyle(0x10301c, 1).fillTriangle(x - hw - 1, by + 1, x + hw + 1, by + 1, x, by - h - 1);
      g.fillStyle(0x1e5a32, 1).fillTriangle(x - hw, by, x + hw, by, x, by - h);
      g.fillStyle(0x2a6e3e, 1).fillTriangle(x - hw + 6, by, x, by, x, by - h + 4);
    });
    // gwiazda
    const star = this.keep(this.add.graphics().setDepth(FLOOR));
    star.fillStyle(0xffd27a, 1).fillTriangle(x - 5, y - 92, x + 5, y - 92, x, y - 100).fillTriangle(x - 5, y - 95, x + 5, y - 95, x, y - 87);
    this.tweens.add({ targets: star, alpha: 0.6, yoyo: true, repeat: -1, duration: 800 });
    // bombki i lampki
    const cols = [0xd94a5a, 0xffd27a, 0x7fb4e0, 0xf4e9d8, 0xe8a65d];
    for (let i = 0; i < 22; i++) {
      const t = Math.random();
      const tier = tiers[Math.floor(t * tiers.length)];
      const yy = tier[0] - Math.random() * tier[2] * 0.8;
      const w = tier[1] * (1 - (tier[0] - yy) / tier[2]) - 3; // szerokość choinki na tej wysokości
      const xx = x + (Math.random() * 2 - 1) * Math.max(2, w);
      const b = this.keep(this.add.rectangle(xx, yy, 2, 2, cols[i % cols.length]).setDepth(FLOOR));
      this.tweens.add({ targets: b, alpha: 0.35, yoyo: true, repeat: -1, duration: 400 + Math.random() * 900, delay: Math.random() * 800 });
    }
    const glow = this.keep(this.add.graphics().setDepth(FLOOR + 5).setBlendMode(Phaser.BlendModes.ADD));
    for (let r = 60; r > 0; r -= 8) glow.fillStyle(0xffb24a, 0.025).fillCircle(x, y - 44, r);
  }

  lightsGarland(x0, y0, x1, y1, n) {
    const g = this.keep(this.add.graphics().setDepth(40));
    g.lineStyle(1, 0x1a1012, 1);
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t + Math.sin(t * Math.PI * (n / 2)) * 3 + 3 });
    }
    for (let i = 0; i < pts.length - 1; i++) g.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
    const cols = [0xffd27a, 0xd94a5a, 0x7fc27a, 0x7fb4e0];
    pts.forEach((p, i) => {
      const b = this.keep(this.add.rectangle(p.x, p.y + 2, 2, 3, cols[i % cols.length]).setDepth(41));
      this.tweens.add({ targets: b, alpha: 0.3, yoyo: true, repeat: -1, duration: 700, delay: (i % 4) * 350 });
    });
  }

  // śnieg / deszcz na całym ekranie (tylko przed domem; w salonie pogoda jest za oknem)
  weather() {
    if (TX.pogoda === 'deszcz') return this.keep(addRain(this, { depth: 60 }));
    if (TX.pogoda !== 'snieg') return null;
    const g = this.keep(this.add.graphics().setDepth(60));
    let b = viewBounds(this);
    const flakes = Array.from({ length: 70 }, () => ({ x: b.x + Math.random() * b.w, y: Math.random() * GAME_H, v: 10 + Math.random() * 16, s: Math.random() * 6 }));
    const upd = (_t, dt) => {
      if (!g.active) return this.events.off('update', upd);
      b = viewBounds(this);
      g.clear().fillStyle(0xf4f4ff, 0.8);
      for (const f of flakes) {
        f.y += (f.v * dt) / 1000;
        f.s += dt / 1000;
        if (f.y > GAME_H + 4) Object.assign(f, { y: -4, x: b.x + Math.random() * b.w });
        g.fillRect(Math.round(f.x + Math.sin(f.s) * 3), Math.round(f.y), 1, 1);
      }
    };
    this.events.on('update', upd);
    this.events.once('shutdown', () => this.events.off('update', upd));
    return g;
  }

  windowWeather(x, y, w, h) {
    const g = this.keep(this.add.graphics().setDepth(1));
    const parts = Array.from({ length: 24 }, () => ({ x: x + Math.random() * w, y: y + Math.random() * h, v: 8 + Math.random() * 10 }));
    if (TX.pogoda === 'nic') return;
    const rain = TX.pogoda === 'deszcz';
    const upd = (_t, dt) => {
      if (!g.active) return this.events.off('update', upd);
      g.clear().fillStyle(rain ? 0x8a96b0 : 0xf4f4ff, 0.8);
      for (const p of parts) {
        p.y += ((rain ? p.v * 8 : p.v) * dt) / 1000;
        if (p.y > y + h - 2) p.y = y;
        g.fillRect(Math.round(p.x), Math.round(p.y), 1, rain ? 3 : 1);
      }
    };
    this.events.on('update', upd);
    this.events.once('shutdown', () => this.events.off('update', upd));
  }

  // ---------- album: okładka, jamnik ----------
  async albumCover() {
    const dim = this.add.rectangle(GAME_W / 2, GAME_H / 2, WIDE, GAME_H + 60, 0x0e0610, 0).setDepth(380); // pod oknem dialogu (400)
    await this.tween({ targets: dim, fillAlpha: 0.75, duration: 500 });
    const c = this.add.container(GAME_W / 2, 94).setDepth(390).setScale(0.5).setAlpha(0);
    const g = this.add.graphics();
    g.fillStyle(0x1a1012, 1).fillRect(-82, -62, 164, 124);
    g.fillStyle(0x5a2a2a, 1).fillRect(-80, -60, 160, 120);
    g.fillStyle(0x4a2222, 1).fillRect(-80, -60, 8, 120);
    c.add(g);
    if (this.hasCover) {
      const img = this.add.image(4, 0, 'slide-okladka');
      img.setScale(Math.min(150 / img.width, 112 / img.height));
      c.add(img);
    } else c.add(text(this, 4, 0, TX.album.tytulOkladki, { size: 10, color: '#f4e9d8', align: 'center', wrap: 130 }).setOrigin(0.5));
    await this.tween({ targets: c, scale: 1, alpha: 1, duration: 500, ease: 'Back.Out' });
    await this.say(TX.albumNapis);
    // album się otwiera — wszystko gaśnie do czerni
    this.stopMusic();
    await this.tween({ targets: c, scaleX: 0, duration: 400, ease: 'Quad.In' });
    await this.fadeOut(1400);
    c.destroy();
    dim.destroy();
    this.clearLayer();
  }

  // ---------- pokaz zdjęć w głąb, do piosenki ----------
  async slideshow() {
    const cx = GAME_W / 2;
    const cy = GAME_H / 2 - 2;
    const black = this.add.rectangle(cx, GAME_H / 2, WIDE, GAME_H + 60, 0x000000).setDepth(200);
    this.cameras.main.resetFX();
    if (!this.slides.length) {
      const t = text(this, cx, cy, TX.album.brakZdjec, { size: 8, color: COLORS.paperDark }).setOrigin(0.5).setDepth(300);
      fadeIn(this, 600);
      await this.wait(3000);
      t.destroy();
      black.destroy();
      return;
    }

    // piosenka (jeśli jest) wyznacza długość pokazu
    this.song = this.cache.audio.exists('m-final') ? this.sound.add('m-final', { volume: 0 }) : null;
    const INTRO = 2500;
    const OUTRO = 6000;
    const total = this.song ? this.song.duration * 1000 : this.slides.length * 6000 + INTRO + OUTRO;
    const D = Math.max(2500, (total - INTRO - OUTRO) / this.slides.length); // czas na jedno zdjęcie

    // zdjęcia: kontener = biała ramka + zdjęcie (+ podpis)
    const objs = this.slides.map((sl, i) => {
      const img = this.add.image(0, 0, sl.key);
      const base = Math.min(PHOTO_BOX.w / img.width, PHOTO_BOX.h / img.height);
      const pad = 5 / base;
      // ramka z samych pasków (nie pełny prostokąt), żeby nie prześwitywała, gdy zdjęcie znika
      const frame = this.add.graphics().fillStyle(0xf4f0ea, 1);
      const fw = img.width / 2 + pad;
      const fh = img.height / 2 + pad;
      frame.fillRect(-fw, -fh, fw * 2, pad).fillRect(-fw, fh - pad, fw * 2, pad).fillRect(-fw, -fh, pad, fh * 2).fillRect(fw - pad, -fh, pad, fh * 2);
      const parts = [frame, img];
      if (sl.podpis) parts.push(text(this, 0, img.height / 2 + pad * 2, sl.podpis, { size: 7, color: COLORS.paper }).setOrigin(0.5, 0).setScale(1 / base));
      const c = this.add.container(cx, cy, parts).setVisible(false).setDepth(250);
      const side = i % 2 ? 1 : -1;
      return { c, img, base, z: (i + 0.5) * GAP + FOCAL, ox: side * (48 + Math.random() * 30), oy: (Math.random() * 2 - 1) * 26, angle: (Math.random() * 2 - 1) * 3.5 };
    });
    // pyłki w różnych odległościach — dają poczucie głębi
    const dust = Array.from({ length: 80 }, () => ({ x: (Math.random() * 2 - 1) * 260, y: (Math.random() * 2 - 1) * 150, z: Math.random() * FAR }));
    const dustG = this.add.graphics().setDepth(240);

    // kamera: zwalnia, gdy zdjęcie jest w centrum, przyspiesza między zdjęciami
    const camAt = (ms) => {
      const u = (ms - INTRO) / D;
      return (u - (SLOW / (2 * Math.PI)) * Math.sin(2 * Math.PI * (u - 0.5))) * GAP;
    };
    let start = this.time.now;
    if (this.song) {
      this.song.play();
      this.tweens.add({ targets: this.song, volume: TX.album.glosnosc, duration: 2500 });
    }
    this.cameras.main.fadeIn(1500, 0, 0, 0);
    await new Promise((done) => {
      const upd = () => {
        const ms = this.song && this.song.isPlaying ? this.song.seek * 1000 : this.time.now - start;
        if (this.song && !this.song.isPlaying && ms === 0) start = this.time.now;
        const cam = camAt(ms);
        for (const o of objs) {
          const rel = o.z - cam;
          if (rel < NEAR || rel > FAR) {
            o.c.setVisible(false);
            continue;
          }
          const s = FOCAL / rel;
          const appear = Phaser.Math.Clamp((FAR - rel) / GAP, 0, 1); // wyłania się z ciemności
          const vanish = Phaser.Math.Clamp(1 - (s - 1.35) / 1.0, 0, 1); // znika, przelatując obok
          const bright = Phaser.Math.Clamp(0.25 + 0.75 * s, 0, 1);
          const v = Math.round(255 * bright);
          o.c.setVisible(true)
            .setPosition(cx + o.ox * (s - 1), cy + o.oy * (s - 1))
            .setScale(o.base * s)
            .setAngle(o.angle)
            .setAlpha(appear * vanish)
            .setDepth(250 + 1000 / rel);
          o.img.setTint(Phaser.Display.Color.GetColor(v, v, v));
        }
        dustG.clear();
        for (const d of dust) {
          let rel = (d.z - cam) % FAR;
          if (rel < 0) rel += FAR;
          if (rel < 12) continue;
          const s = FOCAL / rel;
          dustG.fillStyle(0xffe8c8, Phaser.Math.Clamp(0.05 + 0.25 * s, 0, 0.5)).fillRect(cx + d.x * s, cy + d.y * s, Math.max(0.6, s), Math.max(0.6, s));
        }
        if (ms >= total || (this.song && !this.song.isPlaying && ms > 1000)) {
          this.events.off('update', upd);
          done();
        }
      };
      this.events.on('update', upd);
      // pod koniec piosenki ekran powoli gaśnie
      this.time.delayedCall(Math.max(0, total - 2500), () => this.cameras.main.fadeOut(2400, 0, 0, 0));
    });
    if (this.song) {
      this.song.stop();
      this.song.destroy();
      this.song = null;
    }
    objs.forEach((o) => o.c.destroy());
    dustG.destroy();
    black.destroy();
  }

  // ---------- koniec: jamnik w legowisku mówi coś poważnego, zasypia, mruczy swoje imię ----------
  async ending() {
    this.clearLayer();
    const cx = GAME_W / 2;
    const bed = this.add.graphics().setDepth(10);
    bed.fillStyle(0x3a2420, 1).fillEllipse(cx, 140, 74, 26);
    bed.fillStyle(0x7a3430, 1).fillEllipse(cx, 136, 70, 22);
    bed.fillStyle(0xa84a40, 1).fillEllipse(cx, 134, 54, 12);
    const dog = this.add.sprite(cx, 138, BROWNIE_KEY, 0).setOrigin(0.5, 1).setDepth(11);
    const lamp = this.add.graphics().setDepth(12).setBlendMode(Phaser.BlendModes.ADD);
    for (let r = 70; r > 0; r -= 8) lamp.fillStyle(0xffb24a, 0.025).fillCircle(cx, 128, r);
    this.cameras.main.resetFX();
    fadeIn(this, 1500);
    await this.wait(1600);

    // drugi i ostatni raz bez żartów
    await this.say(TX.piesPowaznie);
    await this.wait(600);

    // kładzie się i zasypia
    await this.tween({ targets: dog, scaleY: 0.85, duration: 700, ease: 'Sine.InOut' });
    this.tweens.add({ targets: dog, scaleY: 0.78, yoyo: true, repeat: -1, duration: 1500, ease: 'Sine.InOut' });
    this.tweens.add({ targets: lamp, alpha: 0.6, duration: 3000 });
    const zzz = this.time.addEvent({
      delay: 900,
      loop: true,
      callback: () => {
        const z = text(this, cx + 14, 120, 'z', { size: 6 + Math.floor(Math.random() * 3), color: COLORS.paperDark }).setDepth(20);
        this.tweens.add({ targets: z, x: z.x + 10, y: z.y - 24, alpha: 0, duration: 1800, onComplete: () => z.destroy() });
      },
    });
    await this.wait(1500);
    for (const line of TX.przezSen) {
      const t = text(this, cx, 98, line.replaceAll('{pies}', this.dogName), { size: 8, color: COLORS.paper }).setOrigin(0.5).setDepth(20).setAlpha(0);
      await this.tween({ targets: t, alpha: 1, duration: 600 });
      await this.wait(1800);
      await this.tween({ targets: t, alpha: 0, duration: 600 });
    }
    await this.wait(800);
    const end = text(this, cx, 186, TX.koniec, { size: 10, color: COLORS.warm }).setOrigin(0.5).setDepth(20).setAlpha(0);
    await this.tween({ targets: end, alpha: 1, duration: 1500 });
    await this.wait(2500);
    // tap: z powrotem do ekranu tytułowego (zapis zostaje na finale)
    await this.tapOnce();
    zzz.remove();
    goTo(this, 'Title', null, 1200);
  }

  // ---------- muzyka: pozytywka grająca „Cichą noc” (nuta po nucie, da się zatrzymać) ----------
  startMusic() {
    this.musicOn = true;
    let i = 0;
    const next = () => {
      if (!this.musicOn) return;
      const ctx = getCtx();
      const [n, d] = CICHA_NOC[i];
      if (ctx) {
        tone(FREQ[n], ctx.currentTime + 0.02, Math.min(d * EIGHTH, 1.4), { type: 'triangle', vol: 0.025 });
        tone(FREQ[n] * 2, ctx.currentTime + 0.02, 0.25, { type: 'sine', vol: 0.008 }); // „dzwoneczek” pozytywki
      }
      i = (i + 1) % CICHA_NOC.length;
      this.musicEv = this.time.delayedCall(d * EIGHTH * 1000 + (i === 0 ? 2500 : 0), next);
    };
    next();
  }

  stopMusic() {
    this.musicOn = false;
    this.musicEv?.remove();
    this.musicEv = null;
  }

  // ---------- pomocnicze ----------
  sparkles(x, y) {
    for (let i = 0; i < 14; i++) {
      const s = this.add.rectangle(x, y, 2, 2, i % 2 ? 0xffd27a : 0xffffff).setDepth(500);
      const a = Math.random() * Math.PI * 2;
      this.tweens.add({ targets: s, x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 20 - 8, alpha: 0, duration: 700, onComplete: () => s.destroy() });
    }
  }

  hint(str) {
    const h = this.keep(text(this, GAME_W / 2, 210, str, { size: 7, color: '#ffd27a', stroke: COLORS.ink }).setOrigin(0.5, 1).setDepth(460));
    this.tweens.add({ targets: h, alpha: 0.4, yoyo: true, repeat: -1, duration: 600 });
    return h;
  }

  tapOnce() {
    return new Promise((r) => this.time.delayedCall(250, () => this.input.once('pointerdown', r)));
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

  async say(lines) {
    for (const [who, line] of lines) {
      const name = who === '{pies}' ? this.dogName : who;
      await this.dialogue.say(name, line.replaceAll('{pies}', this.dogName));
    }
    this.dialogue.hide();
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
}
