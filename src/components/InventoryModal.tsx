import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Backpack,
  BookOpen,
  Check,
  Hammer,
  Heart,
  LogOut,
  RotateCcw,
  Search,
  Shield,
  X,
} from 'lucide-react';
import { getItemDef, RecipeDef, RECIPES } from '../game/gameData';
import { HudSnapshot } from '../game/gameEngine';
import { hasItems, isHotbarConsumable } from '../game/gameRules';
import {
  buildAutoFillGrid,
  deductCraftFromGrid,
  GridCell,
  GridSize,
  matchCraftingGrid,
  PatternSlot,
  RECIPE_BY_OUT,
  RECIPE_PATTERN_BY_ID,
  sumGridCounts,
} from '../game/craftingGrid';
import {
  KINGDOM_ERAS,
  KINGDOM_STRUCTURES,
  STRUCTURE_ORDER,
  StructureCategory,
  StructureKind,
} from '../game/michiData';
import { EDIBLE_ITEM_STATS } from '../game/itemCatalog';
import {
  getRecipeBookCategory,
  isPlaceableWorkstationItem,
  UnifiedRecipeCategory,
} from '../game/minecraftProgression';
import {
  cloneSlots,
  createEmptySlots,
  HOTBAR_SIZE,
  interactLeftClickSlot,
  interactRightClickSlot,
  interactShiftClickSlot,
  InventorySlot,
  returnHeldToSlots,
  SlotItem,
  swapWithHotbarSlot,
  TOTAL_SLOTS,
} from '../game/slotInventory';
import { getItemTierStyle, ItemIcon, StructureIcon } from './GameArtIcons';
import { ItemTooltip, TooltipRecipeMeta } from './ItemTooltip';
import { MichiAvatar } from './MichiAvatar';

export type InventoryTab = 'mochila' | 'crafteo' | 'estructuras';
type RecipeFilter = UnifiedRecipeCategory;

interface InventoryModalProps {
  hud: HudSnapshot;
  initialTab?: InventoryTab;
  onClose: () => void;
  onSelectHotbar: (itemId: string) => void;
  onSelectHotbarIndex?: (index: number) => void;
  onUpdateSlots: (slots: InventorySlot[]) => void;
  onDropItem: (itemId: string, count: number, preferredSlot?: number) => void;
  onEatFood: (itemId: string) => void;
  onCraft: (recipeId: string) => void;
  onCraftBulk: (recipeId: string, times: number) => void;
  onSelectBlueprint: (kind: StructureKind) => void;
}

function subtractStagedFromSlots(
  baseSlots: InventorySlot[],
  staged: Record<string, number>
): InventorySlot[] {
  const next = cloneSlots(
    baseSlots.length === TOTAL_SLOTS ? baseSlots : createEmptySlots()
  );
  for (const [itemId, amount] of Object.entries(staged)) {
    let remaining = amount;
    if (remaining <= 0) continue;
    for (let i = TOTAL_SLOTS - 1; i >= HOTBAR_SIZE && remaining > 0; i--) {
      const slot = next[i];
      if (!slot || slot.itemId !== itemId) continue;
      const take = Math.min(slot.count, remaining);
      slot.count -= take;
      remaining -= take;
      if (slot.count <= 0) next[i] = null;
    }
    for (let i = HOTBAR_SIZE - 1; i >= 0 && remaining > 0; i--) {
      const slot = next[i];
      if (!slot || slot.itemId !== itemId) continue;
      const take = Math.min(slot.count, remaining);
      slot.count -= take;
      remaining -= take;
      if (slot.count <= 0) next[i] = null;
    }
  }
  return next;
}

function recombineSlotsWithStaged(
  slots: InventorySlot[],
  gridCells: Array<GridCell | null>,
  heldItem: SlotItem | null
): InventorySlot[] {
  let full = cloneSlots(slots);
  if (heldItem && heldItem.count > 0) {
    full = returnHeldToSlots(full, heldItem);
  }
  for (const cell of gridCells) {
    if (cell && cell.count > 0) {
      full = returnHeldToSlots(full, { itemId: cell.itemId, count: cell.count });
    }
  }
  return full;
}

const TIER_LABEL: Record<string, string> = {
  ninguna: 'Sin equipar',
  madera: 'Madera',
  piedra: 'Piedra',
  bronce: 'Bronce',
  lingote: 'Hierro',
  cristal: 'Cristal',
};

const STRUCTURE_CATS: Array<{ id: StructureCategory; label: string; accent: string }> = [
  { id: 'agricultura', label: 'Granjas, Colmenas y Cocina', accent: '#f2c94c' },
  { id: 'economia', label: 'Aldea, Mercado y Botica', accent: '#c9a86b' },
  { id: 'industria', label: 'Talleres, Alfarería e Industria', accent: '#ff9f66' },
  { id: 'defensa', label: 'Murallas, Portones y Defensa', accent: '#9fc5e8' },
];

function equippedIconId(
  kind: 'axe' | 'pickaxe' | 'hoe' | 'weapon' | 'armor',
  tier: string
): string {
  if (kind === 'armor') {
    if (tier === 'blindada') return 'armadura_blindada';
    if (tier === 'cristal') return 'armadura_cristal';
    if (tier === 'oro') return 'armadura_oro';
    if (tier === 'hierro') return 'armadura_hierro';
    if (tier === 'bronce') return 'armadura_bronce';
    return 'armadura_cuero';
  }
  const suffix =
    tier === 'cristal'
      ? 'cristal'
      : tier === 'lingote'
        ? 'lingote'
        : tier === 'bronce'
          ? 'bronce'
          : tier === 'piedra'
            ? 'piedra'
            : 'madera';
  if (kind === 'axe') return `hacha_${suffix}`;
  if (kind === 'pickaxe') return `pico_${suffix}`;
  if (kind === 'hoe') {
    const hoeSuffix = suffix === 'cristal' || suffix === 'bronce' ? 'lingote' : suffix;
    return `azada_${hoeSuffix}`;
  }
  return `espada_${suffix}`;
}

const MC_PANEL_FRAME =
  'border-2 border-[#6e665b] bg-[#2a2520] shadow-[0_24px_65px_rgba(0,0,0,0.84),inset_2px_2px_0_rgba(255,248,232,0.14),inset_-2px_-2px_0_rgba(10,8,6,0.75)]';

const MC_SLOT =
  'border border-[#15120f] bg-[#1e1b17] shadow-[inset_2px_2px_0_rgba(9,8,6,0.9),inset_-2px_-2px_0_rgba(136,126,112,0.34)]';

const MC_BTN =
  'border-2 border-[#5c5449] bg-[#363029] shadow-[inset_1px_1px_0_rgba(255,248,230,0.18),inset_-2px_-2px_0_rgba(14,12,10,0.75)] hover:border-[#dfd3b8] hover:bg-[#433b32]';

interface DragOrigin {
  slotIndex: number;
  startX: number;
  startY: number;
  startedDrag: boolean;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  hud,
  initialTab = 'mochila',
  onClose,
  onSelectHotbar,
  onUpdateSlots,
  onDropItem,
  onEatFood,
  onCraft,
  onCraftBulk,
  onSelectBlueprint,
}) => {
  const [section, setSection] = useState<'inventario' | 'estructuras'>(
    initialTab === 'estructuras' ? 'estructuras' : 'inventario'
  );
  // Unified Minecraft Recipe Book: ALWAYS open & showing every craftable recipe in one organized place!
  const [gridSize, setGridSize] = useState<GridSize>(
    initialTab === 'crafteo' && hud.buffs.hasCraftingBench ? 3 : 2
  );
  const [showRecipeBook, setShowRecipeBook] = useState<boolean>(true);
  const [benchNotice, setBenchNotice] = useState<string | null>(null);
  const [gridCells, setGridCells] = useState<Array<GridCell | null>>(() =>
    Array((initialTab === 'crafteo' && hud.buffs.hasCraftingBench ? 3 : 2) ** 2).fill(null)
  );
  const [ghostCells, setGhostCells] = useState<Array<PatternSlot | null>>(() =>
    Array((initialTab === 'crafteo' && hud.buffs.hasCraftingBench ? 3 : 2) ** 2).fill(null)
  );
  const [localSlots, setLocalSlots] = useState<InventorySlot[]>(() =>
    cloneSlots(hud.slots && hud.slots.length === TOTAL_SLOTS ? hud.slots : createEmptySlots())
  );
  const [held, setHeld] = useState<SlotItem | null>(null);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number }>({ x: -200, y: -200 });
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [hoveredTooltip, setHoveredTooltip] = useState<{
    itemId: string;
    count?: number;
    recipeMeta?: TooltipRecipeMeta;
  } | null>(null);
  const [hoveredSlotIdx, setHoveredSlotIdx] = useState<number | null>(null);
  const [dropZoneHover, setDropZoneHover] = useState(false);

  // Supports BOTH classic Minecraft click-click AND intuitive drag-and-drop!
  const dragOriginRef = useRef<DragOrigin | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);

  // Recipe book state
  const [recipeFilter, setRecipeFilter] = useState<RecipeFilter>('todo');
  const [recipeSearch, setRecipeSearch] = useState('');
  const [onlyCraftable, setOnlyCraftable] = useState(false);
  const [activeBookRecipeId, setActiveBookRecipeId] = useState<string | null>(null);
  const [recipeHistory, setRecipeHistory] = useState<string[]>([]);
  const [justCraftedFlash, setJustCraftedFlash] = useState(false);

  // Blueprints tab state
  const [onlyBuildable, setOnlyBuildable] = useState(false);

  useEffect(() => {
    if (initialTab === 'estructuras') {
      setSection('estructuras');
    } else if (initialTab === 'crafteo') {
      setSection('inventario');
      setShowRecipeBook(true);
      const nextSize: GridSize = hud.buffs.hasCraftingBench ? 3 : 2;
      if (gridSize !== nextSize) {
        setGridSize(nextSize);
        setGridCells(Array(nextSize * nextSize).fill(null));
        setGhostCells(Array(nextSize * nextSize).fill(null));
      }
    } else {
      setSection('inventario');
      if (gridSize !== 2) {
        setGridSize(2);
        setGridCells(Array(4).fill(null));
        setGhostCells(Array(4).fill(null));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab, hud.buffs.hasCraftingBench]);

  // Sync local 36-slot grid from engine whenever not holding a floating stack
  useEffect(() => {
    if (held !== null) return;
    const staged = sumGridCounts(gridCells);
    setLocalSlots(subtractStagedFromSlots(hud.slots ?? createEmptySlots(), staged));
  }, [hud.slots, gridCells, held]);

  // Clamp staged cells if underlying inventory shrunk externally
  useEffect(() => {
    const usedSoFar: Record<string, number> = {};
    let changed = false;
    const nextCells = gridCells.map((cell) => {
      if (!cell) return null;
      const maxInv = hud.inventory[cell.itemId] ?? 0;
      const already = usedSoFar[cell.itemId] ?? 0;
      const avail = Math.max(0, maxInv - already);
      if (avail <= 0) {
        changed = true;
        return null;
      }
      const kept = Math.min(cell.count, avail);
      usedSoFar[cell.itemId] = already + kept;
      if (kept !== cell.count) {
        changed = true;
        return { itemId: cell.itemId, count: kept };
      }
      return cell;
    });
    if (changed) setGridCells(nextCells);
    if (held) {
      const maxInv = hud.inventory[held.itemId] ?? 0;
      const already = usedSoFar[held.itemId] ?? 0;
      const avail = Math.max(0, maxInv - already);
      if (avail <= 0) {
        setHeld(null);
      } else if (held.count > avail) {
        setHeld({ itemId: held.itemId, count: avail });
      }
    }
  }, [hud.inventory, gridCells, held]);

  // Keyboard shortcuts while hovering any slot: 1–9 swap with hotbar; G / Delete drops item into the world!
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (section !== 'inventario') return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (hoveredSlotIdx === null || held !== null) return;

      const digitMatch = /^Digit([1-9])$/.exec(e.code);
      if (digitMatch) {
        e.preventDefault();
        const targetHotbarIdx = Number(digitMatch[1]) - 1;
        const next = swapWithHotbarSlot(localSlots, hoveredSlotIdx, targetHotbarIdx);
        setLocalSlots(next);
        onUpdateSlots(recombineSlotsWithStaged(next, gridCells, null));
        return;
      }

      if (e.code === 'KeyG' || e.code === 'Delete' || e.code === 'Backspace') {
        const slot = localSlots[hoveredSlotIdx];
        if (!slot || slot.count <= 0) return;
        e.preventDefault();
        const dropQty = e.ctrlKey || e.shiftKey ? slot.count : 1;
        onDropItem(slot.itemId, dropQty, hoveredSlotIdx);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [section, hoveredSlotIdx, held, localSlots, gridCells, onUpdateSlots, onDropItem]);

  // Global pointerup cleanup for drag gestures
  useEffect(() => {
    const onWinUp = () => {
      dragOriginRef.current = null;
    };
    window.addEventListener('pointerup', onWinUp);
    return () => window.removeEventListener('pointerup', onWinUp);
  }, []);

  const handleSafeClose = () => {
    if (held) {
      const restored = recombineSlotsWithStaged(localSlots, gridCells, held);
      onUpdateSlots(restored);
      setHeld(null);
    }
    onClose();
  };

  // Toss held stack (or 1 item on right-click) onto the ground in the world!
  const dropHeldIntoWorld = (singleOnly = false) => {
    if (!held || held.count <= 0) return;
    const dropQty = singleOnly ? 1 : held.count;
    const remain = held.count - dropQty;
    const nextHeld = remain > 0 ? { itemId: held.itemId, count: remain } : null;
    setHeld(nextHeld);
    // Commit current slot arrangement first so preferred positions stay intact
    onUpdateSlots(recombineSlotsWithStaged(localSlots, gridCells, held));
    onDropItem(held.itemId, dropQty);
  };

  const hasBench = hud.buffs.hasCraftingBench;
  const hasApothecary = hud.buffs.hasApothecary;

  const gridMatch = useMemo(
    () => matchCraftingGrid(gridCells, gridSize, hud.inventory, hasBench, hasApothecary),
    [gridCells, gridSize, hud.inventory, hasBench, hasApothecary]
  );

  const switchGridSize = (nextSize: GridSize) => {
    if (nextSize === 3 && !hasBench) {
      setBenchNotice(
        'Crea una Mesa de Crafteo (4 Tablones en 2×2) y colócala en el suelo para usar la grilla 3×3.'
      );
      return;
    }
    setBenchNotice(null);
    if (nextSize === gridSize) return;
    if (held) {
      const restored = recombineSlotsWithStaged(localSlots, gridCells, held);
      setLocalSlots(restored);
      onUpdateSlots(restored);
      setHeld(null);
    }
    setGridSize(nextSize);
    setGridCells(Array(nextSize * nextSize).fill(null));
    setGhostCells(Array(nextSize * nextSize).fill(null));
    setActiveBookRecipeId(null);
  };

  const clearCraftingGrid = () => {
    if (held) {
      const restored = recombineSlotsWithStaged(localSlots, gridCells, held);
      setLocalSlots(restored);
      onUpdateSlots(restored);
      setHeld(null);
    }
    setGridCells(Array(gridSize * gridSize).fill(null));
    setGhostCells(Array(gridSize * gridSize).fill(null));
    setActiveBookRecipeId(null);
  };

  const applyRecipeFromBook = (recipe: RecipeDef, craftImmediately = false) => {
    const spec = RECIPE_PATTERN_BY_ID[recipe.id];
    const needs3x3 = Boolean((spec && spec.minGridSize === 3) || recipe.requiresBench);
    const benchLocked = Boolean(needs3x3 && !hasBench);
    const apothLocked = Boolean(recipe.requiresApothecary && !hasApothecary);

    if (benchLocked) {
      setBenchNotice(
        `${getItemDef(recipe.out)?.name ?? recipe.out} requiere colocar una Mesa de Crafteo (3×3) para fabricarse.`
      );
    } else if (apothLocked) {
      setBenchNotice(
        `${getItemDef(recipe.out)?.name ?? recipe.out} requiere construir una Botica para destilarse.`
      );
    } else {
      setBenchNotice(null);
    }

    // Always allow previewing ANY recipe pattern cleanly (even 3×3 recipes before placing a bench!)
    const targetSize: GridSize = needs3x3 ? 3 : gridSize;
    if (targetSize !== gridSize) setGridSize(targetSize);
    setHeld(null);
    const fill = buildAutoFillGrid(recipe.id, targetSize, benchLocked ? {} : hud.inventory);
    setGridCells(fill.cells);
    setGhostCells(fill.ghosts);
    setActiveBookRecipeId(recipe.id);
    setSelectedItemId(recipe.out);

    if (craftImmediately) {
      if (!benchLocked && !apothLocked && hasItems(hud.inventory, recipe.cost)) {
        onCraft(recipe.id);
        setGridCells(deductCraftFromGrid(fill.cells, recipe.cost, 1));
        setJustCraftedFlash(true);
        window.setTimeout(() => setJustCraftedFlash(false), 320);
      }
    }
  };

  const jumpToIngredientRecipe = (ingredientId: string, fromRecipeId: string) => {
    const target = RECIPE_BY_OUT[ingredientId];
    if (!target || target.id === fromRecipeId) return;
    setRecipeHistory((prev) => [...prev.slice(-5), fromRecipeId]);
    setRecipeFilter('todo');
    setRecipeSearch('');
    setOnlyCraftable(false);
    applyRecipeFromBook(target, false);
  };

  const popRecipeHistory = () => {
    setRecipeHistory((prev) => {
      if (prev.length === 0) return prev;
      const targetId = prev[prev.length - 1];
      const target = RECIPES.find((r) => r.id === targetId);
      if (target) applyRecipeFromBook(target, false);
      return prev.slice(0, -1);
    });
  };

  const handleOutputCraft = (bulk = false) => {
    if (!gridMatch || !gridMatch.canCraftNow) return;
    const times = bulk ? Math.min(5, Math.max(1, gridMatch.maxBulk)) : 1;
    if (times > 1) onCraftBulk(gridMatch.recipe.id, times);
    else onCraft(gridMatch.recipe.id);
    const nextCells = deductCraftFromGrid(gridCells, gridMatch.recipe.cost, times);
    setGridCells(nextCells);
    setGhostCells(Array(gridSize * gridSize).fill(null));
    setJustCraftedFlash(true);
    window.setTimeout(() => setJustCraftedFlash(false), 320);
  };

  // Drag-and-drop initiation on any of the 36 slots
  const handleSlotPointerDown = (e: React.PointerEvent, slotIndex: number) => {
    setPointerPos({ x: e.clientX, y: e.clientY });
    if (e.button !== 0 || e.shiftKey) return;
    if (held === null && localSlots[slotIndex]) {
      dragOriginRef.current = {
        slotIndex,
        startX: e.clientX,
        startY: e.clientY,
        startedDrag: false,
      };
    }
  };

  const handleModalPointerMove = (e: React.PointerEvent) => {
    setPointerPos({ x: e.clientX, y: e.clientY });
    const drag = dragOriginRef.current;
    if (drag && !drag.startedDrag && held === null) {
      const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (dist >= 6) {
        drag.startedDrag = true;
        const res = interactLeftClickSlot(localSlots, drag.slotIndex, null);
        setLocalSlots(res.slots);
        setHeld(res.held);
      }
    }
  };

  const handleSlotPointerUp = (e: React.PointerEvent, slotIndex: number) => {
    const drag = dragOriginRef.current;
    if (drag && drag.startedDrag && held !== null) {
      e.stopPropagation();
      dragOriginRef.current = null;
      suppressNextClickRef.current = true;
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 40);
      const res = interactLeftClickSlot(localSlots, slotIndex, held);
      setLocalSlots(res.slots);
      setHeld(res.held);
      if (res.held === null) {
        onUpdateSlots(recombineSlotsWithStaged(res.slots, gridCells, null));
      }
    }
  };

  // Classic Minecraft click interactions across ALL 36 slots (0..8 hotbar + 9..35 backpack)
  const handleSlotClick = (
    e: React.MouseEvent,
    slotIndex: number,
    isRightClick = false
  ) => {
    setPointerPos({ x: e.clientX, y: e.clientY });
    if (!isRightClick && suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }

    const current = localSlots[slotIndex];
    if (current) setSelectedItemId(current.itemId);

    if (isRightClick) {
      e.preventDefault();
      const res = interactRightClickSlot(localSlots, slotIndex, held);
      setLocalSlots(res.slots);
      setHeld(res.held);
      if (res.held === null) {
        onUpdateSlots(recombineSlotsWithStaged(res.slots, gridCells, null));
      }
      return;
    }

    if (e.shiftKey && !held) {
      const next = interactShiftClickSlot(localSlots, slotIndex);
      setLocalSlots(next);
      onUpdateSlots(recombineSlotsWithStaged(next, gridCells, null));
      return;
    }

    const res = interactLeftClickSlot(localSlots, slotIndex, held);
    setLocalSlots(res.slots);
    setHeld(res.held);
    if (res.held === null) {
      onUpdateSlots(recombineSlotsWithStaged(res.slots, gridCells, null));
    }
  };

  // Crafting grid cell interaction (supports both click-click AND drag-drop into crafting grid!)
  const handleGridCellPointerUp = (e: React.PointerEvent, cellIndex: number) => {
    const drag = dragOriginRef.current;
    if (drag && drag.startedDrag && held !== null) {
      e.stopPropagation();
      dragOriginRef.current = null;
      suppressNextClickRef.current = true;
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 40);
      handleGridCellInteraction(e as unknown as React.MouseEvent, cellIndex, false, true);
    }
  };

  const handleGridCellInteraction = (
    e: React.MouseEvent,
    cellIndex: number,
    isRightClick = false,
    bypassSuppress = false
  ) => {
    setPointerPos({ x: e.clientX, y: e.clientY });
    if (!isRightClick && !bypassSuppress && suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (isRightClick) e.preventDefault();
    const current = gridCells[cellIndex];
    const next = [...gridCells];
    setGhostCells(Array(gridSize * gridSize).fill(null));
    setActiveBookRecipeId(null);

    if (isRightClick) {
      if (held) {
        if (!current) {
          next[cellIndex] = { itemId: held.itemId, count: 1 };
          const nextHeld = held.count > 1 ? { itemId: held.itemId, count: held.count - 1 } : null;
          setGridCells(next);
          setHeld(nextHeld);
          if (nextHeld === null) onUpdateSlots(recombineSlotsWithStaged(localSlots, next, null));
        } else if (current.itemId === held.itemId) {
          next[cellIndex] = { itemId: current.itemId, count: current.count + 1 };
          const nextHeld = held.count > 1 ? { itemId: held.itemId, count: held.count - 1 } : null;
          setGridCells(next);
          setHeld(nextHeld);
          if (nextHeld === null) onUpdateSlots(recombineSlotsWithStaged(localSlots, next, null));
        }
      } else if (current) {
        const take = Math.ceil(current.count / 2);
        const remain = current.count - take;
        next[cellIndex] = remain > 0 ? { itemId: current.itemId, count: remain } : null;
        setGridCells(next);
        setHeld({ itemId: current.itemId, count: take });
      }
      return;
    }

    if (held) {
      if (!current) {
        next[cellIndex] = { itemId: held.itemId, count: held.count };
        setGridCells(next);
        setHeld(null);
        onUpdateSlots(recombineSlotsWithStaged(localSlots, next, null));
      } else if (current.itemId === held.itemId) {
        next[cellIndex] = { itemId: current.itemId, count: current.count + held.count };
        setGridCells(next);
        setHeld(null);
        onUpdateSlots(recombineSlotsWithStaged(localSlots, next, null));
      } else {
        next[cellIndex] = { itemId: held.itemId, count: held.count };
        setGridCells(next);
        setHeld({ itemId: current.itemId, count: current.count });
      }
    } else if (current) {
      next[cellIndex] = null;
      setGridCells(next);
      if (e.shiftKey) {
        const returned = returnHeldToSlots(localSlots, { itemId: current.itemId, count: current.count });
        setLocalSlots(returned);
        onUpdateSlots(recombineSlotsWithStaged(returned, next, null));
      } else {
        setHeld({ itemId: current.itemId, count: current.count });
      }
    }
  };

  const backpackSlots = localSlots.slice(HOTBAR_SIZE, TOTAL_SLOTS);
  const hotbarSlots = localSlots.slice(0, HOTBAR_SIZE);
  const occupiedSlotsCount = localSlots.filter((s) => s !== null && s.count > 0).length;

  const craftableCount = useMemo(
    () =>
      RECIPES.filter((r) => {
        const spec = RECIPE_PATTERN_BY_ID[r.id];
        const needs3x3 = Boolean((spec && spec.minGridSize === 3) || r.requiresBench);
        return (
          !(needs3x3 && !hasBench) &&
          !(r.requiresApothecary && !hasApothecary) &&
          hasItems(hud.inventory, r.cost)
        );
      }).length,
    [hud.inventory, hasBench, hasApothecary]
  );

  const visibleRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    const filtered = RECIPES.filter((r) => {
      const matchesCat =
        recipeFilter === 'todo' ? true : getRecipeBookCategory(r) === recipeFilter;
      if (!matchesCat) return false;
      if (q) {
        const outName = (getItemDef(r.out)?.name ?? r.out).toLowerCase();
        if (!outName.includes(q) && !r.id.toLowerCase().includes(q)) return false;
      }
      if (onlyCraftable) {
        const spec = RECIPE_PATTERN_BY_ID[r.id];
        const needs3x3 = Boolean((spec && spec.minGridSize === 3) || r.requiresBench);
        const benchLocked = Boolean(needs3x3 && !hasBench);
        const apothLocked = Boolean(r.requiresApothecary && !hasApothecary);
        return !benchLocked && !apothLocked && hasItems(hud.inventory, r.cost);
      }
      return true;
    });

    // Minecraft-style smart ordering: recipes you can craft RIGHT NOW float cleanly to the top!
    return filtered.sort((a, b) => {
      const aSpec = RECIPE_PATTERN_BY_ID[a.id];
      const bSpec = RECIPE_PATTERN_BY_ID[b.id];
      const aOk =
        !((aSpec?.minGridSize === 3 || a.requiresBench) && !hasBench) &&
        !(a.requiresApothecary && !hasApothecary) &&
        hasItems(hud.inventory, a.cost);
      const bOk =
        !((bSpec?.minGridSize === 3 || b.requiresBench) && !hasBench) &&
        !(b.requiresApothecary && !hasApothecary) &&
        hasItems(hud.inventory, b.cost);
      if (aOk !== bOk) return aOk ? -1 : 1;
      return 0;
    });
  }, [recipeFilter, recipeSearch, onlyCraftable, hud.inventory, hasBench, hasApothecary]);

  const activeBookRecipe = useMemo(
    () => (activeBookRecipeId ? RECIPES.find((r) => r.id === activeBookRecipeId) ?? null : null),
    [activeBookRecipeId]
  );

  const previousRecipe = useMemo(() => {
    if (recipeHistory.length === 0) return null;
    const id = recipeHistory[recipeHistory.length - 1];
    return RECIPES.find((r) => r.id === id) ?? null;
  }, [recipeHistory]);

  const selectedDef = selectedItemId ? getItemDef(selectedItemId) : null;
  const selectedQty = selectedItemId ? hud.inventory[selectedItemId] ?? 0 : 0;
  const selectedEdible = selectedItemId ? EDIBLE_ITEM_STATS[selectedItemId] : undefined;
  const hasAnyGridItems = gridCells.some((c) => c !== null) || ghostCells.some((g) => g !== null);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-1.5 sm:p-3 backdrop-blur-[2px] select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Inventario y Crafteo estilo Minecraft"
      onPointerMove={handleModalPointerMove}
      onPointerUp={(e) => {
        // Dragging an item outside the inventory window drops it into the world (classic Minecraft!)
        const drag = dragOriginRef.current;
        if (drag && drag.startedDrag && held !== null) {
          dragOriginRef.current = null;
          dropHeldIntoWorld(false);
          e.stopPropagation();
        }
      }}
      onClick={(e) => {
        // Clicking the dark backdrop while holding an item tosses it onto the ground instead of closing!
        if (held) {
          e.stopPropagation();
          dropHeldIntoWorld(false);
          return;
        }
        handleSafeClose();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        if (held) dropHeldIntoWorld(true);
      }}
    >
      <div
        className={`flex max-h-[96vh] w-full flex-col overflow-hidden text-[#f3ead6] ${MC_PANEL_FRAME} ${
          section === 'inventario' && showRecipeBook
            ? 'max-w-[760px] lg:max-w-[830px]'
            : 'max-w-[540px]'
        }`}
        onClick={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {/* Compact Beveled Top Bar */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#181512] bg-[#332e27] px-3 py-1.5 shadow-[inset_0_1px_0_rgba(255,248,230,0.12)]">
          <div className="flex items-center gap-2 min-w-0">
            <Backpack className="h-4 w-4 text-[#ffd166] shrink-0" />
            <h2 className="font-serif text-sm font-bold text-[#fff1cf] truncate">
              {section === 'estructuras'
                ? 'Planos del Reino'
                : gridSize === 3
                  ? 'Mesa de Crafteo (3×3)'
                  : 'Inventario del Rey'}
            </h2>
            <span className="hidden sm:inline text-[10px] text-[#b9ae98] tabular-nums whitespace-nowrap">
              · {hud.storageUsed}/{hud.storageCapacity}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSection('inventario')}
              className={`flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                section === 'inventario'
                  ? 'border-2 border-[#f4e8c6] bg-[#524534] text-[#fff6dc]'
                  : `${MC_BTN} text-[#cfc3aa]`
              }`}
            >
              <Backpack className="h-3 w-3" />
              Mochila
            </button>

            <button
              type="button"
              onClick={() => setSection('estructuras')}
              className={`flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                section === 'estructuras'
                  ? 'border-2 border-[#f4e8c6] bg-[#524534] text-[#fff6dc]'
                  : `${MC_BTN} text-[#cfc3aa]`
              }`}
            >
              <Hammer className="h-3 w-3" />
              Estructuras
            </button>

            <button
              type="button"
              onClick={handleSafeClose}
              aria-label="Cerrar inventario"
              className={`ml-0.5 flex h-6 w-6 items-center justify-center text-[#e5dac2] cursor-pointer ${MC_BTN}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* SECTION 1: ZERO-SCROLL MINECRAFT INVENTORY + COLLAPSIBLE RECIPE BOOK */}
        {section === 'inventario' && (
          <div className="flex min-h-0 flex-1 flex-col sm:flex-row overflow-hidden">
            {/* LEFT UNIFIED MINECRAFT RECIPE BOOK (ALL RECIPES VISIBLE & ORGANIZED) */}
            {showRecipeBook && (
              <aside className="flex max-h-[34vh] sm:max-h-none sm:w-[238px] shrink-0 flex-col border-b-2 sm:border-b-0 sm:border-r-2 border-[#181512] bg-[#231f1b] p-2 overflow-hidden">
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-[#a9e87e]">
                    <BookOpen className="h-3.5 w-3.5 shrink-0" />
                    <span>Recetas ({RECIPES.length})</span>
                  </div>
                  <button
                    type="button"
                    data-testid="toggle-only-craftable"
                    onClick={() => setOnlyCraftable((v) => !v)}
                    title="Mostrar solo recetas para las que te alcanzan los materiales"
                    className={`flex items-center gap-1 border px-1.5 py-0.5 text-[9.5px] font-bold transition cursor-pointer whitespace-nowrap ${
                      onlyCraftable
                        ? 'border-[#8be067] bg-[#2a4a1f] text-[#dcffcb]'
                        : 'border-[#544c42] bg-[#2e2923] text-[#d4cab4] hover:border-[#8be067]'
                    }`}
                  >
                    <Check className="h-2.5 w-2.5" />
                    <span>{onlyCraftable ? `Disponibles (${craftableCount})` : `Listas: ${craftableCount}`}</span>
                  </button>
                </div>

                <div className="relative mb-1.5">
                  <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#9a8f7b]" />
                  <input
                    type="text"
                    value={recipeSearch}
                    onChange={(e) => setRecipeSearch(e.target.value)}
                    placeholder="Buscar bloque, arma, mesa..."
                    className={`w-full py-0.5 pl-6 pr-2 text-[11px] text-[#f7eed8] placeholder:text-[#847a68] focus:outline-none focus:border-[#e6d6b0] ${MC_SLOT}`}
                  />
                </div>

                <div className="mb-1.5 flex flex-wrap gap-0.5">
                  {(
                    [
                      { id: 'todo', label: 'Todo' },
                      { id: 'bloques', label: 'Bloq.' },
                      { id: 'mesas', label: 'Mesas' },
                      { id: 'herramientas', label: 'Herr.' },
                      { id: 'combate', label: 'Comb.' },
                      { id: 'comida', label: 'Com.' },
                      { id: 'materiales', label: 'Mat.' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      data-testid={`recipe-tab-${cat.id}`}
                      onClick={() => setRecipeFilter(cat.id)}
                      className={`border px-1 py-0.5 text-[9.5px] font-bold cursor-pointer whitespace-nowrap ${
                        recipeFilter === cat.id
                          ? 'border-[#e8d9b4] bg-[#4a4033] text-[#fff6db]'
                          : 'border-[#3d362e] bg-[#2b2620] text-[#b9ae98] hover:border-[#786e5e]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {previousRecipe && (
                  <button
                    type="button"
                    onClick={popRecipeHistory}
                    className="mb-1.5 flex items-center gap-1 border border-[#8f7245] bg-[#372a19] px-1.5 py-0.5 text-[9.5px] font-bold text-[#ffe5a3] hover:bg-[#49371f] cursor-pointer truncate"
                  >
                    <ArrowLeft className="h-2.5 w-2.5 shrink-0" />
                    {getItemDef(previousRecipe.out)?.name ?? previousRecipe.out}
                  </button>
                )}

                <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
                  {visibleRecipes.length === 0 ? (
                    <div className="p-3 text-center text-[10px] text-[#9a8f7b]">
                      {onlyCraftable
                        ? 'Aún no te alcanzan los materiales en esta categoría.'
                        : 'Sin recetas en este filtro.'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-1">
                      {visibleRecipes.map((r) => {
                        const outDef = getItemDef(r.out);
                        const spec = RECIPE_PATTERN_BY_ID[r.id];
                        const needs3x3 = Boolean((spec && spec.minGridSize === 3) || r.requiresBench);
                        const benchLocked = Boolean(needs3x3 && !hasBench);
                        const apothLocked = Boolean(r.requiresApothecary && !hasApothecary);
                        const stationLocked = benchLocked || apothLocked;
                        const canCraft = !stationLocked && hasItems(hud.inventory, r.cost);
                        const isSelected = activeBookRecipeId === r.id;

                        return (
                          <button
                            key={r.id}
                            type="button"
                            data-testid={`recipe-book-${r.id}`}
                            title={`${outDef?.name ?? r.out}${r.amount > 1 ? ` ×${r.amount}` : ''}`}
                            onClick={() => applyRecipeFromBook(r, false)}
                            onDoubleClick={() => applyRecipeFromBook(r, true)}
                            onMouseEnter={() =>
                              setHoveredTooltip({
                                itemId: r.out,
                                count: r.amount,
                                recipeMeta: {
                                  cost: r.cost,
                                  inventory: hud.inventory,
                                  requiresBench: needs3x3,
                                  hasBench,
                                  requiresApothecary: r.requiresApothecary,
                                  hasApothecary,
                                },
                              })
                            }
                            onMouseLeave={() => setHoveredTooltip(null)}
                            className={`relative flex h-10 w-full items-center justify-center border-2 transition cursor-pointer ${
                              isSelected
                                ? 'border-[#fff2cc] bg-[#4d412e]'
                                : canCraft
                                  ? 'border-[#77c957] bg-[#2a3823] hover:border-[#b7ff94] hover:bg-[#354a2b]'
                                  : 'border-[#5c362e] bg-[#241918] opacity-80 hover:opacity-100 hover:border-[#b55e50]'
                            }`}
                          >
                            <ItemIcon itemId={r.out} size={24} />
                            {r.amount > 1 && (
                              <span
                                className="absolute right-[2px] bottom-[1px] text-[9px] font-extrabold text-white leading-none tabular-nums"
                                style={{ textShadow: '1px 1px 0 #12100e' }}
                              >
                                {r.amount}
                              </span>
                            )}
                            {benchLocked && (
                              <span
                                className="absolute left-[2px] top-[1px] text-[7.5px] font-extrabold text-[#ffd166] leading-none"
                                style={{ textShadow: '1px 1px 0 #12100e' }}
                              >
                                3×3
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="mt-1 border-t border-[#3b342c] pt-1 text-[9.5px] text-[#a89d88]">
                  Verde: te alcanza · Clic: patrón · Doble clic: crear
                </div>
              </aside>
            )}

            {/* RIGHT MAIN PANEL: COMPACT ZERO-SCROLL CHARACTER + CRAFTING + 27 BACKPACK + 9 HOTBAR + DROP ZONE */}
            <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-2.5">
              {/* Ultra-compact 1-line next-step guide */}
              {hud.progressionHint && (
                <div
                  title={hud.progressionHint.detail}
                  className="flex items-center gap-1.5 border border-[#7c6943] bg-[#241f18] px-2 py-1 text-[10.5px]"
                >
                  <span className="shrink-0 bg-[#514223] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#ffe082]">
                    Paso {hud.progressionHint.stepNumber}/{hud.progressionHint.totalSteps}
                  </span>
                  <span className="font-bold text-[#fbf0d4] truncate">
                    {hud.progressionHint.title}
                  </span>
                  <span className="hidden md:inline text-[10px] text-[#bfb39a] truncate">
                    — {hud.progressionHint.detail}
                  </span>
                </div>
              )}

              {benchNotice && (
                <div className="flex items-center justify-between gap-2 border border-[#c97c46] bg-[#362216] px-2 py-1 text-[10px] font-semibold text-[#ffe3c7]">
                  <span className="truncate">{benchNotice}</span>
                  <button
                    type="button"
                    onClick={() => setBenchNotice(null)}
                    className="text-[10px] text-[#f5cba4] hover:text-white cursor-pointer shrink-0"
                  >
                    OK
                  </button>
                </div>
              )}

              {/* TOP HALF: Side-by-side Compact Hero Equipment + Crafting Grid (ZERO wrapping!) */}
              <div className="flex items-stretch justify-between gap-2.5">
                {/* Compact Equipment + Hero Box */}
                <div className="flex items-stretch gap-1.5 shrink-0">
                  <div className="flex flex-col justify-between gap-0.5">
                    {(
                      [
                        {
                          label: 'Armadura',
                          active: hud.buffs.armorTier !== 'ninguna',
                          iconId: equippedIconId('armor', hud.buffs.armorTier),
                          tierText: hud.buffs.armorLabel,
                        },
                        {
                          label: 'Arma',
                          active: hud.buffs.weaponMaterial !== 'ninguna',
                          iconId: equippedIconId('weapon', hud.buffs.weaponMaterial),
                          tierText: TIER_LABEL[hud.buffs.weaponMaterial],
                        },
                        {
                          label: 'Hacha',
                          active: hud.buffs.axeMaterial !== 'ninguna',
                          iconId: equippedIconId('axe', hud.buffs.axeMaterial),
                          tierText: TIER_LABEL[hud.buffs.axeMaterial],
                        },
                        {
                          label: 'Pico',
                          active: hud.buffs.pickaxeMaterial !== 'ninguna',
                          iconId: equippedIconId('pickaxe', hud.buffs.pickaxeMaterial),
                          tierText: TIER_LABEL[hud.buffs.pickaxeMaterial],
                        },
                      ] as const
                    ).map((eq) => (
                      <div
                        key={eq.label}
                        onMouseEnter={() =>
                          eq.active && setHoveredTooltip({ itemId: eq.iconId })
                        }
                        onMouseLeave={() => setHoveredTooltip(null)}
                        title={`${eq.label}: ${eq.tierText}`}
                        className={`flex h-7 w-7 items-center justify-center ${MC_SLOT}`}
                      >
                        <div className={eq.active ? '' : 'opacity-25 grayscale'}>
                          <ItemIcon itemId={eq.iconId} size={18} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div
                    className={`flex w-[108px] flex-col items-center justify-between px-1.5 py-1 ${MC_SLOT} bg-[#13110e]`}
                  >
                    <div className="text-[10px] font-bold text-[#ffe7a8] truncate max-w-full">
                      Rey {hud.heroName}
                    </div>
                    <div className="flex items-center justify-center">
                      <MichiAvatar defId={hud.heroDefId} size={58} animated />
                    </div>
                    <div className="flex w-full items-center justify-between border-t border-[#2c2721] pt-0.5 text-[9.5px] font-bold tabular-nums">
                      <span className="flex items-center gap-0.5 text-[#ff8787]">
                        <Heart className="h-2.5 w-2.5 fill-[#e63946] text-[#e63946]" />
                        {hud.health}
                      </span>
                      <span className="flex items-center gap-0.5 text-[#a8d8ff]">
                        <Shield className="h-2.5 w-2.5 text-[#a8d8ff]" />+{hud.buffs.armorDefenseBonus}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Compact Interactive 2×2 / 3×3 Crafting Station */}
                <div className="flex flex-1 flex-col justify-between gap-1.5 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setShowRecipeBook((v) => !v)}
                        className={`flex items-center gap-1 border-2 px-1.5 py-0.5 text-[10px] font-bold transition cursor-pointer whitespace-nowrap ${
                          showRecipeBook
                            ? 'border-[#9cf26d] bg-[#2e5921] text-[#ecffdf]'
                            : 'border-[#4d8236] bg-[#233d1b] text-[#c7f5a8] hover:border-[#9cf26d]'
                        }`}
                      >
                        <BookOpen className="h-3 w-3" />
                        Recetas
                      </button>

                      <div className="flex items-center border border-[#4a433a] bg-[#1c1915] p-0.5">
                        <button
                          type="button"
                          onClick={() => switchGridSize(2)}
                          className={`px-1.5 py-0.5 text-[9.5px] font-bold cursor-pointer ${
                            gridSize === 2
                              ? 'bg-[#4f4436] text-[#fff3d1]'
                              : 'text-[#a89d89] hover:text-[#eee3c9]'
                          }`}
                        >
                          2×2
                        </button>
                        <button
                          type="button"
                          onClick={() => switchGridSize(3)}
                          className={`px-1.5 py-0.5 text-[9.5px] font-bold cursor-pointer ${
                            gridSize === 3
                              ? 'bg-[#4f4436] text-[#fff3d1]'
                              : hasBench
                                ? 'text-[#a89d89] hover:text-[#eee3c9]'
                                : 'text-[#7f7462] hover:text-[#d9b882]'
                          }`}
                        >
                          {hasBench ? '3×3' : '🔒3×3'}
                        </button>
                      </div>
                    </div>

                    {hasAnyGridItems && (
                      <button
                        type="button"
                        onClick={clearCraftingGrid}
                        className={`flex items-center gap-0.5 px-1.5 py-0.5 text-[9.5px] font-bold text-[#d9ccb3] cursor-pointer ${MC_BTN}`}
                      >
                        <RotateCcw className="h-2.5 w-2.5" />
                        Limpiar
                      </button>
                    )}
                  </div>

                  {/* Grid + Arrow + Output (single horizontal row, never wraps!) */}
                  <div className="flex items-center gap-2">
                    <div
                      className="grid gap-1 bg-[#201c18] p-1 border border-[#494238] shrink-0"
                      style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
                    >
                      {gridCells.map((cell, idx) => {
                        const ghost = ghostCells[idx];
                        const isMissingGhost = Boolean(ghost && (!cell || cell.count < ghost.count));
                        const cellSize = gridSize === 3 ? 'h-8 w-8' : 'h-9 w-9';
                        return (
                          <button
                            key={idx}
                            type="button"
                            data-testid={`craft-cell-${idx}`}
                            onPointerUp={(e) => handleGridCellPointerUp(e, idx)}
                            onClick={(e) => handleGridCellInteraction(e, idx, false)}
                            onContextMenu={(e) => handleGridCellInteraction(e, idx, true)}
                            onMouseEnter={() => {
                              const id = cell?.itemId ?? ghost?.itemId;
                              setHoveredTooltip(id ? { itemId: id, count: cell?.count ?? ghost?.count } : null);
                            }}
                            onMouseLeave={() => setHoveredTooltip(null)}
                            className={`relative flex ${cellSize} items-center justify-center transition cursor-pointer ${
                              isMissingGhost
                                ? 'border border-[#b5483d] bg-[#3b1c19] shadow-[inset_2px_2px_0_rgba(24,8,6,0.8)]'
                                : `${MC_SLOT} hover:bg-[#312c25]`
                            }`}
                          >
                            {cell ? (
                              <>
                                <ItemIcon itemId={cell.itemId} size={gridSize === 3 ? 22 : 25} />
                                {cell.count > 1 && (
                                  <span
                                    className="absolute right-[2px] bottom-[1px] text-[9.5px] font-extrabold text-white leading-none tabular-nums"
                                    style={{ textShadow: '1px 1px 0 #12100e' }}
                                  >
                                    {cell.count}
                                  </span>
                                )}
                              </>
                            ) : ghost ? (
                              <div className="relative flex items-center justify-center opacity-45">
                                <ItemIcon itemId={ghost.itemId} size={gridSize === 3 ? 20 : 22} />
                              </div>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>

                    <ArrowRight className="h-4 w-4 shrink-0 text-[#c9bca2]" />

                    <div className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        data-testid="craft-output-slot"
                        disabled={!gridMatch?.canCraftNow}
                        onClick={(e) => handleOutputCraft(e.shiftKey)}
                        onMouseEnter={() => {
                          const id = gridMatch?.recipe.out ?? activeBookRecipe?.out;
                          const amt = gridMatch?.recipe.amount ?? activeBookRecipe?.amount;
                          setHoveredTooltip(id ? { itemId: id, count: amt } : null);
                        }}
                        onMouseLeave={() => setHoveredTooltip(null)}
                        className={`relative flex h-11 w-11 items-center justify-center border-2 transition ${
                          justCraftedFlash
                            ? 'border-[#fff7d6] bg-[#5a4722] scale-105'
                            : gridMatch?.canCraftNow
                              ? 'border-[#f5d57a] bg-[#3d3323] hover:bg-[#4e412c] cursor-pointer shadow-[0_0_12px_rgba(245,213,122,0.22)]'
                              : `${MC_SLOT} cursor-default`
                        }`}
                      >
                        {gridMatch ? (
                          <>
                            <ItemIcon itemId={gridMatch.recipe.out} size={28} />
                            {gridMatch.recipe.amount > 1 && (
                              <span
                                className="absolute right-[2px] bottom-[1px] text-[10px] font-extrabold text-white leading-none tabular-nums"
                                style={{ textShadow: '1px 1px 0 #12100e' }}
                              >
                                {gridMatch.recipe.amount}
                              </span>
                            )}
                          </>
                        ) : activeBookRecipe ? (
                          <div className="opacity-40">
                            <ItemIcon itemId={activeBookRecipe.out} size={26} />
                          </div>
                        ) : null}
                      </button>

                      {gridMatch?.canCraftNow ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOutputCraft(false)}
                            className="border border-[#f1ca74] bg-[#a86f23] px-2 py-0.5 text-[9.5px] font-extrabold text-[#181005] hover:brightness-110 cursor-pointer"
                          >
                            Crear
                          </button>
                          {gridMatch.maxBulk >= 2 && (
                            <button
                              type="button"
                              onClick={() => handleOutputCraft(true)}
                              className="border border-[#a87e42] bg-[#3a2c1c] px-1 py-0.5 text-[9.5px] font-bold text-[#ffe5a3] hover:bg-[#4d3a24] cursor-pointer tabular-nums"
                            >
                              ×{Math.min(5, gridMatch.maxBulk)}
                            </button>
                          )}
                        </div>
                      ) : gridMatch?.stationLocked ? (
                        <span className="text-[9.5px] font-bold text-[#ffb19e] leading-none">
                          {gridMatch.stationLocked === 'apothecary' ? 'Botica' : 'Mesa 3×3'}
                        </span>
                      ) : (
                        <span className="text-[9.5px] text-[#9b907d] leading-none">Salida</span>
                      )}
                    </div>
                  </div>

                  {/* Missing Ingredients chips when previewing a recipe */}
                  {activeBookRecipe && !gridMatch?.canCraftNow && (
                    <div className="flex flex-wrap items-center gap-1 text-[9.5px]">
                      {Object.entries(activeBookRecipe.cost).map(([ingId, need]) => {
                        const have = hud.inventory[ingId] ?? 0;
                        const ok = have >= need;
                        const ingDef = getItemDef(ingId);
                        const hasSub = Boolean(
                          RECIPE_BY_OUT[ingId] && RECIPE_BY_OUT[ingId].id !== activeBookRecipe.id
                        );
                        return hasSub ? (
                          <button
                            key={ingId}
                            type="button"
                            onClick={() => jumpToIngredientRecipe(ingId, activeBookRecipe.id)}
                            className={`flex items-center gap-0.5 border px-1 py-0.5 font-bold cursor-pointer tabular-nums ${
                              ok
                                ? 'border-[#4a5c3c] bg-[#1e2619] text-[#a8e68a]'
                                : 'border-[#8f4c3f] bg-[#2e1815] text-[#ffb5a3] hover:border-[#ffd166]'
                            }`}
                          >
                            <ItemIcon itemId={ingId} size={12} />
                            <span>
                              {ingDef?.short ?? ingDef?.name ?? ingId} {have}/{need}
                            </span>
                          </button>
                        ) : (
                          <span
                            key={ingId}
                            className={`flex items-center gap-0.5 border px-1 py-0.5 font-bold tabular-nums ${
                              ok
                                ? 'border-[#4a5c3c] bg-[#1e2619] text-[#a8e68a]'
                                : 'border-[#613831] bg-[#241614] text-[#ffa391]'
                            }`}
                          >
                            <ItemIcon itemId={ingId} size={12} />
                            <span>
                              {ingDef?.short ?? ingDef?.name ?? ingId} {have}/{need}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* BOTTOM HALF: TRUE 36-SLOT MOVABLE MINECRAFT INVENTORY (ALL VISIBLE WITHOUT SCROLL!) */}
              <div className="border-t-2 border-[#181512] pt-1.5">
                <div className="mb-1 flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-bold text-[#d8ccb5]">
                    Mochila ({occupiedSlotsCount}/36)
                  </span>
                  <span className="text-[#a79c88] truncate">
                    Arrastra o clic para mover · Der: dividir · Shift: barra · 1–9: cambiar · G: tirar
                  </span>
                </div>

                {/* 9×3 Backpack Grid (indices 9..35) */}
                <div className="grid grid-cols-9 gap-1 bg-[#201c18] p-1 border border-[#494238]">
                  {backpackSlots.map((slot, localIdx) => {
                    const slotIndex = HOTBAR_SIZE + localIdx;
                    const isSelected = Boolean(slot && selectedItemId === slot.itemId);
                    const def = slot ? getItemDef(slot.itemId) : null;
                    const tier = slot ? getItemTierStyle(slot.itemId) : null;

                    return (
                      <button
                        key={`bag-slot-${slotIndex}`}
                        type="button"
                        data-testid={`inv-slot-${slotIndex}`}
                        data-item={slot?.itemId ?? ''}
                        data-count={slot?.count ?? 0}
                        onPointerDown={(e) => handleSlotPointerDown(e, slotIndex)}
                        onPointerUp={(e) => handleSlotPointerUp(e, slotIndex)}
                        onClick={(e) => handleSlotClick(e, slotIndex, false)}
                        onContextMenu={(e) => handleSlotClick(e, slotIndex, true)}
                        onMouseEnter={() => {
                          setHoveredSlotIdx(slotIndex);
                          setHoveredTooltip(
                            slot ? { itemId: slot.itemId, count: slot.count } : null
                          );
                        }}
                        onMouseLeave={() => {
                          setHoveredSlotIdx((prev) => (prev === slotIndex ? null : prev));
                          setHoveredTooltip(null);
                        }}
                        className={`relative flex h-9 sm:h-10 w-full items-center justify-center transition cursor-pointer ${
                          isSelected
                            ? 'border-2 border-[#efe3c6] bg-[#363028]'
                            : `${MC_SLOT} hover:bg-[#322d26]`
                        }`}
                      >
                        {slot && slot.count > 0 && (
                          <>
                            {tier && (def?.type === 'tool' || def?.type === 'weapon' || def?.type === 'armor') && (
                              <span
                                className="absolute top-[2px] left-[2px] h-1.5 w-1.5 opacity-85"
                                style={{ backgroundColor: tier.corner }}
                              />
                            )}
                            <ItemIcon itemId={slot.itemId} size={24} />
                            {slot.count > 1 && (
                              <span
                                className="absolute right-[2px] bottom-[1px] text-[9.5px] font-extrabold text-white leading-none tabular-nums"
                                style={{ textShadow: '1px 1px 0 #12100e' }}
                              >
                                {slot.count}
                              </span>
                            )}
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* 9-Slot Movable Hotbar + Dedicated "Soltar al Suelo" Drop Slot! */}
                <div className="mt-1.5 flex items-center gap-1.5">
                  <div className="grid flex-1 grid-cols-9 gap-1 bg-[#201c18] p-1 border border-[#5c5347]">
                    {hotbarSlots.map((slot, idx) => {
                      const isEmpty = !slot || slot.count <= 0;
                      const itemId = slot?.itemId ?? '';
                      const isActiveHand = idx === hud.selectedHotbarIndex;
                      const qty = slot?.count ?? 0;
                      const tier = itemId ? getItemTierStyle(itemId) : null;

                      return (
                        <button
                          key={`hb-slot-${idx}`}
                          type="button"
                          data-testid={`inv-slot-${idx}`}
                          data-item={itemId}
                          data-count={qty}
                          onPointerDown={(e) => handleSlotPointerDown(e, idx)}
                          onPointerUp={(e) => handleSlotPointerUp(e, idx)}
                          onClick={(e) => handleSlotClick(e, idx, false)}
                          onContextMenu={(e) => handleSlotClick(e, idx, true)}
                          onMouseEnter={() => {
                            setHoveredSlotIdx(idx);
                            setHoveredTooltip(
                              !isEmpty ? { itemId, count: qty } : null
                            );
                          }}
                          onMouseLeave={() => {
                            setHoveredSlotIdx((prev) => (prev === idx ? null : prev));
                            setHoveredTooltip(null);
                          }}
                          className={`relative flex h-9 sm:h-10 w-full items-center justify-center transition cursor-pointer ${
                            isActiveHand
                              ? 'border-2 border-[#f8f3e3] bg-[#4a4136] shadow-[inset_0_0_8px_rgba(255,236,178,0.22)]'
                              : `${MC_SLOT} hover:bg-[#322d26]`
                          }`}
                        >
                          <span
                            className={`absolute top-[1px] left-[2px] text-[8px] font-mono font-bold leading-none ${
                              isActiveHand ? 'text-[#fff3cc]' : 'text-[#948876]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          {tier && itemId && !isHotbarConsumable(itemId) && (
                            <span
                              className="absolute top-[2px] right-[2px] h-1.5 w-1.5 opacity-85"
                              style={{ backgroundColor: tier.corner }}
                            />
                          )}
                          {!isEmpty && <ItemIcon itemId={itemId} size={24} />}
                          {!isEmpty && qty > 1 && (
                            <span
                              className="absolute right-[2px] bottom-[1px] text-[9.5px] font-extrabold text-white leading-none tabular-nums"
                              style={{ textShadow: '1px 1px 0 #12100e' }}
                            >
                              {qty}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Soltar al suelo (Drop out of inventory into the world!) */}
                  <button
                    type="button"
                    data-testid="inv-drop-zone"
                    title="Arrastra o haz clic aquí con un ítem para soltarlo al suelo (clic der. suelta 1)"
                    onPointerEnter={() => setDropZoneHover(true)}
                    onPointerLeave={() => setDropZoneHover(false)}
                    onPointerUp={(e) => {
                      const drag = dragOriginRef.current;
                      if (drag && drag.startedDrag && held !== null) {
                        e.stopPropagation();
                        dragOriginRef.current = null;
                        suppressNextClickRef.current = true;
                        window.setTimeout(() => {
                          suppressNextClickRef.current = false;
                        }, 40);
                        dropHeldIntoWorld(false);
                      }
                    }}
                    onClick={() => {
                      if (held) dropHeldIntoWorld(false);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (held) dropHeldIntoWorld(true);
                    }}
                    className={`flex h-11 sm:h-12 w-12 shrink-0 flex-col items-center justify-center border-2 transition cursor-pointer ${
                      held && dropZoneHover
                        ? 'border-[#ff9b7a] bg-[#52241c] text-[#ffe1d6] scale-105'
                        : held
                          ? 'border-[#d48b59] bg-[#362218] text-[#ffd4b3]'
                          : 'border-[#4a4239] bg-[#1e1a16] text-[#9b8f7c] hover:border-[#7d7060]'
                    }`}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="text-[8.5px] font-bold leading-none mt-0.5">Soltar</span>
                  </button>
                </div>

                {/* Slim Quick Action Bar for selected item (Eat / Place / Toss) */}
                <div className="mt-1.5 flex items-center justify-between gap-2 border border-[#443d34] bg-[#181512] px-2.5 py-1 min-h-[30px]">
                  {selectedItemId && selectedQty > 0 ? (
                    <>
                      <div className="flex items-center gap-1.5 min-w-0 text-[11px] font-bold text-[#fff3d2]">
                        <ItemIcon itemId={selectedItemId} size={18} />
                        <span className="truncate">{selectedDef?.name ?? selectedItemId}</span>
                        <span className="font-mono text-[10px] text-[#ffd166] tabular-nums">
                          ×{selectedQty}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {isPlaceableWorkstationItem(selectedItemId) && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectHotbar(selectedItemId);
                              handleSafeClose();
                            }}
                            className="border border-[#9be685] bg-[#2a4a21] px-2 py-0.5 text-[10px] font-extrabold text-[#e4ffd9] hover:brightness-110 cursor-pointer whitespace-nowrap"
                          >
                            Colocar
                          </button>
                        )}
                        {selectedEdible && (
                          <button
                            type="button"
                            onClick={() => onEatFood(selectedItemId)}
                            className="border border-[#8ad876] bg-[#2e5227] px-2 py-0.5 text-[10px] font-extrabold text-[#e5ffd9] hover:bg-[#3a6931] cursor-pointer whitespace-nowrap"
                          >
                            {selectedEdible.verb} (+{selectedEdible.hp} HP)
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDropItem(selectedItemId, 1)}
                          className="border border-[#8f5d47] bg-[#362219] px-2 py-0.5 text-[10px] font-bold text-[#ffd2b8] hover:bg-[#4a2e22] cursor-pointer whitespace-nowrap"
                        >
                          Tirar 1
                        </button>
                      </div>
                    </>
                  ) : (
                    <span className="text-[10px] text-[#9b907d] truncate">
                      Pasa el cursor sobre cualquier ítem para ver su descripción, propósito y recetas.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 2: ESTRUCTURAS / BLUEPRINTS */}
        {section === 'estructuras' && (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-3">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#cbbda4]">
                Elige una estructura y haz clic en el mapa para colocar el plano.
              </span>
              <button
                type="button"
                onClick={() => setOnlyBuildable((v) => !v)}
                className={`flex items-center gap-1 border px-2 py-0.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                  onlyBuildable
                    ? 'border-[#8ad876] bg-[#243b1f] text-[#d9ffd0]'
                    : 'border-[#544c42] bg-[#2c2721] text-[#c7b89c] hover:border-[#8ad876]/60'
                }`}
              >
                <Check className="h-3 w-3" />
                Listas para construir
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
              {STRUCTURE_CATS.map((cat) => {
                const kinds = STRUCTURE_ORDER.filter((k) => {
                  const def = KINGDOM_STRUCTURES[k];
                  if (def.category !== cat.id) return false;
                  if (onlyBuildable) {
                    const reqEra = def.minEra ?? 1;
                    return reqEra <= hud.era && hasItems(hud.inventory, def.cost);
                  }
                  return true;
                });
                if (kinds.length === 0) return null;
                return (
                  <div key={cat.id}>
                    <h3 className="mb-1.5 text-xs font-bold tracking-wide" style={{ color: cat.accent }}>
                      {cat.label}
                    </h3>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {kinds.map((kind) => {
                        const def = KINGDOM_STRUCTURES[kind];
                        const reqEra = def.minEra ?? 1;
                        const eraLocked = reqEra > hud.era;
                        const affordable = !eraLocked && hasItems(hud.inventory, def.cost);
                        return (
                          <div
                            key={kind}
                            className={`flex flex-col justify-between border-2 p-2 ${
                              eraLocked
                                ? 'border-[#332d26] bg-[#1e1b17] opacity-80'
                                : affordable
                                  ? 'border-[#615648] bg-[#2c2721]'
                                  : 'border-[#403931] bg-[#24201b]'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <div className={`flex h-11 w-11 shrink-0 items-center justify-center ${MC_SLOT}`}>
                                <StructureIcon kind={kind} size={36} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="truncate text-xs font-bold text-[#fff2d4]">
                                    {def.name}
                                  </span>
                                  {reqEra > 1 && (
                                    <span className="text-[10px] font-bold text-[#d4b885] whitespace-nowrap">
                                      Era {KINGDOM_ERAS[reqEra].roman}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-[10.5px] leading-snug text-[#c6b79c]">
                                  {def.desc}
                                </p>
                              </div>
                            </div>

                            <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-1.5">
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] tabular-nums">
                                {Object.entries(def.cost).map(([k, v]) => {
                                  const ok = (hud.inventory[k] ?? 0) >= v;
                                  return (
                                    <span
                                      key={k}
                                      onMouseEnter={() => setHoveredTooltip({ itemId: k, count: v })}
                                      onMouseLeave={() => setHoveredTooltip(null)}
                                      className={`flex items-center gap-0.5 font-bold ${
                                        ok ? 'text-[#9bd97e]' : 'text-[#ff9b85]'
                                      }`}
                                    >
                                      <ItemIcon itemId={k} size={14} />
                                      {v}
                                    </span>
                                  );
                                })}
                              </div>
                              <button
                                type="button"
                                disabled={!affordable}
                                onClick={() => {
                                  onSelectBlueprint(kind);
                                  handleSafeClose();
                                }}
                                className={`px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap ${
                                  affordable
                                    ? 'border border-[#f1ca74] bg-[#a86f23] text-[#181005] hover:brightness-110 cursor-pointer'
                                    : 'border border-[#3a332a] bg-[#29231d] text-[#857a6b] cursor-not-allowed'
                                }`}
                              >
                                {eraLocked ? `Era ${KINGDOM_ERAS[reqEra].roman}` : 'Construir'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Authentic Floating Minecraft Tooltip (hidden while dragging a held item) */}
      {!held && hoveredTooltip && (
        <ItemTooltip
          itemId={hoveredTooltip.itemId}
          count={hoveredTooltip.count}
          x={pointerPos.x}
          y={pointerPos.y}
          recipeMeta={hoveredTooltip.recipeMeta}
        />
      )}

      {/* Authentic Floating Cursor Stack (follows pointer during click-move OR drag-and-drop!) */}
      {held && (
        <div
          data-testid="floating-held-item"
          className="pointer-events-none fixed z-[70] flex items-center justify-center"
          style={{
            left: `${pointerPos.x}px`,
            top: `${pointerPos.y}px`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="relative drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]">
            <ItemIcon itemId={held.itemId} size={32} />
            {held.count > 1 && (
              <span
                className="absolute -right-1 -bottom-0.5 text-[11px] font-extrabold text-white leading-none tabular-nums"
                style={{ textShadow: '1px 1px 0 #12100e, -1px 0 0 #12100e' }}
              >
                {held.count}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
