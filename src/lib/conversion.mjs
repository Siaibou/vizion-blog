// Conversion d'un cours HTML autonome (page complète avec <style> et <script>) au format du site.
// Utilisée par le build (un fichier src/cours/<slug>.html qui est une page complète est converti à la volée)
// et par scripts/importer-cours.mjs (qui écrit le résultat dans des fichiers séparés).
import postcss from 'postcss';
import selParser from 'postcss-selector-parser';
import { parse } from 'node-html-parser';

/** Vrai si le texte est une page complète plutôt qu'un fragment déjà converti. */
export const estPageComplete = (texte) => /^\s*(<!doctype|<html[\s>])/i.test(texte);

const SOMBRE = '[data-mode="sombre"]';
const PAPIER = '[data-mode="papier"]';
const modeDuMedia = (p) => {
  const q = p.replace(/\s+/g, '');
  if (q === '(prefers-color-scheme:dark)') return SOMBRE;
  if (q === '(prefers-color-scheme:light)') return PAPIER;
  return null;
};
function reecrire(selecteur, mode) {
  const sortie = [];
  selParser((sels) => {
    sels.each((sel) => {
      const noeuds = sel.nodes.slice();
      let i = 0;
      while (i < noeuds.length && noeuds[i].type !== 'combinator') i++;
      const premier = noeuds.slice(0, i);
      const reste = noeuds.slice(i).map(String).join('');
      let modeRacine = mode;
      let racineDoc = false;
      let body = false;
      const qualifs = [];
      for (const n of premier) {
        if (n.type === 'tag' && ['html', 'body'].includes(n.value.toLowerCase())) { racineDoc = true; body ||= n.value.toLowerCase() === 'body'; continue; }
        if (n.type === 'pseudo' && n.value === ':root') { racineDoc = true; continue; }
        if (n.type === 'attribute' && n.attribute === 'data-theme') { modeRacine = n.value === 'dark' ? SOMBRE : PAPIER; continue; }
        if (n.type === 'pseudo' && n.value === ':not' && String(n).includes('data-theme')) {
          modeRacine = String(n).includes('light') ? (modeRacine || SOMBRE) : (modeRacine || PAPIER);
          continue;
        }
        qualifs.push(String(n));
      }
      const prefixe = modeRacine ? `:root${modeRacine} ` : '';
      if (racineDoc) {
        // body.predict .x devient body.predict .lc .x : la classe est posée sur le vrai <body> par le script du cours.
        sortie.push(qualifs.length ? `${prefixe}${body ? 'body' : ':root'}${qualifs.join('')} .lc${reste}` : `${prefixe}.lc${reste}`);
      } else sortie.push(`${prefixe}.lc ${String(sel).trim()}`);
    });
  }).processSync(selecteur);
  return sortie.join(',\n');
}
function parcourir(conteneur, mode) {
  conteneur.each((n) => {
    if (n.type === 'atrule') {
      const nom = n.name.toLowerCase();
      if (nom === 'import' || nom === 'charset') { n.remove(); return; }
      if (nom.endsWith('keyframes') || nom === 'font-face') return;
      if (nom === 'media') {
        const m = modeDuMedia(n.params);
        if (m) { parcourir(n, m); n.replaceWith(n.nodes.map((x) => x.clone())); return; }
      }
      parcourir(n, mode);
      return;
    }
    if (n.type === 'rule') n.selector = n.selectors.map((s) => reecrire(s, mode)).join(',\n');
  });
}

/** Limite une feuille de style au cours (.lc) et rattache son mode sombre ou clair au mode du site. */
export function limiterStyles(css) {
  const arbre = postcss.parse(css);
  parcourir(arbre, null);
  return arbre.toString();
}

const texteDe = (h) => (h?.childNodes.filter((n) => n.nodeType === 3).map((n) => n.text).join('').replace(/\s+/g, ' ').trim() || h?.textContent.replace(/\s+/g, ' ').trim());

/**
 * Convertit une page complète.
 * @param {string} source la page HTML
 * @param {string} slug le slug du cours
 * @returns {{ titre: string, html: string, css: string, js: string, externes: string[], cartes: any[] }}
 */
export function convertirPage(source, slug) {
  const doc = parse(source, { comment: false, blockTextElements: { script: true, style: true, pre: true } });
  const css = limiterStyles(doc.querySelectorAll('style').map((s) => s.textContent).join('\n'));

  const externes = [];
  const scripts = [];
  for (const s of doc.querySelectorAll('script')) {
    const src = s.getAttribute('src');
    const type = s.getAttribute('type');
    if (src) { externes.push(src); s.remove(); continue; }
    if (type && !['text/javascript', 'module', 'application/javascript'].includes(type)) continue; // données JSON : restent dans la page
    scripts.push(s.textContent);
    s.remove();
  }
  doc.querySelectorAll('style, link, meta, title').forEach((s) => s.remove());

  // Le corps, sans l'ancien habillage du blog.
  const corps = doc.querySelector('body') ?? doc;
  corps.querySelectorAll('.vz-bar, nav.series, a.top').forEach((e) => e.remove());
  const titre = texteDe(doc.querySelector('h1')) ?? slug;

  // Les questions « Vérifie-toi » (.mq) deviennent des cartes du volet d'exercices.
  const cartes = [];
  let ancre = null;
  for (const el of corps.querySelectorAll('*')) {
    if ((el.tagName === 'H2' || el.tagName === 'SECTION') && el.id) ancre = el.id;
    if (!el.classList.contains('mq') || !el.hasAttribute('data-a')) continue;
    const q = el.querySelector('.mq-q');
    const boutons = el.querySelectorAll('.mq-c button');
    const ok = el.querySelector('.mq-ok');
    const a = Number(el.getAttribute('data-a'));
    if (!q || boutons.length < 2 || !Number.isInteger(a)) continue;
    let bloc = el.parentNode;
    while (bloc && !(bloc.classList && bloc.classList.contains('drill'))) bloc = bloc.parentNode;
    // « Vérifie-toi (section 3) » devient « Section 3 » : l'étiquette de la carte.
    const lbl = bloc?.querySelector('.lbl')?.textContent.replace(/\s+/g, ' ').trim();
    const th = lbl?.replace(/^Vérifie-toi\s*\(?\s*/i, '').replace(/\)\s*$/, '').replace(/^./, (c) => c.toUpperCase());
    cartes.push({
      id: `vt-${slug}-${String(cartes.length + 1).padStart(3, '0')}`,
      t: 'mcq', html: true,
      q: q.innerHTML.trim(), opts: boutons.map((b) => b.innerHTML.trim()), fb: boutons.map((b) => b.getAttribute('data-fb') || ''),
      a, expl: ok ? ok.innerHTML.trim() : '', th: th || 'Vérifie-toi', ancre,
      cours: slug, section: titre, source: 'genere', origine: 'verifie-toi',
    });
  }

  const html = corps.innerHTML.trim().replace(/href=(["'])\/licence\/?\1/g, 'href=$1/l1/$1');
  return { titre, html, css, js: scripts.join('\n;\n').trim(), externes, cartes };
}
