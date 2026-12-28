export function formulaire(f, recu) {
  const $ = (s) => f.querySelector(s), t0 = Date.now(), err = $('[data-erreur]'), envoi = $('button.b'), texte = envoi.firstElementChild;
  const n = new Date(), auj = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; f.arrivee.min = f.depart.min = auj;
  const adapter = () => f.querySelectorAll('[data-pour]').forEach((b) => { const on = b.dataset.pour === f.sujet.value; if (on && b.hidden) b.classList.add('adapte'); b.hidden = !on; b.querySelectorAll('.c').forEach((c) => (c.disabled = !on)); });
  adapter(); f.addEventListener('change', (e) => { if (e.target.name === 'sujet') adapter(); if (e.target === f.arrivee) f.depart.min = f.arrivee.value || auj; });
  const signaler = (c, m) => { let p = document.getElementById(`${c.id}-err`); if (!p) { p = Object.assign(document.createElement('p'), { id: `${c.id}-err`, className: 'err' }); c.after(p); } p.textContent = m; p.hidden = !m; m ? (c.setAttribute('aria-invalid', 'true'), c.setAttribute('aria-describedby', p.id)) : (c.removeAttribute('aria-invalid'), c.removeAttribute('aria-describedby')); };
  const regles = { message: () => (f.message.value.trim().length < 3 ? 'Écrivez votre question en quelques mots.' : ''), prenom: () => (f.prenom.value.trim() ? '' : 'Indiquez votre prénom.'), email: () => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim()) ? '' : 'Vérifiez votre e-mail : il doit ressembler à nom@exemple.fr.'), depart: () => (f.arrivee.value && f.depart.value && f.depart.value <= f.arrivee.value ? 'Le départ doit être après l’arrivée.' : '') };
  f.addEventListener('input', (e) => { const r = regles[e.target.name]; if (r && e.target.hasAttribute('aria-invalid')) signaler(e.target, r()); });
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); if (envoi.disabled) return; err.textContent = '';
    let premier; for (const k of ['depart', 'message', 'prenom', 'email']) { const m = regles[k](); signaler(f[k], m); if (m) premier ??= f[k]; } if (premier) return premier.focus();
    const corps = new URLSearchParams(new FormData(f)); corps.set('delai', Math.round((Date.now() - t0) / 1000)); envoi.disabled = true; texte.textContent = 'Envoi en cours…';
    try {
      const r = { ok: false }, j = { message: 'Aperçu du site : rien n’est envoyé pour l’instant. Le formulaire marchera une fois le site en ligne.' };
      if (!r.ok || !j.ok) throw Object.assign(new Error(), { dit: j.message });
      recu.querySelector('[data-recu-email]').textContent = f.email.value.trim(); f.hidden = true; recu.hidden = false; recu.focus({ preventScroll: true }); recu.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (x) { err.textContent = x.dit || 'Votre question n’est pas partie. Vérifiez votre connexion et réessayez : votre texte est conservé.'; }
    envoi.disabled = false; texte.textContent = 'Envoyer ma question';
  });
  return { voyageurs(n, ages) { f.voyageurs.value = String(n); f.ages.value = ages; }, dates(a, d) { f.arrivee.value = a; f.depart.value = d; f.depart.min = a || auj; } };
}
