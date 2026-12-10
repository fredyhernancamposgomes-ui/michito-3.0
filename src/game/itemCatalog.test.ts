import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from './gameData';
import { getItemCatalogInfo, hasExplicitCatalogEntry } from './itemCatalog';

test('Every registered item in ITEMS has an explicit description, purpose, category, and handAction', () => {
  const missing: string[] = [];
  for (const itemId of Object.keys(ITEMS)) {
    if (!hasExplicitCatalogEntry(itemId)) {
      missing.push(itemId);
      continue;
    }
    const info = getItemCatalogInfo(itemId);
    assert.ok(info.desc.trim().length >= 12, `Item ${itemId} needs a clear description`);
    assert.ok(info.purpose.trim().length >= 12, `Item ${itemId} needs a clear purpose`);
    assert.ok(info.handAction.trim().length >= 8, `Item ${itemId} needs a hand action hint`);
  }
  assert.deepEqual(missing, [], `Items missing explicit catalog metadata: ${missing.join(', ')}`);
});

test('Dynamic recipe usage, smelting, fuel, and edible stats populate accurately', () => {
  const madera = getItemCatalogInfo('madera');
  assert.ok(madera.fuelSeconds && madera.fuelSeconds > 0);
  assert.ok(madera.usedIn.length > 0);

  const mineral = getItemCatalogInfo('mineral');
  assert.equal(mineral.smeltsInto, 'Lingote');

  const pan = getItemCatalogInfo('pan');
  assert.equal(pan.edible?.hp, 28);
  assert.equal(pan.category, 'Comida');
});
