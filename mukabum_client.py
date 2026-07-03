"""
MuKaBum Client Module
Cobertura dos arquivos editaveis do CLIENT:
- Data/Local/Por/NpcName.txt (nomes dos NPCs em portugues)
- Data/Local/ItemTRSData.txt (dados de transformacao de itens)
- Data/ChatBlocked.txt (palavras bloqueadas no chat)
- Data/InGameShopScript/512.2011.006/*.txt (shop script)
- Data/Lua/Windows/*.lua (janelas UI Lua)
- Data/Lua/daily_rewards.lua, player_hud_example.lua
- Data/Local/Por/config.ini
- BMD/NpcName.txt (nomes dos NPCs no servidor)
"""
import re
import os
import shutil
from datetime import datetime

CLIENT = r'C:\takumi\CLIENT'
BASE_DATA = rf'{CLIENT}\Data'
BMD = r'C:\takumi\MU_SERVER\Data\BMD'
SHOP_SCRIPT = rf'{BASE_DATA}\InGameShopScript\512.2011.006'

def _backup(path):
    bak = path + f'.bak_{datetime.now().strftime("%Y%m%d_%H%M%S")}'
    shutil.copy2(path, bak)
    return bak

def _read(path):
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        return f.read()

def _write(path, content):
    bak = _backup(path)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
    return bak


# ===== NPCNAME.TXT (CLIENT) =====

def get_npc_names_client(lang='Por'):
    path = rf'{BASE_DATA}\Local\{lang}\NpcName.txt'
    npcs = {}
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//'):
                continue
            name_match = re.search(r'"([^"]+)"', s)
            if name_match:
                parts = s[:name_match.start()].strip().split()
                if parts and parts[0].isdigit():
                    npcs[parts[0]] = name_match.group(1)
    return npcs

def get_npc_name_client(npc_index, lang='Por'):
    npcs = get_npc_names_client(lang)
    return npcs.get(str(npc_index), f'NPC {npc_index} nao encontrado')

def set_npc_name_client(npc_index, new_name, lang='Por'):
    path = rf'{BASE_DATA}\Local\{lang}\NpcName.txt'
    content = _read(path)
    pattern = rf'^({re.escape(str(npc_index))}\s+\d+\s+)"[^"]*"'
    new = re.sub(pattern, rf'\g<1>"{new_name}"', content, flags=re.MULTILINE)
    if new == content:
        return f'NPC {npc_index} nao encontrado'
    _write(path, new)
    return f'NPC {npc_index}: nome = "{new_name}"'


# ===== NPCNAME.TXT (BMD/SERVIDOR) =====

def get_npc_names_server():
    path = rf'{BMD}\NpcName.txt'
    npcs = {}
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//') or s.lower() == 'end':
                continue
            name_match = re.search(r'"([^"]+)"', s)
            if name_match:
                parts = s[:name_match.start()].strip().split()
                if parts and parts[0].isdigit():
                    npcs[parts[0]] = name_match.group(1)
    return npcs

def get_npc_name_server(npc_index):
    npcs = get_npc_names_server()
    return npcs.get(str(npc_index), f'NPC {npc_index} nao encontrado no servidor')


# ===== CHAT BLOCKED =====

def get_chat_blocked():
    path = rf'{BASE_DATA}\ChatBlocked.txt'
    words = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if s and not s.startswith('//'):
                words.append(s)
    return words

def add_chat_blocked(word):
    path = rf'{BASE_DATA}\ChatBlocked.txt'
    words = get_chat_blocked()
    if word.lower() in [w.lower() for w in words]:
        return f'Palavra "{word}" ja esta bloqueada'
    bak = _backup(path)
    with open(path, 'a', encoding='utf-8') as f:
        f.write(f'\n{word}')
    return f'Palavra "{word}" adicionada ao ChatBlocked.txt'

def remove_chat_blocked(word):
    path = rf'{BASE_DATA}\ChatBlocked.txt'
    content = _read(path)
    new = re.sub(rf'^{re.escape(word)}\s*$', '', content, flags=re.MULTILINE | re.IGNORECASE)
    if new == content:
        return f'Palavra "{word}" nao encontrada'
    _write(path, new)
    return f'Palavra "{word}" removida do ChatBlocked.txt'


# ===== INGAMESHOP SCRIPT =====

def get_ibs_categories():
    path = rf'{SHOP_SCRIPT}\IBSCategory.txt'
    cats = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//'):
                continue
            parts = s.split('@')
            if len(parts) >= 2:
                cats.append({'id': parts[0], 'name': parts[1]})
    return cats

def get_ibs_products():
    path = rf'{SHOP_SCRIPT}\IBSProduct.txt'
    products = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//'):
                continue
            parts = s.split('@')
            if len(parts) >= 6:
                products.append({
                    'category_id': parts[0],
                    'name': parts[1].strip(),
                    'duration': parts[2],
                    'price': parts[5] if len(parts) > 5 else '0',
                    'product_id': parts[6] if len(parts) > 6 else '0',
                })
    return products

def get_ibs_packages():
    path = rf'{SHOP_SCRIPT}\IBSPackage.txt'
    return _read(path)

def get_ibs_product_by_name(name):
    return [p for p in get_ibs_products() if name.lower() in p['name'].lower()]

def set_ibs_product_price(product_id, new_price):
    path = rf'{SHOP_SCRIPT}\IBSProduct.txt'
    content = _read(path)
    lines = content.split('\n')
    changed = 0
    new_lines = []
    for line in lines:
        if f'@{product_id}@' in line:
            parts = line.split('@')
            if len(parts) >= 6:
                parts[5] = str(new_price)
                line = '@'.join(parts)
                changed += 1
        new_lines.append(line)
    if changed:
        _write(path, '\n'.join(new_lines))
        return f'Produto {product_id}: preco = {new_price} no IBSProduct.txt'
    return f'Produto {product_id} nao encontrado'


# ===== LUA WINDOWS (UI) =====

def list_lua_windows():
    win_dir = rf'{BASE_DATA}\Lua\Windows'
    return [f for f in os.listdir(win_dir) if f.endswith('.lua')]

def get_lua_window(filename):
    win_dir = rf'{BASE_DATA}\Lua\Windows'
    path = os.path.join(win_dir, filename)
    if not os.path.exists(path):
        available = list_lua_windows()
        return f'Arquivo {filename} nao encontrado. Disponiveis: {available}'
    return _read(path)

def get_lua_client(filename):
    lua_dir = rf'{BASE_DATA}\Lua'
    files = {
        'daily_rewards': 'daily_rewards.lua',
        'player_hud': 'player_hud_example.lua',
        'admin': rf'Windows\admin_make_panel.lua',
        'eventos': rf'Windows\eventos.lua',
        'invasion': rf'Windows\invasion.lua',
        'ranking': rf'Windows\rankings.lua',
        'resets': rf'Windows\resets.lua',
        'season_pass': rf'Windows\season_pass.lua',
        'skin': rf'Windows\skin.lua',
        'quests': rf'Windows\quests.lua',
        'move': rf'Windows\htmlui_windows_move.lua',
        'market': rf'Windows\htmlui_market.lua',
    }
    rel = files.get(filename, filename)
    path = os.path.join(lua_dir, rel)
    if not os.path.exists(path):
        return f'Arquivo {filename} nao encontrado'
    return _read(path)


# ===== ITEM TRS DATA =====

def get_item_trs_data():
    path = rf'{BASE_DATA}\Local\ItemTRSData.txt'
    items = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//'):
                continue
            parts = s.split()
            if len(parts) >= 4 and parts[0].isdigit():
                items.append({
                    'index': parts[0],
                    'scale_min': parts[1],
                    'scale_max': parts[2],
                    'rot_x': parts[3],
                    'rot_y': parts[4] if len(parts) > 4 else '0',
                })
    return items


# ===== BMD ITEM.TXT (editavel) =====

def get_bmd_items():
    path = rf'{BMD}\Item.txt'
    items = []
    section = None
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if s.isdigit():
                section = int(s)
                continue
            if not s or s.startswith('//') or s.lower() == 'end':
                continue
            name_match = re.search(r'"([^"]+)"', s)
            if name_match and section is not None:
                before = s[:name_match.start()].strip().split()
                after = s[name_match.end():].strip().split()
                if before:
                    items.append({
                        'section': section,
                        'index': before[0],
                        'name': name_match.group(1),
                        'level': after[1] if len(after) > 1 else '0',
                        'dmg_min': after[3] if len(after) > 3 else '0',
                        'dmg_max': after[4] if len(after) > 4 else '0',
                    })
    return items

def get_bmd_item_by_name(name):
    return [i for i in get_bmd_items() if name.lower() in i['name'].lower()]


# ===== RELATORIO =====

def relatorio_client():
    npcs_client = get_npc_names_client()
    npcs_server = get_npc_names_server()
    blocked = get_chat_blocked()
    cats = get_ibs_categories()
    products = get_ibs_products()
    lua_wins = list_lua_windows()
    bmd_items = get_bmd_items()

    return {
        'npcs_client': len(npcs_client),
        'npcs_server': len(npcs_server),
        'chat_blocked': len(blocked),
        'ibs_categorias': len(cats),
        'ibs_produtos': len(products),
        'lua_windows': len(lua_wins),
        'bmd_items': len(bmd_items),
        'lua_windows_lista': lua_wins,
        'ibs_categorias_lista': [c['name'] for c in cats],
    }


if __name__ == '__main__':
    import json
    print('=== MuKaBum Client Module ===')
    print(json.dumps(relatorio_client(), indent=2, ensure_ascii=False))
