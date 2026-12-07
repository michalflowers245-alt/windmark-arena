import Phaser from 'phaser';
export function spawnDamageNumber(scene: Phaser.Scene, x: number, y: number, amount: number, crit: boolean): void {
  const text = scene.add.text(x, y - 10, crit ? `${Math.round(amount)}!` : `${Math.round(amount)}`, {
    fontFamily: 'Georgia, "Songti SC", serif', fontSize: crit ? '20px' : '15px', color: crit ? '#ffe566' : '#f0e6c8', stroke: '#1a1208', strokeThickness: 3,
  }).setOrigin(0.5).setDepth(30);
  scene.tweens.add({ targets: text, y: y - 40, alpha: 0, duration: crit ? 650 : 480, ease: 'Cubic.Out', onComplete: () => text.destroy() });
}
export function flashSprite(sprite: Phaser.GameObjects.Sprite, ms = 60, color = 0xffffff): void {
  sprite.setTintFill(color); sprite.scene.time.delayedCall(ms, () => { if (sprite.active) sprite.clearTint(); });
}
export function spawnKillBurst(scene: Phaser.Scene, x: number, y: number): void {
  const g = scene.add.graphics().setDepth(20); g.fillStyle(0xf4e285, 0.55); g.fillCircle(x, y, 8);
  scene.tweens.add({ targets: g, alpha: 0, scale: 2.2, duration: 280, onComplete: () => g.destroy() });
}
export function applyKnockback(body: Phaser.Physics.Arcade.Body, fromX: number, fromY: number, x: number, y: number, force: number): void {
  const dx = x - fromX, dy = y - fromY; const len = Math.hypot(dx, dy) || 1;
  body.setVelocity((dx / len) * force, (dy / len) * force);
}
