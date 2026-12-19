// Guide Geekozor : tout est lu dans data/ et dans les .md, rien n'est écrit en dur ici.
// Le verdict est saisi à la main dans data/jeux/<id>.json : ce fichier ne fait que l'afficher.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const lien = (url, texte) => /^https?:\/\//.test(url || '') ? `<a href="${esc(url)}" rel="noopener" target="_blank">${esc(texte || url)}</a>` : esc(texte || '');
const date = (d) => d ? new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
const euros = (n) => n == null ? '—' : n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const lire = (url) => fetch(url, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(url); return url.endsWith('.json') ? r.json() : r.text(); });
const params = new URLSearchParams(location.search);
const voirBrouillons = params.has('brouillon');

// Verdict affiché en texte : les étoiles ont toujours un libellé lisible par les lecteurs d'écran
function verdict(jeu, config) {
  if (jeu.statut === 'etoile') {
    const n = jeu.etoiles || 1, type = config.types_etoile[jeu.type_etoile] || 'Étoile';
    const sceau = config.visuels.etoiles[jeu.type_etoile]?.[n - 1];
    if (sceau) return `<img class="sceau" src="${sceau}" alt="${n} ${esc(type.toLowerCase())}" width="96" height="96">`;
    // Or ou argent : dit en toutes lettres, jamais seulement par la couleur
    return `<span class="v-etoile ${esc(jeu.type_etoile || '')}" role="img" aria-label="${n} ${esc(type.toLowerCase())}${n > 1 ? ' (' + n + ' étoiles)' : ''}">${'★'.repeat(n)}</span>`
      + (jeu.type_etoile ? `<span class="type-etoile">${esc(type)}</span>` : '');
  }
  // Recalé = tampon (jamais pour « En attente ») ; libellé gardé en texte alternatif
  if (jeu.statut === 'sans_etoile') return `<img class="tampon" src="${config.visuels.sans_etoile}" alt="${esc(config.statuts.sans_etoile)} : recalé par le Guide" width="200" height="100">`;
  return `<span class="v-${esc(jeu.statut)}">${esc(config.statuts[jeu.statut] || jeu.statut)}</span>`;
}


// ---------- Markdown (juste ce dont les chartes ont besoin : titres, listes, tableaux, gras, liens) ----------
const slug = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const enLigne = (t) => esc(t)
  .replace(/\\([[\]])/g, '$1')
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" rel="noopener" target="_blank">$1</a>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/`(.+?)`/g, '<code>$1</code>');

function markdown(src) {
  const out = [], pile = [];
  let para = [];
  const finPara = () => { if (para.length) out.push(`<p>${enLigne(para.join(' '))}</p>`); para = []; };
  const finListes = (ind = -1) => { while (pile.length && pile.at(-1).ind > ind) out.push(`</li></${pile.pop().tag}>`); };
  const lignes = src.replace(/\r/g, '').split('\n');
  for (let i = 0; i < lignes.length; i++) {
    const l = lignes[i];
    let m;
    if (!l.trim()) { finPara(); continue; }
    if ((m = l.match(/^(#{1,6})\s+(.*)/))) {
      finPara(); finListes();
      out.push(`<h${m[1].length} id="${slug(m[2])}">${enLigne(m[2])}</h${m[1].length}>`);
    } else if (/^!\[.*\]\(.*\)$/.test(l)) {
      finPara(); finListes();
      const figs = [];
      for (; i < lignes.length && (m = lignes[i].match(/^!\[(.*)\]\((.*)\)$/)); i++) figs.push(`<figure><img src="${esc(m[2])}" alt="" loading="lazy"><figcaption>${enLigne(m[1])}</figcaption></figure>`);
      i--; out.push(`<div class="galerie">${figs.join('')}</div>`);
    } else if (/^\s*---+\s*$/.test(l)) {
      finPara(); finListes(); out.push('<hr>');
    } else if (l.trim().startsWith('|')) {
      finPara(); finListes();
      const rangs = [];
      while (i < lignes.length && lignes[i].trim().startsWith('|')) rangs.push(lignes[i++].trim().slice(1, -1).split('|').map((c) => c.trim()));
      i--;
      const corps = rangs.filter((r, k) => k !== 1 || !r.every((c) => /^:?-+:?$/.test(c)));
      out.push('<table><thead><tr>' + corps[0].map((c) => `<th>${enLigne(c)}</th>`).join('') + '</tr></thead><tbody>'
        + corps.slice(1).map((r) => '<tr>' + r.map((c) => `<td>${enLigne(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table>');
    } else if ((m = l.match(/^(\s*)([-*]|\d+\.)\s+(.*)/))) {
      finPara();
      const ind = m[1].length, tag = /\d/.test(m[2]) ? 'ol' : 'ul';
      finListes(ind);
      const haut = pile.at(-1);
      if (haut && haut.ind === ind) {
        if (haut.tag === tag) out.push('</li>');
        else { out.push(`</li></${pile.pop().tag}>`); out.push(`<${tag}>`); pile.push({ ind, tag }); }
      } else { out.push(`<${tag}>`); pile.push({ ind, tag }); }
      out.push(`<li>${enLigne(m[3])}`);
    } else {
      finListes(); para.push(l.trim());
    }
  }
  finPara(); finListes();
  return out.join('\n');
}

// ---------- Pages ----------
const pages = {
  async accueil() {
    const [config, index] = await Promise.all([lire('data/config.json'), lire('data/index.json')]);
    const jeux = index.filter((j) => j.publie || voirBrouillons);
    const liste = document.getElementById('liste'), recherche = document.getElementById('recherche');
    let filtre = 'tous';
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const dessine = () => {
      const q = norm(recherche.value);
      const vus = jeux.filter((j) => (filtre === 'tous' || j.statut === filtre || j.distinctions?.includes(filtre)) && norm(j.titre).includes(q));
      liste.innerHTML = vus.length ? vus.map((j) => `<a class="carte jeu" href="jeu.html?id=${encodeURIComponent(j.id)}${voirBrouillons ? '&brouillon' : ''}">
          ${/^(https:\/\/|images\/[\w.-]+$)/.test(j.image || '') ? `<img class="cover" src="${esc(j.image)}" alt="" loading="lazy">` : `<div class="cover sans-image">${esc(j.titre)}</div>`}
          <div class="corps"><strong>${esc(j.titre)}${j.publie ? '' : ' <span class="doux">(brouillon)</span>'}</strong>
          <span class="verdict">${verdict(j, config)}${(j.distinctions || []).map((d) => config.visuels.distinctions[d] ? `<img class="sceau" src="${config.visuels.distinctions[d]}" alt="${esc(config.distinctions[d] || d)}" width="96" height="96">` : `<span class="pastille">${esc(config.distinctions[d] || d)}</span>`).join('')}</span></div></a>`).join('')
        : `<p class="doux">${jeux.length ? 'Aucun jeu ne correspond.' : 'Aucun jeu évalué pour le moment.'}</p>`;
    };
    document.querySelectorAll('.filtres button').forEach((b) => b.addEventListener('click', () => {
      filtre = b.dataset.f;
      document.querySelectorAll('.filtres button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      dessine();
    }));
    recherche.addEventListener('input', dessine);
    dessine();
  },

  async jeu() {
    const id = params.get('id') || '';
    const zone = document.getElementById('fiche');
    if (!/^[a-z0-9-]+$/.test(id)) { zone.innerHTML = '<p>Jeu introuvable.</p>'; return; }
    let config, j;
    try { [config, j] = await Promise.all([lire('data/config.json'), lire(`data/jeux/${id}.json`)]); }
    catch { zone.innerHTML = '<p>Jeu introuvable.</p>'; return; }
    if (!j.publie && !voirBrouillons) { zone.innerHTML = '<p>Cette fiche n\'est pas encore publiée.</p>'; return; }
    document.title = `${j.titre} : ${j.statut === 'etoile' ? j.etoiles + ' étoile(s)' : config.statuts[j.statut]} | Guide Geekozor`;
    const seuils = config.seuils_niveaux;

    const crit = Object.entries(config.eliminatoires).map(([cle, nom]) => {
      const c = j.eliminatoires?.[cle] || { statut: 'a_verifier' };
      const preuves = (c.preuves || []).map((p) => `<li>${lien(p.url, p.note || p.url)} <span class="doux">(${date(p.date)})</span></li>`).join('');
      const icone = { constate: '✕', non_constate: '✓' }[c.statut] || '?';
      return `<div class="critere c-${esc(c.statut)}"><span class="icone" aria-hidden="true">${icone}</span><div><div><strong>${cle[0]}. ${esc(nom)}</strong> · <span class="etat e-${esc(c.statut)}">${esc(config.statuts_eliminatoire[c.statut] || c.statut)}</span></div>
        ${c.texte ? `<div>${esc(c.texte)}</div>` : ''}${preuves ? `<ul class="preuves">${preuves}</ul>` : ''}</div></div>`;
    }).join('');
    const notes = (liste, presse) => liste?.length ? `<table><thead><tr><th>Plateforme</th><th>Source</th><th>Note</th><th>${presse ? 'Critiques' : 'Avis'}</th><th>Relevé le</th></tr></thead><tbody>`
      + liste.map((n) => `<tr><td>${esc(n.plateforme)}</td><td>${esc(n.source)}</td><td>${presse ? esc(n.note) + '/100' : `${esc(n.mesure)} → ${esc(n.sur_100)}/100`}</td><td>${esc((presse ? n.nb_critiques : n.nb_avis) ?? 'non relevé')}</td><td>${date(n.date)}</td></tr>`).join('')
      + '</tbody></table>' : '<p class="doux">Pas encore relevé.</p>';

    zone.innerHTML = `
      ${j.publie ? '' : '<p class="brouillon">BROUILLON : fiche non publiée</p>'}
      <header class="hero${/^(https:\/\/|images\/[\w.-]+$)/.test(j.image || '') ? '' : ' sans-cover'}">
        ${/^(https:\/\/|images\/[\w.-]+$)/.test(j.image || '') ? `<img class="hero-img" src="${esc(j.image)}" alt="">` : ''}
        <div class="hero-texte"><h1>${esc(j.titre)}</h1><p>${esc(j.editeur)}</p></div>
      </header>
      <ul class="faits">
        <li><span>Sortie</span><strong>${date(j.dates?.sortie)}</strong></li>
        <li><span>Prix standard</span><strong>${euros(j.prix_standard_eur)}</strong></li>
        <li><span>Plateformes</span><strong>${(j.plateformes || []).map(esc).join(' · ')}</strong></li>
      </ul>
      <section class="carte verdict-carte" aria-label="Verdict">
        <div class="badges"><div class="verdict">${verdict(j, config)}</div>
        ${(j.distinctions || []).map((d) => config.visuels.distinctions[d] ? `<img class="sceau" src="${config.visuels.distinctions[d]}" alt="${esc(config.distinctions[d] || d)}" width="96" height="96">` : `<span class="pastille">${esc(config.distinctions[d] || d)}</span>`).join('')}</div>
        ${j.motifs?.length ? `<ul>${j.motifs.map((m) => `<li><strong>Motif :</strong> ${esc(m)}</li>`).join('')}</ul>` : ''}
        ${j.historique?.length ? `<p class="doux">${j.historique.map((h) => `${date(h.date)} : ${esc(h.texte)}`).join(' · ')}</p>` : ''}
        ${j.teste_personnellement ? '<p>🎮 <strong>Testé personnellement</strong></p>' : ''}
        ${j.jugement_geekozor ? `<blockquote class="jugement"><p>« ${esc(j.jugement_geekozor)} »</p><footer>Geekozor</footer></blockquote>` : ''}
      </section>
      <p class="rappel">Un jeu sans étoile n'est pas forcément un mauvais jeu.</p>
      ${j.offre_actuelle ? `<section class="carte"><h2>Ce que l'acheteur obtient aujourd'hui</h2><p>${esc(j.offre_actuelle)}</p></section>` : ''}
      <section class="carte"><h2>Reconnu excellent ?</h2>
        <p>Il faut au moins <strong>${seuils[0]}/100 en presse et chez les acheteurs vérifiés</strong>, sur chaque plateforme (⭐⭐ : ${seuils[1]}, ⭐⭐⭐ : ${seuils[2]}).<br>
        Prix de l'édition standard : <strong>${euros(j.prix_standard_eur)}</strong>. Le prix ne compte pas pour les étoiles.</p>
        <h3>Presse</h3>${notes(j.notes_presse, true)}
        <h3>Acheteurs vérifiés</h3>${notes(j.notes_joueurs, false)}
      </section>
      <section class="carte"><h2>Les 6 motifs éliminatoires</h2>${crit}</section>
      ${j.signalements?.length ? `<section class="carte"><h2>Signalé, sans être éliminatoire</h2><ul>${j.signalements.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
      <section class="carte"><h2>Les dates</h2>
        <p>Sortie : <strong>${date(j.dates?.sortie)}</strong><br>Version évaluée : <strong>${esc(j.dates?.etat_evalue || '—')}</strong><br>Publication du verdict : <strong>${date(j.dates?.publication)}</strong></p>
      </section>
      ${j.avis_personnel ? `<section class="carte"><h2>Mon avis perso</h2><p class="doux">Hors verdict du Guide.</p><p>${esc(j.avis_personnel)}</p></section>` : ''}`;
  },

  async charte() {
    const courte = params.has('courte');
    const texte = await lire(courte ? 'charte-courte.md' : 'charte.md');
    const zone = document.getElementById('charte');
    zone.innerHTML = markdown(texte);
    document.title = (courte ? 'Le guide en une page' : 'La charte complète') + ' | Guide Geekozor';
    const version = texte.match(/^Version (.+?)\.?\s*$/m);
    if (version) document.getElementById('version').textContent = 'Version ' + version[1];
    if (!courte) {
      const titres = [...zone.querySelectorAll('h2, h3')];
      document.getElementById('sommaire').innerHTML = '<h2>Sommaire</h2>' + titres.map((h) => `<a class="n${h.tagName[1]}" href="#${h.id}">${h.textContent}</a>`).join('');
    }
  },

  async journal() {
    const entrees = (await lire('data/journal.json')).sort((a, b) => b.date.localeCompare(a.date));
    document.getElementById('journal').innerHTML = entrees.length
      ? entrees.map((e) => `<div class="carte"><strong>${date(e.date)}</strong> · ${e.type === 'charte' ? 'Charte' : `Fiche <a href="jeu.html?id=${encodeURIComponent(e.id)}">${esc(e.titre || e.id)}</a>`}<p>${esc(e.texte)}</p></div>`).join('')
      : '<p class="doux">Aucune correction ni évolution pour le moment.</p>';
  },
};

pages[document.body.dataset.page]().catch((e) => {
  console.error(e);
  document.querySelector('main').insertAdjacentHTML('beforeend', '<p>Impossible de charger les données. Réessaie dans un instant.</p>');
});
