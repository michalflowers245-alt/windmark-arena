/** Enemy AI archetypes + dynamic difficulty + steering helpers. */

import { WORLD_H, WORLD_W } from './config';

export type AiType =
  | 'chaser'
  | 'shooter'
  | 'guerrilla'
  | 'tank'
  | 'assassin'
  | 'controller';

export const AI_TYPES: AiType[] = [
  'chaser',
  'shooter',
  'guerrilla',
  'tank',
  'assassin',
  'controller',
];

export interface DifficultyState {
  phaseLabel: string;
  fireRateMul: number;
  telegraphScale: number;
  targetAlive: number;
  leadAim: number;
  typeWeights: Partial<Record<AiType, number>>;
  eliteChance: number;
  maxEnemyArrows: number;
  globalShotGapMs: number;
}

/** Early soft → mid volume → late elites. No infinite HP stacking. */
export function getDifficulty(elapsedMs: number): DifficultyState {
  if (elapsedMs < 90_000) {
    const t = elapsedMs / 90_000;
    return {
      phaseLabel: '试炼初期',
      fireRateMul: 0.65 + t * 0.2,
      telegraphScale: 1.35 - t * 0.2,
      targetAlive: Math.round(5 + t * 2),
      leadAim: 0.25 + t * 0.2,
      typeWeights: {
        chaser: 3,
        shooter: 3,
        guerrilla: 1,
        tank: 0.4,
        assassin: 0,
        controller: 0.5,
      },
      eliteChance: 0,
      maxEnemyArrows: 8,
      globalShotGapMs: 180,
    };
  }
  if (elapsedMs < 300_000) {
    const t = (elapsedMs - 90_000) / 210_000;
    return {
      phaseLabel: '试炼中期',
      fireRateMul: 0.85 + t * 0.2,
      telegraphScale: 1.15 - t * 0.15,
      targetAlive: Math.round(7 + t * 3),
      leadAim: 0.45 + t * 0.25,
      typeWeights: {
        chaser: 2,
        shooter: 2.5,
        guerrilla: 2,
        tank: 1.2,
        assassin: 0.8 + t,
        controller: 1.5,
      },
      eliteChance: 0.04 + t * 0.08,
      maxEnemyArrows: 12,
      globalShotGapMs: 140,
    };
  }
  const lateT = Math.min(1, (elapsedMs - 300_000) / 300_000);
  return {
    phaseLabel: '试炼后期',
    fireRateMul: Math.min(1.15, 1.05 + lateT * 0.1),
    telegraphScale: Math.max(0.85, 1.0 - lateT * 0.12),
    targetAlive: Math.round(10 + lateT * 3),
    leadAim: Math.min(0.92, 0.7 + lateT * 0.2),
    typeWeights: {
      chaser: 1.5,
      shooter: 2,
      guerrilla: 2,
      tank: 1.5,
      assassin: 2.2,
      controller: 2,
    },
    eliteChance: 0.12 + lateT * 0.1,
    maxEnemyArrows: 14,
    globalShotGapMs: 110,
  };
}

export function pickAiType(weights: Partial<Record<AiType, number>>): AiType {
  let total = 0;
  const entries: { id: AiType; w: number }[] = [];
  for (const id of AI_TYPES) {
    const w = weights[id] ?? 0;
    if (w > 0) {
      entries.push({ id, w });
      total += w;
    }
  }
  if (!total) return 'shooter';
  let r = Math.random() * total;
  for (const e of entries) {
    r -= e.w;
    if (r <= 0) return e.id;
  }
  return entries[entries.length - 1].id;
}

export const ARCH = {
  chaser: {
    name: '追击型',
    color: 0xe07a5f,
    speed: 1.05,
    hp: 1,
    distMin: 90,
    distMax: 170,
    cd: 980,
    tel: 380,
    aspd: 0.95,
    admg: 1,
    arng: 0.92,
    special: 'none' as const,
    retreatHp: 0.28,
  },
  shooter: {
    name: '射手型',
    color: 0x6bb3e0,
    speed: 0.95,
    hp: 0.9,
    distMin: 280,
    distMax: 400,
    cd: 1100,
    tel: 420,
    aspd: 1.05,
    admg: 1.05,
    arng: 1.08,
    special: 'none' as const,
    retreatHp: 0.32,
  },
  guerrilla: {
    name: '游击型',
    color: 0xc9a227,
    speed: 1.15,
    hp: 0.85,
    distMin: 220,
    distMax: 340,
    cd: 1050,
    tel: 320,
    aspd: 1,
    admg: 0.9,
    arng: 1,
    special: 'none' as const,
    retreatHp: 0.3,
  },
  tank: {
    name: '坦克型',
    color: 0x8b7355,
    speed: 0.62,
    hp: 1.75,
    distMin: 140,
    distMax: 240,
    cd: 1300,
    tel: 520,
    aspd: 0.85,
    admg: 1.25,
    arng: 0.85,
    special: 'none' as const,
    retreatHp: 0.22,
  },
  assassin: {
    name: '刺客型',
    color: 0xb44ac0,
    speed: 1.4,
    hp: 0.75,
    distMin: 50,
    distMax: 120,
    cd: 1400,
    tel: 260,
    aspd: 1.15,
    admg: 0.85,
    arng: 0.7,
    special: 'burst' as const,
    retreatHp: 0.35,
  },
  controller: {
    name: '控制型',
    color: 0x4a90a4,
    speed: 0.9,
    hp: 0.95,
    distMin: 240,
    distMax: 360,
    cd: 1250,
    tel: 450,
    aspd: 0.9,
    admg: 0.75,
    arng: 0.96,
    special: 'slow' as const,
    retreatHp: 0.3,
  },
};

export type ArchDef = (typeof ARCH)[AiType];

export function archetypeLabel(id: AiType): string {
  return ARCH[id].name;
}

export interface Vec2 {
  x: number;
  y: number;
}

export function normalize(x: number, y: number): Vec2 {
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len };
}

export function leadAimAngle(
  from: Vec2,
  target: Vec2,
  targetVel: Vec2,
  projectileSpeed: number,
  leadStrength: number,
): number {
  const dist = Math.hypot(target.x - from.x, target.y - from.y) || 1;
  const t = (dist / Math.max(1, projectileSpeed)) * leadStrength;
  return Math.atan2(
    target.y + targetVel.y * t - from.y,
    target.x + targetVel.x * t - from.x,
  );
}

export function hasLineOfSight(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  obstacles: { x: number; y: number; radius: number }[],
): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const steps = Math.ceil(len / 24);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x0 + dx * t;
    const py = y0 + dy * t;
    for (const o of obstacles) {
      if (Math.hypot(px - o.x, py - o.y) < o.radius + 6) return false;
    }
  }
  return true;
}

export function separationSteer(
  self: Vec2,
  peers: { x: number; y: number; alive?: boolean }[],
  radius: number,
  strength: number,
): Vec2 {
  let sx = 0;
  let sy = 0;
  let count = 0;
  for (const p of peers) {
    if (p === self || p.alive === false) continue;
    const dx = self.x - p.x;
    const dy = self.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 0 && d < radius) {
      const w = (radius - d) / radius;
      sx += (dx / d) * w;
      sy += (dy / d) * w;
      count++;
    }
  }
  if (!count) return { x: 0, y: 0 };
  const n = normalize(sx, sy);
  return { x: n.x * strength, y: n.y * strength };
}

export function obstacleAvoidSteer(
  self: Vec2,
  heading: Vec2,
  obstacles: { x: number; y: number; radius: number }[],
  lookAhead: number,
  strength: number,
): Vec2 {
  if (!obstacles.length) return { x: 0, y: 0 };
  const angles = [0, 0.45, -0.45, 0.9, -0.9];
  let bestScore = -Infinity;
  let best: Vec2 = { x: 0, y: 0 };
  const baseAng = Math.atan2(heading.y, heading.x);
  for (const off of angles) {
    const ang = baseAng + off;
    const tx = self.x + Math.cos(ang) * lookAhead;
    const ty = self.y + Math.sin(ang) * lookAhead;
    let blocked = 0;
    for (const o of obstacles) {
      const d = Math.hypot(tx - o.x, ty - o.y);
      if (d < o.radius + 28) blocked += (o.radius + 28 - d) / (o.radius + 28);
    }
    if (tx < 40 || ty < 40 || tx > WORLD_W - 40 || ty > WORLD_H - 40) blocked += 1.5;
    const score = 1 - blocked - Math.abs(off) * 0.15;
    if (score > bestScore) {
      bestScore = score;
      best = { x: Math.cos(ang), y: Math.sin(ang) };
    }
  }
  if (bestScore < 0.4) return { x: best.x * strength, y: best.y * strength };
  return { x: 0, y: 0 };
}

export function dodgeArrowsSteer(
  self: Vec2,
  arrows: { x: number; y: number; vx: number; vy: number; alive: boolean; owner: string }[],
  dodgeRadius: number,
  speed: number,
): Vec2 {
  let sx = 0;
  let sy = 0;
  let hit = 0;
  for (const a of arrows) {
    if (!a.alive || a.owner !== 'player') continue;
    const dx = self.x - a.x;
    const dy = self.y - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist > dodgeRadius || dist < 1) continue;
    const speedA = Math.hypot(a.vx, a.vy) || 1;
    const toward = (dx * (a.vx / speedA) + dy * (a.vy / speedA)) / dist;
    if (toward < 0.55) continue;
    const px = -a.vy / speedA;
    const py = a.vx / speedA;
    const side = dx * px + dy * py >= 0 ? 1 : -1;
    const urgency = 1 - dist / dodgeRadius;
    sx += px * side * urgency;
    sy += py * side * urgency;
    hit++;
  }
  if (!hit) return { x: 0, y: 0 };
  const n = normalize(sx, sy);
  return { x: n.x * speed, y: n.y * speed };
}

export function clampVec(v: Vec2, max: number): Vec2 {
  const len = Math.hypot(v.x, v.y);
  if (len <= max || len < 0.001) return v;
  return { x: (v.x / len) * max, y: (v.y / len) * max };
}
