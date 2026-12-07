import Phaser from 'phaser';
import { PLAYER, MAP, chargeDamageMult, chargeSpeedMult, createBasePlayerStats, PlayerStats } from '../config';
import { ArrowPool } from './Arrow';
import { InputSystem } from '../utils/input';
import { audioBus } from '../utils/audio';
import { applyKnockback, flashSprite } from '../fx/combatFx';

export class Player extends Phaser.Physics.Arcade.Sprite {
  stats: PlayerStats = createBasePlayerStats();
  level = 1; xp = 0; kills = 0; alive = true; chargeRatio = 0;
  zoneSpeedMult = 1; inGrass = false; revealTimer = 0;
  private fireCooldownLeft = 0; private aimAngle = 0;
  private charging = false; private chargeMs = 0; private chargeReadyPlayed = false;
  private hurtIFrames = 0; private speedBuffMult = 1; private speedBuffLeft = 0; private dashCd = 0;
  private hpBarBg!: Phaser.GameObjects.Image; private hpBar!: Phaser.GameObjects.Image;
  private reticle!: Phaser.GameObjects.Image;
  private chargeBarBg!: Phaser.GameObjects.Rectangle; private chargeBar!: Phaser.GameObjects.Rectangle;
  private drawRing!: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number, private arrows: ArrowPool, private inputSys: InputSystem) {
    super(scene, x, y, 'player');
    scene.add.existing(this); scene.physics.add.existing(this);
    this.stats = createBasePlayerStats();
    this.setDepth(4); this.setCollideWorldBounds(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(PLAYER.radius, 20 - PLAYER.radius, 20 - PLAYER.radius);
    body.setMaxSpeed(this.stats.speed); body.setDrag(this.stats.drag, this.stats.drag);
    this.hpBarBg = scene.add.image(x, y - 28, 'hpbg').setDepth(6);
    this.hpBar = scene.add.image(x, y - 28, 'hpfill').setDepth(7).setOrigin(0, 0.5);
    this.reticle = scene.add.image(x, y, 'reticle').setDepth(8).setAlpha(0.85);
    this.chargeBarBg = scene.add.rectangle(x, y - 40, 36, 5, 0x0a1a12, 0.75).setDepth(8).setVisible(false);
    this.chargeBar = scene.add.rectangle(x - 18, y - 40, 36, 5, 0xf4e285, 0.95).setOrigin(0, 0.5).setDepth(9).setVisible(false);
    this.drawRing = scene.add.graphics().setDepth(5).setVisible(false);
  }

  getAimAngle(): number { return this.aimAngle; }
  getVelocity(): { x: number; y: number } {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (!body) return { x: 0, y: 0 };
    return { x: body.velocity.x, y: body.velocity.y };
  }
  isStealthed(): boolean { return this.inGrass && this.revealTimer <= 0 && this.alive; }
  expose(ms = 900): void { this.revealTimer = Math.max(this.revealTimer, ms); this.setAlpha(1); }
  applySpeedBuff(mult = MAP.crateBuffSpeed, ms = MAP.crateBuffMs): void { this.speedBuffMult = mult; this.speedBuffLeft = ms; }
  applySlow(factor: number, durationMs: number): void {
    if (!this.alive) return;
    this.speedBuffMult = Math.min(this.speedBuffMult, factor);
    this.speedBuffLeft = Math.max(this.speedBuffLeft, durationMs);
  }
  heal(amount: number): void { if (!this.alive) return; this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + amount); }

  takeDamage(amount: number, fromX?: number, fromY?: number): void {
    if (!this.alive || this.hurtIFrames > 0) return;
    this.expose(1200);
    this.stats.hp = Math.max(0, this.stats.hp - amount);
    this.hurtIFrames = 220;
    flashSprite(this, 70);
    if (fromX != null && fromY != null) {
      applyKnockback(this.body as Phaser.Physics.Arcade.Body, fromX, fromY, this.x, this.y, PLAYER.knockback * 0.55);
    }
    if (this.stats.hp <= 0) this.die();
  }

  private die(): void {
    this.alive = false; this.setAlpha(0.35);
    (this.body as Phaser.Physics.Arcade.Body).enable = false;
    this.reticle.setVisible(false); this.hideChargeUi();
  }

  update(_time: number, delta: number): void {
    if (!this.alive) { this.syncBars(); return; }
    this.hurtIFrames = Math.max(0, this.hurtIFrames - delta);
    this.fireCooldownLeft = Math.max(0, this.fireCooldownLeft - delta);
    this.dashCd = Math.max(0, this.dashCd - delta);
    this.revealTimer = Math.max(0, this.revealTimer - delta);
    if (this.speedBuffLeft > 0) { this.speedBuffLeft -= delta; if (this.speedBuffLeft <= 0) this.speedBuffMult = 1; }
    const body = this.body as Phaser.Physics.Arcade.Body;
    const speed = this.stats.speed * this.zoneSpeedMult * this.speedBuffMult;
    body.setMaxSpeed(speed * 1.35);
    body.setVelocity(this.inputSys.moveAxis.x * speed, this.inputSys.moveAxis.y * speed);
    if (this.inputSys.wantDash) {
      this.inputSys.consumeDash();
      const ax = this.inputSys.moveAxis.x, ay = this.inputSys.moveAxis.y;
      if (this.dashCd <= 0 && (ax || ay)) {
        const len = Math.hypot(ax, ay) || 1;
        body.setVelocity((ax / len) * speed * 2.4, (ay / len) * speed * 2.4);
        this.dashCd = 700; this.expose(400);
      }
    }
    if (this.inputSys.aimActive || this.inputSys.aimAxis.x || this.inputSys.aimAxis.y) {
      const { x: ax, y: ay } = this.inputSys.aimAxis;
      if (ax || ay) this.aimAngle = Math.atan2(ay, ax);
    } else {
      this.aimAngle = Math.atan2(this.inputSys.mouseWorld.y - this.y, this.inputSys.mouseWorld.x - this.x);
    }
    this.setRotation(this.aimAngle);
    this.reticle.setPosition(this.x + Math.cos(this.aimAngle) * 70, this.y + Math.sin(this.aimAngle) * 70);
    this.reticle.setRotation(this.aimAngle);
    this.updateCharge(delta);
    this.setAlpha(this.isStealthed() ? 0.45 : 1);
    this.syncBars(); this.syncChargeUi();
  }

  private updateCharge(delta: number): void {
    const want = this.inputSys.wantShoot;
    if (want) {
      if (!this.charging && this.fireCooldownLeft <= 0) {
        this.charging = true; this.chargeMs = 0; this.chargeReadyPlayed = false; audioBus.play('draw');
      }
      if (this.charging) {
        this.chargeMs = Math.min(this.stats.chargeMaxMs, this.chargeMs + delta);
        this.chargeRatio = this.chargeMs / this.stats.chargeMaxMs;
        if (this.chargeRatio >= 1 && !this.chargeReadyPlayed) { this.chargeReadyPlayed = true; audioBus.play('charge_ready'); }
      }
    } else if (this.charging) this.releaseShot();
  }

  private releaseShot(): void {
    if (this.fireCooldownLeft > 0) { this.cancelCharge(); return; }
    this.shoot(this.chargeRatio); this.fireCooldownLeft = this.stats.fireCooldown; this.cancelCharge();
  }

  private cancelCharge(): void {
    this.charging = false; this.chargeMs = 0; this.chargeRatio = 0; this.chargeReadyPlayed = false; this.hideChargeUi();
  }

  private shoot(charge: number): void {
    this.expose(700);
    const base = this.aimAngle;
    const speed = this.stats.arrowSpeed * chargeSpeedMult(charge);
    const baseDmg = this.stats.arrowDamage * chargeDamageMult(charge);
    audioBus.play('release', { volume: 0.16 + charge * 0.12 });
    const spreads = [0];
    for (let i = 0; i < this.stats.multishot; i++) { const a = 0.18 * (i + 1); spreads.push(a, -a); }
    for (const off of spreads) {
      const ang = base + off;
      const isCrit = Math.random() < this.stats.critChance;
      const damage = Math.round(baseDmg * (isCrit ? this.stats.critMult : 1));
      this.arrows.spawn({
        x: this.x + Math.cos(ang) * 22, y: this.y + Math.sin(ang) * 22,
        angle: ang, speed, damage, range: this.stats.arrowRange * (0.85 + 0.2 * charge),
        owner: 'player', pierce: this.stats.pierce, crit: isCrit,
        knockback: this.stats.knockback * (0.7 + 0.5 * charge),
      });
    }
  }

  private syncChargeUi(): void {
    const show = this.charging && this.chargeRatio > 0.02;
    this.chargeBarBg.setVisible(show); this.chargeBar.setVisible(show); this.drawRing.setVisible(show);
    if (!show) { this.drawRing.clear(); return; }
    const col = this.chargeRatio >= 1 ? 0xffe566 : 0xf4e285;
    this.chargeBarBg.setPosition(this.x, this.y - 40);
    this.chargeBar.setPosition(this.x - 18, this.y - 40);
    this.chargeBar.width = 36 * this.chargeRatio; this.chargeBar.setFillStyle(col, 0.95);
    const r = 20 + this.chargeRatio * 6;
    this.drawRing.clear();
    this.drawRing.lineStyle(3, col, 0.45 + this.chargeRatio * 0.5);
    this.drawRing.beginPath();
    this.drawRing.arc(this.x, this.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.chargeRatio, false);
    this.drawRing.strokePath();
  }

  private hideChargeUi(): void {
    this.chargeBarBg.setVisible(false); this.chargeBar.setVisible(false);
    this.drawRing.clear(); this.drawRing.setVisible(false);
  }

  private syncBars(): void {
    const ratio = Phaser.Math.Clamp(this.stats.hp / this.stats.maxHp, 0, 1);
    this.hpBarBg.setPosition(this.x, this.y - 28);
    this.hpBar.setPosition(this.x - 20, this.y - 28);
    this.hpBar.setScale(ratio, 1);
    this.hpBar.setVisible(this.alive); this.hpBarBg.setVisible(this.alive);
  }

  destroy(fromScene?: boolean): void {
    this.hpBarBg?.destroy(); this.hpBar?.destroy(); this.reticle?.destroy();
    this.chargeBarBg?.destroy(); this.chargeBar?.destroy(); this.drawRing?.destroy();
    super.destroy(fromScene);
  }
}
