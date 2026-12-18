// Importe un cours HTML autonome (une page complète, avec son <style> et son <script>) dans le site,
// en fichiers séparés.
//
//   npm run importer -- <fichier.html> <slug> <rubrique>
//   ex. npm run importer -- ~/Téléchargements/chapitre-3.html chapitre-3-cours l1/programmation-fonctionnelle
//
// Ce n'est pas obligatoire : une page complète déposée telle quelle dans src/cours/<slug>.html est convertie
// au moment du build. Le script sert à obtenir des fichiers séparés, plus faciles à relire et à retoucher :
//   1. src/cours/<slug>.html : le contenu du <body>, sans styles ni scripts ;
//   2. public/cours-assets/<slug>.css : les styles, limités au cours (préfixe .lc) ;
//   3. public/cours-assets/<slug>.js : les scripts du cours, dans l'ordre ;
//   4. src/data/exercices/<clé>.json : les questions « Vérifie-toi » en cartes (celles de ce cours sont remplacées).
// Il affiche ensuite l'entrée à ajouter dans src/data/catalogue.ts : il ne modifie pas le catalogue.
import fs from 'node:fs';
import path from 'node:path';
import { convertirPage } from '../src/lib/conversion.mjs';

const [fichier, slug, rubrique] = process.argv.slice(2);
if (!fichier || !slug || !rubrique || !/^(l1|hors-cursus)\/[a-z0-9-]+$/.test(rubrique) || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('Usage : npm run importer -- <fichier.html> <slug> <l1/matiere | hors-cursus/theme>');
  process.exit(1);
}
const racine = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { titre, html, css, js, externes, cartes } = convertirPage(fs.readFileSync(fichier, 'utf8'), slug);

const ecrire = (p, contenu) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, contenu); console.log('écrit', path.relative(racine, p)); };
ecrire(path.join(racine, 'src/cours', `${slug}.html`), html + '\n');
ecrire(path.join(racine, 'public/cours-assets', `${slug}.css`), css);
if (js) ecrire(path.join(racine, 'public/cours-assets', `${slug}.js`), js + '\n');
if (cartes.length) {
  const cle = rubrique.split('/')[1];
  const chemin = path.join(racine, 'src/data/exercices', `${cle}.json`);
  const avant = fs.existsSync(chemin) ? JSON.parse(fs.readFileSync(chemin, 'utf8')) : [];
  const apres = [...avant.filter((c) => !(c.origine === 'verifie-toi' && c.cours === slug)), ...cartes];
  ecrire(chemin, JSON.stringify(apres, null, 1) + '\n');
}
console.log(`\n${cartes.length} question(s) « Vérifie-toi » converties en cartes.`);
console.log('Ajoute cette entrée dans la liste `cours` de src/data/catalogue.ts (ordre et repère à ajuster) :\n');
console.log(`  h('${slug}', '${rubrique}', ${JSON.stringify(titre)}, 99, { repere: '', resume: ''${externes.length ? `, scripts: ${JSON.stringify(externes)}` : ''} }),`);
