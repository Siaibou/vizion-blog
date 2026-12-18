# Vizion

Le site de ma licence : les cours, les exercices et le suivi, au même endroit.
Site statique Astro 6, hébergé sur Cloudflare Pages et protégé par un mot de passe.

## Ce qu'il y a dedans

| Adresse | Contenu |
| --- | --- |
| `/` | Accueil : les trois années (seule la L1 est ouverte), les séances du jour, les prochaines échéances, les cartes à revoir |
| `/l1/` | Les matières de la L1, en cartes, par semestre |
| `/l1/<matiere>/` | Une matière : ses cours, ses exercices, sa note d'état, ses échéances, ses notions |
| `/l1/<matiere>/<cours>/` | Un cours en vue scindée : le cours à gauche, les exercices à droite |
| `/suivi/` | Échéances, planning, notions, blocages, notes, règles, boîtes de révision |
| `/hors-cursus/<theme>/` | Ce qui sort des UE : apprendre à apprendre, cybersécurité, projets, outils, finance, IA, spiritualité |

## Où sont les choses

```
src/data/catalogue.ts        le plan du site : années, matières, thèmes et liste des cours
src/cours/<slug>.html        le contenu des cours HTML (fragments, sans <head> ni styles)
public/cours-assets/         la feuille de style et le script de chaque cours HTML
src/content/cours/anglais/   les leçons d'anglais, en Markdown
src/content/articles/        les articles (MDX), rangés par thème hors cursus
src/content/etats/           la note d'état de chaque matière
src/data/exercices/<clé>.json les cartes d'exercices, une série par matière ou par thème
src/data/suivi/*.yaml        le suivi : notions, échéances, blocages, notes, planning, règles
functions/_middleware.js     le mot de passe (Cloudflare Pages Functions)
public/_redirects            les anciennes adresses du blog vers les nouvelles
```

## Travailler sur le site

```sh
npm ci
npm run dev        # http://localhost:4321 (la recherche ne marche qu'après un build)
npm run build      # astro build, puis l'index de recherche Pagefind dans dist/
npm run preview    # le site construit
```

Node 22 (voir `.nvmrc`). Cloudflare Pages construit avec `npm run build` et publie `dist/`.

## Publier

- Un cours : [docs/publier-un-cours.md](docs/publier-un-cours.md).
- Des exercices : [docs/exercices.md](docs/exercices.md), avec le modèle à suivre (la fiche d'entraînement de chinois A1.2).
- Le suivi et les notes d'état : [docs/suivi.md](docs/suivi.md).

## Le mot de passe

`functions/_middleware.js` demande un mot de passe (HTTP Basic) avant chaque page et chaque fichier.
Il est lu dans la variable d'environnement `SITE_PASSWORD` du projet Cloudflare Pages (et `SITE_USER`, facultative) ;
il n'est jamais écrit dans le dépôt. Les deux valeurs sont comparées par leurs empreintes SHA-256, en temps constant :
le temps de réponse ne révèle ni la longueur ni le début du mot de passe.

## Ce qui reste dans le navigateur

Les boîtes de révision (`vizion-ex-<clé>`), les cases cochées du planning (`vizion-planning`), le mode papier et la largeur
de la vue scindée sont enregistrés dans le navigateur (localStorage). Pour changer d'appareil : page Suivi, « Tes boîtes de révision ».
