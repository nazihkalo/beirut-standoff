// Full-screen moments that belong to the simulation: fade to black, being caught, and the garage counter.
const el = (css, parent = document.body, tag = 'div') => { const e = document.createElement(tag); e.style.cssText = css; parent.append(e); return e; };
const GLASS = 'background:rgba(20,28,34,.72);backdrop-filter:blur(10px);color:#fff;border-radius:10px;';

export class Screens {
  constructor() {
    const root = this.root = el('position:fixed;inset:0;pointer-events:none;z-index:3;font:600 15px "Avenir Next","Segoe UI",system-ui,sans-serif'); root.id = 'moments';
    this.black = el('position:absolute;inset:0;background:#000;opacity:0', root);
    this.meter = el(`${GLASS}position:absolute;left:50%;top:26%;translate:-50% 0;padding:9px 14px 12px;width:220px;white-space:nowrap;text-align:center`, root); this.meter.hidden = true; this.meter.append('Get away from the patrol!');
    this.fill = el('height:5px;border-radius:3px;background:#ff7a5c;transform-origin:left', el('margin-top:8px;border-radius:3px;background:#fff4', this.meter));
    this.card = el('position:absolute;left:0;right:0;top:50%;translate:0 -50%;padding:26px 20px 28px;background:rgba(16,24,34,.86);color:#fff;text-align:center', root); this.card.hidden = true;
    this.title = el('font-size:clamp(40px,7vw,76px);line-height:1.05;font-weight:700;letter-spacing:-.03em', this.card); this.title.textContent = 'Busted'; this.text = el('font-size:18px;margin-top:6px', this.card);
    this.shop = el('position:absolute;right:24px;top:22%;width:min(300px,calc(100vw - 48px));background:#fbfaf7;color:#1a2126;border-radius:12px;padding:16px 18px;box-shadow:0 6px 26px #0005;pointer-events:auto;display:grid;gap:8px', root); this.shop.hidden = true; this.shop.style.display = 'none'; this.shop.id = 'garage'; // the job offer hides while this is open (style.css)
    this.shop.addEventListener('keydown', (e) => { if (e.code === 'Enter') e.stopPropagation(); }); // Enter here buys, it does not take the job
  }
  fade(k) { this.black.style.opacity = k; }
  bust(share) { this.meter.hidden = share < 0.08; if (share >= 0.08) this.fill.style.transform = `scaleX(${Math.min(1, share)})`; }
  busted(text) { this.card.hidden = !text; if (text) this.text.textContent = text; }
  /** items: [{ key, label, price, off, buy }]. Null closes the counter. */
  garage(items) {
    const s = this.shop; s.style.display = items ? 'grid' : 'none'; s.hidden = !items; if (!items) return; s.replaceChildren(); el('font-size:21px;font-weight:700;letter-spacing:-.01em', s).textContent = 'Garage';
    for (const i of items) { const b = el('display:flex;justify-content:space-between;gap:12px;font:600 15px inherit;padding:11px 13px;border:1px solid #d9d6cd;border-radius:8px;background:#fff;color:#1a2126;cursor:pointer', s, 'button'); b.style.font = '600 15px "Avenir Next","Segoe UI",system-ui,sans-serif'; b.disabled = i.off; if (i.off) b.style.opacity = 0.5; const l = document.createElement('span'), r = document.createElement('span'); l.textContent = document.body.classList.contains('touching') ? i.label : `${i.key}   ${i.label}`; l.style.whiteSpace = 'pre'; r.textContent = i.price; b.append(l, r); b.onclick = () => { i.buy(); b.blur(); }; }
  }
  dispose() { this.root.remove(); }
}
