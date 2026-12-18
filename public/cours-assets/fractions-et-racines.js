(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

/* ---------- Questions « Vérifie-toi » ---------- */
each(document.querySelectorAll('.mq'), function(mq){
  var a = +mq.getAttribute('data-a'), fb = mq.querySelector('.mq-fb'), ok = mq.querySelector('.mq-ok');
  if (ok) ok.hidden = true;
  each(mq.querySelectorAll('.mq-c button'), function(b, i){
    b.addEventListener('click', function(){
      if (i === a){ b.classList.add('good'); if (fb) fb.textContent = ''; if (ok) ok.hidden = false; }
      else { b.classList.add('bad'); if (fb) fb.textContent = b.getAttribute('data-fb') || 'Pas tout à fait. Relis la règle juste au-dessus, et réessaie.'; }
    });
  });
});

/* ---------- Arithmétique ---------- */
function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while (b){ var t = a % b; a = b; b = t; } return a; }
function lcm(a, b){ return Math.abs(a / gcd(a, b) * b); }
function M(n){ return String(n).replace('-', '−'); }
/* une fraction affichée : entier, ou fraction empilée ; signe moins devant */
function F(n, d, paren){
  var neg = (n < 0) !== (d < 0), an = Math.abs(n), ad = Math.abs(d), s;
  if (ad === 1) s = String(an);
  else s = '<span class="q"><span>' + an + '</span><span>' + ad + '</span></span>';
  if (!neg || n === 0) return s;
  return paren ? '(−' + s + ')' : '−' + s;
}

/* ---------- Outil 1 : fractions étape par étape ---------- */
function parseFrac(raw){
  var s = String(raw).replace(/[−–—]/g, '-').replace(/\s+/g, '');
  var m = s.match(/^(-?)(\d{1,6})(?:\/(-?)(\d{1,6}))?$/);
  if (!m) return null;
  var n = parseInt(m[2], 10) * (m[1] ? -1 : 1), d = m[4] ? parseInt(m[4], 10) * (m[3] ? -1 : 1) : 1;
  if (d === 0) return {err:'le dénominateur ne peut pas être 0'};
  return {n:n, d:d};
}
function fracSteps(A, op, B){
  var L = [], sym = {'+':'+', '-':'−', '*':'×', '/':'÷'}[op];
  function line(o, html, why){ L.push('<span class="op">' + o + '</span><span>' + html + '</span>' + (why ? '<span class="why">' + why + '</span>' : '')); }
  line('', F(A.n, A.d) + ' ' + sym + ' ' + F(B.n, B.d, true));
  var n, d;
  // dénominateurs négatifs : on remonte le signe
  if (A.d < 0 || B.d < 0){
    A = {n:A.d < 0 ? -A.n : A.n, d:Math.abs(A.d)}; B = {n:B.d < 0 ? -B.n : B.n, d:Math.abs(B.d)};
    line('=', F(A.n, A.d) + ' ' + sym + ' ' + F(B.n, B.d, true), 'On écrit le signe moins au numérateur : a/(−b) = (−a)/b.');
  }
  if (op === '+' || op === '-'){
    var sg = op === '+' ? 1 : -1;
    if (A.d === B.d){
      d = A.d;
    } else {
      d = lcm(A.d, B.d);
      var ka = d / A.d, kb = d / B.d, why;
      if (A.d === 1 || B.d === 1){
        var ent = A.d === 1 ? A : B;
        why = 'On écrit l\'entier ' + M(ent.n) + ' avec le dénominateur ' + d + ' : ' + M(ent.n) + ' = ' + M(ent.n * d) + '/' + d + '.';
      } else {
        why = d + ' est le plus petit multiple commun de ' + A.d + ' et ' + B.d + '. On multiplie en haut et en bas';
        why += (ka > 1 ? ' la première fraction par ' + ka : '') + (ka > 1 && kb > 1 ? ', et' : '') + (kb > 1 ? ' la seconde par ' + kb : '') + ' (règle d\'or, 1.2).';
      }
      A = {n:A.n * ka, d:d}; B = {n:B.n * kb, d:d};
      line('=', F(A.n, d) + ' ' + sym + ' ' + F(B.n, d, true), why);
    }
    n = A.n + sg * B.n;
    if (d !== 1){
      line('=', '<span class="q"><span>' + M(A.n) + ' ' + sym + ' ' + (B.n < 0 ? '(' + M(B.n) + ')' : B.n) + '</span><span>' + d + '</span></span>', 'Même dénominateur : on calcule les numérateurs, et on garde ' + d + '.');
    }
    line('=', F(n, d), '');
  } else {
    if (op === '/'){
      if (B.n === 0) return {err:'on ne peut pas diviser par 0'};
      var inv = {n:B.d * (B.n < 0 ? -1 : 1), d:Math.abs(B.n)};
      line('=', F(A.n, A.d) + ' × ' + F(inv.n, inv.d, true), 'Diviser par ' + M(B.n) + (B.d !== 1 ? '/' + B.d : '') + ', c\'est multiplier par son inverse, ' + M(inv.n) + (inv.d !== 1 ? '/' + inv.d : '') + ' (1.4).');
      B = inv;
    }
    n = A.n * B.n; d = A.d * B.d;
    line('=', '<span class="q"><span>' + M(A.n) + ' × ' + (B.n < 0 ? '(' + M(B.n) + ')' : B.n) + '</span><span>' + A.d + ' × ' + B.d + '</span></span>', 'On multiplie les numérateurs entre eux, et les dénominateurs entre eux (1.3).');
    line('=', F(n, d), '');
  }
  var g = gcd(n, d);
  if (n === 0){ L.pop(); line('=', '0', 'Le numérateur est nul, donc la fraction vaut 0.'); }
  else if (g > 1){
    line('=', F(n / g, d / g), 'On divise en haut et en bas par ' + g + ', leur plus grand diviseur commun : la fraction est irréductible.' + (d / g === 1 ? ' Le dénominateur vaut 1 : c\'est un entier.' : ''));
  } else if (d !== 1){
    L.push('<span class="op"></span><span class="why" style="margin-top:4px">' + M(n) + ' et ' + d + ' n\'ont aucun diviseur commun autre que 1 : la fraction est déjà irréductible.</span>');
  }
  return {html:'<div class="steps">' + L.join('') + '</div>'};
}
var fxOp = '-';
function fxRun(){
  var out = $('fx-out'), A = parseFrac($('fx-a').value), B = parseFrac($('fx-b').value);
  if (!A || !B){ out.innerHTML = '<p class="tool-err">Écris chaque nombre comme un entier (5, −2) ou une fraction d\'entiers (3/4, −1/2).</p>'; return; }
  if (A.err || B.err){ out.innerHTML = '<p class="tool-err">' + esc(A.err || B.err) + '.</p>'; return; }
  var r = fracSteps(A, fxOp, B);
  out.innerHTML = r.err ? '<p class="tool-err">' + esc(r.err) + '.</p>' : r.html;
}
function fxSetOp(op){
  fxOp = op;
  each(document.querySelectorAll('#fx .fx-ops button'), function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-op') === op ? 'true' : 'false'); });
}
if ($('fx')){
  each(document.querySelectorAll('#fx .fx-ops button'), function(b){ b.addEventListener('click', function(){ fxSetOp(b.getAttribute('data-op')); fxRun(); }); });
  $('fx-a').addEventListener('input', fxRun); $('fx-b').addEventListener('input', fxRun);
  each(document.querySelectorAll('#fx-pre button'), function(b){
    b.addEventListener('click', function(){ $('fx-a').value = b.getAttribute('data-a'); $('fx-b').value = b.getAttribute('data-b'); fxSetOp(b.getAttribute('data-op')); fxRun(); });
  });
  fxRun();
}

/* ---------- Outil 2 : simplifier une racine ---------- */
function R(x){ return '√<span class="rt">' + x + '</span>'; }
function rootSplit(n){ var k = Math.floor(Math.sqrt(n)); while (k > 1 && n % (k * k) !== 0) k--; return {k:k, m:n / (k * k)}; }
function rxRun(){
  var out = $('rx-out'), raw = $('rx-n').value.replace(/\s+/g, '');
  if (!/^\d{1,7}$/.test(raw) || +raw === 0){ out.innerHTML = '<p class="tool-err">Écris un entier positif, sans virgule (jusqu\'à 9 999 999).</p>'; return; }
  var n = +raw, s = rootSplit(n), k = s.k, m = s.m, sq = [], i;
  for (i = 2; i * i <= n; i++) if (n % (i * i) === 0) sq.push(i * i);
  var h = '';
  if (m === 1){
    h = '<div class="steps"><span class="op"></span><span>' + R(n) + ' = ' + k + '</span><span class="why">' + n + ' est un carré parfait : ' + k + '² = ' + n + '. Sa racine est un entier.</span></div>';
  } else if (k === 1){
    var tried = [];
    for (i = 2; i * i <= n && tried.length < 8; i++) tried.push(i * i);
    h = '<div class="verdict ok"><p><b>' + R(n) + ' est déjà simplifiée.</b> Aucun carré parfait autre que 1 ne divise ' + n + '.</p>' +
        (tried.length ? '<p class="tool-note">Essayés : ' + tried.join(', ') + (tried.length === 8 && (tried.length + 2) * (tried.length + 2) <= n ? '…' : '') + '. Aucun ne divise ' + n + '.</p>' : '') + '</div>';
  } else {
    h = '<p class="tool-note">Carrés parfaits qui divisent ' + n + ' : ' + sq.join(', ') + '. Le plus grand est <b>' + (k * k) + '</b>.</p>' +
      '<div class="steps"><span class="op"></span><span>' + R(n) + '</span>' +
      '<span class="op">=</span><span>' + R((k * k) + ' × ' + m) + '</span><span class="why">' + n + ' = ' + (k * k) + ' × ' + m + ', et ' + (k * k) + ' = ' + k + '² est un carré parfait.</span>' +
      '<span class="op">=</span><span>' + R(k * k) + ' × ' + R(m) + '</span><span class="why">La règle du produit : √(a × b) = √a × √b.</span>' +
      '<span class="op">=</span><span>' + k + R(m) + '</span><span class="why">' + R(k * k) + ' = ' + k + '. Il reste ' + R(m) + ', qui ne se simplifie plus.</span></div>';
    if (sq.length > 1){
      var small = sq[0], ks = Math.round(Math.sqrt(small)), rest = n / small;
      h += '<p class="tool-note">Avec ' + small + ' au lieu de ' + (k * k) + ', tu aurais trouvé ' + ks + R(rest) + ' : juste, mais pas fini, car ' + R(rest) + ' se simplifie encore.</p>';
    }
  }
  out.innerHTML = h;
}
if ($('rx')){
  $('rx-n').addEventListener('input', rxRun);
  each(document.querySelectorAll('#rx-pre button'), function(b){ b.addEventListener('click', function(){ $('rx-n').value = b.getAttribute('data-n'); rxRun(); }); });
  rxRun();
}

/* ---------- Lecteur d'expressions (repris du cours « Le calcul ») ---------- */
function LErr(msg, pos){ this.msg = msg; this.pos = pos; }

  function normalize(s){
    return String(s).replace(/[−–—]/g, '-').replace(/[×·∙]/g, '*')
      .replace(/÷/g, '/').replace(/\*\*/g, '^').replace(/(\d),(\d)/g, '$1.$2');
  }
  function tokenize(s){
    var t = [], i = 0, m;
    while (i < s.length){
      var c = s.charAt(i), rest = s.slice(i);
      if (/\s/.test(c)){ i++; continue; }
      if ((m = rest.match(/^(\d+(\.\d+)?|\.\d+)/))){ t.push({k:'num', v:parseFloat(m[0]), p:i}); i += m[0].length; continue; }
      if (/^sqrt/i.test(rest)){ t.push({k:'sqrt', p:i}); i += 4; continue; }
      if (c === '√'){ t.push({k:'sqrt', p:i}); i++; continue; }
      if (c === '²' || c === '³'){ t.push({k:'sup', v:(c === '²' ? 2 : 3), p:i}); i++; continue; }
      if (/[a-zA-Z]/.test(c)){ t.push({k:'var', n:c.toLowerCase(), p:i}); i++; continue; }
      if ('+-*/^'.indexOf(c) >= 0){ t.push({k:'op', v:c, p:i}); i++; continue; }
      if (c === '(' || c === '['){ t.push({k:'(', p:i}); i++; continue; }
      if (c === ')' || c === ']'){ t.push({k:')', p:i}); i++; continue; }
      if (c === '='){ throw new LErr('le signe = n’a rien à faire ici : utilise l’onglet « Une valeur est-elle solution ? » pour une équation', i); }
      throw new LErr('le symbole « ' + c + ' » n’est pas reconnu', i);
    }
    for (var j = 1; j < t.length; j++){
      if (t[j].k === 'num' && (t[j-1].k === 'var' || t[j-1].k === ')' || t[j-1].k === 'sup' || t[j-1].k === 'num')){
        throw new LErr(t[j-1].k === 'num' ? 'deux nombres se suivent sans opération entre eux'
          : 'un nombre ne peut pas suivre directement une lettre ou une parenthèse : écris 2x plutôt que x2, et x^2 ou x² pour un carré', t[j].p);
      }
    }
    return t;
  }
  function parse(str){
    var s = normalize(str), toks = tokenize(s), k = 0;
    if (!toks.length) throw new LErr('la case est vide', 0);
    function at(kind, v){ var x = toks[k]; return !!x && x.k === kind && (v === undefined || x.v === v); }
    function startsAtom(){ var x = toks[k]; return !!x && (x.k === 'num' || x.k === 'var' || x.k === '(' || x.k === 'sqrt'); }
    function pExpr(){
      var a = pTerm();
      while (at('op', '+') || at('op', '-')){ var o = toks[k++].v; a = {t:o, a:a, b:pTerm()}; }
      return a;
    }
    function pTerm(){
      var a = pUnary();
      for (;;){
        if (at('op', '*') || at('op', '/')){ var o = toks[k++].v; a = {t:o, a:a, b:pUnary()}; }
        else if (startsAtom()){ a = {t:'*', a:a, b:pPow()}; }
        else break;
      }
      return a;
    }
    function pUnary(){
      if (at('op', '-')){ k++; return {t:'neg', a:pUnary()}; }
      if (at('op', '+')){ k++; return pUnary(); }
      return pPow();
    }
    function pPow(){
      var a = pPost();
      if (at('op', '^')){ k++; a = {t:'^', a:a, b:pUnary()}; }
      return a;
    }
    function pPost(){
      var a = pAtom();
      while (at('sup')){ a = {t:'^', a:a, b:{t:'num', v:toks[k++].v}}; }
      return a;
    }
    function pAtom(){
      var x = toks[k];
      if (!x) throw new LErr('l’expression s’arrête trop tôt : il manque quelque chose à la fin', s.length);
      if (x.k === 'num'){ k++; return {t:'num', v:x.v}; }
      if (x.k === 'var'){ k++; return {t:'var', n:x.n}; }
      if (x.k === '('){
        k++; var e = pExpr();
        if (!at(')')) throw new LErr('une parenthèse ouverte n’est pas refermée', toks[k] ? toks[k].p : s.length);
        k++; return e;
      }
      if (x.k === 'sqrt'){ k++; return {t:'sqrt', a:(at('(') ? pAtom() : pPost())}; }
      if (x.k === ')') throw new LErr('il y a une parenthèse fermante de trop, ou rien entre deux parenthèses', x.p);
      if (x.k === 'sup') throw new LErr('un exposant doit suivre un nombre, une lettre ou une parenthèse', x.p);
      throw new LErr('il manque un nombre ou une lettre avant « ' + (x.v || '') + ' »', x.p);
    }
    var root = pExpr();
    if (k < toks.length){
      var x = toks[k];
      throw new LErr(x.k === ')' ? 'il y a une parenthèse fermante de trop' : 'il y a un symbole en trop', x.p);
    }
    root._src = s;
    return root;
  }
  function ev(n, env){
    switch (n.t){
      case 'num': return n.v;
      case 'var': return env[n.n];
      case 'neg': return -ev(n.a, env);
      case '+': return ev(n.a, env) + ev(n.b, env);
      case '-': return ev(n.a, env) - ev(n.b, env);
      case '*': return ev(n.a, env) * ev(n.b, env);
      case '/': var d = ev(n.b, env); if (!isFinite(d) || Math.abs(d) < 1e-12) return NaN; return ev(n.a, env) / d;
      case '^': return Math.pow(ev(n.a, env), ev(n.b, env));
      case 'sqrt': var v = ev(n.a, env); return (v < 0) ? NaN : Math.sqrt(v);
    }
    return NaN;
  }
  function vars(n, acc){
    if (n.t === 'var'){ if (acc.indexOf(n.n) < 0) acc.push(n.n); }
    else if (n.t !== 'num'){ vars(n.a, acc); if (n.b) vars(n.b, acc); }
    return acc;
  }
  function fmtNum(v){
    if (Math.abs(v - Math.round(v)) < 1e-9 * Math.max(1, Math.abs(v))) v = Math.round(v);
    var str = Number.isInteger(v) ? String(v) : String(parseFloat(v.toPrecision(10)));
    if (/e/.test(str)) str = v.toPrecision(6);
    return str.replace('-', '−').replace('.', ',');
  }
  function sup(e){
    if (e.t === 'num' && e.v === 2) return '²';
    if (e.t === 'num' && e.v === 3) return '³';
    return '^' + ((e.t === 'num' || e.t === 'var') ? pr(e, 9) : '(' + pr(e, 0) + ')');
  }
  function pr(n, p){
    var r, q;
    switch (n.t){
      case 'num': return fmtNum(n.v);
      case 'var': return n.n;
      case 'sqrt': return '√(' + pr(n.a, 0) + ')';
      case '+': q = 1; r = pr(n.a, 1) + ' + ' + pr(n.b, 1.1); break;
      case '-': q = 1; r = pr(n.a, 1) + ' − ' + pr(n.b, 1.1); break;
      case '*': q = 2; r = pr(n.a, 2) + ' × ' + pr(n.b, 2.1); break;
      case '/': q = 2; r = pr(n.a, 2) + (((n.a.t === 'num' || n.a.t === 'var') && (n.b.t === 'num' || n.b.t === 'var')) ? '/' : ' / ') + pr(n.b, 2.1); break;
      case 'neg': q = 2; r = '−' + pr(n.a, 3); break;
      case '^': q = 4; r = pr(n.a, 4.1) + sup(n.b); break;
    }
    return q < p ? '(' + r + ')' : r;
  }
  function close(a, b){ return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)); }
  function envStr(env, vs){ return vs.map(function(v){ return v + ' = ' + fmtNum(env[v]); }).join(', '); }
  function errHtml(where, e, raw){
    if (!(e instanceof LErr)) throw e;
    var s = normalize(raw), near = s.slice(Math.max(0, e.pos - 6), e.pos + 6).trim();
    return '<p class="err">' + esc(where) + ' : ' + esc(e.msg) + (near ? ' (près de « ' + esc(near) + ' »)' : '') + '.</p>';
  }

  

/* ---------- Entraînement corrigé ---------- */
/* forme : remarques sur ce qui n'est pas fini dans une réponse juste */
function hasRoot(n){ if (!n || n.t === 'num' || n.t === 'var') return false; if (n.t === 'sqrt') return true; return hasRoot(n.a) || hasRoot(n.b); }
function isInt(v){ return isFinite(v) && Math.abs(v - Math.round(v)) < 1e-9; }
/* aplatit une somme en termes signés */
function terms(n, sgn, out){
  if (n.t === '+'){ terms(n.a, sgn, out); terms(n.b, sgn, out); }
  else if (n.t === '-'){ terms(n.a, sgn, out); terms(n.b, -sgn, out); }
  else if (n.t === 'neg') terms(n.a, -sgn, out);
  else out.push({n:n, s:sgn});
  return out;
}
/* famille d'un terme : '' sans racine, sinon le nombre sous la racine ; coefficient entier si lisible */
function family(n){
  var roots = [];
  (function walk(x){ if (!x || x.t === 'num') return; if (x.t === 'sqrt'){ roots.push(ev(x.a, {})); return; } walk(x.a); walk(x.b); })(n);
  if (!roots.length) return '';
  if (roots.length === 1) return 'r' + roots[0];
  return '?';
}
function intCoef(n){
  if (n.t === 'num') return isInt(n.v) ? Math.round(n.v) : null;
  if (n.t === 'sqrt') return 1;
  if (n.t === 'neg') return intCoef(n.a);
  if (n.t === '*'){
    if (n.a.t === 'num' && n.b.t === 'sqrt') return isInt(n.a.v) ? Math.round(n.a.v) : null;
    if (n.b.t === 'num' && n.a.t === 'sqrt') return isInt(n.b.v) ? Math.round(n.b.v) : null;
  }
  return null;
}
function formIssues(T){
  var iss = [];
  function add(s){ if (iss.indexOf(s) < 0) iss.push(s); }
  (function walk(n){
    if (!n || n.t === 'num' || n.t === 'var') return;
    if (n.t === 'sqrt'){
      var v = ev(n.a, {});
      if (isInt(v) && v > 0){
        var s = rootSplit(Math.round(v));
        if (s.m === 1) add('√' + Math.round(v) + ' est un entier : il vaut ' + s.k + '.');
        else if (s.k > 1) add('√' + Math.round(v) + ' se simplifie : ' + Math.round(v) + ' contient le carré ' + (s.k * s.k) + ' (section 2.4).');
      } else if (!isInt(v)) add('Il reste une fraction sous une racine : sépare-la avec √(a/b) = √a/√b, puis enlève la racine du dénominateur.');
      walk(n.a); return;
    }
    if (n.t === '/'){
      if (hasRoot(n.b)) add('Il reste une racine au dénominateur (section 2.5).');
      var dv = ev(n.b, {});
      if (!hasRoot(n.b) && dv < 0) add('Le dénominateur est négatif : écris le signe moins devant la fraction.');
      if (!hasRoot(n.b) && isInt(dv) && Math.abs(dv) > 1){
        var tt = terms(n.a, 1, []), g = Math.round(Math.abs(dv)), ok = true;
        tt.forEach(function(t){ var c = intCoef(t.n); if (c === null) ok = false; else g = gcd(g, c); });
        if (ok && g > 1) add('La fraction se simplifie encore par ' + g + ' : ' + g + ' divise le dénominateur et chaque terme du numérateur.');
      }
      if (n.a.t === '/' || n.b.t === '/') add('Il reste une fraction de fractions : calcule la division (section 1.4).');
    }
    if (n.t === '*' && hasRoot(n.a) && hasRoot(n.b)) add('Il reste un produit de racines : calcule-le avec √a × √b = √(ab).');
    if (n.t === '^') add('Il reste une puissance à calculer.');
    walk(n.a); walk(n.b);
  })(T);
  if (!hasRoot(T)){
    var simple = function(x){ if (x.t === 'neg') x = x.a; if (x.t === 'num') return isInt(x.v); if (x.t === '/'){ var a = x.a.t === 'neg' ? x.a.a : x.a; return a.t === 'num' && x.b.t === 'num' && isInt(a.v) && isInt(x.b.v); } return false; };
    if (!simple(T)) add('Il reste un calcul à finir : donne le résultat comme un seul entier ou une seule fraction irréductible.');
  }
  var fam = {};
  terms(T, 1, []).forEach(function(t){ var f = family(t.n); fam[f] = (fam[f] || 0) + 1; });
  Object.keys(fam).forEach(function(f){
    if (f === '?' || fam[f] < 2) return;
    add(f === '' ? 'Il reste plusieurs nombres sans racine à additionner : regroupe-les en un seul (section 3.1).'
                 : 'Il reste plusieurs multiples de √' + f.slice(1) + ' : regroupe-les en un seul (section 3.1).');
  });
  return iss;
}

var EX = [
  {q:'[[2|3]] + [[1|4]]', v:'2/3+1/4', a:'[[11|12]]', h:'Dénominateur commun 12.', tag:'fractions'},
  {q:'[[3|4]] − [[5|6]]', v:'3/4-5/6', a:'−[[1|12]]', h:'Dénominateur commun 12. Le résultat est négatif.', tag:'fractions'},
  {q:'2 − [[7|3]]', v:'2-7/3', a:'−[[1|3]]', h:'Écris 2 avec le dénominateur 3.', tag:'fractions'},
  {q:'[[6|5]] × [[10|9]]', v:'6/5*10/9', a:'[[4|3]]', h:'Simplifie avant de multiplier : 6 et 9 ont le facteur 3, 10 et 5 le facteur 5.', tag:'fractions'},
  {q:'[[3|4]] ÷ [[9|2]]', v:'(3/4)/(9/2)', a:'[[1|6]]', h:'Multiplie par l\'inverse de 9/2.', tag:'fractions'},
  {q:'−[[2|3]] − [[1|6]]', v:'-2/3-1/6', a:'−[[5|6]]', h:'Dénominateur commun 6. Deux nombres négatifs : le résultat est plus négatif encore.', tag:'fractions'},
  {q:'√{48}', v:'sqrt(48)', a:'4√{3}', h:'Cherche le plus grand carré qui divise 48 : essaie 16.', tag:'racines'},
  {q:'√{27} + √{12}', v:'sqrt(27)+sqrt(12)', a:'5√{3}', h:'Simplifie chaque racine : ce sont deux multiples de √3.', tag:'racines'},
  {q:'√{6} × √{2}', v:'sqrt(6)*sqrt(2)', a:'2√{3}', h:'√6 × √2 = √12, puis simplifie √12.', tag:'racines'},
  {q:'(3√{2})²', v:'(3sqrt(2))^2', a:'18', h:'(k√m)² = k² × m.', tag:'racines'},
  {q:'[[6|√{3}]]', v:'6/sqrt(3)', a:'2√{3}', h:'Multiplie en haut et en bas par √3, puis simplifie.', tag:'racines'},
  {q:'[[√{2}|2]] + [[√{2}|4]]', v:'sqrt(2)/2+sqrt(2)/4', a:'[[3√{2}|4]]', h:'Une moitié de √2 plus un quart de √2 : additionne les coefficients 1/2 et 1/4.', tag:'mélange'},
  {q:'1 − [[√{3}|2]] + [[1|2]] + √{3}', v:'1-sqrt(3)/2+1/2+sqrt(3)', a:'[[3|2]] + [[√{3}|2]], ou [[3 + √{3}|2]]', h:'Deux familles : 1 et 1/2 d\'un côté ; −1/2 et 1 comme coefficients de √3 de l\'autre.', tag:'mélange'},
  {q:'(−[[√{3}|2]])² + ([[1|2]])²', v:'(-sqrt(3)/2)^2+(1/2)^2', a:'1', h:'Chaque carré est une fraction sans racine (section 3.3).', tag:'mélange'},
  {q:'[[1|√{3}]] + √{3}', v:'1/sqrt(3)+sqrt(3)', a:'[[4√{3}|3]]', h:'Enlève d\'abord la racine du dénominateur : 1/√3 = √3/3.', tag:'mélange'},
  {q:'(1 − √{2})²', v:'(1-sqrt(2))^2', a:'3 − 2√{2}', h:'Identité (a − b)² = a² − 2ab + b², avec a = 1 et b = √2.', tag:'mélange'}
];
function mac(s){ return s.replace(/√\{([^}]*)\}/g, '√<span class="rt">$1</span>').replace(/\[\[([^|\]]*)\|([^\]]*)\]\]/g, '<span class="q"><span>$1</span><span>$2</span></span>'); }
function exCheck(i){
  var e = EX[i], raw = $('ex-in-' + i).value, out = $('ex-fb-' + i), T, v, want = ev(parse(e.v), {});
  if (!raw.trim()){ out.innerHTML = '<p class="tool-err">Écris ta réponse dans la case.</p>'; return; }
  try { T = parse(raw); } catch (err){ out.innerHTML = errHtml('Ta réponse', err, raw); return; }
  if (vars(T, []).length){ out.innerHTML = '<p class="tool-err">Ta réponse contient une lettre : écris seulement des nombres, des fractions et des racines (sqrt).</p>'; return; }
  v = ev(T, {});
  var read = '<p class="tool-note">Je lis : <span class="mw">' + esc(pr(T, 0)) + '</span></p>';
  if (!isFinite(v)){ out.innerHTML = '<div class="verdict ko"><p>Ta réponse n\'est pas un nombre réel (division par 0, ou racine d\'un nombre négatif).</p></div>' + read; return; }
  if (!close(v, want)){
    out.innerHTML = '<div class="verdict ko"><p><b>Pas égal.</b> Ta réponse vaut environ ' + fmtNum(v) + ', le calcul demandé environ ' + fmtNum(want) + '.</p>' +
      '<details class="hint"><summary>Un indice</summary><div>' + mac(e.h) + '</div></details></div>' + read;
    $('ex-item-' + i).setAttribute('data-ok', '0');
  } else {
    var iss = formIssues(T);
    if (iss.length){
      out.innerHTML = '<div class="verdict mid"><p><b>La valeur est juste, mais la forme n\'est pas finie.</b></p><ul>' + iss.map(function(s){ return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' + read;
      $('ex-item-' + i).setAttribute('data-ok', '0');
    } else {
      out.innerHTML = '<div class="verdict ok"><p><b>Juste.</b> Forme attendue : <span class="mr">' + mac(e.a) + '</span>.</p></div>';
      $('ex-item-' + i).setAttribute('data-ok', '1');
    }
  }
  var n = document.querySelectorAll('.ex-item[data-ok="1"]').length;
  $('ex-score').textContent = n ? n + ' sur ' + EX.length + ' réussis.' : '';
}
if ($('ex-list')){
  var h = '';
  EX.forEach(function(e, i){
    h += '<div class="ex-item" id="ex-item-' + i + '"><p class="ex-q"><span class="ex-n">' + (i + 1) + '.</span><span class="mr">' + mac(e.q) + '</span><span class="ex-tag">' + e.tag + '</span></p>' +
      '<div class="ex-in"><input id="ex-in-' + i + '" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Ta réponse à l\'exercice ' + (i + 1) + '"><button type="button" data-i="' + i + '">Vérifier</button></div>' +
      '<div class="ex-fb" id="ex-fb-' + i + '" aria-live="polite"></div></div>';
  });
  $('ex-list').innerHTML = h + '<p class="ex-score" id="ex-score" aria-live="polite"></p>';
  each(document.querySelectorAll('#ex-list .ex-in button'), function(b){ b.addEventListener('click', function(){ exCheck(+b.getAttribute('data-i')); }); });
  EX.forEach(function(e, i){ $('ex-in-' + i).addEventListener('keydown', function(ev2){ if (ev2.key === 'Enter'){ ev2.preventDefault(); exCheck(i); } }); });
}

window.__rac = {fracSteps: fracSteps, rootSplit: rootSplit, parse: parse, ev: ev, formIssues: formIssues, EX: EX, exCheck: exCheck};
})();
