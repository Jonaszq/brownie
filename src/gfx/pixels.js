// Rysowanie małych sprite'ów z tablic znaków — każdy znak to jeden pixel.
// Dzięki temu Brownie i inne nasze elementy żyją w kodzie i łatwo je poprawiać.

export function textureFromRows(scene, key, rows, palette) {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const canvas = scene.textures.createCanvas(key, w, h);
  const ctx = canvas.getContext();
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const color = palette[ch];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    });
  });
  canvas.refresh();
  return canvas;
}

// Kilka klatek jako jeden spritesheet (klatki obok siebie)
export function sheetFromFrames(scene, key, frames, palette) {
  const h = Math.max(...frames.map((f) => f.length));
  const w = Math.max(...frames.flat().map((r) => r.length));
  const canvas = scene.textures.createCanvas(key, w * frames.length, h);
  const ctx = canvas.getContext();
  frames.forEach((rows, i) => {
    rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        const color = palette[ch];
        if (!color) return;
        ctx.fillStyle = color;
        ctx.fillRect(i * w + x, y, 1, 1);
      });
    });
  });
  canvas.refresh();
  for (let i = 0; i < frames.length; i++) {
    canvas.add(i, 0, i * w, 0, w, h);
  }
  return canvas;
}
