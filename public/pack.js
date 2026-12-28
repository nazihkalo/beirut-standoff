// Numbers packed so that the network shrinks them well: each value is stored as the step from the one before it, low bytes first, then high bytes.
/** `wide` is the numbers per point, `bytes` is 1 or 2 per number. Gives the values as unsigned whole numbers. */
export function pack(a, wide, bytes) {
  const n = a.length / wide, out = new Uint8Array(a.length * bytes), top = bytes === 2 ? 65535 : 255; let o = 0;
  for (let c = 0; c < wide; c++) {
    let was = 0; for (let i = 0; i < n; i++, o++) {
      let d = (a[i * wide + c] - was) & top; was = a[i * wide + c]; if (d > top >> 1) d -= top + 1; d = d < 0 ? -d * 2 - 1 : d * 2; // small steps either way become small numbers
      out[o] = d & 255; if (bytes === 2) out[o + n] = d >> 8;
    }
    if (bytes === 2) o += n;
  }
  return out;
}
/** Undoes `pack`. */
export function unpack(b, wide, bytes) {
  const size = b.length / bytes, n = size / wide, out = bytes === 2 ? new Uint16Array(size) : new Uint8Array(size); let o = 0;
  for (let c = 0; c < wide; c++) {
    let was = 0; for (let i = 0, k = c; i < n; i++, k += wide, o++) { const d = bytes === 2 ? b[o] | b[o + n] << 8 : b[o]; was += d & 1 ? -((d + 1) >> 1) : d >> 1; out[k] = was; }
    if (bytes === 2) o += n;
  }
  return out;
}
