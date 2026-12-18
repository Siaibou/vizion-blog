// Les dates du suivi sont des jours du calendrier (AAAA-MM-JJ), lus dans le fuseau de l'appareil.

/** Aujourd'hui, en AAAA-MM-JJ, dans le fuseau de l'appareil. */
export function aujourdhui(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Nombre de jours entre aujourd'hui et une date AAAA-MM-JJ (négatif si elle est passée). */
export function joursAvant(iso: string): number {
  const [a, m, j] = iso.split('-').map(Number);
  const [a0, m0, j0] = aujourdhui().split('-').map(Number);
  return Math.round((Date.UTC(a, m - 1, j) - Date.UTC(a0, m0 - 1, j0)) / 86400000);
}

export function quand(iso: string, semaine = false): string {
  const n = joursAvant(iso);
  if (semaine) return n <= 0 ? 'cette semaine' : n < 7 ? 'semaine prochaine' : `semaine du ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
  if (n === 0) return "aujourd'hui";
  if (n === 1) return 'demain';
  if (n === -1) return 'hier';
  if (n < 0) return `il y a ${-n} jours`;
  return `dans ${n} jours`;
}

