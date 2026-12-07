export const GAME_W = 960;
export const GAME_H = 540;
export const WORLD_W = 2400;
export const WORLD_H = 2400;

export const PLAYER = {
  speed: 210, accel: 1600, drag: 1400, maxHp: 100, radius: 16, fireCooldown: 180,
  arrowSpeed: 480, arrowDamage: 14, arrowRange: 680, chargeMaxMs: 900,
  chargeDmgMin: 1, chargeDmgMax: 2.35, chargeSpdMin: 1, chargeSpdMax: 1.75,
  knockback: 220, critChance: 0.18, critMult: 2, color: 0x3ecf8e,
};

export const ENEMY = {
  count: 10, speed: 125, maxHp: 55, radius: 15, fireCooldown: 900,
  arrowSpeed: 380, arrowDamage: 10, arrowRange: 520,
  preferDistMin: 220, preferDistMax: 340, aggroRange: 900,
  knockback: 160, hurtIFramesMs: 80, color: 0xe07a5f,
  separationRadius: 70, minFireCooldown: 420,
};

export const ARROW = { playerColor: 0xf4e285, enemyColor: 0xff9f7a, stickMs: 900, flameColor: 0xff6b35, freezeColor: 0x7ec8e3 };

export const XP = { perKill: 28, baseToLevel: 60, growth: 1.35, crateDrop: 18 };

export const SAFE_ZONE = { startRadius: 1050, endRadius: 260, graceMs: 30000, shrinkMs: 540000, dps: 7 };

export const MAP = {
  grassRevealRange: 160, waterSpeedMult: 0.52, crateHeal: 28, crateBuffMs: 8000, crateBuffSpeed: 1.28,
  supplyHeal: 40, supplyXp: 35, outsideDps: 8, eliteHpMult: 2.2, eliteDmgMult: 1.5, eliteSpeedMult: 1.15,
  discoveryRange: 520, discoveryForgetMs: 4000, spawnSafeDist: 720,
};

export type SkillId = 'swift_draw' | 'keen_edge' | 'long_reach' | 'fleet_foot' | 'iron_bark' | 'multishot' | 'vitality' | 'pierce';
export interface SkillDef { id: SkillId; name: string; desc: string; apply: (stats: PlayerStats) => void; }

export interface PlayerStats {
  speed: number; accel: number; drag: number; maxHp: number; hp: number; fireCooldown: number;
  arrowSpeed: number; arrowDamage: number; arrowRange: number; chargeMaxMs: number;
  critChance: number; critMult: number; critDamage: number; knockback: number;
  multishot: number; pierce: number;
  doubleArrow: number; bounce: number;
  tripleSpread: boolean; backArrow: boolean; sideArrow: boolean;
  explode: boolean; explodeRadius: number; explodeDamageMul: number;
  flame: boolean; flameDps: number; flameDuration: number;
  freeze: boolean; freezeDuration: number; freezeSlow: number;
  chainLightning: boolean; chainCount: number; chainDamageMul: number;
  lifesteal: number; killHeal: number; shield: number; shieldMax: number;
  dashUnlocked: boolean; orbitCount: number; executeThreshold: number; executeMul: number;
}

export const SKILLS: SkillDef[] = [
  { id: 'swift_draw', name: '迅捷拉弦', desc: '射速提升 18%，蓄力更快', apply: (s) => { s.fireCooldown = Math.max(100, s.fireCooldown * 0.82); s.chargeMaxMs = Math.max(450, s.chargeMaxMs * 0.88); } },
  { id: 'keen_edge', name: '锋矢淬炼', desc: '箭矢伤害 +8，暴击率 +4%', apply: (s) => { s.arrowDamage += 8; s.critChance = Math.min(0.45, s.critChance + 0.04); } },
  { id: 'long_reach', name: '远距标定', desc: '射程提升 22%', apply: (s) => { s.arrowRange *= 1.22; } },
  { id: 'fleet_foot', name: '疾风步法', desc: '移动速度 +14%', apply: (s) => { s.speed *= 1.14; s.accel *= 1.1; } },
  { id: 'iron_bark', name: '铁皮护甲', desc: '最大生命 +25 并回满', apply: (s) => { s.maxHp += 25; s.hp = s.maxHp; } },
  { id: 'multishot', name: '裂空三矢', desc: '额外射出 1 支侧箭', apply: (s) => { s.multishot += 1; s.doubleArrow += 1; } },
  { id: 'vitality', name: '青苔回春', desc: '立即回复 40 生命', apply: (s) => { s.hp = Math.min(s.maxHp, s.hp + 40); } },
  { id: 'pierce', name: '贯穿之风', desc: '箭矢可再穿透 1 个目标', apply: (s) => { s.pierce += 1; } },
];

export function xpNeeded(level: number): number {
  return Math.floor(XP.baseToLevel * Math.pow(XP.growth, level - 1));
}

export function createBasePlayerStats(): PlayerStats {
  return {
    speed: PLAYER.speed, accel: PLAYER.accel, drag: PLAYER.drag, maxHp: PLAYER.maxHp, hp: PLAYER.maxHp,
    fireCooldown: PLAYER.fireCooldown, arrowSpeed: PLAYER.arrowSpeed, arrowDamage: PLAYER.arrowDamage,
    arrowRange: PLAYER.arrowRange, chargeMaxMs: PLAYER.chargeMaxMs, critChance: PLAYER.critChance,
    critMult: PLAYER.critMult, critDamage: 1.6, knockback: PLAYER.knockback, multishot: 0, pierce: 0,
    doubleArrow: 0, bounce: 0, tripleSpread: false, backArrow: false, sideArrow: false,
    explode: false, explodeRadius: 0, explodeDamageMul: 0.5,
    flame: false, flameDps: 0, flameDuration: 0,
    freeze: false, freezeDuration: 0, freezeSlow: 0.4,
    chainLightning: false, chainCount: 0, chainDamageMul: 0.5,
    lifesteal: 0, killHeal: 0, shield: 0, shieldMax: 0,
    dashUnlocked: false, orbitCount: 0, executeThreshold: 0, executeMul: 1,
  };
}

export function chargeDamageMult(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return PLAYER.chargeDmgMin + (PLAYER.chargeDmgMax - PLAYER.chargeDmgMin) * u;
}
export function chargeSpeedMult(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return PLAYER.chargeSpdMin + (PLAYER.chargeSpdMax - PLAYER.chargeSpdMin) * u;
}

export function isDebugEnabled(): boolean {
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.get('debug') === '1') return true;
    if (q.get('debug') === '0') return false;
    return localStorage.getItem('windmark.debug') === '1';
  } catch { return false; }
}
export function setDebugEnabled(on: boolean): void {
  try { localStorage.setItem('windmark.debug', on ? '1' : '0'); } catch { /* */ }
}
