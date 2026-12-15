// Postać na mapie: animacja chodu (lewo/prawo), chodzenie do punktu, kolizje.
// Arkusze z Cozy People: 8 klatek × 2 rzędy, 32×32; rząd 0 = w lewo, rząd 1 = w prawo.

const SPEED = 62; // px/s w świecie gry
const FEET_Y = 27; // gdzie w klatce 32×32 są stopy

export function makeCharAnims(scene, key) {
  if (scene.anims.exists(`${key}-left`)) return;
  scene.anims.create({ key: `${key}-left`, frames: scene.anims.generateFrameNumbers(key, { start: 0, end: 7 }), frameRate: 10, repeat: -1 });
  scene.anims.create({ key: `${key}-right`, frames: scene.anims.generateFrameNumbers(key, { start: 8, end: 15 }), frameRate: 10, repeat: -1 });
}

export default class Actor {
  constructor(scene, key, x, y, { facing = 'right', world } = {}) {
    this.scene = scene;
    this.key = key;
    this.world = world; // { bounds:{x0,y0,x1,y1}, solids:[{x,y,w,h}] }
    makeCharAnims(scene, key);
    this.sprite = scene.add.sprite(x, y, key, facing === 'left' ? 0 : 8).setOrigin(0.5, FEET_Y / 32);
    this.facing = facing;
    this.target = null;
    this.onArrive = null;
    this.speed = SPEED;
    scene.events.on('update', this.update, this);
    scene.events.once('shutdown', () => scene.events.off('update', this.update, this));
  }

  get x() {
    return this.sprite.x;
  }
  get y() {
    return this.sprite.y;
  }

  face(dir) {
    this.facing = dir;
    this.sprite.stop();
    this.sprite.setFrame(dir === 'left' ? 0 : 8);
  }

  faceTowards(other) {
    this.face(other.x < this.x ? 'left' : 'right');
  }

  // Idzie do punktu. Promise kończy się po dojściu (albo gdy utknie).
  walkTo(x, y) {
    if (this.onArrive) this.onArrive(false);
    return new Promise((resolve) => {
      this.target = { x, y };
      this.onArrive = resolve;
    });
  }

  stop(arrived = true) {
    this.target = null;
    this.face(this.facing);
    const cb = this.onArrive;
    this.onArrive = null;
    if (cb) cb(arrived);
  }

  blocked(x, y) {
    const w = this.world;
    if (!w) return false;
    const b = w.bounds;
    if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) return true;
    return w.solids.some((s) => x > s.x - 4 && x < s.x + s.w + 4 && y > s.y && y < s.y + s.h + 3);
  }

  update(_t, dtMs) {
    if (!this.target) return;
    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1.5) return this.stop(true);
    const step = Math.min(dist, (this.speed * dtMs) / 1000);
    const nx = this.x + (dx / dist) * step;
    const ny = this.y + (dy / dist) * step;

    let moved = false;
    if (!this.blocked(nx, ny)) {
      this.sprite.setPosition(nx, ny);
      moved = true;
    } else if (Math.abs(dx) > 0.5 && !this.blocked(nx, this.y)) {
      this.sprite.x = nx; // ślizg w poziomie
      moved = true;
    } else if (Math.abs(dy) > 0.5 && !this.blocked(this.x, ny)) {
      this.sprite.y = ny; // ślizg w pionie
      moved = true;
    }
    if (!moved) return this.stop(false);

    const dir = Math.abs(dx) > 0.3 ? (dx < 0 ? 'left' : 'right') : this.facing;
    if (dir !== this.facing || !this.sprite.anims.isPlaying) {
      this.facing = dir;
      this.sprite.play(`${this.key}-${dir}`, true);
    }
    this.sprite.setDepth(this.y);
  }

  destroy() {
    this.scene.events.off('update', this.update, this);
    this.sprite.destroy();
  }
}
