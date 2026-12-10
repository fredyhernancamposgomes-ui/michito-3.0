import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptySlots,
  interactLeftClickSlot,
  interactRightClickSlot,
  interactShiftClickSlot,
  refillHotbarSlot,
  returnHeldToSlots,
  slotsToInventoryRecord,
  swapWithHotbarSlot,
  syncSlotsWithInventory,
} from './slotInventory';

test('36-slot inventory syncs seamlessly with inventory record and preserves user arrangement', () => {
  let slots = syncSlotsWithInventory(createEmptySlots(), { madera: 4, fibra: 4, pan: 3 });
  assert.deepEqual(slotsToInventoryRecord(slots), { madera: 4, fibra: 4, pan: 3 });

  // Move pan from slot 2 to hotbar slot 8 (index 8)
  const panIdx = slots.findIndex((s) => s?.itemId === 'pan');
  assert.ok(panIdx >= 0);
  slots = swapWithHotbarSlot(slots, panIdx, 8);
  assert.equal(slots[8]?.itemId, 'pan');

  // External gather adds 3 more madera and 2 piedra -> slot 8 stays pan!
  slots = syncSlotsWithInventory(slots, { madera: 7, fibra: 4, pan: 3, piedra: 2 });
  assert.equal(slots[8]?.itemId, 'pan');
  assert.equal(slots[8]?.count, 3);
  assert.deepEqual(slotsToInventoryRecord(slots), { madera: 7, fibra: 4, pan: 3, piedra: 2 });
});

test('Left-click picks up, merges, and swaps stacks; Right-click splits half and drops 1', () => {
  let slots = createEmptySlots();
  slots[0] = { itemId: 'madera', count: 5 };
  slots[1] = { itemId: 'piedra', count: 3 };

  // Right-click with empty hand takes half (ceil(5/2) = 3), leaves 2
  let res = interactRightClickSlot(slots, 0, null);
  assert.equal(res.held?.itemId, 'madera');
  assert.equal(res.held?.count, 3);
  assert.equal(res.slots[0]?.count, 2);

  // Right-click on empty slot 2 drops 1 madera
  res = interactRightClickSlot(res.slots, 2, res.held);
  assert.equal(res.slots[2]?.itemId, 'madera');
  assert.equal(res.slots[2]?.count, 1);
  assert.equal(res.held?.count, 2);

  // Left-click on different item (slot 1 piedra) swaps them cleanly
  res = interactLeftClickSlot(res.slots, 1, res.held);
  assert.equal(res.slots[1]?.itemId, 'madera');
  assert.equal(res.slots[1]?.count, 2);
  assert.equal(res.held?.itemId, 'piedra');
  assert.equal(res.held?.count, 3);

  // Return held to slots preserves total counts with zero loss
  const finalSlots = returnHeldToSlots(res.slots, res.held);
  assert.deepEqual(slotsToInventoryRecord(finalSlots), { madera: 5, piedra: 3 });
});

test('Shift-click moves stacks between Hotbar (0..8) and Backpack (9..35) and auto-refills depleted hotbar', () => {
  let slots = createEmptySlots();
  slots[0] = { itemId: 'pan', count: 2 };
  slots[10] = { itemId: 'pan', count: 5 };

  // Shift-click hotbar slot 0 merges into backpack slot 10 -> 7 pan in backpack, hotbar 0 empty
  slots = interactShiftClickSlot(slots, 0);
  assert.equal(slots[0], null);
  assert.equal(slots[10]?.itemId, 'pan');
  assert.equal(slots[10]?.count, 7);

  // Shift-click backpack slot 10 moves back to hotbar slot 0
  slots = interactShiftClickSlot(slots, 10);
  assert.equal(slots[0]?.itemId, 'pan');
  assert.equal(slots[0]?.count, 7);
  assert.equal(slots[10], null);

  // Refill hotbar slot when depleted from a backup stack in backpack
  slots[0] = null;
  slots[15] = { itemId: 'pan', count: 4 };
  slots = refillHotbarSlot(slots, 0, 'pan');
  assert.equal(slots[0]?.itemId, 'pan');
  assert.equal(slots[0]?.count, 4);
  assert.equal(slots[15], null);
});
