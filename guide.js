// Guide Geekozor : tout est lu dans data/ et dans les .md, rien n'est écrit en dur ici.
// Le verdict est saisi à la main dans data/jeux/<id>.json : ce fichier ne fait que l'afficher.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const lien = (url, texte) => /^https?:\/\//.test(url || '') ? `<a href="${esc(url)}" rel="noopener" target="_blank">${esc(texte || url)}</a>` : esc(texte || '');
const lire = (url) => fetch(url, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(url); return url.endsWith('.json') ? r.json() : r.text(); });
const params = new URLSearchParams(location.search);
const voirBrouillons = params.has('brouillon');
// Publication programmée : "publie": false + "publie_le" → la fiche apparaît toute seule à l'heure dite
const estPublie = (j) => j.publie || Date.parse(j.publie_le) <= Date.now();

// ---------- Langue : même clé « langue » que le site des jeux gratuits (même domaine), donc le choix suit d'un site à l'autre ----------
const memoire = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const voulue = params.get('lang') || memoire.get('langue') || (navigator.language || 'fr').slice(0, 2);
const langue = voulue === 'fr' ? 'fr' : 'en'; // it/de/es des jeux gratuits : anglais ici
if (params.has('lang')) memoire.set('langue', langue);
const EN = langue === 'en';
const locale = EN ? 'en-GB' : 'fr-FR';
const date = (d) => d ? new Date(d + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
const euros = (n) => n == null ? '—' : n.toLocaleString(locale, { style: 'currency', currency: 'EUR' });
// Le bloc "en" d'une fiche (ou de config.json) a la même forme que le français ; tout champ absent reste en français
const fusion = (a, b) => b == null ? a
  : Array.isArray(a) && Array.isArray(b) ? a.map((x, i) => fusion(x, b[i]))
  : a && b && typeof a === 'object' && typeof b === 'object' ? Object.fromEntries(Object.keys({ ...a, ...b }).map((k) => [k, fusion(a[k], b[k])]))
  : b;
const traduit = (o) => EN ? fusion(o, o?.en) : o;

const T = {
  fr: {
    nEtoiles: (n, type) => `${n} ${type.toLowerCase()}`, etoile: 'Étoile', recale: 'recalé par le Guide', brouillon: '(brouillon)',
    aucunFiltre: 'Aucun jeu ne correspond.', aucunJeu: 'Aucun jeu évalué pour le moment.', introuvable: 'Jeu introuvable.',
    nonPubliee: 'Cette fiche n\'est pas encore publiée.', titreEtoiles: (n) => `${n} étoile(s)`, plateforme: 'Plateforme', source: 'Source',
    note: 'Note', critiques: 'Critiques', avis: 'Avis', releve: 'Relevé le', nonReleve: 'non relevé', pasReleve: 'Pas encore relevé.',
    bandeauBrouillon: 'BROUILLON : fiche non publiée', sortie: 'Sortie', prixStandard: 'Prix standard', plateformes: 'Plateformes',
    verdict: 'Verdict', motif: 'Motif :', teste: 'Testé personnellement', citation: (s) => `« ${s} »`,
    rappel: 'Un jeu sans étoile n\'est pas forcément un mauvais jeu.', offre: 'Ce que l\'acheteur obtient aujourd\'hui', excellent: 'Reconnu excellent ?',
    seuils: (s) => `Il faut au moins <strong>${s[0]}/100 en presse et chez les acheteurs vérifiés</strong>, sur chaque plateforme (⭐⭐ : ${s[1]}, ⭐⭐⭐ : ${s[2]}).`,
    prixEdition: (p) => `Prix de l'édition standard : <strong>${p}</strong>. Le prix ne compte pas pour les étoiles.`,
    presse: 'Presse', acheteurs: 'Acheteurs vérifiés', motifs6: 'Les 6 motifs éliminatoires', signale: 'Signalé, sans être éliminatoire',
    dates: 'Les dates', version: 'Version évaluée', publication: 'Publication du verdict', avisPerso: 'Mon avis perso', horsVerdict: 'Hors verdict du Guide.',
    unePage: 'Le guide en une page', complete: 'La charte complète', sommaire: 'Sommaire', charte: 'Charte', fiche: 'Fiche',
    journalVide: 'Aucune correction ni évolution pour le moment.', erreur: 'Impossible de charger les données. Réessaie dans un instant.',
    titreAccueil: 'Guide Geekozor : les jeux excellents et irréprochables', titreJournal: 'Corrections et évolutions',
  },
  en: {
    nEtoiles: (n, type) => `${n} ${type.toLowerCase()}${n > 1 ? 's' : ''}`, etoile: 'Star', recale: 'rejected by the Guide', brouillon: '(draft)',
    aucunFiltre: 'No game matches.', aucunJeu: 'No game reviewed yet.', introuvable: 'Game not found.',
    nonPubliee: 'This page isn\'t published yet.', titreEtoiles: (n) => `${n} star${n > 1 ? 's' : ''}`, plateforme: 'Platform', source: 'Source',
    note: 'Score', critiques: 'Reviews', avis: 'Ratings', releve: 'Checked on', nonReleve: 'not checked', pasReleve: 'Not checked yet.',
    bandeauBrouillon: 'DRAFT: unpublished page', sortie: 'Release', prixStandard: 'Standard price', plateformes: 'Platforms',
    verdict: 'Verdict', motif: 'Reason:', teste: 'Played by me', citation: (s) => `“${s}”`,
    rappel: 'A game without a star isn\'t necessarily a bad game.', offre: 'What the buyer gets today', excellent: 'Recognised as excellent?',
    seuils: (s) => `It needs at least <strong>${s[0]}/100 from critics and from verified buyers</strong>, on every platform (⭐⭐: ${s[1]}, ⭐⭐⭐: ${s[2]}).`,
    prixEdition: (p) => `Standard edition price: <strong>${p}</strong>. Price doesn't count towards stars.`,
    presse: 'Critics', acheteurs: 'Verified buyers', motifs6: 'The 6 deal-breakers', signale: 'Flagged, but not a deal-breaker',
    dates: 'Dates', version: 'Version reviewed', publication: 'Verdict published', avisPerso: 'My personal take', horsVerdict: 'Not part of the Guide\'s verdict.',
    unePage: 'The guide on one page', complete: 'The full charter', sommaire: 'Contents', charte: 'Charter', fiche: 'Game page',
    journalVide: 'No corrections or changes yet.', erreur: 'Couldn\'t load the data. Try again in a moment.',
    titreAccueil: 'Geekozor Guide: games that are excellent and flawless', titreJournal: 'Corrections and changes',
    // Textes fixes des pages HTML (attribut data-t) : le français reste écrit dans le HTML
    accueilSite: '← Home', accueilSiteTitre: 'Geekozor site home', lesJeux: 'The games', journal: 'Corrections and changes',
    titreGuide: 'The Geekozor Guide', question: 'If I buy this game today, am I getting ripped off?',
    promesse: '⭐ A star for games that are <strong>excellent</strong>, according to critics and verified buyers.<br>✅ And <strong>flawless on launch day</strong>: none of the 6 deal-breakers.<br>👑 Stars stay rare, and every verdict is sourced and dated.',
    rechercher: 'Search for a game', filtrer: 'Filter by verdict', tous: 'All', etoiles: '⭐ Starred', sansEtoile: 'No star', enAttente: 'Pending', redemption: 'Redemption',
    journalIntro: 'Every correction to a game page and every change to the charter is dated here.',
  },
};
const t = (k, ...a) => { const v = T[langue][k] ?? T.fr[k]; return typeof v === 'function' ? v(...a) : v; };

function traduirePage() {
  document.documentElement.lang = langue;
  if (EN) {
    document.querySelectorAll('[data-t]').forEach((el) => { el.innerHTML = t(el.dataset.t); });
    document.querySelectorAll('[data-t-titre]').forEach((el) => { el.title = t(el.dataset.tTitre); });
    document.querySelectorAll('[data-t-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.tAria)); });
    document.querySelectorAll('[data-t-ph]').forEach((el) => { el.placeholder = t(el.dataset.tPh); el.setAttribute('aria-label', el.placeholder); });
  }
  // Onglets FR | EN dans l'en-tête : changer de langue recharge la page (tout est relu dans la bonne langue)
  document.querySelector('header.haut').insertAdjacentHTML('beforeend', `<div class="langues" role="group" aria-label="Langue / Language">${['fr', 'en'].map((l) =>
    `<button type="button" lang="${l}" data-l="${l}" aria-pressed="${l === langue}">${l.toUpperCase()}</button>`).join('')}</div>`);
  document.querySelectorAll('.langues button').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.l === langue) return;
    memoire.set('langue', b.dataset.l);
    const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.href;
  }));
}
traduirePage();

// Verdict affiché en texte : les étoiles ont toujours un libellé lisible par les lecteurs d'écran
function verdict(jeu, config) {
  if (jeu.statut === 'etoile') {
    const n = jeu.etoiles || 1, type = config.types_etoile[jeu.type_etoile] || t('etoile');
    const sceau = config.visuels.etoiles[jeu.type_etoile]?.[n - 1];
    if (sceau) return `<img class="sceau" src="${sceau}" alt="${esc(t('nEtoiles', n, type))}" width="96" height="96">`;
    // Or ou argent : dit en toutes lettres, jamais seulement par la couleur
    return `<span class="v-etoile ${esc(jeu.type_etoile || '')}" role="img" aria-label="${esc(t('nEtoiles', n, type))}">${'★'.repeat(n)}</span>`
      + (jeu.type_etoile ? `<span class="type-etoile">${esc(type)}</span>` : '');
  }
  // Recalé = tampon (jamais pour « En attente ») ; libellé gardé en texte alternatif
  if (jeu.statut === 'sans_etoile') return `<img class="tampon" src="${config.visuels.sans_etoile}" alt="${esc(config.statuts.sans_etoile)}${EN ? '' : ' '}: ${t('recale')}" width="200" height="100">`;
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
    const [config, index] = await Promise.all([lire('data/config.json').then(traduit), lire('data/index.json')]);
    document.title = t('titreAccueil');
    const jeux = index.map((j) => ({ ...j, publie: estPublie(j) })).filter((j) => j.publie || voirBrouillons);
    const liste = document.getElementById('liste'), recherche = document.getElementById('recherche');
    let filtre = 'tous';
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const dessine = () => {
      const q = norm(recherche.value);
      const vus = jeux.filter((j) => (filtre === 'tous' || j.statut === filtre || j.distinctions?.includes(filtre)) && norm(j.titre).includes(q));
      liste.innerHTML = vus.length ? vus.map((j) => `<a class="carte jeu" href="jeu.html?id=${encodeURIComponent(j.id)}${voirBrouillons ? '&brouillon' : ''}">
          ${/^(https:\/\/|images\/[\w.-]+$)/.test(j.image || '') ? `<img class="cover" src="${esc(j.image)}" alt="" loading="lazy">` : `<div class="cover sans-image">${esc(j.titre)}</div>`}
          <div class="corps"><strong>${esc(j.titre)}${j.publie ? '' : ` <span class="doux">${t('brouillon')}</span>`}</strong>
          <span class="verdict">${verdict(j, config)}${(j.distinctions || []).map((d) => config.visuels.distinctions[d] ? `<img class="sceau" src="${config.visuels.distinctions[d]}" alt="${esc(config.distinctions[d] || d)}" width="96" height="96">` : `<span class="pastille">${esc(config.distinctions[d] || d)}</span>`).join('')}</span></div></a>`).join('')
        : `<p class="doux">${t(jeux.length ? 'aucunFiltre' : 'aucunJeu')}</p>`;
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
    if (!/^[a-z0-9-]+$/.test(id)) { zone.innerHTML = `<p>${t('introuvable')}</p>`; return; }
    let config, j;
    try { [config, j] = (await Promise.all([lire('data/config.json'), lire(`data/jeux/${id}.json`)])).map(traduit); }
    catch { zone.innerHTML = `<p>${t('introuvable')}</p>`; return; }
    j.publie = estPublie(j);
    if (!j.publie && !voirBrouillons) { zone.innerHTML = `<p>${t('nonPubliee')}</p>`; return; }
    document.title = `${j.titre}${EN ? "" : " "}: ${j.statut === 'etoile' ? t('titreEtoiles', j.etoiles) : config.statuts[j.statut]} | Guide Geekozor`;
    const seuils = config.seuils_niveaux;

    const crit = Object.entries(config.eliminatoires).map(([cle, nom]) => {
      const c = j.eliminatoires?.[cle] || { statut: 'a_verifier' };
      const preuves = (c.preuves || []).map((p) => `<li>${lien(p.url, p.note || p.url)} <span class="doux">(${date(p.date)})</span></li>`).join('');
      const icone = { constate: '✕', non_constate: '✓' }[c.statut] || '?';
      return `<div class="critere c-${esc(c.statut)}"><span class="icone" aria-hidden="true">${icone}</span><div><div><strong>${cle[0]}. ${esc(nom)}</strong> · <span class="etat e-${esc(c.statut)}">${esc(config.statuts_eliminatoire[c.statut] || c.statut)}</span></div>
        ${c.texte ? `<div>${esc(c.texte)}</div>` : ''}${preuves ? `<ul class="preuves">${preuves}</ul>` : ''}</div></div>`;
    }).join('');
    const notes = (liste, presse) => liste?.length ? `<table><thead><tr><th>${t('plateforme')}</th><th>${t('source')}</th><th>${t('note')}</th><th>${t(presse ? 'critiques' : 'avis')}</th><th>${t('releve')}</th></tr></thead><tbody>`
      + liste.map((n) => `<tr><td>${esc(n.plateforme)}</td><td>${esc(n.source)}</td><td>${presse ? esc(n.note) + '/100' : `${esc(n.mesure)} → ${esc(n.sur_100)}/100`}</td><td>${esc((presse ? n.nb_critiques : n.nb_avis) ?? t('nonReleve'))}</td><td>${date(n.date)}</td></tr>`).join('')
      + '</tbody></table>' : `<p class="doux">${t('pasReleve')}</p>`;

    zone.innerHTML = `
      ${j.publie ? '' : `<p class="brouillon">${t('bandeauBrouillon')}</p>`}
      <header class="hero${/^(https:\/\/|images\/[\w.-]+$)/.test(j.image || '') ? '' : ' sans-cover'}">
        ${/^(https:\/\/|images\/[\w.-]+$)/.test(j.image || '') ? `<img class="hero-img" src="${esc(j.image)}" alt="">` : ''}
        <div class="hero-texte"><h1>${esc(j.titre)}</h1><p>${esc(j.editeur)}</p></div>
      </header>
      <ul class="faits">
        <li><span>${t('sortie')}</span><strong>${date(j.dates?.sortie)}</strong></li>
        <li><span>${t('prixStandard')}</span><strong>${euros(j.prix_standard_eur)}</strong></li>
        <li><span>${t('plateformes')}</span><strong>${(j.plateformes || []).map(esc).join(' · ')}</strong></li>
      </ul>
      <section class="carte verdict-carte" aria-label="${t('verdict')}">
        <div class="badges"><div class="verdict">${verdict(j, config)}</div>
        ${(j.distinctions || []).map((d) => config.visuels.distinctions[d] ? `<img class="sceau" src="${config.visuels.distinctions[d]}" alt="${esc(config.distinctions[d] || d)}" width="96" height="96">` : `<span class="pastille">${esc(config.distinctions[d] || d)}</span>`).join('')}</div>
        ${j.motifs?.length ? `<ul>${j.motifs.map((m) => `<li><strong>${t('motif')}</strong> ${esc(m)}</li>`).join('')}</ul>` : ''}
        ${j.historique?.length ? `<p class="doux">${j.historique.map((h) => `${date(h.date)} : ${esc(h.texte)}`).join(' · ')}</p>` : ''}
        ${j.teste_personnellement ? `<p>🎮 <strong>${t('teste')}</strong></p>` : ''}
        ${j.jugement_geekozor ? `<blockquote class="jugement"><p>${t('citation', esc(j.jugement_geekozor))}</p><footer>Geekozor</footer></blockquote>` : ''}
      </section>
      <p class="rappel">${t('rappel')}</p>
      ${j.offre_actuelle ? `<section class="carte"><h2>${t('offre')}</h2><p>${esc(j.offre_actuelle)}</p></section>` : ''}
      <section class="carte"><h2>${t('excellent')}</h2>
        <p>${t('seuils', seuils)}<br>
        ${t('prixEdition', euros(j.prix_standard_eur))}</p>
        <h3>${t('presse')}</h3>${notes(j.notes_presse, true)}
        <h3>${t('acheteurs')}</h3>${notes(j.notes_joueurs, false)}
      </section>
      <section class="carte"><h2>${t('motifs6')}</h2>${crit}</section>
      ${j.signalements?.length ? `<section class="carte"><h2>${t('signale')}</h2><ul>${j.signalements.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
      <section class="carte"><h2>${t('dates')}</h2>
        <p>${t('sortie')}${EN ? '' : ' '}: <strong>${date(j.dates?.sortie)}</strong><br>${t('version')}${EN ? '' : ' '}: <strong>${esc(j.dates?.etat_evalue || '—')}</strong><br>${t('publication')}${EN ? '' : ' '}: <strong>${date(j.dates?.publication)}</strong></p>
      </section>
      ${j.avis_personnel ? `<section class="carte"><h2>${t('avisPerso')}</h2><p class="doux">${t('horsVerdict')}</p><p>${esc(j.avis_personnel)}</p></section>` : ''}`;
  },

  async charte() {
    const courte = params.has('courte');
    const texte = await lire((courte ? 'charte-courte' : 'charte') + (EN ? '.en' : '') + '.md');
    const zone = document.getElementById('charte');
    zone.innerHTML = markdown(texte);
    document.title = t(courte ? 'unePage' : 'complete') + ' | Guide Geekozor';
    const version = texte.match(/^Version (.+?)\.?\s*$/m);
    if (version) document.getElementById('version').textContent = 'Version ' + version[1];
    if (!courte) {
      const titres = [...zone.querySelectorAll('h2, h3')];
      document.getElementById('sommaire').innerHTML = `<h2>${t('sommaire')}</h2>` + titres.map((h) => `<a class="n${h.tagName[1]}" href="#${h.id}">${h.textContent}</a>`).join('');
    }
  },

  async journal() {
    document.title = t('titreJournal') + ' | Guide Geekozor';
    const entrees = (await lire('data/journal.json')).map(traduit).sort((a, b) => b.date.localeCompare(a.date));
    document.getElementById('journal').innerHTML = entrees.length
      ? entrees.map((e) => `<div class="carte"><strong>${date(e.date)}</strong> · ${e.type === 'charte' ? t('charte') : `${t('fiche')} <a href="jeu.html?id=${encodeURIComponent(e.id)}">${esc(e.titre || e.id)}</a>`}<p>${esc(e.texte)}</p></div>`).join('')
      : `<p class="doux">${t('journalVide')}</p>`;
  },
};

pages[document.body.dataset.page]().catch((e) => {
  console.error(e);
  document.querySelector('main').insertAdjacentHTML('beforeend', `<p>${t('erreur')}</p>`);
});
