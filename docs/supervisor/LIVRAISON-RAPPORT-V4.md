# Livraison du rapport V4 — dossier de remise

Branche `feat/rapport-v4` (créée depuis `main` @ 19584dc). Rien n'est commité, poussé ni déployé à la date du 16 décembre 2026.

## 1. Interrupteur

| Variable | Effet |
|---|---|
| `REVELATEUR_REPORT_V4` absente ou ≠ `"true"` (par défaut) | Le rapport actuel est envoyé, exactement comme aujourd'hui. Les réponses ne sont même pas relues (même chemin qu'avant). |
| `REVELATEUR_REPORT_V4=true` | Le rapport V4 (12 rubriques) est envoyé, à l'envoi automatique comme au téléchargement depuis le CRM. Si le contrôle qualité échoue ou si les 30 réponses enregistrées ne sont pas complètes, **rien n'est envoyé** (pas de bascule silencieuse vers l'ancien rapport). |

Le rapport n'est jamais stocké : il est refait à chaque envoi à partir des réponses et résultats enregistrés. Le nom du fichier joint reste `Rapport_Test_Signature_JG.pdf` (A5 ouvert).

### Retour arrière
1. Retirer `REVELATEUR_REPORT_V4` (ou la mettre à `false`) dans les variables Vercel de l'environnement concerné.
2. Redéployer (les variables sont lues au démarrage des fonctions).
Aucune donnée à migrer ni à restaurer : les moteurs, les réponses et les résultats ne sont pas modifiés.

### Préproduction (seulement sur accord)
1. Dans Vercel, ajouter `REVELATEUR_REPORT_V4=true` limitée à la branche `staging` (jamais à Production).
2. Fusionner `feat/rapport-v4` dans `staging`, puis `bash scripts/deploy-staging.sh` depuis la branche `staging`.
3. Faire une passation fictive et vérifier le PDF reçu.

## 2. Fichiers

**Modifiés (2)**
- `src/server/revelateur/flag.ts` : ajout de `reportV4Enabled()` (l'interrupteur existant n'est pas touché).
- `src/server/revelateur/report.ts` : choisit le rapport selon l'interrupteur ; relit les réponses seulement si le V4 est actif ou si l'interprétation manque (comme avant).

**Ajoutés**
- `src/server/revelateur/report-v4/` : `fixed-texts.ts` (Annexe 05 V4 mot pour mot), `params.ts` (options et seuils proposés), `drafts.ts` (brouillons), `compose.ts` (contenu + contrôle qualité), `document.tsx` (mise en page), `render.ts`, `select.ts` (choix V1/V4), `test-data.ts` (données fictives), `engine-golden.json` (référence de non-régression), et les tests `compose`, `render`, `recette`, `non-regression`, `select`.
- `scripts/report-v4-demos.ts` : génère les 8 rapports d'exemple et leurs traces.
- `docs/supervisor/` : `MAPPING-RAPPORT-V4.md`, `RECETTE-RAPPORT-V4.md`, `POINTS-A-VALIDER-RAPPORT-V4.md`, ce fichier, `demos-rapport-v4/`.

**Non touchés** : questionnaire, `scoring.ts`, `interpretation*.ts`, `library.ts`, rapport actuel (`report-document.tsx`, `report-render.ts`, `editorial*.ts`), courriels, base de données. `report-v2/` et `scripts/report-v2-examples.tsx` restent hors de la branche.

## 3. Versions

| Élément | Version |
|---|---|
| Rapport V4 | 4.0-dev.1 |
| Annexe 05 (textes fixes) | 4.0 |
| Brouillons V4 | 0.1-brouillon |
| Bibliothèque éditoriale | 1.0 |
| Moteur 03 (interprétation) | 0.1-propose (inchangé) |
| Moteur 02 (scores) / questionnaire | 1.0 / 1.0 (inchangés) |

Ces versions sont écrites dans les métadonnées de chaque PDF V4 (mots-clés). Leur enregistrement en base relève de A4 (non fait).

## 4. Recette et anomalies

Détail : `RECETTE-RAPPORT-V4.md`. Au 16 décembre 2026 : 272 / 272 tests réussis, vérification des types et lint sans erreur.

| Priorité | Nombre | Détail |
|---|---|---|
| P0 (bloquant) | 0 | — |
| P1 (majeur) | 0 | — |
| Ouvert, hors anomalie | 3 | Relecture humaine RPT-44 / RPT-51 non faite ; tous les textes personnalisés sont des brouillons (A1, B9) ; décisions A1–A9 et B1–B10 en attente (`POINTS-A-VALIDER-RAPPORT-V4.md`). |

Tant que les brouillons ne sont pas validés, chaque page porte la mention « Version de travail · certains textes sont en attente de validation ».
