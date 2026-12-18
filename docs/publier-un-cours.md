# Publier un cours

Un cours est une entrée de `src/data/catalogue.ts` plus son contenu. Deux formats :

- **HTML** (le format habituel des cours générés par Claude) : un fragment dans `src/cours/<slug>.html`,
  avec sa feuille de style et son script dans `public/cours-assets/`.
- **Markdown** (leçons simples, comme l'anglais) : un fichier dans `src/content/cours/<matiere>/`.

## 1. Un cours HTML

Claude écrit le cours comme une page HTML complète, sur le modèle habituel (`template_cours.html` : prétest,
blocs autonomes, encadrés « Vérifie-toi », rappel différé à la fin). Ensuite :

```sh
npm run importer -- chemin/vers/le-cours.html <slug> <rubrique>
# ex. npm run importer -- chapitre-3.html chapitre-3-cours l1/programmation-fonctionnelle
```

Le script :

1. écrit le contenu du `<body>` dans `src/cours/<slug>.html` ;
2. limite la feuille de style au cours (préfixe `.lc`) et rattache son mode clair ou sombre au mode du site,
   dans `public/cours-assets/<slug>.css` ;
3. copie les scripts dans `public/cours-assets/<slug>.js` (chargé après le contenu) ;
4. transforme chaque question « Vérifie-toi » (`.mq`) en carte du volet d'exercices, dans
   `src/data/exercices/<matiere>.json` ;
5. affiche l'entrée à ajouter au catalogue.

Ajoute l'entrée dans la liste `cours` de `src/data/catalogue.ts`, à sa place dans la matière :

```ts
h('chapitre-3-cours', 'l1/programmation-fonctionnelle', 'Les arbres', 5, {
  repere: 'Chapitre 3 · cours',
  resume: 'Représenter un arbre, le parcourir avec deux appels récursifs.',
}),
```

Options utiles : `scripts: ['https://…']` pour une bibliothèque externe (Hanzi Writer pour le chinois),
`note: true` pour le guide d'un travail noté (le site affiche alors « indices seulement »).

La palette et les polices du cours sont remplacées par celles du site (`src/styles/cours.css`) : un cours écrit avec
les variables du modèle (`--paper`, `--ink`, `--card`, `--line`…) s'affiche juste dans les deux modes, sans retouche.

## 2. Une leçon Markdown

1. Crée `src/content/cours/<matiere>/<slug>.md` avec `matiere: <matiere>` et `slug: <slug>` en en-tête.
   (Aujourd'hui seule la collection `anglais` existe : pour une autre matière, ajoute une collection dans `src/content.config.ts`.)
2. Ajoute l'entrée au catalogue avec `format: 'md'`.

## 3. Un article hors cursus

Les articles Vizion (5 sections : Objectif, Concepts à connaître, Ma démarche, Outils et bibliothèques découverts,
Ce que je retiens) vont dans `src/content/articles/<slug>.mdx` :

```md
---
title: "Bandit — Niveau 10 → 11"
date: 2027-01-20
description: "…"
theme: cybersecurite
ordre: 20
---
```

Pas de données personnelles ni d'identifiants dans un article.

## 4. Vérifier, puis publier

```sh
npm run build && npm run preview
```

Le build échoue si une entrée du catalogue n'a pas de contenu, ou si un fichier du suivi est mal formé : c'est voulu.
Puis une branche, une demande de fusion, et Cloudflare Pages construit un aperçu.
