import * as L from './leaflet.js';
export async function carte(zone) {
  const D = JSON.parse(zone.dataset.carte), css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/leaflet.css' });
  await new Promise((ok) => { css.onload = css.onerror = ok; document.head.prepend(css); });
  const etroite = zone.clientWidth < 600, doigt = matchMedia('(hover: none)').matches, calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const c = L.map(zone, { zoomControl: false, dragging: !doigt, scrollWheelZoom: false, minZoom: 7, maxZoom: 18, zoomSnap: 0.5, wheelPxPerZoomLevel: 110 }).setView(D.point, 15.5);
  L.control.zoom({ zoomInTitle: 'Zoomer', zoomOutTitle: 'Dézoomer' }).addTo(c);
  c.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  const fond = L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}', { maxZoom: 18, attribution: '© IGN, © les contributeurs d’OpenStreetMap' }).addTo(c);
  L.polyline(D.trace, { color: '#fff', weight: 13, opacity: 0.9, interactive: false }).addTo(c); L.polyline(D.trace, { color: '#a63d35', weight: 7 }).addTo(c).bindTooltip(D.rue, { sticky: true, className: 'nom' });
  const pin = L.divIcon({ className: 'repere', iconSize: [38, 48], iconAnchor: [19, 47], tooltipAnchor: [0, -46], html: '<svg width="38" height="48" viewBox="0 0 38 48" aria-hidden="true"><path d="M19 47C8 32 2 26 2 18a17 17 0 0 1 34 0c0 8-6 14-17 29Z" fill="currentColor" stroke="#fff" stroke-width="2"/><circle cx="19" cy="18" r="6" fill="#fff"/></svg>' });
  L.marker(D.point, { icon: pin, alt: `${D.nom}, ${D.rue}`, keyboard: false, zIndexOffset: 900 }).addTo(c).bindTooltip(etroite ? `${D.nom}<br>${D.rue}` : `${D.nom}, ${D.rue.replace(/^R/, 'r')}`, { permanent: true, direction: 'top', className: 'ici' });
  fond.on('tileerror', ({ tile }) => { if (tile.dataset.encore) return; tile.dataset.encore = '1'; setTimeout(() => { tile.src += '&encore=1'; }, 800); }); // l'IGN rate parfois un carré : on le redemande une fois
  const loin = () => zone.classList.toggle('loin', c.getZoom() < 13); c.on('zoomend', loin); // de loin, gares et parkings s'entasseraient sous le repère
  const M = {}, V = {};
  for (const l of D.lieux) if (l.contour) V[l.cle] = L.polygon(l.contour, { color: '#22392b', weight: 2.5, fillColor: '#f0c560', fillOpacity: 0.28, interactive: false }).addTo(c);
  for (const l of D.lieux) M[l.cle] = L.circleMarker(l.pos, { radius: 9, color: '#fff', weight: 2, fillColor: '#22392b', fillOpacity: 1 }).addTo(c).bindTooltip(l.bulle ? `${l.nom}<br>${l.bulle}` : l.nom, { direction: 'top', offset: [0, -8], className: 'nom' });
  const train = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.5h8A1.5 1.5 0 0 1 13.500 3v7A1.500 1.500 0 0 1 12 11.500H4A1.500 1.500 0 0 1 2.500 10V3A1.500 1.500 0 0 1 4 1.500ZM4.500 4v3h7V4ZM4.200 12.500h1.600L4.600 15H3ZM10.200 12.500h1.600L13 15h-1.600Z" fill="currentColor" fill-rule="evenodd"/></svg>';
  for (const [n, a, b] of D.gares) L.marker([a, b], { icon: L.divIcon({ className: 'pk gare', html: train, iconSize: [28, 28] }), alt: n, keyboard: false }).addTo(c).bindTooltip(n, { direction: 'top', offset: [0, -12], className: 'nom' });
  for (const [n, a, b] of D.parkings) L.marker([a, b], { icon: L.divIcon({ className: 'pk', html: 'P', iconSize: [26, 26] }), alt: n, keyboard: false }).addTo(c).bindTooltip(`${n}, payant`, { direction: 'top', offset: [0, -12], className: 'nom' });
  /* La molette zoome quand on amène vraiment la souris sur la carte. Si la page défile et que la carte passe sous la souris, la page continue :
     le navigateur envoie alors de faux « mousemove », on les reconnaît à la souris qui n'a pas bougé à l'écran. Au bout du dézoom, la page reprend.
     Au doigt : un doigt fait défiler la page, deux doigts zooment. */
  let roue = -1e4, px = null, py = null, chemin = 0;
  const roulette = c.scrollWheelZoom;
  addEventListener('wheel', (e) => { roue = e.timeStamp; if (!zone.contains(e.target)) { chemin = 0; return; } if (e.ctrlKey) roulette.enable(); else if (e.deltaY > 0 && c.getZoom() <= c.getMinZoom()) { roulette.disable(); chemin = 0; } }, { capture: true, passive: true });
  zone.addEventListener('mousemove', (e) => { const d = px === null ? 0 : Math.hypot(e.screenX - px, e.screenY - py); px = e.screenX; py = e.screenY; if (e.timeStamp - roue < 250) return; chemin += d; if (chemin > 8) roulette.enable(); });
  zone.addEventListener('mouseleave', () => { roulette.disable(); chemin = 0; px = null; });
  zone.querySelectorAll('path').forEach((p) => { p.setAttribute('tabindex', '-1'); p.setAttribute('focusable', 'false'); });
  zone.carte = c;
  return { montrer(k) { Object.values(M).forEach((m) => { m.closeTooltip(); m.setStyle({ fillColor: '#22392b' }); }); const o = { paddingTopLeft: [etroite ? 100 : 190, 110], paddingBottomRight: [etroite ? 100 : 190, 60], maxZoom: 16, duration: 1.1 }, z = L.latLngBounds([D.point, D.lieux.find((l) => l.cle === k).pos]); if (V[k]) z.extend(V[k].getBounds()); calme ? c.fitBounds(z, o) : c.flyToBounds(z, o); M[k].setStyle({ fillColor: '#a63d35' }); M[k].openTooltip(); } };
}
