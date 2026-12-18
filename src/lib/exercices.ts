// Les séries d'exercices, une par matière ou par rubrique hors cursus (src/data/exercices/<clé>.json),
// plus les questions « Vérifie-toi » des cours déposés en page complète.
import { cours } from '../data/catalogue';
import { convertirPage, estPageComplete } from './conversion.mjs';
export type Carte = {
  id: string | number;
  /** eval : lire du code ; fix : corriger ; write : écrire ; mcq : choix ; zh : écrire en chinois ; paper : sur papier */
  t: 'eval' | 'fix' | 'write' | 'mcq' | 'zh' | 'paper';
  th?: string;
  ch?: string | number;
  q?: string;
  code?: string;
  ctx?: string;
  ans?: string;
  mode?: string;
  sol?: string;
  expl?: string;
  opts?: string[];
  a?: number;
  /** Retour propre à chaque option (questions « Vérifie-toi ») */
  fb?: string[];
  /** q, opts, fb et expl sont du HTML écrit par nous (questions « Vérifie-toi » des cours) */
  html?: boolean;
  zh?: string;
  zo?: boolean;
  tok?: string[];
  acc?: string[];
  rap?: string[];
  gt?: string;
  lec?: boolean;
  lecture?: string[];
  lectureTitre?: string;
  /** Slug du cours d'où vient la carte */
  cours?: string;
  section?: string;
  ancre?: string;
  /** prof : exercice d'un enseignant ; genere : écrit par Claude */
  source?: 'prof' | 'genere';
  origine?: string;
  /** Travail noté : indices progressifs seulement, jamais de solution */
  note?: boolean;
  indices?: string[];
};

const series = import.meta.glob<Carte[]>('../data/exercices/*.json', { eager: true, import: 'default' });
const pages = import.meta.glob<string>('../cours/*.html', { eager: true, query: '?raw', import: 'default' });

/** Les questions « Vérifie-toi » des cours déposés en page complète (convertis au build), par série. */
const deposees = new Map<string, Carte[]>();
for (const c of cours) {
  const brut = pages[`../cours/${c.slug}.html`];
  if (c.format !== 'html' || !brut || !estPageComplete(brut)) continue;
  const cle = c.rubrique.split('/')[1];
  deposees.set(cle, [...(deposees.get(cle) ?? []), ...(convertirPage(brut, c.slug).cartes as Carte[])]);
}

export const serie = (cle: string): Carte[] => {
  const json = series[`../data/exercices/${cle}.json`] ?? [];
  const ids = new Set(json.map((c) => String(c.id)));
  return [...json, ...(deposees.get(cle) ?? []).filter((c) => !ids.has(String(c.id)))];
};
export const clesDeSeries = () => [...new Set([...Object.keys(series).map((k) => k.replace(/^.*\/(.*)\.json$/, '$1')), ...deposees.keys()])];
export const nombreDeCartes = (cle: string, cours?: string) => serie(cle).filter((c) => !cours || c.cours === cours).length;
