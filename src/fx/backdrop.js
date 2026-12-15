import { GAME_W, GAME_H } from '../config.js';
import { viewBounds } from '../ui/base.js';

// Ciepłe, świąteczne tło do ekranów menu: gradient bordo → bursztyn
// i rozmyte, migoczące światełka (jak lampki choinkowe widziane przez mokrą szybę).

const PAD = 400; // rysujemy szerzej niż 384, żeby pokryć długie ekrany

export function addWarmBackdrop(scene, { lights = 26, depth = -10 } = {}) {
  // gradient pionowy z pasków
  const g = scene.add.graphics().setDepth(depth);
  const top = [0x2a, 0x14, 0x18];
  const bottom = [0x5a, 0x2c, 0x1e];
  const steps = 27;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const c = top.map((v, k) => Math.round(v + (bottom[k] - v) * t));
    g.fillStyle((c[0] << 16) | (c[1] << 8) | c[2], 1);
    g.fillRect(-PAD, Math.floor((GAME_H / steps) * i) - 1, GAME_W + PAD * 2, Math.ceil(GAME_H / steps) + 2);
  }

  // światełka bokeh
  const palette = [0xffc86b, 0xffb24a, 0xe8553f, 0xffe2a8, 0x7fc27a];
  // równo na całej widocznej szerokości: każde światełko w swoim pasku + losowe przesunięcie
  const vb = viewBounds(scene);
  for (let i = 0; i < lights; i++) {
    const x = vb.x + ((i + Math.random()) / lights) * vb.w;
    const y = 8 + Math.random() * (GAME_H * 0.75);
    const r = 4 + Math.random() * 10;
    const color = palette[Math.floor(Math.random() * palette.length)];
    const light = scene.add.graphics({ x, y }).setDepth(depth + 1);
    // miękka kula z kilku warstw
    for (let k = 4; k >= 1; k--) {
      light.fillStyle(color, 0.09 * (5 - k));
      light.fillCircle(0, 0, (r * k) / 4 + 1);
    }
    light.fillStyle(0xfff4dc, 0.5).fillCircle(0, 0, Math.max(1, r / 5));
    light.setAlpha(0.6 + Math.random() * 0.4);
    scene.tweens.add({
      targets: light,
      alpha: { from: light.alpha, to: 0.2 + Math.random() * 0.3 },
      duration: 1400 + Math.random() * 2600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
      delay: Math.random() * 2000,
    });
  }
  return g;
}
