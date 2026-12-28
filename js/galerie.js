export function galerie(d) {
  const $ = (s) => d.querySelector(s), piste = $('.gal-piste'), F = [...piste.children], B = [...d.querySelectorAll('[data-piece]')], calme = matchMedia('(prefers-reduced-motion: reduce)');
  let i = 0, retour;
  const dire = () => { const f = F[i]; $('p[data-legende]').textContent = f.dataset.legende; const M = F.filter((x) => x.dataset.de === f.dataset.de); $('[data-compte]').textContent = `${M.indexOf(f) + 1} sur ${M.length}`; B.forEach((b) => { const on = b.dataset.piece === f.dataset.de; if (on && b.getAttribute('aria-current') !== 'true') b.parentElement.scrollTo({ left: b.offsetLeft - 40, behavior: 'smooth' }); b.setAttribute('aria-current', String(on)); }); };
  const aller = (n, doux = true) => { i = (n + F.length) % F.length; piste.scrollTo({ left: F[i].offsetLeft - piste.offsetLeft, behavior: doux && !calme.matches ? 'smooth' : 'instant' }); dire(); };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-photo]'); if (!b) return; retour = b; d.ici = scrollY; history.scrollRestoration = 'manual'; d.showModal(); history.pushState({ galerie: 1 }, ''); document.documentElement.style.overflow = 'hidden'; aller(F.findIndex((f) => f.dataset.cle === b.dataset.photo), false); });
  // Le bouton retour du téléphone ferme la galerie. Le navigateur voudrait alors sauter à l'ancienne ancre : on reste où l'on était.
  const rester = (y) => { scrollTo(0, y); retour?.focus({ preventScroll: true }); };
  addEventListener('popstate', () => { if (!d.open && !d.ferme) return; const y = d.ici; d.ferme = false; if (d.open) d.close(); rester(y); requestAnimationFrame(() => { rester(y); history.scrollRestoration = 'auto'; }); });
  d.addEventListener('close', () => { document.documentElement.style.overflow = ''; if (history.state?.galerie) { d.ferme = true; history.back(); } else rester(d.ici); });
  d.addEventListener('click', (e) => { const p = e.target.closest('[data-pas]'), r = e.target.closest('[data-piece]'); if (p) aller(i + +p.dataset.pas); else if (r) aller(F.findIndex((f) => f.dataset.de === r.dataset.piece)); else if (e.target.closest('.gal-fermer') || e.target.matches('.gal-piste, .gal-piste figure')) d.close(); });
  d.addEventListener('keydown', (e) => { const p = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (p) { e.preventDefault(); aller(i + p); } });
  let att; piste.addEventListener('scroll', () => { clearTimeout(att); att = setTimeout(() => { const n = Math.round(piste.scrollLeft / piste.clientWidth); if (n !== i && F[n]) { i = n; dire(); } }, 90); }, { passive: true });
}
