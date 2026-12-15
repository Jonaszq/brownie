import { COLORS } from '../config.js';
import { text } from '../ui/base.js';
import { BROWNIE_KEY } from './brownie.js';

// Narysowany polaroid znad jeziora („zdjęcie, którego nie ma”).
// Zwraca elementy do włożenia w kontener; środek polaroidu = (0, 0), rozmiar 92×118.
export function lakePolaroidParts(scene, caption) {
  const g = scene.add.graphics();
  g.fillStyle(0x3a2a2a, 1).fillRect(-46, -66, 92, 118);
  g.fillStyle(0xf4e9d8, 1).fillRect(-44, -64, 88, 114);
  // narysowany wieczór nad jeziorem
  const sky = [0xf2b07a, 0xeea07a, 0xe08a80, 0xc87a8a];
  sky.forEach((col, i) => g.fillStyle(col, 1).fillRect(-38, -58 + i * 9, 76, 9));
  g.fillStyle(0xffe2a0, 1).fillCircle(18, -30, 7);
  g.fillStyle(0x2e5a3a, 1).fillRect(-38, -24, 76, 6);
  for (let i = 0; i < 9; i++) g.fillStyle(0x24482e, 1).fillCircle(-36 + i * 9, -24, 5);
  g.fillStyle(0x4f8fb8, 1).fillRect(-38, -18, 76, 38);
  g.fillStyle(0xffe2a0, 0.6).fillRect(14, -16, 8, 2).fillRect(12, -10, 12, 1).fillRect(15, -4, 6, 1);
  g.fillStyle(0x6f9a4e, 1).fillEllipse(-6, 14, 64, 14);
  g.fillStyle(0xd94a5a, 1).fillRect(-18, 8, 24, 10);
  for (let i = 0; i < 6; i++) g.fillStyle(0xf4e9d8, 1).fillRect(-18 + i * 4, 8 + (i % 2) * 5, 2, 5);
  const t = scene.add.sprite(-12, 14, 'tosia', 8).setOrigin(0.5, 27 / 32);
  const j = scene.add.sprite(4, 14, 'jonasz', 0).setOrigin(0.5, 27 / 32);
  const d = scene.add.sprite(-26, 18, BROWNIE_KEY, 0).setOrigin(0.5, 1);
  const cap = text(scene, 0, 38, caption, { size: 7, color: COLORS.ink }).setOrigin(0.5);
  return [g, t, j, d, cap];
}
