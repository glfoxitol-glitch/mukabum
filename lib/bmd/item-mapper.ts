// Mapeamento automático de itens do MU Online para BMDs 3D
// Usa a tabela mw_items do banco SQL para resolver caminhos de BMD

export interface BmdItem {
  section: number;
  index: number;
  name: string;
  slot: string;
  bmdPath: string | null;
}

// Cache de itens carregados do banco
let itemCache: Map<string, BmdItem> | null = null;

// Slots de equipamento (0-4) mapeiam para partes do corpo
// O resto (armas, asas, etc) fica em /data/Item/
const SLOT_TO_BMD_PREFIX: Record<string, string> = {
  '7': 'HelmMale',
  '8': 'ArmorMale',
  '9': 'PantMale',
  '10': 'GloveMale',
  '11': 'BootMale',
};

// Converte section (do inventário) para slot do mw_items
// Inventory byte1 >> 3 = section
// mw_items.section = section (0-15)
// mw_items.slot = tipo da peca

export function sectionToSlot(section: number): string {
  const map: Record<number, string> = {
    0: '0', 1: '0', 2: '0', 3: '20', 4: '21', 5: '22',
    6: '18', 7: '7', 8: '8', 9: '9', 10: '10', 11: '11',
    12: '6', 13: '5', 14: '2', 15: '1',
  };
  return map[section] ?? '';
}

// Constrói caminho BMD a partir de section + index
export function buildBmdPath(section: number, index: number): string {
  const prefix = SLOT_TO_BMD_PREFIX[String(section)];
  if (prefix) {
    // Parte de armadura: section 7-11
    const num = String(index + 1).padStart(2, '0');
    return '/data/Player/' + prefix + num + '.bmd';
  }
  // Item genérico (arma, asa, etc)
  const sectionStr = String(section).padStart(2, '0');
  const indexStr = String(index).padStart(3, '0');
  return '/data/Item/Item' + sectionStr + indexStr + '.bmd';
}

// Resolve item a partir do inventário (4 bytes por slot)
export function resolveInventoryItem(
  b0: number, b1: number, b2: number, b3: number
): { section: number; index: number; isEmpty: boolean; bmdPath: string | null } {
  if ((b3 === 0xFF && b2 === 0xFF) || (b0 === 0xFF && b1 === 0xFF)) {
    return { section: 0, index: 0, isEmpty: true, bmdPath: null };
  }
  const itemIndex = b0;
  const section = (b1 >> 3) & 0x0F;
  const bmdPath = buildBmdPath(section, itemIndex);
  return { section, index: itemIndex, isEmpty: false, bmdPath };
}

// Slots de equipamento no inventário (posição 0-11 no array de 4 bytes cada)
export const EQUIP_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

// Verifica se um arquivo BMD existe (fallback)
export function getFallbackBmd(slot: number, classCode: number): string | null {
  const suffix = String(Math.min(Math.max(classCode, 0), 7) + 1).padStart(2, '0');
  const classMap: Record<number, string> = {
    0: '/data/Player/HelmClass' + suffix + '.bmd',
    1: '/data/Player/ArmorClass' + suffix + '.bmd',
    2: '/data/Player/PantClass' + suffix + '.bmd',
    3: '/data/Player/GloveClass' + suffix + '.bmd',
    4: '/data/Player/BootClass' + suffix + '.bmd',
  };
  return classMap[slot] ?? null;
}
