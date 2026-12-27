// A ZIP without compression: photos and PDFs are already compressed.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** entries: [{name, bytes}] with different names. */
export function zip(entries, when = new Date()) {
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1), date = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const parts = [], index = [];
  let at = 0;
  const block = (size, fill) => { const v = new DataView(new ArrayBuffer(size)); fill(v); return new Uint8Array(v.buffer); };
  for (const { name, bytes } of entries) {
    const label = new TextEncoder().encode(name), sum = crc(bytes);
    const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, date, true); v.setUint32(o + 10, sum, true); v.setUint32(o + 14, bytes.length, true); v.setUint32(o + 18, bytes.length, true); v.setUint16(o + 22, label.length, true); };
    const head = block(30, v => { v.setUint32(0, 0x04034b50, true); common(v, 4); });
    index.push(block(46, v => { v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, at, true); }), label);
    parts.push(head, label, bytes);
    at += 30 + label.length + bytes.length;
  }
  const size = index.reduce((n, b) => n + b.length, 0);
  const end = block(22, v => { v.setUint32(0, 0x06054b50, true); v.setUint16(8, entries.length, true); v.setUint16(10, entries.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); });
  const out = new Uint8Array(at + size + 22);
  let p = 0;
  for (const b of [...parts, ...index, end]) { out.set(b, p); p += b.length; }
  return out;
}
