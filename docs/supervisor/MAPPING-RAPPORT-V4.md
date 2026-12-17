# Le Révélateur — Mapping détaillé du rapport V4 (phase 2)

**Date :** 16 décembre 2026
**Branche :** `feat/rapport-v4` (worktree `coach-crm-rapport-v4`, issue de `main`)
**Sources :** Note d’implémentation V1, Annexe 05 V4, Annexe 06 V4, bibliothèque éditoriale (document 04 v1.0, reprise dans `library.ts`), moteur 03 (`interpretation.ts`, `interpretation-params.ts`), analyse du 6 décembre (phase 1).
**Périmètre :** documentation seule. Aucun code modifié. Le questionnaire, les calculs, les profils et configurations et les règles des moteurs 02 et 03 ne sont pas touchés.

---

## 0. Conventions de ce document

**Réponse corrigée.** Les questions Q03, Q07, Q11 et Q19 sont inversées (valeur corrigée = 6 − valeur brute). Toutes les lectures ci-dessous portent sur la valeur corrigée.

**Bandes de lecture** (annexe 03 §4, déjà utilisées par le moteur, fonction `band()`) :
- **H** = 4 ou 5 (élevée)
- **V** = 3 (« cela dépend des situations »)
- **B** = 1 ou 2 (basse)

**Niveaux de preuve** (Annexe 05 §5) : SUFFISANT, NUANCÉ, INSUFFISANT, NON ÉVALUABLE.
- Le moteur 03 ne produit que SUFFISANT ou NUANCÉ. Un élément écarté équivaut à INSUFFISANT (la raison est enregistrée dans `qualityControl.excluded`).
- NON ÉVALUABLE = réponses incomplètes ou invalides : aucun rapport n’est produit (contrôle COM01 existant).

**Statut des textes :**

| Code | Signification |
|---|---|
| **[A05]** | Texte fixe de l’Annexe 05 V4, à reproduire mot pour mot. Pas encore dans le code. |
| **[B04]** | Texte de la bibliothèque, document 04 v1.0, déjà dans `library.ts` (verbatim). |
| **[BR]** | Brouillon existant dans `editorial-drafts.ts`, jamais validé par Jérémy. |
| **[MANQ]** | Texte absent de toutes les sources. À rédiger en brouillon (`draft: true`) selon A1. |

**PROPOSÉ** : règle ou seuil nouveau de la couche éditoriale, absent des annexes. À valider par Jérémy, comme les paramètres actuels du moteur 03.

---

## 1. Données disponibles et lieu de lecture

| Donnée | Où elle est enregistrée | Utilisée par | Remarque |
|---|---|---|---|
| Scores D1–D5 (exact et affiché à une décimale), niveau, drapeau d’hétérogénéité | `revelateur_results.snapshot` (moteur 02) | 01 | Lecture seule. Les décisions n’utilisent jamais le score arrondi. |
| Configuration / profil / profil complémentaire | `snapshot.configuration` | 01 | Copiée du moteur 02, jamais recalculée. |
| Ressources (0–2), axes (0–2), croisements (0–2), preuves, niveau de preuve, éléments écartés | `revelateur_results.interpretation` (moteur 03) | 07, 08, 09, 11, 12 | La version du moteur est conservée (`interpretation_engine_version`). |
| 30 réponses individuelles (valeurs brutes) | `revelateur_answers` | 02 à 08, 10, 12 | **Constat :** `report.ts` ne transmet pas aujourd’hui les réponses au rendu. Le rapport V4 devra les lire (lecture seule, sans recalcul de score). |
| Réponse ouverte | `revelateur_sessions.open_answer` | 12 | Contexte seulement, jamais une preuve. |
| Prénom | `revelateur_deliveries.first_name` | en-tête | Facultatif ; omis s’il est absent (doc 04 §10). |
| Date de confirmation | `revelateur_sessions.confirmed_at` | en-tête | — |

**Règle commune :** les identifiants de questions (Q01…) restent dans la structure interne pour la traçabilité. Ils ne sont jamais imprimés dans le PDF (doc 04 §10.1).

---

## 2. Facettes de lecture par dimension (rubriques 02 à 06)

L’Annexe 05 nomme, pour chaque dimension, les thèmes à examiner. Le regroupement des questions en facettes ci-dessous est **PROPOSÉ** : l’Annexe 05 ne le fixe pas.

Option : on peut aussi reprendre les familles de ressources déjà présentes dans le moteur 03 (`FACETS`, familles D1-R01 à D5-R03).

| Dim. | Facette (PROPOSÉ) | Questions | Ce que dit l’énoncé (résumé) |
|---|---|---|---|
| D1 | Qualités qui reviennent | Q01, Q03 (inv.), Q21 | identifier ses qualités et ses points forts ; qualités qui reviennent dans le parcours |
| D1 | Contribution | Q02 | reconnaître ce qu’on apporte réellement |
| D1 | Singularité, valeur au-delà du poste | Q04, Q22 | expliquer sa singularité ; valeur indépendante du poste |
| D2 | Affirmer ses idées | Q05, Q07 (inv.) | défendre ses idées ; ne pas minimiser ses capacités |
| D2 | Légitimité et place | Q06, Q23 | prendre sa place sans se comparer ; se sentir légitime |
| D2 | Priorités et limites | Q08, Q24 | savoir ce qu’on accepte ; choix fidèles à ses priorités |
| D3 | Se présenter, dire ce qui distingue | Q09, Q25 | se présenter clairement ; faire comprendre sa manière de contribuer |
| D3 | Rendre l’apport concret, trouver les mots | Q10, Q11 (inv.) | montrer l’apport concret ; mots pour exprimer sa valeur |
| D3 | Structurer et adapter | Q12, Q26 | adapter sa communication ; message concis et structuré |
| D4 | Confiance et écoute | Q13, Q27 | climat de confiance ; comprendre l’autre avant soi |
| D4 | Attention et ajustement | Q14, Q16, Q28 | attention à la façon dont on est reçu ; ajuster ; faire évoluer l’échange |
| D4 | Faire comprendre l’intérêt de ses idées | Q15 | — |
| D5 | Situations à enjeu | Q17, Q19 (inv.), Q29 | enjeu important ; évaluation ; émotion forte |
| D5 | Cohérence et concrétisation | Q18, Q20 | cohérence dire/penser/faire ; intentions en actions |
| D5 | Persévérance face à l’imprévu | Q30 | poursuivre en ajustant |

---

## 3. Règle commune des « deux lectures » (rubriques 02 à 06) — PROPOSÉ

Les annexes demandent deux lectures par dimension. Elles imposent aussi trois limites :
- jamais une réponse isolée ;
- jamais le score seul ;
- les « orientations éditoriales » ne sont pas des tranches de score.

Elles ne donnent pas de seuil chiffré. Proposition à valider :

| Bloc | SUFFISANT | NUANCÉ | Sinon |
|---|---|---|---|
| **« Ce qui est déjà là »** (titre propre à chaque rubrique) | ≥ 2 réponses H sur une même facette, ou ≥ 3 réponses H dans la dimension | exactement 2 réponses H sur deux facettes différentes, ou dimension hétérogène | bloc omis |
| **« Ce qui pourrait l’être davantage »** | ≥ 2 réponses B sur une même facette, ou ≥ 3 réponses B dans la dimension | 1 B + 1 V sur une même facette, ou 2 B sur deux facettes différentes | bloc omis |

**Règles associées :**
- Une réponse V seule ne compte jamais. Elle indique une variabilité, pas une difficulté.
- Le texte nomme les facettes concernées, jamais le score ni le niveau. Les niveaux n’apparaissent qu’en rubrique 01.
- Dimension hétérogène (drapeau du moteur 02 : au moins 2 réponses B et 2 réponses H) : les deux blocs peuvent apparaître. La formulation est nuancée et la contradiction est conservée, pas lissée (Annexe 05 §5).
- Si les deux blocs sont omis : texte de repli **[B04]** `fixed.noEvidence` (voir le point B4).
- **Phrase d’ouverture :** seulement si au moins un bloc est SUFFISANT. Sinon, une transition neutre **[MANQ]** ou pas de phrase.
- À scores identiques, deux personnes peuvent obtenir des lectures différentes si leurs réponses diffèrent (RPT-27, RPT-40, RPT-41).

**Textes à prévoir pour 02 à 06 :** 15 facettes × 2 lectures = 30 formulations **[MANQ]**, auxquelles s’ajoutent les phrases d’ouverture et les transitions neutres **[MANQ]**.

---

## 4. Rubrique par rubrique

Pour chaque rubrique :
- **Fixe :** le titre, l’introduction et l’enjeu **[A05]** sont toujours affichés, même si aucun bloc personnalisé n’est retenu (RPT-24, RPT-25).
- **Exercice :** son texte **[A05]** existe pour les rubriques 02 à 12 (11 exercices). La rubrique 01 n’en a pas.

### Rubrique 01 — Votre portrait général

| Bloc | Déclencheur / source | Preuve | Repli / omission | Texte |
|---|---|---|---|---|
| Phrase d’ouverture | plusieurs éléments convergents (ressources, lectures SUFFISANT des rubriques 02–06) | SUFFISANT exigé | omise | [MANQ] |
| Configuration | `configuration.code` + `profile` + `secondaryProfile` | déterministe (moteur 02) | toujours présent | P01–P06 : [B04] titre + texte. JOINT, PLURAL, DEVELOPED : [BR]. Ligne « profil complémentaire » : [BR] |
| Cartographie | `dimensions[]`, ordre D1→D5 ; `displayScore` à une décimale ; `level` | déterministe | toujours présente | noms des niveaux : doc 02 ; texte « cinq dimensions » : [B04] `fixed.dimensions` |
| Graphique | mêmes données ; échelle fixe 0–100 ; tableau à côté (RPT-21) | — | toujours présent | légende et alternative textuelle [MANQ] |
| Explication de l’échelle | les 4 niveaux du doc 02 | — | toujours présente | [MANQ] |
| Lecture d’ensemble (synthèse courte) | configuration + cartographie ; sans répéter les scores ; sans anticiper les rubriques 02–12 | — | toujours présente | [MANQ] — option : le texte du profil [B04] tient lieu de synthèse (voir B8) |
| Repère de lecture / question simple (fin) | aucun | — | toujours présent | [MANQ] |

**Garde-fous :**
- aucun score global, classement ni comparaison ;
- le profil 06 ne signifie pas une maîtrise universelle ;
- aucune faiblesse déduite de la dimension la plus basse ;
- les configurations conjointes ou plurielles sont présentées sans hiérarchie.

**A3 — « configuration développée » : écart constaté entre la règle et le moteur (aucune modification faite)**

Règle de l’Annexe 05 : « axe de consolidation seulement si les réponses individuelles l’étayent ».

Ce que fait le moteur pour DEVELOPED et VALUE_EMBODIED : il retient un axe seulement si la preuve est SUFFISANT ; sinon il l’écarte et en enregistre la raison.

Trois écarts possibles :
- **(i) Nom :** le moteur ne qualifie aucun axe de « consolidation ». Il produit un axe prioritaire et un axe complémentaire.
- **(ii) Nombre :** jusqu’à 2 axes sont possibles en configuration développée. L’Annexe 05 parle d’« un axe ».
- **(iii) Emplacement :** l’axe s’affiche en rubrique 11. L’Annexe 05 en parle dans la rubrique 01.

Options, sans toucher au moteur :
- a) un libellé « axe de consolidation » dans la rubrique 11, et un simple renvoi dans la rubrique 01 ;
- b) aucun libellé particulier.

Une option qui toucherait au moteur (par exemple plafonner à un axe) demande l’accord écrit de Jérémy.

### Rubrique 02 — Comment vous percevez-vous ? (D1)

| Bloc | Questions | Preuve | Repli | Texte |
|---|---|---|---|---|
| Ouverture | D1 | §3 | transition neutre ou omise | [MANQ] |
| « Ce que vous avez déjà appris à reconnaître » | Q01, Q02, Q03, Q04, Q21, Q22 (H) | §3 | omis | [MANQ] × 3 facettes |
| « Ce que vous pourriez davantage reconnaître » | mêmes questions (B) | §3 | omis | [MANQ] × 3 facettes |
| Les deux blocs omis | — | — | [B04] `noEvidence` | existe |
| Exercice « Transformer une qualité en preuve concrète » | — | — | toujours | [A05] |

**Garde-fous :**
- un score faible ne signifie pas un manque de confiance ;
- ne pas confondre D1 et D3 ;
- ne pas inventer de qualité.

**Contrôle automatisable :** les preuves citées par la rubrique 02 appartiennent toutes à D1.

### Rubrique 03 — Comment prenez-vous votre place ? (D2)

| Bloc | Questions | Preuve | Repli | Texte |
|---|---|---|---|---|
| Ouverture | D2 | §3 | neutre ou omise | [MANQ] |
| « Ce que vous affirmez déjà » | Q05, Q06, Q07, Q08, Q23, Q24 (H) | §3 | omis | [MANQ] × 3 |
| « Ce que vous pourriez davantage affirmer » | mêmes questions (B) | §3 | omis | [MANQ] × 3 |
| Exercice « Faire entendre son point de vue » | — | — | toujours | [A05] |

**Garde-fous :**
- ne pas parler de besoin d’approbation ou de dépendance au regard des autres sans réponse explicite. Q06 et Q07 en parlent seulement indirectement : prudence dans les formulations ;
- ne pas assimiler toute adaptation à un renoncement à soi.

### Rubrique 04 — Comment faites-vous passer vos idées ? (D3)

| Bloc | Questions | Preuve | Repli | Texte |
|---|---|---|---|---|
| Ouverture | D3 | §3 | neutre ou omise | [MANQ] |
| « Ce que vous parvenez déjà à faire comprendre » | Q09, Q10, Q11, Q12, Q25, Q26 (H) | §3 | omis | [MANQ] × 3 |
| « Ce qui pourrait gagner en clarté » | mêmes questions (B) | §3 | omis | [MANQ] × 3 |
| Exercice « Faire comprendre ce que j’apporte » | — | — | toujours | [A05] |

**Garde-fous :**
- ne pas réduire l’expression à l’aisance orale ;
- un message concis n’est pas un manque de profondeur ;
- distinguer D1 et D3.

### Rubrique 05 — Comment fonctionnez-vous avec les autres ? (D4)

| Bloc | Questions | Preuve | Repli | Texte |
|---|---|---|---|---|
| Ouverture | D4 | §3 | neutre ou omise | [MANQ] |
| « Ce que vous apportez déjà dans vos relations » | Q13, Q14, Q15, Q16, Q27, Q28 (H) | §3 | omis | [MANQ] × 3 |
| « Ce qui pourrait enrichir davantage vos échanges » | mêmes questions (B) | §3 | omis | [MANQ] × 3 |
| Exercice « Enrichir un échange » | — | — | toujours | [A05] |

**Garde-fous :**
- ne jamais dire ce que les autres pensent ou ressentent ;
- ne pas confondre écoute et effacement, ni désaccord et défaut relationnel.

### Rubrique 06 — Comment passez-vous à l’action ? (D5)

| Bloc | Questions | Preuve | Repli | Texte |
|---|---|---|---|---|
| Ouverture | D5 | §3 | neutre ou omise | [MANQ] |
| « Ce que vous parvenez déjà à mettre en action » | Q17, Q18, Q19, Q20, Q29, Q30 (H) | §3 | omis | [MANQ] × 3 |
| « Ce qui pourrait prendre davantage forme dans vos actions » | mêmes questions (B) | §3 | omis | [MANQ] × 3 |
| Exercice « Passer de l’intention au mouvement » | — | — | toujours | [A05] |

**Garde-fous :**
- ne pas confondre difficulté à agir et manque de volonté ;
- distinguer persévérance et rigidité.

**Recouvrement :** Q17, Q19, Q29 et Q30 servent aussi à la rubrique 08 (voir B3).

### Rubrique 07 — Quelle attention portez-vous à l’image que vous renvoyez ?

| Bloc | Déclencheur | Preuve (PROPOSÉ) | Repli | Texte |
|---|---|---|---|---|
| Ouverture | Q09, Q12, Q13, Q14, Q27 | au moins un bloc SUFFISANT | neutre ou omise | [MANQ] |
| « Ce que votre communication exprime déjà » | ≥ 2 réponses H parmi les cinq, dont au moins une côté message (Q09, Q12) et une côté interlocuteur (Q13, Q14, Q27) | SUFFISANT si ≥ 3 H, sinon NUANCÉ | omis | [MANQ] |
| « Ce qui pourrait gagner en cohérence » (contraste) | contraste présenté seulement si un côté a ≥ 2 réponses H et l’autre ≥ 2 réponses B | NUANCÉ au plus | omis | [MANQ] (2 sens) |
| Croisement C01 (D1 × D3) | `interpretation.crossings` contient C01 | décidé par le moteur 03 | omis | [B04] `crossings.C01.positive` ou `negative`, selon `direction` (signe de D1 − D3, RPT-36) |
| Croisement C02 (D2 × D4) | idem, C02 | moteur 03 | omis | [B04] `crossings.C02.*` (RPT-37) |
| Exercice « Ce que je veux faire comprendre » | — | — | toujours | [A05] |

**Garde-fous :**
- Q14 mesure une **attention déclarée** à la façon dont on est perçu, pas la perception réelle des autres ;
- rien sur l’apparence, la posture ou le non-verbal ;
- pas de sous-rubrique propre pour les croisements ;
- aucun texte copié des rubriques 04 et 05.

### Rubrique 08 — Comment réagissez-vous lorsque les enjeux augmentent ?

| Bloc | Déclencheur | Preuve (PROPOSÉ) | Repli | Texte |
|---|---|---|---|---|
| Ouverture | Q17, Q19, Q29, Q30 | au moins un bloc SUFFISANT | neutre ou omise | [MANQ] |
| « Ce que vous parvenez déjà à mobiliser » | ≥ 2 réponses H parmi les quatre ; le texte nomme ensemble les situations concernées (enjeu Q17, évaluation Q19, émotion forte Q29, imprévu Q30) | SUFFISANT si ≥ 3 H, sinon NUANCÉ | omis | [MANQ] |
| « Ce qui pourrait être davantage mobilisé » | ≥ 2 réponses B parmi les quatre | idem | omis | [MANQ] |
| Croisement C03 (D3 × D5) | `crossings` contient C03 | moteur 03 | omis | [B04] `crossings.C03.*` selon le signe de D3 − D5 (RPT-38) |
| Croisement C04 (D1 × D5) | `crossings` contient C04 | moteur 03 | omis | [B04] `crossings.C04.*` selon le signe de D1 − D5 (RPT-39) |
| Exercice « Retrouver ses repères dans les moments importants » | — | — | toujours | [A05] |

**Constat :** chacune des quatre situations repose sur **une seule** question. Une phrase sur une situation précise reposerait donc sur une réponse isolée, ce que la Note §4 interdit. La règle proposée ci-dessus regroupe donc les situations (voir B1).

**Garde-fous :**
- ne pas généraliser à la résistance au stress ;
- aucune causalité ;
- une émotion n’est pas une incapacité.

### Rubrique 09 — Quelles sont vos forces distinctives ?

| Bloc | Source | Preuve | Repli | Texte |
|---|---|---|---|---|
| Ouverture | 1 ou 2 ressources retenues, de niveau SUFFISANT | moteur 03 | neutre ou omise | [MANQ] |
| Ressource(s) retenue(s), 0 à 2 | `interpretation.resources[]` : catégorie (`resourceCode`), dimension, preuves, niveau | moteur 03 | — | titre et texte de la catégorie : [B04] `resources.RESOURCE_0x` ; variante par dimension (champ lexical, doc 04 §5.1) : [MANQ], 5 à 20 courtes phrases |
| « Ce que cette ressource peut vous permettre » | idem | — | — | [B04] `lead` (piste de mobilisation) ; situation concrète : [MANQ] |
| Aucune ressource | `resources.length === 0` | — | texte de transition approuvé ou bloc omis (RPT-30) | [B04] `noEvidence` (voir B4) |
| Exercice « Transformer une force en atout concret » | — | — | toujours (voir B5) | [A05] |

**Changement par rapport au rapport actuel :** deux ressources de même catégorie partagent aujourd’hui une seule carte. En V4, chaque ressource a son propre bloc, avec sa variante de dimension.

**Garde-fous :**
- une ressource émergente n’est pas présentée comme maîtrisée ;
- une ressource sous-exploitée n’est pas présentée comme une faiblesse.

### Rubrique 10 — Qu’est-ce qui peut parfois vous freiner ?

**Constat :** le moteur 03 ne produit aucun élément « point de vigilance ». Il produit des ressources, des axes et des croisements. La source des points de la rubrique 10 n’est donc pas définie (voir B2).

| Bloc | Source possible | Preuve | Repli | Texte |
|---|---|---|---|---|
| Ouverture | point principal retenu | SUFFISANT | neutre ou omise | [MANQ] |
| Point(s) de vigilance | selon l’option choisie en B2 ; catégories de l’Annexe 05 : reconnaissance de sa contribution (D1), positionnement (D2), expression (D3), ajustement relationnel (D4), mobilisation dans l’action (D5) | plusieurs réponses B concordantes ; jamais le score seul (RPT-32, RPT-47) | aucun point : bloc omis | [MANQ] constat situé × 5 catégories |
| « Comprendre pour faire évoluer » | idem + ressource d’appui (rubrique 09) si elle existe | — | sans ressource : phrase sans appui | [MANQ] × 5 |
| Exercice « Transformer un point de vigilance en levier » | — | — | voir B5 (il parle de « cette difficulté ») | [A05] |

**Plafond :** l’Annexe 05 demande de « ne pas multiplier les constats » sans fixer de nombre. Un plafond (par exemple 2) reste à valider.

### Rubrique 11 — Quel est votre potentiel d’évolution ?

| Bloc | Source | Preuve | Repli | Texte |
|---|---|---|---|---|
| Ouverture | axe prioritaire retenu | SUFFISANT | neutre ou omise | [MANQ] |
| Axe prioritaire (0 ou 1) | `axes[]` avec `priority = primary` | moteur 03 | — | [B04] `axes.<code>` : constat, enjeu, levier, perspective |
| Axe complémentaire (0 ou 1) | `priority = complementary` | moteur 03 | — | [B04] idem |
| Mention « piste à explorer » | `proofLevel = NUANCE` | — | — | [BR] libellé existant |
| Lien avec une ressource d’appui | `supportingResource` (moteur 03) | soutien, pas une preuve | omis si nul | [MANQ] |
| Aucun axe | `axes.length === 0` | — | ne pas forcer d’axe ; « une configuration équilibrée n’impose pas une progression » | [BR] `EMPTY_TEXTS.axes` ou [B04] `noEvidence` |
| Exercice « Mon prochain pas d’évolution » (expérimentation datable) | — | — | toujours (voir B5) | [A05] |

**Fait à connaître, sans modification :** le moteur 03 utilise la réponse ouverte (`needRelevance`) uniquement pour départager deux axes aussi bien étayés. Elle ne crée jamais un axe.

### Rubrique 12 — Votre signature de valeur et votre prochaine étape

| Bloc | Source | Preuve | Repli | Texte |
|---|---|---|---|---|
| Ouverture | ≥ 2 éléments convergents | SUFFISANT | omise | [MANQ] |
| Signature à la première personne | éléments convergents : ressources retenues (09) et lectures « déjà là » SUFFISANT (02–06). Les axes n’en font pas partie (ce sont des pistes à développer). | ≥ 2 éléments | si < 2 : gabarit ouvert (doc 04 §8.4), sans fabriquer | gabarit « J’apporte … grâce à …, avec une attention particulière à … » : [B04] doc 04 §8.2 ; fragments par dimension : [BR] `SIGNATURE_FRAGMENTS` ; gabarit ouvert : [BR] `openTemplate` |
| Texte après la signature | — | — | toujours si signature | [B04] `fixed.afterSignature` |
| Prochaine étape | axe prioritaire, sinon facette au choix ; réponse ouverte en contexte | — | — | [BR] `NEXT_STEP_TEXTS` (repris de l’axe, facette au choix, autonome) |
| Réponse ouverte | `open_answer` | jamais une preuve | omise si vide | voir B6 (citer, résumer sans IA ou omettre) |
| Recommandation JG® (0 ou 1, sans prix) | `chooseRecommendation()` existante (règles par mots-clés, brouillon) | — | aucune si pas de besoin exprimé ; Profil 06 sans demande : aucune | [BR] `OFFERS` (A8) |
| Transition vers l’action | — | — | toujours | [A05] §6 = [B04] `fixed.transition` (texte identique) |
| Exercice « Ma valeur en quelques mots » | — | — | toujours | [A05] |

**Garde-fous :**
- la signature ne répète ni le titre du profil ni une phrase d’axe (doc 04 §8.4) ;
- une recommandation ne vaut pas consentement à être contacté ;
- le terme « coaching » n’est jamais utilisé pour le Bilan de compétences.

### Textes généraux (hors rubriques)

| Texte | Source | Statut |
|---|---|---|
| Introduction générale | Annexe 05 §6 = doc 04 §3.1 | [B04] `fixed.intro` (texte identique) |
| Mention méthodologique | Annexe 05 §6 (règle) ; texte : doc 04 §3.3 | [B04] `fixed.method` |

---

## 5. Contrôles entre rubriques (automatisables en phase 3)

1. 12 rubriques, dans l’ordre exact, avec titres, introductions et enjeux strictement identiques à l’Annexe 05 (RPT-24, RPT-25).
2. Au plus 2 ressources, 2 axes (1 prioritaire au plus) et 2 croisements.
3. C01 et C02 uniquement en 07 ; C03 et C04 uniquement en 08 ; aucune rubrique propre aux croisements (RPT-35).
4. Les éléments du moteur affichés correspondent exactement au contenu enregistré : rien d’ajouté, rien de forcé.
5. Chaque bloc personnalisé porte au moins 2 identifiants de preuve, tous dans la dimension de la rubrique (02–06) ou dans la liste de la rubrique (07, 08).
6. Pas de paragraphe répété d’une rubrique à l’autre. Le contrôle existant (textes de plus de 80 caractères) est à étendre aux 12 rubriques (RPT-45).
7. Aucun score ni niveau dans les rubriques 02 à 12.
8. Termes interdits : liste existante (`FORBIDDEN`). Avertissement à ajouter pour « ne plus » et « cesser de » (RPT-43).
9. Aucun identifiant de question, aucune variable non remplacée, aucun prix.
10. Chaque texte de brouillon porte `draft: true` et apparaît dans la liste des brouillons utilisés (voir B9).
11. Non-régression : pour un même jeu de réponses, les scores, la configuration et la sortie du moteur 03 sont identiques octet pour octet à aujourd’hui.

---

## 6. Inventaire des textes

| Famille | Rubrique(s) | Nombre | Statut |
|---|---|---|---|
| Titres, introductions, enjeux | 01–12 | 36 | [A05] — à recopier mot pour mot |
| Exercices | 02–12 | 11 | [A05] |
| Introduction générale, mention méthodologique, transition | général, 12 | 3 | [B04] |
| Textes des profils P01–P06 | 01 | 6 × 4 parties | [B04] |
| Configurations JOINT, PLURAL, DEVELOPED ; ligne profil complémentaire | 01 | 4 | [BR] |
| Explication de l’échelle, lecture d’ensemble, repère final, légende du graphique | 01 | ~4 à 12 selon la configuration | [MANQ] |
| Deux lectures par facette | 02–06 | 30 | [MANQ] |
| Lectures transversales et contrastes | 07, 08 | ~6 | [MANQ] |
| Croisements (deux sens) | 07, 08 | 8 | [B04] |
| Ressources (catégorie + piste) | 09 | 4 | [B04] |
| Variantes de ressource par dimension, situation concrète | 09 | 5 à 20 | [MANQ] |
| Points de vigilance (constat + « comprendre pour faire évoluer ») | 10 | ~10 | [MANQ] |
| Axes (4 parties) | 11 | 20 | [B04] |
| Lien axe ↔ ressource d’appui ; texte sans axe | 11 | 2 | [MANQ] / [BR] |
| Signature : gabarit, fragments, gabarit ouvert, texte après | 12 | 1 + 20 + 1 + 1 | [B04] gabarit et texte après ; [BR] le reste |
| Prochaine étape ; offres | 12 | 3 ; 5 | [BR] |
| Phrases d’ouverture | 01–12 | 1 à 3 variantes par rubrique | [MANQ] |
| Transitions neutres / textes de repli | 01–12 | jusqu’à 12 | [MANQ] (sauf si `noEvidence` est réutilisé, voir B4) |

**En résumé :**
- Tous les textes fixes et exercices de l’Annexe 05 existent.
- Les profils, ressources, axes et croisements existent dans la bibliothèque.
- Environ 70 à 110 formulations personnalisées n’existent nulle part. Elles dépendent de A1.

---

## 7. Scénarios de recette RPT-24 à RPT-51 : où ils se vérifient

| RPT | Objet | Rubrique / règle | Automatisable |
|---|---|---|---|
| 24 | Présence et ordre des 12 rubriques | structure | oui |
| 25 | Textes fixes identiques | [A05] | oui |
| 26 | Portrait et cartographie | 01 | oui |
| 27 | Rubriques D1–D5 à score égal, réponses différentes | 02–06, §3 | oui |
| 28 | Rubrique 07 : prudence sur la perception | 07 | partiel (termes) + relecture |
| 29 | Rubrique 08 : pas de généralisation | 08 | partiel + relecture |
| 30 | Zéro ressource | 09 | oui |
| 31 | Une, deux ou trois ressources candidates | 09 (moteur 03) | oui |
| 32 | Vigilance étayée / non étayée | 10 (dépend de B2) | oui une fois B2 tranché |
| 33 | Zéro, un ou deux axes | 11 | oui |
| 34 | Signature et prochaine étape | 12 | partiel |
| 35 | Répartition et plafond des croisements | 07, 08 | oui |
| 36–39 | C01–C04 : sens de l’écart, omission sans preuve | 07, 08 | oui |
| 40 | Phrases d’ouverture traçables | 01–12 | partiel (traçabilité) + relecture |
| 41 | Deux lectures complémentaires | 02–06 | partiel + relecture |
| 42 | Exercices pertinents ; pas d’exercice long en 01 | 01–12 | partiel |
| 43 | Orientation vers l’objectif | tous | avertissement automatique + relecture |
| 44 | Langage simple | tous | relecture |
| 45 | Pas de répétition | tous | oui (copie exacte) + relecture |
| 46 | Ressources et catégories | 09 | oui + relecture |
| 47 | Vigilance sans jugement | 10 | relecture |
| 48 | Axes et expérimentation | 11 | oui + relecture |
| 49 | Signature réutilisable | 12 | partiel + relecture |
| 50 | Prochaine étape et recommandation | 12 | oui (≤ 1, sans prix) + relecture |
| 51 | Contrôle éditorial final | tous | relecture (Jérémy) |

---

## 8. Points ouverts

### 8.1 Arbitrages A1 à A9 (rappel, aucune décision prise)

| # | Point | Effet sur ce mapping |
|---|---|---|
| A1 | Qui rédige les formulations personnalisées | Toutes les cases [MANQ] et [BR]. Elles seront livrées en brouillon (`draft: true`), jamais présentées comme définitives. |
| A2 | @react-pdf ou HTML + Chromium | Aucun effet sur le mapping. Le rendu actuel (@react-pdf) est conservé en attendant. |
| A3 | Règle « configuration développée » | Écarts constatés en rubrique 01 (nom, nombre, emplacement). Moteur non modifié. |
| A4 | `report_version`, `editorial_library_version` | Migration à préparer sur la branche, non appliquée. |
| A5 / A6 | Pièce jointe ou lien sécurisé ; conservation | La pièce jointe est conservée. L’Annexe 05 §9.2 cite un nom de fichier `rapport-signature-[id].pdf`. Le nom actuel `Rapport_Test_Signature_JG.pdf` est conservé. |
| A7 | Polices et logo officiels | Montserrat, Lato et le monogramme JG sont conservés. L’Annexe 05 §7 cite aussi un vert canard secondaire. |
| A8 | Recommandation JG® | Règles par mots-clés et textes des offres en brouillon. Voir aussi B7 (nom de l’offre « Décisif »). |
| A9 | Rapports déjà envoyés | Non concernés. |

### 8.2 Points nouveaux relevés pendant la phase 2

| # | Point | Options |
|---|---|---|
| B1 | **Seuils de preuve de la couche éditoriale** (02–08) et regroupement des questions en facettes (§2, §3) | a) valider les seuils proposés ; b) fournir d’autres seuils ; c) reprendre les familles de ressources du moteur 03 comme facettes |
| B2 | **Source des points de vigilance** (rubrique 10) : le moteur 03 ne produit pas cet élément | a) reprendre le constat des axes retenus (risque de répétition avec 11) ; b) nouvelle règle éditoriale : ≥ 2 réponses B concordantes sur une même facette (sélection hors moteur, à valider) ; c) s’appuyer sur les ressources sous-exploitées (l’Annexe 05 interdit de les présenter comme des faiblesses) ; d) reprendre les blocs « pourrait davantage » des rubriques 02–06 (risque de répétition). Un plafond est aussi à fixer. |
| B3 | **Recouvrement entre rubriques :** Q17, Q19, Q29 et Q30 sont lues en 06 et en 08 ; Q09, Q12, Q13, Q14 et Q27 en 04, 05 et 07 | a) même preuve, angle différent, texte jamais copié (permis par l’Annexe 05 §4 bis.5) ; b) en 06, centrer sur Q18 et Q20 et laisser les situations exigeantes à 08 |
| B4 | **Texte de repli unique :** `noEvidence` (doc 04 §3.5) est le seul texte de repli validé. Réutilisé dans plusieurs rubriques, il déclencherait le contrôle de répétition. | a) l’utiliser une seule fois et omettre les autres blocs ; b) faire rédiger un repli par rubrique (à valider) ; c) tolérer cette répétition dans le contrôle |
| B5 | **Exercice quand l’élément manque** (10 sans point de vigilance, 11 sans axe, 09 sans ressource) : certaines questions présupposent l’élément | a) toujours afficher l’exercice ; b) l’omettre ; c) une variante de consigne (texte nouveau, à valider) |
| B6 | **Réponse ouverte en rubrique 12** : le doc 04 prévoit un « résumé fidèle » ; sans IA (décision du 18 novembre), aucun résumé automatique n’est possible | a) la citer telle quelle, entre guillemets ; b) ne pas l’afficher, l’utiliser seulement pour la recommandation ; c) une phrase fixe qui y renvoie sans la reprendre |
| B7 | **Incohérences entre documents** | RPT-24 et RPT-25 renvoient à « l’Annexe 05 V2 » (sans doute V4). « Focus Décisif JG® » (doc 04, RPT-10) ou « Accompagnement Décisif JG® » (dossier v2.0, code actuel). Les paramètres du moteur 03 sont toujours au statut « PROPOSÉ — à valider » (version `0.1-propose`) : simple constat, aucun changement. |
| B8 | **Textes de profil en rubrique 01** : les parties « déclic » et « perspective » de la bibliothèque peuvent anticiper les rubriques 11 et 12 | a) titre + texte seulement ; b) les quatre parties |
| B9 | **Rapport contenant des brouillons** : tant que A1 n’est pas tranché | a) le rapport V4 reste derrière l’interrupteur et n’est pas envoyé en production ; b) le contrôle qualité bloque tout rapport contenant un texte `draft: true` ; c) envoi autorisé avec brouillons, sur décision de Jérémy |

---

*Ce mapping ne modifie ni le questionnaire, ni les calculs, ni les profils et configurations, ni les règles des moteurs 02 et 03. Les règles marquées PROPOSÉ et les textes [BR] et [MANQ] restent soumis à la validation de Jérémy Galéa.*
