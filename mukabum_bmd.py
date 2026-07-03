"""
mukabum_bmd.py - Integração BmdDec.exe com o Hermes
Usa AutoHotkey v2 para controlar a GUI do BmdDec

BmdDec.exe: C:\\BmdDec.exe
AHK v2:     C:\\Program Files\\AutoHotkey\\v2\\AutoHotkey64.exe

Estrutura do menu do BmdDec:
  Decrypt (BMD -> TXT): EX603 > Text.bmd  (clica direto no BMD)
  Encrypt (TXT -> BMD): EX603 > Encrypt > Text.txt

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

BMDDEC_EXE = r"C:\BmdDec.exe"
AHK_EXE    = r"C:\Program Files\AutoHotkey\v2\AutoHotkey64.exe"
AHK_DIR    = r"C:\temp"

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


class BmdDec:
    def __init__(self, exe_path=BMDDEC_EXE, ahk_exe=AHK_EXE):
        self.exe_path = exe_path
        self.ahk_exe  = ahk_exe
        self.work_dir = os.path.dirname(os.path.abspath(exe_path))

        if not os.path.exists(exe_path):
            raise FileNotFoundError(f"BmdDec.exe nao encontrado: {exe_path}")
        if not os.path.exists(ahk_exe):
            raise FileNotFoundError(f"AutoHotkey nao encontrado: {ahk_exe}")

        os.makedirs(AHK_DIR, exist_ok=True)

    def _gerar_ahk_decrypt(self, versao, bmd_name, bmd_path):
        """AHK v2 para decrypt: EX603 > Text.bmd > seleciona arquivo > Enter"""
        ahk_path = os.path.join(AHK_DIR, "bmddec_decrypt.ahk")
        script = (
            "; BmdDec decrypt - " + versao + "/" + bmd_name + "\n"
            "#Requires AutoHotkey v2.0\n"
            "\n"
            "Run \"" + self.exe_path + "\"\n"
            "Sleep 3000\n"
            "WinActivate \"BmdDec\"\n"
            "Sleep 2000\n"
            "WinMenuSelectItem \"BmdDec\",,\"" + versao + "\",\"" + bmd_name + "\"\n"
            "Sleep 5000\n"
            "Send \"" + bmd_path.replace("\\", "\\\\") + "\"\n"
            "Send \"{Enter}\"\n"
            "Sleep 4000\n"
            "WinClose \"BmdDec\"\n"
        )
        with open(ahk_path, "w", encoding="utf-8") as f:
            f.write(script)
        return ahk_path

    def _gerar_ahk_encrypt(self, versao, bmd_name, txt_path):
        """AHK v2 para encrypt: EX603 > Encrypt > Text.txt > seleciona arquivo > Enter"""
        txt_name = BMD_MAP[versao][bmd_name]
        ahk_path = os.path.join(AHK_DIR, "bmddec_encrypt.ahk")
        script = (
            "; BmdDec encrypt - " + versao + "/" + bmd_name + "\n"
            "#Requires AutoHotkey v2.0\n"
            "\n"
            "Run \"" + self.exe_path + "\"\n"
            "Sleep 3000\n"
            "WinActivate \"BmdDec\"\n"
            "Sleep 2000\n"
            "WinMenuSelectItem \"BmdDec\",,\"" + versao + "\",\"Encrypt\",\"" + txt_name + "\"\n"
            "Sleep 5000\n"
            "Send \"" + txt_path.replace("\\", "\\\\") + "\"\n"
            "Send \"{Enter}\"\n"
            "Sleep 4000\n"
            "WinClose \"BmdDec\"\n"
        )
        with open(ahk_path, "w", encoding="utf-8") as f:
            f.write(script)
        return ahk_path

    def _rodar_ahk(self, ahk_path, timeout=30):
        result = subprocess.run(
            [self.ahk_exe, ahk_path],
            timeout=timeout,
            capture_output=True
        )
        time.sleep(2)
        return result

    def decrypt(self, versao, bmd_name, bmd_path):
        versao = versao.upper()
        self._validar(versao, bmd_name)
        ahk_path = self._gerar_ahk_decrypt(versao, bmd_name, bmd_path)
        self._rodar_ahk(ahk_path)
        txt_name = BMD_MAP[versao][bmd_name]
        txt_path = os.path.join(self.work_dir, txt_name)
        if not os.path.exists(txt_path):
            raise FileNotFoundError(f"TXT nao gerado. Esperado: {txt_path}")
        logger.info(f"[BmdDec] Decrypt OK: {bmd_name} -> {txt_path}")
        return txt_path

    def encrypt(self, versao, bmd_name, txt_path, bmd_destino=None):
        versao = versao.upper()
        self._validar(versao, bmd_name)
        ahk_path = self._gerar_ahk_encrypt(versao, bmd_name, txt_path)
        self._rodar_ahk(ahk_path)
        bmd_gerado = os.path.join(self.work_dir, bmd_name.split("(")[0])
        if not os.path.exists(bmd_gerado):
            raise FileNotFoundError(f"BMD nao gerado: {bmd_gerado}")
        if bmd_destino and bmd_destino != bmd_gerado:
            if os.path.exists(bmd_destino):
                shutil.copy2(bmd_destino, bmd_destino + ".bak")
            shutil.copy2(bmd_gerado, bmd_destino)
        logger.info(f"[BmdDec] Encrypt OK -> {bmd_name}")
        return bmd_destino or bmd_gerado

    def editar_bmd(self, versao, bmd_name, bmd_path, funcao_edicao, bmd_destino=None):
        txt_path = self.decrypt(versao, bmd_name, bmd_path)
        conteudo = self.read_txt(txt_path)
        novo     = funcao_edicao(conteudo)
        self.write_txt(txt_path, novo)
        return self.encrypt(versao, bmd_name, txt_path, bmd_destino or bmd_path)

    def read_txt(self, txt_path):
        for enc in ["utf-8-sig", "utf-8", "latin-1", "cp1252"]:
            try:
                with open(txt_path, "r", encoding=enc) as f:
                    return f.read()
            except (UnicodeDecodeError, LookupError):
                continue
        raise UnicodeDecodeError(f"Nao foi possivel ler: {txt_path}")

    def write_txt(self, txt_path, conteudo, encoding="utf-8"):
        with open(txt_path, "w", encoding=encoding) as f:
            f.write(conteudo)

    def _validar(self, versao, bmd_name):
        if versao not in BMD_MAP:
            raise ValueError(f"Versao invalida: {versao}. Use: {list(BMD_MAP.keys())}")
        if bmd_name not in BMD_MAP[versao]:
            raise ValueError(f"BMD \'{bmd_name}\' nao existe em {versao}.")

    def relatorio(self):
        linhas = ["=== BMDs Suportados (BmdDec) ===\n"]
        for versao, bmds in BMD_MAP.items():
            linhas.append(f"\n[{versao}] - {len(bmds)} arquivos:")
            for bmd, txt in bmds.items():
                linhas.append(f"  {bmd:45s} -> {txt}")
        return "\n".join(linhas)


if __name__ == "__main__":
    bmd = BmdDec()
    print(bmd.relatorio())
