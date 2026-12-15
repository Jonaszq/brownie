// Portrety nad oknem dialogowym: popiersie postaci (Brownie w całości), powiększone.
import { BROWNIE_KEY } from './brownie.js';

// popiersie z klatki 32×32 (klatka 8 = patrzy w prawo): głowa i tułów
const BUST = { frame: 8, x: 4, y: 9, w: 24, h: 20 };

export function makePortrait(scene, key) {
  const pkey = `portrait-${key}`;
  if (scene.textures.exists(pkey)) return pkey;
  if (!scene.textures.exists(key)) return null;
  const src = scene.textures.get(key);
  let fr = key === BROWNIE_KEY ? src.get(0) : src.get(BUST.frame);
  const crop = key === BROWNIE_KEY ? { x: 0, y: 0, w: fr.width, h: fr.height } : BUST; // Brownie cały
  const tex = scene.textures.createCanvas(pkey, crop.w, crop.h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src.getSourceImage(), fr.cutX + crop.x, fr.cutY + crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
  tex.refresh();
  return pkey;
}
