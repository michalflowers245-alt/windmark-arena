import Phaser from 'phaser';
import { PlayerStats, createBasePlayerStats } from './config';
import type { ArrowPool } from './entities/Arrow';
import type { Enemy } from './entities/Enemy';
import type { Player } from './entities/Player';

export type CharId = 'moss_string'|'gale_courier'|'cliff_mark'|'frost_ember'|'bastion_ward'|'breach_stalker';
export type SkinId = string;
export type ActiveSkillId = 'fan_volley'|'gale_dash'|'marked_shot'|'ember_rain'|'bastion_guard'|'breach_burst';
export type PassiveSkillId = 'steady_string'|'light_step'|'long_focus'|'ember_trail'|'ripple_ward'|'close_string';

export interface CharSkinDef { id: SkinId; name: string; cost: number; body: number; shade: number; accent: number; }
export interface CharacterDef {
  id: CharId; name: string; role: string; blurb: string; pros: string[]; cons: string[]; unlockCost: number;
  body: number; shade: number; accent: number;
  silhouette: 'round'|'slim'|'tall'|'wide'|'angular'|'compact';
  mods: { speed: number; fireCooldown: number; arrowDamage: number; maxHp: number; arrowRange: number; arrowSpeed: number; critChanceAdd: number };
  active: { id: ActiveSkillId; name: string; desc: string; cooldownMs: number };
  passive: { id: PassiveSkillId; name: string; desc: string };
  skins: CharSkinDef[];
}

export const CHARACTERS: CharacterDef[] = [
  { id:'moss_string', name:'苔弦行者', role:'均衡型弓箭手', blurb:'林缘学徒的标准弓术，各项平稳。',
    pros:['属性均衡无短板','主动扇形齐射稳定清场'], cons:['没有极端优势','爆发与机动都一般'], unlockCost:0,
    body:0x3ecf8e, shade:0x1e6b48, accent:0xf4e285, silhouette:'round',
    mods:{ speed:1, fireCooldown:1, arrowDamage:1, maxHp:1, arrowRange:1, arrowSpeed:1, critChanceAdd:0.03 },
    active:{ id:'fan_volley', name:'苔弦齐发', desc:'向前扇形射出 5 支短矢', cooldownMs:8000 },
    passive:{ id:'steady_string', name:'稳弦', desc:'暴击率小幅提高' },
    skins:[
      { id:'default', name:'苔绿本色', cost:0, body:0x3ecf8e, shade:0x1e6b48, accent:0xf4e285 },
      { id:'dawn', name:'晨露浅金', cost:80, body:0x8fd4a8, shade:0x3a7a55, accent:0xffe8a8 },
      { id:'dusk', name:'暮汀青灰', cost:80, body:0x5a8f7a, shade:0x2a4a3e, accent:0xc8d4b8 },
    ]},
  { id:'gale_courier', name:'掠风信使', role:'高机动游侠', blurb:'驿路信差改行猎场，靠脚步换生存。',
    pros:['移速最高','主动长距冲刺'], cons:['生命偏低','单箭伤害较弱'], unlockCost:120,
    body:0x5ec8e8, shade:0x1f6a8a, accent:0xe8f6ff, silhouette:'slim',
    mods:{ speed:1.22, fireCooldown:1.08, arrowDamage:0.86, maxHp:0.85, arrowRange:0.92, arrowSpeed:1.08, critChanceAdd:0 },
    active:{ id:'gale_dash', name:'疾影突进', desc:'沿瞄准方向短距冲刺，短暂无敌', cooldownMs:6500 },
    passive:{ id:'light_step', name:'轻足', desc:'击杀后短暂加速' },
    skins:[
      { id:'default', name:'晴空信羽', cost:0, body:0x5ec8e8, shade:0x1f6a8a, accent:0xe8f6ff },
      { id:'storm', name:'雷云灰蓝', cost:90, body:0x7a9bb0, shade:0x3a5060, accent:0xb8d4e8 },
      { id:'coral', name:'珊瑚晨风', cost:90, body:0x7ec4c8, shade:0x3a7880, accent:0xffc8b0 },
    ]},
  { id:'cliff_mark', name:'远崖射师', role:'重弓狙击手', blurb:'崖口标定手，慢拉满弦专打远距。',
    pros:['射程与单发伤害高','标定一击可穿透'], cons:['移速慢、射速慢','近身乏力'], unlockCost:150,
    body:0xc4a35a, shade:0x6a5228, accent:0xffe29a, silhouette:'tall',
    mods:{ speed:0.82, fireCooldown:1.45, arrowDamage:1.45, maxHp:0.9, arrowRange:1.32, arrowSpeed:1.2, critChanceAdd:0.02 },
    active:{ id:'marked_shot', name:'穿云标定', desc:'下一箭高伤并额外穿透', cooldownMs:10000 },
    passive:{ id:'long_focus', name:'远焦', desc:'距离越远，箭伤略增' },
    skins:[
      { id:'default', name:'崖砂金褐', cost:0, body:0xc4a35a, shade:0x6a5228, accent:0xffe29a },
      { id:'iron', name:'铁崖冷灰', cost:100, body:0x9a8f78, shade:0x4a4538, accent:0xd8d0b8 },
      { id:'amber', name:'琥珀标线', cost:100, body:0xd4b06a, shade:0x7a5830, accent:0xffcc66 },
    ]},
  { id:'frost_ember', name:'霜烬猎手', role:'元素猎人', blurb:'霜与余烬并弦，用控制换走位。',
    pros:['主动范围霜烬干扰','命中附带缓速'], cons:['基础伤害略低','冷却偏长'], unlockCost:180,
    body:0x7a9cff, shade:0x3a4a9a, accent:0xff8a5c, silhouette:'angular',
    mods:{ speed:0.96, fireCooldown:1.1, arrowDamage:0.92, maxHp:0.95, arrowRange:1.04, arrowSpeed:1, critChanceAdd:0 },
    active:{ id:'ember_rain', name:'霜烬矢雨', desc:'在瞄准点落下霜烬环，缓速敌人', cooldownMs:9000 },
    passive:{ id:'ember_trail', name:'余烬', desc:'箭矢命中短暂缓速目标' },
    skins:[
      { id:'default', name:'霜蓝烬橙', cost:0, body:0x7a9cff, shade:0x3a4a9a, accent:0xff8a5c },
      { id:'violet', name:'暮紫余烬', cost:110, body:0x9a7ae8, shade:0x4a3a7a, accent:0xffa070 },
      { id:'glacier', name:'冰川冷焰', cost:110, body:0xa8c8ff, shade:0x4a6a9a, accent:0xffb090 },
    ]},
  { id:'bastion_ward', name:'垣心守望', role:'防御型守卫', blurb:'城垣弓卫出身，先站住再回射。',
    pros:['生命最高','主动减伤护垣'], cons:['移速与伤害偏低','清场偏慢'], unlockCost:150,
    body:0x8a9a6e, shade:0x3e4a32, accent:0xd8c89a, silhouette:'wide',
    mods:{ speed:0.84, fireCooldown:1.18, arrowDamage:0.88, maxHp:1.3, arrowRange:0.9, arrowSpeed:0.95, critChanceAdd:0 },
    active:{ id:'bastion_guard', name:'垣盾展开', desc:'短时间大幅减伤', cooldownMs:12000 },
    passive:{ id:'ripple_ward', name:'反震', desc:'受击时短暂减伤' },
    skins:[
      { id:'default', name:'垣苔石绿', cost:0, body:0x8a9a6e, shade:0x3e4a32, accent:0xd8c89a },
      { id:'slate', name:'板岩灰垣', cost:100, body:0x7a8478, shade:0x3a4038, accent:0xc8c0a8 },
      { id:'bronze', name:'古铜守线', cost:100, body:0xa09060, shade:0x504828, accent:0xe8d8a0 },
    ]},
  { id:'breach_stalker', name:'裂距猎手', role:'近距离爆发猎手', blurb:'巷战出身，专在贴脸把弦拉满。',
    pros:['近距伤害与射速高','主动连射爆发'], cons:['有效射程短','远距离乏力'], unlockCost:200,
    body:0xe07070, shade:0x7a3030, accent:0xffd0a0, silhouette:'compact',
    mods:{ speed:1.08, fireCooldown:0.78, arrowDamage:1.12, maxHp:0.9, arrowRange:0.62, arrowSpeed:1.05, critChanceAdd:0.04 },
    active:{ id:'breach_burst', name:'裂空连射', desc:'短时间极速连射', cooldownMs:9000 },
    passive:{ id:'close_string', name:'近弦优势', desc:'贴近敌人时箭伤提高' },
    skins:[
      { id:'default', name:'裂距赤褐', cost:0, body:0xe07070, shade:0x7a3030, accent:0xffd0a0 },
      { id:'ink', name:'夜巷墨红', cost:120, body:0xb05060, shade:0x502028, accent:0xe8c090 },
      { id:'sand', name:'沙巷暖赭', cost:120, body:0xd48860, shade:0x6a4028, accent:0xffe0b0 },
    ]},
];

export function getCharacter(id: CharId): CharacterDef { return CHARACTERS.find(c => c.id === id) ?? CHARACTERS[0]; }
export function getSkin(char: CharacterDef, skinId: SkinId): CharSkinDef { return char.skins.find(s => s.id === skinId) ?? char.skins[0]; }
export function textureKeyFor(charId: CharId, skinId: SkinId): string { return `player-${charId}-${skinId}`; }
export function applyCharacterStats(charId: CharId): PlayerStats {
  const base = createBasePlayerStats();
  const m = getCharacter(charId).mods;
  base.speed = Math.round(base.speed * m.speed);
  base.accel = Math.round(base.accel * Math.min(1.15, m.speed));
  base.fireCooldown = Math.round(base.fireCooldown * m.fireCooldown);
  base.arrowDamage = Math.round(base.arrowDamage * m.arrowDamage);
  base.maxHp = Math.round(base.maxHp * m.maxHp); base.hp = base.maxHp;
  base.arrowRange = Math.round(base.arrowRange * m.arrowRange);
  base.arrowSpeed = Math.round(base.arrowSpeed * m.arrowSpeed);
  base.critChance = Math.min(0.4, base.critChance + m.critChanceAdd);
  return base;
}

/** Style trade-offs only — no permanent meta ATK/HP. */
export class CharacterAbilities {
  private cdLeft = 0; private markedShot = false; private guardMs = 0; private rippleMs = 0;
  private burstMs = 0; private dashIFrameMs = 0; private speedBoostMs = 0; speedMult = 1;
  private zones: Array<{x:number;y:number;r:number;life:number;g:Phaser.GameObjects.Graphics}> = [];
  readonly def: CharacterDef;
  constructor(charId: CharId, private player: Player, private arrows: ArrowPool, private getEnemies: () => Enemy[]) {
    this.def = getCharacter(charId);
  }
  update(delta: number): void {
    if (this.cdLeft > 0) this.cdLeft = Math.max(0, this.cdLeft - delta);
    if (this.guardMs > 0) this.guardMs = Math.max(0, this.guardMs - delta);
    if (this.rippleMs > 0) this.rippleMs = Math.max(0, this.rippleMs - delta);
    if (this.burstMs > 0) this.burstMs = Math.max(0, this.burstMs - delta);
    if (this.dashIFrameMs > 0) this.dashIFrameMs = Math.max(0, this.dashIFrameMs - delta);
    if (this.speedBoostMs > 0) { this.speedBoostMs = Math.max(0, this.speedBoostMs - delta); this.speedMult = this.speedBoostMs > 0 ? 1.28 : 1; }
    for (const z of this.zones) {
      z.life -= delta; z.g.clear();
      if (z.life > 0) {
        const a = Math.min(0.45, z.life / 2000);
        z.g.fillStyle(0x7a9cff, a * 0.5); z.g.fillCircle(z.x, z.y, z.r);
        z.g.lineStyle(2, 0xff8a5c, a); z.g.strokeCircle(z.x, z.y, z.r);
        for (const e of this.getEnemies()) {
          if (!e.alive) continue;
          if (Phaser.Math.Distance.Between(e.x, e.y, z.x, z.y) <= z.r) {
            const body = e.body as Phaser.Physics.Arcade.Body; body.velocity.x *= 0.92; body.velocity.y *= 0.92;
          }
        }
      }
    }
    this.zones = this.zones.filter(z => { if (z.life <= 0) { z.g.destroy(); return false; } return true; });
  }
  tryActive(): boolean {
    if (!this.player.alive || this.cdLeft > 0) return false;
    if (!this.fireActive()) return false;
    this.cdLeft = this.def.active.cooldownMs; return true;
  }
  private fireActive(): boolean {
    const aim = this.player.getAimAngle();
    switch (this.def.active.id) {
      case 'fan_volley':
        for (const off of [-0.35,-0.18,0,0.18,0.35]) {
          const ang = aim + off;
          this.arrows.spawn({ x: this.player.x + Math.cos(ang)*22, y: this.player.y + Math.sin(ang)*22, angle: ang,
            speed: this.player.stats.arrowSpeed*0.95, damage: Math.round(this.player.stats.arrowDamage*0.75),
            range: this.player.stats.arrowRange*0.85, owner: 'player' });
        } return true;
      case 'gale_dash':
        this.player.x += Math.cos(aim)*160; this.player.y += Math.sin(aim)*160;
        (this.player.body as Phaser.Physics.Arcade.Body).reset(this.player.x, this.player.y);
        this.dashIFrameMs = 350; this.player.setAlpha(0.55);
        this.player.scene.time.delayedCall(350, () => { if (this.player.active) this.player.setAlpha(1); });
        return true;
      case 'marked_shot': this.markedShot = true; return true;
      case 'ember_rain': {
        const x = this.player.x + Math.cos(aim)*180, y = this.player.y + Math.sin(aim)*180;
        const g = this.player.scene.add.graphics().setDepth(2);
        this.zones.push({ x, y, r:110, life:2800, g });
        for (let i=0;i<4;i++){ const ang=aim+(i-1.5)*0.12;
          this.arrows.spawn({ x:this.player.x+Math.cos(ang)*20, y:this.player.y+Math.sin(ang)*20, angle:ang,
            speed:this.player.stats.arrowSpeed, damage:Math.round(this.player.stats.arrowDamage*0.7),
            range:this.player.stats.arrowRange, owner:'player' }); }
        return true; }
      case 'bastion_guard':
        this.guardMs = 2600; this.player.setTint(0xd8c89a);
        this.player.scene.time.delayedCall(2600, () => { if (this.player.active) this.player.clearTint(); });
        return true;
      case 'breach_burst': this.burstMs = 1600; return true;
      default: return false;
    }
  }
  consumeMarkedShot(base: number) {
    if (!this.markedShot) return { damage: base, extraPierce: 0 };
    this.markedShot = false; return { damage: Math.round(base * 2.2), extraPierce: 2 };
  }
  scaleDamageByDistance(base: number, dist: number) {
    let dmg = base;
    if (this.def.passive.id === 'long_focus') dmg = Math.round(dmg * (1 + Phaser.Math.Clamp((dist-200)/500,0,1)*0.28));
    if (this.def.passive.id === 'close_string') dmg = Math.round(dmg * (1 + Phaser.Math.Clamp((280-dist)/280,0,1)*0.35));
    return dmg;
  }
  modifyIncoming(amount: number) {
    if (this.dashIFrameMs > 0) return 0;
    let dmg = amount; if (this.guardMs > 0) dmg *= 0.35; if (this.rippleMs > 0) dmg *= 0.75;
    return Math.max(0, Math.round(dmg));
  }
  onDamaged() { if (this.def.passive.id === 'ripple_ward') this.rippleMs = 900; }
  onKill() { if (this.def.passive.id === 'light_step') { this.speedBoostMs = 1400; this.speedMult = 1.28; } }
  onHitEnemy(enemy: Enemy) {
    if (this.def.passive.id === 'ember_trail' && enemy.alive) {
      const body = enemy.body as Phaser.Physics.Arcade.Body; body.velocity.x *= 0.55; body.velocity.y *= 0.55;
    }
  }
  getCooldownRatio() { return this.def.active.cooldownMs <= 0 ? 0 : this.cdLeft / this.def.active.cooldownMs; }
  getCooldownMsLeft() { return this.cdLeft; }
  getActiveName() { return this.def.active.name; }
  getBurstFireCooldown() { return this.burstMs > 0 ? Math.max(70, Math.round(this.player.stats.fireCooldown * 0.35)) : null; }
  destroy() { for (const z of this.zones) z.g.destroy(); this.zones = []; }
}
