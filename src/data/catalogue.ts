// Le plan du site : années, matières, cours et rubriques hors cursus.
// Pour publier un cours : ajoute une entrée dans `cours` (voir docs/publier-un-cours.md).

export type Matiere = {
  slug: string;
  nom: string;
  /** Nom de la matière dans le suivi (src/data/suivi/*.yaml) */
  suivi?: string;
  semestre: 1 | 2;
  domaine: string;
  detail?: string;
  coef?: number;
  /** Clé de stockage des boîtes de révision et langage des exercices */
  langage?: 'racket' | 'python' | 'zh' | 'texte';
  description: string;
  horsUE?: boolean;
};

export type Theme = { slug: string; nom: string; description: string };

export type Cours = {
  slug: string;
  /** l1/<matiere> ou hors-cursus/<theme> */
  rubrique: string;
  titre: string;
  resume?: string;
  /** Repère court affiché sur la carte : « Chapitre 2 », « Séance du 5 octobre »… */
  repere?: string;
  /** html : fragment converti dans src/cours ; md : fichier de src/content/cours */
  format: 'html' | 'md';
  /** Script externe à charger avant celui du cours */
  scripts?: string[];
  /** Guide d'un travail noté : indices seulement */
  note?: boolean;
  ordre: number;
};

export const annees = [
  { slug: 'l1', nom: 'Licence 1', periode: '2026-2027', etat: 'en cours', ouverte: true },
  { slug: 'l2', nom: 'Licence 2', periode: '2027-2028', etat: 'à venir', ouverte: false, note: "S'ouvrira en septembre 2027" },
  { slug: 'l3', nom: 'Licence 3', periode: '2028-2029', etat: 'à venir', ouverte: false, note: "Année d'échange visée : Taïwan ou Chine" },
] as const;

export const matieres: Matiere[] = [
  // Semestre 1
  {
    slug: 'programmation-fonctionnelle', nom: 'Programmation fonctionnelle', suivi: 'Programmation fonctionnelle (Racket)',
    semestre: 1, domaine: 'Informatique', detail: 'Racket', langage: 'racket',
    description: "Apprendre à programmer en paradigme fonctionnel : réfléchir au « quoi » avant le « comment ». Langage : Racket.",
  },
  {
    slug: 'methodologie-de-la-programmation', nom: 'Méthodologie de la programmation', suivi: 'Méthodologie de la programmation',
    semestre: 1, domaine: 'Informatique', detail: 'Python, C', langage: 'python',
    description: "Concevoir, écrire, tester et corriger un programme : les bases d'une pratique autonome, en Python puis en C.",
  },
  {
    slug: 'architecture-des-ordinateurs', nom: 'Architecture des ordinateurs', suivi: 'Architecture des ordinateurs',
    semestre: 1, domaine: 'Informatique', langage: 'texte',
    description: "Le codage de l'information, les portes logiques, les circuits combinatoires et séquentiels : comment la machine exécute un programme.",
  },
  {
    slug: 'pratique-des-machines', nom: 'Pratique des machines', suivi: 'Pratique des machines',
    semestre: 1, domaine: 'Informatique', detail: 'Linux', langage: 'texte',
    description: "L'environnement GNU/Linux et la ligne de commande : fichiers, flux, redirections, processus, permissions, scripts.",
  },
  {
    slug: 'gestion-d-identite-en-ligne', nom: "Gestion d'identité en ligne", suivi: "Gestion d'identité en ligne",
    semestre: 1, domaine: 'Informatique', detail: 'Portfolio', langage: 'texte',
    description: "Son image en ligne et une page web personnelle, construite et publiée avec ses propres scripts.",
  },
  {
    slug: 'propedeutique', nom: 'Propédeutique', suivi: 'Propédeutique',
    semestre: 1, domaine: 'Transversal', langage: 'texte',
    description: "Méthodes du travail universitaire.",
  },
  {
    slug: 'fonctions-elementaires', nom: 'Fonctions élémentaires', suivi: 'Fonctions élémentaires',
    semestre: 1, domaine: 'Mathématiques', coef: 4, langage: 'texte',
    description: "Introduction calculatoire à l'analyse : fonctions réelles, trigonométrie, intégrales et nombres complexes.",
  },
  {
    slug: 'suites-numeriques', nom: 'Suites numériques', suivi: 'Suites numériques',
    semestre: 1, domaine: 'Mathématiques', coef: 4, langage: 'texte',
    description: "L'ordre sur ℝ, puis les suites : limites, monotonie, suites extraites et adjacentes, avec leurs démonstrations.",
  },
  {
    slug: 'chinois', nom: 'Chinois', suivi: 'Chinois (EC libre)',
    semestre: 1, domaine: 'Langue', detail: 'EC libre A1.2', langage: 'zh',
    description: "Mandarin niveau A1.2 : caractères, vocabulaire, grammaire, lecture et rédaction.",
  },
  {
    slug: 'remises-a-niveau', nom: 'Remises à niveau en maths',
    semestre: 1, domaine: 'Mathématiques', detail: 'hors UE', langage: 'texte', horsUE: true,
    description: "Les gestes de calcul que tous les cours de maths supposent acquis.",
  },
  // Semestre 2
  { slug: 'programmation-imperative', nom: 'Programmation impérative', suivi: 'Programmation impérative (C)', semestre: 2, domaine: 'Informatique', detail: 'C · coefficient double', langage: 'texte', description: 'La programmation en C : mémoire, pointeurs, compilation.' },
  { slug: 'programmation-logique', nom: 'Programmation logique', suivi: 'Programmation logique (Prolog)', semestre: 2, domaine: 'Informatique', detail: 'Prolog', langage: 'texte', description: 'Programmer avec des faits, des règles et des requêtes, en Prolog.' },
  { slug: 'informatique-fondamentale-1', nom: 'Informatique fondamentale 1', suivi: 'Informatique fondamentale 1', semestre: 2, domaine: 'Informatique', langage: 'texte', description: "Les bases théoriques de l'informatique." },
  { slug: 'bases-de-donnees', nom: 'Bases de données', suivi: 'Bases de données', semestre: 2, domaine: 'Informatique', detail: 'SQL', langage: 'texte', description: 'Modéliser et interroger des données, en SQL.' },
  { slug: 'outils-collaboratifs', nom: 'Outils collaboratifs', suivi: 'Outils collaboratifs (Git)', semestre: 2, domaine: 'Informatique', detail: 'Git', langage: 'texte', description: 'Travailler à plusieurs sur du code, avec Git.' },
  { slug: 'methodologie-des-mathematiques', nom: 'Méthodologie des mathématiques', suivi: 'Méthodologie des mathématiques', semestre: 2, domaine: 'Mathématiques', coef: 2, langage: 'texte', description: 'Rédiger et démontrer avec rigueur.' },
  { slug: 'denombrement-et-probabilites', nom: 'Dénombrement et probabilités', suivi: 'Dénombrement et probabilités', semestre: 2, domaine: 'Mathématiques', coef: 4, langage: 'texte', description: 'Compter, puis mesurer le hasard.' },
  { slug: 'fonctions-de-la-variable-reelle', nom: 'Fonctions de la variable réelle', suivi: 'Fonctions de la variable réelle', semestre: 2, domaine: 'Mathématiques', coef: 4, langage: 'texte', description: "Continuité, dérivabilité et étude de fonctions réelles." },
  { slug: 'anglais', nom: 'Anglais', suivi: 'Anglais', semestre: 2, domaine: 'Langue', detail: 'B2 vers C2', langage: 'texte', description: "Production écrite et orale, en vue de la certification de l'automne 2027." },
];

export const themes: Theme[] = [
  { slug: 'apprendre-a-apprendre', nom: 'Apprendre à apprendre', description: "Comment fonctionne l'apprentissage, et un système de travail fondé sur la recherche." },
  { slug: 'cybersecurite', nom: 'Cybersécurité', description: 'Bandit, réseaux et cryptographie, en partant des bases.' },
  { slug: 'projets', nom: 'Projets personnels', description: "Mes projets de programmation, et ce que chacun m'a appris." },
  { slug: 'outils', nom: 'Outils du développeur', description: "Les outils que j'utilise au quotidien pour coder, versionner et publier." },
  { slug: 'finance', nom: 'Finance', description: "La finance dont a besoin un ingénieur qui vise l'inclusion financière." },
  { slug: 'intelligence-artificielle', nom: 'Intelligence artificielle', description: "Machine learning, LLM et sécurité de l'IA." },
  { slug: 'spiritualite', nom: 'Spiritualité', description: 'Mes lectures et réflexions sur les traditions spirituelles.' },
];

const h = (slug: string, rubrique: string, titre: string, ordre: number, extra: Partial<Cours> = {}): Cours => ({
  slug, rubrique, titre, ordre, format: 'html', ...extra,
});
const HANZI = 'https://cdn.jsdelivr.net/npm/hanzi-writer@3.7.3/dist/hanzi-writer.min.js';

export const cours: Cours[] = [
  // Programmation fonctionnelle
  h('chapitre-1-cours', 'l1/programmation-fonctionnelle', 'Penser et écrire en Racket', 1, { repere: 'Chapitre 1 · cours', resume: 'Variables, fonctions et arité, prédicats, tests, récursivité, encapsulation.' }),
  h('chapitre-1-exercices', 'l1/programmation-fonctionnelle', 'Exercices et DST blanc', 2, { repere: 'Chapitre 1 · exercices', resume: 'Les exercices du chapitre 1 corrigés pas à pas, et un DST blanc.' }),
  h('chapitre-2-cours', 'l1/programmation-fonctionnelle', 'Les listes', 3, { repere: 'Chapitre 2 · cours', resume: 'CM2 : listes, cons, first et rest, gabarit récursif, fonctions en argument.' }),
  h('chapitre-2-guide-td2-tp2', 'l1/programmation-fonctionnelle', 'Guide du TD2 et du TP2', 4, { repere: 'Chapitre 2 · TD et TP', resume: 'Le TD2, la slide 17 du CM2 et le TP2, question par question.' }),
  // Architecture
  h('le-binaire', 'l1/architecture-des-ordinateurs', 'Le binaire', 1, { repere: 'Séances du 21 et du 28 septembre', resume: 'Bits, bases, conversions, nombres négatifs et calculs du processeur.' }),
  h('les-encodages', 'l1/architecture-des-ordinateurs', 'Les encodages', 2, { repere: 'Codage de l’information', resume: 'ASCII, hexadécimal, Base64, et des octets aux grands entiers.' }),
  h('les-portes-logiques', 'l1/architecture-des-ordinateurs', 'Les portes logiques', 3, { repere: 'Séance du 5 octobre', resume: 'Six portes, leurs tables de vérité et les expressions booléennes.' }),
  h('boole-et-karnaugh', 'l1/architecture-des-ordinateurs', 'Boole et Karnaugh', 4, { repere: 'Séance du 12 octobre', resume: "Lois de l'algèbre de Boole, formes canoniques, tableaux de Karnaugh." }),
  h('les-composants-combinatoires', 'l1/architecture-des-ordinateurs', 'Les composants combinatoires', 5, { repere: 'Séance du 19 octobre', resume: 'Multiplexeurs, décodeurs, additionneurs, soustraction et UAL.' }),
  h('la-logique-sequentielle', 'l1/architecture-des-ordinateurs', 'La logique séquentielle', 6, { repere: 'Séance du 2 novembre', resume: 'Verrous, bascules, horloge, registres et compteurs.' }),
  h('devoir-blanc', 'l1/architecture-des-ordinateurs', "Devoir blanc d'architecture", 7, { repere: 'Révision', resume: "Un sujet complet dans les conditions de l'évaluation finale." }),
  // Pratique des machines
  h('jour-1-flux-et-redirections', 'l1/pratique-des-machines', 'Flux et redirections', 1, { repere: 'Jour 1', resume: 'Entrée, sortie et erreur standard, redirections et tubes.' }),
  h('jour-2-hierarchie-et-archives', 'l1/pratique-des-machines', 'Hiérarchie de fichiers et archives', 2, { repere: 'Jour 2', resume: "L'arborescence Linux, tar et la compression." }),
  h('le-shell-de-l-intensif', 'l1/pratique-des-machines', "Le shell de l'intensif, en exercices", 3, { repere: "Révisions de l'intensif", resume: 'Chemins, fichiers, redirections, processus, permissions, scripts et traitement de fichiers.' }),
  // Gestion d'identité en ligne
  h('le-generateur-de-site', 'l1/gestion-d-identite-en-ligne', 'Le générateur de site, ligne par ligne', 1, { repere: 'Portfolio', resume: 'Ce que font buildpage.sh, buildsite.sh et le Makefile, avec des traces réelles.' }),
  // Fonctions élémentaires
  h('geometrie-et-trigonometrie', 'l1/fonctions-elementaires', 'Géométrie et trigonométrie', 1, { repere: 'Remise à niveau', resume: 'Comprendre les notes du premier cours, depuis le tout début.' }),
  h('cercle-trigo-par-coeur', 'l1/fonctions-elementaires', 'Cercle trigo par cœur', 2, { repere: 'Entraînement', resume: 'Placer les angles, retrouver cos, sin et tan, résoudre les équations de base.' }),
  h('outils-de-trigonometrie', 'l1/fonctions-elementaires', 'Outils de trigonométrie', 3, { repere: 'Méthodes', resume: 'Les onze méthodes de tes notes, avec un schéma pour chacune.' }),
  // Suites numériques
  h('la-logique', 'l1/suites-numeriques', 'La logique', 1, { repere: 'Chapitre 0', resume: "L'implication, et tout ce qui est construit dessus." }),
  h('feuille-1-de-logique', 'l1/suites-numeriques', 'Feuille 1 de logique, exercices 1 à 9', 2, { repere: 'Feuille 1', resume: 'Les exercices refaits avec la méthode, pas avec la correction.' }),
  h('feuille-1-de-logique-version-2', 'l1/suites-numeriques', 'Feuille 1 de logique, exercices 1 à 18', 3, { repere: 'Feuille 1, version complète', resume: 'Tables de vérité, quantificateurs, récurrences, tiroirs et absurde.' }),
  h('majorants-et-bornes', 'l1/suites-numeriques', 'Majorants et bornes', 4, { repere: 'Chapitre 1', resume: 'Majorant, maximum, borne supérieure : six mots pour décrire un ensemble de réels.' }),
  // Remises à niveau
  h('le-calcul', 'l1/remises-a-niveau', 'Le calcul', 1, { repere: 'Chapitres 1 à 3', resume: 'Nombres, calcul littéral et équations.' }),
  h('fractions-et-racines', 'l1/remises-a-niveau', 'Fractions et racines', 2, { repere: 'Calcul exact', resume: 'Entiers, fractions et racines carrées dans le même calcul.' }),
  // Chinois
  h('lire-le-top-5', 'l1/chinois', 'Lire le TOP 5', 1, { repere: 'Cours du 24 septembre', resume: 'Le texte du manuel démonté mot par mot, pour le lire seul.', scripts: [HANZI] }),
  h('guilin-et-la-mi-automne', 'l1/chinois', 'Guilin et la mi-automne', 2, { repere: 'Cours du 23 octobre', resume: 'Le texte et l’écoute sur la Mi-Automne et la Fête nationale.', scripts: [HANZI] }),
  h('entrainement-a1-2', 'l1/chinois', 'Entraînement A1.2', 3, { repere: 'Fiche d’entraînement', resume: 'Diagnostic, caractères, vocabulaire, onze points de grammaire, lecture, traduction et rédaction.' }),
  // Anglais (Markdown)
  { slug: 'parcours-b2-vers-c2', rubrique: 'l1/anglais', titre: 'Parcours B2 vers C2', format: 'md', ordre: 1, repere: 'Le plan', resume: 'Le parcours, ses étapes et sa méthode.' },
  { slug: 'diagnostic-de-depart', rubrique: 'l1/anglais', titre: 'Diagnostic de départ', format: 'md', ordre: 2, repere: 'Diagnostic', resume: 'Le test de départ.' },
  { slug: 'bilan-du-diagnostic', rubrique: 'l1/anglais', titre: 'Bilan du diagnostic', format: 'md', ordre: 3, repere: 'Diagnostic', resume: 'Ce que le diagnostic a montré.' },
  { slug: 'l01-les-collocations', rubrique: 'l1/anglais', titre: 'Les collocations', format: 'md', ordre: 4, repere: 'Leçon 1', resume: 'Les mots qui vont ensemble.' },
  { slug: 'l02-le-nettoyage-mecanique', rubrique: 'l1/anglais', titre: 'Le nettoyage mécanique', format: 'md', ordre: 5, repere: 'Leçon 2', resume: 'Relire un texte en trois passes.' },
  { slug: 'journal-d-erreurs', rubrique: 'l1/anglais', titre: "Journal d'erreurs", format: 'md', ordre: 6, repere: 'Suivi', resume: 'Les erreurs récurrentes, et leur correction.' },
  { slug: 'cartes', rubrique: 'l1/anglais', titre: 'Cartes', format: 'md', ordre: 7, repere: 'Révision', resume: 'Les cartes de révision du parcours.' },
  // Hors cursus
  h('a01-la-memoire', 'hors-cursus/apprendre-a-apprendre', 'La mémoire', 1, { repere: 'Module A01', resume: 'Mémoire de travail, à long terme, procédurale : comment une information entre et reste.' }),
  h('a02-l-oubli-la-consolidation-et-le-sommeil', 'hors-cursus/apprendre-a-apprendre', "L'oubli, la consolidation et le sommeil", 2, { repere: 'Module A02', resume: 'Pourquoi on oublie, et ce que le cerveau fait des cours quand on dort.' }),
  h('finance-parcours', 'hors-cursus/finance', "Le parcours vers l'inclusion financière", 1, { repere: 'Parcours', resume: 'De la L1 au master, la finance utile à un ingénieur.' }),
  h('pourcentages-et-interets', 'hors-cursus/finance', 'Pourcentages et intérêts', 2, { repere: 'Module F01', resume: "Ce que rapporte une épargne et ce que coûte un crédit." }),
  h('siaibou-en-onze-traditions', 'hors-cursus/spiritualite', 'Siaibou en onze traditions', 1, { repere: 'Traditions', resume: 'Onze traditions, une seule naissance.' }),
];

/** Liens de rubrique vers un cours rangé ailleurs (ex. Les encodages, aussi en cryptographie). */
export const renvois = [
  { theme: 'cybersecurite', cours: 'les-encodages', rubrique: 'l1/architecture-des-ordinateurs', titre: 'Les encodages', repere: 'Cryptographie · CryptoHack', resume: 'ASCII, hexadécimal, Base64, et des octets aux grands entiers dont RSA a besoin.' },
];

export const matiere = (slug: string) => matieres.find((m) => m.slug === slug);
export const theme = (slug: string) => themes.find((t) => t.slug === slug);
export const coursDe = (rubrique: string) => cours.filter((c) => c.rubrique === rubrique).sort((a, b) => a.ordre - b.ordre);
export const urlCours = (c: Pick<Cours, 'rubrique' | 'slug'>) => `/${c.rubrique}/${c.slug}/`;
