// Water on the map of a city whose coast is more than one line: islands, creeks, a palm made of sand. Drawn from the same small squares that tell the game where the sea is (sea.bin).
const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/** Returns draw(ctx, level, x0, z0, size): the water of one tile. From far away a picture is stretched over it, from close by the edges are cut corner to corner. */
export function seaOf(c, col) {
  const { sw: W, sd: H, sea: S, x0: X0, z0: Z0 } = c, wet = (i, j) => { const k = Math.max(0, Math.min(H - 1, j)) * W + Math.max(0, Math.min(W - 1, i)); return c.seaBits[k >> 3] >> (k & 7) & 1; };
  const pic = make(W, H), p = pic.getContext('2d'), im = p.createImageData(W, H), d = im.data, n = parseInt(col.slice(1), 16); for (let k = 0; k < W * H; k++) if (c.seaBits[k >> 3] >> (k & 7) & 1) { d[k * 4] = n >> 16; d[k * 4 + 1] = n >> 8 & 255; d[k * 4 + 2] = n & 255; d[k * 4 + 3] = 255; } p.putImageData(im, 0, 0);
  const FAR = 6e3, X1 = X0 + W * S, Z1 = Z0 + H * S;
  return (x, level, x0, z0, size) => {
    if (x0 < X0 || z0 < Z0 || x0 + size > X1 || z0 + size > Z1) { // beyond the map it goes on as at the edge
      for (const [a, b, w, h, A, B, U, V] of [[0, 0, 1, H, X0 - FAR, Z0, FAR, H * S], [W - 1, 0, 1, H, X1, Z0, FAR, H * S], [0, 0, W, 1, X0, Z0 - FAR, W * S, FAR], [0, H - 1, W, 1, X0, Z1, W * S, FAR], [0, 0, 1, 1, X0 - FAR, Z0 - FAR, FAR, FAR], [W - 1, 0, 1, 1, X1, Z0 - FAR, FAR, FAR], [0, H - 1, 1, 1, X0 - FAR, Z1, FAR, FAR], [W - 1, H - 1, 1, 1, X1, Z1, FAR, FAR]]) x.drawImage(pic, a, b, w, h, A, B, U, V);
    }
    if (level < 3) return x.drawImage(pic, X0, Z0, W * S, H * S);
    const i0 = Math.max(-1, Math.floor((x0 - X0) / S - 0.5)), i1 = Math.min(W - 1, Math.ceil((x0 + size - X0) / S)), j0 = Math.max(-1, Math.floor((z0 - Z0) / S - 0.5)), j1 = Math.min(H - 1, Math.ceil((z0 + size - Z0) / S)); x.fillStyle = col; x.beginPath();
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { // between the middles of four squares
      const a = wet(i, j), b = wet(i + 1, j), e = wet(i + 1, j + 1), f = wet(i, j + 1), m = a + b + e + f; if (!m) continue; const x2 = X0 + (i + 0.5) * S, z2 = Z0 + (j + 0.5) * S;
      if (m === 4) { let q = i + 1; while (q <= i1 && wet(q, j) && wet(q + 1, j) && wet(q, j + 1) && wet(q + 1, j + 1)) q++; x.rect(x2, z2, (q - i) * S + 0.3, S + 0.3); i = q - 1; continue; }
      const c4 = [[a, 0, 0], [b, 1, 0], [e, 1, 1], [f, 0, 1]], pts = []; for (let q = 0; q < 4; q++) { const [u, px, pz] = c4[q], [v, qx, qz] = c4[(q + 1) % 4]; if (u) pts.push([px, pz]); if (u !== v) pts.push([(px + qx) / 2, (pz + qz) / 2]); }
      pts.forEach(([u, v], q) => (q ? x.lineTo(x2 + u * S, z2 + v * S) : x.moveTo(x2 + u * S, z2 + v * S))); x.closePath();
    }
    x.fill();
  };
}
