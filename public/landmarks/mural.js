// The long white wall along the empty plot east of Martyrs' Square, covered in street art.
// Line, height and setback after panoramas 178748694129320 and 464632858127725. The art itself is original (tools/downtown/wall.html), not a copy of the real pieces.
const LINE = [[33.896899, 35.507824], [33.896495, 35.507688], [33.896108, 35.507565], [33.895965, 35.507502], [33.89539, 35.50732], [33.894986, 35.50719]]; // north to south
const H = 2.5, T = 0.14, STRIP = 40, ROWS = 6;

export const mural = {
  build(A, w) {
    const P = LINE.map((p) => w.toLocal(...p)); if (P.every((p) => Math.hypot(p[0], p[1]) > 700)) return false;
    let run = 0;
    for (let i = 1; i < P.length; i++) {
      const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // local frame: x runs south along the wall, +z faces the square
      A.at(a[0], 0, a[1], -Math.atan2(b[1] - a[1], b[0] - a[0]), () => {
        for (let s = 0; s < L - 0.01;) {
          const u0 = (run + s) / STRIP, k = Math.floor(u0 + 1e-6), e = Math.min(L, (k + 1) * STRIP - run), r = k % ROWS, v0 = 1 - (r + 0.992) / ROWS, v1 = 1 - (r + 0.008) / ROWS, f = u0 - k, g = (run + e) / STRIP - k;
          A.quad('mural', [s, 0, T], [e, 0, T], [e, H, T], [s, H, T], '#ffffff', null, [[f, v0], [g, v0], [g, v1], [f, v1]]); s = e;
        }
        A.quad('concrete', [L, 0, -T], [0, 0, -T], [0, H, -T], [L, H, -T], '#a9a69e'); // bare concrete towards the plot
        A.box('concrete', -0.04, H, -T - 0.05, L + 0.04, H + 0.09, T + 0.05, '#c9c6bd');
        for (const x of i === 1 ? [0] : i === P.length - 1 ? [L] : []) A.box('concrete', x - 0.12, 0, -T - 0.03, x + 0.12, H + 0.02, T + 0.03, '#cfccc4');
      });
      w.walls.add(a, b, H, { landmark: true }); run += L;
    }
    return true;
  },
};
