// Natura rysowana pixel po pixelu na canvasie: trawa, drzewa, pieniek, woda, droga, auto.
// Rysujemy w rozdzielczości świata (1 px = 1 pixel gry), więc wszystko jest ostre.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function px(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

export function disc(ctx, cx, cy, r, c) {
  ctx.fillStyle = c;
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y));
    ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
  }
}

export function grass(ctx, x0, y0, w, h, seed = 1) {
  const r = rng(seed);
  px(ctx, x0, y0, w, h, '#6f9a4e');
  for (let i = 0; i < (w * h) / 18; i++) {
    const x = x0 + r() * w;
    const y = y0 + r() * h;
    px(ctx, x, y, 1, 1, r() < 0.5 ? '#5f8a42' : '#82ad5a');
    if (r() < 0.06) px(ctx, x, y - 1, 1, 2, '#4e7a38');
  }
  for (let i = 0; i < (w * h) / 900; i++) {
    const x = x0 + r() * w;
    const y = y0 + r() * h;
    px(ctx, x, y, 1, 1, ['#f4e9d8', '#ffd27a', '#e88a7a'][Math.floor(r() * 3)]);
  }
}

// Drzewo liściaste/sosna widziane z góry: cień, pień, korona z kilku warstw
export function tree(ctx, x, y, r, seed = 1, pine = false) {
  const R = rng(seed);
  disc(ctx, x + 3, y + 4, r, 'rgba(30,40,20,0.35)');
  px(ctx, x - 1, y + r - 3, 3, 5, '#5a3a24');
  const base = pine ? ['#24482e', '#2f5c3a', '#3d7248'] : ['#2e5a2e', '#3f7a3a', '#5a9a48'];
  disc(ctx, x, y, r, '#1e3a22');
  disc(ctx, x, y, r - 1, base[0]);
  for (let i = 0; i < 4; i++) disc(ctx, x - 1 + (R() * 4 - 2), y - 1 + (R() * 4 - 2), Math.max(2, r - 2 - i), base[1]);
  disc(ctx, x - Math.floor(r / 3), y - Math.floor(r / 3), Math.max(1, Math.floor(r / 2)), base[2]);
  for (let i = 0; i < r; i++) px(ctx, x + (R() * 2 - 1) * r * 0.7, y + (R() * 2 - 1) * r * 0.7, 1, 1, base[2]);
}

export function stump(ctx, x, y) {
  disc(ctx, x + 1, y + 2, 5, 'rgba(30,40,20,0.35)');
  disc(ctx, x, y, 5, '#4a2e1c');
  disc(ctx, x, y, 4, '#b08a5a');
  disc(ctx, x, y, 2, '#9a7448');
  px(ctx, x, y, 1, 1, '#7a5634');
}

export function road(ctx, x, y, w, h) {
  px(ctx, x, y, w, h, '#b8925e');
  px(ctx, x, y, w, 1, '#8a6a42');
  px(ctx, x, y + h - 1, w, 1, '#8a6a42');
}

export function speckleRoad(ctx, x, y, w, h, seed = 3) {
  const r = rng(seed);
  for (let i = 0; i < (w * h) / 10; i++) px(ctx, x + r() * w, y + r() * h, 1, 1, r() < 0.5 ? '#a8824e' : '#c8a46e');
}

export function water(ctx, x, y, w, h, seed = 5) {
  const r = rng(seed);
  px(ctx, x, y, w, h, '#4f8fb8');
  for (let i = 0; i < (w * h) / 60; i++) px(ctx, x + r() * w, y + r() * h, 3 + Math.floor(r() * 4), 1, r() < 0.7 ? '#6aa8cc' : '#3d7aa4');
}

// Szare Megane widziane z góry (przodem do góry). 14×17 px.
export const CAR_ROWS = [
  '..kkkkkkkkkk..',
  '.kyggllllggyk.',
  '.kggggggggggk.',
  'tkgwwwwwwwwgkt',
  'tkwwwhwwhwwwkt',
  '.kgwwwwwwwwgk.',
  '.kggggggggggk.',
  '.kgllllllllgk.',
  '.kgllllllllgk.',
  '.kgllllllllgk.',
  '.kgllllllllgk.',
  '.kggggggggggk.',
  '.kgwwwwwwwwgk.',
  'tkgwwwwwwwwgkt',
  'tkggggggggggkt',
  '.krggggggggrk.',
  '..kkkkkkkkkk..',
];
export const CAR_PAL = { k: '#2a2428', g: '#8e9098', l: '#b4b6bc', w: '#2e3a48', y: '#fff0b4', r: '#d94a5a', t: '#1a1618', h: '#5a3a2a' };
