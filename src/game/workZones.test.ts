import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findBestZoneTaskForMichi,
  getZoneBuildPayment,
  getZoneCells,
  isPointInZone,
  normalizeZoneRect,
  WorkZone,
  zoneBoundsWorld,
} from './workZones';
import { TILE_SIZE } from './worldGen';

test('normalizeZoneRect handles inverted drags and clamps to MAX_ZONE_SPAN', () => {
  const r1 = normalizeZoneRect(5, 4, 2, 1);
  assert.equal(r1.minGx, 2);
  assert.equal(r1.maxGx, 5);
  assert.equal(r1.minGy, 1);
  assert.equal(r1.maxGy, 4);
  assert.equal(r1.cols, 4);
  assert.equal(r1.rows, 4);

  const clamped = normalizeZoneRect(0, 0, 25, -20, 10);
  assert.equal(clamped.cols, 10);
  assert.equal(clamped.rows, 10);
  assert.equal(clamped.maxGx, 9);
  assert.equal(clamped.minGy, -9);
});

test('Parallel cell reservation spreads 2 Michi farmers onto distinct tiles inside a Granja zone', () => {
  const zone: WorkZone = {
    id: 'z1',
    kind: 'granja',
    minGx: 0,
    minGy: 0,
    maxGx: 2,
    maxGy: 1,
    cropKind: 'cultivo_trigo',
    createdAt: 1,
  };
  const reserved = new Set<string>();
  const t1 = findBestZoneTaskForMichi({
    michiX: 16,
    michiY: 16,
    michiIndex: 1,
    job: 'granjero',
    zones: [zone],
    reservedKeys: reserved,
    structures: [],
    saplings: [],
    resources: [],
    inventory: { semilla_trigo: 4 },
    isWalkable: () => true,
  });
  assert.ok(t1);
  assert.equal(t1.action, 'plant_crop');
  reserved.add(t1.reservationKey);

  const t2 = findBestZoneTaskForMichi({
    michiX: 16,
    michiY: 16,
    michiIndex: 2,
    job: 'granjero',
    zones: [zone],
    reservedKeys: reserved,
    structures: [],
    saplings: [],
    resources: [],
    inventory: { semilla_trigo: 4 },
    isWalkable: () => true,
  });
  assert.ok(t2);
  assert.equal(t2.action, 'plant_crop');
  assert.notEqual(t2.reservationKey, t1.reservationKey);
});

test('Bosque zone plants spaced orchard saplings and prioritizes chopping mature trees', () => {
  const zone: WorkZone = {
    id: 'z_forest',
    kind: 'bosque',
    minGx: 0,
    minGy: 0,
    maxGx: 3,
    maxGy: 3,
    createdAt: 1,
  };
  const b = zoneBoundsWorld(zone);
  assert.equal(b.w, 4 * TILE_SIZE);
  assert.equal(isPointInZone(zone, b.cx, b.cy), true);

  // With a mature tree inside, Michi chops it first
  const chopTask = findBestZoneTaskForMichi({
    michiX: 0,
    michiY: 0,
    michiIndex: 1,
    job: 'lenador',
    zones: [zone],
    reservedKeys: new Set(),
    structures: [],
    saplings: [],
    resources: [
      {
        id: 'tree_1',
        kind: 'oak',
        x: 16,
        y: 16,
        hp: 5,
        maxHp: 5,
        solid: true,
        radius: 12,
        scale: 1,
        hitFlash: 0,
        shakeTimer: 0,
      },
    ],
    inventory: { brote: 3 },
    isWalkable: () => true,
  });
  assert.equal(chopTask?.action, 'chop_tree');

  // Without trees, Michi plants saplings on spaced grid cells
  const plantTask = findBestZoneTaskForMichi({
    michiX: 0,
    michiY: 0,
    michiIndex: 1,
    job: 'reforestador',
    zones: [zone],
    reservedKeys: new Set(),
    structures: [],
    saplings: [],
    resources: [],
    inventory: { brote: 3 },
    isWalkable: () => true,
  });
  assert.equal(plantTask?.action, 'plant_sapling');
});

test('Construccion zone prefers crafted block items, falls back to raw stone/wood, and builds walls on perimeter only', () => {
  assert.deepEqual(getZoneBuildPayment('piso_piedra', { piso_piedra_item: 2, piedra: 10 }), {
    canAfford: true,
    spend: { piso_piedra_item: 1 },
  });
  assert.deepEqual(getZoneBuildPayment('piso_piedra', { piedra: 5 }), {
    canAfford: true,
    spend: { piedra: 1 },
  });
  assert.equal(getZoneBuildPayment('muro_piedra', { piedra: 1 }).canAfford, false);

  const wallZone: WorkZone = {
    id: 'z_wall',
    kind: 'construccion',
    minGx: 0,
    minGy: 0,
    maxGx: 2,
    maxGy: 2,
    buildKind: 'muro_piedra',
    createdAt: 1,
  };
  const cells = getZoneCells(wallZone);
  assert.equal(cells.filter((c) => c.isBorder).length, 8);
  assert.equal(cells.filter((c) => !c.isBorder).length, 1);

  const task = findBestZoneTaskForMichi({
    michiX: 48,
    michiY: 48,
    michiIndex: 1,
    job: 'constructor',
    zones: [wallZone],
    reservedKeys: new Set(),
    structures: [],
    saplings: [],
    resources: [],
    inventory: { muro_piedra_item: 4 },
    isWalkable: () => true,
  });
  assert.equal(task?.action, 'build_tile');
  assert.equal(task?.buildKind, 'muro_piedra');
  // Center cell (48, 48) is NOT on the border, so Michi picks a border cell instead!
  assert.ok(task!.x !== 48 || task!.y !== 48);
});
