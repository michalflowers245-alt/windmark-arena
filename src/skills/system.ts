import { createBasePlayerStats as configBaseStats } from '../config';

export interface SkillPlayerStats extends ReturnType<typeof configBaseStats> {
  critDamage: number; bounce: number; doubleArrow: number;
  tripleSpread: boolean; backArrow: boolean; sideArrow: boolean;
  explode: boolean; explodeRadius: number; explodeDamageMul: number;
  flame: boolean; flameDps: number; flameDuration: number;
  freeze: boolean; freezeDuration: number; freezeSlow: number;
  chainLightning: boolean; chainCount: number; chainDamageMul: number;
  lifesteal: number; killHeal: number; shield: number; shieldMax: number;
  dashUnlocked: boolean; orbitCount: number; executeThreshold: number; executeMul: number;
}

export function createSkillBaseStats(): SkillPlayerStats {
  const b = configBaseStats();
  return {
    ...b, critDamage: b.critMult, bounce: 0, doubleArrow: 0,
    tripleSpread: false, backArrow: false, sideArrow: false,
    explode: false, explodeRadius: 0, explodeDamageMul: 0.5,
    flame: false, flameDps: 0, flameDuration: 0,
    freeze: false, freezeDuration: 0, freezeSlow: 0.45,
    chainLightning: false, chainCount: 0, chainDamageMul: 0.5,
    lifesteal: 0, killHeal: 0, shield: 0, shieldMax: 0,
    dashUnlocked: false, orbitCount: 0, executeThreshold: 0, executeMul: 1,
  };
}

export type { SkillPlayerStats as PlayerStats };
export { createSkillBaseStats as createBasePlayerStats };

export type SkillId =
  | 'damage_up' | 'attack_speed' | 'move_speed' | 'max_hp' | 'crit_chance' | 'crit_damage'
  | 'arrow_speed' | 'arrow_range' | 'double_arrow' | 'triple_arrow' | 'back_arrow' | 'side_arrow'
  | 'pierce' | 'bounce' | 'explode' | 'flame' | 'freeze' | 'chain_lightning'
  | 'lifesteal' | 'kill_heal' | 'shield' | 'dash' | 'execute' | 'orbit';

export type SkillCategory = 'bow' | 'stats' | 'element' | 'survival' | 'mobility' | 'special';
export type SkillRarity = 'common' | 'rare' | 'epic';

export interface SkillDef {
  id: SkillId; name: string; category: SkillCategory; rarity: SkillRarity;
  icon: string; blurb: string; stackable: boolean; maxStacks: number;
  prereqs?: SkillId[]; mutex?: SkillId[];
  applyStack: (stats: SkillPlayerStats, stacks: number) => void;
  describe: (nextStacks: number) => string;
}

export interface SkillCombo { ids: SkillId[]; name: string; }
export interface OwnedSkill { id: SkillId; def: SkillDef; stacks: number; }
export interface SkillPickView { id: SkillId; name: string; rarity: SkillRarity; icon: string; desc: string; }

const RARITY_WEIGHT: Record<SkillRarity, number> = { common: 55, rare: 32, epic: 13 };

export const SKILL_COMBOS: SkillCombo[] = [
  { ids: ['flame', 'explode'], name: '燃烧爆炸' },
  { ids: ['chain_lightning', 'bounce'], name: '雷暴弹射' },
  { ids: ['lifesteal', 'kill_heal'], name: '血祭回流' },
  { ids: ['freeze', 'pierce'], name: '冰锋贯穿' },
];

const CATALOG: SkillDef[] = [
  { id: 'damage_up', name: '锋矢淬炼', category: 'stats', rarity: 'common', icon: 'skill-icon-damage_up', blurb: '伤害提升', stackable: true, maxStacks: 5, applyStack: (s, n) => { s.arrowDamage += 4 * n; }, describe: (n) => `伤害 +${4 * n}` },
  { id: 'attack_speed', name: '迅捷拉弦', category: 'stats', rarity: 'common', icon: 'skill-icon-attack_speed', blurb: '射速提升', stackable: true, maxStacks: 4, applyStack: (s, n) => { s.fireCooldown = Math.max(120, Math.round(s.fireCooldown * Math.pow(0.9, n))); }, describe: (n) => `射速 +${Math.round((1 - Math.pow(0.9, n)) * 100)}%` },
  { id: 'move_speed', name: '疾风步法', category: 'stats', rarity: 'common', icon: 'skill-icon-move_speed', blurb: '移速提升', stackable: true, maxStacks: 4, applyStack: (s, n) => { s.speed *= 1 + 0.08 * n; }, describe: (n) => `移速 +${8 * n}%` },
  { id: 'max_hp', name: '铁皮护甲', category: 'stats', rarity: 'common', icon: 'skill-icon-max_hp', blurb: '生命提升', stackable: true, maxStacks: 4, applyStack: (s, n) => { s.maxHp += 18 * n; }, describe: (n) => `生命 +${18 * n}` },
  { id: 'crit_chance', name: '猎手直觉', category: 'stats', rarity: 'rare', icon: 'skill-icon-crit_chance', blurb: '暴击率', stackable: true, maxStacks: 4, applyStack: (s, n) => { s.critChance = Math.min(0.55, s.critChance + 0.06 * n); }, describe: (n) => `暴击 +${6 * n}%` },
  { id: 'crit_damage', name: '致命贯穿', category: 'stats', rarity: 'rare', icon: 'skill-icon-crit_damage', blurb: '暴击伤害', stackable: true, maxStacks: 4, applyStack: (s, n) => { s.critDamage += 0.25 * n; s.critMult = s.critDamage; }, describe: (n) => `暴伤 ×${(1.6 + 0.25 * n).toFixed(1)}` },
  { id: 'arrow_speed', name: '破风箭速', category: 'bow', rarity: 'common', icon: 'skill-icon-arrow_speed', blurb: '箭速', stackable: true, maxStacks: 4, applyStack: (s, n) => { s.arrowSpeed *= 1 + 0.1 * n; }, describe: (n) => `箭速 +${10 * n}%` },
  { id: 'arrow_range', name: '远距标定', category: 'bow', rarity: 'common', icon: 'skill-icon-arrow_range', blurb: '射程', stackable: true, maxStacks: 4, applyStack: (s, n) => { s.arrowRange *= 1 + 0.12 * n; }, describe: (n) => `射程 +${12 * n}%` },
  { id: 'double_arrow', name: '双矢齐发', category: 'bow', rarity: 'rare', icon: 'skill-icon-double_arrow', blurb: '平行双箭', stackable: true, maxStacks: 2, applyStack: (s, n) => { s.doubleArrow = n; }, describe: (n) => `双箭 ×${n}` },
  { id: 'triple_arrow', name: '裂空三矢', category: 'bow', rarity: 'epic', icon: 'skill-icon-triple_arrow', blurb: '扇形三箭', stackable: false, maxStacks: 1, prereqs: ['double_arrow'], applyStack: (s) => { s.tripleSpread = true; }, describe: () => '扇形三箭' },
  { id: 'back_arrow', name: '背射回锋', category: 'bow', rarity: 'rare', icon: 'skill-icon-back_arrow', blurb: '背射', stackable: false, maxStacks: 1, applyStack: (s) => { s.backArrow = true; }, describe: () => '向后补射' },
  { id: 'side_arrow', name: '侧翼散射', category: 'bow', rarity: 'rare', icon: 'skill-icon-side_arrow', blurb: '侧射', stackable: false, maxStacks: 1, applyStack: (s) => { s.sideArrow = true; }, describe: () => '左右各一箭' },
  { id: 'pierce', name: '贯穿之风', category: 'bow', rarity: 'common', icon: 'skill-icon-pierce', blurb: '穿透', stackable: true, maxStacks: 3, applyStack: (s, n) => { s.pierce = n; }, describe: (n) => `穿透 ${n}` },
  { id: 'bounce', name: '折返弹射', category: 'bow', rarity: 'rare', icon: 'skill-icon-bounce', blurb: '弹射', stackable: true, maxStacks: 3, applyStack: (s, n) => { s.bounce = n; }, describe: (n) => `弹射 ${n}` },
  { id: 'explode', name: '爆裂箭囊', category: 'element', rarity: 'rare', icon: 'skill-icon-explode', blurb: '爆炸', stackable: true, maxStacks: 3, applyStack: (s, n) => { s.explode = true; s.explodeRadius = 58 + 16 * n; s.explodeDamageMul = 0.45 + 0.12 * n; }, describe: (n) => `爆炸 ${58 + 16 * n}px` },
  { id: 'flame', name: '灼焰附魔', category: 'element', rarity: 'common', icon: 'skill-icon-flame', blurb: '灼烧', stackable: true, maxStacks: 3, applyStack: (s, n) => { s.flame = true; s.flameDps = 5 + 3 * n; s.flameDuration = 1800 + 500 * n; }, describe: (n) => `灼烧 ${5 + 3 * n}/秒` },
  { id: 'freeze', name: '寒霜附魔', category: 'element', rarity: 'common', icon: 'skill-icon-freeze', blurb: '冻结', stackable: true, maxStacks: 3, applyStack: (s, n) => { s.freeze = true; s.freezeDuration = 1200 + 400 * n; s.freezeSlow = Math.max(0.2, 0.5 - 0.06 * n); }, describe: (n) => `冻结 ${(1.2 + 0.4 * n).toFixed(1)}秒` },
  { id: 'chain_lightning', name: '链式闪电', category: 'element', rarity: 'epic', icon: 'skill-icon-chain_lightning', blurb: '连锁', stackable: true, maxStacks: 3, applyStack: (s, n) => { s.chainLightning = true; s.chainCount = 2 + n; s.chainDamageMul = 0.42 + 0.1 * n; }, describe: (n) => `连锁 ${2 + n}` },
  { id: 'lifesteal', name: '吸血之触', category: 'survival', rarity: 'rare', icon: 'skill-icon-lifesteal', blurb: '吸血', stackable: true, maxStacks: 3, applyStack: (s, n) => { s.lifesteal = 0.04 + 0.03 * n; }, describe: (n) => `吸血 ${4 + 3 * n}%` },
  { id: 'kill_heal', name: '击杀回春', category: 'survival', rarity: 'common', icon: 'skill-icon-kill_heal', blurb: '击杀回血', stackable: true, maxStacks: 4, applyStack: (s, n) => { s.killHeal = 6 + 4 * n; }, describe: (n) => `击杀 +${6 + 4 * n}HP` },
  { id: 'shield', name: '风痕护盾', category: 'survival', rarity: 'rare', icon: 'skill-icon-shield', blurb: '护盾', stackable: true, maxStacks: 3, applyStack: (s, n) => { s.shieldMax = 22 * n; s.shield = Math.min(s.shieldMax, s.shield + 22); }, describe: (n) => `护盾 ${22 * n}` },
  { id: 'dash', name: '疾风突进', category: 'mobility', rarity: 'rare', icon: 'skill-icon-dash', blurb: '冲刺', stackable: false, maxStacks: 1, applyStack: (s) => { s.dashUnlocked = true; }, describe: () => 'Shift 冲刺' },
  { id: 'execute', name: '处决印记', category: 'special', rarity: 'epic', icon: 'skill-icon-execute', blurb: '斩杀', stackable: true, maxStacks: 2, applyStack: (s, n) => { s.executeThreshold = 0.28; s.executeMul = 1.8 + 0.6 * n; }, describe: (n) => `斩杀 ×${(1.8 + 0.6 * n).toFixed(1)}` },
  { id: 'orbit', name: '环绕法球', category: 'special', rarity: 'rare', icon: 'skill-icon-orbit', blurb: '法球', stackable: true, maxStacks: 3, applyStack: (s, n) => { s.orbitCount = 2 + n; }, describe: (n) => `${2 + n} 颗法球` },
];

const SKILL_MAP = new Map(CATALOG.map((s) => [s.id, s]));

export class SkillRuntime {
  stacks = new Map<SkillId, number>();
  stats: SkillPlayerStats = createSkillBaseStats();
  dashCooldownMs = 0;
  baseFactory: () => SkillPlayerStats = createSkillBaseStats;

  rebuild(): void {
    const hp = this.stats.hp;
    const shield = this.stats.shield;
    this.stats = this.baseFactory();
    for (const [id, count] of this.stacks) SKILL_MAP.get(id)?.applyStack(this.stats, count);
    this.stats.critMult = this.stats.critDamage;
    this.stats.hp = Math.min(hp, this.stats.maxHp);
    if (this.stats.shieldMax > 0) this.stats.shield = Math.min(shield, this.stats.shieldMax);
  }

  addSkill(id: SkillId): void {
    const def = SKILL_MAP.get(id);
    if (!def) return;
    const cur = this.stacks.get(id) ?? 0;
    if (cur >= def.maxStacks) return;
    this.stacks.set(id, cur + 1);
    const prevMax = this.stats.maxHp;
    this.rebuild();
    if (id === 'max_hp') this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + (this.stats.maxHp - prevMax));
    if (id === 'shield') this.stats.shield = Math.min(this.stats.shieldMax, this.stats.shield + 22);
  }

  absorb(damage: number): number {
    if (this.stats.shield <= 0) return damage;
    const absorbed = Math.min(this.stats.shield, damage);
    this.stats.shield -= absorbed;
    return damage - absorbed;
  }

  listOwned(): OwnedSkill[] {
    const out: OwnedSkill[] = [];
    for (const [id, stacks] of this.stacks) {
      const def = SKILL_MAP.get(id);
      if (def && stacks > 0) out.push({ id, def, stacks });
    }
    return out;
  }

  listCombos(): SkillCombo[] {
    const owned = new Set(this.stacks.keys());
    return SKILL_COMBOS.filter((c) => c.ids.every((id) => owned.has(id)));
  }

  hasCombo(ids: SkillId[]): boolean {
    return ids.every((id) => (this.stacks.get(id) ?? 0) > 0);
  }
}

function isEligible(runtime: SkillRuntime, def: SkillDef): boolean {
  if ((runtime.stacks.get(def.id) ?? 0) >= def.maxStacks) return false;
  if (def.prereqs?.some((p) => (runtime.stacks.get(p) ?? 0) <= 0)) return false;
  if (def.mutex?.some((m) => (runtime.stacks.get(m) ?? 0) > 0)) return false;
  return true;
}

export function pickUpgradeSkills(runtime: SkillRuntime, count: number): SkillPickView[] {
  const work = CATALOG.filter((d) => isEligible(runtime, d));
  const picks: SkillPickView[] = [];
  while (picks.length < count && work.length > 0) {
    let total = 0;
    const weights = work.map((s) => { const w = RARITY_WEIGHT[s.rarity]; total += w; return w; });
    let roll = Math.random() * total;
    let idx = 0;
    for (let i = 0; i < work.length; i++) { roll -= weights[i]; if (roll <= 0) { idx = i; break; } }
    const chosen = work[idx];
    const next = (runtime.stacks.get(chosen.id) ?? 0) + 1;
    picks.push({ id: chosen.id, name: chosen.name, rarity: chosen.rarity, icon: chosen.icon, desc: chosen.describe(next) });
    work.splice(idx, 1);
  }
  return picks;
}
