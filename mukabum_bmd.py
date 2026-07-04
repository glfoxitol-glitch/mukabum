"""
mukabum_bmd.py - Editor de arquivos BMD do MU Online Season 6 Takumi
Algoritmo descoberto por engenharia reversa do BmdDec.exe

CHAVE XOR: FC CF AB (repetindo) - mesma para todos os BMDs

FORMATOS:
1. GlobalText (Text.bmd) - magic "GT"
   Header: 22 bytes, entradas [4b index][4b size][Nb XOR por entrada]

2. Item (Item.bmd) - struct de tamanho fixo
   XOR: global (posicao absoluta no arquivo)
   Struct: 420 ou 492 bytes (detectado automaticamente)
   Nome: offset variavel dentro da struct (detectado automaticamente)
"""

import os, re, shutil, struct, logging

logger = logging.getLogger(__name__)

XOR_KEY = [0xFC, 0xCF, 0xAB]


def _xor_por_entrada(dados):
    return bytes([b ^ XOR_KEY[i % 3] for i, b in enumerate(dados)])


class TextBmdEditor:
    """Editor do Text.bmd (GlobalText) - magic GT."""

    def read(self, bmd_path):
        with open(bmd_path, "rb") as f:
            data = f.read()
        if data[0:2] != b"GT":
            raise ValueError(f"Magic invalido: {data[0:2]!r}")
        count = struct.unpack("<H", data[2:4])[0]
        strings = {}
        offset = 22
        for _ in range(count):
            if offset + 8 > len(data):
                break
            idx  = struct.unpack("<I", data[offset:offset+4])[0]
            size = struct.unpack("<I", data[offset+4:offset+8])[0]
            texto = _xor_por_entrada(data[offset+8:offset+8+size]).rstrip(b"\x00").decode("latin-1", errors="replace")
            strings[idx] = texto
            offset += 8 + size
        return strings

    def write(self, bmd_path, strings, backup=True):
        with open(bmd_path, "rb") as f:
            original = f.read()
        header = original[0:2] + struct.pack("<H", len(strings)) + original[4:22]
        entradas = bytearray()
        for idx in sorted(strings.keys()):
            dados_raw = strings[idx].encode("latin-1", errors="replace") + b"\x00"
            dados_enc = _xor_por_entrada(dados_raw)
            entradas += struct.pack("<I", idx) + struct.pack("<I", len(dados_enc)) + dados_enc
        if backup and os.path.exists(bmd_path):
            shutil.copy2(bmd_path, bmd_path + ".bak")
        with open(bmd_path, "wb") as f:
            f.write(header + bytes(entradas))
        return bmd_path

    def editar(self, bmd_path, funcao, bmd_destino=None):
        strings = self.read(bmd_path)
        strings = funcao(strings)
        return self.write(bmd_destino or bmd_path, strings)

    def get(self, bmd_path, index):
        return self.read(bmd_path).get(index, "")

    def set(self, bmd_path, index, texto):
        s = self.read(bmd_path)
        s[index] = texto
        return self.write(bmd_path, s)

    def buscar(self, bmd_path, termo, case_sensitive=False):
        s = self.read(bmd_path)
        t = termo if case_sensitive else termo.lower()
        return {i: v for i, v in s.items() if t in (v if case_sensitive else v.lower())}

    def substituir(self, bmd_path, de, para):
        s = self.read(bmd_path)
        count = 0
        for i, v in s.items():
            novo = v.replace(de, para)
            if novo != v:
                s[i] = novo
                count += 1
        if count:
            self.write(bmd_path, s)
        return count

    def exportar_txt(self, bmd_path, txt_path=None):
        s = self.read(bmd_path)
        if not txt_path:
            txt_path = os.path.splitext(bmd_path)[0] + ".txt"
        with open(txt_path, "w", encoding="utf-8") as f:
            f.write("\r\n".join(f'{i} "{s[i]}"' for i in sorted(s)) + "\r\n")
        return txt_path

    def importar_txt(self, txt_path, bmd_path):
        s = {}
        with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
            for line in f:
                m = re.match(r'^(\d+)\s+"(.*)"', line.strip())
                if m:
                    s[int(m.group(1))] = m.group(2)
        return self.write(bmd_path, s)

    def relatorio(self, bmd_path):
        s = self.read(bmd_path)
        idx = sorted(s)
        primeiras = "\n".join(f"  [{i}] {s[i][:80]}" for i in idx[:5])
        return f"Arquivo: {bmd_path}\nFormato: GlobalText (GT)\nTotal: {len(s)}\nIndices: {min(idx)}-{max(idx)}\n\nPrimeiras 5:\n{primeiras}"


class ItemBmdEditor:
    """
    Editor do Item.bmd - arquivo de structs de tamanho fixo.
    Detecta automaticamente: header, struct_size e nome_offset.

    XOR: global (posicao absoluta no arquivo)
    Struct: 420 ou 492 bytes por item
    Nome: offset variavel, 30 bytes null-padded
    """

    NOME_LEN = 30
    STRUCT_SIZE_OPTIONS = [492, 420]
    NOME_OFFSETS = [136, 0, 176, 374, 388]

    def _nome_valido(self, dec_bytes):
        """Verifica se bytes decodificados formam um nome real de item."""
        import re as _re
        s = dec_bytes.rstrip(b"\x00")
        if not s:
            return False
        txt = s.decode("latin-1", errors="replace")
        if not _re.search(r'[A-Za-z]{3}', txt):
            return False
        # Exclui o padrao repetitivo do XOR invalido (3dW, W3d, dW3)
        if "3dW" in txt or "W3d" in txt or "dW3" in txt:
            return False
        return all(32 <= ord(c) <= 126 for c in txt)

    def _detectar(self, data):
        """Detecta header, struct_size e nome_off automaticamente via scoring."""
        KEY = [0xFC, 0xCF, 0xAB]
        melhor = (0, self.STRUCT_SIZE_OPTIONS[0], self.NOME_OFFSETS[0])
        melhor_score = -1
        # Descobre todos os headers validos para cada struct_size
        for ss in self.STRUCT_SIZE_OPTIONS:
            headers_validos = [h for h in range(0, min(500, len(data))) if (len(data) - h) % ss == 0]
            for header in headers_validos:
                total = (len(data) - header) // ss
                if total < 5:
                    continue
                for nome_off in self.NOME_OFFSETS:
                    score = 0
                    for i in range(min(10, total)):
                        a = header + i * ss + nome_off
                        if a + self.NOME_LEN > len(data):
                            break
                        dec = bytes([data[a+j] ^ KEY[(a+j)%3] for j in range(self.NOME_LEN)])
                        if self._nome_valido(dec):
                            score += 1
                    if score > melhor_score:
                        melhor_score = score
                        melhor = (header, ss, nome_off)
        return melhor

    def read(self, bmd_path):
        """Le Item.bmd e retorna {index: nome_string}."""
        with open(bmd_path, "rb") as f:
            data = f.read()
        KEY = [0xFC, 0xCF, 0xAB]
        header, ss, nome_off = self._detectar(data)
        total = (len(data) - header) // ss
        logger.info(f"[ItemBmd] header={header}, struct={ss}, nome_off={nome_off}, {total} itens")
        itens = {}
        for i in range(total):
            a = header + i * ss + nome_off
            dec = bytes([data[a+j] ^ KEY[(a+j)%3] for j in range(self.NOME_LEN)]).rstrip(b"\x00")
            itens[i] = dec.decode("latin-1", errors="replace").strip()
        return itens

    def write(self, bmd_path, itens, backup=True):
        """Salva nomes alterados no Item.bmd preservando outros bytes."""
        with open(bmd_path, "rb") as f:
            data = bytearray(f.read())
        KEY = [0xFC, 0xCF, 0xAB]
        header, ss, nome_off = self._detectar(bytes(data))
        for idx, nome in itens.items():
            a = header + idx * ss + nome_off
            if a + self.NOME_LEN > len(data):
                continue
            raw = nome.encode("latin-1", errors="replace")[:self.NOME_LEN].ljust(self.NOME_LEN, b"\x00")
            enc = bytes([raw[j] ^ KEY[(a+j)%3] for j in range(self.NOME_LEN)])
            data[a:a+self.NOME_LEN] = enc
        if backup and os.path.exists(bmd_path):
            shutil.copy2(bmd_path, bmd_path + ".bak")
        with open(bmd_path, "wb") as f:
            f.write(data)
        return bmd_path

    def get(self, bmd_path, index):
        return self.read(bmd_path).get(index, "")

    def set(self, bmd_path, index, nome):
        itens = self.read(bmd_path)
        itens[index] = nome
        return self.write(bmd_path, itens)

    def buscar(self, bmd_path, termo, case_sensitive=False):
        itens = self.read(bmd_path)
        t = termo if case_sensitive else termo.lower()
        return {i: v for i, v in itens.items() if t in (v if case_sensitive else v.lower())}

    def substituir(self, bmd_path, de, para):
        itens = self.read(bmd_path)
        count = 0
        for i, v in itens.items():
            novo = v.replace(de, para)
            if novo != v:
                itens[i] = novo
                count += 1
        if count:
            self.write(bmd_path, itens)
        return count

    def relatorio(self, bmd_path):
        itens = self.read(bmd_path)
        com_nome = {k: v for k, v in itens.items() if v}
        primeiros = "\n".join(f"  [{i:4d}] {v}" for i, v in list(com_nome.items())[:10])
        return f"Arquivo: {bmd_path}\nFormato: Item struct\nTotal itens: {len(itens)}\nCom nome: {len(com_nome)}\n\nPrimeiros 10:\n{primeiros}"


class DialogBmdEditor:
    """
    Editor do Dialog.bmd — diálogos de NPCs.

    Formato:
      XOR: por entrada (KEY[0..2] sempre começando do zero)
      Struct: 3072 bytes por NPC (3 sub-textos de 1024 bytes cada)
      Índice lógico: struct_idx * 3 + sub_idx

    Uso:
        e = DialogBmdEditor()
        dialogs = e.read(r"C:\\...\\Dialog.bmd")  # {index: texto}
        e.set(r"C:\\...\\Dialog.bmd", 0, "Olá aventureiro!")
    """

    STRUCT_SIZE = 3072
    SUB_SIZE    = 1024
    SUBS        = 3

    def read(self, bmd_path: str) -> dict:
        with open(bmd_path, "rb") as f:
            data = f.read()
        total = len(data) // self.STRUCT_SIZE
        dialogs = {}
        for i in range(total):
            base = i * self.STRUCT_SIZE
            for sub in range(self.SUBS):
                raw = data[base + sub * self.SUB_SIZE : base + (sub+1) * self.SUB_SIZE]
                dec = _xor_por_entrada(raw).rstrip(b"\x00").split(b"\x00")[0]
                texto = dec.decode("latin-1", errors="replace").strip()
                if texto:
                    dialogs[i * self.SUBS + sub] = texto
        return dialogs

    def write(self, bmd_path: str, dialogs: dict, backup: bool = True) -> str:
        with open(bmd_path, "rb") as f:
            data = bytearray(f.read())
        for idx, texto in dialogs.items():
            struct_i = idx // self.SUBS
            sub_i    = idx % self.SUBS
            offset   = struct_i * self.STRUCT_SIZE + sub_i * self.SUB_SIZE
            if offset + self.SUB_SIZE > len(data):
                continue
            raw = texto.encode("latin-1", errors="replace")[:self.SUB_SIZE-1] + b"\x00"
            raw = raw.ljust(self.SUB_SIZE, b"\x00")
            enc = _xor_por_entrada(raw)
            data[offset:offset+self.SUB_SIZE] = enc
        if backup and os.path.exists(bmd_path):
            shutil.copy2(bmd_path, bmd_path + ".bak")
        with open(bmd_path, "wb") as f:
            f.write(data)
        return bmd_path

    def get(self, bmd_path: str, index: int) -> str:
        return self.read(bmd_path).get(index, "")

    def set(self, bmd_path: str, index: int, texto: str) -> str:
        dialogs = self.read(bmd_path)
        dialogs[index] = texto
        return self.write(bmd_path, dialogs)

    def buscar(self, bmd_path: str, termo: str, case_sensitive: bool = False) -> dict:
        d = self.read(bmd_path)
        t = termo if case_sensitive else termo.lower()
        return {i: v for i, v in d.items() if t in (v if case_sensitive else v.lower())}

    def substituir(self, bmd_path: str, de: str, para: str) -> int:
        d = self.read(bmd_path)
        count = 0
        for i, v in d.items():
            novo = v.replace(de, para)
            if novo != v:
                d[i] = novo
                count += 1
        if count:
            self.write(bmd_path, d)
        return count

    def relatorio(self, bmd_path: str) -> str:
        d = self.read(bmd_path)
        primeiros = "\n".join(f"  [{i}] {v[:70]}" for i, v in list(d.items())[:5])
        return f"Arquivo: {bmd_path}\nFormato: Dialog (3072 bytes/NPC, 3 sub-textos)\nTotal: {len(d)}\n\nPrimeiros 5:\n{primeiros}"


# ─── Gate.bmd ─────────────────────────────────────────────────────────────────

import struct as _struct

class GateBmdEditor:
    """
    Editor do Gate.bmd — portais/teleportes do mapa.

    Formato:
      XOR: global (posicao absoluta no arquivo)
      Struct: 28 bytes por gate
      Campos: Type(1) Map(1) SX(1) SY(1) EX(1) EY(1) Target(2) Dir(2) Level(2) MaxLevel(2) + pad(14)

    Uso:
        e = GateBmdEditor()
        gates = e.read(r"C:\\...\\Gate.bmd")   # lista de dicts
        print(gates[1])  # {'type': 1, 'map': 0, 'sx': 121, ...}
    """

    STRUCT_SIZE = 14
    FMT         = "<BBBBBBBBHBBH"  # 14 bytes
    CAMPOS      = ["type", "map", "sx", "sy", "ex", "ey", "target", "_unk1", "dir", "level", "_unk2", "max_level"]

    def read(self, bmd_path: str) -> list:
        with open(bmd_path, "rb") as f:
            data = f.read()
        total = len(data) // self.STRUCT_SIZE
        gates = []
        for i in range(total):
            raw = data[i*self.STRUCT_SIZE:(i+1)*self.STRUCT_SIZE]
            dec = _xor_por_entrada(raw)
            vals = _struct.unpack_from(self.FMT, dec)
            gate = {"index": i}
            for campo, val in zip(self.CAMPOS, vals):
                if not campo.startswith("_"):
                    gate[campo] = val
            gates.append(gate)
        return gates

    def write(self, bmd_path: str, gates: list, backup: bool = True) -> str:
        KEY = [0xFC, 0xCF, 0xAB]
        data = bytearray()
        for gate in gates:
            vals = tuple(gate.get(c, 0) for c in self.CAMPOS)
            bloco = _struct.pack(self.FMT, *vals)
            enc = bytes([bloco[i] ^ KEY[i%3] for i in range(len(bloco))])
            data += enc
        if backup and os.path.exists(bmd_path):
            shutil.copy2(bmd_path, bmd_path + ".bak")
        with open(bmd_path, "wb") as f:
            f.write(data)
        return bmd_path

    def get(self, bmd_path: str, index: int) -> dict:
        gates = self.read(bmd_path)
        return gates[index] if index < len(gates) else {}

    def set_field(self, bmd_path: str, index: int, campo: str, valor: int) -> str:
        gates = self.read(bmd_path)
        if index < len(gates):
            gates[index][campo] = valor
        return self.write(bmd_path, gates)

    def buscar_mapa(self, bmd_path: str, map_id: int) -> list:
        return [g for g in self.read(bmd_path) if g.get("map") == map_id]

    def relatorio(self, bmd_path: str) -> str:
        gates = self.read(bmd_path)
        primeiros = "\n".join(
            f"  [{g['index']}] Map={g['map']} ({g['sx']},{g['sy']})→({g['ex']},{g['ey']}) Target={g['target']}"
            for g in gates[:5]
        )
        return f"Arquivo: {bmd_path}\nFormato: Gate struct (14 bytes/gate)\nTotal: {len(gates)}\n\nPrimeiros 5:\n{primeiros}"
class BmdEditor:
    """
    Editor unificado de BMDs - detecta o formato automaticamente.

    Uso:
        e = BmdEditor()

        # Text.bmd
        strings = e.read_text(r"C:\\...\\Text.bmd")
        e.set_text(r"C:\\...\\Text.bmd", 3, "Voce foi desconectado.")
        e.buscar_text(r"C:\\...\\Text.bmd", "disconnected")

        # Item.bmd
        itens = e.read_item(r"C:\\...\\Item.bmd")
        e.set_item(r"C:\\...\\Item.bmd", 0, "Espada Curta")
        e.buscar_item(r"C:\\...\\Item.bmd", "Sword")
    """

    def __init__(self):
        self.text   = TextBmdEditor()
        self.item   = ItemBmdEditor()
        self.dialog = DialogBmdEditor()
        self.gate   = GateBmdEditor()

    def read_text(self, path):       return self.text.read(path)
    def write_text(self, path, s):   return self.text.write(path, s)
    def get_text(self, path, i):     return self.text.get(path, i)
    def set_text(self, path, i, t):  return self.text.set(path, i, t)
    def buscar_text(self, path, t):  return self.text.buscar(path, t)
    def substituir_text(self, p, d, r): return self.text.substituir(p, d, r)
    def editar_text(self, path, fn): return self.text.editar(path, fn)
    def relatorio_text(self, path):  return self.text.relatorio(path)

    def read_dialog(self, path):     return self.dialog.read(path)
    def write_dialog(self, path, d): return self.dialog.write(path, d)
    def get_dialog(self, path, i):   return self.dialog.get(path, i)
    def set_dialog(self, path, i, t): return self.dialog.set(path, i, t)
    def buscar_dialog(self, path, t): return self.dialog.buscar(path, t)
    def substituir_dialog(self, p, d, r): return self.dialog.substituir(p, d, r)
    def relatorio_dialog(self, path): return self.dialog.relatorio(path)

    def read_gate(self, path):       return self.gate.read(path)
    def write_gate(self, path, g):   return self.gate.write(path, g)
    def get_gate(self, path, i):     return self.gate.get(path, i)
    def set_gate_field(self, path, i, c, v): return self.gate.set_field(path, i, c, v)
    def buscar_gate_mapa(self, path, m): return self.gate.buscar_mapa(path, m)
    def relatorio_gate(self, path):  return self.gate.relatorio(path)

    def read_item(self, path):       return self.item.read(path)
    def write_item(self, path, s):   return self.item.write(path, s)
    def get_item(self, path, i):     return self.item.get(path, i)
    def set_item(self, path, i, n):  return self.item.set(path, i, n)
    def buscar_item(self, path, t):  return self.item.buscar(path, t)
    def substituir_item(self, p, d, r): return self.item.substituir(p, d, r)
    def relatorio_item(self, path):  return self.item.relatorio(path)


_e = BmdEditor()
read_text = _e.read_text; write_text = _e.write_text
get_text = _e.get_text; set_text = _e.set_text
buscar_text = _e.buscar_text; substituir_text = _e.substituir_text
read_item = _e.read_item; write_item = _e.write_item
get_item = _e.get_item; set_item = _e.set_item
buscar_item = _e.buscar_item; substituir_item = _e.substituir_item


if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:
        e = BmdEditor()
        path = sys.argv[1]
        print(e.relatorio_item(path) if "item" in path.lower() else e.relatorio_text(path))


# ─── Dialog.bmd ───────────────────────────────────────────────────────────────

class DialogBmdEditor:
    """
    Editor do Dialog.bmd — diálogos de NPCs.

    Formato:
      XOR: por entrada (KEY[0..2] sempre começando do zero)
      Struct: 3072 bytes por NPC (3 sub-textos de 1024 bytes cada)
      Índice lógico: struct_idx * 3 + sub_idx

    Uso:
        e = DialogBmdEditor()
        dialogs = e.read(r"C:\\...\\Dialog.bmd")  # {index: texto}
        e.set(r"C:\\...\\Dialog.bmd", 0, "Olá aventureiro!")
    """

    STRUCT_SIZE = 3072
    SUB_SIZE    = 1024
    SUBS        = 3

    def read(self, bmd_path: str) -> dict:
        with open(bmd_path, "rb") as f:
            data = f.read()
        total = len(data) // self.STRUCT_SIZE
        dialogs = {}
        for i in range(total):
            base = i * self.STRUCT_SIZE
            for sub in range(self.SUBS):
                raw = data[base + sub * self.SUB_SIZE : base + (sub+1) * self.SUB_SIZE]
                dec = _xor_por_entrada(raw).rstrip(b"\x00").split(b"\x00")[0]
                texto = dec.decode("latin-1", errors="replace").strip()
                if texto:
                    dialogs[i * self.SUBS + sub] = texto
        return dialogs

    def write(self, bmd_path: str, dialogs: dict, backup: bool = True) -> str:
        with open(bmd_path, "rb") as f:
            data = bytearray(f.read())
        for idx, texto in dialogs.items():
            struct_i = idx // self.SUBS
            sub_i    = idx % self.SUBS
            offset   = struct_i * self.STRUCT_SIZE + sub_i * self.SUB_SIZE
            if offset + self.SUB_SIZE > len(data):
                continue
            raw = texto.encode("latin-1", errors="replace")[:self.SUB_SIZE-1] + b"\x00"
            raw = raw.ljust(self.SUB_SIZE, b"\x00")
            enc = _xor_por_entrada(raw)
            data[offset:offset+self.SUB_SIZE] = enc
        if backup and os.path.exists(bmd_path):
            shutil.copy2(bmd_path, bmd_path + ".bak")
        with open(bmd_path, "wb") as f:
            f.write(data)
        return bmd_path

    def get(self, bmd_path: str, index: int) -> str:
        return self.read(bmd_path).get(index, "")

    def set(self, bmd_path: str, index: int, texto: str) -> str:
        dialogs = self.read(bmd_path)
        dialogs[index] = texto
        return self.write(bmd_path, dialogs)

    def buscar(self, bmd_path: str, termo: str, case_sensitive: bool = False) -> dict:
        d = self.read(bmd_path)
        t = termo if case_sensitive else termo.lower()
        return {i: v for i, v in d.items() if t in (v if case_sensitive else v.lower())}

    def substituir(self, bmd_path: str, de: str, para: str) -> int:
        d = self.read(bmd_path)
        count = 0
        for i, v in d.items():
            novo = v.replace(de, para)
            if novo != v:
                d[i] = novo
                count += 1
        if count:
            self.write(bmd_path, d)
        return count

    def relatorio(self, bmd_path: str) -> str:
        d = self.read(bmd_path)
        primeiros = "\n".join(f"  [{i}] {v[:70]}" for i, v in list(d.items())[:5])
        return f"Arquivo: {bmd_path}\nFormato: Dialog (3072 bytes/NPC, 3 sub-textos)\nTotal: {len(d)}\n\nPrimeiros 5:\n{primeiros}"


# ─── Gate.bmd ─────────────────────────────────────────────────────────────────

import struct as _struct

