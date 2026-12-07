import Phaser from 'phaser';
export function generateTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.clear(); g.fillStyle(0xb9dfc8, 1); g.fillRect(0, 0, 64, 64);
  g.fillStyle(0xa8d4b8, 0.7);
  for (let i = 0; i < 20; i++) g.fillCircle((i * 17 + 7) % 64, (i * 29 + 11) % 64, 2 + (i % 3));
  g.generateTexture('grass', 64, 64);
  g.clear(); g.fillStyle(0x8a9aa3, 1); g.fillRoundedRect(2, 4, 44, 36, 8);
  g.fillStyle(0xb0bcc4, 1); g.fillRoundedRect(8, 8, 28, 16, 6); g.generateTexture('rock', 48, 44);
  g.clear(); g.fillStyle(0x6b5a48, 1); g.fillRoundedRect(8, 4, 24, 48, 4);
  g.fillStyle(0x8a7560, 1); g.fillRoundedRect(12, 8, 16, 12, 3); g.generateTexture('pillar', 40, 56);
  g.clear(); g.fillStyle(0x5c6b62, 1); g.fillRect(0, 8, 96, 20); g.fillStyle(0x7a8a80, 1); g.fillRect(0, 8, 96, 6); g.generateTexture('wall-h', 96, 36);
  g.clear(); g.fillStyle(0x5c6b62, 1); g.fillRect(8, 0, 20, 96); g.fillStyle(0x7a8a80, 1); g.fillRect(8, 0, 6, 96); g.generateTexture('wall-v', 36, 96);
  g.clear(); g.fillStyle(0xb07a3a, 1); g.fillRoundedRect(2, 4, 36, 32, 4); g.lineStyle(2, 0x7a5020, 1); g.strokeRoundedRect(2, 4, 36, 32, 4); g.lineBetween(20, 4, 20, 36); g.lineBetween(2, 20, 38, 20); g.generateTexture('crate', 40, 40);
  g.clear(); g.fillStyle(0x2f6b4a, 1); g.fillEllipse(18, 22, 30, 20); g.fillStyle(0x3e8a5e, 1); g.fillEllipse(18, 16, 22, 16); g.generateTexture('bush', 36, 32);
  g.clear(); g.fillStyle(0x2a6f8f, 1); g.fillRoundedRect(4, 8, 32, 24, 6); g.fillStyle(0x5ec8e8, 1); g.fillCircle(20, 16, 6); g.fillStyle(0xf4e285, 1); g.fillRect(16, 4, 8, 8); g.generateTexture('supply', 40, 36);
  drawArcher(g, 0x2bb673, 0x1a7a4e); g.generateTexture('player', 40, 40);
  drawArcher(g, 0xe85d4c, 0xb03f34); g.generateTexture('enemy', 40, 40);
  g.clear(); g.fillStyle(0xc9892b, 1); g.fillRect(2, 5, 22, 2); g.fillStyle(0xfff0d0, 1); g.fillTriangle(24, 6, 34, 2, 34, 10); g.fillStyle(0x8b5a2b, 1); g.fillTriangle(2, 6, 0, 2, 0, 10); g.generateTexture('arrow', 36, 12);
  g.clear(); g.fillStyle(0x1a2e28, 0.35); g.fillRoundedRect(0, 0, 40, 6, 2); g.generateTexture('hpbg', 40, 6);
  g.clear(); g.fillStyle(0x3eb489, 1); g.fillRoundedRect(0, 0, 40, 6, 2); g.generateTexture('hpfill', 40, 6);
  g.clear(); g.fillStyle(0xe85d4c, 1); g.fillRoundedRect(0, 0, 40, 6, 2); g.generateTexture('hpfill-enemy', 40, 6);
  g.clear(); g.lineStyle(2, 0xe8a54b, 0.95); g.strokeCircle(16, 16, 12); g.lineBetween(16, 0, 16, 6); g.lineBetween(16, 26, 16, 32); g.lineBetween(0, 16, 6, 16); g.lineBetween(26, 16, 32, 16); g.generateTexture('reticle', 32, 32);
  g.clear(); g.fillStyle(0x1f8a70, 0.14); g.fillCircle(60, 60, 58); g.lineStyle(2, 0x1f8a70, 0.4); g.strokeCircle(60, 60, 58); g.generateTexture('joy-base', 120, 120);
  g.clear(); g.fillStyle(0x3eb489, 0.45); g.fillCircle(28, 28, 26); g.lineStyle(2, 0xffffff, 0.55); g.strokeCircle(28, 28, 26); g.generateTexture('joy-knob', 56, 56);
  g.destroy();
}
function drawArcher(g: Phaser.GameObjects.Graphics, body: number, shade: number): void {
  g.clear(); g.fillStyle(0x000000, 0.18); g.fillEllipse(20, 32, 22, 8);
  g.fillStyle(body, 1); g.fillCircle(20, 18, 13); g.fillStyle(shade, 1); g.fillCircle(20, 18, 8);
  g.lineStyle(3, 0xd4b483, 1); g.beginPath(); g.arc(28, 18, 10, Phaser.Math.DegToRad(-70), Phaser.Math.DegToRad(70), false); g.strokePath();
}
