"""
MuKaBum Server Module 3
Cobertura dos arquivos restantes do MU_SERVER/Data:
- Skill/Skill.txt, SkillDamage.txt, MasterSkillTree.txt
- Quest/Quest.txt, QuestObjective.txt, QuestReward.txt
- QuestWorld/*.txt
- Lang/*.txt (mensagens do servidor)
- Hack/HackPacketCheck.txt, HackSkillCheck.txt
- Item/ItemDrop.txt, ItemOption.txt, SetItemOption.txt
- Item/JewelOfHarmonyOption.txt, SocketItemOption.txt
- Item/LuckyItem.txt, ItemStack.txt, ItemValue.txt
- Skin/skinlist.txt, skinshop.txt
- Monster/MonsterSkill.txt, MonsterAI*.txt
- Monster/MonsterSetBase/* (spawns por mapa)
- Scripts/Systems/*.lua, Scripts/Utils/*.lua
- Scripts/Config Events/*.lua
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

def _parse_lines(path, min_cols=1, skip_commented=True):
    rows = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.lower() == 'end':
                continue
            commented = s.startswith('//')
            if commented and skip_commented:
                continue
            if commented:
                s = s[2:].strip()
            comment = ''
            if '//' in s:
                comment = s[s.index('//')+2:].strip()
                s = s[:s.index('//')].strip()
            name_match = re.search(r'"([^"]+)"', s)
            if name_match:
                name = name_match.group(1)
                before = s[:name_match.start()].strip().split()
                after = s[name_match.end():].strip().split()
                parts = before + [name] + after
            else:
                parts = s.split()
            if len(parts) >= min_cols:
                rows.append({'parts': parts, 'comment': comment, 'active': not commented})
    return rows


# ===== SKILL =====

def get_skills(skill_index=None):
    path = rf'{BASE}\Skill\Skill.txt'
    skills = []
    for row in _parse_lines(path, min_cols=5):
        p = row['parts']
        if not p[0].isdigit():
            continue
        skill = {
            'index': p[0],
            'name': p[1] if len(p) > 1 else '?',
            'damage': p[2] if len(p) > 2 else '0',
            'mp': p[3] if len(p) > 3 else '0',
            'range': p[5] if len(p) > 5 else '0',
            'delay': p[7] if len(p) > 7 else '0',
            'req_level': p[10] if len(p) > 10 else '0',
        }
        if skill_index is None or p[0] == str(skill_index):
            skills.append(skill)
    return skills

def get_skill_by_name(name):
    skills = get_skills()
    return [s for s in skills if name.lower() in s['name'].lower()]

def set_skill_damage(skill_index, damage):
    path = rf'{BASE}\Skill\Skill.txt'
    content = _read(path)
    lines = content.split('\n')
    changed = 0
    new_lines = []
    for line in lines:
        s = line.strip()
        if s and not s.startswith('//'):
            parts = s.split()
            if parts and parts[0] == str(skill_index) and len(parts) > 2:
                line = line.replace(f' {parts[2]} ', f' {damage} ', 1)
                changed += 1
        new_lines.append(line)
    if changed:
        _write(path, '\n'.join(new_lines))
        return f'Skill {skill_index}: damage = {damage}. Reload: Reload Skill'
    return f'Skill {skill_index} nao encontrada'

def get_skill_damage_config():
    path = rf'{BASE}\Skill\SkillDamage.txt'
    return _read(path)

def get_master_skill_tree():
    path = rf'{BASE}\Skill\MasterSkillTree.txt'
    return _read(path)


# ===== QUEST =====

def get_quests():
    path = rf'{BASE}\Quest\Quest.txt'
    quests = []
    for row in _parse_lines(path, min_cols=3):
        p = row['parts']
        if p[0].isdigit():
            quests.append({
                'index': p[0],
                'start_type': p[1] if len(p) > 1 else '?',
                'monster': p[2] if len(p) > 2 else '?',
                'req_level': p[7] if len(p) > 7 else '0',
            })
    return quests

def get_quest_objectives():
    path = rf'{BASE}\Quest\QuestObjective.txt'
    return _read(path)

def get_quest_rewards():
    path = rf'{BASE}\Quest\QuestReward.txt'
    return _read(path)

def get_quest_world():
    path = rf'{BASE}\QuestWorld\QuestWorld.txt'
    return _read(path)


# ===== LANG (MENSAGENS) =====

def get_messages(lang_index=0):
    path = rf'{BASE}\Lang\{str(lang_index).zfill(3)} - Message.txt'
    if not os.path.exists(path):
        return f'Lang {lang_index} nao encontrado'
    msgs = {}
    for row in _parse_lines(path, min_cols=2):
        p = row['parts']
        if p[0].isdigit() and len(p) > 1:
            msgs[p[0]] = p[1]
    return msgs

def list_lang_files():
    lang_dir = rf'{BASE}\Lang'
    return [f for f in os.listdir(lang_dir) if f.endswith('.txt') and not os.path.isdir(os.path.join(lang_dir, f))]

def set_message(lang_index, msg_index, new_text):
    path = rf'{BASE}\Lang\{str(lang_index).zfill(3)} - Message.txt'
    content = _read(path)
    pattern = rf'^({re.escape(str(msg_index))}\s+)"[^"]*"'
    new = re.sub(pattern, rf'\g<1>"{new_text}"', content, flags=re.MULTILINE)
    if new == content:
        return f'Mensagem {msg_index} nao encontrada'
    _write(path, new)
    return f'Mensagem {msg_index} atualizada. Reload: Reload Util'


# ===== HACK =====

def get_hack_packet_config():
    path = rf'{BASE}\Hack\HackPacketCheck.txt'
    checks = []
    for row in _parse_lines(path, min_cols=3):
        p = row['parts']
        if p[0].isdigit():
            checks.append({
                'index': p[0],
                'value': p[1] if len(p) > 1 else '*',
                'encrypt': p[2] if len(p) > 2 else '0',
                'max_delay': p[3] if len(p) > 3 else '0',
                'min_count': p[4] if len(p) > 4 else '0',
                'max_count': p[5] if len(p) > 5 else '0',
            })
    return checks

def get_hack_skill_config():
    path = rf'{BASE}\Hack\HackSkillCheck.txt'
    checks = []
    for row in _parse_lines(path, min_cols=4):
        p = row['parts']
        if p[0].isdigit():
            checks.append({
                'skill_index': p[0],
                'min_speed': p[1] if len(p) > 1 else '0',
                'max_speed': p[2] if len(p) > 2 else '*',
                'max_delay': p[3] if len(p) > 3 else '0',
                'max_count': p[4] if len(p) > 4 else '0',
                'comment': row['comment'],
            })
    return checks

def add_hack_skill_check(skill_index, min_speed, max_speed, max_delay, max_count, comment=''):
    path = rf'{BASE}\Hack\HackSkillCheck.txt'
    content = _read(path)
    new_line = f'\n{skill_index}             {min_speed}        {max_speed}        {max_delay}       {max_count}'
    if comment:
        new_line += f'         //{comment}'
    content = content.replace('\nend', new_line + '\nend')
    _write(path, content)
    return f'HackSkillCheck adicionado: skill {skill_index}. Reload: Reload Hack'


# ===== ITEM OPTIONS =====

def get_item_drop_config(active_only=False):
    path = rf'{BASE}\Item\ItemDrop.txt'
    drops = []
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            commented = s.startswith('//')
            if not s:
                continue
            if s.startswith('//Index') or s.startswith('//6'):
                pass
            if commented and active_only:
                continue
            clean = s[2:].strip() if commented else s
            comment = ''
            if '//' in clean:
                comment = clean[clean.index('//')+2:].strip()
                clean = clean[:clean.index('//')].strip()
            parts = clean.split()
            if len(parts) >= 18 and parts[0].isdigit():
                drops.append({
                    'item_index': parts[0],
                    'level': parts[1],
                    'map': parts[10],
                    'monster_class': parts[11],
                    'level_min': parts[12],
                    'level_max': parts[13],
                    'rate_AL0': parts[14],
                    'rate_AL1': parts[15],
                    'rate_AL2': parts[16],
                    'rate_AL3': parts[17],
                    'comment': comment,
                    'active': not commented,
                })
    return drops

def get_set_item_options():
    path = rf'{BASE}\Item\SetItemOption.txt'
    sets = []
    for row in _parse_lines(path, min_cols=2):
        p = row['parts']
        if p[0].isdigit() and len(p) > 1:
            sets.append({'index': p[0], 'name': p[1]})
    return sets

def get_harmony_options():
    path = rf'{BASE}\Item\JewelOfHarmonyOption.txt'
    options = []
    for row in _parse_lines(path, min_cols=3):
        p = row['parts']
        if p[0].isdigit() and len(p) > 2:
            options.append({
                'index': p[0],
                'name': p[1] if len(p) > 1 else '?',
                'rate': p[2] if len(p) > 2 else '0',
            })
    return options

def get_socket_options():
    path = rf'{BASE}\Item\SocketItemOption.txt'
    options = []
    for row in _parse_lines(path, min_cols=3):
        p = row['parts']
        if p[0].isdigit() and len(p) > 2:
            options.append({
                'index': p[0],
                'type': p[1],
                'sub_index': p[2],
                'name': p[3] if len(p) > 3 else '?',
                'rate': p[4] if len(p) > 4 else '0',
            })
    return options


# ===== MONSTER SKILLS E AI =====

def get_monster_skills(monster_index=None):
    path = rf'{BASE}\Monster\MonsterSkill.txt'
    if not os.path.exists(path):
        return []
    skills = []
    for row in _parse_lines(path, min_cols=2):
        p = row['parts']
        if p[0].isdigit():
            skill = {'monster': p[0], 'skill': p[1] if len(p) > 1 else '0'}
            if monster_index is None or p[0] == str(monster_index):
                skills.append(skill)
    return skills

def get_monster_setbase(map_name_or_index):
    bases = [
        rf'{BASE}\Monster\MonsterSetBase',
        rf'{BASE}\MonsterSetBase',
    ]
    for base in bases:
        if not os.path.exists(base):
            continue
        for f in os.listdir(base):
            if os.path.isfile(os.path.join(base, f)):
                if str(map_name_or_index).zfill(3) in f or str(map_name_or_index).lower() in f.lower():
                    return _read(os.path.join(base, f))
    return f'Mapa {map_name_or_index} nao encontrado'

def list_monster_setbase_maps():
    base = rf'{BASE}\Monster\MonsterSetBase'
    if not os.path.exists(base):
        base = rf'{BASE}\MonsterSetBase'
    result = {'normal': [], 'event': [], 'invasion': []}
    for f in sorted(os.listdir(base)):
        fp = os.path.join(base, f)
        if os.path.isfile(fp) and f.endswith('.txt'):
            result['normal'].append(f)
    event_dir = os.path.join(base, 'Event')
    if os.path.exists(event_dir):
        result['event'] = sorted([f for f in os.listdir(event_dir) if f.endswith('.txt')])
    invasion_dir = os.path.join(base, 'Invasion')
    if os.path.exists(invasion_dir):
        result['invasion'] = sorted([f for f in os.listdir(invasion_dir) if f.endswith('.txt')])
    return result

def get_monster_setbase_cs(map_name_or_index):
    base = rf'{BASE}\Monster\MonsterSetBaseCS'
    if not os.path.exists(base):
        base = rf'{BASE}\MonsterSetBaseCS'
    for f in os.listdir(base):
        if str(map_name_or_index).zfill(3) in f or str(map_name_or_index).lower() in f.lower():
            return _read(os.path.join(base, f))
    return f'Mapa CS {map_name_or_index} nao encontrado'


# ===== SKIN =====

def get_skin_list():
    path = rf'{BASE}\Skin\skinlist.txt'
    skins = []
    for row in _parse_lines(path, min_cols=3):
        p = row['parts']
        if p[0].isdigit() and len(p) > 2:
            skins.append({'index': p[0], 'kind': p[1], 'name': p[2]})
    return skins

def get_skin_shop():
    path = rf'{BASE}\Skin\skinshop.txt'
    return _read(path)


# ===== LUA SYSTEMS E UTILS =====

def get_lua_system(filename):
    systems = {
        'boot': rf'{BASE}\Scripts\Systems\BootSystem.lua',
        'kill': rf'{BASE}\Scripts\Systems\KillSystem.lua',
        'counter': rf'{BASE}\Scripts\Systems\CounterItem.lua',
        'map': rf'{BASE}\Scripts\Systems\MapSystem.lua',
        'ring': rf'{BASE}\Scripts\Systems\RingTransformation.lua',
        'mac': rf'{BASE}\Scripts\Systems\MacAddress.lua',
        'chat': rf'{BASE}\Scripts\Utils\ChatSystem.lua',
        'class': rf'{BASE}\Scripts\Utils\ClassSystem.lua',
        'db': rf'{BASE}\Scripts\Utils\DataBase.lua',
        'functions': rf'{BASE}\Scripts\Utils\Functions.lua',
        'message': rf'{BASE}\Scripts\Utils\Message.lua',
        'cron': rf'{BASE}\Scripts\LuaSystem\Cron.lua',
        'schedule': rf'{BASE}\Scripts\LuaSystem\Schedule.lua',
        'gsf': rf'{BASE}\Scripts\LuaSystem\GameServerFunctions.lua',
        'tigrinho': rf'{BASE}\Scripts\Config Events\Tigrinho.lua',
        'x1': rf'{BASE}\Scripts\Config Events\X1 Premiado.lua',
        'horas': rf'{BASE}\Scripts\Config Events\Horas.lua',
        'matamate_ev': rf'{BASE}\Scripts\Config Events\MataMata.lua',
        'sobrevivencia': rf'{BASE}\Scripts\Config Events\Sobrevivencia.lua',
        'batatinha': rf'{BASE}\Scripts\Config Events\Batatinha123.lua',
        'labirinto': rf'{BASE}\Scripts\Config Events\Labirinto.lua',
        'trade_wins': rf'{BASE}\Scripts\Config Events\Trade Wins.lua',
        'boxvip': rf'{BASE}\Scripts\Config Events\BoxVip.lua',
    }
    path = systems.get(filename)
    if not path:
        return f'Sistema {filename} nao encontrado. Opcoes: {list(systems.keys())}'
    return _read(path)


# ===== RELATORIO COMPLETO =====

def relatorio_completo():
    skills = get_skills()
    quests = get_quests()
    hacks = get_hack_skill_config()
    sets = get_set_item_options()
    harmony = get_harmony_options()
    socket = get_socket_options()
    maps = list_monster_setbase_maps()
    langs = list_lang_files()

    return {
        'total_skills': len(skills),
        'total_quests': len(quests),
        'hack_skill_checks': len(hacks),
        'set_item_types': len(sets),
        'harmony_options': len(harmony),
        'socket_options': len(socket),
        'mapas_normais': len(maps['normal']),
        'mapas_eventos': len(maps['event']),
        'mapas_invasao': len(maps['invasion']),
        'lang_files': len(langs),
    }


if __name__ == '__main__':
    import json
    print('=== MuKaBum Server Module 3 ===')
    print(json.dumps(relatorio_completo(), indent=2, ensure_ascii=False))
