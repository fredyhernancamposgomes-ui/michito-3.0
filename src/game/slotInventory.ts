import { getItemDef } from './gameData';

export const HOTBAR_SIZE = 9;
export const BACKPACK_SIZE = 27;
export const TOTAL_SLOTS = HOTBAR_SIZE + BACKPACK_SIZE; // 36

export interface SlotItem {
  itemId: string;
  count: number;
}

export type InventorySlot = SlotItem | null;

export function getMaxStackSize(itemId: string): number {
  const def = getItemDef(itemId);
  if (!def) return 64;
  if (def.type === 'tool' || def.type === 'weapon' || def.type === 'armor') {
    return 1;
  }
  return 64;
}

export function createEmptySlots(): InventorySlot[] {
  return Array.from({ length: TOTAL_SLOTS }, () => null);
}

export function cloneSlots(slots: readonly InventorySlot[]): InventorySlot[] {
  const out = createEmptySlots();
  for (let i = 0; i < TOTAL_SLOTS; i++) {
    const s = slots[i];
    out[i] = s && s.count > 0 ? { itemId: s.itemId, count: s.count } : null;
  }
  return out;
}

export function slotsToInventoryRecord(slots: readonly InventorySlot[]): Record<string, number> {
  const record: Record<string, number> = {};
  for (const s of slots) {
    if (!s || s.count <= 0) continue;
    record[s.itemId] = (record[s.itemId] ?? 0) + s.count;
  }
  return record;
}

/**
 * Insert `amount` of `itemId` into a cloned slot array:
 * 1) Merge into existing partial stacks of `itemId` (hotbar first, then backpack).
 * 2) Fill empty slots in hotbar (0..8), then backpack (9..35).
 */
export function addItemToSlots(
  slots: InventorySlot[],
  itemId: string,
  amount: number,
  preferBackpackOnly = false
): number {
  let remaining = Math.max(0, Math.floor(amount));
  if (remaining <= 0) return 0;
  const maxStack = getMaxStackSize(itemId);
  const startIdx = preferBackpackOnly ? HOTBAR_SIZE : 0;

  // 1. Merge into existing stacks
  if (maxStack > 1) {
    for (let i = startIdx; i < TOTAL_SLOTS && remaining > 0; i++) {
      const s = slots[i];
      if (s && s.itemId === itemId && s.count < maxStack) {
        const add = Math.min(remaining, maxStack - s.count);
        s.count += add;
        remaining -= add;
      }
    }
  }

  // 2. Fill empty slots
  for (let i = startIdx; i < TOTAL_SLOTS && remaining > 0; i++) {
    if (slots[i] === null) {
      const add = Math.min(remaining, maxStack);
      slots[i] = { itemId, count: add };
      remaining -= add;
    }
  }

  // Fallback: if preferBackpackOnly overflowed, try hotbar too
  if (remaining > 0 && preferBackpackOnly) {
    for (let i = 0; i < HOTBAR_SIZE && remaining > 0; i++) {
      const s = slots[i];
      if (s && s.itemId === itemId && s.count < maxStack) {
        const add = Math.min(remaining, maxStack - s.count);
        s.count += add;
        remaining -= add;
      }
    }
    for (let i = 0; i < HOTBAR_SIZE && remaining > 0; i++) {
      if (slots[i] === null) {
        const add = Math.min(remaining, maxStack);
        slots[i] = { itemId, count: add };
        remaining -= add;
      }
    }
  }

  return remaining;
}

/**
 * Synchronizes a 36-slot Minecraft layout with an authoritative `Record<string, number>` inventory.
 * Preserves all player-arranged slot positions, deducts spent counts cleanly, and places newly
 * acquired items into matching stacks or first available hotbar/backpack slots.
 */
export function syncSlotsWithInventory(
  prevSlots: readonly InventorySlot[],
  inventory: Record<string, number>,
  preferredDepleteSlot?: number
): InventorySlot[] {
  const next = cloneSlots(prevSlots);
  const currentCounts = slotsToInventoryRecord(next);

  const allIds = new Set<string>([
    ...Object.keys(currentCounts),
    ...Object.keys(inventory),
  ]);

  // First handle removals so freed slots can receive newly crafted/picked-up items
  for (const itemId of allIds) {
    const have = currentCounts[itemId] ?? 0;
    const target = Math.max(0, Math.floor(inventory[itemId] ?? 0));
    if (target >= have) continue;

    let toRemove = have - target;

    // If a specific slot was actively used (e.g. eating food or placing a block from hotbar),
    // consume from that slot first!
    if (
      preferredDepleteSlot !== undefined &&
      preferredDepleteSlot >= 0 &&
      preferredDepleteSlot < TOTAL_SLOTS
    ) {
      const pref = next[preferredDepleteSlot];
      if (pref && pref.itemId === itemId) {
        const take = Math.min(toRemove, pref.count);
        pref.count -= take;
        toRemove -= take;
        if (pref.count <= 0) next[preferredDepleteSlot] = null;
      }
    }

    // Then deplete from backpack (35 down to 9) before touching hotbar (8 down to 0)
    for (let i = TOTAL_SLOTS - 1; i >= 0 && toRemove > 0; i--) {
      const s = next[i];
      if (!s || s.itemId !== itemId) continue;
      const take = Math.min(toRemove, s.count);
      s.count -= take;
      toRemove -= take;
      if (s.count <= 0) next[i] = null;
    }
  }

  // Next handle additions (prefer hotbar for newly obtained tools/workstations/items like Minecraft)
  for (const itemId of allIds) {
    const have = currentCounts[itemId] ?? 0;
    const target = Math.max(0, Math.floor(inventory[itemId] ?? 0));
    if (target <= have) continue;
    addItemToSlots(next, itemId, target - have, false);
  }

  return next;
}

/**
 * Auto-refills a depleted hotbar slot from the first matching stack in the backpack (9..35).
 */
export function refillHotbarSlot(
  prevSlots: readonly InventorySlot[],
  hotbarIndex: number,
  depletedItemId: string
): InventorySlot[] {
  if (hotbarIndex < 0 || hotbarIndex >= HOTBAR_SIZE || !depletedItemId) {
    return cloneSlots(prevSlots);
  }
  const next = cloneSlots(prevSlots);
  if (next[hotbarIndex] !== null) return next;

  for (let i = HOTBAR_SIZE; i < TOTAL_SLOTS; i++) {
    const s = next[i];
    if (s && s.itemId === depletedItemId && s.count > 0) {
      next[hotbarIndex] = s;
      next[i] = null;
      break;
    }
  }
  return next;
}

export interface SlotInteractionResult {
  slots: InventorySlot[];
  held: SlotItem | null;
}

/**
 * Classic Minecraft Left-Click on a slot (0..35):
 * - Empty hand + filled slot: pick up entire stack.
 * - Held stack + empty slot: drop stack (up to maxStack).
 * - Held stack + same item: merge up to maxStack (remainder stays held).
 * - Held stack + different item: swap held & slot.
 */
export function interactLeftClickSlot(
  prevSlots: readonly InventorySlot[],
  slotIndex: number,
  prevHeld: SlotItem | null
): SlotInteractionResult {
  const slots = cloneSlots(prevSlots);
  if (slotIndex < 0 || slotIndex >= TOTAL_SLOTS) {
    return { slots, held: prevHeld ? { ...prevHeld } : null };
  }

  const slot = slots[slotIndex];
  const held = prevHeld && prevHeld.count > 0 ? { ...prevHeld } : null;

  if (!held) {
    if (!slot) return { slots, held: null };
    slots[slotIndex] = null;
    return { slots, held: { ...slot } };
  }

  const maxStack = getMaxStackSize(held.itemId);

  if (!slot) {
    const place = Math.min(held.count, maxStack);
    slots[slotIndex] = { itemId: held.itemId, count: place };
    const rem = held.count - place;
    return { slots, held: rem > 0 ? { itemId: held.itemId, count: rem } : null };
  }

  if (slot.itemId === held.itemId && maxStack > 1) {
    const space = maxStack - slot.count;
    if (space > 0) {
      const add = Math.min(space, held.count);
      slot.count += add;
      const rem = held.count - add;
      return { slots, held: rem > 0 ? { itemId: held.itemId, count: rem } : null };
    }
    return { slots, held };
  }

  // Different item -> swap!
  slots[slotIndex] = { ...held };
  return { slots, held: { ...slot } };
}

/**
 * Classic Minecraft Right-Click on a slot (0..35):
 * - Empty hand + filled slot: pick up HALF (ceil) of stack.
 * - Held stack + empty slot: place 1 item.
 * - Held stack + same item (< maxStack): place 1 item.
 * - Held stack + different item: swap held & slot.
 */
export function interactRightClickSlot(
  prevSlots: readonly InventorySlot[],
  slotIndex: number,
  prevHeld: SlotItem | null
): SlotInteractionResult {
  const slots = cloneSlots(prevSlots);
  if (slotIndex < 0 || slotIndex >= TOTAL_SLOTS) {
    return { slots, held: prevHeld ? { ...prevHeld } : null };
  }

  const slot = slots[slotIndex];
  const held = prevHeld && prevHeld.count > 0 ? { ...prevHeld } : null;

  if (!held) {
    if (!slot) return { slots, held: null };
    const take = Math.ceil(slot.count / 2);
    const keep = slot.count - take;
    slots[slotIndex] = keep > 0 ? { itemId: slot.itemId, count: keep } : null;
    return { slots, held: { itemId: slot.itemId, count: take } };
  }

  const maxStack = getMaxStackSize(held.itemId);

  if (!slot) {
    slots[slotIndex] = { itemId: held.itemId, count: 1 };
    const rem = held.count - 1;
    return { slots, held: rem > 0 ? { itemId: held.itemId, count: rem } : null };
  }

  if (slot.itemId === held.itemId) {
    if (slot.count < maxStack) {
      slot.count += 1;
      const rem = held.count - 1;
      return { slots, held: rem > 0 ? { itemId: held.itemId, count: rem } : null };
    }
    return { slots, held };
  }

  // Different item -> swap!
  slots[slotIndex] = { ...held };
  return { slots, held: { ...slot } };
}

/**
 * Classic Minecraft Shift + Click on a slot (0..35):
 * Moves entire stack cleanly between Hotbar (0..8) and Backpack (9..35).
 */
export function interactShiftClickSlot(
  prevSlots: readonly InventorySlot[],
  slotIndex: number
): InventorySlot[] {
  const slots = cloneSlots(prevSlots);
  if (slotIndex < 0 || slotIndex >= TOTAL_SLOTS) return slots;
  const source = slots[slotIndex];
  if (!source || source.count <= 0) return slots;

  const fromHotbar = slotIndex < HOTBAR_SIZE;
  const rangeStart = fromHotbar ? HOTBAR_SIZE : 0;
  const rangeEnd = fromHotbar ? TOTAL_SLOTS : HOTBAR_SIZE;
  const maxStack = getMaxStackSize(source.itemId);

  let remaining = source.count;

  // 1. Merge into matching stacks in destination range
  if (maxStack > 1) {
    for (let i = rangeStart; i < rangeEnd && remaining > 0; i++) {
      const target = slots[i];
      if (target && target.itemId === source.itemId && target.count < maxStack) {
        const add = Math.min(remaining, maxStack - target.count);
        target.count += add;
        remaining -= add;
      }
    }
  }

  // 2. Move into empty slots in destination range
  for (let i = rangeStart; i < rangeEnd && remaining > 0; i++) {
    if (slots[i] === null) {
      const add = Math.min(remaining, maxStack);
      slots[i] = { itemId: source.itemId, count: add };
      remaining -= add;
    }
  }

  slots[slotIndex] = remaining > 0 ? { itemId: source.itemId, count: remaining } : null;
  return slots;
}

/**
 * Classic Minecraft Hotbar Number-Key Swap (pressing 1-9 while hovering any slot).
 */
export function swapWithHotbarSlot(
  prevSlots: readonly InventorySlot[],
  slotIndex: number,
  hotbarIndex: number
): InventorySlot[] {
  const slots = cloneSlots(prevSlots);
  if (
    slotIndex < 0 ||
    slotIndex >= TOTAL_SLOTS ||
    hotbarIndex < 0 ||
    hotbarIndex >= HOTBAR_SIZE ||
    slotIndex === hotbarIndex
  ) {
    return slots;
  }
  const tmp = slots[slotIndex];
  slots[slotIndex] = slots[hotbarIndex];
  slots[hotbarIndex] = tmp;
  return slots;
}

/**
 * Safely returns a floating cursor stack back into the 36 slots (e.g. on modal close).
 */
export function returnHeldToSlots(
  prevSlots: readonly InventorySlot[],
  held: SlotItem | null
): InventorySlot[] {
  const slots = cloneSlots(prevSlots);
  if (!held || held.count <= 0) return slots;
  addItemToSlots(slots, held.itemId, held.count, false);
  return slots;
}
