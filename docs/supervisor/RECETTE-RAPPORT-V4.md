# Recette du rapport V4 — RPT-24 à RPT-51

Version du rapport : 4.0-dev.1 · Annexe 05 V4 (4.0) · brouillons 0.1-brouillon · moteurs 02/03 inchangés.
Date d'exécution : 16 décembre 2026 · Branche `feat/rapport-v4` (non commitée) · Données **fictives** uniquement.

Ce document présente les résultats ; il ne prend aucune décision. Les points ouverts sont listés en §4 pour Jérémy Galéa.

## 1. Non-régression des moteurs 02 et 03 (Note d'implémentation §6)

| Contrôle | Méthode | Résultat |
|---|---|---|
| Scores, niveaux, configuration et décisions du moteur 03 identiques à `main` | Empreinte SHA-256 de `{ result, interpretation }` pour 1 040 jeux de réponses (T01–T08 × 4 réponses ouvertes, 8 cas de démonstration, 1 000 jeux pseudo-aléatoires reproductibles), comparée au fichier `engine-golden.json` | **1 040 / 1 040 identiques** |
| Le fichier de référence vient bien du code de `main` | Copie des fichiers moteur extraits de `main` (`git show main:…`) recalculée sur les mêmes 1 040 jeux | **1 040 / 1 040 identiques** |
| Les fichiers moteur ne sont pas modifiés | `git diff main -- src/lib src/server/revelateur/*.ts` | vide |
| La composition du rapport ne modifie ni les réponses, ni les scores, ni les décisions | Comparaison avant / après sur 200 jeux | identique |

Test : `src/server/revelateur/report-v4/non-regression.test.ts`.

## 2. Table de recette

Tests automatisés : `src/server/revelateur/report-v4/recette.test.ts` (un test par RPT, nommé par son identifiant), complétés par `compose.test.ts` et `render.test.ts`.
Légende — **Auto** : vérifié par un test automatisé · **Lecture** : demande une relecture humaine (Annexe 06 le prévoit).

| ID | Objet | Données | Vérification | Résultat | Lecture humaine |
|---|---|---|---|---|---|
| RPT-24 | 12 rubriques, ordre exact | 8 cas de démonstration | Codes et titres = Annexe 05 V4, dans l'ordre | Auto ✔ | — |
| RPT-25 | Textes fixes (introductions, enjeux) | 8 cas | Égalité stricte avec l'Annexe 05 V4 ; un paraphrasage est bloqué par le contrôle | Auto ✔ | — |
| RPT-26 | Portrait et cartographie | T01, T04, T05, T06, T07 | Configuration = moteur ; D1–D5 dans l'ordre ; scores à une décimale = scores enregistrés ; pas de score global ni de comparaison | Auto ✔ | — |
| RPT-27 | Rubriques 02–06 individualisées | Même score D1, réponses inversées ; 8 cas | Textes différents à score égal ; chaque lecture cite ≥ 2 réponses de sa propre dimension | Auto ✔ | — |
| RPT-28 | Image renvoyée — prudence | Réponses contrastées Q09/Q12/Q13/Q14/Q27 + 200 jeux | Aucune affirmation sur la perception réelle d'autrui, l'apparence ou le non-verbal | Auto ✔ | Oui (ton) |
| RPT-29 | Enjeux qui augmentent | Réponses contrastées D5 + 200 jeux | Pas de « gestion du stress », « régulation émotionnelle », « toujours », « jamais » | Auto ✔ | Oui (ton) |
| RPT-30 | Zéro ressource | Cas « sans ressource » | Aucune ressource inventée ; contrôle qualité OK | Auto ✔ | — |
| RPT-31 | Une ou deux ressources, 3 candidates | Cas à 3 candidates + 1 000 jeux | 3ᵉ candidate écartée par le moteur (« plafond ») et non affichée ; 0, 1 et 2 ressources rencontrés | Auto ✔ | — |
| RPT-32 | Vigilance étayée / non étayée | Une réponse basse isolée ; 4 réponses basses convergentes | Isolée : aucun point ; convergentes : point affiché | Auto ✔ | — |
| RPT-33 | Axes 0 / 1 / 2 / 3 candidats | Cas à 3 candidats + 1 000 jeux | 0, 1 et 2 axes rencontrés ; prioritaire d'abord ; Constat → Enjeu → Levier → Perspective ; 3ᵉ écarté | Auto ✔ | — |
| RPT-34 | Signature et prochaine étape | Cas dense ; cas court | Dense : phrase « J'apporte … » à partir de ≥ 2 éléments ; court : amorce à compléter, rien de fabriqué ; prochaine étape présente | Auto ✔ | Oui (justesse) |
| RPT-35 | Répartition et plafond des croisements | 8 jeux ciblés + 1 000 jeux | C01/C02 seulement en 07, C03/C04 seulement en 08 ; ≤ 2 ; affichés = décisions du moteur | Auto ✔ | — |
| RPT-36 | C01 — D1 × D3 | Un jeu par sens + écart ≥ 20 sans réponses concordantes | Rubrique 07 seulement ; sens = signe de D1 − D3 ; omis sans preuve | Auto ✔ | — |
| RPT-37 | C02 — D2 × D4 | idem | Rubrique 07 ; sens = signe de D2 − D4 ; omis sans preuve | Auto ✔ | — |
| RPT-38 | C03 — D3 × D5 | idem | Rubrique 08 ; sens = signe de D3 − D5 ; omis sans preuve | Auto ✔ | — |
| RPT-39 | C04 — D1 × D5 | idem | Rubrique 08 ; sens = signe de D1 − D5 ; omis sans preuve | Auto ✔ | — |
| RPT-40 | Phrase d'ouverture | 8 cas + 300 jeux | Chaque ouverture cite ≥ 2 réponses ; sinon transition neutre ou rien ; au plus une par rubrique ; pas de formule « waouh » | Auto ✔ | Oui (justesse) |
| RPT-41 | Deux lectures (déjà / davantage) | Jeu contrasté sur D1–D5 | Les rubriques 02–06 montrent les deux lectures quand les réponses le permettent | Auto ✔ | — |
| RPT-42 | Exercices pratiques | 8 cas | 02–12 : exercice de l'Annexe 05 mot pour mot ; 01 : aucun ; aucun terme thérapeutique ni promesse | Auto ✔ | — |
| RPT-43 | Orientation vers l'objectif | 8 cas + 300 jeux | Aucun « ne plus », « cesser de », « arrêter de » dans les textes personnalisés | Auto ✔ | Oui (ton) |
| RPT-44 | Langage simple | 8 cas | Partie automatique : aucun numéro de question, code, « score » ni terme technique dans 02–12 | Auto ✔ (partiel) | **Oui — requis** (lecteurs qui ne connaissent pas la méthode) |
| RPT-45 | Pas de répétition | Cas dense | Aucun paragraphe de plus de 80 caractères répété ; contrôle qualité OK | Auto ✔ | Oui |
| RPT-46 | Ressources distinctives | 1 000 jeux | 0–2 ; catégories autorisées ; = décisions du moteur ; ≥ 2 réponses ; une mise en situation | Auto ✔ | — |
| RPT-47 | Vigilance sans jugement | 8 cas + 1 000 jeux | Chaque point repose sur ≥ 2 réponses basses ; ouvre une perspective ; pas de « faiblesse », « diagnostic », trait permanent | Auto ✔ | Oui (ton) |
| RPT-48 | Axes et mise en action | 1 000 jeux | ≤ 1 prioritaire + ≤ 1 complémentaire ; exercice en 11 ; des rapports n'ont pas d'axe sur leur dimension la plus basse | Auto ✔ | — |
| RPT-49 | Signature réutilisable | 8 cas + 1 000 jeux | Phrase seulement avec ≥ 2 éléments ; sinon amorce, rien de fabriqué | Auto ✔ | Oui (naturel, crédibilité) |
| RPT-50 | Prochaine étape et recommandation | Demande précise, vague, absente, « rien de particulier » | Scores identiques quelle que soit la réponse ouverte ; ≤ 1 recommandation ; pas de prix ni de pression ; réponse ouverte non citée (option B6) | Auto ✔ | — |
| RPT-51 | Contrôle final éditorial | 8 cas de démonstration | Contrôle qualité bloquant OK pour les 8 rapports | Auto ✔ (partiel) | **Oui — requis** (grille de l'Annexe 05 V4) |
| — | Propriété | 1 000 jeux pseudo-aléatoires | Tous passent le contrôle qualité bloquant | Auto ✔ | — |

Chiffres : `recette.test.ts` 29 / 29 ; ensemble des tests du projet : 268 / 268 (§5).

## 3. Rapports de démonstration (données fictives)

Dossier `docs/supervisor/demos-rapport-v4/` (régénérable : `npx tsx scripts/report-v4-demos.ts docs/supervisor/demos-rapport-v4`). Chaque PDF a une trace `Trace-<cas>.md` qui donne, phrase par phrase, la source (A05, B04, BR, DRAFT) et les réponses qui la justifient.

| Cas | Configuration | Ressources | Axes | Croisements | Vigilance | Pages |
|---|---|---|---|---|---|---|
| Équilibré | Plurielle | 2 | 0 | 0 | 0 | 12 |
| Configuration plurielle | Plurielle | 1 | 2 | 2 | 2 | 13 |
| Profil 06 | Valeur incarnée (P06) | 2 | 0 | 0 | 0 | 11 |
| Sans ressource | Profil P01 | 0 | 2 | 0 | 2 | 13 |
| Sans axe | Profil P04 | 2 | 0 | 0 | 0 | 12 |
| Contradictions | Profil P02 | 1 | 2 | 0 | 2 | 14 |
| Court | Plurielle | 0 | 0 | 0 | 0 | 9 |
| Dense | Profil P05 | 2 | 2 | 2 | 2 | 14 |

Tous portent la mention « Version de travail · certains textes sont en attente de validation », car ils utilisent des brouillons (7 à 39 textes selon le cas).

## 4. Constats à porter à la connaissance de Jérémy (aucune décision prise)

1. **Relecture humaine** : RPT-44 et RPT-51 demandent une relecture par des personnes qui ne connaissent pas la méthode. Elle n'est pas faite ; les 8 PDF et leurs traces sont prêts pour cela.
2. **Brouillons (A1)** : toutes les formulations personnalisées sont des brouillons (`draft: true`). Tant qu'elles ne sont pas validées, la mention « version de travail » reste imprimée.
3. **Mot « facette »** : il figure dans le texte de repli approuvé (bibliothèque B04, « Sur cette facette… »). Il est conservé tel quel ; à confirmer s'il est jugé assez simple (RPT-44).
4. **Annexe 06** : RPT-24 et RPT-25 renvoient encore à l'« Annexe 05 V2 » ; la recette a été faite contre l'Annexe 05 V4 (déjà noté B7 dans le mapping).
5. **Paramètres du moteur 03** : toujours « PROPOSÉ 0.1-propose ». La recette vérifie que le rapport suit le moteur, pas que les seuils du moteur sont validés.

## 5. Exécution

Commandes : `npm test` (tous les tests), `npx tsc --noEmit`, `npx eslint src/server/revelateur/report-v4 scripts/report-v4-demos.ts`. Résultat au 16 décembre 2026 : **268 / 268 tests réussis** (dont 29 de recette, 2 de non-régression), vérification des types sans erreur, lint sans erreur.
