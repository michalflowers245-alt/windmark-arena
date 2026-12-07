import Phaser from 'phaser';
import { MAP, SKILLS, SkillDef, WORLD_H, WORLD_W, XP, xpNeeded } from '../config';
import { Arrow, ArrowPool } from '../entities/Arrow';
import { Enemy, type EnemyWorld } from '../entities/Enemy';
import { Player } from '../entities/Player';
import { getDifficulty, pickAiType } from '../ai';
import {
  ArenaEventSystem, ArenaMapBuilder, BuiltArenaMap, CrateSystem, Minimap, SafeZone, ZoneSystem,
} from '../map';
import { GameOverPanel, HUD, JoystickView, UpgradePanel } from '../ui/HUD';
import { InputSystem } from '../utils/input';
import { audioBus } from '../utils/audio';
import { spawnKillBurst } from '../fx/combatFx';

export class ArenaScene extends Phaser.Scene {
  private player!: Player;
  private enemyGroup!: Phaser.Physics.Arcade.Group;
  private enemies: Enemy[] = [];
  private enemyWorld!: EnemyWorld;
  private lastEnemyShotAt = -Infinity;
  private arrows!: ArrowPool;
  private inputSys!: InputSystem;
  private hud!: HUD;
  private upgradePanel!: UpgradePanel;
  private gameOverPanel!: GameOverPanel;
  private joyView!: JoystickView;
  private map!: BuiltArenaMap;
  private zones!: ZoneSystem;
  private crates!: CrateSystem;
  private safeZone!: SafeZone;
  private eventsSys!: ArenaEventSystem;
  private minimap!: Minimap;
  private elapsed = 0;
  private pausedForUpgrade = false;
  private gameEnded = false;
  private pendingLevelUps = 0;
  private healAcc = 0;

  constructor() { super('Arena'); }

  create(): void {
    this.elapsed = 0; this.pausedForUpgrade = false; this.gameEnded = false;
    this.pendingLevelUps = 0; this.enemies = []; this.healAcc = 0;
    audioBus.unlock();
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.setBackgroundColor(0x0d1a12);

    this.map = ArenaMapBuilder.build(this);
    this.zones = new ZoneSystem(this.map.grassZones, this.map.waterZones, this.map.speedZones, this.map.healZones);
    this.crates = new CrateSystem(this, this.map.crates);
    this.safeZone = new SafeZone(this);
    this.minimap = new Minimap(this);

    this.arrows = new ArrowPool(this);
    this.inputSys = new InputSystem(this);
    this.player = new Player(this, this.map.playerSpawn.x, this.map.playerSpawn.y, this.arrows, this.inputSys);
    this.enemyGroup = this.physics.add.group({ runChildUpdate: false });
    this.enemyWorld = {
      peers: this.enemies,
      obstacles: this.map.walls.getChildren()
        .filter((obstacle) => obstacle.active)
        .map((obstacle) => {
          const image = obstacle as Phaser.GameObjects.Image;
          return {
            x: image.x,
            y: image.y,
            radius: Math.max(image.displayWidth, image.displayHeight) / 2,
          };
        }),
      getDifficulty: () => getDifficulty(this.elapsed),
      tryReserveShot: () => {
        const difficulty = getDifficulty(this.elapsed);
        if (this.elapsed - this.lastEnemyShotAt < difficulty.globalShotGapMs) return false;
        this.lastEnemyShotAt = this.elapsed;
        return true;
      },
    };
    this.spawnFromMap();

    this.eventsSys = new ArenaEventSystem(
      this, this.zones,
      (x, y) => this.spawnEnemyAt(x, y, true),
      (x, y) => this.dropSupply(x, y),
      (x, y) => this.arrowRain(x, y),
    );

    this.physics.add.collider(this.player, this.map.walls);
    this.physics.add.collider(this.player, this.map.crates);
    this.physics.add.collider(this.enemyGroup, this.map.walls);
    this.physics.add.collider(this.enemyGroup, this.map.crates);
    this.physics.add.collider(this.arrows.getGroup(), this.map.walls, (a) => {
      const arrow = a as Arrow;
      if (arrow.alive && !arrow.stuck) { audioBus.play('wall'); arrow.hitWall(); }
    });
    this.physics.add.collider(this.arrows.getGroup(), this.map.crates, (a, c) => {
      const arrow = a as Arrow;
      if (!arrow.alive || arrow.stuck) return;
      const drop = this.crates.hitSprite(c as Phaser.GameObjects.GameObject, arrow.damage);
      audioBus.play('wall'); arrow.hitWall();
      if (drop) this.applyCrateDrop(drop.kind, drop.amount);
    });
    this.physics.add.overlap(this.arrows.getGroup(), this.player, (a) => this.onArrowHitPlayer(a as Arrow));
    this.physics.add.overlap(this.arrows.getGroup(), this.enemyGroup, (a, e) => this.onArrowHitEnemy(a as Arrow, e as Enemy));

    this.hud = new HUD(this);
    this.upgradePanel = new UpgradePanel(this);
    this.gameOverPanel = new GameOverPanel(this);
    this.joyView = new JoystickView(this);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    const touch = this.sys.game.device.input.touch || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.hud.setTip(touch
      ? '左摇杆移动 · 右摇杆瞄准射击 · 双击左摇杆冲刺'
      : 'WASD 移动 · 鼠标瞄准 · 按住左键蓄力射击 · Shift 冲刺 · 草丛潜行');
    this.time.delayedCall(10000, () => this.hud.setTip(''));
    this.events.once('shutdown', () => this.cleanup());
  }

  private spawnFromMap(): void {
    let spawned = 0;
    const target = getDifficulty(this.elapsed).targetAlive;
    for (const sp of this.map.enemySpawns) {
      if (spawned >= target) break;
      if (Phaser.Math.Distance.Between(sp.x, sp.y, this.player.x, this.player.y) < MAP.spawnSafeDist) continue;
      this.spawnEnemyAt(sp.x, sp.y, sp.elite); spawned += 1;
    }
    while (spawned < target) {
      const x = Phaser.Math.Between(300, WORLD_W - 300);
      const y = Phaser.Math.Between(300, WORLD_H - 300);
      if (Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) < MAP.spawnSafeDist) continue;
      this.spawnEnemyAt(x, y, false); spawned += 1;
    }
  }

  private spawnEnemyAt(x: number, y: number, elite?: boolean): void {
    const difficulty = getDifficulty(this.elapsed);
    const enemy = new Enemy(this, x, y, this.arrows, this.player, {
      aiType: pickAiType(difficulty.typeWeights),
      elite: elite ?? Math.random() < difficulty.eliteChance,
      world: this.enemyWorld,
    });
    this.enemies.push(enemy); this.enemyGroup.add(enemy);
  }

  private dropSupply(x: number, y: number): void {
    const sprite = this.add.image(x, y, 'supply').setDepth(2).setScale(1.15);
    this.map.supplies.push({ x, y, taken: false, sprite });
    this.hud.announce('补给箱落地');
  }

  private arrowRain(cx: number, cy: number): void {
    for (let i = 0; i < 10; i++) {
      this.time.delayedCall(i * 90, () => {
        const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const r = Phaser.Math.Between(20, 120);
        this.arrows.spawn({
          x: cx + Math.cos(ang) * r, y: cy - 180,
          angle: Math.PI / 2 + Phaser.Math.FloatBetween(-0.2, 0.2),
          speed: 420, damage: 12, range: 500, owner: 'enemy', tint: 0xffb347,
        });
      });
    }
  }

  private applyCrateDrop(kind: 'xp' | 'heal' | 'buff', amount?: number): void {
    if (kind === 'xp') { this.grantXp(amount ?? XP.crateDrop); this.hud.announce(`+${amount ?? XP.crateDrop} 经验`); }
    else if (kind === 'heal') { this.player.heal(amount ?? MAP.crateHeal); this.hud.announce('回复生命'); }
    else { this.player.applySpeedBuff(); this.hud.announce('迅捷增益'); }
  }

  private pickupSupplies(): void {
    for (const s of this.map.supplies) {
      if (s.taken) continue;
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, s.x, s.y) > 36) continue;
      s.taken = true; s.sprite?.destroy();
      this.player.heal(MAP.supplyHeal); this.grantXp(MAP.supplyXp);
      audioBus.play('ui'); this.hud.announce('拾取补给');
    }
  }

  private onArrowHitPlayer(arrow: Arrow): void {
    if (!arrow.alive || arrow.stuck || arrow.owner !== 'enemy' || !this.player.alive) return;
    if (arrow.hitTargets.has(this.player)) return;
    arrow.hitTargets.add(this.player);
    this.player.takeDamage(arrow.damage, arrow.x, arrow.y);
    arrow.onHit(); this.cameras.main.shake(80, 0.004); audioBus.play('hit');
    if (!this.player.alive) this.endGame();
  }

  private onArrowHitEnemy(arrow: Arrow, enemy: Enemy): void {
    if (!arrow.alive || arrow.stuck || arrow.owner !== 'player' || !enemy.alive) return;
    if (arrow.hitTargets.has(enemy)) return;
    arrow.hitTargets.add(enemy);
    const killed = enemy.takeDamage(arrow.damage, { fromX: arrow.x, fromY: arrow.y, knockback: arrow.knockback, crit: arrow.crit });
    arrow.onHit(); audioBus.play(arrow.crit || arrow.isCrit ? 'crit' : 'hit');
    if (killed) {
      this.player.kills += 1; spawnKillBurst(this, enemy.x, enemy.y);
      this.grantXp(XP.perKill * (enemy.elite ? 2 : 1));
    }
  }

  private grantXp(amount: number): void {
    if (!this.player.alive || this.gameEnded) return;
    this.player.xp += amount;
    let need = xpNeeded(this.player.level);
    while (this.player.xp >= need) {
      this.player.xp -= need; this.player.level += 1; this.pendingLevelUps += 1;
      need = xpNeeded(this.player.level);
    }
    if (this.pendingLevelUps > 0 && !this.pausedForUpgrade) this.openUpgrade();
  }

  private openUpgrade(): void {
    if (this.gameEnded || this.pendingLevelUps <= 0) return;
    this.pausedForUpgrade = true; this.inputSys.setBlocked(true); this.physics.pause();
    this.pendingLevelUps -= 1;
    this.upgradePanel.show(this.pickSkills(3), (skill) => {
      skill.apply(this.player.stats); audioBus.play('ui');
      if (this.pendingLevelUps > 0) this.openUpgrade();
      else { this.pausedForUpgrade = false; this.inputSys.setBlocked(false); this.physics.resume(); }
    });
  }

  private pickSkills(n: number): SkillDef[] {
    const pool = [...SKILLS]; Phaser.Utils.Array.Shuffle(pool);
    return pool.slice(0, Math.min(n, pool.length));
  }

  private endGame(): void {
    if (this.gameEnded) return;
    this.gameEnded = true; this.inputSys.setBlocked(true); this.physics.pause(); this.upgradePanel.hide();
    this.gameOverPanel.show({
      elapsedMs: this.elapsed, level: this.player.level, kills: this.player.kills,
      onRestart: () => this.scene.restart(), onMenu: () => this.scene.start('Menu'),
    });
  }

  update(_time: number, delta: number): void {
    if (this.gameEnded) return;
    this.inputSys.update();
    this.joyView.sync(this.inputSys.getMoveStickVisual(), this.inputSys.getAimStickVisual());
    if (this.pausedForUpgrade) { this.refreshHud(); return; }
    this.elapsed += delta; this.player.update(_time, delta);

    const z = this.zones.query(this.player.x, this.player.y);
    this.player.inGrass = z.grass; this.player.zoneSpeedMult = 1;
    if (z.water) this.player.zoneSpeedMult *= MAP.waterSpeedMult;
    if (z.speed) this.player.zoneSpeedMult *= 1.35;
    if (z.heal) { this.healAcc += delta; if (this.healAcc >= 500) { this.healAcc = 0; this.player.heal(3); } }
    else this.healAcc = 0;

    const zoneDmg = this.safeZone.update(delta, this.player.x, this.player.y);
    if (zoneDmg > 0) { this.player.takeDamage(zoneDmg); if (!this.player.alive) this.endGame(); }

    this.eventsSys.update(delta); this.pickupSupplies();
    for (const e of this.enemies) {
      if (!e.alive) continue; e.updateEnemy(delta);
      if (Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y) < MAP.discoveryRange) {
        this.minimap.noteEnemy(e, e.x, e.y, this.time.now);
      }
    }
    if (this.enemies.filter((e) => e.alive).length < getDifficulty(this.elapsed).targetAlive) {
      const x = Phaser.Math.Between(300, WORLD_W - 300), y = Phaser.Math.Between(300, WORLD_H - 300);
      if (Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) >= MAP.spawnSafeDist * 0.7) {
        this.spawnEnemyAt(x, y);
      }
    }
    this.minimap.update(this.player.x, this.player.y, this.safeZone, this.map.supplies, this.time.now);
    this.refreshHud();
  }

  private refreshHud(): void {
    this.hud.update(this.player.stats.hp, this.player.stats.maxHp, this.player.xp, xpNeeded(this.player.level), this.player.level, this.player.kills, this.elapsed);
  }

  private cleanup(): void {
    this.inputSys?.destroy(); this.hud?.destroy(); this.upgradePanel?.destroy();
    this.gameOverPanel?.destroy(); this.joyView?.destroy(); this.safeZone?.destroy();
    this.eventsSys?.destroy(); this.minimap?.destroy();
  }
}
