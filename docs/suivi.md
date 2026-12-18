# Le suivi

Le suivi vit dans le dépôt, en YAML (`src/data/suivi/`), et s'affiche sur la page `/suivi/`,
sur l'accueil et sur la page de chaque matière. Le build vérifie chaque fichier : une date mal écrite
ou un statut inconnu arrête le build au lieu de casser une page.

| Fichier | Contenu | Valeurs |
| --- | --- | --- |
| `echeances.yaml` | Évaluations et rendus | `statut` : à préparer, en cours, prêt, passé ; `semaine: true` si seul le lundi est connu ; `note: true` pour un travail noté |
| `notions.yaml` | Les notions vues | `maitrise` : à voir, vu, à revoir, maîtrisé ; `cours` : slug du cours |
| `blocages.yaml` | Ce qui bloque et le prérequis qui manque | `resolu` : true ou false |
| `notes.yaml` | Les notes reçues | `note`, `sur` (20 par défaut), `coef` |
| `planning.yaml` | Le planning des vacances, séance par séance | `priorite` : essentiel, bonus, repos |
| `regles.yaml` | Les règles du planning et ce qui les fonde | `statut` : établi, débattu, conseil pratique |
| `apprendre.yaml` | La formation « Apprendre à apprendre » | `statut` : à faire, en cours, terminé |

Le nom de matière (`matiere`) est celui du champ `suivi` de `src/data/catalogue.ts` (« Programmation fonctionnelle (Racket) »…) :
c'est lui qui relie une ligne du suivi à la page de la matière.

## Le rituel du soir

1. Coche tes séances sur la page Suivi au fil de la journée (les cases restent sur ton appareil).
2. Le soir, « Copier le bilan du jour », complète ce qui a bloqué, et colle le texte dans le chat du projet.
3. Claude met à jour le dépôt : `fait: true` dans le planning, un blocage, une notion à revoir, une note d'état.

## Les notes d'état

Une note par matière, dans `src/content/etats/<matiere>.md`, affichée en tête de la page de la matière.
Trois rubriques courtes : **Où j'en suis**, **Prochaine étape**, **À surveiller** (ou **Point fragile**).
Elle remplace le « c'était dans quelle discussion ? » : à la fin de chaque fil de travail sur une matière,
Claude la met à jour (et `misAJour` avec la date). Un nouveau fil commence par la relire.

## Les discussions

- Le chat du projet est la porte d'entrée : on y demande, il ouvre un fil par tâche.
- Un fil = une tâche avec une fin (un cours, une série d'exercices, une correction, une révision d'examen).
- Ce qui doit survivre au fil va dans le dépôt : note d'état, suivi, cours, exercices. Pas dans la mémoire d'un fil.
