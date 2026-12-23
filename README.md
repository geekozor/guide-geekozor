# Guide Geekozor

En ligne sur https://geekozor.github.io/guide-geekozor/ (dépôt GitHub `guide-geekozor`).
Aucun outil à installer à part Node. On ne touche jamais au HTML.

## Ajouter un jeu en 5 minutes

1. Copie `data/jeux/gta-6.json` et renomme la copie `data/jeux/<id>.json`.
   L'id ne contient que des minuscules, des chiffres et des tirets (`elden-ring-2`), et il ne change plus jamais : c'est l'adresse de la fiche.
2. Remplis la fiche. Laisse `"publie": false` tant qu'elle n'est pas prête.
3. Lance la vérification :
   ```
   node scripts/verifier.mjs
   ```
   Elle signale les incohérences (étoile avec un motif éliminatoire constaté ou à vérifier, note sous le seuil, étoile sans or ni argent, preuve sans date…) et met à jour la liste de l'accueil. **Elle ne change jamais ton verdict.**
4. Regarde la fiche en local : `jeu.html?id=<id>&brouillon` (le `&brouillon` affiche les fiches non publiées).
5. Pour publier : `"publie": true` + `dates.publication`, relance la vérification, puis envoie sur GitHub.

   Pour programmer l'heure : laisse `"publie": false`, ajoute `"publie_le": "2026-12-23T17:00:00+01:00"` (`+01:00` en hiver, `+02:00` en été) + `dates.publication`, relance la vérification et envoie sur GitHub à l'avance. La fiche apparaît toute seule à l'heure dite. Avant, elle est cachée sur le site mais lisible dans le dépôt, et la page `jeux/<id>/` montre déjà le verdict dans son titre.

**Lien à mettre sous la vidéo :** `https://geekozor.github.io/guide-geekozor/jeux/<id>/`
(cette page est créée par la vérification, avec le titre et le verdict pour l'aperçu sur les réseaux).

## Les valeurs possibles (charte 2.0)

- `statut` : `etoile`, `sans_etoile`, `en_attente`
- `etoiles` : 1 à 3 si étoilé, sinon 0
- `type_etoile` : `or` (irréprochable dès la sortie) ou `argent` (corrigé après), seulement si étoilé, sinon `null`
- `distinctions` : `bon_plan` (étoilé et 50 € ou moins)
- `eliminatoires` : les 6 motifs (`1_casse`, `2_contenu_reserve`, `3_pay_to_win`, `4_boite`, `5_compte`, `6_serveurs`), chacun `non_constate`, `constate` ou `a_verifier`
- `signalements` : ce qui est signalé sans être éliminatoire (cosmétiques payants, jeu en avance, pas de version française), une phrase par élément
- une preuve : `{ "url": "...", "date": "AAAA-MM-JJ", "note": "ce qu'elle montre" }`
- `image` : adresse https de la cover (ex. `https://cdn.akamai.steamstatic.com/steam/apps/<appid>/header.jpg`), ou `images/<id>.jpg` hébergée avec le site, sinon le titre s'affiche à la place
- `avis_personnel` : ton avis de joueur, affiché à part, hors verdict
- `historique` : `[{ "date": "AAAA-MM-JJ", "texte": "Étoile d'or retirée : ..." }]`

Une valeur que tu n'as pas : laisse vide ou mets `a_verifier` (la fiche reste « En attente »). N'invente rien.

## Version anglaise (onglets FR | EN)

Le site a deux onglets, FR et EN, en haut à droite. Le choix est retenu (même réglage que le site des jeux gratuits) ; `?lang=en` dans l'adresse ouvre directement en anglais.

- **Fiche** : ajoute à la fin un bloc `"en"` avec la même forme que le français, mais seulement les textes : `editeur`, `dates.etat_evalue`, `motifs`, `eliminatoires.<motif>.texte`, `eliminatoires.<motif>.preuves[].note`, `signalements`, `notes_presse[].source`, `notes_joueurs[].source` / `mesure`, `offre_actuelle`, `jugement_geekozor`, `avis_personnel`, `historique[].texte`. Les listes gardent le même ordre que le français. Tout ce qui manque reste affiché en français. Exemple complet : `data/jeux/clair-obscur-expedition-33.json`. La vérification indique « pas encore traduite en anglais » quand le bloc manque (sans bloquer la publication).
- **Chartes** : `charte.en.md` et `charte-courte.en.md`, à tenir à jour en même temps que les versions françaises.
- **Noms des statuts et des motifs** : `data/config.json` → `en`.
- **Journal** : une entrée peut avoir `"en": { "texte": "..." }`.
- **Textes fixes du site** (boutons, titres) : dictionnaire `T.en` en haut de `guide.js`.

Les visuels du dossier `badges/` restent en français dans les deux langues (seul leur texte alternatif est traduit).

## Les autres fichiers à modifier

- `data/config.json` : seuils des niveaux (85/90/95), Bon Plan, minimum d'avis, liste des grands éditeurs, noms des motifs. À revoir à chaque nouvelle charte.
- `charte.md` et `charte-courte.md` : les chartes, affichées telles quelles. La version est lue dans la dernière ligne (`Version …`).
- `data/journal.json` : le journal public, par exemple
  `{ "date": "2027-01-10", "type": "fiche", "id": "gta-6", "titre": "Grand Theft Auto VI", "texte": "Correction de la note PS5." }`
  ou `{ "date": "2027-01-01", "type": "charte", "texte": "Version 1.2 : ..." }`

## Attention

Le dépôt est public : une fiche en brouillon n'apparaît pas sur le site, mais son fichier reste lisible par quelqu'un qui le cherche sur GitHub. Garde hors du dépôt ce qui doit rester secret.

## Visuels des verdicts (dossier `badges/`)

Fichiers originaux du kit validé par Aurélien (décembre 2026), à réutiliser tels quels pour toutes les fiches. La correspondance est dans `data/config.json` → `visuels`, et `guide.js` (fonction `verdict`) l'applique toute seule sur la carte de l'accueil et en haut de la fiche :

| Statut dans la fiche | Étoiles | Métal (`type_etoile`) | Visuel affiché |
|---|---|---|---|
| `etoile` | 1 / 2 / 3 | `or` | `badges/or-1.svg` / `or-2.svg` / `or-3.svg` |
| `etoile` | 1 / 2 / 3 | `argent` | `badges/argent-1.svg` / `argent-2.svg` / `argent-3.svg` |
| `sans_etoile` | 0 | — | `badges/recale.svg` (tampon « Recalé par le Guide ») |
| `en_attente` | 0 | — | aucun visuel : texte « En attente ». Le tampon ne sert **jamais** pour « En attente ». |

Distinctions : le visuel s'affiche seulement si la distinction est écrite dans le champ `distinctions` de la fiche (rien d'autre à faire) :
- `"distinctions": ["bon_plan"]` → `badges/bon-plan.svg` (jeu étoilé à 50 € ou moins, contrôlé par `scripts/verifier.mjs`) ;
- `"distinctions": ["redemption"]` → `badges/redemption.svg` (attribué par Geekozor) ; le jeu apparaît aussi dans le filtre « Rédemption ».

Dans les chartes (`charte.md`, `charte-courte.md`), une ligne `![légende](badges/fichier.svg)` affiche un visuel ; plusieurs lignes à la suite forment une galerie.
