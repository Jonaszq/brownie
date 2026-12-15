import * as Phaser from 'phaser';
import { GAME_W, GAME_H, ZOOM, COLORS } from './config.js';
import * as State from './state.js';
import { TEKSTY } from './content/teksty.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import PasswordScene from './scenes/PasswordScene.js';
import NameDogScene from './scenes/NameDogScene.js';
import PlaceholderScene from './scenes/PlaceholderScene.js';
import PartyScene from './scenes/PartyScene.js';
import BelgijkaScene from './scenes/BelgijkaScene.js';
import PhoneScene from './scenes/PhoneScene.js';
import DriveScene from './scenes/DriveScene.js';
import LakeScene from './scenes/LakeScene.js';
import KinoScene from './scenes/KinoScene.js';
import RandkiScene from './scenes/RandkiScene.js';
import AutoScene from './scenes/AutoScene.js';
import PoznanScene from './scenes/PoznanScene.js';
import FinalScene from './scenes/FinalScene.js';

// Czekamy na font, żeby pierwszy tekst nie mignął systemową czcionką
const fontReady = document.fonts
  ? Promise.all([
      document.fonts.load('16px "Pixelify Sans"'),
      document.fonts.load('16px "Pixelify Sans"', 'ąęółżźćńś'),
    ]).catch(() => {})
  : Promise.resolve();

// ?reset w adresie czyści zapis (do testów)
if (new URLSearchParams(location.search).has('reset')) State.reset();
State.load();

// teksty ekranu „obróć telefon” z pliku tekstów
document.querySelector('#rotate p').textContent = TEKSTY.obroc.tytul;
document.querySelector('#rotate small').textContent = TEKSTY.obroc.podpis;

fontReady.then(() => {
  // eslint-disable-next-line no-new
  new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_W * ZOOM,
    height: GAME_H * ZOOM,
    backgroundColor: COLORS.bg,
    pixelArt: true,
    roundPixels: true,
    scale: {
      // EXPAND: na ekranach szerszych niż 16:9 (np. Android) gra wypełnia całą szerokość
      mode: Phaser.Scale.EXPAND,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    input: { activePointers: 2 },
    scene: [BootScene, TitleScene, PasswordScene, NameDogScene, PartyScene, BelgijkaScene, PhoneScene, DriveScene, LakeScene, KinoScene, RandkiScene, AutoScene, PoznanScene, FinalScene, PlaceholderScene],
  });
});
