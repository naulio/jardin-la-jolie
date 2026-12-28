/* Bouton magnétique, très discret : au plus 4 px pour le bouton, un peu plus pour son texte.
   Le calcul s'arrête dès que rien ne bouge. Rien au tactile ni si l'on a demandé moins d'animations. */
const PORTEE = 70, BOUTON = 4, TEXTE = 2.5, RAIDEUR = 150, FREIN = 15;
export function aimants(liste) {
  const souris = matchMedia('(hover: hover) and (pointer: fine)'), calme = matchMedia('(prefers-reduced-motion: reduce)');
  const L = liste.map((n) => ({ n, t: n.firstElementChild, x: 0, y: 0, vx: 0, vy: 0, bx: 0, by: 0 }));
  let px = -1e4, py = -1e4, tour = 0, avant = 0;
  const viser = () => L.forEach((a) => {
    a.bx = a.by = 0; if (!souris.matches || calme.matches) return;
    const r = a.n.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || !r.width) return;
    const cx = r.left - a.x + r.width / 2, cy = r.top - a.y + r.height / 2, dx = px - cx, dy = py - cy;
    const d = Math.hypot(Math.max(0, Math.abs(dx) - r.width / 2), Math.max(0, Math.abs(dy) - r.height / 2)); if (d >= PORTEE) return;
    const k = 1 - d / PORTEE, force = k * k * (3 - 2 * k), l = Math.hypot(dx / (r.width / 2 + PORTEE), dy / (r.height / 2 + PORTEE)), n = Math.hypot(dx, dy) || 1, m = BOUTON * force * Math.min(1, l * 2.2);
    a.bx = (dx / n) * m; a.by = (dy / n) * m;
  });
  const pas = (t) => {
    const dt = Math.min(0.032, (t - avant) / 1000 || 0.016); avant = t; viser(); let bouge = false;
    for (const a of L) {
      a.vx += ((a.bx - a.x) * RAIDEUR - a.vx * FREIN) * dt; a.vy += ((a.by - a.y) * RAIDEUR - a.vy * FREIN) * dt; a.x += a.vx * dt; a.y += a.vy * dt;
      if (Math.abs(a.bx - a.x) + Math.abs(a.by - a.y) + Math.abs(a.vx) + Math.abs(a.vy) > 0.04) bouge = true; else { a.x = a.bx; a.y = a.by; a.vx = a.vy = 0; }
      const nul = !a.x && !a.y; a.n.style.transform = nul ? '' : `translate3d(${a.x.toFixed(2)}px,${a.y.toFixed(2)}px,0)`; a.t.style.transform = nul ? '' : `translate3d(${((a.x * TEXTE) / BOUTON).toFixed(2)}px,${((a.y * TEXTE) / BOUTON).toFixed(2)}px,0)`;
    }
    tour = bouge ? requestAnimationFrame(pas) : 0;
  };
  const lancer = () => { if (!tour && souris.matches && !calme.matches) { avant = performance.now(); tour = requestAnimationFrame(pas); } };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; px = e.clientX; py = e.clientY; lancer(); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { px = py = -1e4; lancer(); });
  addEventListener('scroll', lancer, { passive: true });
}
