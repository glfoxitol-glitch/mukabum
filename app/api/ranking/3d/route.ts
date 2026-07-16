import { NextResponse } from 'next/server';
import sql from 'mssql';
import fs from 'fs';
import path from 'path';

export const revalidate = 30;

export type Ranking3DPlayer = {
  name: string;
  class: number;
  resets: number;
  level: number;
  master_level: number;
  guild: string | null;
  inventoryHex: string | null;
  extInventory: number;
  equipment: {
    body: string;
    helm?: string;
    armor?: string;
    pants?: string;
    gloves?: string;
    boots?: string;
    weapon?: string;
    shield?: string;
    wing?: string;
  };
};

// Slot fisico (posicao no inventory) -> section esperada
const SLOT_TO_SECTION: Record<number, number> = {
  0: 7, 1: 8, 2: 9, 3: 10, 4: 11, 5: 0, 6: 6, 7: 12,
};

const SLOT_TO_EQUIP: Record<number, string> = {
  0: 'helm', 1: 'armor', 2: 'pants', 3: 'gloves', 4: 'boots',
  5: 'weapon', 6: 'shield', 7: 'wing',
};

// Armor slots (0-4) usam /data/Player/, os demais usam /data/Item/
const SLOT_IS_ARMOR = [true, true, true, true, true, false, false, false];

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

let sectionMap: Record<number, Record<number, { name: string; model: string }>> | null = null;
function getSectionMap() {
  if (!sectionMap) {
    const p = path.join(process.cwd(), 'lib/bmd/item_section_map.json');
    sectionMap = JSON.parse(fs.readFileSync(p, 'utf8'));
  }
  return sectionMap!;
}

function resolveEquipment(inventoryHex: string | null, classCode: number) {
  const suffix = CLASS_TO_SUFFIX[classCode] ?? '01';
  const equip: { body: string; helm?: string; armor?: string; pants?: string; gloves?: string; boots?: string; weapon?: string; shield?: string; wing?: string } = {
    body: '/data/Player/player.bmd',
    helm:   '/data/Player/HelmClass' + suffix + '.bmd',
    armor:  '/data/Player/ArmorClass' + suffix + '.bmd',
    pants:  '/data/Player/PantClass' + suffix + '.bmd',
    gloves: '/data/Player/GloveClass' + suffix + '.bmd',
    boots:  '/data/Player/BootClass' + suffix + '.bmd',
  };

  if (!inventoryHex) return equip;

  const map = getSectionMap();

  // Inventory: primeiros 8 slots, 4 bytes (8 hex chars) cada
  for (let slot = 0; slot < 8; slot++) {
    const offset = slot * 8;
    if (offset + 8 > inventoryHex.length) break;
    
    const slice = inventoryHex.slice(offset, offset + 8);
    if (slice.length < 8) break;
    
    const b0 = parseInt(slice.slice(0, 2), 16); // itemIndex
    const b1 = parseInt(slice.slice(2, 4), 16); // section
    
    // Vazio
    if (b0 === 0xFF || b1 === 0xFF) continue;
    
    const equipKey = SLOT_TO_EQUIP[slot];
    if (!equipKey) continue;
    
    const section = b1;        // b1 inteiro = section
    const itemIdx = b0;        // b0 = index do item
    
    // 1) Tenta achar pelo section real do item (b1)
    if (map[section]?.[itemIdx]?.model) {
      const model = map[section][itemIdx].model;
      equip[equipKey] = SLOT_IS_ARMOR[slot]
        ? '/data/Player/' + model + '.bmd'
        : '/data/Item/' + model + '.bmd';
      continue;
    }
    
    // 2) Fallback: section esperada do slot
    const expectedSection = SLOT_TO_SECTION[slot];
    if (expectedSection !== undefined && map[expectedSection]?.[itemIdx]?.model) {
      const model = map[expectedSection][itemIdx].model;
      equip[equipKey] = SLOT_IS_ARMOR[slot]
        ? '/data/Player/' + model + '.bmd'
        : '/data/Item/' + model + '.bmd';
    }
    // 3) Se nao achou, mantem default da classe
  }

  return equip;
}

const config: sql.config = {
  server: process.env.RANKING3D_DB_SERVER || '151.242.25.230',
  port: Number(process.env.RANKING3D_DB_PORT) || 1433,
  database: process.env.RANKING3D_DB_DATABASE || 'MuOnline',
  user: process.env.RANKING3D_DB_USER || 'sa',
  password: process.env.RANKING3D_DB_PASSWORD || 'Jl130400!',
  options: {
    encrypt: process.env.RANKING3D_DB_ENCRYPT === 'true',
    trustServerCertificate: true,
  },
  connectionTimeout: 5000,
  requestTimeout: 10000,
};

let poolPromise: Promise<sql.ConnectionPool> | null = null;
function getRanking3DPool() {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(config).connect().catch((err) => {
      poolPromise = null;
      throw err;
    });
  }
  return poolPromise;
}

const FALLBACK_PLAYERS: Ranking3DPlayer[] = [];

export async function GET() {
  try {
    const pool = await getRanking3DPool();
    const result = await pool.request().query(`
      SELECT TOP 20 c.Name, c.Class, c.ResetCount, c.cLevel, c.MasterResetCount, gm.G_Name AS Guild,
      CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(c.Inventory, 1, 64)), 2) as InventoryHex
      FROM Character c
      LEFT JOIN GuildMember gm ON gm.Name = c.Name
      ORDER BY c.ResetCount DESC
    `);
    const players: Ranking3DPlayer[] = result.recordset.map((r: any) => ({
      name: r.Name,
      class: r.Class ?? 0,
      resets: r.ResetCount ?? 0,
      level: r.cLevel ?? 0,
      master_level: r.MasterResetCount ?? 0,
      guild: r.Guild ?? null,
      inventoryHex: r.InventoryHex ?? null,
      extInventory: r.ExtInventory ?? 0,
      equipment: resolveEquipment(r.InventoryHex ?? null, r.Class ?? 0),
    }));
    return NextResponse.json({ players });
  } catch (err) {
    console.warn('[api/ranking/3d] erro —', (err as Error).message);
    return NextResponse.json({ players: FALLBACK_PLAYERS });
  }
}
