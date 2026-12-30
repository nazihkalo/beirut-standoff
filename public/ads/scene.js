// Shows an ad on a board in a real picture of the game: a canvas is stretched so that its corners land on the corners of the board.
/** Corners of the boards, as shares of the picture's width and height: top left, top right, bottom right, bottom left. The game itself worked them out when the pictures were taken. */
export const CORNERS = {
  big: [[0.48054, 0.31219], [0.78959, 0.1468], [0.82343, 0.4316], [0.4788, 0.54472]],
  street: [[0.33463, 0.24976], [0.55534, 0.23925], [0.55428, 0.7569], [0.33765, 0.74219]],
};
/** The CSS matrix that moves a w x h box onto four points in pixels. */
export function warp(w, h, p) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / d, k = (dx1 * dy3 - dx3 * dy1) / d;
  return [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
}
/** Keeps a canvas on its board, whatever the size of the picture around it. */
export function pin(canvas, kind) {
  const box = canvas.parentElement, fit = () => { const W = box.clientWidth, H = box.clientHeight; if (W && H) canvas.style.transform = `matrix3d(${warp(canvas.width, canvas.height, CORNERS[kind].map(([x, y]) => [x * W, y * H])).join()})`; };
  Object.assign(canvas.style, { width: canvas.width + 'px', height: canvas.height + 'px' }); new ResizeObserver(fit).observe(box); fit();
}
