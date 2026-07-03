"""
MuKaBum Items Module
Leitura e edicao de Item.txt e custom_items.txt
Substitui o Mu Editor - Vanitas

Item.txt: 16 categorias (0=Swords, 1=Axes, etc)
custom_items.txt: texturas dos itens customizados (MuInfo/Common/Item/)
"""
import re
import shutil
from datetime import datetime

SECTION_NAMES = {
    0: 'Swords', 1: 'Axes', 2: 'Maces_Scepters', 3: 'Spears',
    4: 'Bows', 5: 'Staffs', 6: 'Shields', 7: 'Helms',
    8: 'Armors', 9: 'Pants', 10: 'Gloves', 11: 'Boots',
    12: 'Wings_Capes', 13: 'Rings_Pendants', 14: 'Misc', 15: 'Skill_Orbs'
}

ITEM_COLS = [
    'Type', 'Slot', 'Skill', 'Width', 'Height', 'kin1', 'kin2', 'kin3',
    'Power', 'DropItem', 'Name', 'Level', 'DamageMin', 'DamageMax',
    'AttackSpeed', 'Durability', 'MagicDurability', 'MagicDamageRate',
    'ReqLevel', 'ReqStrength', 'ReqDexterity', 'ReqEnergy',
    'ReqVitality', 'ReqLeadership', 'None',
    'DW', 'DK', 'FE', 'MG', 'DL', 'SU', 'RF'
]


def _parse_item_line(line):
    """Parse de uma linha de item do Item.txt"""
    line = line.strip()
    if not line or line.startswith('//') or line.lower() == 'end':
        return None
    name_match = re.search(r'"([^"]+)"', line)
    if not name_match:
        return None
    name = name_match.group(1)
    before = line[:name_match.start()].strip().split()
    after = line[name_match.end():].strip().split()
    if len(before) < 10:
        return None
    item = {
        'Type': before[0], 'Slot': before[1], 'Skill': before[2],
        'Width': before[3], 'Height': before[4], 'kin1': before[5],
        'kin2': before[6], 'kin3': before[7], 'Power': before[8],
        'DropItem': before[9], 'Name': name
    }
    remaining_cols = ITEM_COLS[11:]
    for i, col in enumerate(remaining_cols):
        item[col] = after[i] if i < len(after) else '0'
    return item


def load_items(path):
    """Carrega Item.txt e retorna dict por secao"""
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        lines = f.readlines()
    
    sections = {}
    headers = {}
    current_section = None
    
    for line in lines:
        stripped = line.strip()
        if stripped.isdigit() and int(stripped) <= 15:
            current_section = int(stripped)
            sections[current_section] = []
        elif current_section is not None:
            if stripped.startswith('//Type') or stripped.startswith('//Index'):
                headers[current_section] = line
            elif stripped.lower() == 'end':
                current_section = None
            elif stripped and not stripped.startswith('//'):
                item = _parse_item_line(line)
                if item:
                    sections[current_section].append(item)
    
    return sections, headers


def get_items_by_section(path, section):
    """Retorna itens de uma categoria especifica"""
    sections, _ = load_items(path)
    return sections.get(section, [])


def get_item_by_name(path, name):
    """Busca item por nome em todas as categorias"""
    sections, _ = load_items(path)
    results = []
    for sec_id, items in sections.items():
        for item in items:
            if name.lower() in item['Name'].lower():
                item['_section'] = sec_id
                item['_section_name'] = SECTION_NAMES.get(sec_id, 'Unknown')
                results.append(item)
    return results


def get_item_by_type_and_index(path, section, item_type):
    """Busca item por section e Type"""
    items = get_items_by_section(path, section)
    return [i for i in items if i['Type'] == str(item_type)]


def get_next_available_index(path, section):
    """Retorna proximo index disponivel em uma secao"""
    items = get_items_by_section(path, section)
    if not items:
        return 150  # Comecar nos custom indices
    indices = [int(i['Type']) for i in items if i['Type'].isdigit()]
    custom = [i for i in indices if i >= 150]
    if custom:
        return max(custom) + 1
    return 150


def add_item(path, section, name, level=147, dmg_min=122, dmg_max=135,
             atk_speed=40, durability=95, req_level=380,
             req_str=100, req_dex=35, kin1=1, kin2=1, kin3=1,
             classes='0 0 0 1 0 0 0', slot=0, skill=23,
             width=1, height=3, power=0, drop=1):
    """
    Adiciona novo item customizado em uma categoria
    
    section: 0=Swords, 1=Axes, 2=Maces, etc
    classes: 'DW DK FE MG DL SU RF' (0 ou 1)
    """
    sections, headers = load_items(path)
    
    new_type = get_next_available_index(path, section)
    
    class_parts = classes.split() if isinstance(classes, str) else [str(c) for c in classes]
    while len(class_parts) < 7:
        class_parts.append('0')
    
    new_item = {
        'Type': str(new_type), 'Slot': str(slot), 'Skill': str(skill),
        'Width': str(width), 'Height': str(height),
        'kin1': str(kin1), 'kin2': str(kin2), 'kin3': str(kin3),
        'Power': str(power), 'DropItem': str(drop), 'Name': name,
        'Level': str(level), 'DamageMin': str(dmg_min), 'DamageMax': str(dmg_max),
        'AttackSpeed': str(atk_speed), 'Durability': str(durability),
        'MagicDurability': '0', 'MagicDamageRate': '0',
        'ReqLevel': str(req_level), 'ReqStrength': str(req_str),
        'ReqDexterity': str(req_dex), 'ReqEnergy': '0',
        'ReqVitality': '0', 'ReqLeadership': '0', 'None': '0',
        'DW': class_parts[0], 'DK': class_parts[1], 'FE': class_parts[2],
        'MG': class_parts[3], 'DL': class_parts[4], 'SU': class_parts[5],
        'RF': class_parts[6]
    }
    
    if section not in sections:
        sections[section] = []
    sections[section].append(new_item)
    
    # Salvar
    backup = path + f'.bak_{datetime.now().strftime("%Y%m%d_%H%M%S")}'
    shutil.copy2(path, backup)
    _save_items(path, sections, headers)
    
    return {
        'success': True,
        'type': new_type,
        'section': section,
        'section_name': SECTION_NAMES.get(section, 'Unknown'),
        'name': name,
        'backup': backup
    }


def _item_to_line(item):
    """Converte dict de item para linha do arquivo"""
    name = item['Name']
    classes = ' '.join([
        item.get('DW', '0'), item.get('DK', '0'), item.get('FE', '0'),
        item.get('MG', '0'), item.get('DL', '0'), item.get('SU', '0'),
        item.get('RF', '0')
    ])
    
    line = (
        f"{item['Type']:<8} {item.get('Slot','0'):<6} {item.get('Skill','0'):<7} "
        f"{item.get('Width','1'):<7} {item.get('Height','3'):<8} "
        f"{item.get('kin1','1'):<6} {item.get('kin2','1'):<6} {item.get('kin3','1'):<6} "
        f"{item.get('Power','0'):<7} {item.get('DropItem','1'):<10} "
        f'"{name}"'
    )
    
    stats = [
        item.get('Level', '1'), item.get('DamageMin', '0'), item.get('DamageMax', '0'),
        item.get('AttackSpeed', '0'), item.get('Durability', '0'),
        item.get('MagicDurability', '0'), item.get('MagicDamageRate', '0'),
        item.get('ReqLevel', '0'), item.get('ReqStrength', '0'),
        item.get('ReqDexterity', '0'), item.get('ReqEnergy', '0'),
        item.get('ReqVitality', '0'), item.get('ReqLeadership', '0'),
        item.get('None', '0')
    ]
    
    name_padding = max(0, 40 - len(name))
    line += ' ' * name_padding
    for s in stats:
        line += f' {s:<14}'
    line += f' {item.get("DW","0"):<7} {item.get("DK","0"):<7} {item.get("FE","0"):<7}'
    line += f' {item.get("MG","0"):<7} {item.get("DL","0"):<7} {item.get("SU","0"):<7}'
    line += f' {item.get("RF","0")}'
    
    return line.rstrip()


def _save_items(path, sections, headers):
    """Salva Item.txt com todas as secoes"""
    # Ler o arquivo original para preservar cabecalho e comentarios
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        original = f.read()
    
    # Reconstruir o arquivo
    lines_out = []
    
    # Pegar o bloco de comentarios iniciais (KIND1, KIND2, KIND3)
    header_end = 0
    orig_lines = original.split('\n')
    for i, line in enumerate(orig_lines):
        stripped = line.strip()
        if stripped == '0':
            header_end = i
            break
    
    # Escrever cabecalho
    for line in orig_lines[:header_end]:
        lines_out.append(line)
    
    # Escrever cada secao
    for sec_id in sorted(sections.keys()):
        lines_out.append(str(sec_id))
        if sec_id in headers:
            lines_out.append(headers[sec_id].rstrip())
        else:
            lines_out.append('//Type   Slot   Skill   Width   Height   kin1   kin2   kin3   Power   DropItem   Name   Level   DamageMin   DamageMax   AttackSpeed   Durability   MagicDurability   MagicDamageRate   ReqLevel   ReqStrength   ReqDexterity   ReqEnergy   ReqVitality   ReqLeadership   None   DW   DK   FE   MG   DL   SU   RF')
        
        for item in sections[sec_id]:
            lines_out.append(_item_to_line(item))
        lines_out.append('end')
        lines_out.append('')
        lines_out.append('')
    
    with open(path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines_out))


def set_item_stat(path, section, item_type, stat, value):
    """Altera stat de um item especifico"""
    sections, headers = load_items(path)
    changed = 0
    for item in sections.get(section, []):
        if item['Type'] == str(item_type):
            item[stat] = str(value)
            changed += 1
    if changed:
        backup = path + '.bak'
        shutil.copy2(path, backup)
        _save_items(path, sections, headers)
        return f"Item {item_type} na secao {section}: {stat} = {value}"
    return f"Item {item_type} na secao {section} nao encontrado"


def list_custom_items(path):
    """Lista todos os itens custom do Item.txt (index >= 150)"""
    sections, _ = load_items(path)
    custom = []
    for sec_id, items in sections.items():
        for item in items:
            if item['Type'].isdigit() and int(item['Type']) >= 150:
                custom.append({
                    'section': sec_id,
                    'section_name': SECTION_NAMES.get(sec_id, 'Unknown'),
                    'type': item['Type'],
                    'name': item['Name'],
                    'level': item.get('Level', '0'),
                    'req_level': item.get('ReqLevel', '0')
                })
    return custom


# ===== CUSTOM_ITEMS.TXT =====

def load_custom_textures(path):
    """Carrega custom_items.txt com texturas"""
    textures = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith('//'):
                continue
            comment = ''
            if '//' in line:
                comment = line[line.index('//')+2:].strip()
                line = line[:line.index('//')].strip()
            if not line:
                continue
            parts = line.split()
            name_match = re.search(r'"([^"]+)"', line)
            if name_match and len(parts) >= 5:
                textures.append({
                    'category': parts[0],
                    'index': parts[1],
                    'r': parts[2], 'g': parts[3], 'b': parts[4],
                    'filename': name_match.group(1),
                    'comment': comment
                })
    return textures


def add_custom_texture(path, category, index, filename, r=255, g=178, b=63, comment=''):
    """Adiciona nova textura no custom_items.txt"""
    textures = load_custom_textures(path)
    
    # Verificar se ja existe
    existing = [t for t in textures if t['category'] == str(category) and t['index'] == str(index)]
    if existing:
        return f"Textura categoria {category} index {index} ja existe: {existing[0]['filename']}"
    
    backup = path + f'.bak_{datetime.now().strftime("%Y%m%d_%H%M%S")}'
    shutil.copy2(path, backup)
    
    new_line = f'{category}      {index}      {r}      {g}      {b}      "{filename}"'
    if comment:
        new_line += f'\t\t//{comment}'
    
    with open(path, 'a', encoding='utf-8') as f:
        f.write(f'\n{new_line}')
    
    return f"Textura adicionada: categoria={category} index={index} arquivo={filename}"


def get_texture_by_index(path, category, index):
    """Busca textura por categoria e index"""
    textures = load_custom_textures(path)
    return [t for t in textures if t['category'] == str(category) and t['index'] == str(index)]


def add_complete_custom_item(item_path, texture_path, section, name,
                              texture_filename, level=147, dmg_min=122, dmg_max=135,
                              atk_speed=40, durability=95, req_level=380,
                              req_str=100, req_dex=35, kin1=1, kin2=1, kin3=1,
                              classes='0 0 0 1 0 0 0', r=255, g=178, b=63):
    """
    Adiciona item COMPLETO: Item.txt + custom_items.txt
    Esta e a funcao principal que substitui o Mu Editor
    """
    # 1. Adicionar no Item.txt
    result = add_item(
        item_path, section, name, level, dmg_min, dmg_max,
        atk_speed, durability, req_level, req_str, req_dex,
        kin1, kin2, kin3, classes
    )
    
    # 2. Adicionar textura no custom_items.txt
    tex_result = add_custom_texture(
        texture_path, section, result['type'],
        texture_filename, r, g, b, name
    )
    
    return {
        'success': True,
        'item': result,
        'texture': tex_result,
        'summary': f"Item '{name}' adicionado como Type {result['type']} na secao {section} ({SECTION_NAMES.get(section, '?')})"
    }


def relatorio_itens(path):
    """Relatorio completo de itens por categoria"""
    sections, _ = load_items(path)
    report = []
    total = 0
    for sec_id, items in sorted(sections.items()):
        custom = [i for i in items if i['Type'].isdigit() and int(i['Type']) >= 150]
        report.append({
            'section': sec_id,
            'name': SECTION_NAMES.get(sec_id, 'Unknown'),
            'total': len(items),
            'custom': len(custom),
            'next_index': get_next_available_index(path, sec_id)
        })
        total += len(items)
    return {'sections': report, 'total': total}


if __name__ == "__main__":
    print("Modulo MuKaBum Items carregado!")
    print("\nFuncoes principais:")
    print("  load_items(path) -> dict de secoes")
    print("  get_items_by_section(path, section) -> itens de uma categoria")
    print("  get_item_by_name(path, name) -> busca por nome")
    print("  list_custom_items(path) -> itens com index >= 150")
    print("  add_item(path, section, name, ...) -> adiciona item no Item.txt")
    print("  set_item_stat(path, section, type, stat, value) -> altera stat")
    print("  load_custom_textures(path) -> texturas do custom_items.txt")
    print("  add_custom_texture(path, cat, index, filename) -> adiciona textura")
    print("  add_complete_custom_item(...) -> adiciona em AMBOS os arquivos")
    print("  relatorio_itens(path) -> relatorio completo")
