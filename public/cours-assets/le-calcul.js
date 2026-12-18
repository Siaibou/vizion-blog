(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };
  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  /* ================= Test de positionnement ================= */
  var QUIZ = [
    {q:'<span class="mr">2 + 3 × 4</span> =', c:['20','14','24'], a:1, sec:'p1-prio', t:'1.1 Les priorités de calcul',
     ok:'La multiplication passe avant l’addition : 2 + 12 = 14.',
     ko:['Tu as calculé 2 + 3 en premier. La multiplication passe avant l’addition : 2 + 12 = 14.', '', 'La multiplication passe avant l’addition : 3 × 4 = 12, puis 2 + 12 = 14.']},
    {q:'<span class="mr">10 − 4 − 3</span> =', c:['9','3','17'], a:1, sec:'p1-prio', t:'1.1 Les priorités de calcul',
     ok:'De gauche à droite : 10 − 4 = 6, puis 6 − 3 = 3.',
     ko:['Tu as calculé 4 − 3 en premier. Les soustractions se font de gauche à droite : 10 − 4 = 6, puis 6 − 3 = 3.', '', 'Les deux nombres sont soustraits : 10 − 4 = 6, puis 6 − 3 = 3.']},
    {q:'<span class="mr">−2 − 5</span> =', c:['−7','3','−3','7'], a:0, sec:'p1-rel', t:'1.2 Les nombres relatifs',
     ok:'Tu dois 2 €, tu dépenses encore 5 € : tu dois 7 €.',
     ko:['', 'Tu dois 2 €, et tu dépenses encore 5 € : tu dois 7 €. Le résultat est −7.', 'Les deux nombres vont dans le même sens : une dette de 2, plus une dépense de 5, donne −7.', 'Tu dois 2 €, et tu dépenses encore 5 € : tu dois 7 €, donc −7.']},
    {q:'<span class="mr">(−3) × (−5)</span> =', c:['−15','15','−8'], a:1, sec:'p1-rel', t:'1.2 Les nombres relatifs',
     ok:'Deux facteurs négatifs donnent un produit positif.',
     ko:['Deux facteurs de même signe donnent un produit positif : (−3) × (−5) = 15.', '', 'C’est une multiplication, pas une addition : 3 × 5 = 15, et moins par moins donne plus.']},
    {q:'<span class="mr">10 − (3 − 1)</span> =', c:['6','8','12'], a:1, sec:'p1-rel', t:'1.2 Les nombres relatifs',
     ok:'La parenthèse vaut 2, et 10 − 2 = 8.',
     ko:['La parenthèse vaut 3 − 1 = 2, donc le résultat est 10 − 2 = 8. En enlevant la parenthèse, il faut changer tous ses signes : 10 − 3 + 1.', '', 'La parenthèse vaut 2, et on la soustrait : 10 − 2 = 8.']},
    {q:'<span class="mr">1/2 + 1/3</span> =', c:['2/5','5/6','1/6'], a:1, sec:'p1-frac', t:'1.3 Les fractions',
     ok:'Avec un dénominateur commun : 3/6 + 2/6 = 5/6.',
     ko:['On n’additionne pas les numérateurs et les dénominateurs entre eux. Avec un dénominateur commun : 3/6 + 2/6 = 5/6. D’ailleurs, 2/5 est plus petit que 1/2 : impossible.', '', '1/6 est le produit 1/2 × 1/3. Pour l’addition, il faut un dénominateur commun : 3/6 + 2/6 = 5/6.']},
    {q:'<span class="mr">2/3 ÷ 4/5</span> =', c:['8/15','5/6','6/5'], a:1, sec:'p1-frac', t:'1.3 Les fractions',
     ok:'On multiplie par l’inverse : 2/3 × 5/4 = 10/12 = 5/6.',
     ko:['8/15 est le produit 2/3 × 4/5. Diviser par 4/5, c’est multiplier par son inverse, 5/4 : 2/3 × 5/4 = 10/12 = 5/6.', '', 'Tu as retourné la mauvaise fraction. On garde 2/3, et on multiplie par l’inverse de 4/5 : 2/3 × 5/4 = 10/12 = 5/6.']},
    {q:'<span class="mr">−3²</span> =', c:['9','−9','−6'], a:1, sec:'p1-pui', t:'1.4 Les puissances',
     ok:'Le carré ne porte que sur 3 : −(3 × 3) = −9.',
     ko:['Le carré ne porte que sur 3, pas sur le signe moins : −3² = −(3 × 3) = −9. C’est (−3)² qui vaut 9.', '', '3² veut dire 3 × 3, et non 3 × 2 : −3² = −9.']},
    {q:'<span class="mr">2³ × 2⁴</span> =', c:['2⁷','2¹²','4⁷'], a:0, sec:'p1-pui', t:'1.4 Les puissances',
     ok:'3 facteurs 2, puis 4 facteurs 2 : 7 facteurs en tout.',
     ko:['', 'On compte les facteurs : 3 + 4 = 7, donc 2⁷. On multiplie les exposants seulement pour une puissance de puissance, comme (2³)⁴.', 'La base reste 2 : il y a 3 + 4 = 7 facteurs égaux à 2, donc 2⁷.']},
    {q:'<span class="mr">√(9 + 16)</span> =', c:['7','5','25'], a:1, sec:'p1-rac', t:'1.5 La racine carrée',
     ok:'√25 = 5, car 5² = 25.',
     ko:['La racine d’une somme n’est pas la somme des racines : √(9 + 16) = √25 = 5, alors que √9 + √16 = 7.', '', '25 est ce qu’il y a sous la racine. √25 = 5, car 5² = 25.']}
  ];
  var answers = [];

  function renderQuiz(){
    var box = $('quiz'); if(!box) return;
    box.innerHTML = ''; answers = []; $('quiz-sum').innerHTML = '';
    QUIZ.forEach(function(item, i){
      var d = document.createElement('div'); d.className = 'qz-item';
      d.innerHTML = '<p class="qz-q">' + (i + 1) + '. ' + item.q + '</p><div class="qz-c"></div><p class="qz-fb"></p>';
      var cbox = d.querySelector('.qz-c'), fb = d.querySelector('.qz-fb');
      item.c.forEach(function(choice, j){
        var b = document.createElement('button'); b.type = 'button'; b.textContent = choice;
        b.addEventListener('click', function(){
          if (answers[i] !== undefined) return;
          answers[i] = (j === item.a);
          Array.prototype.forEach.call(cbox.querySelectorAll('button'), function(x, k){
            x.disabled = true;
            if (k === item.a) x.classList.add('ok');
          });
          if (j !== item.a){ b.classList.add('ko'); fb.innerHTML = '<span class="bad">Pas tout à fait.</span> ' + esc(item.ko[j] || ''); }
          else { fb.innerHTML = '<span class="good">Juste.</span> ' + esc(item.ok); }
          summary();
        });
        cbox.appendChild(b);
      });
      box.appendChild(d);
    });
  }
  function summary(){
    var done = 0, good = 0, miss = {}, order = [];
    for (var i = 0; i < QUIZ.length; i++){
      if (answers[i] === undefined) continue;
      done++;
      if (answers[i]) good++;
      else {
        var it = QUIZ[i];
        if (!miss[it.sec]){ miss[it.sec] = {t: it.t, q: []}; order.push(it.sec); }
        miss[it.sec].q.push(i + 1);
      }
    }
    var out = $('quiz-sum');
    if (done < QUIZ.length){ out.innerHTML = ''; return; }
    var h = '<p><b>Score : ' + good + ' sur ' + QUIZ.length + '.</b></p>';
    if (good === QUIZ.length){
      h += '<p>Tout est juste. Lis la partie 1 en diagonale, puis commence vraiment à la partie 2.</p>';
    } else {
      h += '<p>À travailler en priorité :</p><ul>';
      order.forEach(function(sec){
        var m = miss[sec];
        h += '<li><a href="#' + sec + '">' + esc(m.t) + '</a> (question' + (m.q.length > 1 ? 's ' : ' ') + m.q.join(' et ') + ')</li>';
      });
      h += '</ul>';
      h += good <= 5
        ? '<p>Prends le temps de lire toute la partie 1, et de faire ses questions : c’est elle qui rendra la suite facile.</p>'
        : '<p>Lis ces sous-parties en entier ; le reste de la partie 1 peut se lire plus vite.</p>';
    }
    out.innerHTML = h;
  }
  if ($('quiz')){
    renderQuiz();
    $('quiz-reset').addEventListener('click', renderQuiz);
  }

  /* ================= Le carré (a + b)² ================= */
  var ra = $('sq-ra'), rb = $('sq-rb');
  function setR(id, x, y, w, h){ var r = $(id); r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', w); r.setAttribute('height', h); }
  function setT(id, x, y, small){ var t = $(id); t.setAttribute('x', x); t.setAttribute('y', y); t.style.fontSize = small ? '13px' : ''; }
  function sqUpd(){
    var a = +ra.value, b = +rb.value, S = 260, u = S / (a + b), x0 = 30, y0 = 30, A = a * u, B = b * u;
    setR('sq-a2', x0, y0, A, A); setR('sq-ab1', x0 + A, y0, B, A);
    setR('sq-ab2', x0, y0 + A, A, B); setR('sq-b2', x0 + A, y0 + A, B, B);
    setT('sq-t-a2', x0 + A / 2, y0 + A / 2 + 6, A < 34);
    setT('sq-t-ab1', x0 + A + B / 2, y0 + A / 2 + 6, B < 34 || A < 34);
    setT('sq-t-ab2', x0 + A / 2, y0 + A + B / 2 + 6, B < 34 || A < 34);
    setT('sq-t-b2', x0 + A + B / 2, y0 + A + B / 2 + 6, B < 34);
    setT('sq-top-a', x0 + A / 2, 22); setT('sq-top-b', x0 + A + B / 2, 22);
    setT('sq-left-a', 16, y0 + A / 2 + 6); setT('sq-left-b', 16, y0 + A + B / 2 + 6);
    $('sq-va').textContent = a; $('sq-vb').textContent = b;
    var s = a + b;
    $('sq-out').innerHTML =
      '<b>(a + b)²</b><span>= (' + a + ' + ' + b + ')² = ' + s + '² = ' + (s * s) + '</span>' +
      '<b>a² + 2ab + b²</b><span>= ' + (a * a) + ' + ' + (2 * a * b) + ' + ' + (b * b) + ' = ' + (s * s) + '</span>' +
      '<b>a² + b²</b><span>= ' + (a * a + b * b) + ' : il manque 2ab = ' + (2 * a * b) + '</span>';
  }
  if (ra && rb){ ra.addEventListener('input', sqUpd); rb.addEventListener('input', sqUpd); sqUpd(); }

  /* ================= Le labo ================= */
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

  var NICE = [2, 3, -1, 5, -2, 1, 0, 4, -3, 10, 0.5, -0.5, 1.5, 7, -4, 2.5, -7, 6, -6, -10];
  function points(vs){
    var pts = [], i, j, env;
    if (!vs.length) return [{}];
    for (i = 0; i < NICE.length; i++){
      env = {};
      for (j = 0; j < vs.length; j++) env[vs[j]] = NICE[(i + 7 * j) % NICE.length];
      pts.push(env);
    }
    for (i = 0; i < 14; i++){
      env = {};
      for (j = 0; j < vs.length; j++) env[vs[j]] = Math.round((Math.random() * 20 - 10) * 1000) / 1000 + 0.0137;
      pts.push(env);
    }
    return pts;
  }

  function runCmp(){
    var out = $('out-cmp'), rawA = $('lab-a').value, rawB = $('lab-b').value, A, B;
    try { A = parse(rawA); } catch (e){ out.innerHTML = errHtml('Expression de départ', e, rawA); return; }
    try { B = parse(rawB); } catch (e){ out.innerHTML = errHtml('Ton résultat', e, rawB); return; }
    var vs = vars(B, vars(A, [])).sort();
    if (vs.length > 4){ out.innerHTML = '<p class="err">Trop de lettres différentes : quatre au maximum.</p>'; return; }
    if (!vs.length){
      var na = ev(A, {}), nb = ev(B, {});
      if (!isFinite(na) || !isFinite(nb)){ out.innerHTML = '<div class="verdict mid"><p>L’un des deux calculs n’a pas de sens (division par 0, ou racine d’un nombre négatif).</p></div>'; return; }
      out.innerHTML = (close(na, nb)
        ? '<div class="verdict ok"><p><b>Les deux calculs donnent le même nombre : ' + fmtNum(na) + '.</b></p></div>'
        : '<div class="verdict ko"><p><b>Les deux calculs diffèrent</b> : le premier vaut ' + fmtNum(na) + ', le second ' + fmtNum(nb) + '.</p></div>');
      return;
    }
    var pts = points(vs), tested = 0, bad = null, undef = [];
    for (var i = 0; i < pts.length; i++){
      var a = ev(A, pts[i]), b = ev(B, pts[i]), fa = isFinite(a), fb = isFinite(b);
      if (!fa && !fb) continue;
      if (fa !== fb){ if (undef.length < 3) undef.push({env:pts[i], which:(fa ? 'B' : 'A'), val:(fa ? a : b)}); continue; }
      tested++;
      if (!close(a, b)){ bad = {env:pts[i], a:a, b:b}; break; }
    }
    var read = '<p class="read">Je lis : départ = <span class="mw">' + esc(pr(A, 0)) + '</span> ; résultat = <span class="mw">' + esc(pr(B, 0)) + '</span>.</p>';
    var h;
    if (bad){
      h = '<div class="verdict ko"><p><b>Ces deux expressions ne sont pas égales.</b></p>' +
          '<p>Pour <span class="mw">' + esc(envStr(bad.env, vs)) + '</span> : l’expression de départ vaut <b>' + fmtNum(bad.a) + '</b>, ton résultat vaut <b>' + fmtNum(bad.b) + '</b>.</p>' +
          '<p>Refais les deux calculs à la main avec cette valeur : tu verras à quelle étape ils se séparent.</p></div>';
    } else if (!tested){
      h = '<div class="verdict mid"><p>Je n’ai trouvé aucune valeur pour laquelle les deux expressions existent toutes les deux.</p></div>';
    } else if (undef.length){
      var u = undef[0], who = (u.which === 'A') ? 'l’expression de départ n’est pas définie' : 'ton résultat n’est pas défini', other = (u.which === 'A') ? 'ton résultat' : 'l’expression de départ';
      h = '<div class="verdict mid"><p><b>Égales partout où les deux existent.</b></p>' +
          '<p>Mais pour <span class="mw">' + esc(envStr(u.env, vs)) + '</span>, ' + who + ' (division par 0, ou racine d’un nombre négatif), alors que ' + other + ' vaut ' + fmtNum(u.val) + '.</p>' +
          '<p>Les deux expressions sont égales, sauf pour cette valeur interdite (partie 6.6).</p></div>';
    } else {
      h = '<div class="verdict ok"><p><b>Égales pour les ' + tested + ' valeurs testées.</b></p><p>Ton calcul est très probablement juste.</p></div>';
    }
    out.innerHTML = h + read;
  }

  function runSol(){
    var out = $('out-sol'), raw = $('lab-eq').value, parts = normalize(raw).split('='), L, R;
    if (parts.length !== 2){ out.innerHTML = '<p class="err">Une équation contient exactement un signe =.</p>'; return; }
    try { L = parse(parts[0]); } catch (e){ out.innerHTML = errHtml('Côté gauche', e, parts[0]); return; }
    try { R = parse(parts[1]); } catch (e){ out.innerHTML = errHtml('Côté droit', e, parts[1]); return; }
    var vs = vars(R, vars(L, []));
    for (var i = 0; i < vs.length; i++){
      if (vs[i] !== 'x'){ out.innerHTML = '<p class="err">L’inconnue doit s’appeler x : la lettre « ' + esc(vs[i]) + ' » n’est pas permise ici.</p>'; return; }
    }
    var vals = $('lab-vals').value.split(';').map(function(v){ return v.trim(); }).filter(function(v){ return v.length; });
    if (!vals.length){ out.innerHTML = '<p class="err">Écris au moins une valeur de x à tester.</p>'; return; }
    var h = '';
    for (i = 0; i < vals.length; i++){
      var V, v;
      try { V = parse(vals[i]); } catch (e){ h += errHtml('Valeur « ' + vals[i] + ' »', e, vals[i]); continue; }
      if (vars(V, []).length){ h += '<p class="err">La valeur « ' + esc(vals[i]) + ' » contient une lettre : écris un nombre.</p>'; continue; }
      v = ev(V, {});
      if (!isFinite(v)){ h += '<p class="err">La valeur « ' + esc(vals[i]) + ' » n’est pas un nombre réel.</p>'; continue; }
      var shown = 'x = ' + esc(pr(V, 0)) + (V.t === 'num' ? '' : ' (soit ' + fmtNum(v) + ')');
      var l = ev(L, {x:v}), r = ev(R, {x:v});
      if (!isFinite(l) || !isFinite(r)){
        h += '<div class="verdict mid"><p><span class="mr">' + shown + '</span> : l’équation n’a pas de sens pour cette valeur (division par 0, ou racine d’un nombre négatif). C’est une valeur interdite : elle ne peut pas être solution.</p></div>';
      } else if (close(l, r)){
        h += '<div class="verdict ok"><p><span class="mr">' + shown + '</span> : à gauche ' + fmtNum(l) + ', à droite ' + fmtNum(r) + '. <b>C’est une solution.</b></p></div>';
      } else {
        h += '<div class="verdict ko"><p><span class="mr">' + shown + '</span> : à gauche ' + fmtNum(l) + ', à droite ' + fmtNum(r) + '. <b>Ce n’est pas une solution.</b></p></div>';
      }
    }
    h += '<p class="read">Je lis : <span class="mw">' + esc(pr(L, 0)) + ' = ' + esc(pr(R, 0)) + '</span>. Ce test vérifie les valeurs que tu proposes ; il ne dit pas si tu les as toutes trouvées.</p>';
    out.innerHTML = h;
  }

  function showTab(which){
    var cmp = (which === 'cmp');
    $('tab-cmp').setAttribute('aria-pressed', cmp ? 'true' : 'false');
    $('tab-sol').setAttribute('aria-pressed', cmp ? 'false' : 'true');
    $('pane-cmp').hidden = !cmp; $('pane-sol').hidden = cmp;
  }
  if ($('lab')){
    $('tab-cmp').addEventListener('click', function(){ showTab('cmp'); });
    $('tab-sol').addEventListener('click', function(){ showTab('sol'); });
    $('go-cmp').addEventListener('click', runCmp);
    $('go-sol').addEventListener('click', runSol);
    ['lab-a', 'lab-b'].forEach(function(id){ $(id).addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); runCmp(); } }); });
    ['lab-eq', 'lab-vals'].forEach(function(id){ $(id).addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); runSol(); } }); });
    Array.prototype.forEach.call(document.querySelectorAll('#pre-cmp button'), function(b){
      b.addEventListener('click', function(){ $('lab-a').value = b.getAttribute('data-a'); $('lab-b').value = b.getAttribute('data-b'); runCmp(); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#pre-sol button'), function(b){
      b.addEventListener('click', function(){ $('lab-eq').value = b.getAttribute('data-e'); $('lab-vals').value = b.getAttribute('data-v'); runSol(); });
    });
    runCmp(); runSol();
  }

  /* Pour les tests automatiques */
  window.__labo = {parse: parse, ev: ev, pr: pr, vars: vars, runCmp: runCmp, runSol: runSol};
})();
