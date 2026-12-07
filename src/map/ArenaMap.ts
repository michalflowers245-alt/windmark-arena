import Phaser from 'phaser';
import { ENEMY, MAP, SAFE_ZONE, WORLD_H, WORLD_W, XP } from '../config';

export interface SpawnPoint { x: number; y: number; elite?: boolean; }
export interface SupplyMarker { x: number; y: number; taken: boolean; sprite?: Phaser.GameObjects.Image; }
export interface CrateDrop { kind: 'xp' | 'heal' | 'buff'; x: number; y: number; amount?: number; }
export interface BuiltArenaMap {
  walls: Phaser.Physics.Arcade.StaticGroup;
  crates: Phaser.Physics.Arcade.StaticGroup;
  grassZones: Phaser.Geom.Rectangle[];
  waterZones: Phaser.Geom.Rectangle[];
  speedZones: Phaser.Geom.Rectangle[];
  healZones: Phaser.Geom.Rectangle[];
  playerSpawn: SpawnPoint;
  enemySpawns: SpawnPoint[];
  supplies: SupplyMarker[];
  pillars: Phaser.GameObjects.Image[];
  decor: Phaser.GameObjects.GameObject[];
}
type ZoneKind = 'grass' | 'water' | 'speed' | 'heal';

export class ZoneSystem {
  constructor(private grass: Phaser.Geom.Rectangle[], private water: Phaser.Geom.Rectangle[], private speed: Phaser.Geom.Rectangle[], private heal: Phaser.Geom.Rectangle[]) {}
  private hit(z: Phaser.Geom.Rectangle[], x: number, y: number) { return z.some((r) => r.contains(x, y)); }
  inGrass(x: number, y: number) { return this.hit(this.grass, x, y); }
  inWater(x: number, y: number) { return this.hit(this.water, x, y); }
  inSpeed(x: number, y: number) { return this.hit(this.speed, x, y); }
  inHeal(x: number, y: number) { return this.hit(this.heal, x, y); }
  query(x: number, y: number) { return { grass: this.inGrass(x,y), water: this.inWater(x,y), speed: this.inSpeed(x,y), heal: this.inHeal(x,y) }; }
  addZone(kind: ZoneKind, rect: Phaser.Geom.Rectangle) {
    if (kind === 'grass') this.grass.push(rect);
    else if (kind === 'water') this.water.push(rect);
    else if (kind === 'speed') this.speed.push(rect);
    else this.heal.push(rect);
  }
}

interface CrateState { sprite: Phaser.Physics.Arcade.Image; hp: number; broken: boolean; }
export class CrateSystem {
  private crates: CrateState[] = [];
  constructor(private scene: Phaser.Scene, group: Phaser.Physics.Arcade.StaticGroup) {
    group.getChildren().forEach((obj) => this.crates.push({ sprite: obj as Phaser.Physics.Arcade.Image, hp: 28, broken: false }));
  }
  hitSprite(sprite: Phaser.GameObjects.GameObject, amount = 28): CrateDrop | null {
    const c = this.crates.find((k) => k.sprite === sprite && !k.broken);
    if (!c) return null;
    c.hp -= amount;
    c.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(50, () => { if (c.sprite.active && !c.broken) c.sprite.clearTint(); });
    if (c.hp > 0) return null;
    c.broken = true;
    const x = c.sprite.x, y = c.sprite.y;
    c.sprite.destroy();
    const roll = Math.random();
    if (roll < 0.4) return { kind: 'xp', x, y, amount: XP.crateDrop };
    if (roll < 0.75) return { kind: 'heal', x, y, amount: MAP.crateHeal };
    return { kind: 'buff', x, y };
  }
}

export class SafeZone {
  private gfx: Phaser.GameObjects.Graphics;
  private warnText: Phaser.GameObjects.Text;
  radius: number; cx = WORLD_W / 2; cy = WORLD_H / 2; private elapsed = 0; outside = false;
  constructor(private scene: Phaser.Scene) {
    this.radius = SAFE_ZONE.startRadius;
    this.gfx = scene.add.graphics().setDepth(1);
    this.warnText = scene.add.text(0, 0, '离开安全区！', { fontFamily: 'Georgia, "Songti SC", serif', fontSize: '16px', color: '#e07a5f' }).setOrigin(0.5).setDepth(25).setVisible(false).setShadow(0, 1, '#000', 4);
    this.draw();
  }
  update(delta: number, px: number, py: number): number {
    this.elapsed += delta;
    const t = Math.max(0, this.elapsed - SAFE_ZONE.graceMs);
    const u = Math.min(1, t / SAFE_ZONE.shrinkMs);
    this.radius = Phaser.Math.Linear(SAFE_ZONE.startRadius, SAFE_ZONE.endRadius, u);
    this.draw();
    this.outside = Phaser.Math.Distance.Between(px, py, this.cx, this.cy) > this.radius;
    this.warnText.setVisible(this.outside);
    if (this.outside) { this.warnText.setPosition(px, py - 48); return (SAFE_ZONE.dps * delta) / 1000; }
    return 0;
  }
  private draw() {
    this.gfx.clear();
    this.gfx.lineStyle(3, 0xf4e285, 0.55); this.gfx.strokeCircle(this.cx, this.cy, this.radius);
    this.gfx.lineStyle(1, 0xe07a5f, 0.2); this.gfx.strokeCircle(this.cx, this.cy, this.radius + 18);
  }
  destroy() { this.gfx.destroy(); this.warnText.destroy(); }
}

type EventKind = 'arrow_rain' | 'supply_drop' | 'heal_zone' | 'elite_spawn' | 'speed_zone';
export class ArenaEventSystem {
  private nextAt = 18000; private elapsed = 0; private label: Phaser.GameObjects.Text;
  constructor(private scene: Phaser.Scene, private zones: ZoneSystem, private onElite: (x:number,y:number)=>void, private onSupply: (x:number,y:number)=>void, private onArrowRain: (x:number,y:number)=>void) {
    this.label = scene.add.text(scene.scale.width/2, 64, '', { fontFamily: 'Georgia, "Songti SC", serif', fontSize: '18px', color: '#f4e285' }).setOrigin(0.5).setScrollFactor(0).setDepth(110).setAlpha(0).setShadow(0,2,'#000',4);
  }
  update(delta: number) {
    this.elapsed += delta;
    if (this.elapsed < this.nextAt) return;
    this.nextAt = this.elapsed + Phaser.Math.Between(22000, 38000);
    const kinds: EventKind[] = ['arrow_rain','supply_drop','heal_zone','elite_spawn','speed_zone'];
    this.trigger(kinds[Phaser.Math.Between(0, kinds.length-1)]);
  }
  private announce(msg: string) {
    this.label.setText(msg); this.label.setAlpha(1);
    this.scene.tweens.add({ targets: this.label, alpha: 0, delay: 2200, duration: 600 });
  }
  private trigger(kind: EventKind) {
    const x = Phaser.Math.Between(280, WORLD_W-280), y = Phaser.Math.Between(280, WORLD_H-280);
    if (kind === 'arrow_rain') { this.announce('箭雨降临'); this.onArrowRain(x,y); }
    else if (kind === 'supply_drop') { this.announce('空投补给'); this.onSupply(x,y); }
    else if (kind === 'heal_zone') {
      this.announce('治愈区域出现'); this.zones.addZone('heal', new Phaser.Geom.Rectangle(x-90,y-90,180,180));
      const g = this.scene.add.graphics().setDepth(1); g.fillStyle(0x3ecf8e,0.18); g.fillCircle(x,y,90);
      this.scene.tweens.add({ targets: g, alpha: 0, delay: 16000, duration: 800, onComplete: () => g.destroy() });
    } else if (kind === 'elite_spawn') { this.announce('精英现身'); this.onElite(x,y); }
    else {
      this.announce('疾风领域'); const rect = new Phaser.Geom.Rectangle(x-100,y-70,200,140); this.zones.addZone('speed', rect);
      const g = this.scene.add.graphics().setDepth(1); g.fillStyle(0x5ec8e8,0.16); g.fillRect(rect.x,rect.y,rect.width,rect.height);
      this.scene.tweens.add({ targets: g, alpha: 0, delay: 14000, duration: 700, onComplete: () => g.destroy() });
    }
  }
  destroy() { this.label.destroy(); }
}

export class Minimap {
  private root: Phaser.GameObjects.Container; private gfx: Phaser.GameObjects.Graphics;
  private scaleMap = 0.055; private size = 132;
  private discovered = new Map<object, { x:number;y:number;until:number }>();
  constructor(private scene: Phaser.Scene) {
    this.root = scene.add.container(scene.scale.width-16-this.size, 16).setScrollFactor(0).setDepth(105);
    const bg = scene.add.rectangle(this.size/2, this.size/2, this.size, this.size, 0x06140c, 0.72).setStrokeStyle(2, 0x7ad4a8, 0.55);
    this.gfx = scene.add.graphics(); this.root.add([bg, this.gfx]);
  }
  noteEnemy(ref: object, x: number, y: number, now: number) { this.discovered.set(ref, { x, y, until: now + MAP.discoveryForgetMs }); }
  update(playerX: number, playerY: number, safe: SafeZone, supplies: SupplyMarker[], now: number) {
    this.root.setPosition(this.scene.scale.width-16-this.size, 16);
    this.gfx.clear();
    const s = this.scaleMap, ox = this.size/2-(WORLD_W*s)/2, oy = this.size/2-(WORLD_H*s)/2;
    this.gfx.fillStyle(0x1a3326,0.9); this.gfx.fillRect(ox,oy,WORLD_W*s,WORLD_H*s);
    this.gfx.lineStyle(1,0xf4e285,0.7); this.gfx.strokeCircle(ox+safe.cx*s, oy+safe.cy*s, safe.radius*s);
    for (const sup of supplies) { if (sup.taken) continue; this.gfx.fillStyle(0x5ec8e8,1); this.gfx.fillCircle(ox+sup.x*s, oy+sup.y*s, 2.5); }
    for (const [ref,d] of [...this.discovered.entries()]) {
      if (now > d.until) { this.discovered.delete(ref); continue; }
      this.gfx.fillStyle(0xe07a5f,0.9); this.gfx.fillCircle(ox+d.x*s, oy+d.y*s, 2.2);
    }
    this.gfx.fillStyle(0x3ecf8e,1); this.gfx.fillCircle(ox+playerX*s, oy+playerY*s, 3);
  }
  destroy() { this.root.destroy(true); }
}

export class ArenaMapBuilder {
  static build(scene: Phaser.Scene): BuiltArenaMap {
    const walls = scene.physics.add.staticGroup();
    const crates = scene.physics.add.staticGroup();
    const grassZones: Phaser.Geom.Rectangle[] = [];
    const waterZones: Phaser.Geom.Rectangle[] = [];
    const speedZones: Phaser.Geom.Rectangle[] = [];
    const healZones: Phaser.Geom.Rectangle[] = [];
    const pillars: Phaser.GameObjects.Image[] = [];
    const decor: Phaser.GameObjects.GameObject[] = [];
    const supplies: SupplyMarker[] = [];
    scene.add.tileSprite(WORLD_W/2, WORLD_H/2, WORLD_W, WORLD_H, 'grass').setDepth(0);
    const border = 40;
    const addWall = (x:number,y:number,key:'wall-h'|'wall-v',sx=1,sy=1) => {
      const w = walls.create(x,y,key) as Phaser.Physics.Arcade.Image;
      w.setScale(sx,sy).refreshBody().setDepth(2).setImmovable(true);
    };
    for (let x=border;x<WORLD_W;x+=96) { addWall(x,border,'wall-h',1.5,1); addWall(x,WORLD_H-border,'wall-h',1.5,1); }
    for (let y=border;y<WORLD_H;y+=96) { addWall(border,y,'wall-v',1,1.5); addWall(WORLD_W-border,y,'wall-v',1,1.5); }
    const playerSpawn: SpawnPoint = { x: 280, y: 280 };
    for (const [x,y,w,h] of [[180,520,320,220],[900,200,280,200],[1600,900,340,240],[400,1500,300,260],[1200,1700,360,220],[1900,400,260,200]] as number[][]) {
      grassZones.push(new Phaser.Geom.Rectangle(x,y,w,h));
      decor.push(scene.add.rectangle(x+w/2,y+h/2,w,h,0x2f6b4a,0.22).setDepth(0.5));
      for (let i=0;i<6;i++) decor.push(scene.add.image(x+30+Math.random()*(w-60), y+30+Math.random()*(h-60), 'bush').setDepth(1).setAlpha(0.9));
    }
    for (const [x,y,w,h] of [[700,700,220,160],[1500,1400,260,180],[1100,1100,180,140]] as number[][]) {
      waterZones.push(new Phaser.Geom.Rectangle(x,y,w,h));
      decor.push(scene.add.ellipse(x+w/2,y+h/2,w,h,0x2a6f8f,0.45).setDepth(0.6));
    }
    for (let i=0;i<5;i++) { addWall(620,980+i*70,'wall-v'); addWall(780,980+i*70,'wall-v'); }
    speedZones.push(new Phaser.Geom.Rectangle(1000,900,280,200));
    decor.push(scene.add.rectangle(1140,1000,280,200,0x5ec8e8,0.08).setDepth(0.4));
    for (const [x,y] of [[500,900],[1300,600],[1800,1200],[900,1500],[1500,500],[700,1800],[2000,800],[1100,1900]] as number[][]) {
      const p = scene.add.image(x,y,'pillar').setDepth(2); pillars.push(p);
      scene.physics.add.existing(p, true); walls.add(p); (p.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject();
    }
    for (const [x,y] of [[450,450],[1000,400],[1700,700],[800,1200],[1400,1600],[500,1700],[1900,1600],[1200,800]] as number[][]) {
      const rock = walls.create(x,y,'rock') as Phaser.Physics.Arcade.Image; rock.setImmovable(true).refreshBody().setDepth(2);
    }
    for (const [x,y] of [[360,640],[860,520],[1280,980],[1680,1180],[540,1280],[1480,480],[980,1680],[1900,980],[720,860],[1580,1780]] as number[][]) {
      const c = crates.create(x,y,'crate') as Phaser.Physics.Arcade.Image; c.setImmovable(true).refreshBody().setDepth(2);
    }
    for (const [x,y] of [[400,1000],[1200,400],[2000,1400],[800,2000],[1600,800]] as number[][]) {
      supplies.push({ x, y, taken: false, sprite: scene.add.image(x,y,'supply').setDepth(2).setScale(1.1) });
    }
    const enemySpawns: SpawnPoint[] = [
      {x:2100,y:400},{x:2000,y:2000},{x:400,y:2000},{x:1800,y:1100},{x:1100,y:1900},{x:2100,y:900},
      {x:900,y:2100},{x:1500,y:300},{x:600,y:1600,elite:true},{x:1900,y:1700,elite:true},{x:1300,y:1300},{x:1700,y:1900},
    ];
    const filtered = enemySpawns.filter((s) => Phaser.Math.Distance.Between(s.x,s.y,playerSpawn.x,playerSpawn.y) >= MAP.spawnSafeDist*0.85);
    while (filtered.length < ENEMY.count) {
      const x = Phaser.Math.Between(400, WORLD_W-400), y = Phaser.Math.Between(400, WORLD_H-400);
      if (Phaser.Math.Distance.Between(x,y,playerSpawn.x,playerSpawn.y) < MAP.spawnSafeDist) continue;
      filtered.push({x,y});
    }
    return { walls, crates, grassZones, waterZones, speedZones, healZones, playerSpawn, enemySpawns: filtered, supplies, pillars, decor };
  }
}
