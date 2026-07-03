"""
MuKaBum Server Module 2
Modulos para arquivos restantes do MU_SERVER:
- Move.txt / Gate.txt (teleportes e portais)
- ItemDrop.txt (drops de itens)
- GameMaster.txt e GameMasterLevel.lua (GMs)
- MixSuccessRate.txt (taxa de mix)
- Notice.txt (aviso do servidor)
- CustomStartItem.txt (itens iniciais)
- CustomMonster.txt (monstros de invasao)
- MonsterSetBase (spawns por mapa)
- Shop/*.txt (lojas dos NPCs)
- Util/*.txt (tabelas de exp, reset, filtros)
"""
import re
import os
import shutil
from datetime import datetime

BASE = r'C:\takumi\MU_SERVER\Data'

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


# ===== NOTICE.TXT =====

def get_notice():
    path = rf'{BASE}\Util\Notice.txt'
    return _read(path)

def set_notice(text):
    path = rf'{BASE}\Util\Notice.txt'
    bak = _write(path, text)
    return f'Notice atualizado! Backup: {os.path.basename(bak)}\nReload: Reload Util'


# ===== GAMEMASTER.TXT =====

def get_game_masters():
    """Retorna lista de GMs do GameMaster.txt com account, name e level"""
    path = rf'{BASE}\Util\GameMaster.txt'
    import re as _re
    gms = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//') or s.lower() == 'end':
                continue
            names = _re.findall(r'"' + r'([^"]+)' + r'"', s)
            parts = s.split()
            if len(names) >= 2:
                level = parts[-1] if parts[-1].isdigit() else '1'
                gms.append({'account': names[0], 'name': names[1], 'level': level})
    return gms

def add_game_master(account):
    path = rf'{BASE}\Util\GameMaster.txt'
    gms = get_game_masters()
    if account in gms:
        return f'Conta {account} ja e GM'
    bak = _backup(path)
    with open(path, 'a', encoding='utf-8') as f:
        f.write(f'\n{account}')
    return f'GM {account} adicionado! Reload: Reload Util'

def remove_game_master(account):
    path = rf'{BASE}\Util\GameMaster.txt'
    content = _read(path)
    new = re.sub(rf'^{re.escape(account)}\s*$', '', content, flags=re.MULTILINE)
    if new == content:
        return f'GM {account} nao encontrado'
    _write(path, new)
    return f'GM {account} removido! Reload: Reload Util'


# ===== GAMEMASTER LUA =====

def get_lua_game_masters():
    path = rf'{BASE}\Scripts\Configs\GameMasterLevel.lua'
    content = _read(path)
    gms = re.findall(r"GAME_MASTER_LEVEL\['(\w+)'\]\s*=\s*\{.*?characterName\s*=\s*'([^']+)'.*?level\s*=\s*(\d+)", content, re.DOTALL)
    return [{'account': g[0], 'char': g[1], 'level': g[2]} for g in gms]

def add_lua_game_master(account, char_name, level=1):
    path = rf'{BASE}\Scripts\Configs\GameMasterLevel.lua'
    content = _read(path)
    new_entry = f"\nGAME_MASTER_LEVEL['{account}'] = {{ characterName = '{char_name}', level = {level} }}"
    insert_pos = content.rfind('GAME_MASTER_LEVEL[')
    if insert_pos == -1:
        new_content = content + new_entry
    else:
        end_pos = content.index('\n', insert_pos) + 1
        new_content = content[:end_pos] + new_entry + content[end_pos:]
    _write(path, new_content)
    return f'GM Lua adicionado: {account} / {char_name} nivel {level}. Reload: Reload Util'


# ===== MOVE.TXT / GATE.TXT =====

def get_warps():
    path = rf'{BASE}\Move\Move.txt'
    warps = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//'):
                continue
            name_match = re.search(r'"([^"]+)"', s)
            if not name_match:
                continue
            parts = s[:name_match.start()].strip().split()
            if parts:
                warps.append({'index': parts[0], 'name': name_match.group(1)})
    return warps

def get_gates():
    path = rf'{BASE}\Move\Gate.txt'
    gates = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//'):
                continue
            parts = s.split()
            if len(parts) >= 8 and parts[0].isdigit():
                gates.append({
                    'index': parts[0],
                    'flag': parts[1],
                    'map': parts[2],
                    'x': parts[3], 'y': parts[4],
                    'tx': parts[5], 'ty': parts[6],
                    'target_gate': parts[7],
                    'min_level': parts[9] if len(parts) > 9 else '*',
                })
    return gates

def set_warp_cost(warp_index, cost):
    path = rf'{BASE}\Move\Move.txt'
    content = _read(path)
    pattern = rf'^({re.escape(str(warp_index))}\s+.+?"[^"]+"[^"]+"\s+)(\d+)'
    new = re.sub(pattern, rf'\g<1>{cost}', content, flags=re.MULTILINE)
    if new == content:
        return f'Warp {warp_index} nao encontrado'
    _write(path, new)
    return f'Warp {warp_index}: custo alterado para {cost}. Reload: Reload Move'


# ===== ITEMDROP.TXT =====

def get_item_drops(item_index=None, active_only=True):
    path = rf'{BASE}\Item\ItemDrop.txt'
    drops = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            is_commented = s.startswith('//')
            if is_commented and active_only:
                continue
            if is_commented:
                s = s[2:].strip()
            if not s or s.startswith('//'):
                continue
            comment = ''
            if '//' in s:
                comment = s[s.index('//')+2:].strip()
                s = s[:s.index('//')].strip()
            parts = s.split()
            if len(parts) >= 18 and parts[0].isdigit():
                drop = {
                    'item_index': parts[0],
                    'level': parts[1],
                    'active': not is_commented,
                    'map': parts[10],
                    'monster': parts[11],
                    'level_min': parts[12],
                    'level_max': parts[13],
                    'rate_AL0': parts[14],
                    'rate_AL1': parts[15],
                    'rate_AL2': parts[16],
                    'rate_AL3': parts[17],
                    'comment': comment,
                }
                if item_index is None or parts[0] == str(item_index):
                    drops.append(drop)
    return drops


# ===== MIXSUCCESSRATE.TXT =====

def get_mix_rates():
    path = rf'{BASE}\Mix\MixSuccessRate.txt'
    rates = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
    for line in content.split('\n'):
        s = line.strip()
        if not s or s.startswith('//') or s.startswith('--'):
            continue
        comment = ''
        if '//' in s:
            comment = s[s.index('//')+2:].strip()
            s = s[:s.index('//')].strip()
        parts = s.split()
        if len(parts) >= 5 and parts[0].isdigit():
            rates.append({
                'index': parts[0],
                'rate_AL0': parts[1],
                'rate_AL1': parts[2],
                'rate_AL2': parts[3],
                'rate_AL3': parts[4],
                'comment': comment,
            })
    return rates

def set_mix_rate(mix_index, al, value):
    path = rf'{BASE}\Mix\MixSuccessRate.txt'
    content = _read(path)
    col = int(al) + 1
    lines = content.split('\n')
    changed = 0
    new_lines = []
    for line in lines:
        s = line.strip()
        if s and not s.startswith('//') and not s.startswith('--'):
            parts = s.split()
            if parts and parts[0] == str(mix_index):
                parts[col] = str(value)
                line = '   '.join(parts)
                changed += 1
        new_lines.append(line)
    if changed:
        _write(path, '\n'.join(new_lines))
        return f'Mix {mix_index} AL{al}: {value}%. Reload: Reload ChaosMix'
    return f'Mix {mix_index} nao encontrado'


# ===== CUSTOMSTARTITEM.TXT =====

def get_start_items(class_index=None):
    path = rf'{BASE}\Custom\CustomStartItem.txt'
    content = _read(path)
    sections = []
    current = None
    for line in content.split('\n'):
        s = line.strip()
        if not s or s.startswith('//'):
            continue
        if s.isdigit():
            current = {'section': int(s), 'items': []}
            sections.append(current)
        elif s.lower() == 'end':
            current = None
        elif current is not None:
            parts = s.split()
            if len(parts) >= 3:
                item = {'class': parts[0], 'section': parts[1], 'type': parts[2]}
                if len(parts) > 3:
                    item['level'] = parts[3]
                if class_index is None or parts[0] == str(class_index):
                    current['items'].append(item)
    return sections


# ===== MONSTERSETBASE =====

def get_map_spawns(map_name_or_index):
    base = rf'{BASE}\Monster\MonsterSetBase'
    files = os.listdir(base)
    for f in files:
        if os.path.isfile(os.path.join(base, f)):
            if str(map_name_or_index).zfill(3) in f or str(map_name_or_index).lower() in f.lower():
                return _read(os.path.join(base, f))
    return f'Mapa {map_name_or_index} nao encontrado'

def list_maps():
    base = rf'{BASE}\Monster\MonsterSetBase'
    files = [f for f in os.listdir(base) if f.endswith('.txt')]
    return sorted(files)

def list_event_maps():
    base = rf'{BASE}\Monster\MonsterSetBase\Event'
    files = [f for f in os.listdir(base) if f.endswith('.txt')]
    return sorted(files)


# ===== SHOP/*.TXT =====

def get_shop(npc_index):
    shop_dir = rf'{BASE}\Shop'
    files = sorted(os.listdir(shop_dir))
    for f in files:
        if f.startswith(str(npc_index).zfill(3)):
            return _read(os.path.join(shop_dir, f))
    return f'Shop {npc_index} nao encontrado'

def list_shops():
    shop_dir = rf'{BASE}\Shop'
    return sorted(os.listdir(shop_dir))


# ===== UTIL/*.TXT =====

def get_experience_table():
    path = rf'{BASE}\Util\ExperienceTable.txt'
    return _read(path)

def get_reset_table():
    path = rf'{BASE}\Util\ResetTable.txt'
    return _read(path)

def get_filter():
    path = rf'{BASE}\Util\Filter.txt'
    return _read(path)

def add_filter_word(word):
    path = rf'{BASE}\Util\Filter.txt'
    content = _read(path)
    if word.lower() in content.lower():
        return f'Palavra {word} ja esta no filtro'
    bak = _backup(path)
    with open(path, 'a', encoding='utf-8') as f:
        f.write(f'\n{word}')
    return f'Palavra {word} adicionada ao filtro! Reload: Reload Util'


# ===== COMMAND.TXT =====

def get_commands():
    path = rf'{BASE}\Command.txt'
    return _read(path)


# ===== LUA CONFIGS =====

def get_lua_config(file_key):
    lua_files = {
        'configs': rf'{BASE}\Scripts\Configs\Configs.lua',
        'defines': rf'{BASE}\Scripts\Configs\Defines.lua',
        'gm_level': rf'{BASE}\Scripts\Configs\GameMasterLevel.lua',
        'evento': rf'{BASE}\Scripts\Configs\Commands\EventoConfig.lua',
        'horas': rf'{BASE}\Scripts\Config Events\Horas.lua',
        'matamate': rf'{BASE}\Scripts\Configs\Commands\MataMataConfig.lua',
        'prizes': rf'{BASE}\Scripts\Configs\Commands\PrizesConfig.lua',
        'duel': rf'{BASE}\Scripts\Configs\Commands\DuelConfig.lua',
        'x1': rf'{BASE}\Scripts\Config Events\X1 Premiado.lua',
        'tigrinho': rf'{BASE}\Scripts\Config Events\Tigrinho.lua',
        'gameserver': rf'{BASE}\Scripts\GameServer.lua',
    }
    path = lua_files.get(file_key)
    if not path:
        return f'Arquivo {file_key} nao encontrado. Opcoes: {list(lua_files.keys())}'
    return _read(path)

def set_lua_config(file_key, var_name, value):
    lua_files = {
        'configs': rf'{BASE}\Scripts\Configs\Configs.lua',
        'defines': rf'{BASE}\Scripts\Configs\Defines.lua',
        'evento': rf'{BASE}\Scripts\Configs\Commands\EventoConfig.lua',
        'horas': rf'{BASE}\Scripts\Config Events\Horas.lua',
    }
    path = lua_files.get(file_key)
    if not path:
        return f'Arquivo {file_key} nao encontrado'
    content = _read(path)
    bak = _backup(path)
    new = re.sub(rf'^({re.escape(var_name)}\s*=\s*)(.*)$', rf'\g<1>{value}', content, flags=re.MULTILINE)
    if new == content:
        return f'Variavel {var_name} nao encontrada em {file_key}'
    with open(path, 'w', encoding='utf-8') as f:
        f.write(new)
    return f'{var_name} = {value} em {file_key}. Reload: Reload Util'


# ===== RELATORIO =====

def relatorio_util():
    gms_txt = get_game_masters()
    gms_lua = get_lua_game_masters()
    warps = get_warps()
    maps = list_maps()
    shops = list_shops()
    mix = get_mix_rates()
    return {
        'gms_arquivo': gms_txt,
        'gms_lua': gms_lua,
        'total_warps': len(warps),
        'total_mapas': len(maps),
        'total_shops': len(shops),
        'total_mix_configs': len(mix),
    }


if __name__ == '__main__':
    import json
    print('=== MuKaBum Server Module 2 ===')
    print(json.dumps(relatorio_util(), indent=2, ensure_ascii=False))
