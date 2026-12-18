// Ce qui vit dans le navigateur sur toutes les pages : mode papier, recherche, prochaine échéance, jours restants.

import { aujourdhui, joursAvant, quand } from './dates';

type Echeance = { id: string; date: string; titre: string; matiere: string; url?: string; semaine?: boolean };

function lireEcheances(): Echeance[] {
  try { return JSON.parse(document.getElementById('donnees-echeances')?.textContent || '[]'); } catch { return []; }
}

/** Les échéances à venir, la semaine en cours comprise pour celles dont seul le lundi est connu. */
export function echeancesAVenir(): Echeance[] {
  return lireEcheances().filter((e) => joursAvant(e.date) >= (e.semaine ? -6 : 0));
}

function prochaine() {
  const carte = document.querySelector<HTMLAnchorElement>('[data-prochaine]');
  const e = echeancesAVenir()[0];
  if (!carte || !e) return;
  carte.querySelector('[data-quand]')!.textContent = quand(e.date, e.semaine).replace(/^./, (c) => c.toUpperCase());
  carte.querySelector('[data-quoi]')!.textContent = e.titre;
  carte.querySelector('[data-ou]')!.textContent = e.matiere;
  carte.hidden = false;
}

/** Tout élément [data-jours="AAAA-MM-JJ"] reçoit « dans 3 jours », « demain »… */
function joursRestants() {
  document.querySelectorAll<HTMLElement>('[data-jours]').forEach((el) => {
    el.textContent = quand(el.dataset.jours!, el.dataset.semaine === 'true');
    const n = joursAvant(el.dataset.jours!);
    el.classList.toggle('proche', n >= 0 && n <= 7);
    el.classList.toggle('passe', n < (el.dataset.semaine === 'true' ? -6 : 0));
  });
  // Les blocs [data-a-venir] disparaissent une fois la date passée (et l'inverse pour [data-passe]).
  document.querySelectorAll<HTMLElement>('[data-a-venir]').forEach((el) => {
    el.hidden = joursAvant(el.dataset.aVenir!) < (el.dataset.semaine === 'true' ? -6 : 0);
  });
}

function mode() {
  const racine = document.documentElement;
  const libelles = () => document.querySelectorAll('[data-libelle-mode]').forEach((l) => {
    l.textContent = racine.dataset.mode === 'papier' ? 'Mode sombre' : 'Mode papier';
  });
  libelles();
  document.querySelectorAll('[data-bascule-mode]').forEach((b) => b.addEventListener('click', () => {
    racine.dataset.mode = racine.dataset.mode === 'papier' ? 'sombre' : 'papier';
    try { localStorage.setItem('vizion-mode', racine.dataset.mode); } catch {}
    libelles();
  }));
}

function recherche() {
  const dialogue = document.getElementById('recherche') as HTMLDialogElement | null;
  if (!dialogue) return;
  let prete = false;
  const ouvrir = async () => {
    dialogue.showModal();
    if (!prete) {
      prete = true;
      try {
        const lien = document.createElement('link');
        lien.rel = 'stylesheet';
        lien.href = '/pagefind/pagefind-ui.css';
        document.head.append(lien);
        await new Promise<void>((ok, ko) => {
          const s = document.createElement('script');
          s.src = '/pagefind/pagefind-ui.js';
          s.onload = () => ok();
          s.onerror = () => ko();
          document.head.append(s);
        });
        // @ts-ignore : PagefindUI est posé sur window par le script
        new window.PagefindUI({
          element: '#pagefind', showSubResults: true, showImages: false, resetStyles: false, autofocus: true,
          translations: { placeholder: 'Chercher un cours, une notion, un mot…', zero_results: 'Rien pour « [SEARCH_TERM] »', clear_search: 'Effacer', load_more: 'Plus de résultats' },
        });
      } catch {
        dialogue.querySelector<HTMLElement>('[data-recherche-absente]')!.hidden = false;
      }
    }
    dialogue.querySelector<HTMLInputElement>('input')?.focus();
  };
  document.querySelectorAll('[data-recherche]').forEach((b) => b.addEventListener('click', ouvrir));
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ouvrir(); }
  });
  dialogue.addEventListener('click', (e) => { if (e.target === dialogue) dialogue.close(); });
}

/** Les boîtes de révision d'une série, telles que le volet d'exercices les enregistre. */
function boites(cle: string): Record<string, { b: number; d: number }> {
  try { return JSON.parse(localStorage.getItem(`vizion-ex-${cle}`) || '{}').c || {}; } catch { return {}; }
}
function clesDesSeries(): string[] {
  const cles: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('vizion-ex-')) cles.push(k.slice('vizion-ex-'.length));
    }
  } catch {}
  return cles;
}
const aRevoir = (cle: string) => Object.values(boites(cle)).filter((f) => f.b > 0 && f.d <= Date.now()).length;

/** Cartes à revoir aujourd'hui, et part des cartes acquises, là où la page les demande. */
function progres() {
  document.querySelectorAll<HTMLElement>('[data-a-revoir]').forEach((el) => {
    const cle = el.dataset.aRevoir;
    const n = cle ? aRevoir(cle) : clesDesSeries().reduce((s, k) => s + aRevoir(k), 0);
    el.textContent = String(n);
    el.closest<HTMLElement>('[data-si-revoir]')?.toggleAttribute('hidden', n === 0);
  });
  document.querySelectorAll<HTMLElement>('[data-acquises]').forEach((el) => {
    const total = Number(el.dataset.total) || 0;
    const n = Object.values(boites(el.dataset.acquises!)).filter((f) => f.b === 5).length;
    const p = total ? Math.round((100 * n) / total) : 0;
    const barre = el.querySelector<HTMLElement>('span');
    if (barre) barre.style.width = `${p}%`;
    const texte = el.parentElement?.querySelector<HTMLElement>('[data-acquises-texte]');
    if (texte) texte.textContent = n ? `${n} acquise${n > 1 ? 's' : ''} sur ${total}` : `${total} cartes`;
  });
}

/** Un conteneur [data-garder="N"] ne montre que ses N premiers éléments encore à venir ; [data-si-vide] prend le relais. */
function garder() {
  document.querySelectorAll<HTMLElement>('[data-garder]').forEach((box) => {
    let reste = Number(box.dataset.garder) || 1;
    box.querySelectorAll<HTMLElement>(':scope > [data-a-venir]').forEach((el) => {
      if (el.hidden) return;
      if (reste > 0) reste--; else el.hidden = true;
    });
    const vide = Number(box.dataset.garder) === reste;
    const repli = box.parentElement?.querySelector<HTMLElement>(':scope > [data-si-vide]');
    if (repli) repli.hidden = !vide;
    if (vide && box.dataset.cacherSiVide !== undefined) box.hidden = true;
  });
  // Les séances du jour : [data-aujourdhui] garde les enfants [data-date] d'aujourd'hui.
  const jour = aujourdhui();
  document.querySelectorAll<HTMLElement>('[data-aujourdhui]').forEach((box) => {
    let n = 0;
    box.querySelectorAll<HTMLElement>(':scope > [data-date]').forEach((el) => { el.hidden = el.dataset.date !== jour; if (!el.hidden) n++; });
    const repli = box.parentElement?.querySelector<HTMLElement>(':scope > [data-si-vide]');
    if (repli) repli.hidden = n > 0;
  });
  document.querySelectorAll<HTMLElement>('[data-date-du-jour]').forEach((el) => {
    el.textContent = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase());
  });
}

mode();
recherche();
prochaine();
joursRestants();
garder();
progres();
