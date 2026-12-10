import { getItemDef, getResourceDef, RecipeDef, RECIPES } from './gameData';
import type { StructureKind } from './michiData';

// ---------------------------------------------------------------------------
// 1. Placeable Workstation & Modular Block Items (Craft -> Hotbar -> Place!)
// ---------------------------------------------------------------------------

export const PLACEABLE_WORKSTATION_ITEMS: Record<string, StructureKind> = {
  mesa_crafteo_item: 'mesa_crafteo',
  horno_item: 'horno',
  cofre_item: 'cofre',
  yunque_item: 'yunque',
  mesa_ingenieria_item: 'mesa_ingenieria',
  muralla_madera_item: 'muralla_madera',
  muro_piedra_item: 'muro_piedra',
  porton_item: 'porton',
  piso_piedra_item: 'piso_piedra',
  piso_lab_item: 'piso_lab',
  antorcha: 'antorcha_poste',
  linterna: 'linterna_poste',
  semilla_trigo: 'cultivo_trigo',
  hierba_gatera: 'cultivo_hierba',
  hongo: 'cultivo_hongo',
  petalos: 'flor_plantada',
  cinta_item: 'cinta',
  tolva_item: 'tolva',
  cebo_mobs_item: 'cebo_mobs',
  trituradora_item: 'trituradora',
  taladro_item: 'taladro',
  cosechadora_item: 'cosechadora',
  catapulta_item: 'catapulta',
};

export const PLACEABLE_ITEM_FOR_KIND: Partial<Record<StructureKind, string>> = Object.fromEntries(
  Object.entries(PLACEABLE_WORKSTATION_ITEMS).map(([itemId, kind]) => [kind, itemId])
) as Partial<Record<StructureKind, string>>;

export const MODULAR_BLOCK_ITEM_IDS: ReadonlySet<string> = new Set<string>([
  'muralla_madera_item',
  'muro_piedra_item',
  'porton_item',
  'piso_piedra_item',
  'piso_lab_item',
]);

export const PLANTABLE_ITEM_IDS: ReadonlySet<string> = new Set<string>([
  'brote',
  'semilla_trigo',
  'hierba_gatera',
  'hongo',
  'petalos',
]);

export const CROP_STRUCTURE_KINDS: ReadonlySet<StructureKind> = new Set<StructureKind>([
  'cultivo_trigo',
  'cultivo_hierba',
  'cultivo_hongo',
  'flor_plantada',
]);

export function getPlaceableStructureKind(itemId: string): StructureKind | null {
  return PLACEABLE_WORKSTATION_ITEMS[itemId] ?? null;
}

export function getPlaceableItemForStructure(kind: StructureKind): string | null {
  return PLACEABLE_ITEM_FOR_KIND[kind] ?? null;
}

export function isPlaceableWorkstationItem(itemId: string): boolean {
  return Object.prototype.hasOwnProperty.call(PLACEABLE_WORKSTATION_ITEMS, itemId);
}

export function isModularBlockItem(itemId: string): boolean {
  return MODULAR_BLOCK_ITEM_IDS.has(itemId);
}

export function isSaplingItem(itemId: string): boolean {
  return itemId === 'brote';
}

export function isPlantableItem(itemId: string): boolean {
  return PLANTABLE_ITEM_IDS.has(itemId);
}

export function isCropStructureKind(kind: StructureKind): boolean {
  return CROP_STRUCTURE_KINDS.has(kind);
}

export function isBoneMealItem(itemId: string): boolean {
  return itemId === 'abono_michi';
}

export function isDirectionalPlaceableItem(itemId: string): boolean {
  return itemId === 'cinta_item';
}

export interface CropHarvestSpec {
  label: string;
  growSeconds: number;
  needsFarmlandBonus: boolean;
  drops: Array<{ itemId: string; amount: number }>;
  seedItemId: string;
}

export const CROP_HARVEST_SPECS: Partial<Record<StructureKind, CropHarvestSpec>> = {
  cultivo_trigo: {
    label: 'Trigo Dorado',
    growSeconds: 42,
    needsFarmlandBonus: true,
    drops: [
      { itemId: 'trigo', amount: 2 },
      { itemId: 'semilla_trigo', amount: 2 },
    ],
    seedItemId: 'semilla_trigo',
  },
  cultivo_hierba: {
    label: 'Hierba Gatera',
    growSeconds: 46,
    needsFarmlandBonus: true,
    drops: [{ itemId: 'hierba_gatera', amount: 2 }],
    seedItemId: 'hierba_gatera',
  },
  cultivo_hongo: {
    label: 'Hongos Frescos',
    growSeconds: 38,
    needsFarmlandBonus: false,
    drops: [{ itemId: 'hongo', amount: 2 }],
    seedItemId: 'hongo',
  },
  flor_plantada: {
    label: 'Pétalos Frescos',
    growSeconds: 34,
    needsFarmlandBonus: false,
    drops: [{ itemId: 'petalos', amount: 2 }],
    seedItemId: 'petalos',
  },
};

export type UnifiedRecipeCategory =
  | 'todo'
  | 'bloques'
  | 'mesas'
  | 'herramientas'
  | 'combate'
  | 'comida'
  | 'materiales';

const STATION_OR_MACHINE_OUTPUTS = new Set<string>([
  'mesa_crafteo_item',
  'horno_item',
  'cofre_item',
  'yunque_item',
  'mesa_ingenieria_item',
  'engranaje',
  'polvora',
  'municion_tanque',
  'orugas',
  'chasis_tanque',
  'motor_vapor',
  'torreta_canon',
  'cinta_item',
  'tolva_item',
  'cebo_mobs_item',
  'trituradora_item',
  'taladro_item',
  'cosechadora_item',
  'catapulta_item',
]);

const BLOCK_OR_LIGHT_OUTPUTS = new Set<string>([
  'muralla_madera_item',
  'muro_piedra_item',
  'porton_item',
  'piso_piedra_item',
  'piso_lab_item',
  'antorcha',
  'linterna',
]);

export function getRecipeBookCategory(recipe: RecipeDef): Exclude<UnifiedRecipeCategory, 'todo'> {
  if (BLOCK_OR_LIGHT_OUTPUTS.has(recipe.out)) return 'bloques';
  if (STATION_OR_MACHINE_OUTPUTS.has(recipe.out)) return 'mesas';
  const def = getItemDef(recipe.out);
  if (def?.type === 'weapon' || def?.type === 'armor' || recipe.group === 'armaduras') {
    return 'combate';
  }
  if (def?.type === 'tool' || recipe.group === 'herramientas') {
    return 'herramientas';
  }
  if (recipe.group === 'comida' || recipe.group === 'alquimia' || recipe.out === 'abono_michi') {
    return 'comida';
  }
  return 'materiales';
}

export interface TemperUpgradeSpec {
  nextLevel: 1 | 2 | 3;
  title: string;
  bonusLabel: string;
  cost: Record<string, number>;
}

export const MAX_FORGE_TEMPER_LEVEL = 3;

export function getTemperUpgradeSpec(currentLevel: number): TemperUpgradeSpec | null {
  if (currentLevel <= 0) {
    return {
      nextLevel: 1,
      title: 'Templado de Hierro (Nv. 1)',
      bonusLabel: '+15% Ataque · +2 Defensa a todo el reino',
      cost: { lingote: 3, combustible: 2 },
    };
  }
  if (currentLevel === 1) {
    return {
      nextLevel: 2,
      title: 'Templado de Acero (Nv. 2)',
      bonusLabel: '+30% Ataque · +4 Defensa a todo el reino',
      cost: { placa_acero: 3, lingote_bronce: 2, combustible: 3 },
    };
  }
  if (currentLevel === 2) {
    return {
      nextLevel: 3,
      title: 'Templado Cristalino (Nv. 3)',
      bonusLabel: '+45% Ataque · +6 Defensa a todo el reino',
      cost: { cristal: 4, lingote_oro: 3, placa_acero: 2 },
    };
  }
  return null;
}

// ---------------------------------------------------------------------------
// 2. Minecraft Tool Tier Gating (Wood -> Stone -> Bronze/Iron -> Crystal)
// ---------------------------------------------------------------------------

/**
 * Harvest tiers:
 * 0 = Mano libre (madera, arbustos, fibra, bayas, hongos)
 * 1 = Pico de madera (piedra, arcilla)
 * 2 = Pico de piedra (hierro, cobre)
 * 3 = Pico de bronce o hierro (oro, cristal, obsidiana)
 */
export type HarvestTier = 0 | 1 | 2 | 3;

export const TIER_REQUIRED_PICKAXE_LABEL: Record<HarvestTier, string> = {
  0: 'Mano Libre',
  1: 'Pico de Madera',
  2: 'Pico de Piedra',
  3: 'Pico de Bronce o Hierro',
};

export function getToolHarvestTier(selectedItemId: string): HarvestTier {
  if (!selectedItemId) return 0;
  const def = getItemDef(selectedItemId);
  if (!def || def.type !== 'tool' || def.tool !== 'pickaxe') return 0;
  const power = def.power ?? 1;
  if (power >= 6) return 3; // pico_bronce (6), pico_lingote (7), pico_cristal (11)
  if (power >= 4) return 2; // pico_piedra (4)
  if (power >= 2) return 1; // pico_madera (2)
  return 0;
}

export function getResourceRequiredTier(resourceKind: string): HarvestTier {
  if (
    resourceKind === 'crystal' ||
    resourceKind === 'veta_cristal' ||
    resourceKind === 'veta_oro' ||
    resourceKind === 'obsidiana'
  ) {
    return 3;
  }
  if (resourceKind === 'veta_hierro' || resourceKind === 'veta_cobre') {
    return 2;
  }
  if (resourceKind === 'rock') {
    return 1;
  }
  const def = getResourceDef(resourceKind);
  if (def?.tool === 'pickaxe') return 1;
  return 0;
}

export interface HarvestCheckResult {
  canHarvest: boolean;
  requiredTier: HarvestTier;
  currentTier: HarvestTier;
  requiredLabel: string;
}

export function checkHarvestRequirement(
  selectedItemId: string,
  resourceKind: string
): HarvestCheckResult {
  const requiredTier = getResourceRequiredTier(resourceKind);
  if (requiredTier === 0) {
    return {
      canHarvest: true,
      requiredTier: 0,
      currentTier: getToolHarvestTier(selectedItemId),
      requiredLabel: TIER_REQUIRED_PICKAXE_LABEL[0],
    };
  }
  const currentTier = getToolHarvestTier(selectedItemId);
  return {
    canHarvest: currentTier >= requiredTier,
    requiredTier,
    currentTier,
    requiredLabel: TIER_REQUIRED_PICKAXE_LABEL[requiredTier],
  };
}

// ---------------------------------------------------------------------------
// 3. Progressive Recipe Discovery (Minecraft Knowledge Book style)
// ---------------------------------------------------------------------------

/** Starter recipes always known from the very first moment of Day 1 */
export const STARTER_KNOWN_RECIPES = new Set<string>([
  'tablones',
  'palos',
  'mesa_crafteo_item',
  'antorcha',
  'cuerda',
]);

/**
 * Given the set of item IDs the player has ever discovered/collected plus
 * whether they have built key stations, return the set of unlocked recipe IDs.
 * A recipe unlocks once the player has seen at least ONE of its primary ingredients
 * (or every ingredient is among starter wood/fiber materials).
 */
export function computeDiscoveredRecipes(
  discoveredItems: ReadonlySet<string>,
  options: { hasBench?: boolean; hasFurnace?: boolean; hasApothecary?: boolean } = {}
): Set<string> {
  const unlocked = new Set<string>(STARTER_KNOWN_RECIPES);

  for (const recipe of RECIPES) {
    if (unlocked.has(recipe.id)) continue;
    // Skip apothecary-only potions until player has seen vidrio/polvo_cristal or built Botica
    if (recipe.requiresApothecary && !options.hasApothecary && !discoveredItems.has('polvo_cristal')) {
      continue;
    }
    const costKeys = Object.keys(recipe.cost);
    // Primary ingredient is the first non-stick/non-string ingredient, or first cost key
    const primaryKey =
      costKeys.find((k) => k !== 'palos' && k !== 'cuerda' && k !== 'madera' && k !== 'combustible') ??
      costKeys[0];

    if (primaryKey && discoveredItems.has(primaryKey)) {
      // Bench-gated metal/advanced recipes also unlock nicely once player builds a bench or gets the ingot
      if (!recipe.requiresBench || options.hasBench || discoveredItems.has(primaryKey)) {
        unlocked.add(recipe.id);
      }
    } else if (costKeys.length > 0 && costKeys.every((k) => discoveredItems.has(k))) {
      unlocked.add(recipe.id);
    }
  }

  return unlocked;
}

export function findNewlyDiscoveredRecipes(
  prevDiscovered: ReadonlySet<string>,
  nextDiscovered: ReadonlySet<string>
): RecipeDef[] {
  const fresh: RecipeDef[] = [];
  for (const r of RECIPES) {
    if (nextDiscovered.has(r.id) && !prevDiscovered.has(r.id)) {
      fresh.push(r);
    }
  }
  return fresh;
}

// ---------------------------------------------------------------------------
// 4. Interactive Minecraft Furnace Simulation (Input + Fuel -> Output)
// ---------------------------------------------------------------------------

export interface FurnaceSmeltRecipe {
  inputId: string;
  outputId: string;
  outputAmount: number;
  cookTime: number; // seconds to smelt 1 input
  label: string;
}

export const FURNACE_SMELT_RECIPES: Record<string, FurnaceSmeltRecipe> = {
  mineral: {
    inputId: 'mineral',
    outputId: 'lingote',
    outputAmount: 1,
    cookTime: 4.5,
    label: 'Mineral → Lingote de Hierro',
  },
  cobre: {
    inputId: 'cobre',
    outputId: 'lingote_cobre',
    outputAmount: 1,
    cookTime: 4.0,
    label: 'Cobre → Lingote de Cobre',
  },
  oro: {
    inputId: 'oro',
    outputId: 'lingote_oro',
    outputAmount: 1,
    cookTime: 5.0,
    label: 'Oro → Lingote de Oro',
  },
  arcilla: {
    inputId: 'arcilla',
    outputId: 'ladrillo',
    outputAmount: 1,
    cookTime: 3.5,
    label: 'Arcilla → Ladrillo Cocido',
  },
  piedra: {
    inputId: 'piedra',
    outputId: 'vidrio',
    outputAmount: 1,
    cookTime: 4.0,
    label: 'Piedra → Frasco de Vidrio',
  },
  madera: {
    inputId: 'madera',
    outputId: 'combustible',
    outputAmount: 1,
    cookTime: 3.5,
    label: 'Madera → Carbón Vegetal',
  },
  harina: {
    inputId: 'harina',
    outputId: 'pan',
    outputAmount: 1,
    cookTime: 3.0,
    label: 'Harina → Pan Michi',
  },
  pescado: {
    inputId: 'pescado',
    outputId: 'pan',
    outputAmount: 1,
    cookTime: 3.0,
    label: 'Pescado → Comida Asada',
  },
  hongo: {
    inputId: 'hongo',
    outputId: 'sopa_hongos',
    outputAmount: 1,
    cookTime: 3.5,
    label: 'Hongo → Sopa de Hongos',
  },
};

/** Fuel burn durations in seconds (classic Minecraft ratios: coal > logs/planks > sticks) */
export const FURNACE_FUEL_SECONDS: Record<string, number> = {
  combustible: 36, // ~8 smelts of mineral
  madera: 12,      // ~2.5 smelts
  tablones: 10,    // ~2 smelts
  palos: 4.5,      // 1 smelt
  brote: 4,
};

export function isSmeltableItem(itemId: string): boolean {
  return Object.prototype.hasOwnProperty.call(FURNACE_SMELT_RECIPES, itemId);
}

export function isFurnaceFuel(itemId: string): boolean {
  return Object.prototype.hasOwnProperty.call(FURNACE_FUEL_SECONDS, itemId);
}

export interface FurnaceSlot {
  itemId: string;
  count: number;
}

export interface FurnaceState {
  input: FurnaceSlot | null;
  fuel: FurnaceSlot | null;
  output: FurnaceSlot | null;
  burnTime: number;
  maxBurnTime: number;
  cookTime: number;
  cookDuration: number;
}

export function createEmptyFurnaceState(): FurnaceState {
  return {
    input: null,
    fuel: null,
    output: null,
    burnTime: 0,
    maxBurnTime: 0,
    cookTime: 0,
    cookDuration: 4.5,
  };
}

export function canFurnaceSmeltCurrent(state: FurnaceState): boolean {
  if (!state.input || state.input.count <= 0) return false;
  const recipe = FURNACE_SMELT_RECIPES[state.input.itemId];
  if (!recipe) return false;
  if (state.output) {
    if (state.output.itemId !== recipe.outputId) return false;
    if (state.output.count + recipe.outputAmount > 64) return false;
  }
  return true;
}

/**
 * Pure step function for a single interactive Minecraft Furnace.
 * Mutates nothing in-place; returns updated state + whether an item finished smelting.
 */
export function tickFurnace(
  prev: FurnaceState,
  dt: number
): { state: FurnaceState; completedItemId: string | null } {
  if (dt <= 0) return { state: prev, completedItemId: null };

  let input = prev.input ? { ...prev.input } : null;
  let fuel = prev.fuel ? { ...prev.fuel } : null;
  let output = prev.output ? { ...prev.output } : null;
  let burnTime = prev.burnTime;
  let maxBurnTime = prev.maxBurnTime;
  let cookTime = prev.cookTime;
  let cookDuration = prev.cookDuration;
  let completedItemId: string | null = null;

  const currentRecipe = input ? FURNACE_SMELT_RECIPES[input.itemId] ?? null : null;
  if (currentRecipe) {
    cookDuration = currentRecipe.cookTime;
  }

  const canSmelt = (): boolean => {
    if (!input || input.count <= 0) return false;
    const r = FURNACE_SMELT_RECIPES[input.itemId];
    if (!r) return false;
    if (output && (output.itemId !== r.outputId || output.count + r.outputAmount > 64)) {
      return false;
    }
    return true;
  };

  // Burn existing fire
  if (burnTime > 0) {
    burnTime = Math.max(0, burnTime - dt);
  }

  // Ignite new fuel if fire is out and we have something valid to smelt
  if (burnTime <= 0 && canSmelt() && fuel && fuel.count > 0) {
    const fuelSecs = FURNACE_FUEL_SECONDS[fuel.itemId] ?? 0;
    if (fuelSecs > 0) {
      burnTime = fuelSecs;
      maxBurnTime = fuelSecs;
      fuel.count -= 1;
      if (fuel.count <= 0) fuel = null;
    }
  }

  // Advance smelting progress while burning and valid
  if (burnTime > 0 && canSmelt() && currentRecipe) {
    cookTime += dt;
    if (cookTime >= currentRecipe.cookTime) {
      cookTime -= currentRecipe.cookTime;
      if (input) {
        input.count -= 1;
        if (input.count <= 0) input = null;
      }
      if (output) {
        output.count += currentRecipe.outputAmount;
      } else {
        output = { itemId: currentRecipe.outputId, count: currentRecipe.outputAmount };
      }
      completedItemId = currentRecipe.outputId;
      // Reset progress if nothing left to smelt
      if (!canSmelt()) {
        cookTime = 0;
      }
    }
  } else if (!canSmelt()) {
    cookTime = 0;
  } else if (burnTime <= 0 && cookTime > 0) {
    // Fire went out mid-smelt -> cool down gradually like Minecraft
    cookTime = Math.max(0, cookTime - dt * 1.5);
  }

  return {
    state: {
      input,
      fuel,
      output,
      burnTime,
      maxBurnTime,
      cookTime,
      cookDuration,
    },
    completedItemId,
  };
}

// ---------------------------------------------------------------------------
// 5. Guided Progressive Milestone Banner (Simple Day-1 -> Mid-Game Onboarding)
// ---------------------------------------------------------------------------

export interface ProgressionStepHint {
  stepNumber: number;
  totalSteps: number;
  title: string;
  detail: string;
  done: boolean;
}

export function getMinecraftProgressionHint(params: {
  inventory: Record<string, number>;
  hasBench: boolean;
  hasFurnace: boolean;
  discoveredItems: ReadonlySet<string>;
}): ProgressionStepHint | null {
  const { inventory, hasBench, hasFurnace, discoveredItems } = params;
  const hasWoodPick =
    (inventory.pico_madera ?? 0) > 0 ||
    (inventory.pico_piedra ?? 0) > 0 ||
    (inventory.pico_bronce ?? 0) > 0 ||
    (inventory.pico_lingote ?? 0) > 0 ||
    (inventory.pico_cristal ?? 0) > 0;
  const hasStonePick =
    (inventory.pico_piedra ?? 0) > 0 ||
    (inventory.pico_bronce ?? 0) > 0 ||
    (inventory.pico_lingote ?? 0) > 0 ||
    (inventory.pico_cristal ?? 0) > 0;
  const hasIronPick =
    (inventory.pico_lingote ?? 0) > 0 ||
    (inventory.pico_bronce ?? 0) > 0 ||
    (inventory.pico_cristal ?? 0) > 0;

  // Step 1: Craft & place Crafting Table
  if (!hasBench) {
    if ((inventory.mesa_crafteo_item ?? 0) > 0) {
      return {
        stepNumber: 1,
        totalSteps: 5,
        title: 'Coloca tu Mesa de Crafteo',
        detail: 'Selecciónala en tu barra rápida y haz clic en el suelo para habilitar la grilla 3×3.',
        done: false,
      };
    }
    return {
      stepNumber: 1,
      totalSteps: 5,
      title: 'Crea una Mesa de Crafteo (2×2)',
      detail: 'Tala árboles con tu mano, abre Mochila (I) → Tablones → 4 Tablones = Mesa de Crafteo.',
      done: false,
    };
  }

  // Step 2: Craft Wooden Pickaxe at 3x3 bench
  if (!hasWoodPick) {
    return {
      stepNumber: 2,
      totalSteps: 5,
      title: 'Forja un Pico de Madera (3×3)',
      detail: 'Acércate a tu Mesa de Crafteo (E) y fabrica un Pico de Madera para poder picar piedra.',
      done: false,
    };
  }

  // Step 3: Mine Stone & craft Stone Pickaxe or Furnace
  if (!hasStonePick && !discoveredItems.has('piedra')) {
    return {
      stepNumber: 3,
      totalSteps: 5,
      title: 'Pica Piedra con tu Pico',
      detail: 'Equipa tu Pico de Madera y pica rocas grises para desbloquear herramientas de piedra y el Horno.',
      done: false,
    };
  }

  if (!hasFurnace) {
    if ((inventory.horno_item ?? 0) > 0) {
      return {
        stepNumber: 4,
        totalSteps: 5,
        title: 'Coloca tu Horno de Piedra',
        detail: 'Selecciónalo en la barra rápida y colócalo para fundir minerales y cocinar comida.',
        done: false,
      };
    }
    return {
      stepNumber: 4,
      totalSteps: 5,
      title: 'Craftea un Horno y Pico de Piedra',
      detail: 'En tu Mesa 3×3: 8 Piedras en anillo = Horno de Piedra; 3 Piedras + 2 Palos = Pico de Piedra.',
      done: false,
    };
  }

  // Step 5: Smelt Iron & forge Iron Pickaxe
  if (!hasIronPick) {
    return {
      stepNumber: 5,
      totalSteps: 5,
      title: 'Funde Lingotes en tu Horno',
      detail: 'Usa [E] en tu Horno con Mineral + Madera/Carbón para fundir Lingotes y crear tu Pico de Hierro.',
      done: false,
    };
  }

  return null;
}
