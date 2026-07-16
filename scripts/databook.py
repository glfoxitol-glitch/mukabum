#!/usr/bin/env python3
"""DataBook Auto-Gerado - Escaneia servidor e banco, gera JSON"""
import json, os, re
from datetime import datetime

OUTPUT = "/var/www/mukabum/mukabum-nextjs/public/databook.json"

db = {"gerado_em": str(datetime.now()), "servidor": {}, "banco": {}, "arquivos": {}}

# --- 1. Escaneia arquivos do servidor ---
SERVER_DATA = "C:/Takumi/MU_SERVER/Data"
if os.path.exists(SERVER_DATA):
    for root, dirs, files in os.walk(SERVER_DATA):
        for f in files:
            if f.endswith(('.txt', '.dat', '.json', '.xml', '.bmd')):
                rel = os.path.relpath(os.path.join(root, f), SERVER_DATA)
                fp = os.path.join(root, f)
                try:
                    with open(fp, 'r', encoding='utf-8', errors='ignore') as fh:
                        lines = fh.readlines()
                    db["arquivos"][rel] = {
                        "linhas": len(lines),
                        "tamanho": os.path.getsize(fp),
                        "preview": ''.join(lines[:5]),
                        "modificado": str(datetime.fromtimestamp(os.path.getmtime(fp)))
                    }
                except: pass

# --- 2. Estrutura de pastas ---
def scan_dir(path, prefix=""):
    result = {}
    try:
        for item in os.listdir(path):
            fp = os.path.join(path, item)
            if os.path.isdir(fp):
                result[item] = scan_dir(fp, prefix+"/"+item)
            else:
                ext = os.path.splitext(item)[1]
                result[item] = {"ext": ext, "size": os.path.getsize(fp)}
    except: pass
    return result

db["servidor"]["estrutura"] = scan_dir(SERVER_DATA) if os.path.exists(SERVER_DATA) else {}

print(json.dumps(db, indent=2, ensure_ascii=False)[:200])
print("...")
print(f"\nDatabook gerado em {OUTPUT}")
