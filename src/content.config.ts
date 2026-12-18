// Les collections du site : articles, cours en Markdown, suivi de la licence et notes d'état.
import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Une date du YAML (2026-12-14) arrive en objet Date : on la garde en texte AAAA-MM-JJ. */
const jour = z.preprocess((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/));
const heure = z.preprocess((v) => (typeof v === 'number' ? `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}` : v), z.string());

const articles = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    date: z.coerce.date().optional(),
    theme: z.string(),
    ordre: z.number().default(100),
  }),
});

const anglais = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/cours/anglais' }),
  schema: z.object({ matiere: z.string(), slug: z.string().optional() }),
});

const etats = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/etats' }),
  schema: z.object({ matiere: z.string(), misAJour: jour }),
});

const notions = defineCollection({
  loader: file('src/data/suivi/notions.yaml'),
  schema: z.object({
    matiere: z.string(),
    notion: z.string(),
    maitrise: z.enum(['à voir', 'vu', 'à revoir', 'maîtrisé']),
    cours: z.string().optional(),
    source: z.string().optional(),
    date: jour.optional(),
  }),
});

const echeances = defineCollection({
  loader: file('src/data/suivi/echeances.yaml'),
  schema: z.object({
    /** Nom court, pour les cartes et la barre latérale */
    titre: z.string(),
    date: jour,
    matiere: z.string(),
    evaluation: z.string(),
    statut: z.enum(['à préparer', 'en cours', 'prêt', 'passé']),
    preparation: z.string().optional(),
    cours: z.string().optional(),
    /** La date exacte n'est pas connue : seulement la semaine */
    semaine: z.boolean().optional(),
    /** Travail noté : indices seulement */
    note: z.boolean().optional(),
    conditionnelle: z.boolean().optional(),
  }),
});

const blocages = defineCollection({
  loader: file('src/data/suivi/blocages.yaml'),
  schema: z.object({
    date: jour,
    matiere: z.string(),
    blocage: z.string(),
    prerequis: z.string().optional(),
    resolu: z.boolean().default(false),
    remarques: z.string().optional(),
  }),
});

const notes = defineCollection({
  loader: file('src/data/suivi/notes.yaml'),
  schema: z.object({
    date: jour,
    matiere: z.string(),
    evaluation: z.string(),
    note: z.number(),
    sur: z.number().default(20),
    coef: z.number().optional(),
    remarques: z.string().optional(),
  }),
});

const planning = defineCollection({
  loader: file('src/data/suivi/planning.yaml'),
  schema: z.object({
    date: jour,
    debut: heure,
    fin: heure,
    matiere: z.string(),
    seance: z.string(),
    support: z.string().optional(),
    priorite: z.enum(['essentiel', 'bonus', 'repos']),
    fait: z.boolean().default(false),
  }),
});

const regles = defineCollection({
  loader: file('src/data/suivi/regles.yaml'),
  schema: z.object({
    regle: z.string(),
    detail: z.string(),
    statut: z.enum(['établi', 'débattu', 'conseil pratique']),
  }),
});

const apprendre = defineCollection({
  loader: file('src/data/suivi/apprendre.yaml'),
  schema: z.object({
    titre: z.string().optional(),
    statut: z.enum(['à faire', 'en cours', 'terminé']),
    cours: z.string().optional(),
  }),
});

export const collections = { articles, anglais, etats, notions, echeances, blocages, notes, planning, regles, apprendre };
