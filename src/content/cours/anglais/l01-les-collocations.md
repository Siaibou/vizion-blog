---
matiere: anglais
slug: l01-les-collocations
---

> **L'idée de la leçon**
> *I did a mistake* se comprend, et pourtant aucun anglophone ne le dit. Il ne manque aucune règle de grammaire : il manque l'**usage**, c'est-à-dire la connaissance des mots qui vont ensemble. Ces associations s'appellent des **collocations** (collocations). Elles expliquent une bonne part de l'écart entre B2 et C1, et elles s'apprennent avec une méthode précise (partie 7).

## 0. Mode d'emploi

- **Séance 1** : parties 1 à 4, puis les exercices A et B.
- **Séance 2** : parties 5 à 7, puis les exercices C, D et E, et les questions de la partie 9.
- **Réfléchis avant de déplier.** Les encadrés « À toi » ont des réponses repliées : écris ta réponse d'abord, sur papier ou dans une note, puis clique sur le titre replié.
- **Les cartes de révision** de cette leçon sont déjà dans [Anglais - Cartes](/l1/anglais/cartes/) : commence à les réviser dès la fin de la séance 2.
- **À m'envoyer** : l'exercice E, selon le protocole d'écrit du parcours ([Anglais - 00 - Parcours B2 vers C2](/l1/anglais/parcours-b2-vers-c2/)).

**Plan**
1. 
2. 
3. 
4. 
5. 
6. 
7. 
8. 
9. 
10. 

## 1. Ça compile, mais ça ne passe pas la revue de code

> **À toi, avant toute explication**
> Pour chaque paire, laquelle dirait un anglophone ? Note aussi **pourquoi** tu le penses : à l'oreille, par logique, par traduction ?
> 1. make a mistake / do a mistake
> 2. heavy rain / strong rain
> 3. make a decision / take a decision
> 4. do research / make research
> 5. a high risk / a tall risk
> 6. fix a bug / repair a bug
> 7. strong coffee / powerful coffee
>
> > [!check]- Réponses
> > 1. **make a mistake**. *Do a mistake* est un calque de « faire une erreur ».
> > 2. **heavy rain**. En anglais, la pluie est « lourde », pas « forte ».
> > 3. **Les deux.** *Make a decision* s'emploie partout ; *take a decision* existe aussi, surtout en anglais britannique. Retiens la leçon de ce piège : une collocation se vérifie, elle ne se devine pas.
> > 4. **do research**, ou *carry out research* et *conduct research*, plus formels. *Make research* ne se dit pas.
> > 5. **a high risk**. On dit aussi *a serious risk* ou *a major risk* ; *a big risk* reste familier.
> > 6. **fix a bug**. *Repair* s'emploie pour un objet physique abîmé : une voiture, un toit, une route.
> > 7. **strong coffee**. Un café « puissant » se comprend, mais la collocation est *strong*, comme dans *strong tea* ou *strong wind*.
> >
> > Si tu as répondu « à l'oreille », c'est bon signe : tu as déjà rencontré ces combinaisons. Si tu as raisonné par logique, remarque que la logique ne t'a pas aidé : rien ne justifie qu'une pluie soit lourde plutôt que forte. C'est tout le sujet de la leçon.

Voici deux morceaux de Python qui affichent exactement la même chose :

```python
# Version 1 : correcte
for i in range(len(fichiers)):
    print(fichiers[i])

# Version 2 : ce qu'écrit un développeur Python expérimenté
for fichier in fichiers:
    print(fichier)
```

Aucune règle de Python n'interdit la version 1, et elle fonctionne. Pourtant, en revue de code (code review), elle serait signalée : elle trahit quelqu'un qui pense dans un autre langage (le C, où l'on parcourt un tableau par ses indices) et qui traduit. Elle n'est pas « pythonique ».

*I did a mistake*, c'est la version 1 : on pense « faire une erreur » en français et on traduit mot à mot. La grammaire est juste (un sujet, un verbe, un complément) et le sens passe, mais le lecteur sent immédiatement la traduction.

Un deuxième exemple, plus radical. En Python, on lève une exception avec `raise` ; en Java et en JavaScript, on la lance avec `throw`. Même concept, verbe différent, et aucune logique ne l'impose : c'est une convention de la communauté. Écris `throw` en Python, et l'interpréteur refuse ton code. Les collocations sont exactement cela : des conventions arbitraires, qu'on ne peut pas déduire, seulement apprendre. Avec une différence qui complique tout : en anglais, un mauvais choix ne provoque aucune erreur de syntaxe, seulement un regard perplexe, donc tu ne le repères pas seul.

Voilà pourquoi les collocations séparent B2 de C1. Au niveau B2, ton anglais compile : on te comprend. Au niveau C1, il passe la revue de code : il sonne naturel. Les examens le notent explicitement : la grille d'évaluation de l'écrit de l'IELTS cite les collocations parmi les critères de lexique des bandes hautes.

## 2. Ce qu'est une collocation

Une **collocation** est une combinaison de mots qui apparaissent ensemble bien plus souvent que le hasard ne le voudrait, au point que les natifs la perçoivent comme *la* façon normale de dire la chose.

Ce n'est pas une expression idiomatique comme *it's raining cats and dogs*, dont le sens ne se devine pas. Le sens de *heavy rain* est transparent : ce qui est figé, ce n'est pas le sens, c'est le choix des mots.

### 2.1 Les structures les plus fréquentes

| Structure | Exemples | Calque ou erreur fréquente |
|---|---|---|
| verbe + nom | make a mistake, pose a threat, draw a conclusion | *do a mistake*, *make a conclusion* |
| adjectif + nom | heavy rain, heavy smoker, high risk | *strong rain*, *big smoker* |
| adverbe + adjectif | highly likely, deeply disappointed, fully aware | *strongly disappointed* |
| verbe + adverbe | work closely with, rely heavily on, strongly recommend | *work narrowly with* (de « étroitement ») |
| nom + nom | data breach, attack surface, password manager | *manager of passwords* |
| verbe + préposition | depend on, focus on, participate in | *depend of*, *participate to* |
| adjectif + préposition | responsible for, interested in, good at | *responsible of*, *interested by*, *good in* |
| nom + préposition | access to, impact on, the reason for | *the reason of* |

La ligne « nom + nom » mérite qu'on s'y arrête : là où le français dit « un gestionnaire **de** mots de passe », l'anglais colle les deux noms, et le nom principal vient en dernier. *A password manager* est un *manager* (de quoi ? de *passwords*). C'est la logique des noms de classes que tu croises dans le code : la classe `PasswordManager` désigne un *manager*, la classe `HttpRequest` une *request* ; le dernier mot dit ce que c'est, ceux d'avant précisent.

### 2.2 Fortes, faibles, et entre les deux

Les collocations ne sont pas toutes aussi figées :
- **fortes** : un seul choix naturel. *Make a mistake*, *heavy smoker*, *draw a conclusion*. Toute autre combinaison sonne faux ;
- **moyennes** : quelques choix possibles, avec des nuances. *Do*, *carry out* ou *conduct research* ; *pose*, *present* ou *represent a threat* ;
- **faibles** : presque tout fonctionne. *A good*, *great*, *brilliant* ou *clever idea*.

Ce sont les fortes et les moyennes qu'il faut apprendre : les faibles se devinent sans risque.

## 3. Pourquoi les francophones se trompent, le calque

Un **calque** (calque, ou loan translation) est une traduction mot à mot d'une expression venue d'une autre langue. Le mécanisme est celui d'un portage naïf de code : traduis un programme Java ligne par ligne en Python, tu obtiens un programme qui tourne, mais qui ressemble à du Java. Chaque langue a sa propre bibliothèque d'expressions toutes faites, et on ne la découvre pas en traduisant.

Le piège est double.
- **Beaucoup de collocations sont identiques** dans les deux langues : *jouer un rôle* et *play a role*, *prendre un risque* et *take a risk*, *prendre une photo* et *take a photo*. Mais *poser une question* devient *ask a question*, et *prendre une décision* devient le plus souvent *make a decision*. Rien ne permet de savoir d'avance lesquelles sont identiques : les erreurs se logent justement dans celles qu'on croit sûres.
- **Le français utilise peu de verbes pour beaucoup de situations** : « faire » couvre ce que l'anglais répartit entre *make*, *do*, *take*, *give*, *pay* et *have* (partie 4).

La solution n'est pas de mieux traduire, mais de ne plus traduire des unités plus petites que le bloc. Un développeur Python expérimenté ne reconstruit pas `with open(chemin) as f:` à partir de règles : il l'a vu cent fois et le tape d'un seul geste. Un natif fait la même chose avec *make a decision*. Ce bloc s'appelle un **bloc lexical** (chunk), et c'est désormais l'unité que tu apprends : jamais un mot seul, toujours le mot avec ce qui l'accompagne.

## 4. Les verbes vides, make, do, take et les autres

Dans *make a decision*, le verbe ne veut presque rien dire : tout le sens est dans le nom (*decision*, donc décider). Ces verbes au sens affaibli s'appellent des **verbes délexicalisés** (delexical verbs). Ce sont les verbes les plus fréquents de l'anglais, et ceux sur lesquels les francophones se trompent le plus.

### 4.1 Make ou do

Il y a des tendances, pas des règles :
- **make** : quand on produit, crée ou décide quelque chose ;
- **do** : quand on accomplit une activité, une tâche, un travail, souvent sans produit visible.

| make | do |
|---|---|
| make a mistake | do research |
| make a decision | do your homework |
| make progress (indénombrable, sans s) | do an exercise |
| make an effort | do damage (to something) |
| make a change | do business (with someone) |
| make a choice | do your best |
| make a difference | do someone a favor |
| make a suggestion | do a course (anglais britannique) |
| make an assumption | do something, nothing, everything |
| make sure (that) | do well, do badly (in an exam) |

La tendance aide à deviner face à une collocation inconnue, mais elle a des exceptions (*make the bed*, *do the dishes*) : apprends chaque bloc tel quel, et garde la tendance comme solution de repli.

### 4.2 Take, have, give, pay, raise

| Verbe | Collocations | Le piège pour un francophone |
|---|---|---|
| take | take a break, take notes, take a risk, take place, take into account, take part in, take responsibility for, take an exam | *take place* veut dire « avoir lieu » ; *take an exam*, « passer un examen » |
| have | have a look, have an impact on, have access to, have a conversation | *an impact on*, pas *in* |
| give | give a presentation, give a talk, give feedback, give an example, give a lecture | « faire une présentation » se dit *give* |
| pay | pay attention to, pay a visit to | « faire attention » se dit *pay attention* |
| raise | raise a question, raise a concern, raise awareness, raise an exception | *raise* veut dire soulever, faire apparaître : c'est aussi le `raise` de Python |

> **Le faux ami qui te concerne directement : pass an exam**
> En anglais, *pass an exam* veut dire **réussir** un examen. « Passer » un examen, au sens de s'y présenter, se dit *take an exam* (ou *sit an exam*, en anglais britannique).
> - *I'm taking the IELTS in November.* : je passe l'IELTS en novembre.
> - *I hope I pass.* : j'espère le réussir.
> - *I'm going to pass the IELTS in November.* : un anglophone comprend « je vais réussir l'IELTS en novembre », une prédiction bien sûre d'elle.

> **À toi (partie 4)**
> 1. Pourquoi *I did a research about LLM security* contient-il des erreurs, mais aucune sur le verbe ?
> 2. Traduis : « Nous devons prendre en compte le coût de l'attaque. » ; « La conférence aura lieu en mars. » ; « Il a fait une présentation sur la modélisation des menaces. »
> 3. Complète avec *make* ou *do*, et dis si tu as appliqué la tendance ou si tu connaissais le bloc : ___ an exception ; ___ a phone call ; ___ a mess ; ___ the laundry.
>
> > [!check]- Réponses
> > 1. *Do research* est correct. Les erreurs sont ailleurs : *research* est indénombrable (pas de *a research* : on dit *some research*, ou *a study*), et l'on fait des recherches *on* ou *into* un sujet, plus naturellement que *about*. Version corrigée : *I did some research on LLM security.*
> > 2. *We need to take the cost of the attack into account* (ou *take into account the cost of the attack*). *The conference will take place in March.* *He gave a presentation on threat modeling.*
> > 3. *Make an exception* : accorder une exception, c'est décider, donc la tendance fonctionne. *Make a phone call* : rien n'est produit, la tendance aurait pu te tromper, c'est un bloc à connaître. *Make a mess* : on produit du désordre. *Do the laundry* : une tâche ménagère, donc *do*.

## 5. Les collocations de ton domaine

La meilleure façon de ranger ces collocations est celle d'un corpus (partie 7.2) : partir d'un nom, puis regrouper les verbes et les adjectifs qui l'accompagnent.

| Nom | Verbes | Adjectifs et noms associés |
|---|---|---|
| vulnerability | discover, identify, exploit, patch, fix, disclose, introduce | critical, known, unpatched, zero-day |
| attack | launch, carry out, detect, prevent, mitigate | targeted, brute-force, large-scale |
| access | gain access to, grant, revoke, restrict | unauthorized, privileged, read-only |
| privileges | escalate, elevate, drop | elevated, administrative ; privilege escalation |
| data | collect, process, encrypt, leak, exfiltrate | sensitive, personal ; a data breach |
| risk, threat | pose (a risk to), assess, reduce, mitigate | high, serious ; a threat actor, a threat model |
| model | train, fine-tune, evaluate, deploy, jailbreak | a large language model ; training data |
| system | monitor, patch, harden, compromise | a compromised system ; system hardening |
| password | hash, store securely, reset, crack | weak, strong ; a password manager |
| code | write, review, refactor, deploy | open a pull request, file a bug report, fix a bug |

Quelques précisions :
- *introduce a vulnerability* : créer une faille sans le vouloir. *This commit introduced a vulnerability.*
- *disclose a vulnerability* : la signaler, à l'éditeur ou publiquement ; la divulgation responsable se dit *responsible disclosure*.
- *mitigate* : réduire la gravité ou l'impact d'un problème, sans forcément le supprimer. *Fix* et *patch*, eux, le suppriment.
- *pose a risk* se construit plus naturellement avec *to* qu'avec *for* : *this flaw poses a serious risk to users*.

## 6. Les collocations universitaires

Celles dont tu auras besoin pour un essai, un rapport ou une lettre de motivation :

| Pour... | Collocations |
|---|---|
| poser un problème | raise an issue, raise a concern, pose a challenge, address an issue |
| mener un travail | carry out research, conduct an experiment, collect data |
| conclure | draw a conclusion, reach a conclusion, come to a conclusion |
| montrer | provide evidence, shed light on, highlight the importance of, draw attention to |
| relier | play a role in, have an impact on, be closely related to, bridge the gap between |
| comprendre | gain insight into, gain a better understanding of |
| exiger | meet the requirements, fulfill the criteria |
| prendre en compte | take into account, take into consideration |
| qualifier | widely used, commonly accepted, significantly improve, strongly suggest |

Une précaution : ces collocations appartiennent au registre écrit et formel. Dans une conversation, *carry out research* sonne guindé ; *do research* ou *look into something* suffisent.

## 7. Comment apprendre une collocation

### 7.1 Le cycle en quatre temps

1. **Repérer** (noticing). En lisant ou en écoutant, remarque les blocs, pas seulement les mots inconnus. Le piège : une collocation est faite de mots que tu connais déjà, donc elle passe inaperçue. Tu connais *pose* et *threat*, tu comprends *pose a threat* sans effort, et tu ne remarques pas que tu n'aurais jamais choisi *pose* toi-même.
2. **Noter en bloc, avec une phrase.** Jamais *vulnerability = vulnérabilité*, toujours *exploit a vulnerability*, avec la phrase où tu l'as rencontrée. Une collocation sans exemple, c'est une fonction sans test : tu ne sais pas vraiment comment elle s'utilise.
3. **Récupérer** (retrieval). Réviser, ce n'est pas relire, c'est se forcer à retrouver : tu vois le français, tu produis l'anglais. C'est ce que font tes cartes, dans ce sens-là.
4. **Réutiliser.** Une collocation que tu n'as jamais écrite n'est pas encore à toi. Place celles de la semaine dans ton texte hebdomadaire.

Le sens « du français vers l'anglais » est voulu : c'est celui de la production. Comprendre *pose a threat*, tu sais déjà faire ; le produire au bon moment, pas encore.

### 7.2 Vérifier seul avec un corpus

Un **corpus** (corpus) est une immense collection de textes réels, qu'on interroge comme une base de données. Un **concordancier** (concordancer) affiche toutes les phrases où apparaît un mot. C'est l'équivalent d'une recherche de code sur GitHub : quand tu ne sais pas comment on appelle une fonction, tu regardes comment des milliers de développeurs l'appellent.

**SkELL** (skell.sketchengine.eu) est un corpus gratuit, sans inscription, conçu pour les apprenants. Il offre trois fonctions :
- **Examples** : des phrases réelles qui contiennent ton mot ou ton expression ;
- **Word sketch** : les collocations d'un mot, rangées par catégorie (les verbes dont il est l'objet, les adjectifs qui le qualifient...). Entre le mot sous sa forme de base ;
- **Similar words** : des mots proches, qui ne sont pas toujours des synonymes.

Pour tester une collocation douteuse, cherche-la dans **Examples** et compare avec ses concurrentes. Une seule règle, mais elle est importante : **lis les phrases, ne compte pas les résultats.** Une recherche sur *make research* renverra quelques phrases comme *we want to make research more accessible*, où *make* veut dire « rendre » : ce sont des faux positifs, qui ne prouvent pas que *make research* existe au sens de « faire des recherches ».

Les **dictionnaires pour apprenants** (Longman, Oxford Learner's, Cambridge) donnent aussi beaucoup d'exemples, et souvent des encadrés de collocations. Le traducteur automatique, lui, ne sert qu'après coup : pour vérifier ce que tu as écrit, jamais pour écrire à ta place.

## 8. Exercices

### A. Repérer les collocations (séance 1)

Lis ce paragraphe et relève toutes les collocations que tu trouves (il y en a au moins dix). Pour chacune, note si tu l'aurais produite toi-même.

> Prompt injection has become one of the most widely discussed threats to applications built on large language models. The attack exploits a simple weakness: the model cannot reliably distinguish between the instructions given by its developers and the data it is asked to process. An attacker can therefore hide instructions in a web page or an email and, if the application processes that content, gain control over the model's behavior. Security researchers have carried out a large number of experiments on this problem, and most of them have drawn the same conclusion: there is no complete fix yet. Developers can, however, significantly reduce the risk by restricting the actions the model is allowed to take and by keeping a human in the loop for sensitive operations.

> **Réponses**
> - *widely discussed*
> - *threats to* : une menace « pour » quelque chose se construit avec *to*
> - *built on* : une application construite sur une technologie
> - *exploits a weakness*
> - *reliably distinguish between*
> - *hide instructions*
> - *gain control over*
> - *carried out experiments*
> - *a large number of*
> - *drawn the same conclusion*
> - *a complete fix*
> - *significantly reduce the risk*
> - *take actions*, dans *the actions the model is allowed to take*
> - *keep a human in the loop* : garder un humain dans la boucle, une expression très courante en IA
> - *sensitive operations*
>
> Si tu en as trouvé moins de dix, c'est normal : c'est toute la difficulté du repérage. Relis le texte en ne regardant que les verbes, puis ce qui les suit.

### B. Choisir le verbe (séance 1)

Complète avec *make*, *do*, *take*, *have*, *give*, *pay*, *pass* ou *raise*, au temps qui convient.

1. Before we ___ a decision, let's ___ a look at the logs.
2. She ___ a presentation on threat modeling at the conference last week.
3. I'm ___ the IELTS in November, and I really hope I ___ it.
4. You should ___ attention to the warnings in the documentation.
5. The new feature ___ serious privacy concerns when it was announced.
6. We ___ a lot of progress on the project this week.
7. Could you ___ me a favor and review my pull request?
8. In Python, the function ___ a `ValueError` when the input is invalid.
9. The workshop will ___ place in room 204.
10. The attack ___ considerable damage to the company's reputation.

> **Réponses**
> 1. *make* ; *take* ou *have* (*take a look* et *have a look* sont tous deux naturels).
> 2. *gave*.
> 3. *taking* ; *pass*. Si tu as écrit *passing* dans le premier trou, relis l'encadré de la partie 4.2.
> 4. *pay*.
> 5. *raised*.
> 6. *made* (*make progress*, indénombrable : jamais *progresses*). *Have made* est possible aussi, si la semaine n'est pas finie.
> 7. *do*.
> 8. *raises*.
> 9. *take* (*take place*, avoir lieu).
> 10. *did* (*do damage* ; *caused* serait juste aussi).

### C. Corriger les calques (séance 2)

Chaque phrase contient au moins une erreur. Corrige-la et nomme la cause : verbe, préposition, faux ami, indénombrable, adjectif.

1. I did a lot of mistakes in my last essay.
2. We must take in account the cost of the attack.
3. This vulnerability makes a big risk for the users.
4. I have made a research about LLM security.
5. The model was learned on a big dataset.
6. He realized a pentest of our lab network.
7. Last year, I assisted to a conference about AI safety.
8. It depends of the configuration.
9. You must make attention to the logs.
10. I'm interested by machine learning and I'm good in math.

> **Réponses**
> 1. *I made a lot of mistakes* : *make a mistake* (verbe).
> 2. *We must take into account the cost of the attack* : *into*, pas *in* (préposition).
> 3. *This vulnerability poses a serious risk to users* : *pose a risk to* (verbe, préposition). *The users* désignerait des utilisateurs précis, déjà mentionnés : les articles seront le sujet de la leçon 3.
> 4. *I have done some research on LLM security* : *do research*, *research* indénombrable, *research on* (verbe, indénombrable, préposition).
> 5. *The model was trained on a large dataset* : on entraîne (*train*) un modèle, c'est le modèle qui apprend (*learn*) ; *large dataset* est la collocation standard (verbe, adjectif).
> 6. *He carried out* (ou *conducted*) *a pentest of our lab network* : *realize* veut dire « se rendre compte », pas « réaliser » au sens de « mener » (faux ami).
> 7. *Last year, I attended a conference on AI safety* : *assist* veut dire « aider » ; « assister à » se dit *attend* (faux ami). *A conference on* est plus naturel que *about*.
> 8. *It depends on the configuration* (préposition).
> 9. *You must pay attention to the logs* (verbe).
> 10. *I'm interested in machine learning and I'm good at math* (prépositions). *Math* est américain, *maths* britannique.

### D. Interroger le corpus (séance 2, 15 minutes)

Sur SkELL :
1. Dans **Word sketch**, tape *vulnerability*. Note les cinq verbes les plus fréquents dont ce nom est l'objet. Lesquels figurent déjà dans la partie 5 ? Lesquels sont nouveaux ?
2. Toujours dans **Word sketch**, tape *risk*. Relève les adjectifs qui le qualifient, et classe-en trois du plus faible au plus fort.
3. Dans **Examples**, compare *do research*, *conduct research* et *make research*. Que remarques-tu dans les phrases qui contiennent *make research* ?

> **Ce que tu devrais trouver**
> 1. Les résultats exacts dépendent du corpus, mais des verbes comme *exploit*, *patch*, *fix*, *discover* ou *identify* devraient figurer parmi les premiers. Ajoute à tes cartes ceux qui sont nouveaux pour toi, avec une phrase d'exemple trouvée dans SkELL.
> 2. Tu devrais trouver des adjectifs comme *low*, *high*, *potential*, *significant* ou *serious*. Un classement possible : *potential* (un risque possible), *significant* (un risque important), *serious* (un risque grave).
> 3. Les phrases avec *make research* sont presque toutes des faux positifs (*make research easier*, *make research possible*), où *make* veut dire « rendre ». Ne compte jamais les résultats d'un corpus sans lire les phrases, de la même façon que tu ne déclares jamais un programme correct sans lire la sortie de ses tests.

### E. Produire (séance 2, à m'envoyer)

En 120 à 150 mots, explique à un étudiant de L1 ce qu'est l'injection de prompt et pourquoi elle est difficile à empêcher. Utilise au moins six collocations de cette leçon, et surligne-les (`==comme ceci==`) pour que je les repère.

1. Écris d'abord sans aucune aide.
2. Vérifie ensuite dans SkELL les collocations dont tu n'es pas sûr.
3. Envoie-moi le texte avec le modèle du parcours, en précisant ce que tu as vérifié.

Ne reprends pas le paragraphe de l'exercice A : reformule avec tes mots, c'est tout l'exercice.

## 9. Vérifie ta compréhension

> **À toi, sans relire la leçon**
> 1. Explique avec tes mots la différence entre une erreur de grammaire et une erreur de collocation, avec l'exemple de `raise` et `throw`.
> 2. Pourquoi est-il plus utile d'apprendre *exploit a vulnerability* que *vulnerability = vulnérabilité* ?
> 3. Un camarade écrit : *I will pass the TOEFL in March.* Que comprend un anglophone ? Comment corriger ?
> 4. Comment vérifier seul qu'une collocation existe, et quel piège éviter en lisant les résultats ?
> 5. Dans quel sens réviser tes cartes, et pourquoi ?
>
> > [!check]- Réponses
> > 1. Une erreur de grammaire viole une règle de la langue, comme une erreur de syntaxe. Une erreur de collocation respecte toutes les règles mais viole l'usage, comme du code qui tourne sans être idiomatique. `raise` et `throw` désignent le même concept : seul l'usage de chaque communauté fixe le verbe. En anglais, c'est pareil pour *make* et *do*.
> > 2. Le mot seul te permet de comprendre, pas de produire : tu sauras lire *vulnerability*, mais pas choisir son verbe. Le bloc te donne directement la combinaison naturelle, prête à l'emploi, comme un extrait de code.
> > 3. « Je vais réussir le TOEFL en mars. » Pour dire « passer », il faut *take* : *I'm taking the TOEFL in March.*
> > 4. En cherchant l'expression dans un corpus comme SkELL, ou dans les exemples d'un dictionnaire pour apprenants. Le piège, ce sont les faux positifs, comme *make research easier*, où le mot n'a pas le sens que tu cherches : il faut lire les phrases, pas compter les résultats.
> > 5. Du français vers l'anglais, parce que c'est le sens de la production. Comprendre l'anglais, tu sais déjà faire ; retrouver le bon bloc au moment de parler ou d'écrire, c'est ce qui te manque.

## 10. Ce que je retiens

- Une phrase peut être grammaticalement juste et sonner faux : ce qui lui manque alors, c'est la bonne collocation.
- Les collocations sont des conventions arbitraires, comme `raise` en Python et `throw` en Java : elles s'apprennent, elles ne se déduisent pas.
- Le « faire » français se répartit en anglais entre *make*, *do*, *take*, *give*, *pay* et *have* ; *make* tend vers ce qu'on produit ou décide, *do* vers les activités.
- *Take an exam*, c'est le passer ; *pass an exam*, c'est le réussir.
- La méthode : repérer, noter en bloc avec une phrase, récupérer en partant du français, réutiliser dans la semaine.
- Pour vérifier : SkELL et les dictionnaires pour apprenants, en lisant les phrases.

**Ensuite** : envoie-moi l'exercice E, relu avec la méthode en trois passes de la [Anglais - L02 - Le nettoyage mécanique](/l1/anglais/l02-le-nettoyage-mecanique/), puis passe à la leçon 3, sur la phrase anglaise.
