import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS } from '../config.js';
import { setupCamera, text, goTo, fadeIn } from '../ui/base.js';
import TextInput from '../ui/TextInput.js';
import { BROWNIE_KEY } from '../gfx/brownie.js';
import { makePortrait } from '../gfx/portraits.js';
import { TEKSTY } from '../content/teksty.js';
import { chime, blip } from '../audio.js';
import * as State from '../state.js';

// Scena 2 — następny ranek. Telefon z aplikacją „fotki” (w stylu Instagrama, bez jego logo).
// Lupka → wpisz „jonasz” → jego profil → Obserwuj. Brownie podpowiada w dymku.

const TX = TEKSTY.telefon;
const PH = { x: 142, y: 8, w: 100, h: 200 }; // obudowa telefonu
const SC = { x: 146, y: 16, w: 92, h: 184 }; // ekran
const BAR_Y = SC.y + SC.h - 14; // dolny pasek ikon

export default class PhoneScene extends Phaser.Scene {
  constructor() {
    super('Telefon');
  }

  create() {
    setupCamera(this);
    State.save({ scene: 'Telefon' });
    this.dogName = State.get().dogName || 'Brownie';
    this.drawMorningRoom();
    this.drawPhone();
    this.screen = this.add.container(0, 0).setDepth(20); // zawartość ekranu (podmieniana)
    this.zones = [];

    // Brownie obok telefonu + dymek z podpowiedziami
    this.dog = this.add.sprite(78, 196, BROWNIE_KEY, 0).setOrigin(0.5, 1).setScale(2).setDepth(30);
    this.bubbleBg = this.add.graphics().setDepth(31);
    this.bubbleText = text(this, 16, 48, '', { size: 7, color: COLORS.ink, wrap: 108 }).setDepth(32);

    fadeIn(this, 700);
    this.run();
  }

  async run() {
    await this.titleCard(TX.card);
    this.showFeed();
    this.hint(TX.start);
    this.nag([TX.lupkaZnowu], 7000);
  }

  // ---------- ekrany aplikacji ----------
  clearScreen() {
    this.screen.removeAll(true);
    this.zones.forEach((z) => z.destroy());
    this.zones = [];
    this.input_?.destroy();
    this.input_ = null;
  }

  showFeed() {
    this.clearScreen();
    this.topBar(TX.appName);
    // relacje
    const people = ['mateusz', 'gosc1', 'gosc2', 'gosc5', 'gosc4'];
    people.forEach((k, i) => this.avatar(SC.x + 10 + i * 18, 48, 7, k, true));
    // post Mateusza z osiemnastki
    const top = 60;
    this.avatar(SC.x + 8, top + 6, 4, 'mateusz');
    this.screen.add(text(this, SC.x + 15, top + 2, TX.post.autor, { size: 6, color: '#2a2024' }));
    const g = this.add.graphics();
    g.fillStyle(0x1e1a20, 1).fillRect(SC.x, top + 12, SC.w, 70);
    for (let i = 0; i < 50; i++) g.fillStyle(i % 3 ? 0xe2b65c : 0xfff0b4, 1).fillRect(SC.x + ((i * 37) % SC.w), top + 14 + ((i * 23) % 66), 1, 1);
    [[SC.x + 14, top + 30, 0xe2b65c], [SC.x + 22, top + 24, 0x3a3440], [SC.x + 76, top + 28, 0xe2b65c]].forEach(([x, y, c]) =>
      g.fillStyle(c, 1).fillEllipse(x, y, 9, 11),
    );
    this.screen.add(g);
    this.screen.add(text(this, SC.x + SC.w / 2, top + 46, '18', { size: 16, color: '#e2b65c' }).setOrigin(0.5));
    const icons = this.add.graphics();
    this.heartIcon(icons, SC.x + 6, top + 86, 0xd94a5a, true);
    this.bubbleIcon(icons, SC.x + 18, top + 86);
    this.screen.add(icons);
    this.screen.add(text(this, SC.x + 4, top + 93, '128 polubień', { size: 5, color: '#2a2024' }));
    this.screen.add(text(this, SC.x + 4, top + 101, `${TX.post.autor} ${TX.post.opis}`, { size: 5, color: '#2a2024', wrap: SC.w - 8 }));
    this.bottomBar(true);
  }

  showSearch() {
    this.clearScreen();
    this.stopNag();
    this.topBar(TX.appName);
    const g = this.add.graphics();
    g.fillStyle(0xe8e2e4, 1).fillRoundedRect(SC.x + 4, 40, SC.w - 8, 13, 4);
    this.screen.add(g);
    this.input_ = new TextInput(this, { x: SC.x + 4, y: 40, w: SC.w - 8, placeholder: TX.szukajPlaceholder, maxLength: 24 });
    this.input_.el.style.textAlign = 'left';
    this.input_.el.style.borderRadius = '8px';
    this.input_.el.style.borderWidth = '2px';
    this.input_.el.addEventListener('input', () => this.renderResults(this.input_.value));
    this.results = this.add.container(0, 0).setDepth(21);
    this.screen.add(this.results);
    this.bottomBar(false, true);
    this.hint(TX.wpisz);
    this.nag([TX.wpiszZnowu], 9000);
  }

  renderResults(q) {
    this.results.removeAll(true);
    this.zones.filter((z) => z.result).forEach((z) => z.destroy());
    this.zones = this.zones.filter((z) => !z.result);
    const query = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
    if (query.length < 2) return;
    const list = [TX.jonasz, TX.falszywy].filter((p) => p.nick.startsWith(query.slice(0, 6)) || 'jonasz'.startsWith(query));
    list.forEach((p, i) => {
      const y = 60 + i * 20;
      const real = p === TX.jonasz;
      const av = this.avatar(SC.x + 10, y + 7, 7, real ? 'jonasz' : 'gosc3', false, this.results);
      void av;
      this.results.add(text(this, SC.x + 21, y + 1, p.nick, { size: 6, color: '#2a2024' }));
      this.results.add(text(this, SC.x + 21, y + 8, p.imie, { size: 5, color: '#8a7e80' }));
      const z = this.zone(SC.x, y, SC.w, 18, () => (real ? this.showProfile() : this.hint(TX.zlyProfil)));
      z.result = true;
    });
    if (list.length) {
      this.stopNag();
      this.hint(TX.wybierz);
    }
  }

  showProfile() {
    this.input_?.blur();
    this.clearScreen();
    this.stopNag();
    const p = TX.jonasz;
    this.topBar(p.nick, true);
    this.avatar(SC.x + 16, 54, 12, 'jonasz');
    const stats = [[p.posty, 'postów'], [p.obserwujacy, 'obserw.'], [p.obserwowani, 'obserwuje']];
    stats.forEach(([n, l], i) => {
      const x = SC.x + 38 + i * 20;
      this.screen.add(text(this, x, 48, String(n), { size: 6, color: '#2a2024' }).setOrigin(0.5));
      this.screen.add(text(this, x, 56, l, { size: 4, color: '#6a5e60' }).setOrigin(0.5));
    });
    this.screen.add(text(this, SC.x + 4, 70, p.imie, { size: 6, color: '#2a2024' }));
    this.screen.add(text(this, SC.x + 4, 78, p.opis, { size: 5, color: '#4a3e40', wrap: SC.w - 8 }));
    // przycisk Obserwuj
    this.followBg = this.add.graphics();
    this.drawFollow(false);
    this.followTxt = text(this, SC.x + SC.w / 2, 98, TX.obserwuj, { size: 6, color: '#ffffff' }).setOrigin(0.5);
    this.screen.add([this.followBg, this.followTxt]);
    // siatka zdjęć
    const g = this.add.graphics();
    const cols = [0x6fa8dc, 0xe2b65c, 0x7fc27a, 0xd46ac8, 0x9a7a5a, 0x5fb8c8, 0xc98a6a, 0x3a3440, 0xe8a65d];
    for (let i = 0; i < 9; i++) {
      const x = SC.x + (i % 3) * 31;
      const y = 108 + Math.floor(i / 3) * 24;
      g.fillStyle(cols[i], 1).fillRect(x, y, 30, 23);
      g.fillStyle(0xffffff, 0.15).fillRect(x + 4, y + 4, 10, 6);
    }
    this.screen.add(g);
    this.bottomBar(false, true);

    // „kciuk” krąży nad przyciskiem
    this.thumb = this.add.graphics().setDepth(25);
    this.thumb.fillStyle(0xf0c8a8, 1).fillRoundedRect(-4, 0, 9, 14, 4);
    this.thumb.lineStyle(1, 0x8a5a48, 1).strokeRoundedRect(-4, 0, 9, 14, 4);
    this.thumb.setPosition(SC.x + SC.w / 2 + 10, 104);
    this.thumbTween = this.tweens.add({ targets: this.thumb, x: '-=20', y: '-=2', yoyo: true, repeat: -1, duration: 900, ease: 'Sine.InOut' });
    this.hint(TX.profil);
    this.nag(TX.klikaj, 2600, true);
    this.zone(SC.x + 4, 91, SC.w - 8, 14, () => this.follow());
  }

  async follow() {
    if (this.followed) return;
    this.followed = true;
    this.stopNag();
    this.thumbTween.stop();
    this.thumb.destroy();
    chime();
    this.drawFollow(true);
    this.followTxt.setText(TX.obserwujesz).setColor('#2a2024');
    for (let i = 0; i < 10; i++) {
      const h = text(this, SC.x + SC.w / 2 + (Math.random() * 60 - 30), 98, '♥', { size: 8, color: '#d94a5a' }).setOrigin(0.5).setDepth(40);
      this.tweens.add({ targets: h, y: 40 + Math.random() * 30, alpha: 0, duration: 1100, delay: i * 70, onComplete: () => h.destroy() });
    }
    this.hint(TX.radosc);
    // Brownie turla się ze szczęścia
    this.tweens.add({ targets: this.dog, angle: 360, duration: 600, repeat: 2 });
    this.tweens.add({ targets: this.dog, y: '-=10', yoyo: true, repeat: 5, duration: 180 });
    await this.wait(3200);
    await this.endCard();
    State.save({ scene: 'Droga' });
    goTo(this, 'Droga', null, 900);
  }

  drawFollow(done) {
    const g = this.followBg.clear();
    if (done) g.fillStyle(0xe8e2e4, 1).fillRoundedRect(SC.x + 4, 92, SC.w - 8, 12, 3);
    else g.fillStyle(0x3d7fd9, 1).fillRoundedRect(SC.x + 4, 92, SC.w - 8, 12, 3);
  }

  // ---------- elementy UI aplikacji ----------
  topBar(title, back = false) {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1).fillRect(SC.x, SC.y, SC.w, SC.h);
    g.fillStyle(0xf2eeef, 1).fillRect(SC.x, 36, SC.w, 1);
    this.screen.add(g);
    this.screen.add(text(this, SC.x + 4, SC.y + 1, '08:12', { size: 5, color: '#2a2024' }));
    const batt = this.add.graphics();
    batt.fillStyle(0x2a2024, 1).fillRect(SC.x + SC.w - 13, SC.y + 3, 9, 4).fillRect(SC.x + SC.w - 4, SC.y + 4, 1, 2);
    this.screen.add(batt);
    this.screen.add(text(this, SC.x + (back ? 12 : 4), 25, title, { size: back ? 7 : 9, color: '#2a2024' }));
    if (back) this.screen.add(text(this, SC.x + 4, 25, '‹', { size: 9, color: '#2a2024' }));
    const ic = this.add.graphics();
    this.heartIcon(ic, SC.x + SC.w - 20, 29, 0x2a2024, false);
    this.bubbleIcon(ic, SC.x + SC.w - 9, 29);
    this.screen.add(ic);
  }

  bottomBar(lupaActive = false, searchActive = false) {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1).fillRect(SC.x, BAR_Y, SC.w, 14);
    g.fillStyle(0xf2eeef, 1).fillRect(SC.x, BAR_Y, SC.w, 1);
    const y = BAR_Y + 7;
    const xs = [10, 28, 46, 64, 82].map((d) => SC.x + d);
    // dom
    g.fillStyle(0x2a2024, 1).fillTriangle(xs[0] - 4, y, xs[0] + 4, y, xs[0], y - 4).fillRect(xs[0] - 3, y, 6, 4);
    // lupa
    g.lineStyle(1.5, 0x2a2024, 1).strokeCircle(xs[1] - 1, y - 1, 3).lineBetween(xs[1] + 1, y + 1, xs[1] + 4, y + 4);
    // plus
    g.lineStyle(1, 0x2a2024, 1).strokeRoundedRect(xs[2] - 4, y - 4, 8, 8, 2).lineBetween(xs[2], y - 2, xs[2], y + 2).lineBetween(xs[2] - 2, y, xs[2] + 2, y);
    // filmik
    g.strokeRoundedRect(xs[3] - 4, y - 4, 8, 8, 2).fillTriangle(xs[3] - 1, y - 2, xs[3] - 1, y + 2, xs[3] + 2, y);
    // profil
    g.fillStyle(0xc98a6a, 1).fillCircle(xs[4], y, 4);
    this.screen.add(g);
    if (lupaActive) {
      const ring = this.add.circle(xs[1], y, 7).setStrokeStyle(1, 0xe2b65c, 1);
      this.screen.add(ring);
      this.tweens.add({ targets: ring, scale: 1.4, alpha: 0, repeat: -1, duration: 900 });
      this.zone(xs[1] - 9, BAR_Y, 18, 14, () => this.showSearch());
    }
    if (searchActive) this.screen.add(this.add.rectangle(xs[1], BAR_Y + 13, 8, 1, 0x2a2024));
  }

  avatar(x, y, r, key, ring = false, into = this.screen) {
    const g = this.add.graphics();
    if (ring) g.lineStyle(1.5, 0xe2b65c, 1).strokeCircle(x, y, r + 1.5);
    g.fillStyle(0x3a3440, 1).fillCircle(x, y, r);
    into.add(g);
    const pk = makePortrait(this, key);
    if (pk) {
      const img = this.add.image(x, y + r * 0.35, pk).setOrigin(0.5, 1);
      img.setScale((r * 2) / img.width);
      const mask = this.make.graphics({ add: false }).fillCircle(x, y, r);
      img.setMask(mask.createGeometryMask());
      into.add(img);
    }
    return g;
  }

  heartIcon(g, x, y, color, filled) {
    if (filled) g.fillStyle(color, 1).fillCircle(x - 1.5, y - 1, 2).fillCircle(x + 1.5, y - 1, 2).fillTriangle(x - 3.5, y, x + 3.5, y, x, y + 3.5);
    else g.lineStyle(1, color, 1).strokeCircle(x - 1.5, y - 1, 2).strokeCircle(x + 1.5, y - 1, 2);
  }

  bubbleIcon(g, x, y) {
    g.lineStyle(1, 0x2a2024, 1).strokeCircle(x, y, 3);
  }

  zone(x, y, w, h, fn) {
    const z = this.add.zone(x, y, w, h).setOrigin(0).setInteractive().setDepth(50);
    z.on('pointerdown', fn);
    this.zones.push(z);
    return z;
  }

  // ---------- Brownie podpowiada ----------
  hint(line) {
    const str = line.replaceAll('{pies}', this.dogName);
    this.bubbleText.setText(str);
    const b = this.bubbleText.getBounds();
    this.bubbleBg
      .clear()
      .fillStyle(0x3a2a2a, 1)
      .fillRoundedRect(b.x - 5, b.y - 4, 118, b.height + 8, 4)
      .fillStyle(0xf4e9d8, 1)
      .fillRoundedRect(b.x - 4, b.y - 3, 116, b.height + 6, 4)
      .fillTriangle(60, b.y + b.height + 3, 72, b.y + b.height + 3, 70, b.y + b.height + 12);
    blip(760);
    this.tweens.add({ targets: this.dog, y: '-=4', yoyo: true, duration: 120 });
  }

  nag(lines, every, cycle = false) {
    this.stopNag();
    let i = 0;
    this.nagTimer = this.time.addEvent({
      delay: every,
      loop: true,
      callback: () => this.hint(lines[cycle ? i++ % lines.length : 0]),
    });
  }

  stopNag() {
    this.nagTimer?.remove();
    this.nagTimer = null;
  }

  // ---------- tło i telefon ----------
  drawMorningRoom() {
    const g = this.add.graphics().setDepth(-10);
    const top = [0xf2, 0xc6, 0xa0];
    const bot = [0xc9, 0x8a, 0x6a];
    for (let i = 0; i < 24; i++) {
      const t = i / 23;
      const c = top.map((v, k) => Math.round(v + (bot[k] - v) * t));
      g.fillStyle((c[0] << 16) | (c[1] << 8) | c[2], 1).fillRect(-400, (GAME_H / 24) * i - 1, GAME_W + 800, GAME_H / 24 + 2);
    }
    // okno z porannym światłem
    g.fillStyle(0xfff4dc, 0.9).fillRect(270, 20, 70, 56);
    g.lineStyle(3, 0xa06848, 1).strokeRect(270, 20, 70, 56).lineBetween(305, 20, 305, 76).lineBetween(270, 48, 340, 48);
    g.fillStyle(0xfff4dc, 0.12).fillTriangle(270, 76, 340, 76, 380, 216).fillTriangle(270, 76, 220, 216, 380, 216);
    // kołdra na dole
    g.fillStyle(0xe8d8c8, 1).fillRect(-400, 186, GAME_W + 800, 40);
    g.fillStyle(0xd0bca8, 1).fillRect(-400, 186, GAME_W + 800, 2);
    for (let x = -400; x < GAME_W + 400; x += 24) g.fillStyle(0xd8c4b0, 1).fillRect(x, 194, 12, 2);
  }

  drawPhone() {
    const g = this.add.graphics().setDepth(10);
    g.fillStyle(0x000000, 0.2).fillRoundedRect(PH.x + 3, PH.y + 4, PH.w, PH.h, 10);
    g.fillStyle(0x1e1a20, 1).fillRoundedRect(PH.x, PH.y, PH.w, PH.h, 10);
    g.fillStyle(0x3a3440, 1).fillRoundedRect(PH.x + 1, PH.y + 1, PH.w - 2, 3, 2);
    g.fillStyle(0x000000, 1).fillRoundedRect(PH.x + PH.w / 2 - 10, PH.y + 3, 20, 4, 2); // wycięcie aparatu
  }

  // ---------- pomocnicze ----------
  wait(ms) {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  async titleCard([l1, l2]) {
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x2a1418, 0.9).setDepth(500);
    const a = text(this, GAME_W / 2, GAME_H / 2 - 8, l1, { size: 14, color: COLORS.paper }).setOrigin(0.5).setDepth(501);
    const b = text(this, GAME_W / 2, GAME_H / 2 + 10, l2, { size: 9, color: COLORS.warm }).setOrigin(0.5).setDepth(501);
    await this.wait(1800);
    await new Promise((r) => this.tweens.add({ targets: [bg, a, b], alpha: 0, duration: 700, onComplete: r }));
    [bg, a, b].forEach((o) => o.destroy());
  }

  async endCard() {
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W + 900, GAME_H + 60, 0x2a1418, 0).setDepth(600);
    await new Promise((r) => this.tweens.add({ targets: bg, fillAlpha: 1, duration: 800, onComplete: r }));
    const lines = TX.koniec.map((l, i) => text(this, GAME_W / 2, GAME_H / 2 - 8 + i * 16, l, { size: 11, color: i ? COLORS.warm : COLORS.paper }).setOrigin(0.5).setDepth(601).setAlpha(0));
    for (const l of lines) {
      await new Promise((r) => this.tweens.add({ targets: l, alpha: 1, duration: 600, onComplete: r }));
      await this.wait(500);
    }
    await this.wait(1400);
  }
}
