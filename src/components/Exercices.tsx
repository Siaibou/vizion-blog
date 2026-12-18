// Le volet d'exercices : répétition espacée en six boîtes (méthode de Leitner), comme l'ancien hub.
// Les cartes viennent de /exercices/<clé>.json ; les boîtes restent dans le navigateur (localStorage).
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { Carte } from '../lib/exercices';
import '../styles/exercices.css';

const JOUR = 86400000;
/** Jours avant le retour d'une carte, selon sa boîte (0 : nouvelle, 5 : acquise). */
const ECARTS = [0, 1, 2, 4, 8, 16];
const SEANCE = 15;
const NOUVELLES_MAX = 10;
const ANKI = 'Rappel Anki';
const BOITES = ['nouvelles', 'boîte 1', 'boîte 2', 'boîte 3', 'boîte 4', 'acquises'];

type Langage = 'racket' | 'python' | 'zh' | 'texte';
type Fiche = { b: number; d: number };
type Etat = { c: Record<string, Fiche> };
type Props = {
  /** Clé de la série : slug de la matière ou du thème hors cursus */
  cle: string;
  langage: Langage;
  nomSerie: string;
  /** Slug du cours affiché à côté, s'il y en a un */
  cours?: string;
  titreCours?: string;
  /** Liens vers les cours de la série, pour renvoyer une carte à sa section */
  liens?: Record<string, string>;
};

export const cleStockage = (cle: string) => `vizion-ex-${cle}`;

function charger(cle: string): Etat {
  try {
    const s = JSON.parse(localStorage.getItem(cleStockage(cle)) || 'null');
    if (s && s.c) return s;
  } catch {}
  return { c: {} };
}
function enregistrer(cle: string, st: Etat) {
  try { localStorage.setItem(cleStockage(cle), JSON.stringify(st)); } catch {}
}
const fiche = (st: Etat, c: Carte): Fiche => st.c[String(c.id)] || { b: 0, d: 0 };
function melanger<T>(a: T[]): T[] {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

// ---------- vérification des réponses tapées (reprise du hub) ----------
function norm(s: string) {
  return String(s).replace(/[’‘`]/g, "'").replace(/[“”«»]/g, '"').replace(/;.*$/gm, '').replace(/→/g, '')
    .replace(/\s+/g, ' ').replace(/([(\[])\s+/g, '$1').replace(/\s+([)\]])/g, '$1').trim()
    .replace(/^#true$/, '#t').replace(/^#false$/, '#f');
}
function normPy(s: string) {
  return String(s).replace(/[’‘`]/g, "'").replace(/[“”«»"]/g, "'").replace(/→/g, '')
    .replace(/\s+/g, ' ').replace(/\s*([,:\[\]{}()])\s*/g, '$1').trim();
}
const estErreur = (u: string) => /^(erreur|error|exception|plante)/i.test(u) || /^[a-z]*error$/i.test(u);
function verifier(langage: Langage, carte: Carte, texte: string): { ok: boolean; remarque?: ReactNode } {
  const ans = carte.ans ?? '';
  if (langage === 'python') {
    const u = normPy(texte), a = normPy(ans);
    if (a === 'erreur') return { ok: estErreur(u) };
    if (u === a) return { ok: true };
    if (/^'.*'$/.test(a) && u === a.slice(1, -1)) return { ok: true, remarque: <>Juste. L'interpréteur Python l'afficherait entre apostrophes, car c'est une chaîne : <code>{ans}</code>.</> };
    return { ok: false };
  }
  const u = norm(texte), a = norm(ans);
  if (a === 'erreur') return { ok: estErreur(u) };
  if (u === a) return { ok: true };
  if (a.charAt(0) === "'" && u === a.slice(1)) return { ok: true, remarque: <>Juste. DrRacket affiche une apostrophe devant une liste : <code>{ans}</code>.</> };
  if (/^".*"$/.test(a) && u === a.slice(1, -1)) return { ok: true, remarque: <>Juste. DrRacket affiche les guillemets d'une chaîne : <code>{ans}</code>.</> };
  return { ok: false };
}
const zhn = (s: string) => String(s).replace(/[\s，。！？、：；,.!?:;“”"'«»（）()…]/g, '');

const FORMATS: Record<Carte['t'], string> = {
  eval: 'Lire du code', fix: 'Corriger du code', write: 'Écrire', mcq: 'Choix', zh: 'Écrire en chinois', paper: 'Sur papier',
};
function genre(c: Carte) {
  if (c.t === 'write') return c.th === ANKI ? 'question de cours' : 'écrire';
  return FORMATS[c.t].toLowerCase();
}

/** Du texte, ou du HTML écrit par nous pour les questions « Vérifie-toi » des cours. */
function Riche({ html, texte, as = 'span', className }: { html?: boolean; texte?: string; as?: 'span' | 'p' | 'div'; className?: string }) {
  if (!texte) return null;
  const Balise = as;
  return html ? <Balise className={className} dangerouslySetInnerHTML={{ __html: texte }} /> : <Balise className={className}>{texte}</Balise>;
}

// ---------- le composant ----------
type Portee = 'cours' | 'tout';
type Source = 'toutes' | 'prof' | 'genere' | 'revoir';
type Resultat = { id: string; ok: boolean };

export default function Exercices({ cle, langage, nomSerie, cours, titreCours, liens = {} }: Props) {
  const [cartes, setCartes] = useState<Carte[] | null>(null);
  const [erreur, setErreur] = useState(false);
  const [st, setSt] = useState<Etat>({ c: {} });
  const [portee, setPortee] = useState<Portee>(cours ? 'cours' : 'tout');
  const [source, setSource] = useState<Source>('toutes');
  const [format, setFormat] = useState<string>('');
  const [section, setSection] = useState<string>('');
  const [vue, setVue] = useState<'accueil' | 'jeu' | 'bilan'>('accueil');
  const [file, setFile] = useState<Carte[]>([]);
  const [pos, setPos] = useState(0);
  const [resultats, setResultats] = useState<Resultat[]>([]);
  const [armee, setArmee] = useState(false);
  const [maintenant, setMaintenant] = useState(0);
  const dejaNotee = useRef<Set<string>>(new Set());
  const dejaRepassee = useRef<Set<string>>(new Set());
  const racine = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSt(charger(cle));
    setMaintenant(Date.now());
    fetch(`/exercices/${cle}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: Carte[]) => {
        setCartes(d);
        if (cours && !d.some((c) => c.cours === cours)) setPortee('tout');
      })
      .catch(() => setErreur(true));
  }, [cle, cours]);

  const parCours = useMemo(() => (cartes ?? []).filter((c) => portee === 'tout' || c.cours === cours), [cartes, portee, cours]);
  const sections = useMemo(() => [...new Set(parCours.map((c) => c.section).filter(Boolean))] as string[], [parCours]);
  const formats = useMemo(() => [...new Set(parCours.map((c) => c.t))], [parCours]);
  const reserve = useMemo(() => parCours.filter((c) => {
    if (section && c.section !== section) return false;
    if (format && c.t !== format) return false;
    const f = fiche(st, c);
    if (source === 'prof') return c.source === 'prof';
    if (source === 'genere') return c.source !== 'prof';
    if (source === 'revoir') return f.b > 0 && f.d <= maintenant;
    return true;
  }), [parCours, section, format, source, st, maintenant]);

  const compte = useMemo(() => {
    const n = [0, 0, 0, 0, 0, 0];
    let dues = 0, neuves = 0;
    reserve.forEach((c) => { const f = fiche(st, c); n[f.b]++; if (f.b === 0) neuves++; else if (f.d <= maintenant) dues++; });
    return { n, dues, neuves };
  }, [reserve, st, maintenant]);

  function commencer() {
    const now = Date.now();
    const dues = melanger(reserve.filter((c) => { const f = fiche(st, c); return f.b > 0 && f.d <= now; }));
    const neuves = melanger(reserve.filter((c) => fiche(st, c).b === 0)).slice(0, NOUVELLES_MAX);
    let liste = dues.concat(neuves).slice(0, SEANCE);
    if (liste.length < 5) {
      const plusTard = reserve.filter((c) => !liste.includes(c)).sort((a, b) => fiche(st, a).d - fiche(st, b).d);
      liste = liste.concat(plusTard.slice(0, 10 - liste.length));
    }
    dejaNotee.current = new Set();
    dejaRepassee.current = new Set();
    setFile(melanger(liste));
    setPos(0);
    setResultats([]);
    setVue('jeu');
    racine.current?.scrollIntoView({ block: 'nearest' });
  }

  /** Seule la première réponse de la séance déplace la carte ; une carte ratée revient une fois en fin de séance. */
  function noter(carte: Carte, ok: boolean) {
    const id = String(carte.id);
    if (!dejaNotee.current.has(id)) {
      dejaNotee.current.add(id);
      setSt((avant) => {
        const f = { ...fiche(avant, carte) };
        f.b = ok ? Math.min(f.b + 1, 5) : 1;
        f.d = Date.now() + ECARTS[f.b] * JOUR - 3600000;
        const apres = { c: { ...avant.c, [id]: f } };
        enregistrer(cle, apres);
        return apres;
      });
      setResultats((r) => [...r, { id, ok }]);
    }
    if (!ok && !dejaRepassee.current.has(id)) {
      dejaRepassee.current.add(id);
      setFile((f) => [...f, carte]);
    }
  }

  function suivante() {
    if (pos + 1 >= file.length) { setVue('bilan'); setMaintenant(Date.now()); }
    else setPos(pos + 1);
  }

  function remettreAZero() {
    if (!armee) { setArmee(true); return; }
    const vide = { c: {} };
    enregistrer(cle, vide);
    setSt(vide);
    setArmee(false);
  }

  if (erreur) return <div className="exos"><p className="vide">Les exercices n'ont pas pu être chargés. Recharge la page.</p></div>;
  if (!cartes) return <div className="exos"><p className="note">Chargement des exercices…</p></div>;
  if (!cartes.length) return (
    <div className="exos">
      <div className="vide">
        <p><b>Pas encore d'exercices pour {nomSerie}.</b></p>
        <p>Les exercices de tes enseignants et ceux que Claude écrit s'ajoutent dans <code>src/data/exercices/{cle}.json</code>.</p>
      </div>
    </div>
  );

  const carte = file[pos];
  const total = reserve.length;

  return (
    <div className="exos" ref={racine}>
      {vue === 'accueil' && (
        <>
          <div className="exos-filtres">
            {cours && parCours.length >= 0 && (
              <div className="segment" role="group" aria-label="Portée">
                <button type="button" aria-pressed={portee === 'cours'} onClick={() => setPortee('cours')} disabled={!cartes.some((c) => c.cours === cours)}>Ce cours</button>
                <button type="button" aria-pressed={portee === 'tout'} onClick={() => setPortee('tout')}>Toute la matière</button>
              </div>
            )}
            <div className="segment" role="group" aria-label="Origine">
              {([['toutes', 'Toutes'], ['prof', 'De tes profs'], ['genere', 'Générées'], ['revoir', 'À revoir']] as [Source, string][]).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={source === v} onClick={() => setSource(v)}>{l}</button>
              ))}
            </div>
            {(formats.length > 1 || sections.length > 1) && (
              <div className="exos-selects">
                {formats.length > 1 && (
                  <label>Format
                    <select value={format} onChange={(e) => setFormat(e.target.value)}>
                      <option value="">Tous les formats</option>
                      {formats.map((f) => <option key={f} value={f}>{FORMATS[f]}</option>)}
                    </select>
                  </label>
                )}
                {sections.length > 1 && (
                  <label>Partie
                    <select value={section} onChange={(e) => setSection(e.target.value)}>
                      <option value="">Toutes les parties</option>
                      {sections.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </label>
                )}
              </div>
            )}
          </div>

          <div className="boites" aria-label="Tes boîtes de révision">
            {compte.n.map((n, i) => (
              <div key={i} className={`boite b${i}`}><b>{n}</b><span>{BOITES[i]}</span></div>
            ))}
          </div>

          {total === 0 ? (
            <div className="vide">
              {source === 'prof' ? (
                <p>Aucun exercice de tes enseignants ici pour l'instant. Envoie-moi une feuille de TD : ses exercices s'ajoutent avec la mention « de ton prof ».</p>
              ) : source === 'revoir' ? (
                <p>Rien à revoir aujourd'hui dans cette sélection.</p>
              ) : <p>Aucune carte dans cette sélection.</p>}
            </div>
          ) : (
            <>
              <p className="note">
                {total} carte{total > 1 ? 's' : ''} {portee === 'cours' && titreCours ? `pour « ${titreCours} »` : 'dans cette sélection'}.{' '}
                {compte.dues} à revoir aujourd'hui, {compte.neuves} jamais vue{compte.neuves > 1 ? 's' : ''}.
                Une séance prend d'abord les cartes à revoir, puis jusqu'à {NOUVELLES_MAX} nouvelles.
              </p>
              <div className="rang">
                <button type="button" className="pastille" onClick={commencer}>Commencer une séance</button>
                <button type="button" className="bouton-fantome" onClick={remettreAZero} onBlur={() => setArmee(false)}>
                  {armee ? 'Confirmer : tout remettre à zéro' : 'Remettre à zéro'}
                </button>
              </div>
            </>
          )}
        </>
      )}

      {vue === 'jeu' && carte && (
        <>
          <div className="exos-haut">
            <span className="note">Carte {pos + 1} sur {file.length}{dejaNotee.current.has(String(carte.id)) && file.indexOf(carte) < pos ? ' (deuxième essai)' : ''}</span>
            <button type="button" className="lien-discret" onClick={() => { setVue('accueil'); setMaintenant(Date.now()); }}>Arrêter</button>
          </div>
          <div className="barre-prog"><span style={{ width: `${(100 * pos) / file.length}%` }} /></div>
          <JeuCarte key={`${pos}-${carte.id}`} carte={carte} langage={langage} liens={liens} montrerCours={portee === 'tout' || !cours}
            onNote={(ok) => noter(carte, ok)} onSuivante={suivante} />
        </>
      )}

      {vue === 'bilan' && <Bilan resultats={resultats} cartes={cartes} onRetour={() => setVue('accueil')} onEncore={commencer} />}
    </div>
  );
}

// ---------- une carte ----------
type JeuProps = {
  carte: Carte; langage: Langage; liens: Record<string, string>; montrerCours: boolean;
  onNote: (ok: boolean) => void; onSuivante: () => void;
};

function JeuCarte({ carte, langage, liens, montrerCours, onNote, onSuivante }: JeuProps) {
  const [reponse, setReponse] = useState('');
  const [fini, setFini] = useState<null | { ok: boolean; remarque?: ReactNode }>(null);
  const [choix, setChoix] = useState<number | null>(null);
  const [revele, setRevele] = useState(false);
  const [indices, setIndices] = useState(0);
  const champ = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const suite = useRef<HTMLButtonElement>(null);
  const machine = langage === 'python' ? 'Python' : 'DrRacket';
  const lienCours = montrerCours && carte.cours && liens[carte.cours] ? liens[carte.cours] + (carte.ancre ? `#${carte.ancre}` : '') : undefined;

  useEffect(() => { champ.current?.focus(); }, []);
  useEffect(() => { if (fini) suite.current?.focus(); }, [fini]);

  function conclure(ok: boolean, remarque?: ReactNode) {
    onNote(ok);
    setFini({ ok, remarque });
  }

  const tete = (
    <div className="meta">
      {carte.th && <span className="etiquette">{carte.th}</span>}
      <span>{genre(carte)}</span>
      {carte.source === 'prof' && <span className="puce beurre">de ton prof</span>}
      {carte.note && <span className="puce corriger">travail noté : indices seulement</span>}
      {lienCours && <a href={lienCours} className="lien-discret">voir dans le cours</a>}
    </div>
  );

  const blocChinois = (
    <>
      {carte.lec && carte.lecture && (
        <details className="lecture" open>
          <summary>{carte.lectureTitre || 'Le texte'}</summary>
          <div lang="zh">{carte.lecture.map((l, i) => <p key={i}>{l}</p>)}</div>
        </details>
      )}
      {carte.zh && <p className="zhq" lang={carte.t === 'zh' ? 'fr' : 'zh'}>{carte.zh}</p>}
    </>
  );

  const rappel = carte.rap ? (
    <>
      <p className="lab">Rappel : {carte.gt}</p>
      <ul className="rappel">{carte.rap.map((r, i) => <li key={i}>{r}</li>)}</ul>
    </>
  ) : null;

  const retour = fini && (
    <>
      <div className={`retour ${fini.ok ? 'ok' : 'ko'}`}>
        <p>
          <b>{fini.ok ? 'Juste.' : 'Pas tout à fait.'}</b>
          {carte.t === 'eval' && (carte.ans === 'erreur' ? ` ${machine} s'arrête sur une erreur.`
            : carte.ans && carte.ans.includes('\n') ? ` ${machine} affiche :` : <> {machine} affiche <code>{carte.ans}</code>.</>)}
        </p>
        {carte.t === 'eval' && carte.ans && carte.ans.includes('\n') && carte.ans !== 'erreur' && <pre>{carte.ans}</pre>}
        {fini.remarque && <p>{fini.remarque}</p>}
        {carte.t === 'mcq' && choix !== null && carte.fb?.[choix] && <Riche as="p" html={carte.html} texte={carte.fb[choix]} />}
        <Riche as="p" html={carte.html} texte={carte.expl} />
        {carte.t === 'mcq' && !fini.ok && rappel}
        {!fini.ok && <p className="note">Cette carte reviendra à la fin de la séance.</p>}
      </div>
      <div className="rang"><button type="button" ref={suite} className="pastille" onClick={onSuivante}>Carte suivante</button></div>
    </>
  );

  const jugement = (oui: string, non: string) => (
    <div className="rang">
      <button type="button" className="bouton-juge ok" onClick={() => { onNote(true); onSuivante(); }}>{oui}</button>
      <button type="button" className="bouton-juge ko" onClick={() => { onNote(false); onSuivante(); }}>{non}</button>
    </div>
  );

  // Lire du code
  if (carte.t === 'eval') {
    const multi = langage === 'python' && carte.mode === 'out';
    const valider = () => { if (!reponse.trim() || fini) return; const r = verifier(langage, carte, reponse); conclure(r.ok, r.remarque); };
    const touche = (e: KeyboardEvent) => { if (e.key === 'Enter' && (!multi || e.ctrlKey || e.metaKey)) { e.preventDefault(); valider(); } };
    return (
      <div className="carte-exo">
        {tete}
        <p className="q">{langage === 'python' ? (multi ? "Qu'affiche ce programme ?" : 'Que vaut cette expression ?') : 'Que renvoie DrRacket ?'}</p>
        {carte.ctx && <><p className="lab">Avec ces définitions</p><pre className="ctx">{carte.ctx}</pre></>}
        <pre>{carte.code}</pre>
        <p className="lab">{multi ? 'Ce qui s\'affiche, une ligne par affichage' : `Ta prédiction, telle que ${machine} l'afficherait`} (écris <code>erreur</code> si ça plante)</p>
        {multi
          ? <textarea ref={champ} className="reponse" value={reponse} onChange={(e) => setReponse(e.target.value)} onKeyDown={touche} disabled={!!fini} spellCheck={false} autoCapitalize="off" />
          : <input ref={champ} className="reponse" value={reponse} onChange={(e) => setReponse(e.target.value)} onKeyDown={touche} disabled={!!fini} spellCheck={false} autoCapitalize="off" autoComplete="off" />}
        {!fini && <div className="rang"><button type="button" className="pastille" onClick={valider} disabled={!reponse.trim()}>Valider</button>{multi && <span className="note">ou Ctrl + Entrée</span>}</div>}
        {retour}
      </div>
    );
  }

  // Choix multiple
  if (carte.t === 'mcq') {
    const choisir = (i: number) => {
      if (fini) return;
      setChoix(i);
      conclure(i === carte.a);
    };
    const touche = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (!fini && n >= 1 && n <= (carte.opts?.length ?? 0)) choisir(n - 1);
    };
    return (
      <div className="carte-exo" tabIndex={-1} onKeyDown={touche}>
        {tete}
        <Riche as="p" className="q" html={carte.html} texte={carte.q} />
        {blocChinois}
        {carte.code && <pre>{carte.code}</pre>}
        <div className="options">
          {carte.opts?.map((o, i) => (
            <button key={i} type="button" ref={i === 0 ? (champ as any) : undefined}
              className={`option${carte.zo ? ' zh' : ''}${fini && i === carte.a ? ' bonne' : ''}${fini && i === choix && i !== carte.a ? ' mauvaise' : ''}`}
              disabled={!!fini} onClick={() => choisir(i)}>
              <span className="touche" aria-hidden="true">{i + 1}</span>
              <Riche html={carte.html} texte={o} />
            </button>
          ))}
        </div>
        {retour}
      </div>
    );
  }

  // Écrire en chinois
  if (carte.t === 'zh') {
    const [ecart, setEcart] = [revele, setRevele];
    const valider = () => {
      if (!reponse.trim() || fini || ecart) return;
      const u = zhn(reponse);
      if ((carte.acc ?? []).some((a) => zhn(a) === u)) conclure(true);
      else setEcart(true);
    };
    return (
      <div className="carte-exo">
        {tete}
        <p className="q">{carte.q}</p>
        {blocChinois}
        {carte.tok && <div className="jetons" lang="zh">{carte.tok.map((t, i) => <span key={i}>{t}</span>)}</div>}
        <p className="lab">En caractères, au clavier pinyin. La ponctuation et les espaces ne comptent pas.</p>
        <input ref={champ} className="reponse zh" lang="zh" value={reponse} onChange={(e) => setReponse(e.target.value)} disabled={!!fini || ecart}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.preventDefault(); valider(); } }}
          spellCheck={false} autoCapitalize="off" autoComplete="off" />
        {!fini && !ecart && <div className="rang"><button type="button" className="pastille" onClick={valider} disabled={!reponse.trim()}>Valider</button></div>}
        {ecart && (
          <>
            <div className="retour moyen">
              <p><b>Ce n'est pas la version attendue.</b> Correction{(carte.acc?.length ?? 0) > 1 ? 's possibles' : ''} :</p>
              {carte.acc?.map((a, i) => <p key={i} className="zhq petit" lang="zh">{a}</p>)}
              {carte.expl && <p>{carte.expl}</p>}
              {rappel}
              <p className="note">Une autre formulation peut être juste. Juge-toi honnêtement : au moindre doute (caractère, ordre des mots), compte-la fausse.</p>
            </div>
            {jugement('Ma version est juste aussi', 'Je me suis trompé')}
          </>
        )}
        {retour}
      </div>
    );
  }

  // Sur papier
  if (carte.t === 'paper') {
    return (
      <div className="carte-exo">
        {tete}
        <p className="q">{carte.q}</p>
        {blocChinois}
        <p className="lab">Écris-le vraiment sur ta feuille ou ta tablette avant de regarder.</p>
        {!revele
          ? <div className="rang"><button type="button" ref={champ as any} className="pastille" onClick={() => setRevele(true)}>Voir la réponse</button></div>
          : <>
              <p className="zhq grand" lang="zh">{carte.sol}</p>
              <p className="note">Compare trait par trait : un caractère presque juste compte faux.</p>
              {jugement("J'avais juste", 'Je me suis trompé')}
            </>}
      </div>
    );
  }

  // Écrire ou corriger du code, question de cours
  const anki = carte.th === ANKI;
  const consigne = anki ? 'Réponds de tête, par écrit, avant de regarder'
    : carte.t === 'fix' ? 'Réécris le code corrigé, et nomme chaque erreur, comme sur ta copie'
    : 'Écris ta réponse comme sur ta copie, sans machine';
  return (
    <div className="carte-exo">
      {tete}
      <Riche as="p" className="q" html={carte.html} texte={carte.q} />
      {carte.t === 'fix' && carte.code && <><p className="lab">Le code à corriger</p><pre className="ctx">{carte.code}</pre></>}
      {carte.t === 'write' && carte.code && <pre>{carte.code}</pre>}
      <p className="lab">{consigne}</p>
      <textarea ref={champ} className="reponse" value={reponse} onChange={(e) => setReponse(e.target.value)} readOnly={revele} spellCheck={false} autoCapitalize="off" />
      {carte.note ? (
        // Travail noté : des indices, un par un, jamais la solution.
        <>
          {indices > 0 && <ol className="indices">{carte.indices?.slice(0, indices).map((t, i) => <li key={i}>{t}</li>)}</ol>}
          <div className="rang">
            {indices < (carte.indices?.length ?? 0) && <button type="button" className="bouton-fantome" onClick={() => setIndices(indices + 1)}>{indices ? 'Indice suivant' : 'Un indice'}</button>}
          </div>
          {jugement("J'ai trouvé", 'Pas encore')}
        </>
      ) : !revele ? (
        <div className="rang"><button type="button" className="pastille" onClick={() => setRevele(true)} disabled={!reponse.trim()}>Voir la correction</button></div>
      ) : (
        <>
          <p className="lab">{anki ? 'La réponse de la carte' : 'Une correction possible'}</p>
          <pre>{carte.sol}</pre>
          <Riche as="p" html={carte.html} texte={carte.expl} />
          <p className="note">{anki ? 'Compare au fond, pas mot pour mot : as-tu les mêmes idées clés ?'
            : `Compare honnêtement. Une autre écriture peut être juste : en cas de doute, teste-la ${langage === 'python' ? 'avec python3' : langage === 'racket' ? 'dans DrRacket' : 'avec ton cours'}.`}</p>
          {jugement("J'avais juste", 'Je me suis trompé')}
        </>
      )}
    </div>
  );
}

// ---------- bilan de séance ----------
function Bilan({ resultats, cartes, onRetour, onEncore }: { resultats: Resultat[]; cartes: Carte[]; onRetour: () => void; onEncore: () => void }) {
  const parId = useMemo(() => new Map(cartes.map((c) => [String(c.id), c])), [cartes]);
  const justes = resultats.filter((r) => r.ok).length;
  const ratees = resultats.filter((r) => !r.ok).map((r) => parId.get(r.id)).filter(Boolean) as Carte[];
  return (
    <div className="bilan">
      <h3>Bilan de la séance</h3>
      <p className="chiffre-bilan"><b>{justes}</b> sur {resultats.length} du premier coup</p>
      {ratees.length ? (
        <>
          <p>Les cartes ratées, à regarder de près : c'est là que tu progresses.</p>
          <ul className="ratees">
            {ratees.map((c) => (
              <li key={String(c.id)}>
                {c.th && <span className="etiquette">{c.th}</span>}{' '}
                {c.t === 'eval' ? <><code>{c.code}</code> donne <code>{c.ans}</code></>
                  : c.t === 'zh' ? <>{c.zh} : <span lang="zh">{c.acc?.[0]}</span></>
                  : c.t === 'paper' ? <>{c.q} <span lang="zh">{c.sol}</span></>
                  : c.t === 'mcq' ? <><Riche html={c.html} texte={c.q} />{c.zh ? <> <span lang="zh">{c.zh}</span></> : null} : <Riche html={c.html} texte={c.opts?.[c.a ?? 0]} /></>
                  : <Riche html={c.html} texte={c.q} />}
              </li>
            ))}
          </ul>
          <p className="note">Elles reviendront dès demain. Ne les relis pas en boucle aujourd'hui : c'est le rappel de demain qui les fixera (effet d'espacement, établi par la recherche).</p>
        </>
      ) : <p>Aucune erreur : ces cartes montent d'une boîte et reviendront plus tard.</p>}
      <div className="rang">
        <button type="button" className="pastille" onClick={onRetour}>Retour aux boîtes</button>
        <button type="button" className="bouton-fantome" onClick={onEncore}>Une autre séance</button>
      </div>
    </div>
  );
}
