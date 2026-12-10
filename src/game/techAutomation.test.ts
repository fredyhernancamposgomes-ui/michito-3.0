import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CATAPULT_RANGE,
  chooseMobFarmSpawnPoint,
  computeConveyorPush,
  CONVEYOR_ENEMY_SPEED,
  dirToVector,
  findMatureCropsForHarvester,
  getDrillYieldForPosition,
  nextCardinalDir,
  pickCatapultClusterTarget,
  stepHopperDropPull,
} from './techAutomation';
import type { KingdomStructureInstance } from './michiData';

function makeStruct(overrides: Partial<KingdomStructureInstance>): KingdomStructureInstance {
  return {
    id: overrides.id ?? 's_1',
    kind: overrides.kind ?? 'cinta',
    x: overrides.x ?? 0,
    y: overrides.y ?? 0,
    hp: 120,
    maxHp: 120,
    built: true,
    buildProgress: 1,
    buildWork: 1,
    fireCooldown: 0,
    hitFlash: 0,
    ...overrides,
  };
}

test('Conveyor belt rotates clockwise and pushes mobs & drops along its facing arrow', () => {
  assert.equal(nextCardinalDir('E'), 'S');
  assert.equal(nextCardinalDir('S'), 'W');
  assert.equal(nextCardinalDir('W'), 'N');
  assert.equal(nextCardinalDir('N'), 'E');
  assert.deepEqual(dirToVector('E'), { dx: 1, dy: 0 });

  const belts = [
    makeStruct({ id: 'b1', kind: 'cinta', x: 64, y: 64, facing: 'E' }),
    makeStruct({ id: 'b2', kind: 'cinta', x: 96, y: 64, facing: 'S' }),
  ];

  const onFirst = computeConveyorPush(68, 60, belts, CONVEYOR_ENEMY_SPEED);
  assert.equal(onFirst.onBelt, true);
  assert.equal(onFirst.vx, CONVEYOR_ENEMY_SPEED);
  assert.equal(onFirst.vy, 0);

  const offBelt = computeConveyorPush(200, 200, belts, CONVEYOR_ENEMY_SPEED);
  assert.equal(offBelt.onBelt, false);
  assert.equal(offBelt.vx, 0);
});

test('Mob Spawner funnels newly spawned mobs onto adjacent conveyor belts and Hopper vacuums drops', () => {
  const spawner = makeStruct({ id: 'sp1', kind: 'cebo_mobs', x: 100, y: 100 });
  const belt = makeStruct({ id: 'b1', kind: 'cinta', x: 132, y: 100, facing: 'E' });

  const spawnPos = chooseMobFarmSpawnPoint(spawner, [belt], () => false, 0);
  assert.deepEqual(spawnPos, { x: 132, y: 100 });

  const hopper = makeStruct({ id: 'h1', kind: 'tolva', x: 200, y: 100 });
  const drop = { id: 'd1', x: 150, y: 100, item: 'polvora', amount: 2 };

  let collectedBy: string | null = null;
  for (let i = 0; i < 20; i++) {
    const res = stepHopperDropPull(drop, [hopper], 0.1);
    if (res.collectedByHopperId) {
      collectedBy = res.collectedByHopperId;
      break;
    }
  }
  assert.equal(collectedBy, 'h1');
});

test('Auto-Harvester finds only mature crops in 5x5 radius and Siege Catapult targets enemy clusters', () => {
  const harvester = makeStruct({ id: 'hv1', kind: 'cosechadora', x: 160, y: 160 });
  const matureCrop = makeStruct({ id: 'c1', kind: 'cultivo_trigo', x: 192, y: 160, cropProgress: 1 });
  const youngCrop = makeStruct({ id: 'c2', kind: 'cultivo_trigo', x: 128, y: 160, cropProgress: 0.4 });
  const farCrop = makeStruct({ id: 'c3', kind: 'cultivo_trigo', x: 400, y: 400, cropProgress: 1 });

  const ready = findMatureCropsForHarvester(harvester, [harvester, matureCrop, youngCrop, farCrop]);
  assert.equal(ready.length, 1);
  assert.equal(ready[0].id, 'c1');

  const catapult = makeStruct({ id: 'cat1', kind: 'catapulta', x: 0, y: 0 });
  const enemies = [
    { id: 'solo', x: 120, y: 0, hp: 40 },
    { id: 'cluster_a', x: 250, y: 0, hp: 40 },
    { id: 'cluster_b', x: 262, y: 12, hp: 40 },
    { id: 'cluster_c', x: 245, y: -15, hp: 40 },
    { id: 'out_of_range', x: CATAPULT_RANGE + 80, y: 0, hp: 40 },
  ];
  const target = pickCatapultClusterTarget(catapult, enemies);
  assert.ok(target && target.id.startsWith('cluster_'));

  const veinYield = getDrillYieldForPosition(100, 100, [{ kind: 'veta_cristal', x: 120, y: 100 }], 0);
  assert.deepEqual(veinYield, { item: 'cristal', amount: 1 });
});
