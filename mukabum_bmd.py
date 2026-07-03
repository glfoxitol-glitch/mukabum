"""
mukabum_bmd.py - Integração BmdDec.exe com o Hermes
Permite descriptografar, editar e re-encriptar arquivos BMD do MU Online

Suporte por versão:
  EX603: Text, Item, Skill, Filter, FilterName, BuffEffect, SocketItem, Mix, MonsterSkill,
         Movereq, Minimap, Dialog, ItemSetOption(256), ItemSetType, JewelOfHarmonyOption,
         Gate, ServerList, QuestWords, QuestProgress, ItemAddOption, MasterSkillTreeData,
         MasterSkillToolTip, ItemToolTip, ItemLevelTooltip, ItemTextTooltip(1024)
  EX702: Item, Skill, Mix, PentagramJewelOptionValue, NpcName, Serverlist, InfoTooltipText, HelpData
  EX803: ArcaBattleScript, Item, ItemTRSData, ExcellentOption(Common/Wings),
         Minimap, PentagramOption
  EX1202: ServerList, Item

Uso:
  bmd = BmdDec("C:\\\\caminho\\\\BmdDec.exe")

  # Descriptografar
  txt_path = bmd.decrypt("EX702", "Text.bmd", "C:\\\\takumi\\\\CLIENT\\\\Data\\\\Local\\\\Por\\\\Text.bmd")

  # Editar o TXT gerado (retorna o conteúdo)
  conteudo = bmd.read_txt(txt_path)

  # Re-encriptar
  bmd.encrypt("EX702", "Text.bmd", txt_path, "C:\\\\takumi\\\\CLIENT\\\\Data\\\\Local\\\\Por\\\\Text.bmd")
"""

import os
import shutil
import subprocess
import tempfile
import time
import logging

logger = logging.getLogger(__name__)

# Mapeamento completo dos BMDs por versão do emulador
BMD_MAP = {
    "EX603": [
        "Text.bmd", "Item.bmd", "Skill.bmd", "Filter.bmd", "FilterName.bmd",
        "BuffEffect.bmd", "SocketItem.bmd", "Mix.bmd", "MonsterSkill.bmd",
        "Movereq.bmd", "Minimap.bmd", "Dialog.bmd", "ItemSetOption.bmd(256)",
        "ItemSetType.bmd", "JewelOfHarmonyOption.bmd", "Gate.bmd", "ServerList.bmd",
        "QuestWords.bmd", "QuestProgress.bmd", "ItemAddOption.bmd",
        "MasterSkillTreeData.bmd", "MasterSkillToolTip.bmd", "ItemToolTip.bmd",
        "ItemLevelTooltip.bmd", "ItemTextTooltip.bmd(1024)"
    ],
    "EX702": [
        "Item.bmd", "Skill.bmd", "Mix.bmd", "PentagramJewelOptionValue.bmd",
        "NpcName.bmd", "Serverlist.bmd", "InfoTooltipText.bmd", "HelpData.bmd"
    ],
    "EX803": [
        "ArcaBattleScript.bmd", "Item.bmd", "ItemTRSData.bmd",
        "ExcellentOption.bmd", "Minimap.bmd", "PentagramOption.bmd"
    ],
    "EX1202": [
        "ServerList.bmd", "Item.bmd"
    ]
}

# TXTs gerados correspondentes (nome sem extensão .bmd → .txt)
TXT_MAP = {
    "EX603": {
        "Text.bmd": "Text.txt",
        "Item.bmd": "Item.txt",
        "Skill.bmd": "Skill.txt",
        "Filter.bmd": "Filter.txt",
        "FilterName.bmd": "FilterName.txt",
        "BuffEffect.bmd": "BuffEffect.txt",
        "SocketItem.bmd": "SocketOption.txt",
        "Mix.bmd": "Mix.txt",
        "MonsterSkill.bmd": "MonsterSkill.txt",
        "Movereq.bmd": "Movereq.txt",
        "Minimap.bmd": "Minimap.txt",
        "Dialog.bmd": "Dialog.txt",
        "ItemSetOption.bmd(256)": "ItemSetOption.txt(256)",
        "ItemSetType.bmd": "ItemSetType.txt",
        "JewelOfHarmonyOption.bmd": "JewelOfHarmonyOption.txt",
        "Gate.bmd": "Gate.txt",
        "ServerList.bmd": "ServerList.txt",
        "QuestWords.bmd": "QuestWords.txt",
        "QuestProgress.bmd": "QuestProgress.txt",
        "ItemAddOption.bmd": "ItemAddOption.txt",
        "MasterSkillTreeData.bmd": "MasterSkillTreeData.txt",
        "MasterSkillToolTip.bmd": "MasterSkillToolTip.txt",
        "ItemToolTip.bmd": "ItemToolTip.txt",
        "ItemLevelTooltip.bmd": "ItemLevelTooltip.txt",
        "ItemTextTooltip.bmd(1024)": "ItemTextTooltip.txt(1024)",
    },
    "EX702": {
        "Item.bmd": "Item.txt",
        "Skill.bmd": "Skill.txt",
        "Mix.bmd": "Mix.txt",
        "PentagramJewelOptionValue.bmd": "PentagramJewelOptionValue.txt",
        "NpcName.bmd": "NpcName.txt",
        "Serverlist.bmd": "Serverlist.txt",
        "InfoTooltipText.bmd": "InfoTooltipText.txt",
        "HelpData.bmd": "HelpData.txt",
    },
    "EX803": {
        "ArcaBattleScript.bmd": "ArcaBattleScript.txt",
        "Item.bmd": "Item.txt",
        "ItemTRSData.bmd": "ItemTRSData.txt",
        "ExcellentOption.bmd": "ExcellentOption.txt",
        "Minimap.bmd": "Minimap.txt",
        "PentagramOption.bmd": "PentagramOption.txt",
    },
    "EX1202": {
        "ServerList.bmd": "ServerList.txt",
        "Item.bmd": "Item.txt",
    }
}


class BmdDec:
    def __init__(self, exe_path: str):
        """
        exe_path: caminho completo para BmdDec.exe
        Ex: "C:\\Tools\\BmdDec\\BmdDec.exe"
        """
        self.exe_path = exe_path
        self.exe_dir = os.path.dirname(exe_path)

        if not os.path.exists(exe_path):
            raise FileNotFoundError(f"BmdDec.exe não encontrado em: {exe_path}")

    def list_bmds(self, versao: str = None) -> dict:
        """
        Lista todos os BMDs disponíveis.
        Se versao for informada, filtra por ela (EX603, EX702, EX803, EX1202).
        """
        if versao:
            return {versao: BMD_MAP.get(versao.upper(), [])}
        return BMD_MAP

    def get_txt_name(self, versao: str, bmd_name: str) -> str:
        """Retorna o nome do TXT gerado para um dado BMD."""
        versao = versao.upper()
        return TXT_MAP.get(versao, {}).get(bmd_name, bmd_name.replace(".bmd", ".txt"))

    def _copiar_bmd(self, bmd_origem: str) -> str:
        """Copia o BMD para a pasta do BmdDec.exe e retorna o caminho copiado."""
        nome = os.path.basename(bmd_origem)
        destino = os.path.join(self.exe_dir, nome)
        shutil.copy2(bmd_origem, destino)
        return destino

    def _automacao_gui(self, versao: str, bmd_name: str, operacao: str, arquivo_local: str):
        """
        Controla a GUI do BmdDec via pywinauto.
        operacao: "decrypt" ou "encrypt"
        """
        try:
            from pywinauto import Application, keyboard
            from pywinauto.findwindows import ElementNotFoundError
        except ImportError:
            raise ImportError(
                "pywinauto não instalado. Execute: pip install pywinauto"
            )

        versao = versao.upper()
        menu_op = "Encrypt" if operacao == "encrypt" else "Decrypt"

        # Inicia o BmdDec.exe
        app = Application(backend="win32").start(self.exe_path)
        time.sleep(1.5)

        try:
            janela = app.window(title="BmdDec")
            janela.wait("ready", timeout=10)

            # Define o arquivo no campo File
            campo_file = janela.child_window(class_name="Edit")
            campo_file.set_text(arquivo_local)

            # Navega no menu: EX603/EX702/EX803/EX1202 → Encrypt/Decrypt → BMD
            janela.menu_select(f"{versao}->{menu_op}->{bmd_name}")
            time.sleep(3)  # Aguarda processamento

        finally:
            try:
                app.kill()
            except Exception:
                pass

    def decrypt(self, versao: str, bmd_name: str, bmd_path: str) -> str:
        """
        Descriptografa um BMD e retorna o caminho do TXT gerado.

        Parâmetros:
          versao:   "EX603", "EX702", "EX803" ou "EX1202"
          bmd_name: nome exato do BMD conforme aparece no menu (ex: "Text.bmd")
          bmd_path: caminho completo do arquivo BMD original

        Retorna: caminho do arquivo TXT gerado na pasta do BmdDec.exe
        """
        versao = versao.upper()

        # Copia BMD para pasta do exe
        bmd_local = self._copiar_bmd(bmd_path)

        # Roda a GUI
        self._automacao_gui(versao, bmd_name, "decrypt", bmd_local)

        # Localiza o TXT gerado
        txt_name = self.get_txt_name(versao, bmd_name)
        # Remove sufixos como (256) ou (1024) do nome do arquivo real
        txt_name_real = txt_name.split("(")[0].strip() + ".txt" if "(" in txt_name else txt_name
        # Corrige extensão dupla .txt.txt se houver
        if txt_name_real.endswith(".txt.txt"):
            txt_name_real = txt_name_real[:-4]

        txt_path = os.path.join(self.exe_dir, txt_name_real)

        if not os.path.exists(txt_path):
            raise FileNotFoundError(
                f"TXT não gerado. Esperado em: {txt_path}\n"
                f"Verifique se o BmdDec suporta '{bmd_name}' na versão {versao}."
            )

        logger.info(f"[BmdDec] Decrypt OK: {bmd_name} → {txt_path}")
        return txt_path

    def encrypt(self, versao: str, bmd_name: str, txt_path: str, bmd_destino: str = None) -> str:
        """
        Re-encripta um TXT de volta para BMD.

        Parâmetros:
          versao:      "EX603", "EX702", "EX803" ou "EX1202"
          bmd_name:    nome exato do BMD (ex: "Text.bmd")
          txt_path:    caminho do TXT editado
          bmd_destino: onde salvar o BMD gerado (se None, fica na pasta do exe)

        Retorna: caminho do BMD gerado
        """
        versao = versao.upper()

        # Copia TXT para pasta do exe se necessário
        txt_name = os.path.basename(txt_path)
        txt_local = os.path.join(self.exe_dir, txt_name)
        if txt_path != txt_local:
            shutil.copy2(txt_path, txt_local)

        # Roda a GUI no modo encrypt
        self._automacao_gui(versao, bmd_name, "encrypt", txt_local)

        # Localiza o BMD gerado
        bmd_gerado = os.path.join(self.exe_dir, bmd_name)

        if not os.path.exists(bmd_gerado):
            raise FileNotFoundError(
                f"BMD não gerado. Esperado em: {bmd_gerado}"
            )

        # Copia para destino final se especificado
        if bmd_destino and bmd_destino != bmd_gerado:
            # Faz backup antes de sobrescrever
            if os.path.exists(bmd_destino):
                backup = bmd_destino + ".bak"
                shutil.copy2(bmd_destino, backup)
                logger.info(f"[BmdDec] Backup criado: {backup}")
            shutil.copy2(bmd_gerado, bmd_destino)
            logger.info(f"[BmdDec] BMD copiado para: {bmd_destino}")

        logger.info(f"[BmdDec] Encrypt OK: {txt_name} → {bmd_name}")
        return bmd_destino or bmd_gerado

    def read_txt(self, txt_path: str, encoding: str = "utf-8") -> str:
        """Lê o conteúdo de um TXT descriptografado."""
        encodings = [encoding, "utf-8-sig", "latin-1", "cp1252"]
        for enc in encodings:
            try:
                with open(txt_path, "r", encoding=enc) as f:
                    return f.read()
            except (UnicodeDecodeError, LookupError):
                continue
        raise UnicodeDecodeError(f"Não foi possível ler {txt_path} com nenhum encoding.")

    def write_txt(self, txt_path: str, conteudo: str, encoding: str = "utf-8"):
        """Salva conteúdo editado no TXT."""
        with open(txt_path, "w", encoding=encoding) as f:
            f.write(conteudo)
        logger.info(f"[BmdDec] TXT salvo: {txt_path}")

    def editar_bmd(self, versao: str, bmd_name: str, bmd_path: str,
                   funcao_edicao, bmd_destino: str = None) -> str:
        """
        Fluxo completo: decrypt → editar → encrypt.

        funcao_edicao: função que recebe o conteúdo TXT (str) e retorna o TXT modificado (str)

        Exemplo:
          def minha_edicao(txt):
              return txt.replace("Espada Antiga", "Espada Lendária")

          bmd.editar_bmd("EX702", "Item.bmd",
                         "C:\\\\CLIENT\\\\Data\\\\Local\\\\Por\\\\Item.bmd",
                         minha_edicao)
        """
        logger.info(f"[BmdDec] Iniciando edição: {versao}/{bmd_name}")

        # 1. Decrypt
        txt_path = self.decrypt(versao, bmd_name, bmd_path)

        # 2. Lê conteúdo
        conteudo = self.read_txt(txt_path)

        # 3. Aplica edição
        conteudo_novo = funcao_edicao(conteudo)

        # 4. Salva TXT modificado
        self.write_txt(txt_path, conteudo_novo)

        # 5. Encrypt de volta
        resultado = self.encrypt(versao, bmd_name, txt_path, bmd_destino or bmd_path)

        logger.info(f"[BmdDec] Edição concluída: {resultado}")
        return resultado

    def relatorio(self) -> str:
        """Retorna um relatório de todos os BMDs suportados."""
        linhas = ["=== BMDs Suportados pelo BmdDec ===\n"]
        for versao, bmds in BMD_MAP.items():
            linhas.append(f"\n[{versao}] — {len(bmds)} arquivos:")
            for bmd in bmds:
                txt = self.get_txt_name(versao, bmd)
                linhas.append(f"  {bmd:45s} → {txt}")
        return "\n".join(linhas)


# ─── Uso rápido ────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    bmd = BmdDec(r"C:\Tools\BmdDec\BmdDec.exe")
    print(bmd.relatorio())
