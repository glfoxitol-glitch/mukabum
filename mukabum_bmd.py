"""
mukabum_bmd.py - Editor de arquivos BMD do MU Online Season 6 Takumi
Algoritmo de criptografia descoberto por engenharia reversa do BmdDec.exe

ALGORITMO (Text.bmd / GlobalText):
  - Magic: "GT" (2 bytes, nao criptografado)
  - Count: 2 bytes little-endian (nao criptografado)
  - Header: 22 bytes fixo
  - Entradas: [4 bytes index LE][4 bytes size LE][size bytes XOR(FC, CF, AB)]
  - Chave XOR: FC CF AB repetindo, por entrada (sempre comeca em KEY[0])

BMDs suportados por versao (conforme BmdDec):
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
import re
import shutil
import struct
import logging

logger = logging.getLogger(__name__)

XOR_KEY = [0xFC, 0xCF, 0xAB]


def _xor(dados: bytes) -> bytes:
    return bytes([b ^ XOR_KEY[i % 3] for i, b in enumerate(dados)])


class BmdEditor:
    """Editor de BMD puro Python - sem BmdDec.exe, sem AHK, sem GUI."""

    def read(self, bmd_path: str) -> dict:
        """Le um BMD e retorna {index: string}."""
        with open(bmd_path, "rb") as f:
            data = f.read()

        magic = data[0:2]
        if magic != b"GT":
            raise ValueError(f"Magic invalido: {magic!r} — esperado b'GT'")

        count = struct.unpack("<H", data[2:4])[0]
        logger.info(f"[BmdEditor] Lendo {bmd_path}: {count} strings")

        strings = {}
        offset = 22

        for _ in range(count):
            if offset + 8 > len(data):
                break
            idx  = struct.unpack("<I", data[offset:offset+4])[0]
            size = struct.unpack("<I", data[offset+4:offset+8])[0]
            dados = data[offset+8:offset+8+size]
            texto = _xor(dados).rstrip(b"\x00").decode("latin-1", errors="replace")
            strings[idx] = texto
            offset += 8 + size

        logger.info(f"[BmdEditor] {len(strings)} strings lidas")
        return strings

    def write(self, bmd_path: str, strings: dict, backup: bool = True) -> str:
        """Salva {index: string} como arquivo BMD."""
        with open(bmd_path, "rb") as f:
            original = f.read()

        header = original[0:22]
        count  = len(strings)
        header = header[0:2] + struct.pack("<H", count) + header[4:]

        entradas = bytearray()
        for idx in sorted(strings.keys()):
            texto = strings[idx]
            dados_raw = texto.encode("latin-1", errors="replace") + b"\x00"
            dados_enc = _xor(dados_raw)
            entradas += struct.pack("<I", idx)
            entradas += struct.pack("<I", len(dados_enc))
            entradas += dados_enc

        novo_bmd = header + bytes(entradas)

        if backup and os.path.exists(bmd_path):
            shutil.copy2(bmd_path, bmd_path + ".bak")
            logger.info(f"[BmdEditor] Backup: {bmd_path}.bak")

        with open(bmd_path, "wb") as f:
            f.write(novo_bmd)

        logger.info(f"[BmdEditor] Salvo: {bmd_path} ({len(novo_bmd)} bytes, {count} strings)")
        return bmd_path

    def editar(self, bmd_path: str, funcao_edicao, bmd_destino: str = None) -> str:
        """Fluxo completo: le BMD, aplica funcao_edicao({index: str}), salva."""
        strings = self.read(bmd_path)
        strings = funcao_edicao(strings)
        return self.write(bmd_destino or bmd_path, strings)

    def exportar_txt(self, bmd_path: str, txt_path: str = None) -> str:
        """Exporta BMD para TXT no mesmo formato do BmdDec."""
        strings = self.read(bmd_path)
        if txt_path is None:
            txt_path = os.path.splitext(bmd_path)[0] + ".txt"
        linhas = [f'{idx} "{strings[idx]}"' for idx in sorted(strings.keys())]
        with open(txt_path, "w", encoding="utf-8") as f:
            f.write("\r\n".join(linhas) + "\r\n")
        logger.info(f"[BmdEditor] TXT exportado: {txt_path}")
        return txt_path

    def importar_txt(self, txt_path: str, bmd_path: str) -> str:
        """Importa TXT (formato BmdDec) e salva como BMD."""
        strings = {}
        with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
            for line in f:
                m = re.match(r'^(\d+)\s+"(.*)"', line.strip())
                if m:
                    strings[int(m.group(1))] = m.group(2)
        logger.info(f"[BmdEditor] {len(strings)} strings importadas de {txt_path}")
        return self.write(bmd_path, strings)

    def get(self, bmd_path: str, index: int) -> str:
        """Retorna uma string pelo indice."""
        return self.read(bmd_path).get(index, "")

    def set(self, bmd_path: str, index: int, novo_texto: str) -> str:
        """Altera uma string pelo indice e salva."""
        strings = self.read(bmd_path)
        strings[index] = novo_texto
        return self.write(bmd_path, strings)

    def buscar(self, bmd_path: str, termo: str, case_sensitive: bool = False) -> dict:
        """Busca strings que contenham um termo. Retorna {index: string}."""
        strings = self.read(bmd_path)
        if not case_sensitive:
            termo = termo.lower()
        return {
            idx: txt for idx, txt in strings.items()
            if termo in (txt if case_sensitive else txt.lower())
        }

    def substituir(self, bmd_path: str, de: str, para: str) -> int:
        """Substitui todas as ocorrencias em todas as strings. Retorna count."""
        strings = self.read(bmd_path)
        count = 0
        for idx, txt in strings.items():
            novo = txt.replace(de, para)
            if novo != txt:
                strings[idx] = novo
                count += 1
        if count > 0:
            self.write(bmd_path, strings)
        logger.info(f"[BmdEditor] {count} substituicoes feitas")
        return count

    def relatorio(self, bmd_path: str) -> str:
        """Resumo do BMD."""
        strings = self.read(bmd_path)
        indices = sorted(strings.keys())
        primeiras = "\n".join(f"  [{idx}] {strings[idx][:80]}" for idx in indices[:5])
        return (
            f"Arquivo: {bmd_path}\n"
            f"Total de strings: {len(strings)}\n"
            f"Indice minimo: {min(indices)}\n"
            f"Indice maximo: {max(indices)}\n"
            f"\nPrimeiras 5 strings:\n{primeiras}"
        )


_editor = BmdEditor()
read_bmd   = _editor.read
write_bmd  = _editor.write
editar_bmd = _editor.editar
buscar_bmd = _editor.buscar
get_bmd    = _editor.get
set_bmd    = _editor.set


if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:
        print(BmdEditor().relatorio(sys.argv[1]))
    else:
        print("Uso: python mukabum_bmd.py <arquivo.bmd>")
