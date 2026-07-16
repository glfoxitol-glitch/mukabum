export interface CharacterEquipment {
  body: string;
  helm?: string;
  armor?: string;
  pants?: string;
  gloves?: string;
  boots?: string;
}

const CLASS_TO_SUFFIX: Record<number, string> = {
  0: '01', 16: '01', 32: '01',
  1: '02', 17: '02', 33: '02',
  2: '03', 18: '03', 34: '03',
  3: '04', 19: '04', 35: '04', 50: '04',
  4: '05', 20: '05', 36: '05', 64: '05', 66: '05',
  5: '06', 21: '06', 37: '06', 82: '06',
  6: '07', 22: '07', 38: '07', 96: '07', 98: '07',
  163: '01', 227: '02',
};

export const CLASS_NAMES_FULL: Record<number, string> = {
  0: 'Dark Wizard', 16: 'Soul Master', 32: 'Grand Master',
  1: 'Dark Knight', 17: 'Blade Knight', 33: 'Blade Master',
  2: 'Fairy Elf', 18: 'Muse Elf', 34: 'High Elf',
  3: 'Magic Gladiator', 19: 'Magic Gladiator', 35: 'Duel Master', 50: 'Duel Master',
  4: 'Dark Lord', 20: 'Dark Lord', 36: 'Lord Emperor', 64: 'Dark Lord', 66: 'Lord Emperor',
  5: 'Summoner', 21: 'Bloody Summoner', 37: 'Dimension Master', 82: 'Dimension Master',
  6: 'Rage Fighter', 22: 'Fist Master', 38: 'Fist Master', 96: 'Rage Fighter', 98: 'Fist Master',
  163: 'Grand Master', 227: 'Blade Master',
};

export const CLASS_ABBR: Record<number, string> = {
  0: 'DW', 16: 'SM', 32: 'GM',
  1: 'DK', 17: 'BK', 33: 'BM',
  2: 'ELF', 18: 'ME', 34: 'HE',
  3: 'MG', 19: 'MG', 35: 'DM', 50: 'DM',
  4: 'DL', 20: 'DL', 36: 'LE', 64: 'DL', 66: 'LE',
  5: 'SU', 21: 'BS', 37: 'DIM', 82: 'DIM',
  6: 'RF', 22: 'FM', 38: 'FM', 96: 'RF', 98: 'FM',
  163: 'GM', 227: 'BM',
};

function classSuffix(classCode: number): string {
  return CLASS_TO_SUFFIX[classCode] ?? '01';
}

export function classIdToAbbr(classCode: number): string {
  return CLASS_ABBR[classCode] ?? '???';
}

export function classIdToClassName(classCode: number): string {
  return CLASS_NAMES_FULL[classCode] ?? 'Aventureiro';
}

export function resolveClassEquipment(classCode: number): CharacterEquipment {
  const suffix = classSuffix(classCode);
  return {
    body:   '/data/Player/player.bmd',
    helm:   '/data/Player/HelmClass' + suffix + '.bmd',
    armor:  '/data/Player/ArmorClass' + suffix + '.bmd',
    pants:  '/data/Player/PantClass' + suffix + '.bmd',
    gloves: '/data/Player/GloveClass' + suffix + '.bmd',
    boots:  '/data/Player/BootClass' + suffix + '.bmd',
  };
}

export const ITEM_GROUP_TO_SLOT: Record<number, keyof CharacterEquipment> = {
  0: 'helm', 1: 'armor', 2: 'pants', 3: 'gloves', 4: 'boots',
};

export function resolveItemBmd(classCode: number, itemGroup: number, itemNumber: number): string {
  const equipment = resolveClassEquipment(classCode);
  const slot = ITEM_GROUP_TO_SLOT[itemGroup];
  return slot ? (equipment[slot] ?? equipment.body) : equipment.body;
}
