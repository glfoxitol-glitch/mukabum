"""
mukabum_bmd.py - Editor de arquivos BMD do MU Online Season 6 Takumi
Algoritmo descoberto por engenharia reversa do BmdDec.exe

CHAVE XOR: FC CF AB (repetindo) — mesma para todos os BMDs

FORMATOS SUPORTADOS:

1. GlobalText (Text.bmd) — magic "GT"
   Header: 22 bytes fixo
   Entradas: [4 bytes index LE][4 bytes size LE][size bytes XOR por entrada]
   XOR: sempre começa em KEY[0] para cada entrada individualmente

2. Item (Item.bmd) — struct de tamanho fixo
   XOR: global (posição absoluta no arquivo)
   Struct: 492 bytes por item
   Nome: offset 176 dentro da struct, 30 bytes null-padded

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
import re
import shutil
import struct
import logging

logger = logging.getLogger(__name__)

XOR_KEY = [0xFC, 0xCF, 0xAB]

# Configurações do Item.bmd
ITEM_STRUCT_SIZE = 492
ITEM_NOME_OFFSET = 176
ITEM_NOME_LEN    = 30


def _xor_por_entrada(dados: bytes) -> bytes:
    """XOR com KEY[0..2] sempre começando do KEY[0]. Usado no Text.bmd."""
    return bytes([b ^ XOR_KEY[i % 3] for i, b in enumerate(dados)])


def _xor_global(dados: bytes, offset_global: int = 0) -> bytes:
    """XOR com KEY considerando posição absoluta no arquivo. Usado no Item.bmd."""
    return bytes([b ^ XOR_KEY[(offset_global + i) % 3] for i, b in enumerate(dados)])


# ─── Text.bmd (GlobalText) ────────────────────────────────────────────────────

class TextBmdEditor:
    """
    Editor do Text.bmd (GlobalText) — formato com magic "GT".
    Contém mensagens do sistema, nomes de menus, diálogos, etc.
    """

    def read(self, bmd_path: str) -> dict:
        """
        Lê Text.bmd e retorna {index: string}.

        Exemplo:
            editor = TextBmdEditor()
            strings = editor.read(r"C:\\takumi\\CLIENT\\Data\\Local\\Por\\Text.bmd")
            print(strings[1])  # Warning!!!...
        """
        with open(bmd_path, "rb") as f:
            data = f.read()

        if data[0:2] != b"GT":
            raise ValueError(f"Magic inválido: {data[0:2]!r} — esperado b'GT'")

        count = struct.unpack("<H", data[2:4])[0]
        logger.info(f"[TextBmd] Lendo {bmd_path}: {count} strings")

        strings = {}
        offset = 22  # header fixo

        for _ in range(count):
            if offset + 8 > len(data):
                break
            idx  = struct.unpack("<I", data[offset:offset+4])[0]
            size = struct.unpack("<I", data[offset+4:offset+8])[0]
            dados = data[offset+8:offset+8+size]
            texto = _xor_por_entrada(dados).rstrip(b"\x00").decode("latin-1", errors="replace")
            strings[idx] = texto
            offset += 8 + size

        logger.info(f"[TextBmd] {len(strings)} strings lidas")
        return strings

    def write(self, bmd_path: str, strings: dict, backup: bool = True) -> str:
        """Salva {index: string} como Text.bmd."""
        with open(bmd_path, "rb") as f:
            original = f.read()

        header = original[0:2] + struct.pack("<H", len(strings)) + original[4:22]

        entradas = bytearray()
        for idx in sorted(strings.keys()):
            dados_raw = strings[idx].encode("latin-1", errors="replace") + b"\x00"
            dados_enc = _xor_por_entrada(dados_raw)
            entradas += struct.pack("<I", idx)
            entradas += struct.pack("<I", len(dados_enc))
            entradas += dados_enc

        novo_bmd = header + bytes(entradas)

        if backup and os.path.exists(bmd_path):
            shutil.copy2(bmd_path, bmd_path + ".bak")
            logger.info(f"[TextBmd] Backup: {bmd_path}.bak")

        with open(bmd_path, "wb") as f:
            f.write(novo_bmd)

        logger.info(f"[TextBmd] Salvo: {bmd_path} ({len(strings)} strings)")
        return bmd_path

    def editar(self, bmd_path: str, funcao_edicao, bmd_destino: str = None) -> str:
        """Lê → aplica funcao_edicao({index: str}) → salva."""
        strings = self.read(bmd_path)
        strings = funcao_edicao(strings)
        return self.write(bmd_destino or bmd_path, strings)

    def get(self, bmd_path: str, index: int) -> str:
        return self.read(bmd_path).get(index, "")

    def set(self, bmd_path: str, index: int, novo_texto: str) -> str:
        strings = self.read(bmd_path)
        strings[index] = novo_texto
        return self.write(bmd_path, strings)

    def buscar(self, bmd_path: str, termo: str, case_sensitive: bool = False) -> dict:
        strings = self.read(bmd_path)
        if not case_sensitive:
            termo = termo.lower()
        return {
            idx: txt for idx, txt in strings.items()
            if termo in (txt if case_sensitive else txt.lower())
        }

    def substituir(self, bmd_path: str, de: str, para: str) -> int:
        strings = self.read(bmd_path)
        count = 0
        for idx, txt in strings.items():
            novo = txt.replace(de, para)
            if novo != txt:
                strings[idx] = novo
                count += 1
        if count > 0:
            self.write(bmd_path, strings)
        return count

    def exportar_txt(self, bmd_path: str, txt_path: str = None) -> str:
        strings = self.read(bmd_path)
        if txt_path is None:
            txt_path = os.path.splitext(bmd_path)[0] + ".txt"
        linhas = [f'{idx} "{strings[idx]}"' for idx in sorted(strings.keys())]
        with open(txt_path, "w", encoding="utf-8") as f:
            f.write("\r\n".join(linhas) + "\r\n")
        return txt_path

    def importar_txt(self, txt_path: str, bmd_path: str) -> str:
        strings = {}
        with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
            for line in f:
                m = re.match(r'^(\d+)\s+"(.*)"', line.strip())
                if m:
                    strings[int(m.group(1))] = m.group(2)
        return self.write(bmd_path, strings)

    def relatorio(self, bmd_path: str) -> str:
        strings = self.read(bmd_path)
        indices = sorted(strings.keys())
        primeiras = "\n".join(f"  [{idx}] {strings[idx][:80]}" for idx in indices[:5])
        return (
            f"Arquivo: {bmd_path}\n"
            f"Formato: GlobalText (GT)\n"
            f"Total de strings: {len(strings)}\n"
            f"Índice min/max: {min(indices)}/{max(indices)}\n"
            f"\nPrimeiras 5 strings:\n{primeiras}"
        )


# ─── Item.bmd ─────────────────────────────────────────────────────────────────

class ItemBmdEditor:
    """
    Editor do Item.bmd — arquivo de structs de tamanho fixo (492 bytes cada).
    Contém nomes dos itens do cliente MU Online.

    XOR: global (posição absoluta no arquivo)
    Struct: 492 bytes por item
    Nome: offset 176 dentro da struct, 30 bytes null-padded
    """

    STRUCT_SIZE = 492
    NOME_OFFSET = 176
    NOME_LEN    = 30

    def _dec_byte(self, raw_byte: int, file_offset: int) -> int:
        return raw_byte ^ XOR_KEY[file_offset % 3]

    def _enc_byte(self, plain_byte: int, file_offset: int) -> int:
        return plain_byte ^ XOR_KEY[file_offset % 3]

    def _detectar_header(self, data: bytes) -> int:
        """Detecta automaticamente o tamanho do header do Item.bmd (0 ou 32 bytes)."""
        for header in [0, 4, 8, 12, 16, 20, 24, 28, 32, 64]:
            if len(data) > header and (len(data) - header) % self.STRUCT_SIZE == 0:
                return header
        return 0

    def _detectar_nome_offset(self, data: bytes, header: int) -> int:
        """Detecta o offset do nome dentro da struct testando os primeiros itens."""
        KEY = [0xFC, 0xCF, 0xAB]
        total = (len(data) - header) // self.STRUCT_SIZE
        for nome_off in [176, 374]:
            validos = 0
            for i in range(min(10, total)):
                a = header + i * self.STRUCT_SIZE + nome_off
                if a + self.NOME_LEN > len(data):
                    break
                dec = bytes([data[a+j] ^ KEY[(a+j) % 3] for j in range(self.NOME_LEN)]).rstrip(b"\x00")
                if dec and all(32 <= b <= 126 for b in dec):
                    validos += 1
            if validos >= 5:
                return nome_off
        return 176

    def read(self, bmd_path: str) -> dict:
        """
        Lê Item.bmd e retorna {index: nome_string}.

        Exemplo:
            editor = ItemBmdEditor()
            itens = editor.read(r"C:\\takumi\\CLIENT\\Data\\Local\\Por\\Item.bmd")
            print(itens[0])   # "Short Sword"
            print(itens[1])   # "Sword of Assassin"
        """
        with open(bmd_path, "rb") as f:
            data = f.read()

        header   = self._detectar_header(data)
        total    = (len(data) - header) // self.STRUCT_SIZE
        nome_off = self._detectar_nome_offset(data, header)
        logger.info(f"[ItemBmd] Lendo {bmd_path}: header={header}, nome_off={nome_off}, {total} itens")

        itens = {}
        for i in range(total):
            nome_start = header + i * self.STRUCT_SIZE + nome_off
            nome_enc = data[nome_start:nome_start+self.NOME_LEN]
            nome_dec = bytes([
                self._dec_byte(b, nome_start + j)
                for j, b in enumerate(nome_enc)
            ])
            nome = nome_dec.rstrip(b"\x00").decode("latin-1", errors="replace").strip()
            itens[i] = nome

        logger.info(f"[ItemBmd] {len(itens)} itens lidos")
        return itens

    def write(self, bmd_path: str, itens: dict, backup: bool = True) -> str:
        """
        Salva nomes alterados de volta no Item.bmd.
        Preserva todos os outros bytes intactos.
        """
        with open(bmd_path, "rb") as f:
            data = bytearray(f.read())

        header = self._detectar_header(bytes(data))
        for idx, nome in itens.items():
            nome_start = header + idx * self.STRUCT_SIZE + self.NOME_OFFSET
            if nome_start + self.NOME_LEN > len(data):
                continue
            nome_bytes = nome.encode("latin-1", errors="replace")[:self.NOME_LEN]
            nome_bytes = nome_bytes.ljust(self.NOME_LEN, b"\x00")
            nome_enc = bytes([
                self._enc_byte(b, nome_start + j)
                for j, b in enumerate(nome_bytes)
            ])
            data[nome_start:nome_start+self.NOME_LEN] = nome_enc

        if backup and os.path.exists(bmd_path):
            shutil.copy2(bmd_path, bmd_path + ".bak")
            logger.info(f"[ItemBmd] Backup: {bmd_path}.bak")

        with open(bmd_path, "wb") as f:
            f.write(data)

        logger.info(f"[ItemBmd] Salvo: {bmd_path}")
        return bmd_path

    def get(self, bmd_path: str, index: int) -> str:
        return self.read(bmd_path).get(index, "")

    def set(self, bmd_path: str, index: int, novo_nome: str) -> str:
        """Altera o nome de um item pelo índice e salva."""
        itens = self.read(bmd_path)
        itens[index] = novo_nome
        return self.write(bmd_path, itens)

    def buscar(self, bmd_path: str, termo: str, case_sensitive: bool = False) -> dict:
        """Busca itens por nome."""
        itens = self.read(bmd_path)
        if not case_sensitive:
            termo = termo.lower()
        return {
            idx: nome for idx, nome in itens.items()
            if termo in (nome if case_sensitive else nome.lower())
        }

    def substituir(self, bmd_path: str, de: str, para: str) -> int:
        """Substitui texto em todos os nomes de itens."""
        itens = self.read(bmd_path)
        count = 0
        for idx, nome in itens.items():
            novo = nome.replace(de, para)
            if novo != nome:
                itens[idx] = novo
                count += 1
        if count > 0:
            self.write(bmd_path, itens)
        return count

    def relatorio(self, bmd_path: str) -> str:
        itens = self.read(bmd_path)
        com_nome = {k: v for k, v in itens.items() if v}
        primeiros = "\n".join(f"  [{idx:4d}] {nome}" for idx, nome in list(com_nome.items())[:10])
        return (
            f"Arquivo: {bmd_path}\n"
            f"Formato: Item struct (492 bytes/item)\n"
            f"Total de itens: {len(itens)}\n"
            f"Itens com nome: {len(com_nome)}\n"
            f"\nPrimeiros 10 itens:\n{primeiros}"
        )


# ─── Interface unificada ───────────────────────────────────────────────────────

class BmdEditor:
    """
    Editor unificado de BMDs — detecta o formato automaticamente.

    Uso:
        editor = BmdEditor()

        # Text.bmd (GlobalText)
        strings = editor.read_text(r"C:\\...\\Text.bmd")
        editor.set_text(r"C:\\...\\Text.bmd", 3, "Você foi desconectado.")

        # Item.bmd
        itens = editor.read_item(r"C:\\...\\Item.bmd")
        editor.set_item(r"C:\\...\\Item.bmd", 0, "Espada Curta")

        # Busca em qualquer BMD
        editor.buscar_text(r"C:\\...\\Text.bmd", "disconnected")
        editor.buscar_item(r"C:\\...\\Item.bmd", "Sword")
    """

    def __init__(self):
        self.text = TextBmdEditor()
        self.item = ItemBmdEditor()

    # ── Text.bmd ──
    def read_text(self, path: str) -> dict:
        return self.text.read(path)

    def write_text(self, path: str, strings: dict) -> str:
        return self.text.write(path, strings)

    def get_text(self, path: str, index: int) -> str:
        return self.text.get(path, index)

    def set_text(self, path: str, index: int, texto: str) -> str:
        return self.text.set(path, index, texto)

    def buscar_text(self, path: str, termo: str) -> dict:
        return self.text.buscar(path, termo)

    def substituir_text(self, path: str, de: str, para: str) -> int:
        return self.text.substituir(path, de, para)

    def editar_text(self, path: str, funcao) -> str:
        return self.text.editar(path, funcao)

    # ── Item.bmd ──
    def read_item(self, path: str) -> dict:
        return self.item.read(path)

    def write_item(self, path: str, itens: dict) -> str:
        return self.item.write(path, itens)

    def get_item(self, path: str, index: int) -> str:
        return self.item.get(path, index)

    def set_item(self, path: str, index: int, nome: str) -> str:
        return self.item.set(path, index, nome)

    def buscar_item(self, path: str, termo: str) -> dict:
        return self.item.buscar(path, termo)

    def substituir_item(self, path: str, de: str, para: str) -> int:
        return self.item.substituir(path, de, para)

    def relatorio_text(self, path: str) -> str:
        return self.text.relatorio(path)

    def relatorio_item(self, path: str) -> str:
        return self.item.relatorio(path)


# Atalhos globais
_editor = BmdEditor()

# Text.bmd
read_text       = _editor.read_text
write_text      = _editor.write_text
get_text        = _editor.get_text
set_text        = _editor.set_text
buscar_text     = _editor.buscar_text
substituir_text = _editor.substituir_text
editar_text     = _editor.editar_text

# Item.bmd
read_item       = _editor.read_item
write_item      = _editor.write_item
get_item        = _editor.get_item
set_item        = _editor.set_item
buscar_item     = _editor.buscar_item
substituir_item = _editor.substituir_item


if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:
        path = sys.argv[1]
        editor = BmdEditor()
        if "Item" in path or "item" in path:
            print(editor.relatorio_item(path))
        else:
            print(editor.relatorio_text(path))
    else:
        print("Uso: python mukabum_bmd.py <arquivo.bmd>")
