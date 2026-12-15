import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS } from '../config.js';
import { setupCamera, text, goTo, fadeIn } from '../ui/base.js';
import Dialogue from '../ui/Dialogue.js';
import Actor from '../world/Actor.js';
import { BROWNIE_KEY } from '../gfx/brownie.js';
import { BELGIJKA, TEKSTY } from '../content/teksty.js';
import { clap } from '../audio.js';
import * as State from '../state.js';
import PartyScene from './PartyScene.js';

// Mini-gra: belgijka. Rytm: tapnij, kiedy złote kółko dojdzie do serduszka.
// Nie da się przegrać — błędy wyglądają tylko śmiesznie. Jonasz tańczy bezbłędnie.
// Dziedziczy z PartyScene wystrój sali (światła, girlanda, deszcz) i pomocnicze metody.

// Utwory (public/assets/music). Tempo i pierwsze uderzenie zmierzone z nagrań.
const SONGS = {
  belgijka: { key: 'm-belgijka', file: 'belgijka.mp3', bpm: 133.98, first: 0.43 },
  tygrysica: { key: 'm-tygrysica', file: 'tygrysica.mp3', bpm: 91, first: 0 },
  kryzysowa: { key: 'm-kryzysowa', file: 'Kryzysowa narzeczona.mp3', bpm: 77.5, first: 0 },
};
const BPM = SONGS.belgijka.bpm;
const BEAT = 60 / BPM;
const HIT_X = 64;
const LANE_Y = 192;
const SPEED = 110; // px/s
const WINDOW = 0.16; // tolerancja trafienia w sekundach

export default class BelgijkaScene extends PartyScene {
  constructor() {
    super('Belgijka');
  }

  preload() {
    Object.values(SONGS).forEach((m) => {
      if (!this.cache.audio.exists(m.key)) this.load.audio(m.key, `assets/music/${encodeURIComponent(m.file)}`);
    });
  }

  create() {
    setupCamera(this);
    State.save({ scene: 'Belgijka' });
    this.dogName = State.get().dogName || 'Brownie';
    const room = this.cache.json.get('room-party');
    this.add.image(-room.offsetX, 0, 'room-party').setOrigin(0).setDepth(-100);
    this.drawWindowsRain(room);
    this.drawGarland();
    this.drawPartyDecor();
    this.drawLighting();

    // para na środku parkietu, wokół inni tańczą
    this.tosia = new Actor(this, 'tosia_dress', 180, 118, { facing: 'right' });
    this.jonasz = new Actor(this, 'jonasz', 204, 118, { facing: 'left' });
    this.npcs = {
      gosc1: new Actor(this, 'gosc1', 120, 96),
      gosc4: new Actor(this, 'gosc4', 140, 96, { facing: 'left' }),
      gosc5: new Actor(this, 'gosc5', 236, 140),
      typ1: new Actor(this, 'typ1', 256, 140, { facing: 'left' }),
      gosc2: new Actor(this, 'gosc2', 116, 146),
      gosc3: new Actor(this, 'gosc3', 136, 146, { facing: 'left' }),
      mateusz: new Actor(this, 'mateusz', 252, 92, { facing: 'left' }),
      typ2: new Actor(this, 'typ2', 318, 158, { facing: 'left' }),
      mama: new Actor(this, 'mama', 316, 104, { facing: 'left' }),
      dj: new Actor(this, 'dj', 162, 47),
    };
    Object.values(this.npcs).forEach((a) => a.sprite.setDepth(a.y));
    [this.tosia, this.jonasz].forEach((a) => a.sprite.setDepth(a.y));
    ['gosc1', 'gosc4', 'gosc5', 'typ1', 'gosc2', 'gosc3', 'mateusz'].forEach((k) => this.dance(this.npcs[k]));
    this.bob(this.npcs.dj, 0.8);
    this.bob(this.npcs.mama, 0.4);
    this.bob(this.npcs.typ2, 0.4);
    this.dog = this.add.sprite(170, 140, BROWNIE_KEY, 0).setOrigin(0.5, 1).setDepth(140);

    this.dialogue = new Dialogue(this);
    this.dialogue.portraits = { Tosia: 'tosia_dress', Jonasz: 'jonasz', Mama: 'mama' };
    this.tosia.facing = 'right';
    this.events.on('update', this.tick, this);
    fadeIn(this, 700);
    this.run();
  }

  async run() {
    await this.titleCard(BELGIJKA.card);
    await this.say(BELGIJKA.tutorial);
    const result = await this.playRound();
    await this.showResult(result);
    await this.say(BELGIJKA.after1);

    // kolejne zaproszenia: 2 i 3 jako szybkie przebitki, czwarte — „Za dużo.”
    for (let i = 0; i < 2; i++) {
      await this.dialogue.choose('Jonasz', BELGIJKA.ask[i], BELGIJKA.yes[i]);
      this.dialogue.hide();
      await this.montage(BELGIJKA.montage[i], i);
    }
    await this.dialogue.choose('Jonasz', BELGIJKA.ask[2], BELGIJKA.no);
    this.dialogue.hide();
    await this.rejected();
  }

  // ---------- runda rytmiczna ----------
  // Runda grana do prawdziwej belgijki: nuta co 2 uderzenia, przez cały utwór.
  playRound() {
    return new Promise((resolve) => {
      const song = SONGS.belgijka;
      this.music = this.sound.add(song.key);
      const length = this.music.totalDuration || 37;
      const notes = [];
      let k = 0;
      for (let t = song.first + 4 * BEAT; t < length - 1.2; t += 2 * BEAT, k++) {
        if (k % 8 === 7) continue; // oddech
        const kind = k % 8 === 6 ? 'obrot' : k % 4 === 1 ? 'klask' : 'krok';
        notes.push({ t, kind, hit: false, done: false });
      }
      this.round = { notes, hits: 0, total: notes.length, jcombo: 0, end: length - 0.3, resolve, mid: false, t0: performance.now() / 1000 };
      this.buildLane();
      this.coupleDance(this.tosia, 'right');
      this.coupleDance(this.jonasz, 'left');
      this.music.play();
      this.input.on('pointerdown', this.judgeTap, this);
    });
  }

  now() {
    return performance.now() / 1000;
  }

  // czas utworu: z odtwarzacza (zsynchronizowany z dźwiękiem), a gdy audio nie działa — z zegara
  songTime() {
    const m = this.music;
    if (m && m.isPlaying && typeof m.seek === 'number' && m.seek > 0) return m.seek;
    return this.now() - this.round.t0;
  }

  buildLane() {
    const g = this.add.graphics().setDepth(460);
    g.fillStyle(0x1e1a20, 0.8).fillRoundedRect(24, LANE_Y - 12, 336, 24, 6);
    g.lineStyle(1, 0xe2b65c, 0.7).strokeRoundedRect(24, LANE_Y - 12, 336, 24, 6);
    const heart = text(this, HIT_X, LANE_Y, '♥', { size: 14, color: '#e88a7a' }).setOrigin(0.5).setDepth(462);
    const ring = this.add.circle(HIT_X, LANE_Y, 9).setStrokeStyle(1, 0xf4e9d8, 0.9).setDepth(461);
    const tScore = text(this, 30, 6, `${BELGIJKA.wynikTosia}: 0`, { size: 8, color: COLORS.paper, stroke: COLORS.ink }).setDepth(462);
    const jScore = text(this, GAME_W - 30, 6, `${BELGIJKA.jonaszPasek}0`, { size: 8, color: '#8fb4e0', stroke: COLORS.ink }).setOrigin(1, 0).setDepth(462);
    this.lane = { g, heart, ring, tScore, jScore, sprites: [] };
    this.round.notes.forEach((n) => {
      const c = this.add.circle(-50, LANE_Y, 6, 0xe2b65c).setStrokeStyle(1, 0x3a2a2a).setDepth(463);
      const lbl = n.kind === 'krok' ? null : text(this, -50, LANE_Y - 15, n.kind === 'klask' ? 'klask!' : 'obrót!', { size: 6, color: COLORS.paper }).setOrigin(0.5).setDepth(463);
      n.c = c;
      n.lbl = lbl;
    });
  }

  tick() {
    const r = this.round;
    if (!r || r.finished) return;
    const t = this.songTime();
    for (const n of r.notes) {
      if (n.done) continue;
      const x = HIT_X + (n.t - t) * SPEED;
      const vis = x > 28 && x < 356; // tylko w pasku
      n.c.setX(x).setVisible(vis);
      if (n.lbl) n.lbl.setX(x).setVisible(vis);
      // Jonasz zawsze trafia
      if (!n.jdone && t >= n.t) {
        n.jdone = true;
        r.jcombo++;
        this.lane.jScore.setText(`${BELGIJKA.jonaszPasek}${r.jcombo}`);
        this.hop(this.jonasz.sprite);
        if (n.kind === 'obrot') this.spin(this.jonasz);
      }
      if (t - n.t > WINDOW) {
        n.done = true;
        this.miss(n);
      }
    }
    if (!r.mid && t > r.end / 2) {
      r.mid = true;
      this.bubble(BELGIJKA.midComment[1].replaceAll('{pies}', this.dogName));
    }
    if (t > r.end) this.finishRound();
  }

  judgeTap() {
    const r = this.round;
    if (!r || r.finished) return;
    const t = this.songTime();
    const n = r.notes.find((x) => !x.done && Math.abs(x.t - t) <= WINDOW);
    this.tweens.add({ targets: this.lane.ring, scale: 1.4, alpha: 0.3, duration: 90, yoyo: true });
    if (!n) return;
    n.done = true;
    n.hit = true;
    r.hits++;
    this.lane.tScore.setText(`${BELGIJKA.wynikTosia}: ${r.hits}`);
    n.c.setVisible(false);
    n.lbl?.setVisible(false);
    this.popup(Phaser.Utils.Array.GetRandom(BELGIJKA.hits), '#ffd27a');
    this.sparkle(HIT_X, LANE_Y);
    this.hop(this.tosia.sprite);
    if (n.kind === 'klask') {
      clap(this.now());
      this.sparkle(192, 104);
    }
    if (n.kind === 'obrot') this.spin(this.tosia);
  }

  miss(n) {
    n.c.setFillStyle(0x6a5a5a);
    this.tweens.add({ targets: [n.c, n.lbl].filter(Boolean), alpha: 0, duration: 300 });
    this.popup(Phaser.Utils.Array.GetRandom(BELGIJKA.misses), '#c9b8c8');
    // Tosia się chwieje
    this.tweens.add({ targets: this.tosia.sprite, angle: { from: -10, to: 0 }, duration: 300, ease: 'Back.Out' });
  }

  finishRound() {
    const r = this.round;
    r.finished = true;
    this.input.off('pointerdown', this.judgeTap, this);
    this.stopCoupleDance(this.tosia);
    this.stopCoupleDance(this.jonasz);
    this.music?.stop();
    const l = this.lane;
    this.tweens.add({ targets: [l.g, l.heart, l.ring, ...r.notes.flatMap((n) => [n.c, n.lbl]).filter(Boolean)], alpha: 0, duration: 400 });
    this.time.delayedCall(500, () => r.resolve({ hits: r.hits, total: r.total }));
  }

  async showResult({ hits, total }) {
    const c = this.add.container(GAME_W / 2, 80).setDepth(600).setAlpha(0);
    const g = this.add.graphics();
    g.fillStyle(0x3a2a2a, 1).fillRect(-92, -26, 184, 52);
    g.fillStyle(0xf4e9d8, 1).fillRect(-90, -24, 180, 48);
    const a = text(this, 0, -12, `${BELGIJKA.wynikTosia}: ${hits}/${total}`, { size: 10, color: COLORS.ink }).setOrigin(0.5);
    const b = text(this, 0, 8, `${BELGIJKA.wynikJonasz}: ${total}/${total} ${BELGIJKA.noJasne}`, { size: 10, color: '#3d5f9a' }).setOrigin(0.5);
    c.add([g, a, b]);
    await new Promise((r) => this.tweens.add({ targets: c, alpha: 1, duration: 300, onComplete: r }));
    await new Promise((r) => this.time.delayedCall(400, () => this.input.once('pointerdown', r)));
    c.destroy();
    this.lane.tScore.destroy();
    this.lane.jScore.destroy();
  }

  // ---------- kolejne tańce i odmowa ----------
  // Kolejne tańce: cały utwór (ok. 10 s). Para tańczy, światła pulsują w rytm,
  // co 4 uderzenia obrót, lecą serduszka (i konfetti przy drugim), Brownie skacze.
  async montage(title, variant = 0) {
    const song = variant === 0 ? SONGS.tygrysica : SONGS.kryzysowa;
    const beat = 60 / song.bpm;
    const t = text(this, GAME_W / 2, 30, title, { size: 12, color: '#ffd27a', stroke: COLORS.ink }).setOrigin(0.5).setDepth(600).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 400 });
    this.coupleDance(this.tosia, 'right');
    this.coupleDance(this.jonasz, 'left');
    const music = this.sound.add(song.key);
    const length = music.totalDuration || 10;
    music.play();
    let n = 0;
    const pulse = this.add
      .rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, variant === 0 ? 0xffb24a : 0xd46ac8, 0)
      .setDepth(231)
      .setBlendMode(Phaser.BlendModes.ADD);
    const timer = this.time.addEvent({
      delay: beat * 1000,
      loop: true,
      callback: () => {
        n++;
        this.tweens.add({ targets: pulse, fillAlpha: { from: 0.12, to: 0 }, duration: beat * 900 });
        if (n % 2 === 0) this.hop(this.dog);
        if (n % 4 === 0) {
          this.spin(this.tosia);
          this.spin(this.jonasz);
          this.hearts(192, 100);
        }
        if (variant === 1 && n % 2) this.confetti();
      },
    });
    await new Promise((r) => {
      let done = false;
      const fin = () => {
        if (!done) {
          done = true;
          r();
        }
      };
      music.once('complete', fin);
      this.time.delayedCall((length + 0.5) * 1000, fin); // zabezpieczenie, gdyby dźwięk nie ruszył
    });
    timer.remove();
    music.stop();
    pulse.destroy();
    this.stopCoupleDance(this.tosia);
    this.stopCoupleDance(this.jonasz);
    await new Promise((r) => this.tweens.add({ targets: t, alpha: 0, duration: 300, onComplete: r }));
    t.destroy();
  }

  hearts(x, y) {
    for (let i = 0; i < 3; i++) {
      const h = text(this, x + (Math.random() * 30 - 15), y, '♥', { size: 8, color: '#e88a7a' }).setOrigin(0.5).setDepth(470);
      this.tweens.add({ targets: h, y: y - 26 - Math.random() * 10, alpha: 0, duration: 900, delay: i * 120, onComplete: () => h.destroy() });
    }
  }

  confetti() {
    const cols = [0xe2b65c, 0xffe9b0, 0x1e1a20, 0xd46ac8];
    for (let i = 0; i < 6; i++) {
      const x = 60 + Math.random() * 264;
      const c = this.add.rectangle(x, -4, 2, 3, cols[i % 4]).setDepth(472);
      this.tweens.add({ targets: c, y: 120 + Math.random() * 80, x: x + (Math.random() * 30 - 15), angle: 360, duration: 1500 + Math.random() * 800, onComplete: () => c.destroy() });
    }
  }

  async rejected() {
    this.jonasz.speed = 26; // odchodzi powoli i smutno
    const walk = this.jonasz.walkTo(110, 74);
    await this.say(BELGIJKA.rejected.slice(0, 1));
    await walk;
    this.jonasz.speed = 62;
    await this.say(BELGIJKA.rejected.slice(1));
    // mama podchodzi do Jonasza
    const mama = this.npcs.mama;
    this.stopBob(mama);
    await mama.walkTo(132, 76);
    mama.faceTowards(this.jonasz);
    this.jonasz.faceTowards(mama);
    await this.say(BELGIJKA.mama);
    await this.endingCard();
    State.save({ scene: 'Telefon' });
    goTo(this, 'Telefon', null, 900);
  }

  async endingCard() {
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x0e0610, 0).setDepth(700);
    await new Promise((r) => this.tweens.add({ targets: bg, fillAlpha: 1, duration: 900, onComplete: r }));
    const lines = BELGIJKA.ending.map((l, i) =>
      text(this, GAME_W / 2, GAME_H / 2 - 18 + i * 16, l, { size: 11, color: i === 2 ? '#ffd27a' : COLORS.paper }).setOrigin(0.5).setDepth(701).setAlpha(0),
    );
    for (const l of lines) {
      await new Promise((r) => this.tweens.add({ targets: l, alpha: 1, duration: 700, onComplete: r }));
      await this.wait(700);
    }
    await this.wait(1200);
  }

  // ---------- efekty ----------
  hop(sprite) {
    this.tweens.add({ targets: sprite, y: sprite.y - 3, yoyo: true, duration: 110, ease: 'Quad.Out' });
  }

  // Taniec pary w trakcie rundy: kroki w rytm, kołysanie na boki, co 2 takty zwrot.
  coupleDance(actor, dir) {
    actor.cd = { dir, x: actor.sprite.x };
    const play = () => {
      actor.facing = actor.cd.dir;
      actor.sprite.play(`${actor.key}-${actor.cd.dir}`, true).anims.timeScale = 0.9;
    };
    play();
    actor.cd.play = play;
    actor.cd.timer = this.time.addEvent({
      delay: BEAT * 2000,
      loop: true,
      callback: () => {
        actor.cd.dir = actor.cd.dir === 'right' ? 'left' : 'right';
        play();
      },
    });
    const side = actor === this.tosia ? -4 : 4;
    actor.cd.sway = this.tweens.add({ targets: actor.sprite, x: actor.cd.x + side, yoyo: true, repeat: -1, duration: BEAT * 1000, ease: 'Sine.InOut' });
  }

  stopCoupleDance(actor) {
    if (!actor.cd) return;
    actor.cd.timer.remove();
    actor.cd.sway.stop();
    actor.sprite.x = actor.cd.x;
    actor.cd = null;
    actor.face(actor === this.tosia ? 'right' : 'left');
  }

  spin(actor) {
    let i = 0;
    this.time.addEvent({
      delay: 70,
      repeat: 5,
      callback: () => actor.sprite.setFrame((i++ % 2 ? 8 : 0) + (actor.sprite.anims.currentFrame?.index ?? 1) - 1),
    });
    this.time.delayedCall(460, () => (actor.cd ? actor.cd.play() : actor.face(actor === this.tosia ? 'right' : 'left')));
  }

  popup(str, color) {
    const t = text(this, HIT_X + 30, LANE_Y - 22, str, { size: 8, color, stroke: COLORS.ink }).setOrigin(0.5).setDepth(470);
    this.tweens.add({ targets: t, y: t.y - 10, alpha: 0, duration: 600, onComplete: () => t.destroy() });
  }

  sparkle(x, y) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const s = this.add.rectangle(x, y, 2, 2, 0xffd27a).setDepth(470);
      this.tweens.add({ targets: s, x: x + Math.cos(a) * 12, y: y + Math.sin(a) * 12, alpha: 0, duration: 350, onComplete: () => s.destroy() });
    }
  }

  bubble(str) {
    const t = text(this, this.dog.x, this.dog.y - 18, str, { size: 7, color: COLORS.ink }).setOrigin(0.5, 1).setDepth(470);
    const g = this.add.graphics().setDepth(469);
    g.fillStyle(0xf4e9d8, 1).fillRect(t.x - t.width / 2 - 4, t.y - t.height - 2, t.width + 8, t.height + 4);
    this.time.delayedCall(2400, () => {
      t.destroy();
      g.destroy();
    });
  }
}
