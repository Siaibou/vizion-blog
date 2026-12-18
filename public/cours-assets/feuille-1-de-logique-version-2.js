(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function vf(b){ return b ? 'V' : 'F'; }

/* ---------- Lecture des formules : texte -> arbre ---------- */
function tokenize(s){
  var toks = [], i = 0, c;
  while (i < s.length){
    c = s.charAt(i);
    if (/\s/.test(c)) { i++; continue; }
    if (c === '⇔') toks.push({t:'EQ'});
    else if (c === '⇒') toks.push({t:'IMP'});
    else if (c === '¬') toks.push({t:'NOT'});
    else if (c === '∧') toks.push({t:'AND'});
    else if (c === '∨') toks.push({t:'OR'});
    else if (c === '(' || c === ')') toks.push({t:c});
    else if (/[A-Z]/.test(c)) toks.push({t:'VAR', n:c});
    else throw new Error('Symbole inconnu « ' + c + ' » dans ' + s);
    i++;
  }
  return toks;
}
function parse(s){
  var toks = tokenize(s), k = 0;
  function at(t){ return k < toks.length && toks[k].t === t; }
  function pEq(){ var a = pImp(); while (at('EQ')){ k++; a = {t:'eq', a:a, b:pImp()}; } return a; }
  function pImp(){ var a = pOr(); if (at('IMP')){ k++; return {t:'imp', a:a, b:pImp()}; } return a; }
  function pOr(){ var a = pAnd(); while (at('OR')){ k++; a = {t:'or', a:a, b:pAnd()}; } return a; }
  function pAnd(){ var a = pNot(); while (at('AND')){ k++; a = {t:'and', a:a, b:pNot()}; } return a; }
  function pNot(){ if (at('NOT')){ k++; return {t:'not', a:pNot()}; } return pAtom(); }
  function pAtom(){
    if (at('VAR')) return {t:'var', n:toks[k++].n};
    if (at('(')){ k++; var e = pEq(); if (!at(')')) throw new Error('Parenthèse non fermée dans ' + s); k++; return e; }
    throw new Error('Formule mal formée : ' + s);
  }
  var r = pEq();
  if (k < toks.length) throw new Error('Symbole en trop dans ' + s);
  return r;
}
var OPS = {and:'∧', or:'∨', imp:'⇒', eq:'⇔'};
function str(n, top){
  if (n.t === 'var') return n.n;
  if (n.t === 'not') return '¬' + ((n.a.t === 'var' || n.a.t === 'not') ? str(n.a, false) : '(' + str(n.a, true) + ')');
  var x = str(n.a, false) + ' ' + OPS[n.t] + ' ' + str(n.b, false);
  return top ? x : '(' + x + ')';
}
function ev(n, e){
  switch (n.t){
    case 'var': return e[n.n];
    case 'not': return !ev(n.a, e);
    case 'and': return ev(n.a, e) && ev(n.b, e);
    case 'or':  return ev(n.a, e) || ev(n.b, e);
    case 'imp': return !ev(n.a, e) || ev(n.b, e);
    case 'eq':  return ev(n.a, e) === ev(n.b, e);
  }
}
function vars(n, acc){ if (n.t === 'var'){ if (acc.indexOf(n.n) < 0) acc.push(n.n); } else { vars(n.a, acc); if (n.b) vars(n.b, acc); } return acc; }
function subs(n, acc, seen){
  if (n.t === 'var') return acc;
  subs(n.a, acc, seen); if (n.b) subs(n.b, acc, seen);
  var key = str(n, true);
  if (!seen[key]){ seen[key] = 1; acc.push(n); }
  return acc;
}
window.__logique = {parse:parse, str:str, ev:ev, vars:vars};

/* ---------- Questions guidées (mini-quiz) ---------- */
function advance(mq){
  var sq = mq.parentElement;
  if (!sq || !sq.classList.contains('seq')) return;
  var nx = mq.nextElementSibling;
  while (nx && !(nx.classList.contains('mq') || nx.classList.contains('seq-end'))) nx = nx.nextElementSibling;
  if (nx && nx.hidden) nx.hidden = false;
}
each(document.querySelectorAll('.mq'), function(mq){
  var a = +mq.getAttribute('data-a'), fb = mq.querySelector('.mq-fb'), ok = mq.querySelector('.mq-ok');
  if (ok) ok.hidden = true;
  each(mq.querySelectorAll('.mq-c button'), function(b, i){
    b.addEventListener('click', function(){
      if (i === a){
        b.classList.add('good');
        if (fb) fb.textContent = '';
        if (ok) ok.hidden = false;
        advance(mq);
      } else {
        b.classList.add('bad');
        if (fb) fb.textContent = b.getAttribute('data-fb') || 'Pas tout à fait. Relis la règle juste au-dessus, et réessaie.';
      }
    });
  });
});
each(document.querySelectorAll('.seq'), function(sq){
  var items = [];
  each(sq.children, function(ch){ if (ch.classList.contains('mq') || ch.classList.contains('seq-end')) items.push(ch); });
  for (var i = 1; i < items.length; i++) items[i].hidden = true;
});

/* ---------- Simulateur de scénarios ---------- */
(function(){
  var sP = $('sP'), sQ = $('sQ'), sR = $('sR');
  if (!sP) return;
  var SIM = [
    {f:'P ⇒ Q', k:'Si tu travailles, alors tu comprends.'},
    {f:'¬(P ⇒ Q)', k:'Il est faux que « si tu travailles, tu comprends ».', tag:'ex. 1'},
    {f:'P ∨ ¬Q', k:'Tu travailles, ou tu ne comprends pas.', tag:'ex. 1'},
    {f:'(P ⇒ Q) ∨ (¬R ∧ P)', k:'Ou bien « si tu travailles, tu comprends », ou bien « tu ne réussis pas et tu travailles ».', tag:'ex. 2'},
    {f:'P ⇒ (Q ⇒ R)', k:'Si tu travailles, alors : si tu comprends, tu réussis.', tag:'ex. 3.1, A'},
    {f:'(P ∧ Q) ⇒ R', k:'Si tu travailles et que tu comprends, alors tu réussis.', tag:'ex. 3.1, B'},
    {f:'(P ∨ Q) ⇒ R', k:'Si tu travailles ou si tu comprends, alors tu réussis.', tag:'ex. 3.2, A'},
    {f:'(P ⇒ R) ∧ (Q ⇒ R)', k:'Si tu travailles, tu réussis ; et si tu comprends, tu réussis.', tag:'ex. 3.2, B'},
    {f:'P ⇒ (Q ⇒ (P ∧ Q))', k:'Si tu travailles, alors : si tu comprends, alors tu travailles et tu comprends.', tag:'ex. 4'}
  ];
  var CMP = [
    {lab:'Exercice 1 : ¬(P ⇒ Q) et P ∨ ¬Q', i:1, j:2},
    {lab:'Exercice 3.1 : A et B', i:4, j:5},
    {lab:'Exercice 3.2 : A et B', i:6, j:7}
  ];
  var asts = SIM.map(function(s){ return parse(s.f); });
  function get(b){ return b.getAttribute('aria-pressed') === 'true'; }
  function setB(b, v){ b.setAttribute('aria-pressed', v ? 'true' : 'false'); b.querySelector('.val').textContent = v ? 'VRAI' : 'FAUX'; }
  function upd(){
    var e = {P:get(sP), Q:get(sQ), R:get(sR)};
    var r3 = (e.P ? 0 : 4) + (e.Q ? 0 : 2) + (e.R ? 0 : 1) + 1, r2 = (e.P ? 0 : 2) + (e.Q ? 0 : 1) + 1;
    $('sLine').innerHTML = '<b>Scénario :</b> ' + (e.P ? 'tu travailles' : 'tu ne travailles pas') + ', ' + (e.Q ? 'tu comprends' : 'tu ne comprends pas') + ', ' + (e.R ? 'tu réussis' : 'tu ne réussis pas') + '. C\'est la ligne ' + r3 + ' d\'une table à trois lettres (et la ligne ' + r2 + ' d\'une table à deux lettres, P et Q).';
    var vals = asts.map(function(a){ return ev(a, e); });
    $('sList').innerHTML = SIM.map(function(s, i){
      return '<div class="sim-row"><span class="chip ' + (vals[i] ? 'v' : 'f') + '">' + vf(vals[i]) + '</span><div><div class="fm">' + esc(s.f) + (s.tag ? '<span class="tag">' + s.tag + '</span>' : '') + '</div><div class="kt">' + esc(s.k) + '</div></div></div>';
    }).join('');
    $('sCmp').innerHTML = '<p class="lbl">Les deux phrases sont-elles d\'accord dans ce scénario ?</p>' + CMP.map(function(c){
      var same = vals[c.i] === vals[c.j];
      return '<div class="cmp-row"><span>' + esc(c.lab) + '</span><span class="pill ' + (same ? 'v' : 'f') + '">' + (same ? 'd\'accord' : 'pas d\'accord') + '</span></div>';
    }).join('');
  }
  [sP, sQ, sR].forEach(function(b){ b.addEventListener('click', function(){ setB(b, !get(b)); upd(); }); });
  function step(d){
    var r = (get(sP) ? 0 : 4) + (get(sQ) ? 0 : 2) + (get(sR) ? 0 : 1);
    r = (r + d + 8) % 8;
    setB(sP, !(r & 4)); setB(sQ, !(r & 2)); setB(sR, !(r & 1));
    upd();
  }
  $('sPrev').addEventListener('click', function(){ step(-1); });
  $('sNext').addEventListener('click', function(){ step(1); });
  upd();
})();

/* ---------- Tables de vérité à remplir ---------- */
var RULES = {
  not:'Le « non » inverse la valeur.',
  and:'Un « et » est vrai seulement si ses deux côtés sont vrais.',
  or:'Un « ou » est faux seulement si ses deux côtés sont faux.',
  imp:'Une implication est fausse seulement dans le cas V ⇒ F.',
  eq:'Un « équivaut » est vrai quand ses deux côtés ont la même valeur.'
};
var NAMES = {not:'un « non »', and:'un « et »', or:'un « ou »', imp:'une implication', eq:'une équivalence'};
var TT = {
  ex1:{f:['¬(P ⇒ Q)', 'P ∨ ¬Q'], fill:false,
    q:{t:'Les deux colonnes encadrées, ¬(P ⇒ Q) et P ∨ ¬Q, sont-elles identiques ?', c:['Oui', 'Non'], a:1,
       ok:'Exact : elles diffèrent aux lignes 1 et 4. Les deux formules ne disent donc pas la même chose. Lis maintenant le but caché de l\'exercice, juste en dessous.',
       ko:'Compare-les ligne par ligne, en commençant par la ligne 1.'}},
  ex2:{f:['(P ⇒ Q) ∨ (¬R ∧ P)'], fill:true,
    q:{t:'Sur quelle ligne la formule est-elle fausse ?', c:['Ligne 2', 'Ligne 3', 'Ligne 4', 'Ligne 6'], a:1,
       ok:'Ligne 3 : P = V, Q = F, R = V. Avec le kit : tu travailles, tu ne comprends pas, et tu réussis. C\'est le seul scénario qui rend la phrase fausse. En section 6.3, tu verras comment trouver cette ligne sans remplir la table.',
       ko:'Regarde la dernière colonne, et cherche le F.'}},
  ex31:{f:['P ⇒ (Q ⇒ R)', '(P ∧ Q) ⇒ R'], fill:false,
    q:{t:'Les deux colonnes encadrées, celle de A et celle de B, sont-elles identiques ?', c:['Oui', 'Non'], a:0,
       ok:'Oui : A et B ont la même valeur dans les 8 scénarios. C\'est la définition de « A équivaut à B » : l\'exercice est démontré. Remarque qu\'elles ne sont fausses qu\'une seule fois, à la ligne 2 : tu travailles, tu comprends, et tu ne réussis pas.',
       ko:'Compare ligne par ligne, sur les 8 lignes.'}},
  ex32:{f:['(P ∨ Q) ⇒ R', '(P ⇒ R) ∧ (Q ⇒ R)'], fill:false,
    q:{t:'Les deux colonnes encadrées sont-elles identiques ?', c:['Oui', 'Non'], a:0,
       ok:'Oui, donc les deux formules sont équivalentes. Elles sont fausses exactement aux lignes 2, 4 et 6 : chaque fois que tu travailles ou que tu comprends, sans réussir.',
       ko:'Compare ligne par ligne, sur les 8 lignes.'}},
  ex4:{f:['P ⇒ (Q ⇒ (P ∧ Q))'], fill:false,
    q:{t:'La dernière colonne contient-elle un F ?', c:['Oui', 'Non'], a:1,
       ok:'Non : que des V. La formule est vraie dans les 4 scénarios, c\'est une tautologie. Remarque la ligne 3 : la colonne du milieu, Q ⇒ (P ∧ Q), vaut F, mais la formule entière vaut V, parce que P est fausse. Une colonne intermédiaire peut contenir des F : seule la dernière compte.',
       ko:'Regarde seulement la dernière colonne, celle de la formule entière.'}}
};

function initTable(root){
  var cfg = TT[root.getAttribute('data-tt')];
  var asts = cfg.f.map(parse);
  var letters = []; asts.forEach(function(a){ vars(a, letters); }); letters.sort();
  var n = letters.length, R = 1 << n, r, ci;
  var finals = asts.map(function(a){ return str(a, true); });
  var cols = letters.map(function(L){ return {label:L, ast:{t:'var', n:L}, letter:true}; });
  var seen = {}, list = [];
  asts.forEach(function(a){ subs(a, list, seen); });
  list.forEach(function(node){ var lab = str(node, true); cols.push({label:lab, ast:node, fin:finals.indexOf(lab) >= 0}); });
  var envs = [];
  for (r = 0; r < R; r++){ var e = {}; letters.forEach(function(L, j){ e[L] = !((r >> (n - 1 - j)) & 1); }); envs.push(e); }
  var truth = cols.map(function(c){ return envs.map(function(e){ return ev(c.ast, e); }); });
  var editable = cols.map(function(c){ return !(c.letter && !cfg.fill); });
  var user = cols.map(function(c, i){ return envs.map(function(e, j){ return editable[i] ? null : truth[i][j]; }); });
  var hintLv = {};

  var h = '<div class="tw tt-wrap"><table class="tt"><thead><tr><th scope="col" class="rn">ligne</th>';
  cols.forEach(function(c, i){ h += '<th scope="col" class="' + (c.fin ? 'fin' : '') + (i === n ? ' sep' : '') + '">' + esc(c.label) + '</th>'; });
  h += '</tr></thead><tbody>';
  for (r = 0; r < R; r++){
    h += '<tr><td class="rn">' + (r + 1) + '</td>';
    for (ci = 0; ci < cols.length; ci++){
      var cls = (cols[ci].fin ? 'fin' : '') + (ci === n ? ' sep' : '');
      if (!editable[ci]) h += '<td class="lock ' + cls + ' ' + (truth[ci][r] ? 'v' : 'f') + '">' + vf(truth[ci][r]) + '</td>';
      else h += '<td class="' + cls + '"><button type="button" class="cell e" data-c="' + ci + '" data-r="' + r + '" aria-label="Ligne ' + (r + 1) + ', colonne ' + esc(cols[ci].label) + ' : vide"></button></td>';
    }
    h += '</tr>';
  }
  h += '</tbody></table></div>';
  h += '<div class="tt-ctrl"><button type="button" class="btn" data-act="check">Vérifier</button><button type="button" class="btn ghost" data-act="hint">Un indice</button><button type="button" class="btn ghost" data-act="show">Voir la correction</button><button type="button" class="btn ghost" data-act="reset">Effacer</button></div>';
  h += '<div class="tt-fb" aria-live="polite"></div>';
  if (cfg.q){
    h += '<div class="tt-q" hidden><p class="mq-q">' + cfg.q.t + '</p><div class="mq-c">' + cfg.q.c.map(function(x, i){ return '<button type="button" data-i="' + i + '">' + x + '</button>'; }).join('') + '</div><div class="tt-qfb" aria-live="polite"></div></div>';
  }
  root.innerHTML = h;
  var wrapEl = root.querySelector('.tt-wrap'), swipe = document.createElement('p');
  swipe.className = 'note tt-swipe'; swipe.textContent = 'La table est plus large que l\'écran : fais-la glisser vers la gauche pour voir toutes les colonnes.';
  wrapEl.parentNode.insertBefore(swipe, wrapEl);
  function fitNote(){ swipe.hidden = !(wrapEl.scrollWidth > wrapEl.clientWidth + 2); }
  fitNote(); window.addEventListener('resize', fitNote);

  var cells = root.querySelectorAll('.cell'), fb = root.querySelector('.tt-fb'), qbox = root.querySelector('.tt-q');
  function cellAt(c, r){ return root.querySelector('.cell[data-c="' + c + '"][data-r="' + r + '"]'); }
  function pos(btn){ return [+btn.getAttribute('data-c'), +btn.getAttribute('data-r')]; }
  function paint(btn){
    var p = pos(btn), v = user[p[0]][p[1]];
    btn.textContent = v === null ? '' : vf(v);
    btn.classList.remove('v', 'f', 'e', 'ok', 'ko');
    btn.classList.add(v === null ? 'e' : (v ? 'v' : 'f'));
    btn.setAttribute('aria-label', 'Ligne ' + (p[1] + 1) + ', colonne ' + cols[p[0]].label + ' : ' + (v === null ? 'vide' : (v ? 'vrai' : 'faux')));
  }
  function setVal(btn, v){ var p = pos(btn); user[p[0]][p[1]] = v; btn.classList.remove('shown', 'target'); paint(btn); }
  function move(btn, dc, dr){ var p = pos(btn), t = cellAt(p[0] + dc, p[1] + dr); if (t) t.focus(); }
  each(cells, function(btn){
    btn.addEventListener('click', function(){ var p = pos(btn), v = user[p[0]][p[1]]; setVal(btn, v === null ? true : (v === true ? false : null)); });
    btn.addEventListener('keydown', function(ev_){
      var k = ev_.key;
      if (k === 'v' || k === 'V'){ setVal(btn, true); move(btn, 0, 1); ev_.preventDefault(); }
      else if (k === 'f' || k === 'F'){ setVal(btn, false); move(btn, 0, 1); ev_.preventDefault(); }
      else if (k === 'Backspace' || k === 'Delete'){ setVal(btn, null); ev_.preventDefault(); }
      else if (k === 'ArrowDown'){ move(btn, 0, 1); ev_.preventDefault(); }
      else if (k === 'ArrowUp'){ move(btn, 0, -1); ev_.preventDefault(); }
      else if (k === 'ArrowRight'){ move(btn, 1, 0); ev_.preventDefault(); }
      else if (k === 'ArrowLeft'){ move(btn, -1, 0); ev_.preventDefault(); }
    });
  });
  function say(html, kind){ fb.innerHTML = '<div class="fbk ' + kind + '">' + html + '</div>'; }
  function firstBad(onlyWrong){
    for (var c = 0; c < cols.length; c++){
      if (!editable[c]) continue;
      for (var r = 0; r < R; r++){
        var v = user[c][r];
        if (onlyWrong ? (v !== null && v !== truth[c][r]) : (v !== truth[c][r])) return [c, r];
      }
    }
    return null;
  }
  function explain(c, r, level){
    var col = cols[c], node = col.ast, where = 'ligne ' + (r + 1) + ', colonne <b class="mr">' + esc(col.label) + '</b>';
    if (col.letter){
      var j = letters.indexOf(col.label), block = 1 << (n - 1 - j);
      var pat = block === 1 ? 'elle alterne V, F, V, F…' : 'elle se remplit par blocs de ' + block + ' : ' + block + ' V, puis ' + block + ' F, et on recommence';
      if (level === 0) return 'Case à regarder : ' + where + '. C\'est une colonne de lettre, ' + pat + '.';
      return 'Case à regarder : ' + where + '. ' + pat.charAt(0).toUpperCase() + pat.slice(1) + '. Sur la ligne ' + (r + 1) + ', ' + col.label + ' vaut donc <b>' + vf(truth[c][r]) + '</b>.';
    }
    var ps = node.t === 'not' ? [node.a] : [node.a, node.b];
    var pl = ps.map(function(p){ return '<b class="mr">' + esc(str(p, true)) + '</b>'; });
    var pv = ps.map(function(p){ return vf(ev(p, envs[r])); });
    if (level === 0){
      return 'Case à regarder : ' + where + '. C\'est ' + NAMES[node.t] + ', calculé à partir ' + (pl.length === 1 ? 'de la colonne ' + pl[0] : 'des colonnes ' + pl[0] + ' et ' + pl[1]) + '. Regarde leurs valeurs sur la ligne ' + (r + 1) + '.';
    }
    var s = 'Case à regarder : ' + where + '. Sur cette ligne, ' + (pl.length === 1 ? pl[0] + ' vaut ' + pv[0] : pl[0] + ' vaut ' + pv[0] + ' et ' + pl[1] + ' vaut ' + pv[1]) + '. ' + RULES[node.t];
    if (level >= 2) s += ' Donc cette case vaut <b>' + vf(truth[c][r]) + '</b>.';
    return s;
  }
  function revealQ(){ if (qbox) qbox.hidden = false; }
  function check(){
    var empty = 0, wrong = 0;
    each(cells, function(btn){
      var p = pos(btn), v = user[p[0]][p[1]];
      btn.classList.remove('ok', 'ko', 'target');
      if (v === null){ empty++; return; }
      if (v === truth[p[0]][p[1]]) btn.classList.add('ok'); else { btn.classList.add('ko'); wrong++; }
    });
    if (!empty && !wrong){
      say('<p><b>Tout est juste.</b> Recopie cette table sur ta feuille, puis réponds à la question ci-dessous.</p>', 'good');
      revealQ();
      return;
    }
    var parts = [];
    if (wrong) parts.push(wrong + (wrong > 1 ? ' cases fausses, en rouge' : ' case fausse, en rouge'));
    if (empty) parts.push(empty + (empty > 1 ? ' cases vides' : ' case vide'));
    var html = '<p><b>' + parts.join(', ') + '.</b></p>';
    if (wrong){ var p = firstBad(true); html += '<p>Première erreur. ' + explain(p[0], p[1], 1) + '</p>'; }
    else html += '<p>Aucune erreur pour l\'instant. Continue, colonne par colonne.</p>';
    say(html, wrong ? 'bad' : 'info');
  }
  function hint(){
    var p = firstBad(false);
    if (!p){ check(); return; }
    var key = p[0] + ',' + p[1], lv = hintLv[key] || 0, btn = cellAt(p[0], p[1]);
    each(cells, function(b){ b.classList.remove('target'); });
    var pre = user[p[0]][p[1]] !== null ? '<b>Cette case est fausse.</b> ' : '';
    if (lv >= 2){ user[p[0]][p[1]] = truth[p[0]][p[1]]; paint(btn); btn.classList.add('shown'); }
    else btn.classList.add('target');
    say('<p>' + pre + explain(p[0], p[1], Math.min(lv, 2)) + '</p>' + (lv < 2 ? '<p class="note">Clique encore sur « Un indice » pour un coup de pouce plus précis sur la même case.</p>' : '<p class="note">La case est remplie, entourée en orange. Clique sur « Un indice » pour passer à la suivante.</p>'), 'info');
    hintLv[key] = lv + 1;
    btn.focus();
  }
  function showAll(){
    each(cells, function(btn){
      var p = pos(btn);
      btn.classList.remove('target');
      if (user[p[0]][p[1]] !== truth[p[0]][p[1]]){ user[p[0]][p[1]] = truth[p[0]][p[1]]; paint(btn); btn.classList.add('shown'); }
      else { paint(btn); btn.classList.add('ok'); }
    });
    say('<p>Voici la correction. Les cases entourées en orange sont celles qui manquaient ou qui étaient fausses. Recopie la table sur ta feuille, puis clique sur « Effacer » et refais-la sans regarder.</p>', 'info');
    revealQ();
  }
  function reset(){
    each(cells, function(btn){ var p = pos(btn); user[p[0]][p[1]] = null; btn.classList.remove('shown', 'target'); paint(btn); });
    hintLv = {}; fb.innerHTML = '';
    if (qbox){ qbox.hidden = true; qbox.querySelector('.tt-qfb').innerHTML = ''; each(qbox.querySelectorAll('button'), function(b){ b.classList.remove('good', 'bad'); }); }
  }
  root.querySelector('[data-act="check"]').addEventListener('click', check);
  root.querySelector('[data-act="hint"]').addEventListener('click', hint);
  root.querySelector('[data-act="show"]').addEventListener('click', showAll);
  root.querySelector('[data-act="reset"]').addEventListener('click', reset);
  if (qbox){
    var qfb = qbox.querySelector('.tt-qfb');
    each(qbox.querySelectorAll('button'), function(b){
      b.addEventListener('click', function(){
        var i = +b.getAttribute('data-i');
        if (i === cfg.q.a){ b.classList.add('good'); qfb.innerHTML = '<div class="fbk good"><p>' + cfg.q.ok + '</p></div>'; }
        else { b.classList.add('bad'); qfb.innerHTML = '<div class="fbk bad"><p>' + cfg.q.ko + '</p></div>'; }
      });
    });
  }
  root.__tt = {cols:cols, truth:truth, user:user, letters:letters};
}
each(document.querySelectorAll('div.tt[data-tt]'), initTable);

/* ---------- Calculs pas à pas ---------- */
var CALC = {
  w:{goal:'P ∧ ¬Q', start:'s0',
    done:'<p><b>Démontré : ¬(P ⇒ Q) ⇔ P ∧ ¬Q.</b> Avec le kit : le contraire de « si tu travailles, tu comprends », c\'est « tu travailles et tu ne comprends pas ». C\'est la règle encadrée de ton polycopié, et c\'est pour ça que P ∨ ¬Q, dans l\'exercice 1, était un piège.</p>',
    states:{
      s0:{f:'¬(P ⇒ Q)', ask:'Première étape : que fais-tu de cette formule ?', opts:[
        {t:'Faire entrer le ¬ dans la parenthèse (De Morgan)', ko:'De Morgan s\'applique à ¬(A ∧ B) ou à ¬(A ∨ B). Ici, sous le ¬, il y a une flèche : aucune règle ne fait entrer un ¬ dans une flèche. Transforme d\'abord la flèche.'},
        {t:'Remplacer la flèche : A ⇒ B devient ¬A ∨ B', go:'s1', why:'règle de la flèche, avec A = P et B = Q', because:'Tant qu\'il reste une flèche, les autres règles s\'appliquent mal : on commence toujours par elle.'},
        {t:'Supprimer les ¬ (double négation)', ko:'Il n\'y a qu\'un seul ¬ ici. La double négation, c\'est deux ¬ collés : ¬¬A.'}]},
      s1:{f:'¬(¬P ∨ Q)', ask:'Il n\'y a plus de flèche. Il reste un ¬ devant une parenthèse.', opts:[
        {t:'Enlever le ¬ de chaque morceau : ¬(¬P ∨ Q) devient P ∨ ¬Q', ko:'C\'est exactement le piège de l\'exercice 1 : quand le ¬ entre dans la parenthèse, le ∨ doit se retourner en ∧. Sinon on obtient P ∨ ¬Q, et ta table de l\'exercice 1 montre que ce n\'est pas la même chose (lignes 1 et 4).'},
        {t:'De Morgan : ¬(A ∨ B) devient ¬A ∧ ¬B', go:'s2', why:'loi de De Morgan : le ¬ entre, et le ∨ devient ∧', because:'Un ¬ devant une parenthèse qui contient un ∨ : c\'est exactement la forme de De Morgan.'},
        {t:'Remplacer la flèche', ko:'Il n\'y a plus de flèche : tu l\'as remplacée à l\'étape précédente.'}]},
      s2:{f:'¬¬P ∧ ¬Q', ask:'Presque fini. Regarde ¬¬P.', opts:[
        {t:'De Morgan', ko:'Le premier ¬ de ¬¬P ne porte que sur ¬P, pas sur une parenthèse contenant ∧ ou ∨.'},
        {t:'Associativité', ko:'L\'associativité déplace des parenthèses entre plusieurs ∨ (ou plusieurs ∧). Ici, il n\'y a rien à déplacer.'},
        {t:'Double négation : ¬¬P devient P', go:'end', why:'double négation', because:'Deux ¬ collés s\'annulent.'}]},
      end:{f:'P ∧ ¬Q', end:true}
    }},
  c31:{goal:'(P ∧ Q) ⇒ R', start:'s0',
    done:'<p><b>Démontré : P ⇒ (Q ⇒ R) ⇔ (P ∧ Q) ⇒ R.</b> C\'est la correction de ton tableau, mais cette fois tu as choisi chaque règle. Avec le kit : « si tu travailles, alors si tu comprends, tu réussis » dit la même chose que « si tu travailles et que tu comprends, tu réussis ».</p>',
    states:{
      s0:{f:'P ⇒ (Q ⇒ R)', ask:'Par où commencer ? La cible a aussi des flèches, mais pas au même endroit. Le réflexe : on commence par enlever les flèches.', opts:[
        {t:'Échanger les deux côtés de la grande flèche', ko:'Interdit : A ⇒ B et B ⇒ A ne sont pas équivalentes, c\'est la réciproque. Seuls ∧ et ∨ se laissent échanger.'},
        {t:'Remplacer la grande flèche : A ⇒ B devient ¬A ∨ B', go:'s1a', why:'règle de la flèche, avec A = P et B = (Q ⇒ R)', because:'Le connecteur principal est une flèche : on la transforme en premier.'},
        {t:'Remplacer la petite flèche : Q ⇒ R devient ¬Q ∨ R', go:'s1b', why:'règle de la flèche, sur Q ⇒ R'},
        {t:'De Morgan', ko:'De Morgan a besoin d\'un ¬ devant une parenthèse. Il n\'y a aucun ¬ ici.'}]},
      s1a:{f:'¬P ∨ (Q ⇒ R)', ask:'Il reste une flèche.', opts:[
        {t:'Distributivité', ko:'La distributivité sert quand on mélange ∧ et ∨. Ici, il reste surtout une flèche : enlève-la d\'abord.'},
        {t:'Remplacer la flèche : Q ⇒ R devient ¬Q ∨ R', go:'s2', why:'règle de la flèche, sur Q ⇒ R', because:'Mouvement 1 de la recette : enlever toutes les flèches.'},
        {t:'De Morgan', ko:'Aucun ¬ devant une parenthèse.'}]},
      s1b:{f:'P ⇒ (¬Q ∨ R)', ask:'Il reste une flèche, la grande.', opts:[
        {t:'Commutativité : P ⇒ (R ∨ ¬Q)', meh:'On a le droit d\'échanger les deux côtés d\'un ∨, mais ça ne te rapproche pas de la cible. Enlève d\'abord la dernière flèche.'},
        {t:'Remplacer la grande flèche : A ⇒ B devient ¬A ∨ B', go:'s2', why:'règle de la flèche, avec A = P et B = (¬Q ∨ R)', because:'Mouvement 1 de la recette : enlever toutes les flèches.'},
        {t:'Distributivité', ko:'Il reste une flèche : enlève-la avant de réorganiser.'}]},
      s2:{f:'¬P ∨ (¬Q ∨ R)', ask:'Plus aucune flèche. Regarde la cible, (P ∧ Q) ⇒ R : elle contient P ∧ Q en un seul bloc. Il faut donc rapprocher ¬P et ¬Q.', opts:[
        {t:'De Morgan sur ¬Q ∨ R', ko:'De Morgan transforme ¬(A ∨ B) : il faut un ¬ devant toute la parenthèse. Ici, les ¬ sont collés aux lettres.'},
        {t:'Associativité : déplacer les parenthèses', go:'s3', why:'associativité de ∨ : avec seulement des ∨, les parenthèses peuvent bouger', because:'Il n\'y a que des ∨ : on peut regrouper ¬P et ¬Q.'},
        {t:'Distributivité', ko:'Il n\'y a que des ∨ : rien à distribuer.'}]},
      s3:{f:'(¬P ∨ ¬Q) ∨ R', ask:'¬P ∨ ¬Q : ça ne te rappelle pas une règle, lue à l\'envers ?', opts:[
        {t:'Double négation', ko:'Il n\'y a pas deux ¬ collés.'},
        {t:'Commutativité : R ∨ (¬P ∨ ¬Q)', meh:'On en a le droit, mais c\'est inutile : dans la cible, R reste à droite.'},
        {t:'De Morgan à l\'envers : ¬P ∨ ¬Q devient ¬(P ∧ Q)', go:'s4', why:'loi de De Morgan, lue de droite à gauche', because:'¬A ∨ ¬B, alors que la cible contient A ∧ B : De Morgan à l\'envers.'}]},
      s4:{f:'¬(P ∧ Q) ∨ R', ask:'Dernière étape : la cible a une flèche.', opts:[
        {t:'Règle de la flèche à l\'envers : ¬A ∨ B devient A ⇒ B', go:'end', why:'règle de la flèche, à l\'envers, avec A = P ∧ Q et B = R', because:'¬A ∨ B, alors que la cible contient une flèche.'},
        {t:'De Morgan sur ¬(P ∧ Q)', meh:'On en a le droit, mais tu reviendrais à la ligne précédente : tu tournerais en rond.'},
        {t:'Distributivité', ko:'Il n\'y a rien à distribuer : la cible est une simple flèche.'}]},
      end:{f:'(P ∧ Q) ⇒ R', end:true}
    }},
  c32:{goal:'(P ⇒ R) ∧ (Q ⇒ R)', start:'s0',
    done:'<p><b>Démontré : (P ∨ Q) ⇒ R ⇔ (P ⇒ R) ∧ (Q ⇒ R).</b> Avec le kit : « si tu travailles ou si tu comprends, tu réussis » dit la même chose que « si tu travailles, tu réussis, et si tu comprends, tu réussis ». Cette règle justifie la disjonction de cas de l\'exercice 5.</p>',
    states:{
      s0:{f:'(P ∨ Q) ⇒ R', ask:'Le connecteur principal est la flèche.', opts:[
        {t:'« Distribuer » la flèche : (P ⇒ R) ∨ (Q ⇒ R)', ko:'Aucune règle ne distribue une flèche de cette façon. Et regarde la cible : entre les deux flèches, il y a un ∧, pas un ∨. Le réflexe : on enlève d\'abord la flèche.'},
        {t:'Remplacer la flèche : A ⇒ B devient ¬A ∨ B, avec A = (P ∨ Q)', go:'s1', why:'règle de la flèche, avec A = (P ∨ Q) et B = R', because:'Le connecteur principal est une flèche : on la transforme en premier.'},
        {t:'De Morgan', ko:'Pas encore de ¬ devant une parenthèse. Il en apparaîtra un à la bonne étape.'}]},
      s1:{f:'¬(P ∨ Q) ∨ R', ask:'Un ¬ est apparu devant une parenthèse.', opts:[
        {t:'¬(P ∨ Q) devient ¬P ∨ ¬Q', ko:'Le piège classique : quand le ¬ entre, le ∨ doit devenir ∧.'},
        {t:'De Morgan : ¬(P ∨ Q) devient ¬P ∧ ¬Q', go:'s2', why:'loi de De Morgan : le ¬ entre, et le ∨ devient ∧', because:'Un ¬ devant une parenthèse : mouvement 2, faire entrer les ¬.'},
        {t:'Règle de la flèche à l\'envers', meh:'On en a le droit, mais tu reviendrais au point de départ.'}]},
      s2:{f:'(¬P ∧ ¬Q) ∨ R', ask:'La cible, sans ses flèches, s\'écrit (¬P ∨ R) ∧ (¬Q ∨ R) : il faut que R se colle à ¬P et à ¬Q.', opts:[
        {t:'Associativité : ¬P ∧ (¬Q ∨ R)', ko:'Interdit ici : ∧ et ∨ sont mélangés, les parenthèses ne peuvent pas bouger. Essaie P = V et R = V : (¬P ∧ ¬Q) ∨ R vaut V, mais ¬P ∧ (¬Q ∨ R) vaut F.'},
        {t:'Distributivité : (A ∧ B) ∨ C devient (A ∨ C) ∧ (B ∨ C)', go:'s3', why:'distributivité de ∨ sur ∧', because:'(A ∧ B) ∨ C, et la cible a la forme (… ∨ …) ∧ (… ∨ …) : c\'est la distributivité.'},
        {t:'De Morgan', ko:'Aucun ¬ devant une parenthèse.'}]},
      s3:{f:'(¬P ∨ R) ∧ (¬Q ∨ R)', ask:'Tu y es presque : compare avec la cible.', opts:[
        {t:'Distributivité à l\'envers', meh:'On en a le droit, mais tu reviendrais à la ligne précédente.'},
        {t:'De Morgan', ko:'Aucun ¬ devant une parenthèse.'},
        {t:'Règle de la flèche à l\'envers, deux fois', go:'end', why:'règle de la flèche, à l\'envers, deux fois', because:'Deux morceaux de la forme ¬A ∨ B, alors que la cible contient deux flèches.'}]},
      end:{f:'(P ⇒ R) ∧ (Q ⇒ R)', end:true}
    }},
  c4:{goal:'une formule toujours vraie, de la forme S ∨ ¬S', start:'s0',
    done:'<p><b>Démontré.</b> La dernière ligne a la forme ¬S ∨ S, avec S = P ∧ Q : « S est fausse, ou S est vraie ». C\'est toujours vrai (tiers exclu). Comme chaque ligne est équivalente à la précédente, la formule de départ est toujours vraie : c\'est une tautologie. Ton raisonnement de TD, avec S = P ∧ Q, était exactement celui-là.</p>',
    states:{
      s0:{f:'P ⇒ (Q ⇒ (P ∧ Q))', ask:'Comme d\'habitude, on commence par les flèches. Il y en a deux.', opts:[
        {t:'Distributivité', ko:'Il reste des flèches : les autres règles viennent après.'},
        {t:'Remplacer la grande flèche : A ⇒ B devient ¬A ∨ B', go:'s1a', why:'règle de la flèche, avec A = P et B = (Q ⇒ (P ∧ Q))', because:'Le connecteur principal est une flèche : on la transforme en premier.'},
        {t:'Remplacer la flèche du milieu : Q ⇒ (P ∧ Q) devient ¬Q ∨ (P ∧ Q)', go:'s1b', why:'règle de la flèche, sur Q ⇒ (P ∧ Q)'}]},
      s1a:{f:'¬P ∨ (Q ⇒ (P ∧ Q))', ask:'Il reste une flèche.', opts:[
        {t:'De Morgan', ko:'Aucun ¬ devant une parenthèse.'},
        {t:'Double négation', ko:'Il n\'y a pas deux ¬ collés.'},
        {t:'Remplacer la flèche restante', go:'s2', why:'règle de la flèche, sur Q ⇒ (P ∧ Q)', because:'Mouvement 1 : enlever toutes les flèches.'}]},
      s1b:{f:'P ⇒ (¬Q ∨ (P ∧ Q))', ask:'Il reste la grande flèche.', opts:[
        {t:'Remplacer la grande flèche', go:'s2', why:'règle de la flèche, avec A = P', because:'Mouvement 1 : enlever toutes les flèches.'},
        {t:'Associativité', ko:'Il reste une flèche au milieu : enlève-la avant de déplacer des parenthèses.'},
        {t:'De Morgan', ko:'Aucun ¬ devant une parenthèse.'}]},
      s2:{f:'¬P ∨ (¬Q ∨ (P ∧ Q))', ask:'Plus de flèche. Regarde ¬P et ¬Q : ils ressemblent à la négation de P ∧ Q, qui est justement à droite…', opts:[
        {t:'Distributivité sur ¬Q ∨ (P ∧ Q)', meh:'On en a le droit, et ça finit par marcher, mais c\'est plus long. Cherche plutôt à regrouper ¬P et ¬Q.'},
        {t:'Associativité : regrouper ¬P et ¬Q', go:'s3', why:'associativité de ∨', because:'Seulement des ∨ au premier niveau : on peut regrouper ¬P et ¬Q.'},
        {t:'De Morgan', ko:'Aucun ¬ devant une parenthèse.'}]},
      s3:{f:'(¬P ∨ ¬Q) ∨ (P ∧ Q)', ask:'¬P ∨ ¬Q, et P ∧ Q juste à côté…', opts:[
        {t:'Double négation', ko:'Il n\'y a pas deux ¬ collés.'},
        {t:'De Morgan à l\'envers : ¬P ∨ ¬Q devient ¬(P ∧ Q)', go:'s4', why:'loi de De Morgan, lue de droite à gauche', because:'¬A ∨ ¬B, et on veut faire apparaître A ∧ B.'},
        {t:'Associativité : ¬P ∨ (¬Q ∨ (P ∧ Q))', meh:'On en a le droit, mais c\'est la ligne précédente.'}]},
      s4:{f:'¬(P ∧ Q) ∨ (P ∧ Q)', ask:'Pose S = P ∧ Q. Que reconnais-tu ?', opts:[
        {t:'¬S ∧ S : toujours faux', ko:'Regarde bien le connecteur du milieu : c\'est un ∨, pas un ∧.'},
        {t:'¬S ∨ S : toujours vrai (tiers exclu)', go:'end', noLine:true, because:'« S est fausse ou S est vraie » : il n\'y a pas d\'autre possibilité.'},
        {t:'De Morgan sur ¬(P ∧ Q)', meh:'On en a le droit, mais tu reviendrais en arrière.'}]},
      end:{f:'toujours vrai', end:true}
    }}
};

function initCalc(root){
  var cfg = CALC[root.getAttribute('data-calc')], state;
  root.innerHTML = '<div class="calc-head"><span>Départ : <b class="mr">' + esc(cfg.states[cfg.start].f) + '</b></span><span>Objectif : <b class="mr">' + esc(cfg.goal) + '</b></span></div>'
    + '<div class="steps"></div>'
    + '<div class="calc-q"><p class="calc-ask"></p><div class="calc-opts"></div><div class="calc-fb" aria-live="polite"></div><button type="button" class="linkbtn" data-act="stuck">Je bloque : montre-moi la bonne règle</button></div>'
    + '<div class="calc-done" hidden></div>'
    + '<p class="calc-again" hidden><button type="button" class="btn ghost" data-act="again">Recommencer ce calcul</button></p>';
  var steps = root.querySelector('.steps'), qbox = root.querySelector('.calc-q'), ask = root.querySelector('.calc-ask'),
      opts = root.querySelector('.calc-opts'), fbx = root.querySelector('.calc-fb'), done = root.querySelector('.calc-done'), again = root.querySelector('.calc-again');
  function addLine(op, f, why){
    steps.insertAdjacentHTML('beforeend', '<span class="op">' + op + '</span><span>' + esc(f) + '</span>' + (why ? '<span class="why">' + why + '</span>' : ''));
  }
  function render(){
    var s = cfg.states[state];
    ask.textContent = s.ask || 'Quelle règle appliquer maintenant ?';
    opts.innerHTML = s.opts.map(function(o, i){ return '<button type="button" class="opt" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('');
    fbx.innerHTML = '';
    each(opts.querySelectorAll('.opt'), function(b){
      b.addEventListener('click', function(){ choose(+b.getAttribute('data-i'), b); });
    });
  }
  function choose(i, b){
    var o = cfg.states[state].opts[i];
    if (o.go){
      if (!o.noLine) addLine('⇔', cfg.states[o.go].f, o.why);
      state = o.go;
      if (cfg.states[state].end) finish(); else render();
    } else if (o.meh){
      b.classList.add('meh');
      fbx.innerHTML = '<div class="fbk meh"><p><b>Autorisé, mais pas utile.</b> ' + esc(o.meh) + '</p></div>';
    } else {
      b.classList.add('bad');
      fbx.innerHTML = '<div class="fbk bad"><p><b>Pas ici.</b> ' + esc(o.ko) + '</p></div>';
    }
  }
  function finish(){
    qbox.hidden = true;
    done.innerHTML = '<div class="fbk good">' + cfg.done + '</div>';
    done.hidden = false; again.hidden = false;
  }
  function start(){
    state = cfg.start; steps.innerHTML = '';
    addLine('', cfg.states[state].f, '');
    qbox.hidden = false; done.hidden = true; again.hidden = true;
    render();
  }
  root.querySelector('[data-act="stuck"]').addEventListener('click', function(){
    var s = cfg.states[state], k = -1;
    for (var i = 0; i < s.opts.length; i++){ if (s.opts[i].go){ k = i; break; } }
    var b = opts.querySelector('.opt[data-i="' + k + '"]');
    if (b) b.classList.add('hintopt');
    fbx.innerHTML = '<div class="fbk info"><p>La bonne règle ici : <b>' + esc(s.opts[k].t) + '</b>. ' + esc(s.opts[k].because || '') + ' Clique dessus pour continuer.</p></div>';
  });
  root.querySelector('[data-act="again"]').addEventListener('click', start);
  start();
}
each(document.querySelectorAll('div.calc[data-calc]'), initCalc);
window.__calc = CALC;
})();

/* ---------- Exercice 8 : le testeur de seuils ---------- */
(function(){
"use strict";
var sl = document.getElementById('t8x');
if (!sl) return;
var out = document.getElementById('t8v'), chips = document.getElementById('t8s');
var res = document.getElementById('t8r'), pre = document.getElementById('t8p');
function fr(v){ var r = Math.round(v * 1000) / 1000; return String(r).replace('.', ','); }
function frac(n){ return n === 0 ? '1' : '1/' + (n + 1); }
function val(n){ var v = 1 / (n + 1), r = Math.round(v * 1000) / 1000; return n === 0 ? '' : (r === v ? ' = ' : ' ≈ ') + fr(v); }
function render(){
  var x = Math.round(parseFloat(sl.value) * 1000) / 1000;
  out.textContent = fr(x);
  var h = '';
  for (var n = 0; n < 10; n++){
    var ok = x < 1 / (n + 1);
    h += '<div class="seuil ' + (ok ? 'v' : 'f') + '"><span class="mr">n\u00a0=\u00a0' + n + '\u00a0: seuil\u00a0' + frac(n) + '</span>'
       + '<span class="res">' + (ok ? 'x passe' : 'x échoue') + '</span></div>';
  }
  chips.innerHTML = h;
  var e, f;
  if (x < 1) e = '<b>x ∈ E.</b> x passe le seuil de n\u00a0=\u00a00, qui vaut 1\u00a0: un seul seuil suffit.';
  else e = '<b>x ∉ E.</b> Tous les seuils valent 1 ou moins, donc x = 1 n\'en passe aucun\u00a0: 1 &lt; 1/(n + 1) est faux pour tout n.';
  if (x === 0) f = '<b>x ∈ F.</b> Tous les seuils sont strictement positifs, donc 0 passe chacun d\'eux.';
  else {
    var m = Math.ceil(1 / x) - 1;               // premier n tel que 1/(n + 1) ≤ x
    while (m > 0 && 1 / m <= x) m--;
    while (!(1 / (m + 1) <= x)) m++;
    f = '<b>x ∉ F.</b> x échoue au seuil de n\u00a0=\u00a0' + m + '\u00a0: ' + frac(m) + val(m) + ' ≤ ' + fr(x)
      + (m > 9 ? ' (ce seuil est plus loin que ceux affichés)' : '') + '. Un seul échec suffit à faire tomber un « pour tout ».';
  }
  res.innerHTML = '<div class="fbk ' + (x < 1 ? 'good' : 'bad') + '">' + e + '</div>'
                + '<div class="fbk ' + (x === 0 ? 'good' : 'bad') + '">' + f + '</div>';
}
sl.addEventListener('input', render);
if (pre) Array.prototype.forEach.call(pre.querySelectorAll('button'), function(b){
  b.addEventListener('click', function(){ sl.value = b.getAttribute('data-x'); render(); });
});
render();
window.__t8 = render;
})();

/* ---------- Exercice 13 : le tableau des dominos ---------- */
(function(){
  var root = document.getElementById('t13');
  if (!root) return;
  var N = 8;                                   // lignes n = 0 … 8
  function P(n){ return Math.pow(2, n) > n * n; }
  function IMP(n){ return !P(n) || P(n + 1); }
  function V(b){ return b ? 'V' : 'F'; }
  var cols = [
    {lab:'P(n)', rows:N + 1, truth:P},
    {lab:'P(n) ⇒ P(n + 1)', rows:N, truth:IMP}
  ];
  var user = [[], []];
  var h = '<p class="lbl">Le tableau des dominos</p>'
    + '<div class="tw tt-wrap"><table class="tt dom"><thead><tr><th scope="col">n</th><th scope="col">2<sup>n</sup></th><th scope="col">n²</th>'
    + '<th scope="col" class="fin sep">P(n)</th><th scope="col" class="fin">P(n) ⇒ P(n + 1)</th></tr></thead><tbody>';
  for (var n = 0; n <= N; n++){
    h += '<tr><td class="lock">' + n + '</td><td class="lock">' + Math.pow(2, n) + '</td><td class="lock">' + (n * n) + '</td>';
    h += '<td class="fin sep"><button type="button" class="cell e" data-c="0" data-r="' + n + '" aria-label="P(' + n + ') : vide"></button></td>';
    if (n < N) h += '<td class="fin"><button type="button" class="cell e" data-c="1" data-r="' + n + '" aria-label="P(' + n + ') ⇒ P(' + (n + 1) + ') : vide"></button></td>';
    else h += '<td class="lock">—</td>';
    h += '</tr>';
    user[0][n] = null; if (n < N) user[1][n] = null;
  }
  h += '</tbody></table></div>'
    + '<div class="tt-ctrl"><button type="button" class="btn" data-act="check">Vérifier</button><button type="button" class="btn ghost" data-act="show">Voir la correction</button><button type="button" class="btn ghost" data-act="reset">Effacer</button></div>'
    + '<div class="tt-fb" aria-live="polite"></div>';
  root.innerHTML = h;
  var fb = root.querySelector('.tt-fb');
  var cells = root.querySelectorAll('.cell');
  function pos(b){ return [+b.getAttribute('data-c'), +b.getAttribute('data-r')]; }
  function name(c, r){ return c === 0 ? 'P(' + r + ')' : 'P(' + r + ') ⇒ P(' + (r + 1) + ')'; }
  function paint(b){
    var p = pos(b), v = user[p[0]][p[1]];
    b.textContent = v === null ? '' : V(v);
    b.classList.remove('v', 'f', 'e', 'ok', 'ko');
    b.classList.add(v === null ? 'e' : (v ? 'v' : 'f'));
    b.setAttribute('aria-label', name(p[0], p[1]) + ' : ' + (v === null ? 'vide' : (v ? 'vrai' : 'faux')));
  }
  function set(b, v){ var p = pos(b); user[p[0]][p[1]] = v; b.classList.remove('shown'); paint(b); }
  Array.prototype.forEach.call(cells, function(b){
    b.addEventListener('click', function(){ var p = pos(b), v = user[p[0]][p[1]]; set(b, v === null ? true : (v === true ? false : null)); });
    b.addEventListener('keydown', function(e){
      if (e.key === 'v' || e.key === 'V'){ set(b, true); e.preventDefault(); }
      else if (e.key === 'f' || e.key === 'F'){ set(b, false); e.preventDefault(); }
      else if (e.key === 'Backspace' || e.key === 'Delete'){ set(b, null); e.preventDefault(); }
    });
  });
  function why(c, r){
    if (c === 0){
      var a = Math.pow(2, r), b = r * r;
      return 'Ligne n = ' + r + ' : 2<sup>' + r + '</sup> = ' + a + ' et ' + r + '² = ' + b + '. « ' + a + ' &gt; ' + b + ' » est ' + (a > b ? 'vrai' : 'faux') + (a === b ? ' : l\'inégalité est stricte, et l\'égalité ne suffit pas' : '') + '. Donc P(' + r + ') vaut <b>' + V(P(r)) + '</b>.';
    }
    return 'Ligne n = ' + r + ' : P(' + r + ') vaut ' + V(P(r)) + ' et P(' + (r + 1) + ') vaut ' + V(P(r + 1)) + ' (ligne du dessous). Une implication n\'est fausse que dans le cas V ⇒ F. Donc l\'implication vaut <b>' + V(IMP(r)) + '</b>.';
  }
  var DONE = '<p><b>Tout est juste.</b> Trois choses à remarquer :</p><ul>'
    + '<li>P(n) est vraie pour n = 0 et 1, fausse pour n = 2, 3 et 4, puis vraie à partir de 5.</li>'
    + '<li>L\'implication n\'est fausse qu\'une fois, pour n = 1 : P(1) est vraie et P(2) est fausse, c\'est le cas V ⇒ F.</li>'
    + '<li>Pour n = 2 et n = 3, l\'implication est vraie alors que P(n) et P(n + 1) sont fausses : F ⇒ F est vrai. Une hérédité vraie ne fait rien tomber tant qu\'aucun domino n\'est poussé.</li></ul>';
  function check(){
    var empty = 0, wrong = 0, first = null;
    Array.prototype.forEach.call(cells, function(b){
      var p = pos(b), v = user[p[0]][p[1]], t = cols[p[0]].truth(p[1]);
      b.classList.remove('ok', 'ko');
      if (v === null){ empty++; return; }
      if (v === t) b.classList.add('ok');
      else { b.classList.add('ko'); wrong++; if (!first) first = p; }
    });
    if (!empty && !wrong){ fb.innerHTML = '<div class="fbk good">' + DONE + '</div>'; return; }
    var parts = [];
    if (wrong) parts.push(wrong + (wrong > 1 ? ' cases fausses, en rouge' : ' case fausse, en rouge'));
    if (empty) parts.push(empty + (empty > 1 ? ' cases vides' : ' case vide'));
    var html = '<p><b>' + parts.join(', ') + '.</b></p>';
    if (first) html += '<p>Première erreur. ' + why(first[0], first[1]) + '</p>';
    else html += '<p>Aucune erreur pour l\'instant. Remplis d\'abord toute la colonne P(n) : la dernière colonne se lit à partir d\'elle.</p>';
    fb.innerHTML = '<div class="fbk ' + (wrong ? 'bad' : 'info') + '">' + html + '</div>';
  }
  function show(){
    Array.prototype.forEach.call(cells, function(b){
      var p = pos(b), t = cols[p[0]].truth(p[1]);
      if (user[p[0]][p[1]] !== t){ user[p[0]][p[1]] = t; paint(b); b.classList.add('shown'); }
      else { paint(b); b.classList.add('ok'); }
    });
    fb.innerHTML = '<div class="fbk info">' + DONE + '<p class="note">Les cases entourées en orange sont celles qui manquaient ou qui étaient fausses. Clique sur « Effacer » et refais le tableau sans regarder.</p></div>';
  }
  function reset(){
    Array.prototype.forEach.call(cells, function(b){ var p = pos(b); user[p[0]][p[1]] = null; b.classList.remove('shown'); paint(b); });
    fb.innerHTML = '';
  }
  root.querySelector('[data-act="check"]').addEventListener('click', check);
  root.querySelector('[data-act="show"]').addEventListener('click', show);
  root.querySelector('[data-act="reset"]').addEventListener('click', reset);
  window.__t13 = {P:P, IMP:IMP, user:user};
})();
