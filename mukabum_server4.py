"""
MuKaBum Server Module 4
Cobertura final do MU_SERVER/Data:
- CashShop/CashShopPackage.txt + CashShopProduct.txt
- EventItemBag/*.txt (130 bags individuais)
- Default/ClassInfo.txt, MapInfo.txt, PkInfo.txt
- Lua/SeasonPass.lua
- Lua/NpcTalk/NpcMove.lua
- Lua/Events/*.lua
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


# ===== CASHSHOP =====

def get_cashshop_products():
    path = rf'{BASE}\CashShop\CashShopProduct.txt'
    products = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//'):
                continue
            comment = ''
            if '//' in s:
                comment = s[s.index('//')+2:].strip()
                s = s[:s.index('//')].strip()
            parts = s.split()
            if len(parts) >= 4 and parts[0].isdigit():
                products.append({
                    'group_id': parts[0],
                    'product_id': parts[1],
                    'price': parts[2],
                    'item_index': parts[3],
                    'duration': parts[18] if len(parts) > 18 else '0',
                    'name': comment,
                })
    return products

def get_cashshop_packages():
    path = rf'{BASE}\CashShop\CashShopPackage.txt'
    packages = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//'):
                continue
            parts = s.split()
            if len(parts) >= 6 and parts[0].isdigit():
                packages.append({
                    'tab': parts[0],
                    'slot': parts[1],
                    'product_group': parts[2],
                    'item_index': parts[3],
                    'currency': parts[4],
                    'points': parts[5],
                })
    return packages

def get_cashshop_product_by_name(name):
    return [p for p in get_cashshop_products() if name.lower() in p['name'].lower()]

def set_cashshop_price(product_id, new_price):
    path = rf'{BASE}\CashShop\CashShopProduct.txt'
    content = _read(path)
    lines = content.split('\n')
    changed = 0
    new_lines = []
    for line in lines:
        s = line.strip()
        if s and not s.startswith('//'):
            parts = s.split()
            if len(parts) >= 3 and parts[1] == str(product_id):
                line = line.replace(f'\t{parts[2]}\t', f'\t{new_price}\t', 1)
                if f'\t{parts[2]}\t' not in line:
                    line = re.sub(rf'(\s+){re.escape(parts[2])}(\s+)', rf'\g<1>{new_price}\2', line, count=1)
                changed += 1
        new_lines.append(line)
    if changed:
        _write(path, '\n'.join(new_lines))
        return f'Produto {product_id}: preco = {new_price}. Reload: Reload CashShop'
    return f'Produto {product_id} nao encontrado'

def list_cashshop_summary():
    products = get_cashshop_products()
    packages = get_cashshop_packages()
    return {
        'total_produtos': len(products),
        'total_packages': len(packages),
        'tabs': list(set(p['tab'] for p in packages)),
    }


# ===== EVENTITEMBAG =====

def list_event_bags():
    bag_dir = rf'{BASE}\EventItemBag'
    return sorted([f for f in os.listdir(bag_dir) if f.endswith('.txt')])

def get_event_bag(index_or_name):
    bag_dir = rf'{BASE}\EventItemBag'
    files = sorted(os.listdir(bag_dir))
    for f in files:
        idx = str(index_or_name).zfill(3)
        name_lower = str(index_or_name).lower()
        if f.startswith(idx) or name_lower in f.lower():
            return {'filename': f, 'content': _read(os.path.join(bag_dir, f))}
    return f'Bag {index_or_name} nao encontrada'

def parse_event_bag(index_or_name):
    result = get_event_bag(index_or_name)
    if isinstance(result, str):
        return result
    content = result['content']
    bag_info = {}
    items = []
    section = None
    for line in content.split('\n'):
        s = line.strip()
        if not s or s.startswith('//'):
            continue
        if s == '0':
            section = 0
        elif s == '1':
            section = 1
        elif s.lower() == 'end':
            section = None
        elif section == 0:
            name_match = re.search(r'"([^"]+)"', s)
            if name_match:
                parts = s[name_match.end():].strip().split()
                bag_info = {
                    'name': name_match.group(1),
                    'drop_zen': parts[0] if parts else '0',
                    'item_drop_rate': parts[1] if len(parts) > 1 else '0',
                    'item_drop_count': parts[2] if len(parts) > 2 else '1',
                }
        elif section == 1:
            parts = s.split()
            if len(parts) >= 4 and parts[0].isdigit():
                items.append({
                    'section': parts[0],
                    'type': parts[1],
                    'min_level': parts[2],
                    'max_level': parts[3],
                    'skill': parts[4] if len(parts) > 4 else '0',
                    'luck': parts[5] if len(parts) > 5 else '0',
                    'option': parts[6] if len(parts) > 6 else '0',
                    'excellent': parts[7] if len(parts) > 7 else '0',
                })
    return {'filename': result['filename'], 'info': bag_info, 'items': items}

def get_bags_by_keyword(keyword):
    bags = list_event_bags()
    return [b for b in bags if keyword.lower() in b.lower()]


# ===== DEFAULT =====

def get_class_info():
    path = rf'{BASE}\Default\ClassInfo.txt'
    classes = {}
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//') or s.lower() == 'end':
                continue
            name_match = re.search(r'"([^"]+)"', s)
            if name_match:
                idx = s[:name_match.start()].strip()
                if idx.isdigit():
                    classes[idx] = name_match.group(1)
    return classes

def get_map_info():
    path = rf'{BASE}\Default\MapInfo.txt'
    maps = {}
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//') or s.lower() == 'end':
                continue
            name_match = re.search(r'"([^"]+)"', s)
            if name_match:
                idx = s[:name_match.start()].strip()
                if idx.isdigit():
                    maps[idx] = name_match.group(1)
    return maps

def get_pk_info():
    path = rf'{BASE}\Default\PkInfo.txt'
    pk = {}
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('//') or s.lower() == 'end':
                continue
            name_match = re.search(r'"([^"]+)"', s)
            if name_match:
                idx = s[:name_match.start()].strip()
                if idx.isdigit():
                    pk[idx] = name_match.group(1)
    return pk

def get_map_name(map_index):
    maps = get_map_info()
    return maps.get(str(map_index), f'Mapa {map_index} desconhecido')

def get_class_name(class_index):
    classes = get_class_info()
    return classes.get(str(class_index), f'Classe {class_index} desconhecida')


# ===== LUA SEASON PASS =====

def get_season_pass():
    path = rf'{BASE}\Lua\SeasonPass.lua'
    return _read(path)

def get_npc_talk():
    path = rf'{BASE}\Lua\NpcTalk\NpcMove.lua'
    return _read(path)

def get_lua_events():
    events_dir = rf'{BASE}\Lua\Events'
    result = {}
    if os.path.exists(events_dir):
        for f in os.listdir(events_dir):
            if f.endswith('.lua'):
                result[f] = _read(os.path.join(events_dir, f))
    return result


# ===== RELATORIO FINAL =====

def relatorio_final():
    bags = list_event_bags()
    products = get_cashshop_products()
    packages = get_cashshop_packages()
    classes = get_class_info()
    maps = get_map_info()
    return {
        'cashshop_produtos': len(products),
        'cashshop_packages': len(packages),
        'event_bags': len(bags),
        'classes': len(classes),
        'mapas': len(maps),
        'classes_lista': list(classes.values())[:5],
        'mapas_lista': list(maps.values())[:5],
    }


if __name__ == '__main__':
    import json
    print('=== MuKaBum Server Module 4 ===')
    print(json.dumps(relatorio_final(), indent=2, ensure_ascii=False))
