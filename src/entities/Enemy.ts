import Phaser from 'phaser';
import { ENEMY, MAP } from '../config';
import {
  AiType,
  ARCH,
  ArchDef,
  DifficultyState,
  clampVec,
  dodgeArrowsSteer,
  hasLineOfSight,
  leadAimAngle,
  normalize,
  obstacleAvoidSteer,
  separationSteer,
} from '../ai';
import { Arrow, ArrowPool } from './Arrow';
import { Player } from './Player';
import { applyKnockback, flashSprite, spawnDamageNumber } from '../fx/combatFx';
import { audioBus } from '../utils/audio';

export interface EnemyWorld {
  peers: Enemy[];
  obstacles: { x: number; y: number; radius: number }[];
  getDifficulty: () => DifficultyState;
  tryReserveShot: () => boolean;
}

export interface EnemySpawnOpts {
  aiType?: AiType;
  elite?: boolean;
  world: EnemyWorld;
}

type Phase = 'idle' | 'telegraph';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  hp: number;
  maxHp: number;
  alive = true;
  elite = false;
  aiType: AiType;
  private arch: ArchDef;
  private world: EnemyWorld;
  private fireTimer = 0;
  private wanderTimer = 0;
  private wanderAngle = 0;
  private hurtIFrames = 0;
  private phase: Phase = 'idle';
  private telegraphLeft = 0;
  private telegraphTotal = 1;
  private moveSpeed = 100;
  private freezeLeft = 0;
  private freezeSlow = 1;
  private seed = 0;
  private hpBarBg!: Phaser.GameObjects.Image;
  private hpBar!: Phaser.GameObjects.Image;
  private telRing!: Phaser.GameObjects.Arc;
  private typeMark!: Phaser.GameObjects.Arc;
  private eliteAura?: Phaser.GameObjects.Arc;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private arrows: ArrowPool,
    private player: Player,
    opts: EnemySpawnOpts,
  ) {
    super(scene, x, y, 'enemy');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.aiType = opts.aiType ?? 'shooter';
    this.arch = ARCH[this.aiType];
    this.elite = !!opts.elite;
    this.world = opts.world;
    this.seed = x * 0.013 + y * 0.007;

    const hpMul = this.arch.hp * (this.elite ? Math.min(MAP.eliteHpMult, 1.35) : 1);
    this.maxHp = Math.round(ENEMY.maxHp * hpMul);
    this.hp = this.maxHp;
    this.moveSpeed =
      ENEMY.speed * this.arch.speed * (this.elite ? Math.min(MAP.eliteSpeedMult, 1.12) : 1);

    this.setDepth(3);
    this.setCollideWorldBounds(true);
    this.setTint(this.arch.color);
    if (this.elite) this.setScale(1.2);

    const body = this.body as Phaser.Physics.Arcade.Body;
    const r = ENEMY.radius * (this.elite ? 1.15 : 1);
    body.setCircle(r, 20 - r, 20 - r);
    body.setDrag(550);

    this.fireTimer = Phaser.Math.Between(400, 1200);
    this.wanderAngle = Math.random() * Math.PI * 2;

    this.hpBarBg = scene.add.image(x, y - 26, 'hpbg').setDepth(6);
    this.hpBar = scene.add.image(x, y - 26, 'hpfill-enemy').setDepth(7).setOrigin(0, 0.5);
    this.hpBar.setTint(this.arch.color);
    this.telRing = scene.add
      .arc(x, y, 18, 0, 360, false, this.arch.color, 0.12)
      .setStrokeStyle(3, this.arch.color, 0.9)
      .setDepth(4)
      .setVisible(false);
    this.typeMark = scene.add
      .arc(x, y - 34, 4, 0, 360, false, this.arch.color, 0.95)
      .setDepth(7);
    if (this.elite) {
      this.eliteAura = scene.add
        .arc(x, y, 28, 0, 360, false, this.arch.color, 0.1)
        .setStrokeStyle(2, this.arch.color, 0.7)
        .setDepth(2);
    }
  }

  takeDamage(
    amount: number,
    opts?: { fromX?: number; fromY?: number; knockback?: number; crit?: boolean },
  ): boolean {
    if (!this.alive || this.hurtIFrames > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hurtIFrames = ENEMY.hurtIFramesMs;
    flashSprite(this, opts?.crit ? 90 : 50, opts?.crit ? 0xffe566 : 0xffffff);
    spawnDamageNumber(this.scene, this.x, this.y - 12, amount, !!opts?.crit);
    audioBus.play(opts?.crit ? 'crit' : 'hit');
    if (opts?.fromX != null && opts?.fromY != null && opts.knockback) {
      applyKnockback(
        this.body as Phaser.Physics.Arcade.Body,
        opts.fromX,
        opts.fromY,
        this.x,
        this.y,
        opts.knockback,
      );
    }
    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  applyFreeze(slow: number, durationMs: number): void {
    this.freezeSlow = Math.min(this.freezeSlow, slow);
    this.freezeLeft = Math.max(this.freezeLeft, durationMs);
  }

  private die(): void {
    this.alive = false;
    this.setActive(false).setVisible(false);
    (this.body as Phaser.Physics.Arcade.Body).enable = false;
    this.hpBar.setVisible(false);
    this.hpBarBg.setVisible(false);
    this.telRing.setVisible(false);
    this.typeMark.setVisible(false);
    this.eliteAura?.setVisible(false);
  }

  updateEnemy(delta: number): void {
    if (!this.alive || !this.player.alive) {
      this.syncVisuals();
      return;
    }
    this.hurtIFrames = Math.max(0, this.hurtIFrames - delta);
    if (this.freezeLeft > 0) this.freezeLeft -= delta;
    else this.freezeSlow = 1;

    const diff = this.world.getDifficulty();
    const dx = this.player.x - this.x;
    const dy = this.player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const stealthed =
      typeof this.player.isStealthed === 'function' && this.player.isStealthed();
    const canSee = !stealthed || dist <= MAP.grassRevealRange;

    if (this.phase === 'telegraph') {
      this.telegraphLeft -= delta;
      const t = 1 - this.telegraphLeft / this.telegraphTotal;
      this.telRing.setVisible(true).setPosition(this.x, this.y).setScale(0.85 + t * 0.55);
      this.applyMovement(delta, dist, 0.5);
      if (this.telegraphLeft <= 0) this.finishShot(diff);
      this.syncVisuals();
      return;
    }
    this.telRing.setVisible(false);

    if (canSee && dist < ENEMY.aggroRange) {
      this.setRotation(Math.atan2(dy, dx));
      this.applyMovement(delta, dist, 1);
      this.fireTimer -= delta;
      const range = ENEMY.arrowRange * this.arch.arng;
      const los = hasLineOfSight(
        this.x,
        this.y,
        this.player.x,
        this.player.y,
        this.world.obstacles,
      );
      if (this.fireTimer <= 0 && dist < range * 0.95 && los) this.beginTelegraph(diff);
      else if (this.fireTimer <= 0 && !los) this.fireTimer = 220;
    } else {
      this.wanderTimer -= delta;
      if (this.wanderTimer <= 0) {
        this.wanderAngle = Math.random() * Math.PI * 2;
        this.wanderTimer = Phaser.Math.Between(800, 1800);
      }
      const spd = this.moveSpeed * this.freezeSlow * 0.4;
      (this.body as Phaser.Physics.Arcade.Body).setVelocity(
        Math.cos(this.wanderAngle) * spd,
        Math.sin(this.wanderAngle) * spd,
      );
      this.setRotation(this.wanderAngle);
    }
    this.syncVisuals();
  }

  private beginTelegraph(diff: DifficultyState): void {
    if (!this.world.tryReserveShot()) {
      this.fireTimer = 200;
      return;
    }
    if (this.arrows.countAlive('enemy') >= diff.maxEnemyArrows) {
      this.fireTimer = 250;
      return;
    }
    this.phase = 'telegraph';
    this.telegraphTotal = Math.max(
      180,
      this.arch.tel * diff.telegraphScale * (this.elite ? 0.9 : 1),
    );
    this.telegraphLeft = this.telegraphTotal;
  }

  private finishShot(diff: DifficultyState): void {
    this.phase = 'idle';
    this.telRing.setVisible(false);
    this.fireArrow(diff);
    if (this.arch.special === 'burst') {
      this.scene.time.delayedCall(100, () => {
        if (this.alive) this.fireArrow(diff, 0.1);
      });
      this.scene.time.delayedCall(200, () => {
        if (this.alive) this.fireArrow(diff, 0.1);
      });
    }
    const cd =
      (this.arch.cd / Math.max(0.5, diff.fireRateMul)) * (this.elite ? 0.9 : 1);
    this.fireTimer = Math.max(ENEMY.minFireCooldown, cd) + Phaser.Math.Between(-80, 140);
  }

  private fireArrow(diff: DifficultyState, jitterScale = 1): void {
    if (
      !hasLineOfSight(this.x, this.y, this.player.x, this.player.y, this.world.obstacles)
    ) {
      return;
    }
    const pVel = this.player.getVelocity?.() ?? { x: 0, y: 0 };
    const speed = ENEMY.arrowSpeed * this.arch.aspd * (this.elite ? 1.05 : 1);
    let ang = leadAimAngle(this, this.player, pVel, speed, diff.leadAim);
    ang += Phaser.Math.FloatBetween(-0.1, 0.1) * (1.2 - diff.leadAim) * jitterScale;
    const dmg = Math.round(
      ENEMY.arrowDamage *
        this.arch.admg *
        (this.elite ? Math.min(MAP.eliteDmgMult, 1.2) : 1),
    );
    const opts: Parameters<ArrowPool['spawn']>[0] = {
      x: this.x + Math.cos(ang) * 20,
      y: this.y + Math.sin(ang) * 20,
      angle: ang,
      speed,
      damage: dmg,
      range: ENEMY.arrowRange * this.arch.arng,
      owner: 'enemy',
      knockback: ENEMY.knockback,
      tint: this.arch.color,
    };
    if (this.arch.special === 'slow') {
      opts.effect = 'slow';
      opts.effectDuration = 1400;
      opts.effectStrength = 0.55;
      opts.tint = 0x7ec8d8;
    }
    this.arrows.spawn(opts);
  }

  private applyMovement(_delta: number, dist: number, moveScale: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const speed = this.moveSpeed * this.freezeSlow * moveScale;
    const arch = this.arch;
    let preferMin = arch.distMin;
    let preferMax = arch.distMax;
    if (this.aiType === 'assassin' && this.hp / this.maxHp > 0.4) {
      preferMin = 40;
      preferMax = 110;
    }

    const retreating = this.hp / this.maxHp <= arch.retreatHp;
    let vx = 0;
    let vy = 0;
    if (retreating) {
      const n = normalize(this.x - this.player.x, this.y - this.player.y);
      vx = n.x * speed * 1.05;
      vy = n.y * speed * 1.05;
    } else if (dist > preferMax) {
      const n = normalize(this.player.x - this.x, this.player.y - this.y);
      vx = n.x * speed * (this.aiType === 'chaser' ? 1.1 : 1);
      vy = n.y * speed * (this.aiType === 'chaser' ? 1.1 : 1);
    } else if (dist < preferMin) {
      const n = normalize(this.x - this.player.x, this.y - this.player.y);
      vx = n.x * speed * 0.95;
      vy = n.y * speed * 0.95;
    } else {
      const side = Math.sin(this.scene.time.now / 650 + this.seed) >= 0 ? 1 : -1;
      const px = -(this.player.y - this.y) / dist;
      const py = (this.player.x - this.x) / dist;
      const strafe =
        this.aiType === 'guerrilla' || this.aiType === 'shooter' ? 0.65 : 0.45;
      vx = px * speed * strafe * side;
      vy = py * speed * strafe * side;
    }

    const sep = separationSteer(
      this,
      this.world.peers,
      ENEMY.separationRadius * (this.elite ? 1.2 : 1),
      speed * 0.85,
    );
    const heading =
      vx === 0 && vy === 0
        ? normalize(this.player.x - this.x, this.player.y - this.y)
        : normalize(vx, vy);
    const avoid = obstacleAvoidSteer(this, heading, this.world.obstacles, 90, speed * 0.95);
    const arrowInfos = this.arrows.listAlive().map((a) => {
      const v = a.getVelocity();
      return { x: a.x, y: a.y, vx: v.vx, vy: v.vy, alive: a.alive, owner: a.owner };
    });
    const dodge = dodgeArrowsSteer(this, arrowInfos, 110, speed * 1.2);
    const final = clampVec(
      {
        x: vx + sep.x + avoid.x + dodge.x,
        y: vy + sep.y + avoid.y + dodge.y,
      },
      speed * 1.25,
    );
    body.setVelocity(final.x, final.y);
  }

  private syncVisuals(): void {
    if (!this.alive) return;
    const ratio = Phaser.Math.Clamp(this.hp / this.maxHp, 0, 1);
    this.hpBarBg.setPosition(this.x, this.y - 26);
    this.hpBar.setPosition(this.x - 20, this.y - 26).setScale(ratio, 1);
    this.telRing.setPosition(this.x, this.y);
    this.typeMark.setPosition(this.x, this.y - 34);
    this.eliteAura?.setPosition(this.x, this.y);
  }

  destroy(fromScene?: boolean): void {
    this.hpBarBg?.destroy();
    this.hpBar?.destroy();
    this.telRing?.destroy();
    this.typeMark?.destroy();
    this.eliteAura?.destroy();
    super.destroy(fromScene);
  }
}
