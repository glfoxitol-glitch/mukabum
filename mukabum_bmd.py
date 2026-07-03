"""
mukabum_bmd.py - Integração BmdDec.exe com o Hermes
Usa AutoHotkey para controlar a GUI do BmdDec (32-bit) a partir do Python (64-bit)

BmdDec.exe: C:\BmdDec.exe
AHK:        C:\Program Files\AutoHotkey\AutoHotkey.exe

BMDs suportados:
  EX603 (24): Text, Item, Skill, Filter, FilterName, BuffEffect, SocketItem, Mix,
               MonsterSkill, Movereq, Minimap, Dialog, ItemSetOption(256), ItemSetType,
               JewelOfHarmonyOption, Gate, ServerList, QuestWords, QuestProgress,
               ItemAddOption, MasterSkillTreeData, MasterSkillToolTip, ItemToolTip,
               ItemLevelTooltip, ItemTextTooltip(1024)
  EX702 (8):  Item, Skill, Mix, PentagramJewelOptionValue, NpcName, Serverlist,
               InfoTooltipText, HelpData
  EX803 (6):  ArcaBattleScript, Item, ItemTRSData, ExcellentOption, Minimap, PentagramOption
  EX1202 (2): ServerList, Item
"""

import os
import shutil
import subprocess
import time
import logging

logger = logging.getLogger(__name__)

# Caminho do BmdDec e AHK
BMDDEC_EXE = r"C:\BmdDec.exe"
AHK_EXE    = r"C:\Program Files\AutoHotkey\AutoHotkey.exe"
AHK_DIR    = r"C:\temp"

# Mapeamento BMD → TXT por versão
BMD_MAP = {
    "EX603": {
        "Text.bmd":                  "Text.txt",
        "Item.bmd":                  "Item.txt",
        "Skill.bmd":                 "Skill.txt",
        "Filter.bmd":                "Filter.txt",
        "FilterName.bmd":            "FilterName.txt",
        "BuffEffect.bmd":            "BuffEffect.txt",
        "SocketItem.bmd":            "SocketOption.txt",
        "Mix.bmd":                   "Mix.txt",
        "MonsterSkill.bmd":          "MonsterSkill.txt",
        "Movereq.bmd":               "Movereq.txt",
        "Minimap.bmd":               "Minimap.txt",
        "Dialog.bmd":                "Dialog.txt",
        "ItemSetOption.bmd(256)":    "ItemSetOption.txt",
        "ItemSetType.bmd":           "ItemSetType.txt",
        "JewelOfHarmonyOption.bmd":  "JewelOfHarmonyOption.txt",
        "Gate.bmd":                  "Gate.txt",
        "ServerList.bmd":            "ServerList.txt",
        "QuestWords.bmd":            "QuestWords.txt",
        "QuestProgress.bmd":         "QuestProgress.txt",
        "ItemAddOption.bmd":         "ItemAddOption.txt",
        "MasterSkillTreeData.bmd":   "MasterSkillTreeData.txt",
        "MasterSkillToolTip.bmd":    "MasterSkillToolTip.txt",
        "ItemToolTip.bmd":           "ItemToolTip.txt",
        "ItemLevelTooltip.bmd":      "ItemLevelTooltip.txt",
        "ItemTextTooltip.bmd(1024)": "ItemTextTooltip.txt",
    },
    "EX702": {
        "Item.bmd":                      "Item.txt",
        "Skill.bmd":                     "Skill.txt",
        "Mix.bmd":                       "Mix.txt",
        "PentagramJewelOptionValue.bmd": "PentagramJewelOptionValue.txt",
        "NpcName.bmd":                   "NpcName.txt",
        "Serverlist.bmd":                "Serverlist.txt",
        "InfoTooltipText.bmd":           "InfoTooltipText.txt",
        "HelpData.bmd":                  "HelpData.txt",
    },
    "EX803": {
        "ArcaBattleScript.bmd": "ArcaBattleScript.txt",
        "Item.bmd":             "Item.txt",
        "ItemTRSData.bmd":      "ItemTRSData.txt",
        "ExcellentOption.bmd":  "ExcellentOption.txt",
        "Minimap.bmd":          "Minimap.txt",
        "PentagramOption.bmd":  "PentagramOption.txt",
    },
    "EX1202": {
        "ServerList.bmd": "ServerList.txt",
        "Item.bmd":       "Item.txt",
    },
}

# Índice do menu de cada BMD (posição no submenu Decrypt/Encrypt)
# Ordem exata conforme aparece no BmdDec
MENU_INDEX = {
    "EX603": {
        "Text.bmd": 1, "Item.bmd": 2, "Skill.bmd": 3, "Filter.bmd": 4,
        "FilterName.bmd": 5, "BuffEffect.bmd": 6, "SocketItem.bmd": 7,
        "Mix.bmd": 8, "MonsterSkill.bmd": 9, "Movereq.bmd": 10,
        "Minimap.bmd": 11, "Dialog.bmd": 12, "ItemSetOption.bmd(256)": 13,
        "ItemSetType.bmd": 14, "JewelOfHarmonyOption.bmd": 15, "Gate.bmd": 16,
        "ServerList.bmd": 17, "QuestWords.bmd": 18, "QuestProgress.bmd": 19,
        "ItemAddOption.bmd": 20, "MasterSkillTreeData.bmd": 21,
        "MasterSkillToolTip.bmd": 22, "ItemToolTip.bmd": 23,
        "ItemLevelTooltip.bmd": 24, "ItemTextTooltip.bmd(1024)": 25,
    },
    "EX702": {
        "Item.bmd": 1, "Skill.bmd": 2, "Mix.bmd": 3,
        "PentagramJewelOptionValue.bmd": 4, "NpcName.bmd": 5,
        "Serverlist.bmd": 6, "InfoTooltipText.bmd": 7, "HelpData.bmd": 8,
    },
    "EX803": {
        "ArcaBattleScript.bmd": 1, "Item.bmd": 2, "ItemTRSData.bmd": 3,
        "ExcellentOption.bmd": 4, "Minimap.bmd": 5, "PentagramOption.bmd": 6,
    },
    "EX1202": {
        "ServerList.bmd": 1, "Item.bmd": 2,
    },
}

# Índice do menu principal (EX603=1, EX702=2, EX803=3, EX1202=4)
VERSAO_INDEX = {"EX603": 1, "EX702": 2, "EX803": 3, "EX1202": 4}


class BmdDec:
    def __init__(self, exe_path: str = BMDDEC_EXE, ahk_exe: str = AHK_EXE):
        self.exe_path = exe_path
        self.ahk_exe  = ahk_exe
        self.work_dir = os.path.dirname(exe_path) or "C:\\"

        if not os.path.exists(exe_path):
            raise FileNotFoundError(f"BmdDec.exe não encontrado: {exe_path}")
        if not os.path.exists(ahk_exe):
            raise FileNotFoundError(f"AutoHotkey não encontrado: {ahk_exe}")

        os.makedirs(AHK_DIR, exist_ok=True)

    def _gerar_ahk(self, versao: str, bmd_name: str, operacao: str, bmd_local: str) -> str:
        """Gera script AHK para controlar o BmdDec via menu."""
        versao_idx = VERSAO_INDEX[versao]
        bmd_idx    = MENU_INDEX[versao][bmd_name]

        # Monta os downs para navegar até o item correto
        # Menu principal: EX603, EX702, EX803, EX1202
        # Dentro de cada: Decrypt (1º item) ou Encrypt (2º item)
        # Depois os BMDs na ordem

        # Operacao: decrypt = primeiro submenu, encrypt = segundo submenu
        op_down = 1 if operacao == "decrypt" else 2

        # Downs para chegar no menu da versão
        versao_downs = "\n".join(["Send, {Down}"] * (versao_idx - 1)) if versao_idx > 1 else ""

        # Downs para chegar em Decrypt ou Encrypt
        op_downs = "\n".join(["Send, {Down}"] * (op_down - 1)) if op_down > 1 else ""

        # Downs para chegar no BMD específico
        bmd_downs = "\n".join(["Send, {Down}"] * (bmd_idx - 1)) if bmd_idx > 1 else ""

        ahk_script = f"""
; BmdDec automator - {operacao} {versao}/{bmd_name}
#NoEnv
SetWorkingDir, {self.work_dir}

; Inicia o BmdDec
Run, {self.exe_path}
WinWait, BmdDec,, 10
WinActivate, BmdDec
Sleep, 1500

; Coloca o arquivo no campo File
ControlSetText, Edit1, {bmd_local}, BmdDec
Sleep, 500

; Abre o menu da versão ({versao})
Send, !{self._versao_letra(versao)}
Sleep, 600

; Navega até Decrypt ou Encrypt
{op_downs}
Send, {{Right}}
Sleep, 400

; Navega até o BMD ({bmd_name} = posição {bmd_idx})
{bmd_downs}
Send, {{Enter}}
Sleep, 3000

; Fecha o BmdDec
WinClose, BmdDec
"""
        ahk_path = os.path.join(AHK_DIR, f"bmddec_{operacao}.ahk")
        with open(ahk_path, "w", encoding="utf-8") as f:
            f.write(ahk_script)
        return ahk_path

    def _versao_letra(self, versao: str) -> str:
        """Retorna a letra do menu Alt+? para cada versão."""
        # Alt+E = EX603, Alt+7 = EX702, Alt+8 = EX803, Alt+1 = EX1202
        mapa = {"EX603": "e", "EX702": "7", "EX803": "8", "EX1202": "1"}
        return mapa.get(versao, "e")

    def _rodar_ahk(self, ahk_path: str, timeout: int = 15):
        """Executa o script AHK e aguarda conclusão."""
        result = subprocess.run(
            [self.ahk_exe, ahk_path],
            timeout=timeout,
            capture_output=True
        )
        time.sleep(2)
        return result

    def decrypt(self, versao: str, bmd_name: str, bmd_path: str) -> str:
        """
        Descriptografa um BMD e retorna o caminho do TXT gerado.

        versao:   "EX603", "EX702", "EX803" ou "EX1202"
        bmd_name: nome exato do BMD (ex: "Text.bmd")
        bmd_path: caminho completo do arquivo BMD
        """
        versao = versao.upper()
        self._validar(versao, bmd_name)

        # Copia BMD para pasta de trabalho do BmdDec
        bmd_local = os.path.join(self.work_dir, bmd_name.split("(")[0])
        shutil.copy2(bmd_path, bmd_local)
        logger.info(f"[BmdDec] BMD copiado para: {bmd_local}")

        # Gera e roda o AHK
        ahk_path = self._gerar_ahk(versao, bmd_name, "decrypt", bmd_local)
        self._rodar_ahk(ahk_path)

        # Localiza o TXT gerado
        txt_name = BMD_MAP[versao][bmd_name]
        txt_path = os.path.join(self.work_dir, txt_name)

        if not os.path.exists(txt_path):
            # Tenta na pasta do BMD original
            txt_path2 = os.path.join(os.path.dirname(bmd_path), txt_name)
            if os.path.exists(txt_path2):
                txt_path = txt_path2
            else:
                raise FileNotFoundError(
                    f"TXT não gerado. Verificar:\n"
                    f"  {txt_path}\n"
                    f"  {txt_path2}"
                )

        logger.info(f"[BmdDec] Decrypt OK: {bmd_name} → {txt_path}")
        return txt_path

    def encrypt(self, versao: str, bmd_name: str, txt_path: str, bmd_destino: str = None) -> str:
        """Re-encripta um TXT de volta para BMD."""
        versao = versao.upper()
        self._validar(versao, bmd_name)

        # Copia TXT para pasta de trabalho
        txt_name  = BMD_MAP[versao][bmd_name]
        txt_local = os.path.join(self.work_dir, txt_name)
        if txt_path != txt_local:
            shutil.copy2(txt_path, txt_local)

        # Gera e roda o AHK
        ahk_path = self._gerar_ahk(versao, bmd_name, "encrypt", txt_local)
        self._rodar_ahk(ahk_path)

        # Localiza o BMD gerado
        bmd_gerado = os.path.join(self.work_dir, bmd_name.split("(")[0])

        if not os.path.exists(bmd_gerado):
            raise FileNotFoundError(f"BMD não gerado: {bmd_gerado}")

        # Copia para destino e faz backup
        if bmd_destino and bmd_destino != bmd_gerado:
            if os.path.exists(bmd_destino):
                shutil.copy2(bmd_destino, bmd_destino + ".bak")
                logger.info(f"[BmdDec] Backup: {bmd_destino}.bak")
            shutil.copy2(bmd_gerado, bmd_destino)

        logger.info(f"[BmdDec] Encrypt OK: {txt_name} → {bmd_name}")
        return bmd_destino or bmd_gerado

    def editar_bmd(self, versao: str, bmd_name: str, bmd_path: str,
                   funcao_edicao, bmd_destino: str = None) -> str:
        """
        Fluxo completo: decrypt → editar → encrypt.

        funcao_edicao: função que recebe o TXT (str) e retorna o TXT modificado (str)

        Exemplo:
            def editar(txt):
                return txt.replace("Espada Antiga", "Espada Lendária")

            bmd.editar_bmd("EX603", "Item.bmd",
                           r"C:\\takumi\\CLIENT\\Data\\Local\\Por\\Item.bmd",
                           editar)
        """
        txt_path    = self.decrypt(versao, bmd_name, bmd_path)
        conteudo    = self.read_txt(txt_path)
        novo        = funcao_edicao(conteudo)
        self.write_txt(txt_path, novo)
        return self.encrypt(versao, bmd_name, txt_path, bmd_destino or bmd_path)

    def read_txt(self, txt_path: str) -> str:
        """Lê TXT descriptografado com detecção automática de encoding."""
        for enc in ["utf-8-sig", "utf-8", "latin-1", "cp1252"]:
            try:
                with open(txt_path, "r", encoding=enc) as f:
                    return f.read()
            except (UnicodeDecodeError, LookupError):
                continue
        raise UnicodeDecodeError(f"Não foi possível ler: {txt_path}")

    def write_txt(self, txt_path: str, conteudo: str, encoding: str = "utf-8"):
        """Salva TXT editado."""
        with open(txt_path, "w", encoding=encoding) as f:
            f.write(conteudo)

    def _validar(self, versao: str, bmd_name: str):
        if versao not in BMD_MAP:
            raise ValueError(f"Versão inválida: {versao}. Use: {list(BMD_MAP.keys())}")
        if bmd_name not in BMD_MAP[versao]:
            raise ValueError(f"BMD '{bmd_name}' não existe em {versao}.")

    def relatorio(self) -> str:
        """Lista todos os BMDs suportados."""
        linhas = ["=== BMDs Suportados (BmdDec) ===\n"]
        for versao, bmds in BMD_MAP.items():
            linhas.append(f"\n[{versao}] — {len(bmds)} arquivos:")
            for bmd, txt in bmds.items():
                linhas.append(f"  {bmd:45s} → {txt}")
        return "\n".join(linhas)


if __name__ == "__main__":
    bmd = BmdDec()
    print(bmd.relatorio())
