/* Choix des dates. Les nuits prises viennent de /api/disponibilites.php, qui lit le calendrier exporté par Booking. */
const J = 864e5, iso = (d) => d.toISOString().slice(0, 10), jour = (s) => new Date(`${s}T00:00:00Z`), plus = (s, n) => iso(new Date(+jour(s) + n * J));
const F = (o) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...o }), MOIS = F({ month: 'long', year: 'numeric' }), LONG = F({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), COURT = F({ day: 'numeric', month: 'long' });
export function calendrier(zone, { surDates, surVoyageurs, poser }) {
  const n = new Date(), auj = iso(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()))), fiche = zone.dataset.fiche;
  let mois = `${auj.slice(0, 7)}-01`, a = null, d = null, pris = [], etat = 'attente', actif = auj, survol = null, ad = 2, en = 0, ages = [];
  const suivant = (m, k) => iso(new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + k, 1))), dernier = suivant(mois, 16);
  const nuitPrise = (s) => pris.some(([x, y]) => s >= x && s < y);
  const bloque = (x, y) => { for (let s = x; s < y; s = plus(s, 1)) if (nuitPrise(s)) return true; return false; };
  const choisissable = (s) => { if (s < auj || s >= dernier) return false; if (a && !d && s > a) return !bloque(a, s); return !nuitPrise(s); };
  zone.innerHTML = '<div class="qui"><label>Adultes <select class="c" data-qui="ad"></select></label><label>Enfants <select class="c" data-qui="en"></select></label><span class="ages"></span></div><div class="cal-tete"><button type="button" data-m="-1" aria-label="Mois précédent">←</button><button type="button" data-m="1" aria-label="Mois suivant">→</button></div><div class="mois"></div><div class="cal-pied"><p aria-live="polite"></p><div class="act"><button class="b" type="button" data-poser hidden><span>Une question sur ces dates</span></button><a class="b f" target="_blank" rel="noopener"><span></span><span class="vh"> (nouvel onglet)</span></a></div></div><p class="cal-note"></p>';
  const $ = (s) => zone.querySelector(s), dit = $('.cal-pied p'), lien = $('.cal-pied a'), note = $('.cal-note');
  const url = () => (a && d ? `${fiche}?checkin=${a}&checkout=${d}&group_adults=${ad}&no_rooms=1&group_children=${en}${ages.filter((x) => x !== '').map((x) => `&age=${x}`).join('')}` : fiche); // sans les âges, Booking ne compte pas tous les enfants
  const relier = () => document.querySelectorAll('[data-reserver]').forEach((l) => (l.href = url()));
  // Quatre voyageurs au plus, enfants compris.
  const qui = () => { const op = (de, a, v) => Array.from({ length: a - de + 1 }, (_, i) => `<option${de + i === v ? ' selected' : ''}>${de + i}</option>`).join(''); $('[data-qui=ad]').innerHTML = op(1, 4 - en, ad); $('[data-qui=en]').innerHTML = op(0, 4 - ad, en); ages = Array.from({ length: en }, (_, i) => ages[i] ?? ''); $('.ages').innerHTML = ages.map((v, i) => `<select class="c" data-age="${i}" aria-label="Âge de l’enfant ${i + 1}"><option value="">Âge ?</option>${Array.from({ length: 18 }, (_, x) => `<option value="${x}"${String(x) === v ? ' selected' : ''}>${x ? `${x} an${x > 1 ? 's' : ''}` : 'Moins d’un an'}</option>`).join('')}</select>`).join(''); };
  zone.addEventListener('change', (e) => { const { qui: k, age } = e.target.dataset; if (k) { if (k === 'ad') ad = +e.target.value; else en = +e.target.value; qui(); } else if (age) ages[age] = e.target.value; else return; peindre(); relier(); surVoyageurs(ad + en, ages.filter((x) => x !== '').map((x) => (x === '0' ? 'moins d’un an' : `${x} an${x > 1 ? 's' : ''}`)).join(', ')); });
  const table = (m) => {
    const deb = jour(m), nb = new Date(Date.UTC(deb.getUTCFullYear(), deb.getUTCMonth() + 1, 0)).getUTCDate(), dec = (deb.getUTCDay() + 6) % 7, bout = a && !d && survol > a && !bloque(a, survol) ? survol : d; let h = '', c = 0;
    for (let i = 0; i < dec; i++, c++) h += '<td></td>';
    for (let k = 1; k <= nb; k++, c++) {
      if (c && c % 7 === 0) h += '</tr><tr>';
      const s = `${m.slice(0, 8)}${String(k).padStart(2, '0')}`, non = !choisissable(s), p = s >= auj && nuitPrise(s), cl = [p && non ? 'pris' : '', s === a || s === d ? 'bout' : a && bout && s > a && s < bout ? 'entre' : ''].join(' ').trim();
      const et = s === a ? ', arrivée choisie' : s === d ? ', départ choisi' : p && non ? ', déjà réservé' : non ? ', non disponible' : '';
      h += `<td><button type="button" data-j="${s}" tabindex="${s === actif ? 0 : -1}"${non ? ' aria-disabled="true"' : ''}${s === a || s === d ? ' aria-pressed="true"' : ''} aria-label="${LONG.format(jour(s))}${et}"${cl ? ` class="${cl}"` : ''}>${k}</button></td>`;
    }
    while (c++ % 7) h += '<td></td>';
    return `<table><caption>${MOIS.format(deb)}</caption><thead><tr>${['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody><tr>${h}</tr></tbody></table>`;
  };
  const NOTES = { relie: 'Les nuits barrées sont déjà réservées. Booking confirme toujours la disponibilité et le prix.', exemple: 'Démonstration : ces nuits barrées sont des exemples, le vrai calendrier Booking n’est pas encore relié.' };
  function peindre(focus) {
    if (actif < mois || actif >= suivant(mois, 2)) actif = mois < auj ? auj : mois;
    $('.mois').innerHTML = table(mois) + table(suivant(mois, 1));
    $('[data-m="-1"]').disabled = mois <= auj; $('[data-m="1"]').disabled = suivant(mois, 2) >= dernier;
    const nb = a && d ? Math.round((jour(d) - jour(a)) / J) : 0;
    dit.textContent = nb ? `Du ${COURT.format(jour(a))} au ${COURT.format(jour(d))}, ${nb} nuit${nb > 1 ? 's' : ''}` : a ? `Arrivée le ${COURT.format(jour(a))}. Et le départ ?` : 'Choisissez votre arrivée.';
    lien.href = url(); lien.firstElementChild.textContent = nb ? 'Réserver ces dates sur Booking' : 'Voir les dates sur Booking'; $('[data-poser]').hidden = !nb;
    if (nb && ages.includes('')) dit.textContent += '. Indiquez l’âge des enfants : Booking en a besoin.';
    note.textContent = NOTES[etat] ?? 'La disponibilité et le prix s’affichent sur Booking, pour les dates choisies.';
    if (focus) $(`[data-j="${actif}"]`)?.focus();
  }
  function choisir(s) {
    actif = s; if (!choisissable(s)) return peindre(true);
    if (!a || d || s <= a) { a = s; d = null; } else d = s;
    survol = null; peindre(true);
    relier(); document.querySelectorAll('[data-choix]').forEach((c) => { c.dataset.sans ??= c.textContent; c.textContent = a && d ? `Du ${COURT.format(jour(a))} au ${COURT.format(jour(d))}` : c.dataset.sans; });
    surDates(a && d ? a : '', a && d ? d : '');
  }
  zone.addEventListener('click', (e) => { const b = e.target.closest('[data-j]'), m = e.target.closest('[data-m]'); if (b) choisir(b.dataset.j); else if (m) { mois = suivant(mois, +m.dataset.m); peindre(); } else if (e.target.closest('[data-poser]')) poser(); });
  zone.addEventListener('mouseover', (e) => { const s = e.target.closest('[data-j]')?.dataset.j; if (!a || d || !s || s === survol) return; survol = s; const ok = s > a && !bloque(a, s); zone.querySelectorAll('[data-j]').forEach((b) => b.classList.toggle('entre', ok && b.dataset.j > a && b.dataset.j <= s)); });
  zone.addEventListener('keydown', (e) => {
    const b = e.target.closest('[data-j]'), k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!b || !(k || /^Page(Up|Down)$/.test(e.key))) return; e.preventDefault();
    let s = k ? plus(b.dataset.j, k) : plus(b.dataset.j, e.key === 'PageDown' ? 28 : -28); if (s < auj) s = auj; if (s >= dernier) return;
    const seul = matchMedia('(max-width:1100px)').matches; actif = s; if (s < mois) mois = `${s.slice(0, 7)}-01`; else if (s >= suivant(mois, seul ? 1 : 2)) mois = suivant(`${s.slice(0, 7)}-01`, seul ? 0 : -1); peindre(true);
  });
  qui(); peindre();
  fetch('disponibilites.json', { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject())).then((r) => { etat = r.etat; pris = r.pris || []; peindre(); }).catch(() => { etat = 'indisponible'; });
}
