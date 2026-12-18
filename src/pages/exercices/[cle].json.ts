// Une série d'exercices par matière ou par thème hors cursus, lue par le volet d'exercices.
import type { APIRoute, GetStaticPaths } from 'astro';
import { matieres, themes } from '../../data/catalogue';
import { clesDeSeries, serie } from '../../lib/exercices';

export const getStaticPaths = (() => {
  const cles = new Set([...clesDeSeries(), ...matieres.map((m) => m.slug), ...themes.map((t) => t.slug)]);
  return [...cles].map((cle) => ({ params: { cle } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(serie(params.cle!)), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
