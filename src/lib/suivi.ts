// Le suivi : lecture des collections et liens vers les pages des matières.
import { getCollection } from 'astro:content';
import { matieres, cours, urlCours, type Matiere } from '../data/catalogue';

/** La matière du catalogue qui porte ce nom dans le suivi (« Chinois (EC libre) »…). */
export const matiereDuSuivi = (nom: string): Matiere | undefined =>
  matieres.find((m) => m.suivi === nom || m.nom === nom);

export const urlMatiere = (m: Matiere) => `/l1/${m.slug}/`;

/** Le lien d'un cours cité par son slug dans le suivi. */
export const urlDuCours = (slug?: string) => {
  const c = slug ? cours.find((x) => x.slug === slug) : undefined;
  return c ? urlCours(c) : undefined;
};

export type EcheanceClient = {
  id: string; date: string; titre: string; matiere: string; url?: string; semaine?: boolean; conditionnelle?: boolean; note?: boolean;
};

/** Toutes les échéances, triées, au format lu par les scripts de la page (prochaine échéance, jours restants). */
export async function echeancesTriees(): Promise<EcheanceClient[]> {
  const liste = await getCollection('echeances');
  return liste
    .map(({ id, data }) => {
      const m = matiereDuSuivi(data.matiere);
      return {
        id, date: data.date, titre: data.titre, matiere: m?.nom ?? data.matiere,
        url: m ? urlMatiere(m) : undefined,
        semaine: data.semaine, conditionnelle: data.conditionnelle, note: data.note,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
/** « lundi 21 décembre » à partir de 2026-12-21 (sans fuseau : la date est un jour du calendrier). */
export function dateLongue(iso: string, avecJour = true) {
  const [a, m, j] = iso.split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1, j));
  return `${avecJour ? jours[d.getUTCDay()] + ' ' : ''}${j === 1 ? '1er' : j} ${mois[m - 1]}`;
}
export const dateCourte = (iso: string) => {
  const [, m, j] = iso.split('-');
  return `${j}/${m}`;
};
