import type { KingdomStructureInstance } from './michiData';
import { isCropStructureKind } from './minecraftProgression';

export type CardinalDir = 'E' | 'S' | 'W' | 'N';

export const CONVEYOR_HALF_SPAN = 18;
export const CONVEYOR_ENEMY_SPEED = 64;
export const CONVEYOR_DROP_SPEED = 84;

export const HOPPER_PULL_RADIUS = 114;
export const HOPPER_COLLECT_RADIUS = 20;
export const HOPPER_PULL_SPEED = 165;

export const MOB_SPAWNER_INTERVAL = 5.5;
export const MOB_SPAWNER_LOCAL_CAP = 4;
export const MOB_SPAWNER_SCAN_RADIUS = 190;

export const GRINDER_HIT_RADIUS = 22;
export const GRINDER_DAMAGE = 26;
export const GRINDER_INTERVAL = 0.52;

export const HARVESTER_RADIUS = 88; // ~5x5 tiles centered on harvester
export const HARVESTER_INTERVAL = 1.8;

export const CATAPULT_RANGE = 340;
export const CATAPULT_COOLDOWN = 2.6;
export const CATAPULT_SPLASH_RADIUS = 58;
export const CATAPULT_DAMAGE = 52;
export const CATAPULT_SPEED = 245;

export const DRILL_INTERVAL = 4.2;

const DIR_ORDER: CardinalDir[] = ['E', 'S', 'W', 'N'];

export function nextCardinalDir(dir: CardinalDir): CardinalDir {
  const idx = DIR_ORDER.indexOf(dir);
  return DIR_ORDER[(idx + 1) % DIR_ORDER.length];
}

export function dirToVector(dir: CardinalDir): { dx: number; dy: number } {
  switch (dir) {
    case 'N':
      return { dx: 0, dy: -1 };
    case 'S':
      return { dx: 0, dy: 1 };
    case 'W':
      return { dx: -1, dy: 0 };
    case 'E':
    default:
      return { dx: 1, dy: 0 };
  }
}

export function dirLabelEs(dir: CardinalDir): string {
  switch (dir) {
    case 'N':
      return 'Norte ↑';
    case 'S':
      return 'Sur ↓';
    case 'W':
      return 'Oeste ←';
    case 'E':
    default:
      return 'Este →';
  }
}

export function computeConveyorPush(
  x: number,
  y: number,
  conveyors: ReadonlyArray<Pick<KingdomStructureInstance, 'x' | 'y' | 'built' | 'facing'>>,
  speed: number
): { vx: number; vy: number; onBelt: boolean } {
  let vx = 0;
  let vy = 0;
  let hits = 0;
  for (const belt of conveyors) {
    if (!belt.built) continue;
    if (Math.abs(x - belt.x) <= CONVEYOR_HALF_SPAN && Math.abs(y - belt.y) <= CONVEYOR_HALF_SPAN) {
      const vec = dirToVector(belt.facing ?? 'E');
      vx += vec.dx * speed;
      vy += vec.dy * speed;
      hits++;
    }
  }
  if (hits === 0) return { vx: 0, vy: 0, onBelt: false };
  return { vx: vx / hits, vy: vy / hits, onBelt: true };
}

export interface PullableDrop {
  id: string;
  x: number;
  y: number;
  item: string;
  amount: number;
}

export function stepHopperDropPull(
  drop: PullableDrop,
  hoppers: ReadonlyArray<Pick<KingdomStructureInstance, 'id' | 'x' | 'y' | 'built'>>,
  dt: number
): { collectedByHopperId: string | null; pulled: boolean } {
  let nearest: Pick<KingdomStructureInstance, 'id' | 'x' | 'y' | 'built'> | null = null;
  let bestDist = HOPPER_PULL_RADIUS;

  for (const h of hoppers) {
    if (!h.built) continue;
    const d = Math.hypot(h.x - drop.x, h.y - drop.y);
    if (d < bestDist) {
      bestDist = d;
      nearest = h;
    }
  }

  if (!nearest) return { collectedByHopperId: null, pulled: false };
  if (bestDist <= HOPPER_COLLECT_RADIUS) {
    return { collectedByHopperId: nearest.id, pulled: true };
  }

  const step = Math.min(bestDist, HOPPER_PULL_SPEED * dt);
  drop.x += ((nearest.x - drop.x) / bestDist) * step;
  drop.y += ((nearest.y - drop.y) / bestDist) * step;

  if (Math.hypot(nearest.x - drop.x, nearest.y - drop.y) <= HOPPER_COLLECT_RADIUS) {
    return { collectedByHopperId: nearest.id, pulled: true };
  }
  return { collectedByHopperId: null, pulled: true };
}

export function chooseMobFarmSpawnPoint(
  spawner: Pick<KingdomStructureInstance, 'x' | 'y'>,
  conveyors: ReadonlyArray<Pick<KingdomStructureInstance, 'x' | 'y' | 'built'>>,
  isBlocked: (wx: number, wy: number) => boolean,
  rollIndex: number
): { x: number; y: number } | null {
  // Prefer placing spawned mob directly onto an adjacent conveyor belt (classic mob farm funnel!)
  const adjacentBelts = conveyors.filter(
    (b) => b.built && Math.hypot(b.x - spawner.x, b.y - spawner.y) <= 52
  );
  if (adjacentBelts.length > 0) {
    const pick = adjacentBelts[Math.abs(rollIndex) % adjacentBelts.length];
    if (!isBlocked(pick.x, pick.y)) {
      return { x: pick.x, y: pick.y };
    }
  }

  // Otherwise try 8 clean ring offsets around the spawner
  const offsets: Array<[number, number]> = [
    [32, 0],
    [-32, 0],
    [0, 32],
    [0, -32],
    [28, 28],
    [-28, 28],
    [28, -28],
    [-28, -28],
  ];
  for (let i = 0; i < offsets.length; i++) {
    const [ox, oy] = offsets[(Math.abs(rollIndex) + i) % offsets.length];
    const tx = spawner.x + ox;
    const ty = spawner.y + oy;
    if (!isBlocked(tx, ty)) return { x: tx, y: ty };
  }
  return null;
}

const FARM_MOB_TYPES = ['slime', 'goblin', 'bat', 'slime'] as const;

export function pickFarmMobType(rollIndex: number): string {
  return FARM_MOB_TYPES[Math.abs(rollIndex) % FARM_MOB_TYPES.length];
}

export function findMatureCropsForHarvester(
  harvester: Pick<KingdomStructureInstance, 'x' | 'y' | 'built'>,
  structures: ReadonlyArray<KingdomStructureInstance>
): KingdomStructureInstance[] {
  if (!harvester.built) return [];
  const ready: KingdomStructureInstance[] = [];
  for (const s of structures) {
    if (!s.built || !isCropStructureKind(s.kind)) continue;
    if ((s.cropProgress ?? 0) < 1) continue;
    if (Math.hypot(s.x - harvester.x, s.y - harvester.y) <= HARVESTER_RADIUS) {
      ready.push(s);
    }
  }
  return ready;
}

export interface TargetableEnemy {
  id: string | number;
  x: number;
  y: number;
  hp: number;
}

export function pickCatapultClusterTarget<T extends TargetableEnemy>(
  catapult: Pick<KingdomStructureInstance, 'x' | 'y'>,
  enemies: ReadonlyArray<T>
): T | null {
  const inRange = enemies.filter(
    (e) => e.hp > 0 && Math.hypot(e.x - catapult.x, e.y - catapult.y) <= CATAPULT_RANGE
  );
  if (inRange.length === 0) return null;

  let best: T | null = null;
  let bestScore = -Infinity;
  for (const cand of inRange) {
    let cluster = 0;
    for (const other of inRange) {
      if (Math.hypot(other.x - cand.x, other.y - cand.y) <= CATAPULT_SPLASH_RADIUS) {
        cluster++;
      }
    }
    const dist = Math.hypot(cand.x - catapult.x, cand.y - catapult.y);
    const score = cluster * 100 - dist * 0.15;
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best;
}

export function getDrillYieldForPosition(
  wx: number,
  wy: number,
  nearbyResources: ReadonlyArray<{ kind: string; x: number; y: number }>,
  cycle: number
): { item: string; amount: number } {
  // Check if drill is placed near a rich vein or crystal
  for (const r of nearbyResources) {
    if (Math.hypot(r.x - wx, r.y - wy) > 96) continue;
    if (r.kind === 'veta_cristal' || r.kind === 'crystal') return { item: 'cristal', amount: 1 };
    if (r.kind === 'veta_oro') return { item: 'oro', amount: 1 };
    if (r.kind === 'veta_hierro') return { item: 'mineral', amount: 2 };
    if (r.kind === 'veta_cobre') return { item: 'cobre', amount: 2 };
  }
  // Standard industrial extraction cycle anywhere on solid ground: alternating piedra & mineral
  return cycle % 2 === 0 ? { item: 'mineral', amount: 1 } : { item: 'piedra', amount: 2 };
}
