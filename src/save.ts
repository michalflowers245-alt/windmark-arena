import { CHARACTERS, type CharId, type SkinId } from './characters';

export type { CharId, SkinId };
export interface SettingsState {
  masterVolume: number; sfxVolume: number; showTips: boolean; debugMode?: boolean; vibration: boolean;
  particles: boolean; screenShake: boolean;
}
export interface LifetimeStats {
  matchesPlayed: number; totalKills: number; totalDeaths: number; totalSurviveMs: number;
  goldEarned: number; highestLevel: number; bestSurviveMs: number; bestKills: number;
  charactersUsed: Partial<Record<CharId, number>>;
}
export interface AchievementProgress { unlocked: boolean; progress: number; unlockedAt?: number; }
export interface DailyState {
  dateKey: string; challengeId: string; progress: number; target: number; completed: boolean; claimed: boolean;
}
export interface SaveData {
  version: number; gold: number; unlockedCharacters: CharId[]; selectedCharacter: CharId;
  ownedSkins: Partial<Record<CharId, SkinId[]>>; selectedSkins: Partial<Record<CharId, SkinId>>;
  achievements: Record<string, AchievementProgress>; stats: LifetimeStats; daily: DailyState; settings: SettingsState;
}
export interface MatchResult { characterId: CharId; elapsedMs: number; level: number; kills: number; survived: boolean; }

export interface AchievementDef { id: string; name: string; desc: string; goldReward: number; target: number; }
export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { id: 'first_blood', name: '第一箭', desc: '累计击杀 1 名敌人', goldReward: 15, target: 1 },
  { id: 'hunter_50', name: '五十羽', desc: '累计击杀 50 名敌人', goldReward: 40, target: 50 },
  { id: 'survivor_60', name: '一息之守', desc: '单局存活 60 秒', goldReward: 20, target: 60000 },
  { id: 'survivor_180', name: '长弓未歇', desc: '单局存活 180 秒', goldReward: 50, target: 180000 },
  { id: 'level_5', name: '弦满五阶', desc: '单局达到等级 5', goldReward: 25, target: 5 },
  { id: 'kills_12', name: '一场清林', desc: '单局击杀 12 名', goldReward: 30, target: 12 },
  { id: 'matches_5', name: '五次入场', desc: '完成 5 场对局', goldReward: 25, target: 5 },
  { id: 'roster_3', name: '三人成伍', desc: '解锁 3 名角色', goldReward: 35, target: 3 },
  { id: 'daily_once', name: '日课已毕', desc: '完成一次每日挑战', goldReward: 20, target: 1 },
  { id: 'skin_1', name: '换羽', desc: '解锁任意外观皮肤', goldReward: 15, target: 1 },
];
const DEFAULT_ACHIEVEMENTS = Object.fromEntries(ACHIEVEMENT_DEFS.map(a => [a.id, { unlocked: false, progress: 0 }]));

interface DailyDef { id: string; title: string; desc: string; metric: 'kills'|'surviveMs'|'level'; target: number; goldReward: number; }
const DAILY_POOL: DailyDef[] = [
  { id: 'kills_8', title: '今日猎羽', desc: '单局击杀 8 名敌人', metric: 'kills', target: 8, goldReward: 40 },
  { id: 'survive_90', title: '今日坚守', desc: '单局存活满 90 秒', metric: 'surviveMs', target: 90000, goldReward: 45 },
  { id: 'level_4', title: '今日晋阶', desc: '单局达到等级 4', metric: 'level', target: 4, goldReward: 40 },
  { id: 'kills_15', title: '猎场加码', desc: '单局击杀 15 名敌人', metric: 'kills', target: 15, goldReward: 55 },
  { id: 'survive_150', title: '长哨', desc: '单局存活满 150 秒', metric: 'surviveMs', target: 150000, goldReward: 60 },
];
function todayKey(d = new Date()) { return d.getFullYear() + "-" + (d.getMonth()+1) + "-" + d.getDate(); }
function hashDate(key: string) { let h=2166136261; for (let i=0;i<key.length;i++){ h^=key.charCodeAt(i); h=Math.imul(h,16777619);} return h>>>0; }
export function describeDaily(state: DailyState): DailyDef {
  return DAILY_POOL.find(p => p.id === state.challengeId) ?? DAILY_POOL[hashDate(state.dateKey) % DAILY_POOL.length];
}
function ensureDaily(state: DailyState): DailyState {
  const key = todayKey(); if (state.dateKey === key) return state;
  const pick = DAILY_POOL[hashDate(key) % DAILY_POOL.length];
  return { dateKey: key, challengeId: pick.id, progress: 0, target: pick.target, completed: false, claimed: false };
}

const KEY = 'windmark-arena-save-v3';
const DEFAULT_SETTINGS: SettingsState = { masterVolume: 0.85, sfxVolume: 0.9, showTips: true, debugMode: false, vibration: true, particles: true, screenShake: true };

function defaultSave(): SaveData {
  const ownedSkins: SaveData['ownedSkins'] = {};
  const selectedSkins: SaveData['selectedSkins'] = {};
  for (const c of CHARACTERS) { ownedSkins[c.id] = ['default']; selectedSkins[c.id] = 'default'; }
  return {
    version: 3, gold: 0, unlockedCharacters: ['moss_string'], selectedCharacter: 'moss_string',
    ownedSkins, selectedSkins, achievements: { ...DEFAULT_ACHIEVEMENTS },
    stats: { matchesPlayed:0, totalKills:0, totalDeaths:0, totalSurviveMs:0, goldEarned:0, highestLevel:1, bestSurviveMs:0, bestKills:0, charactersUsed:{} },
    daily: ensureDaily({ dateKey:'', challengeId:DAILY_POOL[0].id, progress:0, target:DAILY_POOL[0].target, completed:false, claimed:false }),
    settings: { ...DEFAULT_SETTINGS },
  };
}

let cache: SaveData | null = null;
export function getSave(): SaveData {
  if (!cache) {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SaveData>;
        const base = defaultSave();
        const unlocked = Array.isArray(parsed.unlockedCharacters)
          ? (parsed.unlockedCharacters.filter(id => CHARACTERS.some(c => c.id === id)) as CharId[])
          : base.unlockedCharacters;
        if (!unlocked.includes('moss_string')) unlocked.unshift('moss_string');
        cache = {
          ...base, ...parsed,
          unlockedCharacters: unlocked,
          selectedCharacter: unlocked.includes(parsed.selectedCharacter as CharId) ? parsed.selectedCharacter as CharId : 'moss_string',
          ownedSkins: { ...base.ownedSkins, ...(parsed.ownedSkins ?? {}) },
          selectedSkins: { ...base.selectedSkins, ...(parsed.selectedSkins ?? {}) },
          achievements: { ...DEFAULT_ACHIEVEMENTS, ...(parsed.achievements ?? {}) },
          stats: { ...base.stats, ...(parsed.stats ?? {}) },
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
          daily: ensureDaily(parsed.daily ?? base.daily),
          gold: Math.max(0, Math.floor(parsed.gold ?? 0)),
          version: 3,
        };
      } else cache = defaultSave();
    } catch { cache = defaultSave(); }
  }
  cache.daily = ensureDaily(cache.daily);
  return cache;
}
export function mutateSave(fn: (s: SaveData) => void): SaveData {
  const s = getSave(); fn(s);
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* */ }
  return s;
}
export function updateSettings(partial: Partial<SettingsState>) {
  mutateSave(s => { s.settings = { ...s.settings, ...partial }; });
  return getSave().settings;
}
export function selectCharacter(id: CharId) {
  if (!getSave().unlockedCharacters.includes(id)) return false;
  mutateSave(s => { s.selectedCharacter = id; }); return true;
}
export function selectSkin(charId: CharId, skinId: SkinId) {
  if (!(getSave().ownedSkins[charId] ?? []).includes(skinId)) return false;
  mutateSave(s => { s.selectedSkins[charId] = skinId; }); return true;
}
export function unlockCharacter(id: CharId): { ok: boolean; reason?: string } {
  const char = CHARACTERS.find(c => c.id === id);
  if (!char) return { ok: false, reason: '未知角色' };
  const s = getSave();
  if (s.unlockedCharacters.includes(id)) return { ok: false, reason: '已解锁' };
  if (char.unlockCost > 0 && s.gold < char.unlockCost) return { ok: false, reason: '金币不足' };
  mutateSave(d => { if (char.unlockCost > 0) d.gold -= char.unlockCost; if (!d.unlockedCharacters.includes(id)) d.unlockedCharacters.push(id); });
  return { ok: true };
}
export function unlockSkin(charId: CharId, skinId: SkinId): { ok: boolean; reason?: string } {
  const char = CHARACTERS.find(c => c.id === charId);
  const skin = char?.skins.find(x => x.id === skinId);
  if (!char || !skin) return { ok: false, reason: '未知皮肤' };
  const s = getSave();
  if (!s.unlockedCharacters.includes(charId)) return { ok: false, reason: '先解锁角色' };
  if ((s.ownedSkins[charId] ?? []).includes(skinId)) return { ok: false, reason: '已拥有' };
  if (skin.cost > 0 && s.gold < skin.cost) return { ok: false, reason: '金币不足' };
  mutateSave(d => {
    if (skin.cost > 0) d.gold -= skin.cost;
    const list = new Set(d.ownedSkins[charId] ?? ['default']); list.add(skinId);
    d.ownedSkins[charId] = [...list];
  });
  return { ok: true };
}

function bumpAch(id: string, progress: number): AchievementDef[] {
  const newly: AchievementDef[] = [];
  const def = ACHIEVEMENT_DEFS.find(a => a.id === id); if (!def) return newly;
  mutateSave(s => {
    const cur = s.achievements[id] ?? { unlocked: false, progress: 0 };
    cur.progress = Math.max(cur.progress, progress);
    if (!cur.unlocked && cur.progress >= def.target) {
      cur.unlocked = true; cur.unlockedAt = Date.now();
      s.gold += def.goldReward; s.stats.goldEarned += def.goldReward; newly.push(def);
    }
    s.achievements[id] = cur;
  });
  return newly;
}

export interface SettlementResult {
  gold: { base: number; kills: number; survival: number; level: number; dailyBonus: number; total: number };
  newAchievements: AchievementDef[];
  dailyCompletedNow: boolean;
}
/** Soft gold only — never permanent combat stats. */
export function settleMatch(result: MatchResult): SettlementResult {
  const seconds = Math.floor(result.elapsedMs / 1000);
  const gold = { base: 12, kills: result.kills * 3, survival: Math.floor(seconds / 12) * 2, level: Math.max(0, result.level - 1) * 4, dailyBonus: 0, total: 0 };
  gold.total = gold.base + gold.kills + gold.survival + gold.level;
  let dailyCompletedNow = false;
  mutateSave(s => {
    s.stats.matchesPlayed += 1; s.stats.totalKills += result.kills; s.stats.totalDeaths += 1;
    s.stats.totalSurviveMs += result.elapsedMs;
    s.stats.highestLevel = Math.max(s.stats.highestLevel, result.level);
    s.stats.bestSurviveMs = Math.max(s.stats.bestSurviveMs, result.elapsedMs);
    s.stats.bestKills = Math.max(s.stats.bestKills, result.kills);
    s.stats.charactersUsed[result.characterId] = (s.stats.charactersUsed[result.characterId] ?? 0) + 1;
    const def = describeDaily(s.daily);
    let metric = def.metric === 'kills' ? result.kills : def.metric === 'surviveMs' ? result.elapsedMs : result.level;
    s.daily.progress = Math.max(s.daily.progress, metric);
    if (!s.daily.completed && s.daily.progress >= s.daily.target) {
      s.daily.completed = true; dailyCompletedNow = true;
      if (!s.daily.claimed) { s.daily.claimed = true; gold.dailyBonus = def.goldReward; gold.total += def.goldReward; }
    }
    s.gold += gold.total; s.stats.goldEarned += gold.total;
  });
  const newly: AchievementDef[] = [];
  const s = getSave();
  newly.push(...bumpAch('first_blood', s.stats.totalKills));
  newly.push(...bumpAch('hunter_50', s.stats.totalKills));
  newly.push(...bumpAch('survivor_60', result.elapsedMs));
  newly.push(...bumpAch('survivor_180', result.elapsedMs));
  newly.push(...bumpAch('level_5', result.level));
  newly.push(...bumpAch('kills_12', result.kills));
  newly.push(...bumpAch('matches_5', s.stats.matchesPlayed));
  newly.push(...bumpAch('roster_3', s.unlockedCharacters.length));
  if (s.daily.completed) newly.push(...bumpAch('daily_once', 1));
  const skinUnlocks = Object.values(s.ownedSkins).reduce((n, list) => n + (list?.filter(id => id !== 'default').length ?? 0), 0);
  newly.push(...bumpAch('skin_1', skinUnlocks));
  return { gold, newAchievements: newly, dailyCompletedNow };
}
export function listAchievements() {
  const s = getSave();
  return ACHIEVEMENT_DEFS.map(def => ({ ...def, ...(s.achievements[def.id] ?? { unlocked: false, progress: 0 }) }));
}
export function formatStatsLines() {
  const st = getSave().stats;
  return [
    "对局 " + st.matchesPlayed,
    "累计击杀 " + st.totalKills,
    "最长存活 " + Math.floor(st.bestSurviveMs/1000) + " 秒",
    "单局最高击杀 " + st.bestKills,
    "最高等级 " + st.highestLevel,
    "累计获得金币 " + st.goldEarned,
  ];
}
