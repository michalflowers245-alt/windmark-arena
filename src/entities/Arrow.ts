import Phaser from 'phaser';
import { ARROW } from '../config';

export type ArrowOwner = 'player' | 'enemy';

export type ArrowEffect = 'none' | 'slow';

export interface ArrowSpawnOpts {
  x: number; y: number; angle: number; speed: number; damage: number; range: number;
  owner: ArrowOwner; pierce?: number; bounce?: number; crit?: boolean; knockback?: number; tint?: number;
  effect?: ArrowEffect; effectDuration?: number; effectStrength?: number;
}

export class Arrow extends Phaser.Physics.Arcade.Sprite {
  owner: ArrowOwner = 'player';
  damage = 10; pierce = 0; bounce = 0; crit = false; knockback = 0;
  effect: ArrowEffect = 'none';
  effectDuration = 0;
  effectStrength = 1;
  hitTargets = new Set<object>();
  alive = false; stuck = false;
  private traveled = 0; private maxRange = 500; private lastX = 0; private lastY = 0;
  private stickTimer?: Phaser.Time.TimerEvent;

  get isCrit(): boolean { return this.crit; }
  set isCrit(v: boolean) { this.crit = v; }

  getVelocity(): { vx: number; vy: number } {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (!body) return { vx: 0, vy: 0 };
    return { vx: body.velocity.x, vy: body.velocity.y };
  }

  constructor(scene: Phaser.Scene, x = 0, y = 0) {
    super(scene, x, y, 'arrow');
    scene.add.existing(this); scene.physics.add.existing(this);
    this.setDepth(5); this.setActive(false).setVisible(false);
    (this.body as Phaser.Physics.Arcade.Body).enable = false;
  }

  fire(opts: ArrowSpawnOpts): void {
    this.clearStickTimer();
    this.owner = opts.owner; this.damage = opts.damage;
    this.pierce = opts.pierce ?? 0; this.bounce = opts.bounce ?? 0;
    this.crit = !!opts.crit; this.knockback = opts.knockback ?? 0;
    this.effect = opts.effect ?? 'none';
    this.effectDuration = opts.effectDuration ?? 0;
    this.effectStrength = opts.effectStrength ?? 1;
    this.maxRange = opts.range; this.traveled = 0; this.alive = true; this.stuck = false;
    this.hitTargets.clear(); this.setAlpha(1);
    this.setPosition(opts.x, opts.y); this.setRotation(opts.angle);
    this.setTint(opts.tint ?? (opts.owner === 'player' ? ARROW.playerColor : ARROW.enemyColor));
    this.setActive(true).setVisible(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true; body.moves = true; body.setAllowGravity(false);
    body.setSize(18, 6); body.setOffset(8, 3);
    body.setVelocity(Math.cos(opts.angle) * opts.speed, Math.sin(opts.angle) * opts.speed);
    this.lastX = opts.x; this.lastY = opts.y;
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (!this.alive || this.stuck) return;
    this.traveled += Math.hypot(this.x - this.lastX, this.y - this.lastY);
    this.lastX = this.x; this.lastY = this.y;
    if (this.traveled >= this.maxRange) this.despawn();
  }

  onHit(): void {
    if (this.pierce > 0) { this.pierce -= 1; return; }
    this.despawn();
  }

  redirect(angle: number, speed?: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const spd = speed ?? (Math.hypot(body.velocity.x, body.velocity.y) || 400);
    this.setRotation(angle);
    body.setVelocity(Math.cos(angle) * spd, Math.sin(angle) * spd);
  }

  hitWall(): void {
    if (!this.alive || this.stuck) return;
    if (this.bounce > 0) {
      this.bounce -= 1;
      const body = this.body as Phaser.Physics.Arcade.Body;
      const spd = Math.hypot(body.velocity.x, body.velocity.y) * 0.9;
      this.redirect(this.rotation + Math.PI + Phaser.Math.FloatBetween(-0.35, 0.35), spd);
      this.hitTargets.clear();
      return;
    }
    this.stickInWall();
  }

  stickInWall(): void {
    if (!this.alive) return;
    this.stuck = true; this.alive = false;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.stop(); body.enable = false; body.moves = false;
    this.x += Math.cos(this.rotation) * 4; this.y += Math.sin(this.rotation) * 4;
    this.clearStickTimer();
    this.stickTimer = this.scene.time.delayedCall(ARROW.stickMs, () => {
      if (!this.active) return;
      this.scene.tweens.add({ targets: this, alpha: 0, duration: 220, onComplete: () => this.despawn() });
    });
  }

  despawn(): void {
    this.clearStickTimer();
    this.alive = false; this.stuck = false; this.hitTargets.clear();
    this.setActive(false).setVisible(false).setAlpha(1);
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) { body.stop(); body.enable = false; body.moves = true; }
  }

  private clearStickTimer(): void {
    if (this.stickTimer) { this.stickTimer.remove(false); this.stickTimer = undefined; }
  }
}

export class ArrowPool {
  private group: Phaser.Physics.Arcade.Group;
  constructor(scene: Phaser.Scene) {
    this.group = scene.physics.add.group({ classType: Arrow, maxSize: 160, runChildUpdate: true });
  }
  getGroup() { return this.group; }
  countAlive(owner?: ArrowOwner): number {
    let n = 0;
    for (const c of this.group.getChildren()) {
      const a = c as Arrow;
      if (a.alive && !a.stuck && (!owner || a.owner === owner)) n++;
    }
    return n;
  }
  listAlive(): Arrow[] {
    return this.group.getChildren().filter((c) => {
      const a = c as Arrow;
      return a.alive && !a.stuck;
    }) as Arrow[];
  }
  spawn(opts: ArrowSpawnOpts): Arrow | null {
    const arrow = this.group.get() as Arrow | null;
    if (!arrow) return null;
    arrow.despawn(); arrow.fire(opts); return arrow;
  }
}
