(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };

  /* ---------- Machine à promesses ---------- */
  var tP = $('tP'), tQ = $('tQ'), pv = $('pverdict');
  var TXT = {
    VV: ['ok', '<b>P ⇒ Q est vraie.</b> Tu as eu la moyenne et tu as ton kebab : promesse tenue.'],
    VF: ['ko', '<b>P ⇒ Q est fausse.</b> Tu as eu la moyenne et je ne t’offre rien : j’ai menti. C’est le seul cas où l’implication est fausse.'],
    FV: ['ok', '<b>P ⇒ Q est vraie.</b> Tu n’as pas eu la moyenne, mais je t’offre quand même un kebab pour te consoler. Ma promesse ne disait rien sur ce cas : je n’ai pas menti.'],
    FF: ['ok', '<b>P ⇒ Q est vraie.</b> Tu n’as pas eu la moyenne et tu n’as pas de kebab. La condition n’était pas remplie : ma promesse n’a pas été mise à l’épreuve, je n’ai pas menti.']
  };
  function pUpd(){
    var k = (tP.getAttribute('aria-pressed') === 'true' ? 'V' : 'F') + (tQ.getAttribute('aria-pressed') === 'true' ? 'V' : 'F');
    pv.className = 'verdict ' + TXT[k][0];
    pv.innerHTML = TXT[k][1];
  }
  function pTog(b){
    var v = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', v ? 'true' : 'false');
    b.querySelector('.val').textContent = v ? 'VRAI' : 'FAUX';
    pUpd();
  }
  if (tP && tQ && pv){
    tP.addEventListener('click', function(){ pTog(tP); });
    tQ.addEventListener('click', function(){ pTog(tQ); });
    pUpd();
  }

  /* ---------- Cartes de Wason ---------- */
  var cards = document.querySelectorAll('#wason .card'), wfb = $('wfb');
  var EXPL = {
    'A': [true,  'A est une voyelle : l’hypothèse est vraie. Si derrière il y a un nombre impair, on est dans le cas « V ⇒ F » et la règle est violée. Il faut la retourner.'],
    'K': [false, 'K est une consonne : l’hypothèse est fausse. La règle ne dit rien sur les consonnes (« F ⇒ … » est toujours vrai). Inutile de la retourner.'],
    '4': [false, '4 est pair : la conclusion est vraie. Voyelle derrière (V ⇒ V) ou consonne (F ⇒ V), la règle est respectée. Inutile. C’est le piège de la réciproque : la règle ne dit pas « pair ⇒ voyelle ».'],
    '7': [true,  '7 est impair : la conclusion est fausse. S’il y a une voyelle derrière, on est dans le cas « V ⇒ F ». Il faut la retourner. C’est la contraposée : « impair ⇒ consonne ».']
  };
  Array.prototype.forEach.call(cards, function(c){
    c.addEventListener('click', function(){
      c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    });
  });
  if ($('wcheck')){
    $('wcheck').addEventListener('click', function(){
      var ok = true, html = '';
      Array.prototype.forEach.call(cards, function(c){
        var k = c.getAttribute('data-c'), sel = c.getAttribute('aria-pressed') === 'true';
        if (sel !== EXPL[k][0]) ok = false;
      });
      html += ok
        ? '<p class="good">Bravo, c’est exactement A et 7.</p>'
        : '<p class="bad">Pas tout à fait. La bonne réponse est A et 7. Lis pourquoi, carte par carte :</p>';
      ['A','K','4','7'].forEach(function(k){
        html += '<p><b>' + k + ' :</b> ' + EXPL[k][1] + '</p>';
      });
      wfb.innerHTML = html;
    });
    $('wreset').addEventListener('click', function(){
      Array.prototype.forEach.call(cards, function(c){ c.setAttribute('aria-pressed', 'false'); });
      wfb.innerHTML = '';
    });
  }

  /* ---------- Labo : tables de vérité ---------- */
  var inp = $('lab-in'), lout = $('lab-out');
  if (!inp) return;
  var caret = inp.value.length;
  ['input','click','keyup','select'].forEach(function(ev){
    inp.addEventListener(ev, function(){ caret = inp.selectionStart == null ? inp.value.length : inp.selectionStart; });
  });

  function LErr(msg, pos){ this.msg = msg; this.pos = pos; }

  function tokenize(s){
    var toks = [], i = 0, m;
    while (i < s.length){
      var c = s.charAt(i), rest = s.slice(i);
      if (/\s/.test(c)){ i++; continue; }
      if ((m = rest.match(/^(<=>|<->|⇔|⟺|↔)/))){ toks.push({t:'EQ', p:i}); i += m[0].length; continue; }
      if ((m = rest.match(/^(=>|->|⇒|⟹|→)/))){ toks.push({t:'IMP', p:i}); i += m[0].length; continue; }
      if ((m = rest.match(/^(¬|~|!|⌉)/))){ toks.push({t:'NOT', p:i}); i += m[0].length; continue; }
      if ((m = rest.match(/^(∧|&&|&)/))){ toks.push({t:'AND', p:i}); i += m[0].length; continue; }
      if ((m = rest.match(/^(∨|\|\||\|)/))){ toks.push({t:'OR', p:i}); i += m[0].length; continue; }
      if (c === '(' || c === ')'){ toks.push({t:c, p:i}); i++; continue; }
      var prev = i > 0 ? s.charAt(i-1) : ' ';
      if (!/[A-Za-zÀ-ÿ]/.test(prev) && (m = rest.match(/^(non|et|ou)(?![A-Za-zÀ-ÿ])/i))){
        var w = m[0].toLowerCase();
        toks.push({t: w === 'non' ? 'NOT' : (w === 'et' ? 'AND' : 'OR'), p:i});
        i += m[0].length; continue;
      }
      if (/[A-Za-z]/.test(c)){ toks.push({t:'VAR', n:c.toUpperCase(), p:i}); i++; continue; }
      throw new LErr('symbole inconnu « ' + c + ' »', i);
    }
    return toks;
  }

  function parse(s){
    var toks = tokenize(s), k = 0;
    if (!toks.length) throw new LErr('la formule est vide', 0);
    function peek(){ return toks[k]; }
    function at(t){ return k < toks.length && toks[k].t === t; }
    function posHere(){ return k < toks.length ? toks[k].p : s.length; }
    function pEq(){ var a = pImp(); while (at('EQ')){ k++; a = {t:'eq', a:a, b:pImp()}; } return a; }
    function pImp(){ var a = pOr(); if (at('IMP')){ k++; return {t:'imp', a:a, b:pImp()}; } return a; }
    function pOr(){ var a = pAnd(); while (at('OR')){ k++; a = {t:'or', a:a, b:pAnd()}; } return a; }
    function pAnd(){ var a = pNot(); while (at('AND')){ k++; a = {t:'and', a:a, b:pNot()}; } return a; }
    function pNot(){ if (at('NOT')){ k++; return {t:'not', a:pNot()}; } return pAtom(); }
    function pAtom(){
      var tk = peek();
      if (!tk) throw new LErr('la formule s’arrête trop tôt : il manque une lettre ou une parenthèse à la fin', s.length);
      if (tk.t === 'VAR'){ k++; return {t:'var', n:tk.n}; }
      if (tk.t === '('){
        k++; var e = pEq();
        if (!at(')')) throw new LErr('une parenthèse ouverte n’est pas refermée', posHere());
        k++; return e;
      }
      throw new LErr('j’attendais une lettre ou « ( »', tk.p);
    }
    var root = pEq();
    if (k < toks.length) throw new LErr('il y a un symbole en trop (une parenthèse fermante de trop, ou deux lettres collées ?)', toks[k].p);
    return root;
  }

  var OPS = {and:'∧', or:'∨', imp:'⇒', eq:'⇔'};
  function str(n, top){
    if (n.t === 'var') return n.n;
    if (n.t === 'not') return '¬' + ((n.a.t === 'var' || n.a.t === 'not') ? str(n.a) : '(' + str(n.a, true) + ')');
    var x = str(n.a, false) + ' ' + OPS[n.t] + ' ' + str(n.b, false);
    return top ? x : '(' + x + ')';
  }
  function ev(n, env){
    switch (n.t){
      case 'var': return env[n.n];
      case 'not': return !ev(n.a, env);
      case 'and': return ev(n.a, env) && ev(n.b, env);
      case 'or':  return ev(n.a, env) || ev(n.b, env);
      case 'imp': return (!ev(n.a, env)) || ev(n.b, env);
      case 'eq':  return ev(n.a, env) === ev(n.b, env);
    }
  }
  function vars(n, acc){
    if (n.t === 'var'){ if (acc.indexOf(n.n) < 0) acc.push(n.n); }
    else { vars(n.a, acc); if (n.b) vars(n.b, acc); }
    return acc;
  }
  function subs(n, acc, seen){
    if (n.t === 'var') return acc;
    subs(n.a, acc, seen); if (n.b) subs(n.b, acc, seen);
    var key = str(n, true);
    if (!seen[key]){ seen[key] = 1; acc.push(n); }
    return acc;
  }
  function esc(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function cell(b){ return b ? '<td class="v">V</td>' : '<td class="f">F</td>'; }

  function run(showErrors){
    var s = inp.value, root;
    try { root = parse(s); }
    catch (e){
      if (!(e instanceof LErr)) throw e;
      var near = s.slice(Math.max(0, e.pos - 6), e.pos + 6);
      lout.innerHTML = showErrors
        ? '<p class="err">Je n’ai pas compris : ' + esc(e.msg) + (near.trim() ? ' (près de « ' + esc(near) + ' »)' : '') + '.</p>'
        : '<p class="tm">Formule incomplète… continue à écrire, ou appuie sur « Calculer ».</p>';
      return;
    }
    var vs = vars(root, []).sort();
    if (vs.length > 5){ lout.innerHTML = '<p class="err">Trop de lettres : 5 au maximum (32 lignes).</p>'; return; }
    var cols = subs(root, [], {});
    var nrows = Math.pow(2, vs.length), html = '<div class="tw"><table class="c tight"><tr>';
    vs.forEach(function(v){ html += '<th>' + v + '</th>'; });
    cols.forEach(function(c){ html += '<th>' + esc(str(c, true)) + '</th>'; });
    html += '</tr>';
    var allT = true, allF = true;
    for (var i = 0; i < nrows; i++){
      var env = {};
      vs.forEach(function(v, j){ env[v] = !((i >> (vs.length - 1 - j)) & 1); });
      var r = ev(root, env);
      if (r) allF = false; else allT = false;
      html += '<tr' + (r ? '' : ' class="hl"') + '>';
      vs.forEach(function(v){ html += cell(env[v]); });
      cols.forEach(function(c){ html += cell(ev(c, env)); });
      html += '</tr>';
    }
    html += '</table></div>';
    var msg, cls;
    if (allT){
      cls = 'ok';
      msg = root.t === 'eq'
        ? '<b>Tautologie :</b> la formule est vraie dans tous les cas. Les deux côtés du ⇔ sont donc équivalents : ils disent la même chose.'
        : '<b>Tautologie :</b> la formule est vraie dans tous les cas.';
    } else if (allF){
      cls = 'ko';
      msg = '<b>Contradiction :</b> la formule est fausse dans tous les cas.';
    } else {
      cls = 'ko';
      msg = root.t === 'eq'
        ? '<b>Pas une tautologie :</b> les deux côtés du ⇔ ne sont pas équivalents. Sur les lignes surlignées, ils n’ont pas la même valeur.'
        : '<b>Ni tautologie, ni contradiction :</b> la valeur dépend des lettres. Les lignes surlignées sont celles où la formule est fausse.';
    }
    lout.innerHTML = html + '<div class="verdict ' + cls + '">' + msg + '</div>';
  }

  function insert(t){
    var s = inp.value, p = Math.min(caret, s.length);
    inp.value = s.slice(0, p) + t + s.slice(p);
    caret = p + t.length;
    run(false);
  }
  Array.prototype.forEach.call(document.querySelectorAll('#lab .keys button'), function(b){
    b.addEventListener('click', function(){
      var k = b.getAttribute('data-k'), s = inp.value;
      if (k === 'BACK'){
        var p = Math.min(caret, s.length);
        if (p > 0){
          var cut = 1;
          if (s.charAt(p-1) === ' ' && p >= 3 && /[∧∨⇒⇔]/.test(s.charAt(p-2)) && s.charAt(p-3) === ' ') cut = 3;
          inp.value = s.slice(0, p - cut) + s.slice(p); caret = p - cut;
        }
        run(false);
      } else if (k === 'CLEAR'){
        inp.value = ''; caret = 0; lout.innerHTML = '';
      } else insert(k);
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('#lab .presets2 button'), function(b){
    b.addEventListener('click', function(){ inp.value = b.getAttribute('data-f'); caret = inp.value.length; run(true); });
  });
  $('lab-go').addEventListener('click', function(){ run(true); });
  inp.addEventListener('input', function(){ run(false); });
  inp.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); run(true); } });
  run(true);
})();
