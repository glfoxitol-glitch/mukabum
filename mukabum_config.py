"""
MuKaBum Server Config Module
Leitura e edicao dos arquivos de configuracao do servidor MU Online Season 6 Takumi

Arquivos suportados:
- ConnectServer.ini
- DataServer.ini
- JoinServer.ini
- GameServerInfo - Common.dat (e outros .dat do GameServer)
- GameServerInfo - Custom.dat
- GameServerInfo - Event.dat
- GameServerInfo - Character.dat
- GameServerInfo - Command.dat
- GameServerInfo - Skill.dat
- GameServerInfo - ChaosMix.dat
"""
import configparser
import shutil
import os
import re
from datetime import datetime

# Caminhos dos arquivos de configuracao
PATHS = {
    'connect': r'C:\takumi\MU_SERVER\1.- ConnectServer\Data\ConnectServer.ini',
    'data': r'C:\takumi\MU_SERVER\2.- DataServer\Data\DataServer.ini',
    'join': r'C:\takumi\MU_SERVER\3.- JoinServer\Data\JoinServer.ini',
    'common': r'C:\takumi\MU_SERVER\4.- GameServer\Data\GameServerInfo - Common.dat',
    'custom': r'C:\takumi\MU_SERVER\4.- GameServer\Data\GameServerInfo - Custom.dat',
    'event': r'C:\takumi\MU_SERVER\4.- GameServer\Data\GameServerInfo - Event.dat',
    'character': r'C:\takumi\MU_SERVER\4.- GameServer\Data\GameServerInfo - Character.dat',
    'command': r'C:\takumi\MU_SERVER\4.- GameServer\Data\GameServerInfo - Command.dat',
    'skill': r'C:\takumi\MU_SERVER\4.- GameServer\Data\GameServerInfo - Skill.dat',
    'chaosmix': r'C:\takumi\MU_SERVER\4.- GameServer\Data\GameServerInfo - ChaosMix.dat',
    'cs_common': r'C:\takumi\MU_SERVER\5.- GameServerCS\DATA\GameServerInfo - Common.dat',
}


def _read_ini(path):
    """Lê arquivo .ini/.dat preservando comentarios"""
    config = {}
    current_section = 'DEFAULT'
    
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            stripped = line.strip()
            if not stripped or stripped.startswith(';') or stripped.startswith('//'):
                continue
            if stripped.startswith('[') and stripped.endswith(']'):
                current_section = stripped[1:-1]
                config[current_section] = {}
            elif '=' in stripped:
                key, _, value = stripped.partition('=')
                key = key.strip()
                value = value.split(';')[0].split('//')[0].strip()
                if current_section not in config:
                    config[current_section] = {}
                config[current_section][key] = value
    return config


def _write_config_value(path, section, key, new_value):
    """Altera valor especifico no arquivo preservando formato original"""
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
    
    # Backup
    backup = path + f'.bak_{datetime.now().strftime("%Y%m%d_%H%M%S")}'
    shutil.copy2(path, backup)
    
    # Substituir valor
    pattern = rf'^({re.escape(key)}\s*=\s*)(.*)$'
    new_content = re.sub(pattern, rf'\g<1>{new_value}', content, flags=re.MULTILINE)
    
    if new_content == content:
        return f"Chave '{key}' nao encontrada em {os.path.basename(path)}"
    
    with open(path, 'w', encoding='utf-8') as f:
        f.write(new_content)
    
    return f"'{key}' = '{new_value}' em {os.path.basename(path)} (backup: {os.path.basename(backup)})"


# ===== LEITURA =====

def get_connect_config():
    """Retorna configuracoes do ConnectServer"""
    return _read_ini(PATHS['connect'])

def get_data_config():
    """Retorna configuracoes do DataServer"""
    return _read_ini(PATHS['data'])

def get_join_config():
    """Retorna configuracoes do JoinServer"""
    return _read_ini(PATHS['join'])

def get_game_config(section='common'):
    """Retorna configuracoes do GameServer"""
    path = PATHS.get(section)
    if not path or not os.path.exists(path):
        return {'error': f'Arquivo {section} nao encontrado'}
    return _read_ini(path)

def get_all_configs():
    """Retorna todas as configuracoes de todos os servidores"""
    return {
        'connect': get_connect_config(),
        'data': get_data_config(),
        'join': get_join_config(),
        'game_common': get_game_config('common'),
    }


# ===== CONFIGURACOES RAPIDAS =====

def get_exp_rates():
    """Retorna taxas de experiencia atuais"""
    config = get_game_config('common')
    gs = config.get('GameServerInfo', {})
    return {
        'AL0': gs.get('AddExperienceRate_AL0', '?'),
        'AL1': gs.get('AddExperienceRate_AL1', '?'),
        'AL2': gs.get('AddExperienceRate_AL2', '?'),
        'AL3': gs.get('AddExperienceRate_AL3', '?'),
        'master_AL0': gs.get('AddMasterExperienceRate_AL0', '?'),
        'master_AL1': gs.get('A7dMasterExperienceRate_AL1', '?'),
        'master_AL2': gs.get('AddMasterExperienceRate_AL2', '?'),
        'master_AL3': gs.get('AddMasterExperienceRate_AL3', '?'),
    }

def get_server_info():
    """Retorna informacoes basicas do servidor"""
    config = get_game_config('common')
    gs = config.get('GameServerInfo', {})
    return {
        'nome': gs.get('ServerName', '?'),
        'codigo': gs.get('ServerCode', '?'),
        'porta': gs.get('ServerPort', '?'),
        'max_players': gs.get('ServerMaxUserNumber', '?'),
        'max_level': gs.get('MaxLevelCharacter', '?'),
        'versao': gs.get('ServerVersion', '?'),
        'bloqueado': gs.get('ServerLock', '0'),
    }

def get_pk_settings():
    """Retorna configuracoes de PK"""
    config = get_game_config('common')
    gs = config.get('GameServerInfo', {})
    return {
        'non_pk': gs.get('NonPK', '?'),
        'pk_limit_free': gs.get('PKLimitFree', '?'),
        'pk_down_time1': gs.get('PKDownTime1', '?'),
        'pk_down_time2': gs.get('PKDownTime2', '?'),
        'pk_item_drop': gs.get('PkItemDropSwitch', '?'),
    }

def get_drop_settings():
    """Retorna configuracoes de drop"""
    config = get_game_config('common')
    gs = config.get('GameServerInfo', {})
    return {
        'item_drop_rate_AL0': gs.get('ItemDropRate_AL0', '?'),
        'item_drop_rate_AL1': gs.get('ItemDropRate_AL1', '?'),
        'item_drop_rate_AL2': gs.get('ItemDropRate_AL2', '?'),
        'item_drop_rate_AL3': gs.get('ItemDropRate_AL3', '?'),
        'money_drop_AL0': gs.get('MoneyAmountDropRate_AL0', '?'),
        'item_drop_time': gs.get('ItemDropTime', '?'),
    }

def get_jewel_rates():
    """Retorna taxas de joia"""
    config = get_game_config('common')
    gs = config.get('GameServerInfo', {})
    return {
        'soul_AL0': gs.get('SoulSuccessRate_AL0', '?'),
        'soul_AL1': gs.get('SoulSuccessRate_AL1', '?'),
        'soul_AL2': gs.get('SoulSuccessRate_AL2', '?'),
        'soul_AL3': gs.get('SoulSuccessRate_AL3', '?'),
        'life_AL0': gs.get('LifeSuccessRate_AL0', '?'),
        'life_AL3': gs.get('LifeSuccessRate_AL3', '?'),
        'harmony_AL0': gs.get('HarmonySuccessRate_AL0', '?'),
    }


# ===== ALTERACOES =====

def set_exp_rate(account_level, value, master=False):
    """Altera taxa de experiencia para um account level"""
    if master:
        key = f'AddMasterExperienceRate_AL{account_level}'
        if account_level == 1:
            key = 'A7dMasterExperienceRate_AL1'  # typo no arquivo original
    else:
        key = f'AddExperienceRate_AL{account_level}'
    return _write_config_value(PATHS['common'], 'GameServerInfo', key, str(value))

def set_all_exp_rates(value):
    """Altera taxa de exp para todos os account levels"""
    results = []
    for al in range(4):
        results.append(set_exp_rate(al, value))
    return results

def set_server_lock(locked=True):
    """Bloqueia ou desbloqueia o servidor"""
    return _write_config_value(PATHS['common'], 'GameServerInfo', 'ServerLock', '1' if locked else '0')

def set_max_players(value):
    """Altera numero maximo de jogadores"""
    return _write_config_value(PATHS['common'], 'GameServerInfo', 'ServerMaxUserNumber', str(value))

def set_drop_rate(account_level, value):
    """Altera taxa de drop de itens"""
    key = f'ItemDropRate_AL{account_level}'
    return _write_config_value(PATHS['common'], 'GameServerInfo', key, str(value))

def set_jewel_rate(jewel_type, account_level, value):
    """Altera taxa de sucesso de joia (soul, life, harmony)"""
    keys = {
        'soul': 'SoulSuccessRate',
        'life': 'LifeSuccessRate',
        'harmony': 'HarmonySuccessRate',
    }
    key = f"{keys.get(jewel_type, jewel_type)}_AL{account_level}"
    return _write_config_value(PATHS['common'], 'GameServerInfo', key, str(value))

def set_non_pk(enabled=True):
    """Ativa ou desativa modo NonPK (sem PK no servidor)"""
    return _write_config_value(PATHS['common'], 'GameServerInfo', 'NonPK', '1' if enabled else '0')

def set_monster_life_rate(value):
    """Altera multiplicador de vida dos monstros"""
    return _write_config_value(PATHS['common'], 'GameServerInfo', 'MonsterLifeRate', str(value))

def set_config_value(file_key, key, value):
    """Altera qualquer valor em qualquer arquivo de configuracao"""
    path = PATHS.get(file_key)
    if not path:
        return f"Arquivo '{file_key}' nao reconhecido. Opcoes: {list(PATHS.keys())}"
    if not os.path.exists(path):
        return f"Arquivo nao encontrado: {path}"
    return _write_config_value(path, None, key, str(value))

def get_config_value(file_key, key):
    """Busca valor especifico em arquivo de configuracao"""
    path = PATHS.get(file_key)
    if not path or not os.path.exists(path):
        return None
    config = _read_ini(path)
    for section in config.values():
        if key in section:
            return section[key]
    return None


# ===== RELATORIO =====

def relatorio_servidor():
    """Relatorio completo de configuracoes do servidor"""
    info = get_server_info()
    exp = get_exp_rates()
    pk = get_pk_settings()
    drop = get_drop_settings()
    jewel = get_jewel_rates()
    
    return {
        'servidor': info,
        'experiencia': exp,
        'pk': pk,
        'drop': drop,
        'joias': jewel,
    }

def listar_configs_disponiveis():
    """Lista todos os arquivos de configuracao e seus caminhos"""
    result = []
    for key, path in PATHS.items():
        exists = os.path.exists(path)
        result.append({'chave': key, 'caminho': path, 'existe': exists})
    return result


if __name__ == "__main__":
    print("=== MuKaBum Config Module ===")
    print("\nArquivos de configuracao:")
    for cfg in listar_configs_disponiveis():
        status = "OK" if cfg['existe'] else "FALTA"
        print(f"  [{status}] {cfg['chave']}: {cfg['caminho']}")
    
    print("\nInfo do servidor:")
    info = get_server_info()
    for k, v in info.items():
        print(f"  {k}: {v}")
    
    print("\nTaxas de exp:")
    exp = get_exp_rates()
    for k, v in exp.items():
        print(f"  {k}: {v}x")
    
    print("\nTaxas de joia:")
    jewel = get_jewel_rates()
    for k, v in jewel.items():
        print(f"  {k}: {v}%")
