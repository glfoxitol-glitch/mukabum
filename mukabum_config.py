"""
MuKaBum Server Config Module
Leitura e edicao de TODOS os arquivos de configuracao do servidor MU Online Season 6 Takumi

Cobertura completa:
- ConnectServer.ini, DataServer.ini, JoinServer.ini
- GameServerInfo - *.dat (Common, Custom, Event, Character, Command, Skill, ChaosMix)
- GameServerCS (mesmos arquivos)
- Data/Custom/*.txt (Monster, Wing, Mix, Jewel, Quest, etc)
- Data/Scripts/Configs/*.lua (Configs.lua, Defines.lua)
"""
import re
import os
import shutil
from datetime import datetime

# ===== CAMINHOS =====
BASE = r'C:\takumi\MU_SERVER'
DATA = rf'{BASE}\Data'

PATHS = {
    # Servidores principais
    'connect':     rf'{BASE}\1.- ConnectServer\Data\ConnectServer.ini',
    'data':        rf'{BASE}\2.- DataServer\Data\DataServer.ini',
    'join':        rf'{BASE}\3.- JoinServer\Data\JoinServer.ini',
    # GameServer
    'gs_common':   rf'{BASE}\4.- GameServer\Data\GameServerInfo - Common.dat',
    'gs_custom':   rf'{BASE}\4.- GameServer\Data\GameServerInfo - Custom.dat',
    'gs_event':    rf'{BASE}\4.- GameServer\Data\GameServerInfo - Event.dat',
    'gs_char':     rf'{BASE}\4.- GameServer\Data\GameServerInfo - Character.dat',
    'gs_command':  rf'{BASE}\4.- GameServer\Data\GameServerInfo - Command.dat',
    'gs_skill':    rf'{BASE}\4.- GameServer\Data\GameServerInfo - Skill.dat',
    'gs_chaos':    rf'{BASE}\4.- GameServer\Data\GameServerInfo - ChaosMix.dat',
    # GameServerCS
    'cs_common':   rf'{BASE}\5.- GameServerCS\DATA\GameServerInfo - Common.dat',
    'cs_custom':   rf'{BASE}\5.- GameServerCS\DATA\GameServerInfo - Custom.dat',
    'cs_event':    rf'{BASE}\5.- GameServerCS\DATA\GameServerInfo - Event.dat',
    'cs_char':     rf'{BASE}\5.- GameServerCS\DATA\GameServerInfo - Character.dat',
    'cs_command':  rf'{BASE}\5.- GameServerCS\DATA\GameServerInfo - Command.dat',
    'cs_skill':    rf'{BASE}\5.- GameServerCS\DATA\GameServerInfo - Skill.dat',
    'cs_chaos':    rf'{BASE}\5.- GameServerCS\DATA\GameServerInfo - ChaosMix.dat',
    # Data/Custom
    'custom_monster':  rf'{DATA}\Custom\CustomMonster.txt',
    'custom_wing':     rf'{DATA}\Custom\CustomWing.txt',
    'custom_mix':      rf'{DATA}\Custom\CustomMix.txt',
    'custom_jewel':    rf'{DATA}\Custom\CustomJewel.txt',
    'custom_quest':    rf'{DATA}\Custom\CustomQuest.txt',
    'custom_npcquest': rf'{DATA}\Custom\CustomNpcQuest.txt',
    'custom_start':    rf'{DATA}\Custom\CustomStartItem.txt',
    'custom_arena':    rf'{DATA}\Custom\CustomArena.txt',
    'custom_combo':    rf'{DATA}\Custom\CustomCombo.txt',
    'custom_lottery':  rf'{DATA}\Custom\CustomOnlineLottery.txt',
    'custom_exchange': rf'{DATA}\Custom\CustomExchangeCoin.txt',
    'custom_ranking':  rf'{DATA}\Custom\CustomRanking.txt',
    'custom_move':     rf'{DATA}\Custom\CustomMove.txt',
    'custom_pick':     rf'{DATA}\Custom\CustomPick.txt',
    'custom_drop':     rf'{DATA}\Custom\CustomEventDrop.txt',
    'custom_wingmix':  rf'{DATA}\Custom\CustomWingMix.txt',
    'custom_vip':      rf'{DATA}\Custom\CustomBuyVip.txt',
    # Data/Scripts/Configs
    'lua_configs':  rf'{DATA}\Scripts\Configs\Configs.lua',
    'lua_defines':  rf'{DATA}\Scripts\Configs\Defines.lua',
    'lua_gm':       rf'{DATA}\Scripts\Configs\GameMasterLevel.lua',
    # Raiz Data
    'command':      rf'{DATA}\Command.txt',
    'shop_manager': rf'{DATA}\ShopManager.txt',
    'map_manager':  rf'{DATA}\MapManager.txt',
    'mining':       rf'{DATA}\Mining.txt',
}


def _backup(path):
    bak = path + f'.bak_{datetime.now().strftime("%Y%m%d_%H%M%S")}'
    shutil.copy2(path, bak)
    return bak


def read_ini(path):
    """Le arquivo .ini/.dat e retorna dict"""
    config = {}
    section = 'DEFAULT'
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith(';') or s.startswith('//') or s.startswith('--'):
                continue
            if s.startswith('[') and s.endswith(']'):
                section = s[1:-1]
                config[section] = {}
            elif '=' in s:
                key, _, val = s.partition('=')
                val = val.split(';')[0].split('//')[0].strip()
                config.setdefault(section, {})[key.strip()] = val
    return config


def set_ini_value(path, key, value):
    """Altera valor em arquivo .ini/.dat"""
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
    bak = _backup(path)
    new = re.sub(rf'^({re.escape(key)}\s*=\s*).*$', rf'\g<1>{value}', content, flags=re.MULTILINE)
    if new == content:
        return f"Chave '{key}' nao encontrada"
    with open(path, 'w', encoding='utf-8') as f:
        f.write(new)
    return f"OK: {key} = {value} (bak: {os.path.basename(bak)})"


def read_lua_value(path, var_name):
    """Le valor de variavel Lua"""
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
    m = re.search(rf'^{re.escape(var_name)}\s*=\s*(.+)$', content, re.MULTILINE)
    if m:
        return m.group(1).strip().split('--')[0].strip()
    return None


def set_lua_value(path, var_name, value):
    """Altera valor de variavel Lua"""
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
    bak = _backup(path)
    new = re.sub(rf'^({re.escape(var_name)}\s*=\s*)(.*)$', rf'\g<1>{value}', content, flags=re.MULTILINE)
    if new == content:
        return f"Variavel '{var_name}' nao encontrada"
    with open(path, 'w', encoding='utf-8') as f:
        f.write(new)
    return f"OK: {var_name} = {value}"


def read_file(key):
    """Le qualquer arquivo de configuracao pelo alias"""
    path = PATHS.get(key)
    if not path or not os.path.exists(path):
        return f"Arquivo '{key}' nao encontrado"
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        return f.read()


def set_value(key, param, value):
    """Altera qualquer valor em qualquer arquivo"""
    path = PATHS.get(key)
    if not path:
        return f"Chave '{key}' invalida. Opcoes: {list(PATHS.keys())}"
    if not os.path.exists(path):
        return f"Arquivo nao encontrado: {path}"
    if path.endswith('.lua'):
        return set_lua_value(path, param, value)
    return set_ini_value(path, param, value)


def get_value(key, param):
    """Busca valor em qualquer arquivo"""
    path = PATHS.get(key)
    if not path or not os.path.exists(path):
        return None
    if path.endswith('.lua'):
        return read_lua_value(path, param)
    config = read_ini(path)
    for section in config.values():
        if param in section:
            return section[param]
    return None


# ===== ATALHOS PARA CONFIGS COMUNS =====

def get_server_info():
    cfg = read_ini(PATHS['gs_common']).get('GameServerInfo', {})
    return {
        'nome': cfg.get('ServerName'),
        'porta': cfg.get('ServerPort'),
        'max_players': cfg.get('ServerMaxUserNumber'),
        'max_level': cfg.get('MaxLevelCharacter'),
        'versao': cfg.get('ServerVersion'),
        'lock': cfg.get('ServerLock'),
    }

def get_exp_rates():
    cfg = read_ini(PATHS['gs_common']).get('GameServerInfo', {})
    return {
        'exp_AL0': cfg.get('AddExperienceRate_AL0'),
        'exp_AL1': cfg.get('AddExperienceRate_AL1'),
        'exp_AL2': cfg.get('AddExperienceRate_AL2'),
        'exp_AL3': cfg.get('AddExperienceRate_AL3'),
        'master_AL0': cfg.get('AddMasterExperienceRate_AL0'),
        'master_AL2': cfg.get('AddMasterExperienceRate_AL2'),
        'master_AL3': cfg.get('AddMasterExperienceRate_AL3'),
    }

def set_exp_rate(al, value, master=False):
    key = f'AddMasterExperienceRate_AL{al}' if master else f'AddExperienceRate_AL{al}'
    if master and al == 1:
        key = 'A7dMasterExperienceRate_AL1'
    return set_ini_value(PATHS['gs_common'], key, str(value))

def get_jewel_rates():
    cfg = read_ini(PATHS['gs_common']).get('GameServerInfo', {})
    return {
        'soul_AL0': cfg.get('SoulSuccessRate_AL0'),
        'soul_AL3': cfg.get('SoulSuccessRate_AL3'),
        'life_AL0': cfg.get('LifeSuccessRate_AL0'),
        'life_AL3': cfg.get('LifeSuccessRate_AL3'),
        'harmony_AL0': cfg.get('HarmonySuccessRate_AL0'),
    }

def set_jewel_rate(tipo, al, value):
    mapa = {'soul': 'SoulSuccessRate', 'life': 'LifeSuccessRate', 'harmony': 'HarmonySuccessRate'}
    key = f"{mapa.get(tipo, tipo)}_AL{al}"
    return set_ini_value(PATHS['gs_common'], key, str(value))

def set_server_lock(lock=True):
    return set_ini_value(PATHS['gs_common'], 'ServerLock', '1' if lock else '0')

def set_max_players(n):
    return set_ini_value(PATHS['gs_common'], 'ServerMaxUserNumber', str(n))

def set_monster_life(rate):
    return set_ini_value(PATHS['gs_common'], 'MonsterLifeRate', str(rate))

def set_non_pk(enabled=True):
    return set_ini_value(PATHS['gs_common'], 'NonPK', '1' if enabled else '0')

def set_pet_rate(pet, value):
    mapa = {'satan': 'PET_SATAN_RATE', 'angel': 'PET_ANGEL_RATE',
            'dinorant_atk': 'PET_DINORANT_ATTACK_RATE', 'dinorant_def': 'PET_DINORANT_DEFENSE_RATE'}
    var = mapa.get(pet, pet)
    return set_lua_value(PATHS['lua_defines'], var, str(value))

def set_max_reset(value):
    return set_lua_value(PATHS['lua_configs'], 'MAX_RESET', str(value))


# ===== RELATORIO =====

def relatorio_completo():
    return {
        'servidor': get_server_info(),
        'experiencia': get_exp_rates(),
        'joias': get_jewel_rates(),
        'pet_satan': read_lua_value(PATHS['lua_defines'], 'PET_SATAN_RATE'),
        'pet_angel': read_lua_value(PATHS['lua_defines'], 'PET_ANGEL_RATE'),
        'max_reset': read_lua_value(PATHS['lua_configs'], 'MAX_RESET'),
    }

def listar_arquivos():
    result = []
    for k, p in PATHS.items():
        result.append({'alias': k, 'arquivo': os.path.basename(p), 'existe': os.path.exists(p)})
    return result


if __name__ == "__main__":
    print("=== MuKaBum Config Module ===")
    ok = sum(1 for p in PATHS.values() if os.path.exists(p))
    print(f"Arquivos disponiveis: {ok}/{len(PATHS)}")
    print("\nRelatorio:")
    import json
    print(json.dumps(relatorio_completo(), indent=2, ensure_ascii=False))


# ===== GAMESERVER CS =====

def get_cs_info():
    cfg = read_ini(PATHS['cs_common']).get('GameServerInfo', {})
    return {
        'nome': cfg.get('ServerName'),
        'porta': cfg.get('ServerPort'),
        'code': cfg.get('ServerCode'),
        'max_players': cfg.get('ServerMaxUserNumber'),
        'lock': cfg.get('ServerLock'),
    }

def set_cs_lock(lock=True):
    return set_ini_value(PATHS['cs_common'], 'ServerLock', '1' if lock else '0')

def set_cs_max_players(n):
    return set_ini_value(PATHS['cs_common'], 'ServerMaxUserNumber', str(n))

def set_cs_value(param, value):
    return set_ini_value(PATHS['cs_common'], param, str(value))

def get_cs_value(param):
    return get_value('cs_common', param)

def relatorio_cs():
    return {'cs': get_cs_info(), 'gs': get_server_info()}


# ===== PATHS ADICIONAIS - Data/ =====
# Adicionar ao dict PATHS existente
PATHS.update({
    # CashShop
    'cashshop_package':  r'C:	akumi\MU_SERVER\Data\CashShop\CashShopPackage.txt',
    'cashshop_product':  r'C:	akumi\MU_SERVER\Data\CashShop\CashShopProduct.txt',
    # Character
    'char_default':      r'C:	akumi\MU_SERVER\Data\Character\DefaultClassInfo.txt',
    # Default
    'default_class':     r'C:	akumi\MU_SERVER\Data\Default\ClassInfo.txt',
    'default_map':       r'C:	akumi\MU_SERVER\Data\Default\MapInfo.txt',
    'default_pk':        r'C:	akumi\MU_SERVER\Data\Default\PkInfo.txt',
    # Event
    'event_blood':       r'C:	akumi\MU_SERVER\Data\Event\BloodCastle.dat',
    'event_chaos':       r'C:	akumi\MU_SERVER\Data\Event\ChaosCastle.dat',
    'event_devil':       r'C:	akumi\MU_SERVER\Data\Event\DevilSquare.dat',
    'event_invasion':    r'C:	akumi\MU_SERVER\Data\Event\InvasionManager.dat',
    'event_crywolf':     r'C:	akumi\MU_SERVER\Data\Event\Crywolf.dat',
    'event_castle':      r'C:	akumi\MU_SERVER\Data\Event\MuCastleData.dat',
    'event_imperial':    r'C:	akumi\MU_SERVER\Data\Event\ImperialGuardian.dat',
    'event_illusion':    r'C:	akumi\MU_SERVER\Data\Event\IllusionTemple.dat',
    'event_kanturu':     r'C:	akumi\MU_SERVER\Data\Event\Kanturu.dat',
    'event_bonus':       r'C:	akumi\MU_SERVER\Data\Event\BonusManager.dat',
    'event_entry':       r'C:	akumi\MU_SERVER\Data\Event\EventEntryDay.dat',
    # Hack
    'hack_packet':       r'C:	akumi\MU_SERVER\Data\Hack\HackPacketCheck.txt',
    'hack_skill':        r'C:	akumi\MU_SERVER\Data\Hack\HackSkillCheck.txt',
    # Mix
    'mix_success':       r'C:	akumi\MU_SERVER\Data\Mix\MixSuccessRate.txt',
    # Skill
    'skill_main':        r'C:	akumi\MU_SERVER\Data\Skill\Skill.txt',
    'skill_damage':      r'C:	akumi\MU_SERVER\Data\Skill\SkillDamage.txt',
    'skill_master':      r'C:	akumi\MU_SERVER\Data\Skill\MasterSkillTree.txt',
    # Quest
    'quest_main':        r'C:	akumi\MU_SERVER\Data\Quest\Quest.txt',
    'quest_objective':   r'C:	akumi\MU_SERVER\Data\Quest\QuestObjective.txt',
    'quest_reward':      r'C:	akumi\MU_SERVER\Data\Quest\QuestReward.txt',
    # Raiz Data
    'map_manager':       r'C:	akumi\MU_SERVER\Data\MapManager.txt',
    'shop_manager':      r'C:	akumi\MU_SERVER\Data\ShopManager.txt',
    'command_txt':       r'C:	akumi\MU_SERVER\Data\Command.txt',
    'mining':            r'C:	akumi\MU_SERVER\Data\Mining.txt',
    'effect':            r'C:	akumi\MU_SERVER\Data\Effect.txt',
    # Lua Scripts
    'lua_configs':       r'C:	akumi\MU_SERVER\Data\Scripts\Configs\Configs.lua',
    'lua_defines':       r'C:	akumi\MU_SERVER\Data\Scripts\Configs\Defines.lua',
    'lua_gm':            r'C:	akumi\MU_SERVER\Data\Scripts\Configs\GameMasterLevel.lua',
    'lua_boot':          r'C:	akumi\MU_SERVER\Data\Scripts\Systems\BootSystem.lua',
    'lua_gameserver':    r'C:	akumi\MU_SERVER\Data\Scripts\GameServer.lua',
    # Custom
    'custom_monster':    r'C:	akumi\MU_SERVER\Data\Custom\CustomMonster.txt',
    'custom_wing':       r'C:	akumi\MU_SERVER\Data\Custom\CustomWing.txt',
    'custom_mix':        r'C:	akumi\MU_SERVER\Data\Custom\CustomMix.txt',
    'custom_jewel':      r'C:	akumi\MU_SERVER\Data\Custom\CustomJewel.txt',
    'custom_quest':      r'C:	akumi\MU_SERVER\Data\Custom\CustomQuest.txt',
    'custom_npcquest':   r'C:	akumi\MU_SERVER\Data\Custom\CustomNpcQuest.txt',
    'custom_start':      r'C:	akumi\MU_SERVER\Data\Custom\CustomStartItem.txt',
    'custom_arena':      r'C:	akumi\MU_SERVER\Data\Custom\CustomArena.txt',
    'custom_combo':      r'C:	akumi\MU_SERVER\Data\Custom\CustomCombo.txt',
    'custom_lottery':    r'C:	akumi\MU_SERVER\Data\Custom\CustomOnlineLottery.txt',
    'custom_exchange':   r'C:	akumi\MU_SERVER\Data\Custom\CustomExchangeCoin.txt',
    'custom_ranking':    r'C:	akumi\MU_SERVER\Data\Custom\CustomRanking.txt',
    'custom_move':       r'C:	akumi\MU_SERVER\Data\Custom\CustomMove.txt',
    'custom_pick':       r'C:	akumi\MU_SERVER\Data\Custom\CustomPick.txt',
    'custom_drop':       r'C:	akumi\MU_SERVER\Data\Custom\CustomEventDrop.txt',
    'custom_wingmix':    r'C:	akumi\MU_SERVER\Data\Custom\CustomWingMix.txt',
    'custom_vip':        r'C:	akumi\MU_SERVER\Data\Custom\CustomBuyVip.txt',
    'custom_npcmove':    r'C:	akumi\MU_SERVER\Data\Custom\CustomNpcMove.txt',
    'custom_npccmd':     r'C:	akumi\MU_SERVER\Data\Custom\CustomNpcCommand.txt',
    'custom_death':      r'C:	akumi\MU_SERVER\Data\Custom\CustomDeathMessage.txt',
    'custom_quiz':       r'C:	akumi\MU_SERVER\Data\Custom\CustomQuiz.txt',
    'custom_top':        r'C:	akumi\MU_SERVER\Data\Custom\CustomTop.txt',
})


def get_eventitembag_list():
    import os
    bag_dir = r'C:	akumi\MU_SERVER\Data\EventItemBag'
    if not os.path.exists(bag_dir):
        return []
    files = os.listdir(bag_dir)
    return sorted([f for f in files if f.endswith('.txt')])


def get_shop_list():
    import os
    shop_dir = r'C:	akumi\MU_SERVER\Data\Shop'
    if not os.path.exists(shop_dir):
        return []
    return sorted(os.listdir(shop_dir))


def read_eventitembag(index):
    import os
    bag_dir = r'C:	akumi\MU_SERVER\Data\EventItemBag'
    files = sorted([f for f in os.listdir(bag_dir) if f.endswith('.txt')])
    for f in files:
        if f.startswith(str(index).zfill(3)):
            with open(os.path.join(bag_dir, f), encoding='utf-8', errors='ignore') as fp:
                return fp.read()
    return None


def read_shop(index):
    import os
    shop_dir = r'C:	akumi\MU_SERVER\Data\Shop'
    files = sorted(os.listdir(shop_dir))
    for f in files:
        if f.startswith(str(index).zfill(3)):
            with open(os.path.join(shop_dir, f), encoding='utf-8', errors='ignore') as fp:
                return fp.read()
    return None
