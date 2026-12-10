import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CROP_HARVEST_SPECS,
  CROP_STRUCTURE_KINDS,
  checkHarvestRequirement,
  computeDiscoveredRecipes,
  createEmptyFurnaceState,
  findNewlyDiscoveredRecipes,
  getMinecraftProgressionHint,
  getPlaceableItemForStructure,
  getPlaceableStructureKind,
  getRecipeBookCategory,
  getTemperUpgradeSpec,
  isBoneMealItem,
  isCropStructureKind,
  isModularBlockItem,
  isPlantableItem,
  isSaplingItem,
  tickFurnace,
} from './minecraftProgression';
import { RECIPES } from './gameData';
import { getItemCatalogInfo } from './itemCatalog';
import { FLOOR_STRUCTURE_KINDS } from './michiData';
import { GridCell, matchCraftingGrid } from './craftingGrid';
import { getHotbarItems } from './gameRules';

test('Minecraft tool tier gating enforces Mano -> Pico Madera -> Pico Piedra -> Pico Hierro', () => {
  // Bare hand can chop trees, cannot mine stone or iron
  assert.equal(checkHarvestRequirement('', 'oak').canHarvest, true);
  assert.equal(checkHarvestRequirement('', 'rock').canHarvest, false);
  assert.equal(checkHarvestRequirement('', 'rock').requiredLabel, 'Pico de Madera');

  // Wooden pickaxe unlocks stone, still blocked on iron veins
  assert.equal(checkHarvestRequirement('pico_madera', 'rock').canHarvest, true);
  assert.equal(checkHarvestRequirement('pico_madera', 'veta_hierro').canHarvest, false);
  assert.equal(checkHarvestRequirement('pico_madera', 'veta_hierro').requiredLabel, 'Pico de Piedra');

  // Stone pickaxe unlocks iron & copper, still blocked on crystal/gold
  assert.equal(checkHarvestRequirement('pico_piedra', 'veta_hierro').canHarvest, true);
  assert.equal(checkHarvestRequirement('pico_piedra', 'veta_cobre').canHarvest, true);
  assert.equal(checkHarvestRequirement('pico_piedra', 'crystal').canHarvest, false);

  // Iron / Bronze / Crystal pickaxe unlocks crystal & gold
  assert.equal(checkHarvestRequirement('pico_lingote', 'crystal').canHarvest, true);
  assert.equal(checkHarvestRequirement('pico_bronce', 'veta_oro').canHarvest, true);
});

test('Progressive recipe discovery starts clean and unlocks new recipes as materials are collected', () => {
  const day1Items = new Set(['madera', 'fibra']);
  const day1Recipes = computeDiscoveredRecipes(day1Items, { hasBench: false });
  assert.equal(day1Recipes.has('tablones'), true);
  assert.equal(day1Recipes.has('mesa_crafteo_item'), true);
  assert.equal(day1Recipes.has('pico_piedra'), false);
  assert.equal(day1Recipes.has('horno_item'), false);
  assert.equal(day1Recipes.has('pico_lingote'), false);

  // Player collects stone after crafting wooden pickaxe -> stone tools & furnace unlock!
  const withStone = new Set(['madera', 'fibra', 'tablones', 'palos', 'piedra']);
  const stoneRecipes = computeDiscoveredRecipes(withStone, { hasBench: true });
  assert.equal(stoneRecipes.has('pico_piedra'), true);
  assert.equal(stoneRecipes.has('horno_item'), true);

  const newlyUnlocked = findNewlyDiscoveredRecipes(day1Recipes, stoneRecipes);
  assert.ok(newlyUnlocked.some((r) => r.id === 'horno_item'));
  assert.ok(newlyUnlocked.some((r) => r.id === 'pico_piedra'));
});

test('Interactive Minecraft Furnace smelts mineral + fuel into lingotes across ticks', () => {
  let state = createEmptyFurnaceState();
  state.input = { itemId: 'mineral', count: 2 };
  state.fuel = { itemId: 'madera', count: 1 };

  // First tick ignites wood fuel (12s) and starts smelting
  let res = tickFurnace(state, 1.0);
  state = res.state;
  assert.equal(res.completedItemId, null);
  assert.equal(state.fuel, null); // consumed 1 wood log
  assert.ok(state.burnTime > 10);
  assert.ok(state.cookTime > 0);

  // Advance enough to complete 1st lingote (total 4.5s)
  res = tickFurnace(state, 4.0);
  state = res.state;
  assert.equal(res.completedItemId, 'lingote');
  assert.equal(state.output?.itemId, 'lingote');
  assert.equal(state.output?.count, 1);
  assert.equal(state.input?.count, 1);

  // Remaining burnTime (~7s) smelts 2nd mineral automatically without extra fuel!
  res = tickFurnace(state, 5.0);
  state = res.state;
  assert.equal(res.completedItemId, 'lingote');
  assert.equal(state.output?.count, 2);
  assert.equal(state.input, null);
});

test('Crafting Table 2x2 and Furnace 3x3 ring patterns match and appear in hotbar', () => {
  const inv2 = { tablones: 4 };
  const benchGrid: Array<GridCell | null> = [
    { itemId: 'tablones', count: 1 },
    { itemId: 'tablones', count: 1 },
    { itemId: 'tablones', count: 1 },
    { itemId: 'tablones', count: 1 },
  ];
  const benchMatch = matchCraftingGrid(benchGrid, 2, inv2, false, false);
  assert.ok(benchMatch);
  assert.equal(benchMatch.recipe.id, 'mesa_crafteo_item');
  assert.equal(benchMatch.canCraftNow, true);

  const inv3 = { piedra: 8 };
  const furnaceRing: Array<GridCell | null> = [
    { itemId: 'piedra', count: 1 },
    { itemId: 'piedra', count: 1 },
    { itemId: 'piedra', count: 1 },
    { itemId: 'piedra', count: 1 },
    null,
    { itemId: 'piedra', count: 1 },
    { itemId: 'piedra', count: 1 },
    { itemId: 'piedra', count: 1 },
    { itemId: 'piedra', count: 1 },
  ];
  const furnaceMatch = matchCraftingGrid(furnaceRing, 3, inv3, true, false);
  assert.ok(furnaceMatch);
  assert.equal(furnaceMatch.recipe.id, 'horno_item');
  assert.equal(furnaceMatch.canCraftNow, true);

  // Placeable workstations map cleanly & show in hotbar
  assert.equal(getPlaceableStructureKind('mesa_crafteo_item'), 'mesa_crafteo');
  assert.equal(getPlaceableStructureKind('horno_item'), 'horno');
  assert.equal(getPlaceableStructureKind('cofre_item'), 'cofre');

  const hotbar = getHotbarItems({ pico_madera: 1, mesa_crafteo_item: 1, horno_item: 1, pan: 3 });
  assert.deepEqual(hotbar, ['', 'pico_madera', 'mesa_crafteo_item', 'horno_item', 'pan']);
});

test('Guided Minecraft progression hint advances through all 5 survival steps', () => {
  const s1 = getMinecraftProgressionHint({
    inventory: { madera: 4 },
    hasBench: false,
    hasFurnace: false,
    discoveredItems: new Set(['madera']),
  });
  assert.equal(s1?.stepNumber, 1);

  const s2 = getMinecraftProgressionHint({
    inventory: { madera: 4 },
    hasBench: true,
    hasFurnace: false,
    discoveredItems: new Set(['madera', 'tablones']),
  });
  assert.equal(s2?.stepNumber, 2);

  const s4 = getMinecraftProgressionHint({
    inventory: { pico_madera: 1, piedra: 8 },
    hasBench: true,
    hasFurnace: false,
    discoveredItems: new Set(['madera', 'piedra']),
  });
  assert.equal(s4?.stepNumber, 4);

  const done = getMinecraftProgressionHint({
    inventory: { pico_lingote: 1 },
    hasBench: true,
    hasFurnace: true,
    discoveredItems: new Set(['madera', 'piedra', 'mineral', 'lingote']),
  });
  assert.equal(done, null);
});

test('Fase 2 workstations, modular blocks, floor kinds, and Royal Tempering specs map cleanly', () => {
  assert.equal(getPlaceableStructureKind('yunque_item'), 'yunque');
  assert.equal(getPlaceableStructureKind('mesa_ingenieria_item'), 'mesa_ingenieria');
  assert.equal(getPlaceableStructureKind('muralla_madera_item'), 'muralla_madera');
  assert.equal(getPlaceableStructureKind('muro_piedra_item'), 'muro_piedra');
  assert.equal(getPlaceableStructureKind('porton_item'), 'porton');
  assert.equal(getPlaceableStructureKind('piso_piedra_item'), 'piso_piedra');
  assert.equal(getPlaceableStructureKind('piso_lab_item'), 'piso_lab');
  assert.equal(getPlaceableStructureKind('antorcha'), 'antorcha_poste');

  // Reverse dismantle mapping returns exact item back to player
  assert.equal(getPlaceableItemForStructure('yunque'), 'yunque_item');
  assert.equal(getPlaceableItemForStructure('mesa_ingenieria'), 'mesa_ingenieria_item');
  assert.equal(getPlaceableItemForStructure('piso_piedra'), 'piso_piedra_item');
  assert.equal(getPlaceableItemForStructure('piso_lab'), 'piso_lab_item');
  assert.equal(getPlaceableItemForStructure('antorcha_poste'), 'antorcha');

  assert.equal(isModularBlockItem('piso_piedra_item'), true);
  assert.equal(isModularBlockItem('piso_lab_item'), true);
  assert.equal(isModularBlockItem('muro_piedra_item'), true);
  assert.equal(isModularBlockItem('yunque_item'), false);

  assert.equal(FLOOR_STRUCTURE_KINDS.has('piso_piedra'), true);
  assert.equal(FLOOR_STRUCTURE_KINDS.has('piso_lab'), true);
  assert.equal(FLOOR_STRUCTURE_KINDS.has('camino'), true);
  assert.equal(FLOOR_STRUCTURE_KINDS.has('muro_piedra'), false);

  // Royal Tempering levels 0 -> 1 -> 2 -> 3 -> null
  assert.equal(getTemperUpgradeSpec(0)?.nextLevel, 1);
  assert.equal(getTemperUpgradeSpec(1)?.nextLevel, 2);
  assert.equal(getTemperUpgradeSpec(2)?.nextLevel, 3);
  assert.equal(getTemperUpgradeSpec(3), null);
});

test('Unified Recipe Book categories, living crops, crystal lantern, and Abono Michi work cleanly', () => {
  const validCategories = new Set(['bloques', 'mesas', 'herramientas', 'combate', 'comida', 'materiales']);
  for (const recipe of RECIPES) {
    const cat = getRecipeBookCategory(recipe);
    assert.ok(validCategories.has(cat), `Recipe ${recipe.id} mapped to invalid category ${cat}`);
  }
  // Key spot checks across categories
  assert.equal(getRecipeBookCategory(RECIPES.find((r) => r.id === 'muro_piedra_item')!), 'bloques');
  assert.equal(getRecipeBookCategory(RECIPES.find((r) => r.id === 'mesa_crafteo_item')!), 'mesas');
  assert.equal(getRecipeBookCategory(RECIPES.find((r) => r.id === 'pico_piedra')!), 'herramientas');
  assert.equal(getRecipeBookCategory(RECIPES.find((r) => r.id === 'espada_lingote')!), 'combate');
  assert.equal(getRecipeBookCategory(RECIPES.find((r) => r.id === 'abono_michi')!), 'comida');
  assert.equal(getRecipeBookCategory(RECIPES.find((r) => r.id === 'tablones')!), 'materiales');

  // Abono Michi crafts in 2×2 grid (2 fibra + 1 petalos -> 3 abono_michi) & has full catalog info
  const boneMealGrid: Array<GridCell | null> = [
    { itemId: 'fibra', count: 1 },
    { itemId: 'petalos', count: 1 },
    { itemId: 'fibra', count: 1 },
    null,
  ];
  const boneMatch = matchCraftingGrid(boneMealGrid, 2, { fibra: 2, petalos: 1 }, false, false);
  assert.ok(boneMatch);
  assert.equal(boneMatch.recipe.id, 'abono_michi');
  assert.equal(boneMatch.recipe.amount, 3);
  assert.equal(boneMatch.canCraftNow, true);
  assert.equal(isBoneMealItem('abono_michi'), true);
  assert.ok(getItemCatalogInfo('abono_michi').desc.length > 10);

  // Living world hand-plantable crops, sapling, crystal lantern & fertile farmland
  assert.equal(isSaplingItem('brote'), true);
  assert.equal(isPlantableItem('semilla_trigo'), true);
  assert.equal(isPlantableItem('hierba_gatera'), true);
  assert.equal(isPlantableItem('hongo'), true);
  assert.equal(isPlantableItem('petalos'), true);
  assert.equal(getPlaceableStructureKind('linterna'), 'linterna_poste');
  assert.equal(getPlaceableItemForStructure('linterna_poste'), 'linterna');
  assert.equal(FLOOR_STRUCTURE_KINDS.has('tierra_arada'), true);

  for (const cropKind of CROP_STRUCTURE_KINDS) {
    assert.equal(isCropStructureKind(cropKind), true);
    const spec = CROP_HARVEST_SPECS[cropKind];
    assert.ok(spec, `Missing CROP_HARVEST_SPECS for ${cropKind}`);
    assert.ok(spec.growSeconds > 0);
    assert.ok(spec.drops.length > 0);
    assert.ok(getPlaceableItemForStructure(cropKind), `Missing reverse item mapping for ${cropKind}`);
  }
});

