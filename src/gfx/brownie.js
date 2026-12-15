import { sheetFromFrames } from './pixels.js';

// Brownie — czekoladowy jamnik. Patrzy w prawo, 2 klatki chodu.
// k kontur · b sierść · l jaśniejsza sierść · d ucho · w błysk oka · n nos
const PALETTE = {
  k: '#2a1a14',
  b: '#78422a',
  l: '#a0623a',
  d: '#4e2816',
  w: '#faf0e6',
  n: '#140c0a',
};

const BODY = [
  '                 kkkk     ',
  '                kbbbbkk   ',
  ' k             kbbbbbbbk  ',
  'kbk           kdbbbwkbbbk ',
  ' kbk         kddbbbkkbbbbk',
  '  kbkkkkkkkkkkddbbbbblllnk',
  '  kbbbbbbbbbbkddkbblllllk ',
  '  kbbbbbbbbbbbkdkkkkkkkk  ',
  '  klllllllllllbbk         ',
  '   kkblkkkkkkblkk         ',
];

const LEGS_A = ['    kbk      kbk          ', '    kkk      kkk          '];
const LEGS_B = ['   kbk        kbk         ', '   kkk        kkk         '];

export const BROWNIE_KEY = 'brownie';

export function makeBrownie(scene) {
  if (scene.textures.exists(BROWNIE_KEY)) return;
  sheetFromFrames(scene, BROWNIE_KEY, [[...BODY, ...LEGS_A], [...BODY, ...LEGS_B]], PALETTE);
  scene.anims.create({
    key: 'brownie-walk',
    frames: [{ key: BROWNIE_KEY, frame: 0 }, { key: BROWNIE_KEY, frame: 1 }],
    frameRate: 6,
    repeat: -1,
  });
}
