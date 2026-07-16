// Parser de ItemTooltip.bmd (textos de tooltip customizados de itens do MU Online).
//
// IMPORTANTE: ao contrário dos outros arquivos deste diretório, este parser NÃO foi
// portado do xulek/muonline-bmd-viewer — aquele projeto não inclui um leitor de
// ItemTooltip.bmd. O formato desse arquivo não é documentado publicamente e varia
// entre distribuições de servidor privado (cada "core" costuma gerar o seu). A
// implementação abaixo é best-effort:
//   1. Reaproveita o mesmo envelope "BMD" (assinatura + versão + FileCryptor/LEA)
//      usado pelos modelos, já que o arquivo é um ".bmd" oficial do cliente.
//   2. Assume que o payload decifrado segue o padrão comum a outros recursos de
//      itens do MU (Item.bmd): int32 com a contagem de registros, seguido de N
//      blocos de tamanho fixo, cada um ofuscado com XOR de 3 bytes.
//   3. Dentro de cada bloco extrai o índice do item (int32) e as strings
//      terminadas em NUL restantes como linhas de texto.
// Valide o resultado contra o ItemTooltip.bmd real do servidor (em
// C:\takumi\CLIENT\Data\Item\) e ajuste os offsets se os campos não baterem.

import { decryptFileCryptor, decryptBmdLea, xorBuxMask } from './file-cryptor';

export interface ItemTooltipEntry {
  group: number;
  index: number;
  lines: string[];
}

function decryptBmdContainer(buffer: ArrayBuffer): Uint8Array {
  const work = buffer.slice(0);
  const view = new DataView(work);

  const id = new TextDecoder('ascii').decode(work.slice(0, 3));
  if (id !== 'BMD') {
    // Nem todo recurso do cliente usa o envelope "BMD" — se não bater, assume
    // que o arquivo já está em texto/binário plano.
    return new Uint8Array(work);
  }

  const version = view.getUint8(3);
  if (version !== 12 && version !== 15) return new Uint8Array(work, 4);

  const size = view.getInt32(4, true);
  const enc = new Uint8Array(work, 8, size);
  return version === 12 ? decryptFileCryptor(enc) : decryptBmdLea(enc);
}

function splitNullTerminatedStrings(bytes: Uint8Array): string[] {
  const decoder = new TextDecoder('windows-1252', { fatal: false });
  const lines: string[] = [];
  let start = 0;
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === 0) {
      if (i > start) {
        const text = decoder.decode(bytes.subarray(start, i)).trim();
        if (text) lines.push(text);
      }
      start = i + 1;
    }
  }
  if (start < bytes.length) {
    const text = decoder.decode(bytes.subarray(start)).trim();
    if (text) lines.push(text);
  }
  return lines;
}

/** Faz o parse de um ItemTooltip.bmd em uma lista de entradas { group, index, lines }. */
export function parseItemTooltip(buffer: ArrayBuffer): ItemTooltipEntry[] {
  const decrypted = decryptBmdContainer(buffer);
  if (decrypted.byteLength < 8) return [];

  const view = new DataView(decrypted.buffer, decrypted.byteOffset, decrypted.byteLength);
  const recordCount = view.getInt32(0, true);
  if (recordCount <= 0 || recordCount > 100_000) return [];

  const bytesPerRecord = Math.floor((decrypted.byteLength - 4) / recordCount);
  if (bytesPerRecord < 8) return [];

  const entries: ItemTooltipEntry[] = [];
  let offset = 4;

  for (let i = 0; i < recordCount && offset + bytesPerRecord <= decrypted.byteLength; i++) {
    const raw = decrypted.subarray(offset, offset + bytesPerRecord);
    const record = xorBuxMask(raw);
    const recordView = new DataView(record.buffer, record.byteOffset, record.byteLength);

    const group = recordView.getUint16(0, true);
    const index = recordView.getUint16(2, true);
    const lines = splitNullTerminatedStrings(record.subarray(4));

    if (lines.length > 0) entries.push({ group, index, lines });

    offset += bytesPerRecord;
  }

  return entries;
}

/** Busca a entrada de tooltip de um item específico pelo par (group, index) do MU Online. */
export function findItemTooltip(entries: ItemTooltipEntry[], group: number, index: number): ItemTooltipEntry | undefined {
  return entries.find((e) => e.group === group && e.index === index);
}
