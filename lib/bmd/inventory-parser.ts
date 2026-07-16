export interface EquippedItem {
  slot: number;
  itemIndex: number;
  isEmpty: boolean;
  model?: string;
  name?: string;
}

export const SLOT_TO_SECTION: Record<number, number> = {
  0: 7, 1: 8, 2: 9, 3: 10, 4: 11, 5: 0, 6: 6, 7: 12, 8: 13,
};

export const SLOT_NAMES: Record<number, string> = {
  0: 'helm', 1: 'armor', 2: 'pants', 3: 'gloves', 4: 'boots',
  5: 'weapon_right', 6: 'weapon_left', 7: 'wing', 8: 'pet',
};

export function parseInventory(inventoryHex: string): EquippedItem[] {
  const items: EquippedItem[] = [];
  for (let slot = 0; slot < 9; slot++) {
    const offset = slot * 8;
    const b0 = parseInt(inventoryHex.slice(offset, offset + 2), 16);
    const b2 = parseInt(inventoryHex.slice(offset + 4, offset + 6), 16);
    const b3 = parseInt(inventoryHex.slice(offset + 6, offset + 8), 16);
    if (isNaN(b0) || b0 === 0xFF || (b3 === 0xFF && b2 === 0xFF)) {
      items.push({ slot, itemIndex: 0, isEmpty: true });
      continue;
    }
    items.push({ slot, itemIndex: b0, isEmpty: false });
  }
  return items;
}
