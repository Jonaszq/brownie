import { GAME_W, GAME_H, ZOOM, FONT, COLORS } from '../config.js';

// Kamera: scena pracuje we współrzędnych 384×216, wyśrodkowana.
// Ekran może być szerszy niż 16:9 (tryb EXPAND) — wtedy po bokach widać
// po prostu więcej tła, a ważne rzeczy zostają w środkowym obszarze 384×216.
export function setupCamera(scene) {
  const cam = scene.cameras.main;
  cam.setZoom(ZOOM);
  cam.setRoundPixels(true);
  const fit = () => {
    cam.setSize(scene.scale.width, scene.scale.height);
    cam.centerOn(GAME_W / 2, GAME_H / 2);
  };
  fit();
  scene.scale.on('resize', fit);
  scene.events.once('shutdown', () => scene.scale.off('resize', fit));
  return cam;
}

// Widoczny obszar świata (szerszy niż 384 na długich telefonach)
// Liczone z rozmiaru ekranu, a nie z worldView kamery — worldView
// jest aktualne dopiero po pierwszej klatce, a tło rysujemy w create().
export function viewBounds(scene) {
  const w = scene.scale.width / ZOOM;
  const h = scene.scale.height / ZOOM;
  return { x: GAME_W / 2 - w / 2, y: GAME_H / 2 - h / 2, w, h };
}

// Tekst renderowany w pełnej rozdzielczości ekranu (ostry mimo zoomu kamery)
export function text(scene, x, y, str, { size = 8, color = COLORS.paper, align = 'left', wrap = 0, stroke } = {}) {
  const style = {
    fontFamily: FONT,
    fontSize: `${size}px`,
    color,
    align,
    resolution: ZOOM * Math.min(window.devicePixelRatio || 1, 2),
  };
  if (wrap) style.wordWrap = { width: wrap, useAdvancedWrap: true };
  if (stroke) {
    style.stroke = stroke;
    style.strokeThickness = 2;
  }
  return scene.add.text(x, y, str, style);
}

// Płynne przejście do innej sceny (ściemnienie do ciepłego bordo)
export function goTo(scene, key, data, ms = 500) {
  scene.cameras.main.fadeOut(ms, 42, 20, 24);
  scene.cameras.main.once('camerafadeoutcomplete', () => scene.scene.start(key, data));
}

export function fadeIn(scene, ms = 500) {
  scene.cameras.main.fadeIn(ms, 42, 20, 24);
}
