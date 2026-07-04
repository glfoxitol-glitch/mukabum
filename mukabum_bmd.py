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


    # ─── Skill.bmd ─────────────────────────────────────
    def read_skill(self, bmd_path):
        """Le Skill.bmd — struct de 72 bytes com XOR FC CF AB.
        Cada registro: [4 bytes header][32 bytes nome][36 bytes dados]
        Nome comeca no offset ~5 apos 'dW?dW' ou similar."""
        with open(bmd_path, "rb") as f:
            data = f.read()
        xor = [0xFC, 0xCF, 0xAB]
        dec = bytearray(len(data))
        for i in range(len(data)):
            dec[i] = data[i] ^ xor[i % 3]
        texto = dec.decode('latin-1', errors='replace')
        import re
        skills = []
        # Padrao: dW ou dV seguido de numero, W, depois o nome da skill
        # Ex: dW1dWLightning|dV2dWTwisting Slash|dW3dWSummon Goblin
        for m in re.finditer(r'd[WV]\d+d[WV]([A-Z][a-zA-Z\s]{2,40}?)(?:\x00|[^a-zA-Z\s/])', texto):
            nome = m.group(1).strip()
            if nome and len(nome) >= 3:
                # Pular lixo claro
                if nome in ('WdW', 'MdW', 'EdW', 'dW', 'VdW'): continue
                if re.match(r'^[A-Z][a-z]{1,2}$', nome): continue
                skills.append({"index": len(skills), "name": nome, "offset": m.start()})
        # Segunda passada: capturar nomes mais longos tipo 'Flame Strike Stre' (cortar ' Stre')
        skills_limpos = []
        for s in skills:
            nome = s['name']
            # Remover sufixos ' Stre', ' Stre', ' Stre' etc
            nome = re.sub(r'\s+Stre$', '', nome)
            nome = re.sub(r'\s+Strea?$', '', nome)
            if nome and len(nome) >= 3:
                skills_limpos.append({"index": len(skills_limpos), "name": nome, "offset": s['offset']})
        return skills_limpos
        return skills
    # ─── BMDs com XOR FC CF AB (parse generico) ────────────
    def _parse_xor_bmd(self, bmd_path):
        """Decodifica BMD com XOR FC CF AB e retorna registros de tamanho fixo."""
        with open(bmd_path, "rb") as f:
            data = f.read()
        xor = [0xFC, 0xCF, 0xAB]
        dec = bytearray(len(data))
        for i in range(len(data)):
            dec[i] = data[i] ^ xor[i % 3]
        magic = dec[0:4]
        # Tentar ler count (little-endian) nos bytes 4-8
        import struct
        try:
            count = struct.unpack('<I', bytes(dec[4:8]))[0]
        except:
            count = 0
        if count <= 0 or count > 10000:
            # Fallback: usar o Item.bmd como referencia (struct de 492 bytes)
            # Tentar encontrar tamanho de registro pelos nomes
            import re
            texto = dec.decode('latin-1', errors='replace')
            # Extrair strings e guess structure
            registros = []
            nomes = re.findall(r'[\x20-\x7E]{4,}', texto)
            for i, n in enumerate(nomes[:100]):
                if n.startswith('dW') or n.startswith('W3') or re.match(r'^\d', n):
                    continue
                if any(c.isalpha() for c in n) and len(n) > 2:
                    registros.append({"index": i, "name": n})
            return registros
        offset = 8
        tam = (len(dec) - offset) // count if count > 0 else 0
        registros = []
        for i in range(min(count, 100)):
            inicio = offset + i * tam
            fim = inicio + tam
            if fim > len(dec): break
            bloco = bytes(dec[inicio:fim])
            registros.append({"index": i, "size": tam, "raw": bloco.hex()[:80]})
        return registros

    def read_filter(self, bmd_path):       return self._parse_xor_bmd(bmd_path)
    def read_filter_name(self, bmd_path):  return self._parse_xor_bmd(bmd_path)
    def read_movereq(self, bmd_path):
        import os
        if not os.path.exists(bmd_path): return []
        with open(bmd_path, 'rb') as f: data = f.read()
        xor = [0xAB, 0xFC, 0xCF]
        dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        import re
        texto = dec.decode('latin-1', errors='replace')
        itens = []
        for m in re.finditer(r'(?:^|[\x00-\x1F])([A-Z][a-zA-Z\s]{4,60}?)(?:\x00)', texto):
            nome = m.group(1).strip()
            if nome and len(nome) >= 4:
                if any(x in nome for x in ['dW', 'W3', 'VdW']): continue
                if re.match(r'^[A-Z][a-z]{1,2}$', nome): continue
                itens.append({"index": len(itens), "name": nome})
        return itens
    # ─── BuffEffect.bmd ────────────────────────────────
    def read_buff_effect(self, bmd_path):
        """Le BuffEffect.bmd — struct de tamanho fixo com XOR FC CF AB.
        Extrai nomes de buffs e efeitos."""
        with open(bmd_path, "rb") as f:
            data = f.read()
        xor = [0xFC, 0xCF, 0xAB]
        dec = bytearray(len(data))
        for i in range(len(data)):
            dec[i] = data[i] ^ xor[i % 3]
        texto = dec.decode('latin-1', errors='replace')
        import re
        buffs = []
        # Padrao similar ao Skill.bmd: sequencias de letras maiusculas com espaco
        for m in re.finditer(r'(?:^|[\x00-\x1F])([A-Z][a-zA-Z\s]{3,60}?)(?:\x00|\.|[,;]|$)', texto):
            nome = m.group(1).strip()
            if len(nome) < 5: continue
            if re.match(r'^[a-z]\d', nome): continue
            if nome.startswith('dW') or nome.startswith('W3'): continue
            if any(c.isdigit() for c in nome) and sum(1 for c in nome if c.isdigit()) > 3: continue
            if nome in ('Increase Defense', 'Shied'): continue  # nomes cortados
            if nome not in [b['name'] for b in buffs]:
                buffs.append({"index": len(buffs), "name": nome, "offset": m.start()})
        return buffs
    # ─── SocketItem.bmd ───────────────────────────────
    def read_socket_item(self, bmd_path):
        """Le SocketItem.bmd — registros de 60 bytes com XOR FC CF AB."""
        with open(bmd_path, "rb") as f:
            data = f.read()
        xor = [0xFC, 0xCF, 0xAB]
        dec = bytearray(len(data))
        for i in range(len(data)):
            dec[i] = data[i] ^ xor[i % 3]
        import struct, re
        count = struct.unpack('<I', bytes(dec[4:8]))[0]
        tam = 60
        sockets = []
        texto = dec.decode('latin-1', errors='replace')
        # Extrair strings com 4+ chars imprimiveis que comecam com letra
        for m in re.finditer(r'([(A-Z][\x20-\x7E]{3,}?)(?:\x00)', texto):
            nome = m.group(1).strip()
            if nome and len(nome) >= 4 and len(nome) < 80:
                if re.match(r'^[a-z]\d', nome): continue
                if nome.startswith('dW') or nome.startswith('W3') or nome.startswith('GdW') or nome.startswith('VdW') or nome.startswith('VD'): continue
                if any(c.isdigit() for c in nome) and sum(1 for c in nome if c.isdigit()) > len(nome)//3: continue
                sockets.append({"index": len(sockets), "name": nome, "offset": m.start()})
        return sockets
    # ─── JewelOfHarmonyOption.bmd ─────────────────────
    def read_jewel_harmony_option(self, bmd_path):
        with open(bmd_path, "rb") as f:
            data = f.read()
        xor = [0xFC, 0xCF, 0xAB]
        dec = bytearray(len(data))
        for i in range(len(data)):
            dec[i] = data[i] ^ xor[i % 3]
        import re
        texto = dec.decode('latin-1', errors='replace')
        itens = []
        for m in re.finditer(r'([A-Z][a-zA-Z\s]{4,50}?)(?:\x00)', texto):
            nome = m.group(1).strip()
            if nome and not any(x in nome for x in ['dflt', 'dW', 'W3', 'VdW']):
                itens.append({"index": len(itens), "name": nome})
        return itens
    # ─── JewelOfHarmonySmelt.bmd ─────────────────────
    def read_jewel_harmony_smelt(self, bmd_path):
        with open(bmd_path, "rb") as f:
            data = f.read()
        xor = [0xFC, 0xCF, 0xAB]
        dec = bytearray(len(data))
        for i in range(len(data)):
            dec[i] = data[i] ^ xor[i % 3]
        import re
        texto = dec.decode('latin-1', errors='replace')
        itens = []
        for m in re.finditer(r'd[WV]\d+d[WV]([A-Z][a-zA-Z\s]{3,50}?)(?:\x00)', texto):
            nome = m.group(1).strip()
            if nome and len(nome) >= 3 and 'WdW' not in nome and 'MdW' not in nome:
                itens.append({"index": len(itens), "name": nome})
        return itens
    # ─── ItemTooltip.bmd ─────────────────────────────
    def read_item_tooltip(self, bmd_path):
        with open(bmd_path, "rb") as f:
            data = f.read()
        xor = [0xFC, 0xCF, 0xAB]
        dec = bytearray(len(data))
        for i in range(len(data)):
            dec[i] = data[i] ^ xor[i % 3]
        import re
        texto = dec.decode('latin-1', errors='replace')
        itens = []
        # Extrair strings que parecem nomes de itens (comecam com maiuscula, 3+ letras)
        # Pular lixo tipo dW3dW3, VdW, etc
        for m in re.finditer(r'[\x00-\x1F]([A-Z][a-zA-Z\s]{3,60}?)(?:\x00)', texto):
            nome = m.group(1).strip()
            if len(nome) < 4: continue
            if re.match(r'^[A-Z][a-z]{1,2}$', nome): continue
            if any(x in nome for x in ['dW', 'W3', 'VdW', 'GdW', 'WdW', 'MdW', 'EdW']): continue
            if any(c.isdigit() for c in nome) and sum(1 for c in nome if c.isdigit()) > 3: continue
            itens.append({"index": len(itens), "name": nome})
        return itens
    def read_server_list(self, bmd_path):  return self._parse_xor_bmd(bmd_path)
    def read_quest_words(self, bmd_path):  return self._parse_xor_bmd(bmd_path)
    def read_quest_progress(self, bmd_path): return self._parse_xor_bmd(bmd_path)
    def read_item_add_option(self, bmd_path): return self._parse_xor_bmd(bmd_path)
    def read_master_skill_tree_data(self, bmd_path): return self._parse_xor_bmd(bmd_path)
    def read_master_skill_tool_tip(self, bmd_path): return self._parse_xor_bmd(bmd_path)
    def read_item_tool_tip(self, bmd_path): return self._parse_xor_bmd(bmd_path)
    def read_item_level_tooltip(self, bmd_path): return self._parse_xor_bmd(bmd_path)
    def read_item_text_tooltip(self, bmd_path): return self._parse_xor_bmd(bmd_path)
    def read_npc_name(self, bmd_path):     return self._parse_xor_bmd(bmd_path)
    def read_info_tooltip_text(self, bmd_path): return self._parse_xor_bmd(bmd_path)
    def read_help_data(self, bmd_path):    return self._parse_xor_bmd(bmd_path)

    # ─── MasterSkillTooltip.bmd ─────────────────────
    def read_master_skill_tooltip(self, bmd_path):
        with open(bmd_path, "rb") as f:
            data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        texto = dec.decode('latin-1', errors='replace')
        import re; itens = []
        for m in re.finditer(r'[\x00-\x1F]([A-Z][\x20-\x7E]{5,120}?)(?:\x00)', texto):
            nome = m.group(1).strip()
            if nome and len(nome) >= 5 and 'dW' not in nome and 'W3' not in nome:
                if any(c.isalpha() for c in nome):
                    itens.append({"index": len(itens), "text": nome})
        return itens

    # ─── ItemTooltipText.bmd ───────────────────────
    def read_item_tooltip_text(self, bmd_path):
        with open(bmd_path, "rb") as f:
            data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        texto = dec.decode('latin-1', errors='replace')
        import re; itens = []
        for m in re.finditer(r'[\x00-\x1F]([A-Za-z][\x20-\x7E]{5,120}?)(?:\x00)', texto):
            txt = m.group(1).strip()
            if txt and len(txt) >= 5 and 'dW' not in txt and 'W3' not in txt:
                if any(c.isalpha() for c in txt):
                    itens.append({"index": len(itens), "text": txt})
        return itens

    # ─── ItemLevelTooltip.bmd ──────────────────────
    def read_item_level_tooltip(self, bmd_path):
        with open(bmd_path, "rb") as f:
            data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        texto = dec.decode('latin-1', errors='replace')
        import re; itens = []
        for m in re.finditer(r'[\x00-\x1F]([A-Z][a-zA-Z\s]{4,60}?)(?:\x00)', texto):
            nome = m.group(1).strip()
            if nome and len(nome) >= 4 and 'dW' not in nome and 'W3' not in nome:
                itens.append({"index": len(itens), "name": nome})
        return itens

    # ─── QuestWords.bmd ────────────────────────────
    def read_quest_words(self, bmd_path):
        with open(bmd_path, "rb") as f:
            data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        texto = dec.decode('latin-1', errors='replace')
        import re; itens = []
        for m in re.finditer(r'(?:^|[\x00-\x1F])([A-Z][\x20-\x7E]{10,300}?)(?:\x00)', texto):
            txt = m.group(1).strip()
            if txt and len(txt) >= 10 and 'dW' not in txt and 'W3' not in txt:
                if any(c.isalpha() for c in txt):
                    itens.append({"index": len(itens), "text": txt[:200]})
        return itens

    # ─── Slide.bmd ─────────────────────────────────
    def read_slide(self, bmd_path):
        with open(bmd_path, "rb") as f:
            data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        texto = dec.decode('latin-1', errors='replace')
        import re; itens = []
        for m in re.finditer(r'(?:^|[\x00-\x1F])([A-Z][\x20-\x7E]{10,200}?)(?:\x00)', texto):
            txt = m.group(1).strip()
            if txt and len(txt) >= 10 and 'dW' not in txt and 'W3' not in txt:
                if any(c.isalpha() for c in txt):
                    itens.append({"index": len(itens), "text": txt})
        return itens

    # ─── Filter.bmd ────────────────────────────────
    def read_filter(self, bmd_path):
        with open(bmd_path, "rb") as f: data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        import re
        texto = dec.decode('latin-1', errors='replace')
        palavras = re.findall(r'[\x20-\x7E]{3,}', texto)
        return [p for p in palavras if any(c.isalpha() for c in p) and 'dW' not in p and 'W3' not in p and len(p) > 2]

    def read_filter_name(self, bmd_path):
        with open(bmd_path, "rb") as f: data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        import re
        texto = dec.decode('latin-1', errors='replace')
        palavras = re.findall(r'[\x20-\x7E]{3,}', texto)
        return [p for p in palavras if any(c.isalpha() for c in p) and 'dW' not in p and 'W3' not in p and len(p) > 2]

    def read_item_set_option(self, bmd_path):
        with open(bmd_path, "rb") as f: data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        import re; itens = []
        texto = dec.decode('latin-1', errors='replace')
        for m in re.finditer(r'd[WV]\d+d[WV]([A-Z][a-zA-Z\s]{3,60}?)(?:\x00)', texto):
            nome = m.group(1).strip()
            if nome and len(nome) >= 3 and 'WdW' not in nome and 'MdW' not in nome:
                itens.append({"index": len(itens), "name": nome})
        return itens

    def read_item_set_type(self, bmd_path):
        with open(bmd_path, "rb") as f: data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        import re; itens = []
        texto = dec.decode('latin-1', errors='replace')
        for m in re.finditer(r'd[WV]\d+d[WV]([A-Z][a-zA-Z\s]{3,60}?)(?:\x00)', texto):
            nome = m.group(1).strip()
            if nome and len(nome) >= 3 and 'WdW' not in nome and 'MdW' not in nome:
                itens.append({"index": len(itens), "name": nome})
        return itens

    def read_quest_progress(self, bmd_path):
        with open(bmd_path, "rb") as f: data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        import re; itens = []
        texto = dec.decode('latin-1', errors='replace')
        for m in re.finditer(r'(?:^|[\x00-\x1F])([A-Z][\x20-\x7E]{8,200}?)(?:\x00)', texto):
            txt = m.group(1).strip()
            if txt and len(txt) >= 8 and 'dW' not in txt and 'W3' not in txt and any(c.isalpha() for c in txt):
                itens.append({"index": len(itens), "text": txt})
        return itens

    def read_item_add_option(self, bmd_path):
        with open(bmd_path, "rb") as f: data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        import re; itens = []
        texto = dec.decode('latin-1', errors='replace')
        for m in re.finditer(r'd[WV]\d+d[WV]([A-Z][a-zA-Z\s]{4,60}?)(?:\x00)', texto):
            nome = m.group(1).strip()
            if nome and len(nome) >= 4 and 'WdW' not in nome and 'MdW' not in nome:
                itens.append({"index": len(itens), "name": nome})
        return itens

    def read_master_skill_tree_data(self, bmd_path):
        with open(bmd_path, "rb") as f: data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        import re; itens = []
        texto = dec.decode('latin-1', errors='replace')
        for m in re.finditer(r'd[WV]\d+d[WV]([A-Z][a-zA-Z\s]{3,60}?)(?:\x00)', texto):
            nome = m.group(1).strip()
            if nome and len(nome) >= 3 and 'WdW' not in nome and 'MdW' not in nome:
                itens.append({"index": len(itens), "name": nome})
        return itens

    def read_server_list(self, bmd_path):
        with open(bmd_path, "rb") as f: data = f.read()
        xor = [0xFC, 0xCF, 0xAB]; dec = bytearray(len(data))
        for i in range(len(data)): dec[i] = data[i] ^ xor[i % 3]
        import re
        texto = dec.decode('latin-1', errors='replace')
        strs = re.findall(r'[\x20-\x7E]{3,}', texto)
        return [s for s in strs if any(c.isalpha() for c in s) and 'dW' not in s and len(s) > 2]

    def read_npc_name(self, bmd_path):
        """NpcName.txt — texto puro no formato: index tipo \"nome\""""
        with open(bmd_path, "rb") as f:
            raw = f.read()
        # Formato: index tipo "nome"
        import re
        itens = []
        for enc in ['utf-8', 'latin-1']:
            try:
                texto = raw.decode(enc)
                break
            except:
                continue
        for linha in texto.split('\n'):
            linha = linha.strip()
            m = re.match(r'(\d+)\s+\d+\s+\"([^\"]+)\"', linha)
            if m:
                itens.append({"index": int(m.group(1)), "name": m.group(2)})
        return itens


    # ─── Utilitarios simples ───────────────────────
    def tamanho_arquivo(self, bmd_path):
        """Retorna o tamanho do arquivo BMD em bytes."""
        return os.path.getsize(bmd_path)

    def existe(self, bmd_path):
        """Verifica se o arquivo BMD existe no disco."""
        return os.path.exists(bmd_path)

    def fazer_backup(self, bmd_path):
        """Cria uma copia .bak do arquivo BMD."""
        shutil.copy2(bmd_path, bmd_path + ".bak")
        return bmd_path + ".bak"

    def extensao_valida(self, bmd_path):
        """Verifica se o arquivo possui extensao .bmd."""
        return bmd_path.lower().endswith(".bmd")

    def nome_base(self, bmd_path):
        """Retorna o nome do arquivo sem caminho e sem extensao."""
        return os.path.splitext(os.path.basename(bmd_path))[0]

    def read_server_list(self, path):
        import os
        if not os.path.exists(path): return []
        with open(path, 'rb') as f: d = f.read()
        xor=[0xFC,0xCF,0xAB]; dec=bytearray(len(d))
        for i in range(len(d)): dec[i]=d[i]^xor[i%3]
        import re
        texto=dec.decode('latin-1',errors='replace')
        return [{'index':i,'text':s} for i,s in enumerate(set(re.findall(r'[\x20-\x7E]{4,}',texto))) if any(c.isalpha() for c in s) and 'dW' not in s]

    def read_quest_progress(self, path):
        import os
        if not os.path.exists(path): return []
        with open(path, 'rb') as f: d = f.read()
        xor=[0xFC,0xCF,0xAB]; dec=bytearray(len(d))
        for i in range(len(d)): dec[i]=d[i]^xor[i%3]
        import re
        texto=dec.decode('latin-1',errors='replace')
        return [{'index':i,'text':s} for i,s in enumerate(set(re.findall(r'[\x20-\x7E]{4,}',texto))) if any(c.isalpha() for c in s) and 'dW' not in s]

    def read_item_add_option(self, path):
        import os
        if not os.path.exists(path): return []
        with open(path, 'rb') as f: d = f.read()
        xor=[0xFC,0xCF,0xAB]; dec=bytearray(len(d))
        for i in range(len(d)): dec[i]=d[i]^xor[i%3]
        import re
        texto=dec.decode('latin-1',errors='replace')
        return [{'index':i,'text':s} for i,s in enumerate(set(re.findall(r'[\x20-\x7E]{4,}',texto))) if any(c.isalpha() for c in s) and 'dW' not in s]

    def read_master_skill_tree_data(self, path):
        import os
        if not os.path.exists(path): return []
        with open(path, 'rb') as f: d = f.read()
        xor=[0xFC,0xCF,0xAB]; dec=bytearray(len(d))
        for i in range(len(d)): dec[i]=d[i]^xor[i%3]
        import re
        texto=dec.decode('latin-1',errors='replace')
        return [{'index':i,'text':s} for i,s in enumerate(set(re.findall(r'[\x20-\x7E]{4,}',texto))) if any(c.isalpha() for c in s) and 'dW' not in s]

    def read_item_set_type(self, path):
        import os
        if not os.path.exists(path): return []
        with open(path, 'rb') as f: d = f.read()
        xor=[0xFC,0xCF,0xAB]; dec=bytearray(len(d))
        for i in range(len(d)): dec[i]=d[i]^xor[i%3]
        import re
        texto=dec.decode('latin-1',errors='replace')
        return [{'index':i,'text':s} for i,s in enumerate(set(re.findall(r'[\x20-\x7E]{4,}',texto))) if any(c.isalpha() for c in s) and 'dW' not in s]

    def read_mix_txt(self, path=r'C:\takumi\MU_SERVER\Data\Mix\MixSuccessRate.txt'):
        import os
        if not os.path.exists(path): return []
        itens = []
        with open(path, 'r', encoding='utf-8', errors='ignore') as f:
            for linha in f:
                linha = linha.strip()
                if not linha: continue
                import re
                m = re.match(r'//--\s*(\d+)\s*=\s*(.+)', linha)
                if m:
                    itens.append({'index': int(m.group(1)), 'name': m.group(2).strip()})
        return itens

    def read_monster_txt(self, path=r'C:\takumi\MU_SERVER\Data\Monster\Monster.txt'):
        import os
        if not os.path.exists(path): return []
        import re
        monsters = []
        with open(path, 'r', encoding='utf-8', errors='ignore') as f:
            for linha in f:
                linha = linha.strip()
                if not linha or linha.startswith('//') or linha.lower() == 'end': continue
                m = re.search(r'"([^"]+)"', linha)
                if m:
                    monsters.append({'name': m.group(1)})
        return monsters

    # ─── JewelOfHarmonySmelt.bmd ────────────────────
    def read_jewel_harmony_smelt(self, bmd_path):
        if not os.path.exists(bmd_path): return []
        with open(bmd_path, 'rb') as f: d = f.read()
        xor=[0xFC,0xCF,0xAB]; dec=bytearray(len(d))
        for i in range(len(d)): dec[i]=d[i]^xor[i%3]
        import re
        texto=dec.decode('latin-1',errors='replace')
        itens=[]
        for s in re.findall(r'[\x20-\x7E]{4,}',texto):
            if any(c.isalpha() for c in s) and 'dW' not in s and len(s)>3:
                if s not in [x['name'] for x in itens]:
                    itens.append({'index':len(itens),'name':s})
        return itens

    # ─── ServerList.bmd ─────────────────────────────
    def read_server_list(self, bmd_path):
        if not os.path.exists(bmd_path): return []
        with open(bmd_path, 'rb') as f: d = f.read()
        xor=[0xFC,0xCF,0xAB]; dec=bytearray(len(d))
        for i in range(len(d)): dec[i]=d[i]^xor[i%3]
        import re
        texto=dec.decode('latin-1',errors='replace')
        strs=re.findall(r'[\x20-\x7E]{5,}',texto)
        return [s for s in strs if any(c.isalpha() for c in s) and 'dW' not in s]

    # ─── Quest.bmd ─────────────────────────────────
    def read_quest(self, bmd_path):
        if not os.path.exists(bmd_path): return []
        with open(bmd_path, 'rb') as f: d = f.read()
        xor=[0xAB,0xFC,0xCF]; dec=bytearray(len(d))
        for i in range(len(d)): dec[i]=d[i]^xor[i%3]
        import re
        texto=dec.decode('latin-1',errors='replace')
        itens=[]
        for m in re.finditer(r'(?:^|[\x00-\x1F])([A-Z][a-zA-Z\s]{4,60}?)(?:\x00)', texto):
            nome=m.group(1).strip()
            if nome and len(nome)>=4 and 'W3' not in nome:
                if nome not in [x['name'] for x in itens]:
                    itens.append({'index':len(itens),'name':nome})
        return itens

    # ─── QuestProgress.bmd ─────────────────────────
    def read_quest_progress(self, bmd_path):
        if not os.path.exists(bmd_path): return []
        with open(bmd_path, 'rb') as f: d = f.read()
        xor=[0xFC,0xCF,0xAB]; dec=bytearray(len(d))
        for i in range(len(d)): dec[i]=d[i]^xor[i%3]
        import re
        texto=dec.decode('latin-1',errors='replace')
        itens=[]
        for s in re.findall(r'[\x20-\x7E]{5,}',texto):
            if any(c.isalpha() for c in s) and 'dW' not in s and 'W3' not in s and len(s)>4:
                if s not in [x['text'] for x in itens]:
                    itens.append({'index':len(itens),'text':s})
        return itens

    # ─── credit.bmd ────────────────────────────────
    def read_credit(self, bmd_path):
        if not os.path.exists(bmd_path): return []
        with open(bmd_path, 'rb') as f: d = f.read()
        xor=[0xFC,0xCF,0xAB]; dec=bytearray(len(d))
        for i in range(len(d)): dec[i]=d[i]^xor[i%3]
        import re
        texto=dec.decode('latin-1',errors='replace')
        strs=re.findall(r'[\x20-\x7E]{5,}',texto)
        return [s for s in strs if any(c.isalpha() for c in s) and 'dW' not in s]

    # ─── NPCDialogue.bmd ──────────────────────────
    def read_npc_dialogue(self, bmd_path):
        if not os.path.exists(bmd_path): return []
        with open(bmd_path, 'rb') as f: d = f.read()
        xor=[0xFC,0xCF,0xAB]; dec=bytearray(len(d))
        for i in range(len(d)): dec[i]=d[i]^xor[i%3]
        import re
        texto=dec.decode('latin-1',errors='replace')
        itens=[]
        for s in re.findall(r'[\x20-\x7E]{5,}',texto):
            if any(c.isalpha() for c in s) and 'dW' not in s and 'W3' not in s and len(s)>4:
                if s not in [x['text'] for x in itens]:
                    itens.append({'index':len(itens),'text':s})
        return itens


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

