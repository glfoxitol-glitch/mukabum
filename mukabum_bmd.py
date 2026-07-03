"""
mukabum_bmd.py - Integração BmdDec.exe com o Hermes
Usa AutoHotkey v2 para controlar a GUI do BmdDec via nome de menu (sem coordenadas)

BmdDec.exe: C:\BmdDec.exe
AHK v2:     C:\Program Files\AutoHotkey\v2\AutoHotkey64.exe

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
    def __init__(self, exe_path: str = BMDDEC_EXE, ahk_exe: str = AHK_EXE):
        self.exe_path = exe_path
        self.ahk_exe  = ahk_exe
        self.work_dir = os.path.dirname(os.path.abspath(exe_path))

        if not os.path.exists(exe_path):
            raise FileNotFoundError(f"BmdDec.exe não encontrado: {exe_path}")
        if not os.path.exists(ahk_exe):
            raise FileNotFoundError(f"AutoHotkey não encontrado: {ahk_exe}")

        os.makedirs(AHK_DIR, exist_ok=True)

    def _gerar_ahk(self, versao: str, bmd_name: str, operacao: str, bmd_local: str) -> str:
        """
        Gera script AHK v2 usando WinMenuSelectItem — mesma abordagem dos reloads AHK.
        Navega pelo menu pelo nome exato do item, sem coordenadas.
        """
        # Nome do submenu: "Decrypt" ou "Encrypt"
        submenu = "Decrypt" if operacao == "decrypt" else "Encrypt"

        # Nome do BMD no menu (sem sufixo de tamanho como (256) ou (1024))
        bmd_menu = bmd_name

        # Caminho do arquivo a ser selecionado no diálogo
        bmd_local_win = bmd_local.replace("/", "\\")

        ahk_script = f"""; BmdDec automator v2 - {operacao} {versao}/{bmd_name}
#Requires AutoHotkey v2.0

; Inicia o BmdDec
Run "{self.exe_path}"
WinWait "BmdDec",, 10
WinActivate "BmdDec"
Sleep 1500

; Seleciona o menu pelo nome exato: Versao > Decrypt/Encrypt > BMD
WinMenuSelectItem "BmdDec",, "{versao}", "{submenu}", "{bmd_menu}"
Sleep 1000

; Aguarda a janela de abrir arquivo aparecer
WinWait "Abrir",, 5
if WinExist("Abrir") {{
    WinActivate "Abrir"
    Sleep 500
    ; Digita o caminho completo do arquivo no campo de nome
    ControlSetText "{bmd_local_win}", "Edit1", "Abrir"
    Sleep 300
    ; Pressiona Enter para confirmar
    ControlSend "{{Enter}}", "Edit1", "Abrir"
    Sleep 4000
}} else {{
    ; Tenta com nome em inglês (Open)
    WinWait "Open",, 3
    if WinExist("Open") {{
        WinActivate "Open"
        Sleep 500
        ControlSetText "{bmd_local_win}", "Edit1", "Open"
        Sleep 300
        ControlSend "{{Enter}}", "Edit1", "Open"
        Sleep 4000
    }}
}}

; Fecha o BmdDec
WinClose "BmdDec"
"""
        ahk_path = os.path.join(AHK_DIR, f"bmddec_{operacao}.ahk")
        with open(ahk_path, "w", encoding="utf-8") as f:
            f.write(ahk_script)
        return ahk_path

    def _rodar_ahk(self, ahk_path: str, timeout: int = 20):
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

        # Roda o AHK passando o caminho original do BMD
        ahk_path = self._gerar_ahk(versao, bmd_name, "decrypt", bmd_path)
        self._rodar_ahk(ahk_path)

        # TXT gerado na pasta do BmdDec.exe
        txt_name = BMD_MAP[versao][bmd_name]
        txt_path = os.path.join(self.work_dir, txt_name)

        if not os.path.exists(txt_path):
            raise FileNotFoundError(
                f"TXT não gerado. Esperado em: {txt_path}\n"
                f"Verifique se o BmdDec suporta '{bmd_name}' na versão {versao}."
            )

        logger.info(f"[BmdDec] Decrypt OK: {bmd_name} → {txt_path}")
        return txt_path

    def encrypt(self, versao: str, bmd_name: str, txt_path: str, bmd_destino: str = None) -> str:
        """Re-encripta um TXT de volta para BMD."""
        versao = versao.upper()
        self._validar(versao, bmd_name)

        # Roda o AHK passando o TXT
        ahk_path = self._gerar_ahk(versao, bmd_name, "encrypt", txt_path)
        self._rodar_ahk(ahk_path)

        # BMD gerado na pasta do BmdDec.exe
        bmd_gerado = os.path.join(self.work_dir, bmd_name.split("(")[0])

        if not os.path.exists(bmd_gerado):
            raise FileNotFoundError(f"BMD não gerado: {bmd_gerado}")

        # Copia para destino com backup
        if bmd_destino and bmd_destino != bmd_gerado:
            if os.path.exists(bmd_destino):
                shutil.copy2(bmd_destino, bmd_destino + ".bak")
                logger.info(f"[BmdDec] Backup: {bmd_destino}.bak")
            shutil.copy2(bmd_gerado, bmd_destino)

        logger.info(f"[BmdDec] Encrypt OK → {bmd_name}")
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
        txt_path = self.decrypt(versao, bmd_name, bmd_path)
        conteudo = self.read_txt(txt_path)
        novo     = funcao_edicao(conteudo)
        self.write_txt(txt_path, novo)
        return self.encrypt(versao, bmd_name, txt_path, bmd_destino or bmd_path)

    def read_txt(self, txt_path: str) -> str:
        """Lê TXT com detecção automática de encoding."""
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
