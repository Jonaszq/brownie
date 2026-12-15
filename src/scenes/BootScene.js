import * as Phaser from 'phaser';
import { makeBrownie } from '../gfx/brownie.js';

const CHARS = ['tosia', 'tosia_dress', 'jonasz', 'mateusz', 'typ1', 'typ2', 'mama', 'dj', 'gosc1', 'gosc2', 'gosc3', 'gosc4', 'gosc5'];

// Ładuje grafiki i przygotowuje te generowane w kodzie.
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    CHARS.forEach((k) => this.load.spritesheet(k, `assets/chars/${k}.png`, { frameWidth: 32, frameHeight: 32 }));
    this.load.image('room-party', 'assets/rooms/party.png');
    this.load.json('room-party', 'assets/rooms/party.json');
  }

  create() {
    makeBrownie(this);
    this.scene.start('Title');
  }
}
