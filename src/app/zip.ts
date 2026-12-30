/** A very small .zip writer (no compression), so students can take their files home. */
const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = TABLE[(c ^ b) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
export function zipBytes(files: { name: string; text: string }[]): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const index: Uint8Array[] = [];
  let at = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = enc.encode(f.text);
    const common = new DataView(new ArrayBuffer(26));
    common.setUint16(0, 20, true); common.setUint16(2, 0x0800, true); common.setUint16(8, 0x5c21, true);
    common.setUint32(10, crc32(data), true); common.setUint32(14, data.length, true); common.setUint32(18, data.length, true);
    common.setUint16(22, name.length, true);
    const head = new Uint8Array(common.buffer);
    const local = [new Uint8Array([0x50, 0x4b, 3, 4]), head, name, data];
    const offset = new DataView(new ArrayBuffer(14));
    offset.setUint32(10, at, true);
    index.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), head, new Uint8Array(offset.buffer), name);
    local.forEach((p) => { parts.push(p); at += p.length; });
  }
  const size = index.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, size, true); end.setUint32(16, at, true);
  const all = [...parts, ...index, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of all) { out.set(p, o); o += p.length; }
  return out;
}
export function save(name: string, data: BlobPart, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export const zip = (name: string, files: { name: string; text: string }[]) => save(name, zipBytes(files) as BlobPart, 'application/zip');
