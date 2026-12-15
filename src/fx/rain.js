import { viewBounds } from '../ui/base.js';

// Deszcz — motyw przewodni gry. Lekkie, ukośne kreski na całej szerokości ekranu.
export function addRain(scene, { count = 90, depth = 50, alpha = 0.45, color = 0xd8c4c8 } = {}) {
  const g = scene.add.graphics().setDepth(depth);
  let b = viewBounds(scene);

  const spawn = (anywhere) => ({
    x: b.x + Math.random() * (b.w + 60) - 10,
    y: anywhere ? b.y + Math.random() * b.h : b.y - 10 - Math.random() * 40,
    len: 4 + Math.random() * 5,
    speed: 180 + Math.random() * 120,
  });
  const drops = Array.from({ length: count }, () => spawn(true));

  const onUpdate = (_t, dtMs) => {
    b = viewBounds(scene);
    const dt = dtMs / 1000;
    g.clear();
    g.lineStyle(1, color, alpha);
    for (const d of drops) {
      d.y += d.speed * dt;
      d.x -= d.speed * 0.18 * dt;
      if (d.y > b.y + b.h + 10 || d.x < b.x - 20) Object.assign(d, spawn(false));
      g.lineBetween(Math.round(d.x), Math.round(d.y), Math.round(d.x - d.len * 0.18), Math.round(d.y - d.len));
    }
  };

  scene.events.on('update', onUpdate);
  scene.events.once('shutdown', () => scene.events.off('update', onUpdate));
  g.once('destroy', () => scene.events.off('update', onUpdate)); // deszcz usunięty w trakcie sceny
  return g;
}
