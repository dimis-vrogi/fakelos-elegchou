// Writes and reads a ZIP. Written without compression, because photos and PDFs are already compressed.
// Contents are handled one at a time and kept in a Blob, which the browser can put on disk,
// so that a manager's forty properties fit in a phone's memory too.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** @param entries [{name, read}] with different names; read() gives the content. @returns a Blob */
export async function zip(entries, when = new Date()) {
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1), date = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const parts = [], index = [];
  let at = 0;
  const block = (size, fill) => { const v = new DataView(new ArrayBuffer(size)); fill(v); return new Uint8Array(v.buffer); };
  for (const { name, read } of entries) {
    const bytes = await read(), label = new TextEncoder().encode(name), sum = crc(bytes);
    const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, date, true); v.setUint32(o + 10, sum, true); v.setUint32(o + 14, bytes.length, true); v.setUint32(o + 18, bytes.length, true); v.setUint16(o + 22, label.length, true); };
    index.push(block(46, v => { v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, at, true); }), label);
    parts.push(new Blob([block(30, v => { v.setUint32(0, 0x04034b50, true); common(v, 4); }), label, bytes]));
    at += 30 + label.length + bytes.length;
    if (at > 0xffffffff || entries.length > 0xffff) throw new Error('too big for a zip');
  }
  const size = index.reduce((n, b) => n + b.length, 0);
  const end = block(22, v => { v.setUint32(0, 0x06054b50, true); v.setUint16(8, entries.length, true); v.setUint16(10, entries.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); });
  return new Blob([...parts, ...index, end], { type: 'application/zip' });
}

/** Reads the list of a ZIP. @returns a Map from each name to a function that gives its content, and that throws when it is damaged. */
export async function unzip(blob) {
  const part = async (from, size) => { const b = new Uint8Array(await blob.slice(from, from + size).arrayBuffer()); if (b.length !== size) throw new Error('damaged zip'); return b; };
  const view = b => new DataView(b.buffer, b.byteOffset, b.byteLength), start = Math.max(0, blob.size - 66_000), tail = view(await part(start, blob.size - start)), out = new Map();
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip');
  const index = await part(tail.getUint32(end + 16, true), tail.getUint32(end + 12, true)), v = view(index);
  let p = 0;
  for (let n = tail.getUint16(end + 10, true); n > 0; n--) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('damaged zip');
    const way = v.getUint16(p + 10, true), sum = v.getUint32(p + 16, true), size = v.getUint32(p + 20, true), label = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = new TextDecoder().decode(index.subarray(p + 46, p + 46 + label));
    if (!name.endsWith('/')) out.set(name, async () => {
      const head = view(await part(at, 30));
      let bytes = await part(at + 30 + head.getUint16(26, true) + head.getUint16(28, true), size);
      // Written by us it is never compressed, but someone may have packed it again.
      if (way === 8) bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      else if (way) throw new Error('unknown compression');
      if (crc(bytes) !== sum) throw new Error('damaged zip');
      return bytes;
    });
    p += 46 + label + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}
