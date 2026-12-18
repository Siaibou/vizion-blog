# Les exercices

Chaque matière (ou thème hors cursus) a une série de cartes dans `src/data/exercices/<clé>.json`.
Le volet d'exercices les sert en répétition espacée : six boîtes (nouvelles, boîtes 1 à 4, acquises),
retour après 0, 1, 2, 4, 8 puis 16 jours ; seule la première réponse d'une séance compte ; une carte ratée
revient une fois en fin de séance. Les boîtes restent dans le navigateur.

## Le modèle : la fiche « entraînement chinois A1.2 »

Ce qui rend cette fiche efficace, et que toute nouvelle série doit reprendre, dans toutes les matières :

1. **Un diagnostic d'abord.** Quelques questions par compétence, sans notes, avant de travailler. Il dit où
   tu en es compétence par compétence et quelles parties travailler en priorité. Refait après l'évaluation (version B),
   il mesure le progrès.
2. **Des formats mélangés, de la réception à la production.** Reconnaître (choix), puis retrouver (réponse tapée),
   puis produire (écrire sans modèle), puis corriger les erreurs des autres, puis transférer (traduire, rédiger).
   Une même notion revient sous plusieurs formats : la reconnaître ne suffit pas.
3. **Un rappel court avant chaque point.** Deux ou trois lignes de règle et un exemple, juste avant les exercices
   du point (le champ `rap` d'une carte, affiché quand on se trompe).
4. **Les pièges nommés.** Les erreurs typiques deviennent des exercices à part : corriger une phrase fautive,
   un code qui plante, une démonstration qui saute une étape.
5. **Du papier quand l'examen est sur papier.** Écrire à la main (caractères, démonstrations, code sans machine),
   puis comparer trait par trait (`paper`, `write`).
6. **Un texte ou un problème complet.** Une lecture, un sujet de synthèse, un exercice long qui mobilise tout.
7. **Une méthode et une production guidée à la fin.** Rédaction, démonstration complète, petit programme :
   la méthode d'abord, puis plusieurs sujets au choix.
8. **Un bilan.** Ce qui est acquis, ce qui reste fragile, ce qu'on retravaille, et le rappel différé du lendemain.

## Les formats de carte

| `t` | Format | À quoi il sert | Exemples |
| --- | --- | --- | --- |
| `mcq` | Choix multiple | Reconnaître, distinguer des notions proches | Sens d'un caractère ; quelle loi de Boole s'applique ; quel quantificateur nie l'énoncé |
| `eval` | Lire du code | Prédire ce que la machine affiche (réponse tapée, vérifiée) | `(map add1 '(1 2))` ; un `print` dans une boucle Python |
| `fix` | Corriger | Trouver et nommer les erreurs | Indentation, variable non définie, dépassement de tampon en C |
| `write` | Écrire | Produire sans modèle, puis comparer à une correction | Une fonction récursive ; une démonstration ; une définition avec ∀ et ∃ |
| `zh` | Écrire en chinois | Production au clavier pinyin, plusieurs réponses acceptées | Remettre les mots dans l'ordre ; traduire une phrase |
| `paper` | Sur papier | Écrire à la main avant de regarder | Un caractère de mémoire ; un tableau de Karnaugh ; une table de vérité |

Un bon paquet de 20 cartes sur une notion en mélange au moins trois.

## Le format JSON

```json
{
  "id": "pf-ch3-arbres-04",
  "t": "eval",
  "th": "Arbres",
  "cours": "chapitre-3-cours",
  "section": "Chapitre 3 : les arbres",
  "ancre": "p4",
  "source": "genere",
  "ctx": "(define a '(1 (2 () ()) (3 () ())))",
  "code": "(taille a)",
  "ans": "3",
  "expl": "La taille compte les nœuds : la racine, puis 2 et 3."
}
```

- `id` : unique et stable (les boîtes y sont rattachées : ne jamais renuméroter).
- `cours` : le slug du cours d'où vient la carte (filtre « Ce cours ») ; `ancre` : l'`id` de la section du cours
  (lien « voir dans le cours »).
- `source` : `prof` pour un exercice d'un enseignant (feuille de TD, annale), `genere` pour un exercice écrit par Claude.
  Le filtre « De tes profs » ne garde que les premiers.
- `th` : l'étiquette affichée ; `section` : la partie, pour le filtre « Partie ».
- Selon le format : `q`, `opts` et `a` (index de la bonne réponse, à partir de 0), `fb` (un retour par option),
  `code`, `ctx`, `ans` (`erreur` si ça plante), `sol`, `expl`, `zh`, `tok`, `acc` (réponses acceptées), `rap` et `gt` (rappel).
- `html: true` : `q`, `opts`, `fb` et `expl` sont du HTML (seulement pour du contenu que nous écrivons).

## Travail noté

Pour un TD, un TP ou un devoir noté : jamais de solution. La carte porte `"note": true` et une liste `"indices"`,
du plus vague au plus précis ; le volet les montre un par un et n'affiche aucune correction.

```json
{ "id": "pdm-escape-02", "t": "write", "note": true, "q": "Étape 2 de l'escape game : …",
  "indices": ["Quelle commande liste aussi les fichiers cachés ?", "Regarde du côté des options de ls.", "ls -a"] }
```

Le dernier indice peut être une piste précise, pas la réponse complète de l'étape.
