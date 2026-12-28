import { galerie } from './galerie.js';
import { calendrier } from './calendrier.js';
import { formulaire } from './formulaire.js';
import { aimants } from './aimants.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.classList.add('pret');

/* ---------- apparitions : on ne masque que ce qui est encore hors de l'écran ---------- */
const obs = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.remove('av'); obs.unobserve(x.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('.av').forEach((n) => (n.getBoundingClientRect().top < innerHeight ? n.classList.remove('av') : obs.observe(n)));
// Un bloc rogné par clip-path n'est pas « visible » pour l'observateur : on surveille son cadre.
const obsCadre = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { $$('.volets.av', x.target).concat(x.target.matches('.volets') ? x.target : []).forEach((v) => v.classList.remove('av')); obsCadre.unobserve(x.target); } }), { rootMargin: '0px 0px -10% 0px' });
$$('.volets.av').forEach((v) => obsCadre.observe(v.closest('figure')));

/* ---------- défilement : en-tête, photos, repères. Rien ne retient la page. ---------- */
const haut = $('.haut'), scene = $('.scene'), fond = $('.fond'), bas = $('.bas'), clair = $('.g');
let prevu = false;
function dessiner() {
  prevu = false;
  const y = scrollY, pose = clair.getBoundingClientRect().top < 74;
  haut.classList.toggle('pose', pose);
  haut.classList.toggle('nuit', !pose && y > 24);
  bas.classList.toggle('non', y < scene.offsetHeight * 0.6);
  if (!calme.matches && y < scene.offsetHeight) fond.style.transform = `translate3d(0,${(y * 0.12).toFixed(1)}px,0)`;
}
const demander = () => { if (!prevu) { prevu = true; requestAnimationFrame(dessiner); } };
addEventListener('scroll', demander, { passive: true }); addEventListener('resize', demander); dessiner();

/* ---------- glisser vers une partie ---------- */
let glisse = 0;
const stop = () => { cancelAnimationFrame(glisse); glisse = 0; };
['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((n) => addEventListener(n, stop, { passive: true }));
export function aller(cible, { focus = true, marge } = {}) {
  stop();
  const y0 = scrollY, titre = cible.id === 'appartement', but = () => Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, cible.id === 'haut' ? 0 : cible.getBoundingClientRect().top + scrollY - (marge ?? (titre ? 150 : 50))));
  const fin = () => focus && cible.focus({ preventScroll: true });
  const d = Math.abs(but() - y0);
  if (calme.matches || d < 4) { scrollTo(0, but()); return fin(); }
  const duree = Math.min(1500, 480 + Math.sqrt(d) * 11), t0 = performance.now();
  const pas = (t) => { const k = Math.min(1, (t - t0) / duree), f = k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2; scrollTo(0, y0 + (but() - y0) * f); if (k < 1) glisse = requestAnimationFrame(pas); else { glisse = 0; fin(); } };
  glisse = requestAnimationFrame(pas);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) { const c = document.getElementById(a.hash.slice(1)); if (c) { e.preventDefault(); $$('details.tel,details.dates').forEach((d) => (d.open = false)); history.pushState(null, '', a.hash === '#haut' ? location.pathname : a.hash); aller(c); } }
  $$('details.tel[open],details.dates[open]').forEach((d) => { if (!d.contains(e.target)) d.open = false; });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('details.tel[open],details.dates[open]').forEach((d) => { d.open = false; $('summary', d).focus(); }); });

/* ---------- partie en cours, soulignée dans l'en-tête ---------- */
const liens = $$('.haut nav a'), parties = [['appartement', [$('.ouvre'), $('.visite')]], ['alentours', [$('.autour')]], ['avis', [$('.avis')]], ['venir', [$('.venir')]], ['question', [$('.ecrire')]]];
const vus = new Set();
const obsNav = new IntersectionObserver((l) => { l.forEach((x) => (x.isIntersecting ? vus.add(x.target) : vus.delete(x.target))); const id = parties.find(([, n]) => n.some((s) => vus.has(s)))?.[0]; liens.forEach((a) => (a.hash === `#${id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); }, { rootMargin: '-45% 0px -54% 0px' });
parties.flatMap(([, n]) => n).forEach((s) => obsNav.observe(s));

/* ---------- carte : chargée quand on s'en approche ---------- */
const zone = $('#carte');
let carte;
const charger = () => (carte ??= import('./carte.js').then((m) => m.carte(zone)));
new IntersectionObserver((l, o) => { if (l[0].isIntersecting) { o.disconnect(); charger(); } }, { rootMargin: '700px' }).observe(zone);
$$('[data-lieu]').forEach((b) => b.addEventListener('click', async () => {
  $$('[data-lieu]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  (await charger()).montrer(b.dataset.lieu);
  const r = zone.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 70) aller(zone, { focus: false, marge: Math.max(84, (innerHeight - zone.offsetHeight) / 2) });
}));

galerie($('[data-galerie]')); aimants($$('[data-aimant]'));
$$('[data-sujet]').forEach((a) => a.addEventListener('click', () => $(`[name=sujet][value=${a.dataset.sujet}]`).click()));
const q = formulaire($('[data-question]'), $('[data-recu]'));
calendrier($('[data-cal]'), { surDates: q.dates, surVoyageurs: q.voyageurs, poser: () => aller($('#question')) });
