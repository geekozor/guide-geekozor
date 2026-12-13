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
   Elle signale les incohérences (étoile avec un critère en manquement, note sous le seuil, prix ≥ 100 €, preuve sans date…) et met à jour la liste de l'accueil. **Elle ne change jamais ton verdict.**
4. Regarde la fiche en local : `jeu.html?id=<id>&brouillon` (le `&brouillon` affiche les fiches non publiées).
5. Pour publier : `"publie": true` + `dates.publication`, relance la vérification, puis envoie sur GitHub.

**Lien à mettre sous la vidéo :** `https://geekozor.github.io/guide-geekozor/jeux/<id>/`
(cette page est créée par la vérification, avec le titre et le verdict pour l'aperçu sur les réseaux).

## Les valeurs possibles

- `statut` : `etoile`, `sans_etoile`, `en_attente`, `donnees_insuffisantes`
- `etoiles` : 1 à 3 si étoilé, sinon 0
- `distinctions` : `bon_plan`, `boite_complete`, `redemption`
- statut d'un critère : `valide`, `manquement`, `donnees_insuffisantes`
- une preuve : `{ "url": "...", "date": "AAAA-MM-JJ", "note": "ce qu'elle montre" }`
- `historique` : `[{ "date": "AAAA-MM-JJ", "texte": "Étoile retirée : ..." }]`
- `type_etoile` : laisse `null` (prévu pour d'éventuelles étoiles d'or et d'argent, non affiché)

Une valeur que tu n'as pas : laisse vide ou mets `donnees_insuffisantes`. N'invente rien.

## Les autres fichiers à modifier

- `data/config.json` : prix de référence, seuils par prix, Bon Plan, minimum d'avis, noms des critères. À revoir chaque année.
- `charte.md` et `charte-courte.md` : les chartes, affichées telles quelles. La version est lue dans la dernière ligne (`Charte version …`).
- `data/journal.json` : le journal public, par exemple
  `{ "date": "2027-01-10", "type": "fiche", "id": "gta-6", "titre": "Grand Theft Auto VI", "texte": "Correction de la note PS5." }`
  ou `{ "date": "2027-01-01", "type": "charte", "texte": "Version 1.2 : ..." }`

## Attention

Le dépôt est public : une fiche en brouillon n'apparaît pas sur le site, mais son fichier reste lisible par quelqu'un qui le cherche sur GitHub. Garde hors du dépôt ce qui doit rester secret.
