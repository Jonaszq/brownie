import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS } from '../config.js';
import { setupCamera, text, goTo, fadeIn } from '../ui/base.js';
import Dialogue from '../ui/Dialogue.js';
import { textureFromRows } from '../gfx/pixels.js';
import { grass, tree, stump, road, speckleRoad, rng, CAR_ROWS, CAR_PAL } from '../gfx/nature.js';
import { TEKSTY } from '../content/teksty.js';
import * as State from '../state.js';

// Scena 3a — szare Megane na leśnych drogach. Tosia wybiera kierunek na rozwidleniu,
// Jonasz jest pewny, a i tak trzy razy wracają do tego samego pieńka.

const TX = TEKSTY.droga;
const W = 640; // tło szersze niż ekran
const OX = (W - GAME_W) / 2;
const ROAD = { x: 178, w: 28, y: 82, h: 28 }; // pionowa i pozioma droga (współrzędne gry)
const STOP = { x: 192, y: 150 };

export default class DriveScene extends Phaser.Scene {
  constructor() {
    super('Droga');
  }

  create() {
    setupCamera(this);
    State.save({ scene: 'Droga' });
    this.dogName = State.get().dogName || 'Brownie';
    this.makeForest();
    this.add.image(-OX, 0, 'forest-junction').setOrigin(0).setDepth(-10);
    if (!this.textures.exists('car')) textureFromRows(this, 'car', CAR_ROWS, CAR_PAL);
    this.car = this.add.image(STOP.x, GAME_H + 40, 'car').setScale(2).setDepth(10);
    this.carShadow = this.add.ellipse(0, 0, 30, 36, 0x1e2a14, 0.3).setDepth(9);
    this.events.on('update', () => this.carShadow.setPosition(this.car.x + 3, this.car.y + 4).setAngle(this.car.angle));
    // korony drzew nad drogą (żeby auto wjeżdżało „pod” liście)
    this.add.image(-OX, 0, 'forest-canopy').setOrigin(0).setDepth(20);

    this.dialogue = new Dialogue(this);
    this.dialogue.portraits = { Jonasz: 'jonasz', Tosia: 'tosia' };
    this.dialogue.setTop(true);
    fadeIn(this, 700);
    this.run();
  }

  async run() {
    await this.titleCard(TX.card);
    for (let i = 0; i < 3; i++) {
      this.car.setPosition(STOP.x, GAME_H + 40).setAngle(0);
      if (i > 0) fadeIn(this, 500);
      await this.drive([[STOP.x, STOP.y]], 1400);
      if (i === 0) await this.say(TX.intro);
      await this.say(TX.pieniek[i]);
      const dir = await this.dialogue.choose(this.dogName, TX.pytanie, TX.kierunki);
      this.dialogue.hide();
      await this.say(TX.jonaszPewny[i]);
      await this.leave(dir);
      await this.fadeOut(500);
    }
    State.save({ scene: 'Jezioro' });
    goTo(this, 'Jezioro', null, 10);
  }

  // jedzie po punktach, obracając się w stronę jazdy
  async drive(points, ms) {
    for (const [x, y] of points) {
      const ang = Phaser.Math.RadToDeg(Math.atan2(y - this.car.y, x - this.car.x)) + 90;
      await new Promise((r) => this.tweens.add({ targets: this.car, angle: ang, duration: 200, onComplete: r }));
      const d = Math.hypot(x - this.car.x, y - this.car.y);
      await new Promise((r) => this.tweens.add({ targets: this.car, x, y, duration: Math.max(300, (d / 110) * 1000), ease: 'Sine.InOut', onComplete: r }));
    }
    void ms;
  }

  leave(dir) {
    const cy = ROAD.y + ROAD.h / 2;
    if (dir === 0) return this.drive([[STOP.x, cy], [-80, cy]]);
    if (dir === 2) return this.drive([[STOP.x, cy], [GAME_W + 80, cy]]);
    return this.drive([[STOP.x, -50]]);
  }

  fadeOut(ms) {
    return new Promise((r) => {
      this.cameras.main.fadeOut(ms, 42, 20, 24);
      this.cameras.main.once('camerafadeoutcomplete', r);
    });
  }

  makeForest() {
    if (this.textures.exists('forest-junction')) return;
    const H = GAME_H;
    const bg = this.textures.createCanvas('forest-junction', W, H);
    const top = this.textures.createCanvas('forest-canopy', W, H);
    const ctx = bg.getContext();
    const ctop = top.getContext();
    grass(ctx, 0, 0, W, H, 11);
    // drogi
    road(ctx, OX + ROAD.x, 0, ROAD.w, H);
    road(ctx, 0, ROAD.y, W, ROAD.h);
    speckleRoad(ctx, OX + ROAD.x, 0, ROAD.w, H, 4);
    speckleRoad(ctx, 0, ROAD.y, W, ROAD.h, 5);
    // koleiny
    for (let y = 0; y < H; y += 3) {
      ctx.fillStyle = '#a07c4c';
      ctx.fillRect(OX + ROAD.x + 7, y, 2, 2);
      ctx.fillRect(OX + ROAD.x + ROAD.w - 9, y, 2, 2);
    }
    stump(ctx, OX + 224, 132);
    // las — gęsto, ale nie na drodze
    const r = rng(21);
    const onRoad = (x, y, m) => (x > OX + ROAD.x - m && x < OX + ROAD.x + ROAD.w + m) || (y > ROAD.y - m && y < ROAD.y + ROAD.h + m) || Math.hypot(x - (OX + 224), y - 132) < 12;
    const trees = [];
    for (let i = 0; i < 260; i++) {
      const x = r() * W;
      const y = r() * (H + 20) - 10;
      const rad = 7 + Math.floor(r() * 7);
      if (onRoad(x, y, rad - 2)) continue;
      trees.push([x, y, rad, Math.floor(r() * 1000), r() < 0.4]);
    }
    trees.sort((a, b) => a[1] - b[1]).forEach(([x, y, rad, s, pine]) => tree(ctx, Math.round(x), Math.round(y), rad, s, pine));
    // kilka gałęzi zwisa nad drogą (warstwa nad autem)
    [[OX + ROAD.x - 4, 40], [OX + ROAD.x + ROAD.w + 3, 170], [OX + 120, ROAD.y - 2], [OX + 300, ROAD.y + ROAD.h + 2]].forEach(([x, y], i) => tree(ctop, x, y, 9, 300 + i, i % 2 === 0));
    bg.refresh();
    top.refresh();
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
    await new Promise((r) => this.time.delayedCall(1800, r));
    await new Promise((r) => this.tweens.add({ targets: [bg, a, b], alpha: 0, duration: 700, onComplete: r }));
    [bg, a, b].forEach((o) => o.destroy());
  }
}
