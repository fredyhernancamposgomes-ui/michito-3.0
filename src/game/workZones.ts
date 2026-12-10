import { FLOOR_STRUCTURE_KINDS, KingdomStructureInstance, MichiJob, StructureKind } from './michiData';
import { CROP_STRUCTURE_KINDS, getPlaceableItemForStructure } from './minecraftProgression';
import { isTreeKind } from './worldArt';
import { ResourceInstance, TILE_SIZE } from './worldGen';

export type WorkZoneKind = 'granja' | 'bosque' | 'despeje' | 'construccion' | 'guardia';

export type ZoneCropOption =
  | 'cultivo_trigo'
  | 'cultivo_hierba'
  | 'cultivo_hongo'
  | 'flor_plantada';

export type ZoneBuildOption =
  | 'piso_piedra'
  | 'piso_lab'
  | 'muro_piedra'
  | 'muralla_madera';

export interface WorkZone {
  id: string;
  kind: WorkZoneKind;
  minGx: number;
  minGy: number;
  maxGx: number;
  maxGy: number;
  cropKind?: ZoneCropOption;
  buildKind?: ZoneBuildOption;
  createdAt: number;
}

export interface PendingZoneSelection {
  minGx: number;
  minGy: number;
  maxGx: number;
  maxGy: number;
  cols: number;
  rows: number;
  screenX: number;
  screenY: number;
}

export interface WorkZoneMeta {
  kind: WorkZoneKind;
  label: string;
  short: string;
  fill: string;
  stroke: string;
  miniColor: string;
  badgeBg: string;
  desc: string;
}

export const WORK_ZONE_META: Record<WorkZoneKind, WorkZoneMeta> = {
  granja: {
    kind: 'granja',
    label: 'Granja',
    short: 'Granja',
    fill: 'rgba(140, 218, 74, 0.16)',
    stroke: '#9be85d',
    miniColor: '#8cd64a',
    badgeBg: 'rgba(34, 58, 22, 0.88)',
    desc: 'Aran, siembran, cosechan y replantan en ciclo continuo.',
  },
  bosque: {
    kind: 'bosque',
    label: 'Bosque',
    short: 'Bosque',
    fill: 'rgba(46, 184, 114, 0.17)',
    stroke: '#4ce092',
    miniColor: '#36c97a',
    badgeBg: 'rgba(18, 54, 38, 0.88)',
    desc: 'Plantan brotes en cuadrícula, talan árboles maduros y replantan.',
  },
  despeje: {
    kind: 'despeje',
    label: 'Despeje / Mina',
    short: 'Despeje',
    fill: 'rgba(244, 168, 66, 0.17)',
    stroke: '#f8be5c',
    miniColor: '#f2a841',
    badgeBg: 'rgba(64, 42, 16, 0.88)',
    desc: 'Talan árboles y pican rocas/vetas hasta dejar el terreno limpio.',
  },
  construccion: {
    kind: 'construccion',
    label: 'Obra / Piso',
    short: 'Obra',
    fill: 'rgba(84, 178, 255, 0.17)',
    stroke: '#6ec4ff',
    miniColor: '#5cb8ff',
    badgeBg: 'rgba(18, 44, 68, 0.88)',
    desc: 'Colocan pisos en el interior o murallas en el perímetro del área.',
  },
  guardia: {
    kind: 'guardia',
    label: 'Guardia',
    short: 'Guardia',
    fill: 'rgba(242, 92, 92, 0.15)',
    stroke: '#ff7a7a',
    miniColor: '#f26363',
    badgeBg: 'rgba(68, 20, 22, 0.88)',
    desc: 'Patrullan el rectángulo y atacan a cualquier enemigo que entre.',
  },
};

export const ZONE_CROP_OPTIONS: Array<{ kind: ZoneCropOption; label: string; seedItem: string }> = [
  { kind: 'cultivo_trigo', label: 'Trigo', seedItem: 'semilla_trigo' },
  { kind: 'cultivo_hierba', label: 'Gatera', seedItem: 'hierba_gatera' },
  { kind: 'cultivo_hongo', label: 'Hongos', seedItem: 'hongo' },
  { kind: 'flor_plantada', label: 'Flores', seedItem: 'petalos' },
];

export const ZONE_BUILD_OPTIONS: Array<{
  kind: ZoneBuildOption;
  label: string;
  mode: 'fill' | 'border';
  itemId: string;
  fallbackCost: Record<string, number>;
}> = [
  {
    kind: 'piso_piedra',
    label: 'Piso Piedra',
    mode: 'fill',
    itemId: 'piso_piedra_item',
    fallbackCost: { piedra: 1 },
  },
  {
    kind: 'piso_lab',
    label: 'Piso Lab.',
    mode: 'fill',
    itemId: 'piso_lab_item',
    fallbackCost: { piedra: 1, cristal: 1 },
  },
  {
    kind: 'muro_piedra',
    label: 'Muralla Piedra',
    mode: 'border',
    itemId: 'muro_piedra_item',
    fallbackCost: { piedra: 2 },
  },
  {
    kind: 'muralla_madera',
    label: 'Empalizada',
    mode: 'border',
    itemId: 'muralla_madera_item',
    fallbackCost: { madera: 2 },
  },
];

export const MAX_ZONE_SPAN = 10;

export function normalizeZoneRect(
  gx1: number,
  gy1: number,
  gx2: number,
  gy2: number,
  maxSpan = MAX_ZONE_SPAN
): { minGx: number; minGy: number; maxGx: number; maxGy: number; cols: number; rows: number } {
  const rawDx = gx2 - gx1;
  const rawDy = gy2 - gy1;
  const clampedGx2 =
    Math.abs(rawDx) >= maxSpan ? gx1 + Math.sign(rawDx) * (maxSpan - 1) : gx2;
  const clampedGy2 =
    Math.abs(rawDy) >= maxSpan ? gy1 + Math.sign(rawDy) * (maxSpan - 1) : gy2;

  const minGx = Math.min(gx1, clampedGx2);
  const maxGx = Math.max(gx1, clampedGx2);
  const minGy = Math.min(gy1, clampedGy2);
  const maxGy = Math.max(gy1, clampedGy2);

  return {
    minGx,
    minGy,
    maxGx,
    maxGy,
    cols: maxGx - minGx + 1,
    rows: maxGy - minGy + 1,
  };
}

export function zoneBoundsWorld(zone: Pick<WorkZone, 'minGx' | 'minGy' | 'maxGx' | 'maxGy'>): {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
} {
  const x = zone.minGx * TILE_SIZE;
  const y = zone.minGy * TILE_SIZE;
  const w = (zone.maxGx - zone.minGx + 1) * TILE_SIZE;
  const h = (zone.maxGy - zone.minGy + 1) * TILE_SIZE;
  return { x, y, w, h, cx: x + w * 0.5, cy: y + h * 0.5 };
}

export interface ZoneCell {
  gx: number;
  gy: number;
  x: number;
  y: number;
  isBorder: boolean;
}

export function getZoneCells(zone: Pick<WorkZone, 'minGx' | 'minGy' | 'maxGx' | 'maxGy'>): ZoneCell[] {
  const cells: ZoneCell[] = [];
  for (let gy = zone.minGy; gy <= zone.maxGy; gy++) {
    for (let gx = zone.minGx; gx <= zone.maxGx; gx++) {
      cells.push({
        gx,
        gy,
        x: gx * TILE_SIZE + TILE_SIZE * 0.5,
        y: gy * TILE_SIZE + TILE_SIZE * 0.5,
        isBorder: gx === zone.minGx || gx === zone.maxGx || gy === zone.minGy || gy === zone.maxGy,
      });
    }
  }
  return cells;
}

export function isPointInZone(
  zone: Pick<WorkZone, 'minGx' | 'minGy' | 'maxGx' | 'maxGy'>,
  wx: number,
  wy: number,
  padPx = 0
): boolean {
  const b = zoneBoundsWorld(zone);
  return wx >= b.x - padPx && wx <= b.x + b.w + padPx && wy >= b.y - padPx && wy <= b.y + b.h + padPx;
}

export function getZoneBuildPayment(
  buildKind: ZoneBuildOption,
  inventory: Record<string, number>
): { canAfford: boolean; spend: Record<string, number> } {
  const opt = ZONE_BUILD_OPTIONS.find((o) => o.kind === buildKind);
  if (!opt) return { canAfford: false, spend: {} };
  if ((inventory[opt.itemId] ?? 0) >= 1) {
    return { canAfford: true, spend: { [opt.itemId]: 1 } };
  }
  for (const [itemId, amt] of Object.entries(opt.fallbackCost)) {
    if ((inventory[itemId] ?? 0) < amt) {
      return { canAfford: false, spend: {} };
    }
  }
  return { canAfford: true, spend: { ...opt.fallbackCost } };
}

export function getZoneCropSeedItem(cropKind: ZoneCropOption): string {
  return (
    ZONE_CROP_OPTIONS.find((o) => o.kind === cropKind)?.seedItem ??
    getPlaceableItemForStructure(cropKind) ??
    'semilla_trigo'
  );
}

export function getZoneJobPriority(job: MichiJob, zoneKind: WorkZoneKind): number {
  switch (zoneKind) {
    case 'granja':
      if (job === 'granjero') return 100;
      if (job === 'reforestador') return 35;
      if (job === 'lenador' || job === 'constructor') return 18;
      return 0;
    case 'bosque':
      if (job === 'reforestador') return 100;
      if (job === 'lenador') return 92;
      if (job === 'granjero') return 26;
      return 0;
    case 'despeje':
      if (job === 'lenador' || job === 'minero') return 98;
      if (job === 'constructor') return 45;
      if (job === 'granjero' || job === 'reforestador') return 25;
      return 0;
    case 'construccion':
      if (job === 'constructor') return 100;
      if (job === 'minero' || job === 'lenador') return 28;
      return 0;
    case 'guardia':
      return job === 'guardia' ? 100 : 0;
  }
}

export type ZoneTaskAction =
  | 'harvest_crop'
  | 'plant_crop'
  | 'chop_tree'
  | 'plant_sapling'
  | 'clear_resource'
  | 'build_tile'
  | 'guard_patrol';

export interface ZoneTask {
  zoneId: string;
  zoneKind: WorkZoneKind;
  reservationKey: string;
  action: ZoneTaskAction;
  x: number;
  y: number;
  targetStructureId?: string;
  targetResourceId?: string;
  cropKind?: ZoneCropOption;
  buildKind?: ZoneBuildOption;
}

export interface ZoneTaskSearchContext {
  michiX: number;
  michiY: number;
  michiIndex: number;
  job: MichiJob;
  zones: WorkZone[];
  reservedKeys: Set<string>;
  structures: KingdomStructureInstance[];
  saplings: Array<{ x: number; y: number }>;
  resources: ResourceInstance[];
  inventory: Record<string, number>;
  isWalkable: (x: number, y: number, allowWaterBridge?: boolean) => boolean;
}

const CROP_SET = new Set<StructureKind>(CROP_STRUCTURE_KINDS);

export function findBestZoneTaskForMichi(ctx: ZoneTaskSearchContext): ZoneTask | null {
  if (ctx.zones.length === 0) return null;

  // Score zones by job affinity first, then proximity
  const rankedZones = ctx.zones
    .map((z) => {
      const prio = getZoneJobPriority(ctx.job, z.kind);
      const b = zoneBoundsWorld(z);
      const dist = Math.hypot(b.cx - ctx.michiX, b.cy - ctx.michiY);
      return { zone: z, prio, dist };
    })
    .filter((entry) => entry.prio > 0 && entry.dist < 900)
    .sort((a, b) => b.prio - a.prio || a.dist - b.dist);

  for (const { zone } of rankedZones) {
    const task = pickTaskInsideZone(zone, ctx);
    if (task) return task;
  }

  return null;
}

function pickTaskInsideZone(zone: WorkZone, ctx: ZoneTaskSearchContext): ZoneTask | null {
  if (zone.kind === 'granja') {
    const cropKind: ZoneCropOption = zone.cropKind ?? 'cultivo_trigo';

    // 1. Harvest any mature crop inside the farm zone first
    let bestHarvest: { s: KingdomStructureInstance; dist: number; key: string } | null = null;
    for (const s of ctx.structures) {
      if (!s.built || !CROP_SET.has(s.kind) || (s.cropProgress ?? 0) < 1) continue;
      if (!isPointInZone(zone, s.x, s.y, 4)) continue;
      const key = `crop:${s.id}`;
      if (ctx.reservedKeys.has(key)) continue;
      const dist = Math.hypot(s.x - ctx.michiX, s.y - ctx.michiY);
      if (!bestHarvest || dist < bestHarvest.dist) {
        bestHarvest = { s, dist, key };
      }
    }
    if (bestHarvest) {
      return {
        zoneId: zone.id,
        zoneKind: zone.kind,
        reservationKey: bestHarvest.key,
        action: 'harvest_crop',
        x: bestHarvest.s.x,
        y: bestHarvest.s.y,
        targetStructureId: bestHarvest.s.id,
        cropKind,
      };
    }

    // 2. Sow crops on open cells (auto-tilling beneath wheat/catnip!)
    const seedItem = getZoneCropSeedItem(cropKind);
    const hasSeedOrFreeWheat =
      cropKind === 'cultivo_trigo' || (ctx.inventory[seedItem] ?? 0) > 0;
    if (!hasSeedOrFreeWheat) return null;

    let bestCell: { cell: ZoneCell; dist: number; key: string } | null = null;
    for (const cell of getZoneCells(zone)) {
      const key = `${zone.id}:${cell.gx},${cell.gy}`;
      if (ctx.reservedKeys.has(key)) continue;
      if (!ctx.isWalkable(cell.x, cell.y, false)) continue;
      const blockedByStruct = ctx.structures.some(
        (s) =>
          !FLOOR_STRUCTURE_KINDS.has(s.kind) &&
          Math.hypot(s.x - cell.x, s.y - cell.y) < 16
      );
      if (blockedByStruct) continue;
      const blockedByRes = ctx.resources.some(
        (r) => r.hp > 0 && r.solid && Math.hypot(r.x - cell.x, r.y - cell.y) < 18
      );
      if (blockedByRes) continue;
      const dist = Math.hypot(cell.x - ctx.michiX, cell.y - ctx.michiY);
      if (!bestCell || dist < bestCell.dist) {
        bestCell = { cell, dist, key };
      }
    }
    if (bestCell) {
      return {
        zoneId: zone.id,
        zoneKind: zone.kind,
        reservationKey: bestCell.key,
        action: 'plant_crop',
        x: bestCell.cell.x,
        y: bestCell.cell.y,
        cropKind,
      };
    }
    return null;
  }

  if (zone.kind === 'bosque') {
    // 1. Chop any grown tree inside the forestry zone
    let bestTree: { r: ResourceInstance; dist: number; key: string } | null = null;
    for (const r of ctx.resources) {
      if (r.hp <= 0 || !isTreeKind(r.kind)) continue;
      if (!isPointInZone(zone, r.x, r.y, 6)) continue;
      const key = `res:${r.id}`;
      if (ctx.reservedKeys.has(key)) continue;
      const dist = Math.hypot(r.x - ctx.michiX, r.y - ctx.michiY);
      if (!bestTree || dist < bestTree.dist) {
        bestTree = { r, dist, key };
      }
    }
    if (bestTree) {
      return {
        zoneId: zone.id,
        zoneKind: zone.kind,
        reservationKey: bestTree.key,
        action: 'chop_tree',
        x: bestTree.r.x,
        y: bestTree.r.y,
        targetResourceId: bestTree.r.id,
      };
    }

    // 2. Plant saplings in tidy orchard spacing (every 2 tiles so trees never crowd!)
    let bestCell: { cell: ZoneCell; dist: number; key: string } | null = null;
    for (const cell of getZoneCells(zone)) {
      if ((cell.gx - zone.minGx) % 2 !== 0 || (cell.gy - zone.minGy) % 2 !== 0) continue;
      const key = `${zone.id}:${cell.gx},${cell.gy}`;
      if (ctx.reservedKeys.has(key)) continue;
      if (!ctx.isWalkable(cell.x, cell.y, false)) continue;
      const hasSap = ctx.saplings.some((s) => Math.hypot(s.x - cell.x, s.y - cell.y) < 24);
      if (hasSap) continue;
      const hasRes = ctx.resources.some(
        (r) => r.hp > 0 && Math.hypot(r.x - cell.x, r.y - cell.y) < 24
      );
      if (hasRes) continue;
      const hasStruct = ctx.structures.some((s) => Math.hypot(s.x - cell.x, s.y - cell.y) < 24);
      if (hasStruct) continue;
      const dist = Math.hypot(cell.x - ctx.michiX, cell.y - ctx.michiY);
      if (!bestCell || dist < bestCell.dist) {
        bestCell = { cell, dist, key };
      }
    }
    if (bestCell) {
      return {
        zoneId: zone.id,
        zoneKind: zone.kind,
        reservationKey: bestCell.key,
        action: 'plant_sapling',
        x: bestCell.cell.x,
        y: bestCell.cell.y,
      };
    }
    return null;
  }

  if (zone.kind === 'despeje') {
    let bestRes: { r: ResourceInstance; dist: number; key: string } | null = null;
    for (const r of ctx.resources) {
      if (r.hp <= 0) continue;
      if (!isPointInZone(zone, r.x, r.y, 8)) continue;
      const key = `res:${r.id}`;
      if (ctx.reservedKeys.has(key)) continue;
      const dist = Math.hypot(r.x - ctx.michiX, r.y - ctx.michiY);
      if (!bestRes || dist < bestRes.dist) {
        bestRes = { r, dist, key };
      }
    }
    if (bestRes) {
      return {
        zoneId: zone.id,
        zoneKind: zone.kind,
        reservationKey: bestRes.key,
        action: 'clear_resource',
        x: bestRes.r.x,
        y: bestRes.r.y,
        targetResourceId: bestRes.r.id,
      };
    }
    return null;
  }

  if (zone.kind === 'construccion') {
    const buildKind: ZoneBuildOption = zone.buildKind ?? 'piso_piedra';
    const opt = ZONE_BUILD_OPTIONS.find((o) => o.kind === buildKind);
    if (!opt) return null;
    const pay = getZoneBuildPayment(buildKind, ctx.inventory);
    if (!pay.canAfford) return null;

    const isFloor = opt.mode === 'fill';
    let bestCell: { cell: ZoneCell; dist: number; key: string } | null = null;
    for (const cell of getZoneCells(zone)) {
      if (!isFloor && !cell.isBorder) continue;
      const key = `${zone.id}:${cell.gx},${cell.gy}`;
      if (ctx.reservedKeys.has(key)) continue;
      if (!ctx.isWalkable(cell.x, cell.y, false)) continue;

      const alreadyBuilt = ctx.structures.some((s) => {
        if (Math.hypot(s.x - cell.x, s.y - cell.y) >= 16) return false;
        if (isFloor) return FLOOR_STRUCTURE_KINDS.has(s.kind);
        return !FLOOR_STRUCTURE_KINDS.has(s.kind);
      });
      if (alreadyBuilt) continue;

      if (!isFloor) {
        const blockedByRes = ctx.resources.some(
          (r) => r.hp > 0 && r.solid && Math.hypot(r.x - cell.x, r.y - cell.y) < 18
        );
        if (blockedByRes) continue;
      }

      const dist = Math.hypot(cell.x - ctx.michiX, cell.y - ctx.michiY);
      if (!bestCell || dist < bestCell.dist) {
        bestCell = { cell, dist, key };
      }
    }
    if (bestCell) {
      return {
        zoneId: zone.id,
        zoneKind: zone.kind,
        reservationKey: bestCell.key,
        action: 'build_tile',
        x: bestCell.cell.x,
        y: bestCell.cell.y,
        buildKind,
      };
    }
    return null;
  }

  if (zone.kind === 'guardia') {
    // Spread guards cleanly across corners/perimeter of the guard zone
    const cells = getZoneCells(zone).filter((c) => c.isBorder && ctx.isWalkable(c.x, c.y, false));
    const pool = cells.length > 0 ? cells : getZoneCells(zone);
    if (pool.length === 0) return null;
    const picked = pool[ctx.michiIndex % pool.length];
    return {
      zoneId: zone.id,
      zoneKind: zone.kind,
      reservationKey: `guard:${zone.id}:${ctx.michiIndex}`,
      action: 'guard_patrol',
      x: picked.x,
      y: picked.y,
    };
  }

  return null;
}
