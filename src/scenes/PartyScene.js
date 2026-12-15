import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS } from '../config.js';
import { setupCamera, text, goTo, fadeIn } from '../ui/base.js';
import Dialogue from '../ui/Dialogue.js';
import Actor from '../world/Actor.js';
import { BROWNIE_KEY } from '../gfx/brownie.js';
import { PARTY, TEKSTY } from '../content/teksty.js';
import * as State from '../state.js';

// Scena 1 — osiemnastka Mateusza (28.08.2026, wieczór, deszcz)
// Przebieg: wejście → Mateusz → jedzenie + fotka na ściance → siadanie przy stole
// → podchodzą typy → Brownie o mamie → wchodzi Jonasz → belgijka.
export default class PartyScene extends Phaser.Scene {
  constructor(key = 'Party') {
    super(key);
  }

  create() {
    setupCamera(this);
    State.save({ scene: 'Party' });
    this.dogName = State.get().dogName || 'Brownie';
    const room = this.cache.json.get('room-party');
    this.room = room;

    this.add.image(-room.offsetX, 0, 'room-party').setOrigin(0).setDepth(-100);
    this.drawWindowsRain(room);
    this.drawGarland();
    this.drawPartyDecor();
    this.drawLighting();

    this.world = {
      bounds: { x0: 8, y0: room.floorTop + 12, x1: GAME_W - 8, y1: room.floorBottom - 4 },
      solids: room.objects.filter((o) => o.solid),
    };
    this.things = {
      tables: room.objects.filter((o) => o.name === 'stol'),
      chairs: room.objects.filter((o) => o.name === 'krzeslo'),
      wall: room.objects.find((o) => o.name === 'scianka'),
    };

    // Tosia wchodzi wejściem z prawej strony
    this.tosia = new Actor(this, 'tosia_dress', 352, 124, { facing: 'left', world: this.world });
    this.npcs = {
      mateusz: new Actor(this, 'mateusz', 272, 104, { facing: 'left' }),
      typ1: new Actor(this, 'typ1', 178, 98, { facing: 'right' }),
      typ2: new Actor(this, 'typ2', 300, 160, { facing: 'right' }),
      mama: new Actor(this, 'mama', 72, 70, { facing: 'right' }),
      dj: new Actor(this, 'dj', 162, 47, { facing: 'right' }),
      gosc1: new Actor(this, 'gosc1', 140, 120, { facing: 'right' }),
      gosc4: new Actor(this, 'gosc4', 200, 132, { facing: 'left' }),
      gosc5: new Actor(this, 'gosc5', 228, 112, { facing: 'left' }),
      gosc2: new Actor(this, 'gosc2', 304, 128, { facing: 'right' }),
      gosc3: new Actor(this, 'gosc3', 322, 128, { facing: 'left' }),
    };
    this.homes = { typ1: [178, 98], typ2: [300, 160] };
    Object.values(this.npcs).forEach((a) => a.sprite.setDepth(a.y));
    this.tosia.sprite.setDepth(this.tosia.y);
    // impreza żyje: ludzie tańczą, DJ się buja, reszta gada
    ['gosc1', 'gosc4', 'gosc5', 'typ1'].forEach((k) => this.dance(this.npcs[k]));
    this.bob(this.npcs.dj, 0.8);
    ['gosc2', 'gosc3', 'typ2', 'mama', 'mateusz'].forEach((k) => this.bob(this.npcs[k], 0.4));
    this.npcs.typ2.face('right');

    this.dog = this.add.sprite(368, 126, BROWNIE_KEY, 0).setOrigin(0.5, 1).setFlipX(true);

    this.dialogue = new Dialogue(this);
    this.dialogue.portraits = { Tosia: 'tosia_dress', Jonasz: 'jonasz', Mateusz: 'mateusz', Typ: 'typ1', 'Drugi typ': 'typ2', DJ: 'dj' };
    this.hint = this.makeHint();
    this.step = 'intro';
    this.tasks = { food: false, photo: false };
    this.busy = true;

    this.input.on('pointerdown', (p) => this.onTap(p));
    this.events.on('update', this.followDog, this);

    fadeIn(this, 900);
    this.run();
  }

  // ---------- fabuła ----------
  async run() {
    await this.titleCard(PARTY.card);
    await this.say(PARTY.intro);
    this.step = 'greet';
    this.setHint(PARTY.hintGreet);
    this.busy = false;
  }

  async onNpc(name) {
    const npc = this.npcs[name];
    this.busy = true;
    await this.approach(npc);
    const wasDancing = !!npc.danceTimer;
    if (wasDancing) this.stopDance(npc);
    npc.faceTowards(this.tosia);
    this.tosia.faceTowards(npc);

    if (this.step === 'greet' && name === 'mateusz') {
      await this.say(PARTY.mateusz);
      this.step = 'tasks';
      this.updateTaskHint();
    } else {
      this.dialogue.portraits['Gość'] = name;
      await this.say(PARTY.flavor[name] || []);
    }
    if (wasDancing) this.dance(npc);
    this.busy = false;
  }

  async onTable(table, x, y) {
    this.busy = true;
    // podejdź do stołu od strony sali
    const spot = table.w < table.h ? [66, Phaser.Math.Clamp(y, 84, 186)] : [Phaser.Math.Clamp(x, 128, 216), 154];
    await this.tosia.walkTo(...spot);
    this.tosia.face(table.w < table.h ? 'left' : 'right');
    if (this.step === 'tasks' && !this.tasks.food) {
      await this.say(PARTY.food);
      this.tasks.food = true;
      this.afterTask();
    } else {
      await this.say(PARTY.foodAgain);
      this.busy = false;
    }
  }

  async onPhotoWall() {
    this.busy = true;
    await this.tosia.walkTo(274, 100);
    this.tosia.face('right');
    if (this.step !== 'tasks' || this.tasks.photo) {
      await this.say(PARTY.photoAgain);
      this.busy = false;
      return;
    }
    await this.say(PARTY.photo);
    await this.photoFlash();
    await this.say(PARTY.photoAfter);
    this.tasks.photo = true;
    this.afterTask();
  }

  afterTask() {
    if (this.tasks.food && this.tasks.photo) {
      this.step = 'sit';
      this.setHint(PARTY.hintSit);
    } else this.updateTaskHint();
    this.busy = false;
  }

  updateTaskHint() {
    const f = this.tasks.food ? '✓ jedzenie' : 'Zjedz coś';
    const p = this.tasks.photo ? '✓ fotka' : 'Zrób fotkę na ściance';
    this.setHint(`${f} · ${p}`);
  }

  async onChair(chair) {
    this.busy = true;
    this.setHint('');
    const left = chair.x < 100; // krzesła przy długim stole
    const stand = left ? [chair.x + 24, chair.y + 10] : [chair.x + 8, 154];
    const seat = left ? [chair.x + 8, chair.y + 9] : [chair.x + 8, chair.y + 9];
    this.standSpot = stand;
    await this.tosia.walkTo(...stand);
    this.tosia.world = null;
    await new Promise((r) => this.tweens.add({ targets: this.tosia.sprite, x: seat[0], y: seat[1], duration: 250, onComplete: r }));
    this.tosia.face(left ? 'left' : 'right');
    this.tosia.sprite.setDepth(seat[1] + 2);
    this.seatedLeft = left;
    await this.say(PARTY.sit);
    await this.wait(1500);
    await this.flirtAttempts();
  }

  async flirtAttempts() {
    this.step = 'typy';
    for (const name of ['typ1', 'typ2']) {
      const typ = this.npcs[name];
      this.stopDance(typ);
      this.stopBob(typ);
      await typ.walkTo(...this.besideTosia());
      typ.faceTowards(this.tosia);
      await this.say(PARTY[name]);
      typ.walkTo(...this.homes[name]).then(() => (name === 'typ1' ? this.dance(typ) : this.bob(typ, 0.4)));
      await this.wait(2200);
    }
    await this.say(PARTY.mama);
    await this.wait(600);
    await this.jonaszEnters();
  }

  besideTosia() {
    return this.seatedLeft ? [this.tosia.x + 24, this.tosia.y + 1] : [this.tosia.x + 18, this.tosia.y - 18];
  }

  async jonaszEnters() {
    this.step = 'jonasz';
    this.jonasz = new Actor(this, 'jonasz', GAME_W + 24, 124, { facing: 'left' });
    await this.jonasz.walkTo(356, 124);
    await this.say(PARTY.jonaszEnters);
    await this.jonasz.walkTo(...this.besideTosia());
    this.jonasz.faceTowards(this.tosia);
    await this.wait(500);
    // wyciąga rękę: mały „podskok”
    await new Promise((r) => this.tweens.add({ targets: this.jonasz.sprite, y: '-=2', yoyo: true, duration: 160, onComplete: r }));
    await this.wait(400);
    await this.say(PARTY.jonaszHand);
    await this.dialogue.choose('Jonasz', PARTY.askDance, PARTY.answers);
    this.dialogue.hide();
    // Tosia wstaje
    await new Promise((r) => this.tweens.add({ targets: this.tosia.sprite, x: this.standSpot[0], y: this.standSpot[1], duration: 250, onComplete: r }));
    this.tosia.faceTowards(this.jonasz);
    State.save({ scene: 'Belgijka' });
    goTo(this, 'Belgijka', null, 900);
  }

  // ---------- sterowanie ----------
  onTap(p) {
    if (this.busy) return;
    const x = p.worldX;
    const y = p.worldY;
    for (const [name, npc] of Object.entries(this.npcs)) {
      if (npc.sprite.getBounds().contains(x, y)) return this.onNpc(name);
    }
    const hit = (o, pad = 3) => x > o.x - pad && x < o.x + o.w + pad && y > o.y - pad && y < o.y + o.h + pad;
    if (this.step !== 'greet') {
      const t = this.things.tables.find((o) => hit(o));
      if (t) return this.onTable(t, x, y);
      if (hit(this.things.wall, 0) || (x > 242 && x < 306 && y > 52 && y < 88)) return this.onPhotoWall();
    }
    if (this.step === 'sit') {
      const c = this.things.chairs.find((o) => hit({ ...o, y: o.y - 6, h: o.h + 6 }, 2));
      if (c) return this.onChair(c);
    }
    this.tapMarker(x, y);
    this.tosia.walkTo(x, Math.max(y, this.world.bounds.y0));
  }

  approach(npc) {
    const side = this.tosia.x < npc.x ? -18 : 18;
    return this.tosia.walkTo(npc.x + side, Math.max(npc.y + 1, this.world.bounds.y0));
  }

  followDog(_t, dt) {
    if (!this.tosia) return;
    const t = this.tosia;
    const behind = t.facing === 'right' ? -16 : 16;
    const tx = t.x + behind;
    const ty = t.y + 2;
    const dx = tx - this.dog.x;
    const dy = ty - this.dog.y;
    const d = Math.hypot(dx, dy);
    if (d > 2) {
      const k = Math.min(1, (dt / 1000) * 5);
      this.dog.x += dx * k;
      this.dog.y += dy * k;
      if (!this.dog.anims.isPlaying) this.dog.play('brownie-walk');
      if (Math.abs(dx) > 1) this.dog.setFlipX(dx < 0);
    } else if (this.dog.anims.isPlaying) {
      this.dog.stop().setFrame(0);
    }
    this.dog.setDepth(this.dog.y - 1);
  }

  // ---------- życie imprezy ----------
  dance(actor) {
    if (actor.danceTimer) return;
    let dir = 'right';
    actor.sprite.play(`${actor.key}-${dir}`).anims.timeScale = 0.6;
    actor.danceTimer = this.time.addEvent({
      delay: 1200 + Math.random() * 800,
      loop: true,
      callback: () => {
        dir = dir === 'right' ? 'left' : 'right';
        actor.facing = dir;
        actor.sprite.play(`${actor.key}-${dir}`).anims.timeScale = 0.6;
      },
    });
    actor.baseY = actor.sprite.y;
    actor.danceTween = this.tweens.add({ targets: actor.sprite, y: actor.baseY - 2, yoyo: true, repeat: -1, duration: 260, ease: 'Sine.InOut' });
  }

  stopDance(actor) {
    if (!actor.danceTimer) return;
    actor.danceTimer.remove();
    actor.danceTimer = null;
    actor.danceTween.stop();
    actor.sprite.y = actor.baseY;
    actor.face(actor.facing);
  }

  bob(actor, strength = 0.5) {
    actor.bobY = actor.sprite.y;
    actor.bobTween = this.tweens.add({
      targets: actor.sprite,
      y: actor.bobY - strength * 2,
      yoyo: true,
      repeat: -1,
      duration: 500 + Math.random() * 300,
      ease: 'Sine.InOut',
      delay: Math.random() * 500,
    });
  }

  stopBob(actor) {
    if (!actor.bobTween) return;
    actor.bobTween.stop();
    actor.bobTween = null;
    actor.sprite.y = actor.bobY;
  }

  // ---------- fotka na ściance ----------
  async photoFlash() {
    const flash = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0xffffff, 0).setDepth(600);
    await new Promise((r) => this.tweens.add({ targets: flash, alpha: 0.9, duration: 80, yoyo: true, onComplete: r }));
    flash.destroy();
    // polaroid: Tosia i jamnik na tle czarno-złotej ścianki
    const c = this.add.container(GAME_W / 2, GAME_H / 2).setDepth(610).setScale(0.6).setAlpha(0);
    const g = this.add.graphics();
    g.fillStyle(0x3a2a2a, 1).fillRect(-46, -58, 92, 112);
    g.fillStyle(0xf4e9d8, 1).fillRect(-44, -56, 88, 108);
    g.fillStyle(0x1e1a20, 1).fillRect(-38, -50, 76, 74);
    for (let i = 0; i < 40; i++) g.fillStyle(i % 3 ? 0xe2b65c : 0xfff0b4, 1).fillRect(-36 + ((i * 37) % 72), -48 + ((i * 23) % 70), 1, 1);
    const n18 = text(this, 0, -36, '18', { size: 12, color: '#e2b65c' }).setOrigin(0.5);
    const t = this.add.sprite(-6, 22, 'tosia_dress', 8).setOrigin(0.5, 27 / 32).setScale(2);
    const d = this.add.sprite(16, 24, BROWNIE_KEY, 0).setOrigin(0.5, 1).setFlipX(true);
    const cap = text(this, 0, 36, PARTY.photoCaption, { size: 6, color: COLORS.ink }).setOrigin(0.5);
    c.add([g, n18, t, d, cap]);
    await new Promise((r) => this.tweens.add({ targets: c, alpha: 1, scale: 1, angle: -3, duration: 450, ease: 'Back.Out', onComplete: r }));
    await new Promise((r) => this.time.delayedCall(300, () => this.input.once('pointerdown', r)));
    await new Promise((r) => this.tweens.add({ targets: c, alpha: 0, scale: 0.8, duration: 250, onComplete: r }));
    c.destroy();
  }

  // ---------- pomocnicze ----------
  async say(lines) {
    // okno dialogowe na górze, gdy postacie stoją w dolnej części sali
    this.dialogue.setTop(this.tosia.y > 128);
    for (const [who, line] of lines) {
      const name = who === '{pies}' ? this.dogName : who;
      await this.dialogue.say(name, line.replaceAll('{pies}', this.dogName));
    }
    this.dialogue.hide();
  }

  wait(ms) {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  async titleCard([l1, l2]) {
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W * 3, GAME_H, 0x2a1418, 0.85).setDepth(500);
    const a = text(this, GAME_W / 2, GAME_H / 2 - 8, l1, { size: 14, color: COLORS.paper }).setOrigin(0.5).setDepth(501);
    const b = text(this, GAME_W / 2, GAME_H / 2 + 10, l2, { size: 9, color: COLORS.warm }).setOrigin(0.5).setDepth(501);
    [bg, a, b].forEach((o) => o.setAlpha(0));
    await new Promise((r) => this.tweens.add({ targets: [bg, a, b], alpha: 1, duration: 600, onComplete: r }));
    await this.wait(1600);
    await new Promise((r) => this.tweens.add({ targets: [bg, a, b], alpha: 0, duration: 700, onComplete: r }));
    [bg, a, b].forEach((o) => o.destroy());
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

  tapMarker(x, y) {
    const c = this.add.circle(x, y, 4, 0xf4e9d8, 0).setStrokeStyle(1, 0xf4e9d8, 0.8).setDepth(240);
    this.tweens.add({ targets: c, scale: 0.3, alpha: 0, duration: 350, onComplete: () => c.destroy() });
  }

  drawWindowsRain(room) {
    const wins = room.objects.filter((o) => o.name.startsWith('okno'));
    const g = this.add.graphics().setDepth(226);
    const drops = [];
    wins.forEach((w) => {
      const r = { x: w.x + 1, y: w.y, w: w.w - 2, h: w.h };
      for (let i = 0; i < 4; i++) drops.push({ r, x: r.x + Math.random() * r.w, y: r.y + Math.random() * r.h, s: 50 + Math.random() * 40 });
    });
    this.events.on('update', (_t, dt) => {
      g.clear();
      g.lineStyle(1, 0xc9d6e8, 0.7);
      drops.forEach((d) => {
        d.y += (d.s * dt) / 1000;
        if (d.y > d.r.y + d.r.h) {
          d.y = d.r.y;
          d.x = d.r.x + Math.random() * d.r.w;
        }
        g.lineBetween(d.x, d.y, d.x, Math.min(d.y + 3, d.r.y + d.r.h));
      });
    });
  }

  drawGarland() {
    const colors = [0xffd27a, 0xffe9b0, 0xe2b65c];
    const g = this.add.graphics().setDepth(-80);
    const pts = [];
    for (let x = 2; x <= GAME_W - 2; x += 3) {
      const seg = (x % 96) / 96;
      pts.push({ x, y: 10 + Math.sin(seg * Math.PI) * 6 });
    }
    g.lineStyle(1, 0x3a2a2a, 1);
    for (let i = 1; i < pts.length; i++) g.lineBetween(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
    pts.forEach((p, i) => {
      if (i % 4) return;
      const c = colors[(i / 4) % colors.length];
      const bulb = this.add.circle(p.x, p.y + 2, 1.5, c).setDepth(236);
      const glow = this.add.circle(p.x, p.y + 2, 5, c, 0.22).setDepth(235).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: [bulb, glow], alpha: 0.35, yoyo: true, repeat: -1, duration: 700 + Math.random() * 900, delay: Math.random() * 1000 });
    });
  }

  drawPartyDecor() {
    // czarno-złote chorągiewki nad DJ-em
    const flags = this.add.graphics().setDepth(-85);
    for (let i = 0; i < 10; i++) {
      const x = 106 + i * 11;
      flags.fillStyle(i % 2 ? 0x1e1a20 : 0xe2b65c, 1).fillTriangle(x, 26, x + 9, 26, x + 4.5, 34);
    }
    flags.lineStyle(1, 0x3a2a2a, 1).lineBetween(104, 26, 218, 26);
    // złote 18 na ściance do zdjęć
    text(this, 274, 66, '18', { size: 16, color: '#e2b65c', stroke: '#1e1a20' }).setOrigin(0.5).setDepth(-84);
    // balony czarne i złote
    [[240, 50, 0xe2b65c], [246, 44, 0x1e1a20], [306, 48, 0xe2b65c], [300, 42, 0x1e1a20], [84, 30, 0xe2b65c], [244, 30, 0x1e1a20]].forEach(([x, y, c], i) => {
      const s = this.add.graphics().setDepth(60);
      s.lineStyle(1, 0x8a6a40, 0.9).lineBetween(x, y + 6, x + (i % 2 ? -2 : 2), y + 22);
      const b = this.add.ellipse(x, y, 10, 12, c).setStrokeStyle(1, 0x3a2a2a).setDepth(61);
      const shine = this.add.circle(x - 2, y - 3, 1, 0xffffff, 0.7).setDepth(62);
      this.tweens.add({ targets: [b, shine], y: '-=2', yoyo: true, repeat: -1, duration: 1400 + i * 260, ease: 'Sine.InOut' });
    });
  }

  // Ciemno, jak na imprezie: przyciemnienie + kolorowe światła od DJ-a
  drawLighting() {
    this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x0e0610, 0.55).setDepth(220);
    if (!this.textures.exists('glow')) {
      const tex = this.textures.createCanvas('glow', 64, 64);
      const ctx = tex.getContext();
      const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.4, 'rgba(255,255,255,0.45)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, 64, 64);
      tex.refresh();
      tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    const glow = (x, y, r, c, a) =>
      this.add.image(x, y, 'glow').setTint(c).setScale(r / 32).setAlpha(a).setDepth(230).setBlendMode(Phaser.BlendModes.ADD);
    glow(162, 54, 50, 0xffc86b, 0.45); // DJ
    glow(358, 124, 34, 0xffd9a0, 0.4); // światło z korytarza przy wejściu
    [0xe2b65c, 0xd46ac8, 0x5fb8c8].forEach((c, i) => {
      const s = glow(150 + i * 40, 120, 38, c, 0.35);
      const move = () =>
        this.tweens.add({
          targets: s,
          x: 90 + Math.random() * 200,
          y: 80 + Math.random() * 90,
          duration: 1800 + Math.random() * 1600,
          ease: 'Sine.InOut',
          onComplete: move,
        });
      move();
    });
  }
}
