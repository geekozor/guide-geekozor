// À lancer à la main après chaque modification d'une fiche : node scripts/verifier.mjs
// 1. Signale les incohérences (sans jamais changer un verdict : c'est Geekozor qui décide).
// 2. Refait data/index.json (la liste de l'accueil).
// 3. Crée jeux/<id>/index.html pour chaque fiche publiée : le lien à mettre sous les vidéos,
//    avec un aperçu propre sur les réseaux (titre + verdict).
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://geekozor.github.io/guide-geekozor/';
const lireJson = (f) => JSON.parse(readFileSync(join(racine, f), 'utf8'));
const config = lireJson('data/config.json');

export function verifier(j, fichier) {
  const pb = [];
  const etoile = j.statut === 'etoile';
  if (j.id + '.json' !== fichier) pb.push(`l'id "${j.id}" ne correspond pas au nom du fichier ${fichier}`);
  for (const champ of ['id', 'titre', 'editeur', 'statut']) if (!j[champ]) pb.push(`champ obligatoire vide : ${champ}`);
  if (!j.plateformes?.length) pb.push('aucune plateforme');
  if (!(j.statut in config.statuts)) pb.push(`statut inconnu : "${j.statut}" (possibles : ${Object.keys(config.statuts).join(', ')})`);
  if (etoile && !(j.etoiles >= 1 && j.etoiles <= 3)) pb.push('statut "etoile" mais "etoiles" n\'est pas 1, 2 ou 3');
  if (etoile && !(j.type_etoile in config.types_etoile)) pb.push(`étoilé : type_etoile doit être ${Object.keys(config.types_etoile).join(' ou ')}`);
  if (!etoile && j.etoiles) pb.push(`statut "${j.statut}" mais etoiles = ${j.etoiles}`);
  if (!etoile && j.type_etoile) pb.push(`statut "${j.statut}" mais type_etoile = ${j.type_etoile}`);
  if (j.statut === 'sans_etoile' && !j.motifs?.length) pb.push('sans étoile : il faut au moins un motif');
  if (typeof j.prix_standard_eur !== 'number') pb.push('prix_standard_eur manquant');
  if ((j.publie || j.publie_le) && !j.dates?.publication) pb.push('fiche publiée ou programmée sans date de publication');
  // Le fuseau est obligatoire : sans lui, l'heure dépendrait du pays du visiteur
  if (j.publie_le && !(/T.*(Z|[+-]\d\d:\d\d)$/.test(j.publie_le) && Date.parse(j.publie_le))) pb.push('publie_le : date invalide (attendu : 2026-12-23T17:00:00+01:00)');
  for (const d of j.distinctions || []) if (!(d in config.distinctions)) pb.push(`distinction inconnue : ${d}`);
  if (j.image && !/^(https:\/\/|images\/[\w.-]+$)/.test(j.image)) pb.push('image : adresse https ou fichier images/ attendu');
  if (j.distinctions?.includes('bon_plan') && !etoile) pb.push('Bon Plan réservé aux jeux étoilés');
  if (j.distinctions?.includes('bon_plan') && j.prix_standard_eur > config.bon_plan_max_eur) pb.push(`Bon Plan mais prix > ${config.bon_plan_max_eur} €`);

  for (const cle of Object.keys(config.eliminatoires)) {
    const c = j.eliminatoires?.[cle];
    if (!c) { pb.push(`motif éliminatoire manquant : ${cle}`); continue; }
    if (!(c.statut in config.statuts_eliminatoire)) pb.push(`${cle} : statut inconnu "${c.statut}"`);
    if (etoile && c.statut !== 'non_constate') pb.push(`étoilé alors que ${cle} est "${c.statut}"`);
    if (c.statut === 'constate' && !c.preuves?.length) pb.push(`${cle} : constaté sans preuve`);
    for (const p of c.preuves || []) if (!/^https?:\/\//.test(p.url || '') || !p.date) pb.push(`${cle} : preuve sans lien ou sans date`);
  }

  const mini = config.seuils_niveaux[(j.etoiles || 1) - 1];
  for (const n of j.notes_presse || []) {
    if (!n.date || !n.source) pb.push(`note presse ${n.plateforme} : source ou date manquante`);
    if (n.nb_critiques != null && n.nb_critiques < config.min_critiques_presse) pb.push(`note presse ${n.plateforme} : moins de ${config.min_critiques_presse} critiques`);
    if (etoile && n.note < mini) pb.push(`étoilé mais presse ${n.plateforme} = ${n.note} < seuil ${mini}`);
  }
  for (const n of j.notes_joueurs || []) {
    if (!n.date || !n.source) pb.push(`note joueurs ${n.plateforme} : source ou date manquante`);
    // Règle de secours (eShop…) : note joueurs Metacritic, 500 avis minimum
    const minAvis = /metacritic/i.test(n.source || '') ? config.min_avis_joueurs_secours : config.min_avis_joueurs;
    if (n.nb_avis != null && n.nb_avis < minAvis) pb.push(`note joueurs ${n.plateforme} : moins de ${minAvis} avis`);
    if (etoile && n.sur_100 < mini) pb.push(`étoilé mais joueurs ${n.plateforme} = ${n.sur_100} < seuil ${mini}`);
  }
  if (etoile) for (const p of j.plateformes || []) {
    if (!j.notes_presse?.some((n) => n.plateforme === p)) pb.push(`étoilé sans note presse pour ${p}`);
    if (!j.notes_joueurs?.some((n) => n.plateforme === p)) pb.push(`étoilé sans note joueurs pour ${p}`);
  }
  return pb;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const texteVerdict = (j) => j.statut === 'etoile' ? '★'.repeat(j.etoiles) + ` (${j.etoiles} ${(config.types_etoile[j.type_etoile] || 'étoile').toLowerCase()})` : config.statuts[j.statut];

function pagePartage(j) {
  const titre = `${j.titre} : ${texteVerdict(j)} | Guide Geekozor`;
  const desc = j.motifs?.length ? 'Motif : ' + j.motifs.join(' ') : 'Le verdict du Guide Geekozor, ses motifs et ses sources.';
  const cible = `../../jeu.html?id=${j.id}`;
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<title>${esc(titre)}</title>
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(titre)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}icons/partage.png">
<meta property="og:url" content="${SITE}jeux/${j.id}/">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0; url=${cible}">
<link rel="canonical" href="${SITE}jeux/${j.id}/">
</head><body><a href="${cible}">Voir la fiche de ${esc(j.titre)}</a></body></html>
`;
}

// Auto-test rapide : seuils de la charte 2.0 (« Une, deux ou trois étoiles »)
console.assert(config.seuils_niveaux.join() === '85,90,95', 'seuils incohérents avec la charte 2.0');

const fichiers = readdirSync(join(racine, 'data/jeux')).filter((f) => f.endsWith('.json'));
const index = [];
let erreurs = 0;
rmSync(join(racine, 'jeux'), { recursive: true, force: true });
for (const f of fichiers) {
  let j;
  try { j = lireJson('data/jeux/' + f); } catch (e) { console.log(`❌ ${f} : JSON invalide (${e.message})`); erreurs++; continue; }
  const pb = verifier(j, f);
  // Rappel seulement, sans bloquer : sans bloc "en", la fiche s'affiche en français sur l'onglet EN
  const etat = (j.publie ? 'publié' : j.publie_le ? `programmé : ${j.publie_le}` : 'brouillon') + (j.en ? '' : ', pas encore traduite en anglais');
  console.log(pb.length ? `⚠️  ${f} (${etat})\n   - ${pb.join('\n   - ')}` : `✅ ${f} (${etat})`);
  if (j.publie || j.publie_le) erreurs += pb.length;
  index.push({ id: j.id, titre: j.titre, image: j.image || null, statut: j.statut, distinctions: j.distinctions || [], etoiles: j.etoiles || 0, type_etoile: j.type_etoile || null, publie: !!j.publie, ...(j.publie_le && { publie_le: j.publie_le }) });
  if (j.publie || j.publie_le) {
    mkdirSync(join(racine, 'jeux', j.id), { recursive: true });
    writeFileSync(join(racine, 'jeux', j.id, 'index.html'), pagePartage(j));
  }
}
index.sort((a, b) => a.titre.localeCompare(b.titre, 'fr'));
writeFileSync(join(racine, 'data/index.json'), JSON.stringify(index, null, 2) + '\n');
console.log(`\n${index.length} fiche(s), ${index.filter((j) => j.publie).length} publiée(s). data/index.json mis à jour.`);
if (erreurs) { console.log(`❌ ${erreurs} problème(s) sur des fiches publiées : corrige-les avant de mettre en ligne.`); process.exitCode = 1; }
