import Phaser from 'phaser';
import { GAME_H, GAME_W } from './config';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { ArenaScene } from './scenes/ArenaScene';
import { Theme } from './ui/theme';
const parent = document.getElementById('game-root') ?? undefined;
const game = new Phaser.Game({
  type: Phaser.AUTO, parent, width: GAME_W, height: GAME_H, backgroundColor: Theme.bgDeep,
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH, width: GAME_W, height: GAME_H },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug: false } },
  scene: [BootScene, MenuScene, ArenaScene], input: { activePointers: 3 }, render: { antialias: true, pixelArt: false },
});
declare global { interface Window { __windmark?: Phaser.Game; } }
window.__windmark = game;
