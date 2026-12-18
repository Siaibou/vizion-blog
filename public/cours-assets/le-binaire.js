(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };
var DIG = "0123456789ABCDEF";
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function grp(s, g){
  if (!g || g < 2) return s;
  var out = '', n = s.length;
  for (var i = 0; i < n; i++){ if (i > 0 && (n - i) % g === 0) out += ' '; out += s.charAt(i); }
  return out;
}
function pad(s, n){ while (s.length < n) s = '0' + s; return s; }
function toBase(v, b){ if (v === 0) return '0'; var s = ''; while (v > 0){ s = DIG.charAt(v % b) + s; v = Math.floor(v / b); } return s; }
function nb(v){
  var s = String(Math.abs(v)), out = '';
  for (var i = 0; i < s.length; i++){ if (i > 0 && (s.length - i) % 3 === 0) out += ' '; out += s.charAt(i); }
  return (v < 0 ? '−' : '') + out;
}
function sgn(v){ return String(v).replace('-', '−'); }
function sub(b){ return '<sub>' + b + '</sub>'; }
function bitsSpan(s, g){ return '<span class="bits">' + grp(s, g === undefined ? 4 : g) + '</span>'; }
function s8(u){ return u > 127 ? u - 256 : u; }
function u8(v){ return ((v % 256) + 256) % 256; }
function b8(u){ return pad(u.toString(2), 8); }

/* ---------- questions « Vérifie-toi » ---------- */
each(document.querySelectorAll('.mq'), function(mq){
  var a = +mq.getAttribute('data-a'), fb = mq.querySelector('.mq-fb'), ok = mq.querySelector('.mq-ok');
  if (ok) ok.hidden = true;
  each(mq.querySelectorAll('.mq-c button'), function(b, i){
    b.addEventListener('click', function(){
      if (i === a){ b.classList.add('good'); if (fb) fb.textContent = ''; if (ok) ok.hidden = false; }
      else { b.classList.add('bad'); if (fb) fb.textContent = b.getAttribute('data-fb') || 'Pas tout à fait. Relis la section juste au-dessus, et réessaie.'; }
    });
  });
});

/* ---------- opérations posées (même rendu que les exemples statiques) ---------- */
function poseData(a, b, base, op){
  var n = Math.max(a.length, b.length); a = pad(a, n); b = pad(b, n);
  var res = [], marks = [], steps = [], k, da, db, c = 0, br = 0;
  for (k = 0; k <= n; k++) marks.push('');
  for (k = 0; k < n; k++){
    da = DIG.indexOf(a.charAt(n - 1 - k)); db = DIG.indexOf(b.charAt(n - 1 - k));
    if (op === '+'){
      var s = da + db + c, d = s % base, cn = Math.floor(s / base);
      steps.push({k:k, da:da, db:db, cin:c, s:s, d:d, cout:cn});
      res[k] = d; c = cn; if (c) marks[k + 1] = '1';
    } else {
      var t = da - db - br, bo = t < 0 ? 1 : 0, d2 = t < 0 ? t + base : t;
      if (br) marks[k] = '−1';
      steps.push({k:k, da:da, db:db, bin:br, d:d2, bout:bo});
      res[k] = d2; br = bo;
    }
  }
  return {n:n, a:a, b:b, res:res, marks:marks, cout:(op === '+' ? c : 0), steps:steps};
}
function poseHTML(P, op, group, o){
  o = o || {};
  var n = P.n, upto = (o.upto === undefined ? n : o.upto), i, k, h = [];
  var g = function(i){ return (group > 1 && i > 0 && (n - i) % group === 0) ? 'g' : ''; };
  var anyMark = P.marks.some(function(m){ return m; });
  h.push('<div class="pose-w"><table class="pose">');
  if (anyMark){
    var r = '<tr class="cr"><td class="op"></td><td class="x">' + (op === '+' && upto === n ? P.marks[n] : '') + '</td>';
    for (i = 0; i < n; i++){ k = n - 1 - i; r += '<td class="' + g(i) + '">' + (k <= upto ? P.marks[k] : '') + '</td>'; }
    h.push(r + '<td class="nt">' + (op === '+' ? 'retenues' : 'emprunts') + '</td></tr>');
  }
  var row = function(str, sym, note){
    var r = '<tr><td class="op">' + sym + '</td><td class="x"></td>';
    for (i = 0; i < n; i++){ k = n - 1 - i; r += '<td class="' + g(i) + (o.step && k === upto - 1 ? ' cur' : '') + '">' + str.charAt(i) + '</td>'; }
    return r + '<td class="nt">' + (note || '') + '</td></tr>';
  };
  h.push(row(P.a, '', o.na));
  h.push(row(P.b, op === '+' ? '+' : '−', o.nb));
  var x = '<td class="x"></td>';
  if (P.cout && upto === n) x = o.fixed ? '<td class="x lost" title="retenue sortante">1</td>' : '<td class="x d">1</td>';
  var rr = '<tr class="res"><td class="op"></td>' + x;
  for (i = 0; i < n; i++){
    k = n - 1 - i;
    var vis = k < upto;
    rr += '<td class="d ' + g(i) + (o.step && k === upto - 1 ? ' cur' : '') + (vis ? '' : ' hid') + '">' + (vis ? DIG.charAt(P.res[k]) : '0') + '</td>';
  }
  h.push(rr + '<td class="nt">' + (o.nr || '') + '</td></tr></table></div>');
  return h.join('');
}
function dl(d, base){ return (base === 16 && d > 9) ? DIG.charAt(d) + ' (' + d + ')' : String(d); }
function stepText(st, base, op){
  var pos = 'Position ' + st.k + ' : ';
  if (op === '+'){
    var t = dl(st.da, base) + ' + ' + dl(st.db, base) + (st.cin ? ' + 1 (retenue)' : '') + ' = ' + st.s;
    if (st.s >= base) return pos + t + ', qui atteint la base ' + base + ' : j\'écris ' + st.s + ' − ' + base + ' = ' + dl(st.d, base) + ', je retiens 1.';
    return pos + t + ' : j\'écris ' + dl(st.d, base) + '.';
  }
  var top = st.da - st.bin;
  var tt = dl(st.da, base) + (st.bin ? ' (moins 1 prêté à droite)' : '');
  if (top >= st.db) return pos + tt + ' − ' + dl(st.db, base) + ' = ' + dl(st.d, base) + '.';
  if (st.da === 0 && st.bin) return pos + 'le chiffre du haut vaut 0 et doit déjà 1 : il emprunte à son tour à gauche, et devient ' + base + ' − 1 = ' + dl(base - 1, base) + '. Puis ' + dl(base - 1, base) + ' − ' + dl(st.db, base) + ' = ' + dl(st.d, base) + '.';
  return pos + tt + ' est plus petit que ' + dl(st.db, base) + ' : j\'emprunte 1 à gauche, qui vaut ' + base + ' ici. ' + top + ' + ' + base + ' − ' + st.db + ' = ' + dl(st.d, base) + '.';
}

/* ---------- l'octet ---------- */
function initOctet(root){
  var full = root.getAttribute('data-mode') === 'full', v = +root.getAttribute('data-v') || 0, id = root.id;
  var h = '<p class="lbl">' + (full ? 'Une suite de 8 bits, plusieurs lectures' : 'L\'octet') + '</p><div class="oct-bits">';
  var i;
  for (i = 7; i >= 0; i--) h += '<div class="oct-w">' + (full && i === 7 ? '128 | −128' : (1 << i)) + '</div>';
  for (i = 7; i >= 0; i--) h += '<button type="button" class="oct-b" data-i="' + i + '" aria-label="bit de poids ' + (1 << i) + '"></button>';
  h += '</div><div class="oct-sum" aria-live="polite"></div>';
  if (full) h += '<div class="oct-tools"><button type="button" class="btn ghost" data-t="inv">Inverser les bits</button><button type="button" class="btn ghost" data-t="inc">Ajouter 1</button><button type="button" class="btn ghost" data-t="neg">Opposé (complément à deux)</button><button type="button" class="btn ghost" data-t="zero">Remettre à 0</button></div><div class="tw"><table class="oct-read"></table></div>';
  else h += '<div class="oct-tools"><button type="button" class="btn ghost" data-t="zero">Remettre à 0</button><button type="button" class="btn ghost" data-t="max">Tout à 1</button></div>';
  root.innerHTML = h;
  var btns = root.querySelectorAll('.oct-b'), sum = root.querySelector('.oct-sum'), tab = root.querySelector('.oct-read');
  function render(){
    each(btns, function(b){ var on = (v >> +b.getAttribute('data-i')) & 1; b.textContent = on; b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    var parts = [];
    for (var j = 7; j >= 0; j--) if ((v >> j) & 1) parts.push(1 << j);
    var bits = b8(v);
    sum.innerHTML = bitsSpan(bits) + ' = ' + (parts.length ? parts.join(' + ') + ' = ' : '') + '<b>' + v + '</b>' + ' = (' + toBase(v, 16) + ')' + sub(16) + ' = (' + toBase(v, 8) + ')' + sub(8);
    if (!tab) return;
    var neg = v >= 128, mag = v & 127;
    var sva = neg ? (mag === 0 ? '−0' : '−' + mag) : String(mag);
    var c1 = neg ? (((~v) & 255) === 0 ? '−0' : '−' + ((~v) & 255)) : String(v);
    var c2 = neg ? v - 256 : v;
    var rows = [
      ['non signé', 'somme des poids 128, 64, …, 1', String(v)],
      ['signe et valeur absolue', neg ? 'bit de gauche 1 → négatif ; valeur absolue sur 7 bits : ' + mag : 'bit de gauche 0 → positif', sgn(sva)],
      ['complément à un', neg ? 'négatif : on inverse les bits → ' + b8((~v) & 255).replace(/(\d{4})(\d{4})/, '$1 $2') + ' = ' + ((~v) & 255) : 'positif : se lit normalement', sgn(c1)],
      ['complément à deux', neg ? 'le bit de gauche pèse −128 : −128 + ' + (v - 128) : 'positif : se lit normalement', sgn(c2)],
      ['caractère ASCII', v >= 32 && v < 127 ? 'code ' + v : (v < 32 ? 'caractère de contrôle (invisible)' : 'hors de la table ASCII (au-delà de 127)'), v >= 32 && v < 127 ? '\'' + esc(String.fromCharCode(v)) + '\'' : '—']
    ];
    tab.innerHTML = '<tr><th>convention</th><th>comment on lit</th><th>valeur</th></tr>' + rows.map(function(r){ return '<tr><td>' + r[0] + '</td><td class="how">' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join('');
  }
  each(btns, function(b){ b.addEventListener('click', function(){ v ^= (1 << +b.getAttribute('data-i')); render(); }); });
  each(root.querySelectorAll('[data-t]'), function(b){
    b.addEventListener('click', function(){
      var t = b.getAttribute('data-t');
      if (t === 'inv') v = (~v) & 255; else if (t === 'inc') v = (v + 1) & 255; else if (t === 'neg') v = (256 - v) & 255;
      else if (t === 'zero') v = 0; else if (t === 'max') v = 255;
      render();
    });
  });
  render();
}
each(document.querySelectorAll('.octet'), initOctet);

/* ---------- le compteur kilométrique ---------- */
(function(){
  var root = $('odo'); if (!root) return;
  var base = 2, v = 5, timer = null;
  function wheels(){ return base === 2 ? 8 : 4; }
  root.innerHTML = '<p class="lbl">Le compteur kilométrique</p>'
    + '<div class="row"><span class="seg" role="group" aria-label="Base">' + [2, 8, 10, 16].map(function(b){ return '<button type="button" data-b="' + b + '" aria-pressed="' + (b === 2) + '">base ' + b + '</button>'; }).join('') + '</span></div>'
    + '<div class="odo" aria-live="polite"></div><div class="odo-read"></div>'
    + '<div class="row" style="justify-content:center"><button type="button" class="btn ghost" id="odo-m">− 1</button><button type="button" class="btn" id="odo-p">+ 1</button><button type="button" class="btn ghost" id="odo-a">Compter tout seul</button><button type="button" class="btn ghost" id="odo-z">Remettre à 0</button></div>'
    + '<div class="odo-msg"></div>';
  var box = root.querySelector('.odo'), rd = root.querySelector('.odo-read'), msg = root.querySelector('.odo-msg');
  var prev = '';
  function render(changedAll){
    var w = wheels(), s = pad(toBase(v, base), w), html = '';
    for (var i = 0; i < w; i++){
      var k = w - 1 - i, ch = s.charAt(i);
      var flip = !changedAll && prev.length === w && prev.charAt(i) !== ch;
      html += '<div class="odo-c"><div class="odo-d' + (flip ? ' flip' : '') + '">' + ch + '</div><div class="odo-w">' + Math.pow(base, k) + '</div></div>';
    }
    box.innerHTML = html;
    var terms = [];
    for (var j = 0; j < w; j++){ var d = DIG.indexOf(s.charAt(j)); if (d) terms.push((base === 16 && d > 9 ? DIG.charAt(d) + '(' + d + ')' : d) + ' × ' + Math.pow(base, w - 1 - j)); }
    rd.innerHTML = '(' + s + ')' + sub(base) + ' = ' + (terms.length ? terms.join(' + ') : '0') + ' = <b>' + v + '</b> en décimal';
    prev = s;
  }
  function step(d){
    var max = Math.pow(base, wheels());
    var nv = v + d;
    msg.innerHTML = '';
    if (nv >= max){ nv = 0; msg.innerHTML = '<div class="msg meh">Toutes les roues sont repassées à 0 : la retenue est sortie à gauche et s\'est perdue. C\'est la retenue sortante de la section 5.</div>'; }
    if (nv < 0){ nv = max - 1; msg.innerHTML = '<div class="msg meh">Le compteur est passé de 0 à son maximum, comme un compteur qu\'on ferait reculer.</div>'; }
    v = nv; render(false);
  }
  function stop(){ if (timer){ clearInterval(timer); timer = null; $('odo-a').textContent = 'Compter tout seul'; } }
  $('odo-p').addEventListener('click', function(){ step(1); });
  $('odo-m').addEventListener('click', function(){ step(-1); });
  $('odo-z').addEventListener('click', function(){ stop(); v = 0; msg.innerHTML = ''; render(true); });
  $('odo-a').addEventListener('click', function(){
    if (timer){ stop(); return; }
    $('odo-a').textContent = 'Arrêter';
    timer = setInterval(function(){ step(1); }, 650);
  });
  each(root.querySelectorAll('.seg button'), function(b){
    b.addEventListener('click', function(){
      stop();
      base = +b.getAttribute('data-b');
      each(root.querySelectorAll('.seg button'), function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      v = base === 2 ? 5 : (base === 16 ? 250 : (base === 8 ? 60 : 995));
      msg.innerHTML = ''; prev = ''; render(true);
    });
  });
  render(true);
})();

/* ---------- le convertisseur ---------- */
(function(){
  var root = $('conv'); if (!root) return;
  root.innerHTML = '<p class="lbl">Le convertisseur</p>'
    + '<div class="row"><label class="fld" style="flex:2 1 180px">nombre<input id="cv-in" type="text" value="1495" autocomplete="off" spellcheck="false"></label>'
    + '<label class="fld" style="flex:1 1 120px">écrit en base<select id="cv-b"><option value="2">2</option><option value="8">8</option><option value="10" selected>10</option><option value="16">16</option></select></label></div>'
    + '<div class="row"><span class="note" style="margin:0">Divisions successives vers la base :</span><span class="seg" id="cv-t" role="group" aria-label="Base cible des divisions"><button type="button" data-b="2" aria-pressed="true">2</button><button type="button" data-b="8" aria-pressed="false">8</button><button type="button" data-b="16" aria-pressed="false">16</button></span></div>'
    + '<div class="out" id="cv-out" aria-live="polite"></div>';
  var inp = $('cv-in'), sel = $('cv-b'), out = $('cv-out'), target = 2;
  function groupsHTML(bits, size){
    var p = (size - bits.length % size) % size, s = pad(bits, bits.length + p), h = '<div class="grp">';
    for (var i = 0; i < s.length; i += size){
      var ch = s.substr(i, size), shown = '';
      for (var j = 0; j < size; j++) shown += (i + j < p) ? '<span class="pad">' + ch.charAt(j) + '</span>' : ch.charAt(j);
      h += '<span class="gcell"><span class="gb">' + shown + '</span><span class="gd">' + DIG.charAt(parseInt(ch, 2)) + '</span></span>';
    }
    return h + '</div>';
  }
  function run(){
    var b = +sel.value, raw = inp.value.replace(/\s+/g, '').toUpperCase();
    if (!raw){ out.innerHTML = ''; return; }
    var ok = raw.split('').every(function(c){ var d = DIG.indexOf(c); return d >= 0 && d < b; });
    if (!ok){ out.innerHTML = '<div class="msg ko">« ' + esc(raw) + ' » n\'est pas un nombre en base ' + b + '. En base ' + b + ', les chiffres vont de 0 à ' + DIG.charAt(b - 1) + '.</div>'; return; }
    var v = parseInt(raw, b);
    if (v > 4294967295){ out.innerHTML = '<div class="msg ko">Nombre trop grand pour ce laboratoire (32 bits au maximum).</div>'; return; }
    var bin = toBase(v, 2), h = '<div class="cv-grid">';
    h += '<b>base 10</b><span>' + nb(v) + '</span>';
    h += '<b>base 2</b><span>' + grp(bin, 4) + '</span>';
    h += '<b>base 8</b><span>' + toBase(v, 8) + '</span>';
    h += '<b>base 16</b><span>' + toBase(v, 16) + '</span></div>';
    if (bin.length <= 24){
      h += '<p class="grpt">paquets de 3 bits → (' + toBase(v, 8) + ')' + sub(8) + '</p>' + groupsHTML(bin, 3);
      h += '<p class="grpt">paquets de 4 bits → (' + toBase(v, 16) + ')' + sub(16) + '</p>' + groupsHTML(bin, 4);
    }
    var rows = '', q = v, guard = 0;
    if (q === 0) rows = '<tr><td>0 ÷ ' + target + '</td><td>0</td><td class="rest">0</td></tr>';
    while (q > 0 && guard++ < 40){ var nq = Math.floor(q / target), r = q % target; rows += '<tr><td>' + nb(q) + ' ÷ ' + target + '</td><td>' + nb(nq) + '</td><td class="rest">' + DIG.charAt(r) + (target === 16 && r > 9 ? ' (' + r + ')' : '') + '</td></tr>'; q = nq; }
    h += '<p class="grpt">divisions successives par ' + target + ' (restes à lire de bas en haut)</p><div class="tw"><table class="c tight divs"><tr><th>division</th><th>quotient</th><th>reste</th></tr>' + rows + '</table></div>';
    h += '<p>Restes lus de bas en haut : (' + toBase(v, target) + ')' + sub(target) + '.</p>';
    out.innerHTML = h;
  }
  inp.addEventListener('input', run); sel.addEventListener('change', run);
  each($('cv-t').querySelectorAll('button'), function(btn){
    btn.addEventListener('click', function(){
      target = +btn.getAttribute('data-b');
      each($('cv-t').querySelectorAll('button'), function(x){ x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'); });
      run();
    });
  });
  run();
})();

/* ---------- poser une opération ---------- */
(function(){
  var root = $('poseur'); if (!root) return;
  var base = 2, op = '-', upto = null, P = null;
  root.innerHTML = '<p class="lbl">Poser une opération</p>'
    + '<div class="row"><span class="seg" id="ps-b" role="group" aria-label="Base">' + [2, 8, 10, 16].map(function(b){ return '<button type="button" data-b="' + b + '" aria-pressed="' + (b === 2) + '">base ' + b + '</button>'; }).join('') + '</span>'
    + '<span class="seg" id="ps-o" role="group" aria-label="Opération"><button type="button" data-o="+" aria-pressed="false">addition</button><button type="button" data-o="-" aria-pressed="true">soustraction</button></span></div>'
    + '<div class="row"><label class="fld" style="flex:1 1 150px">nombre du haut<input id="ps-a" type="text" value="101011" autocomplete="off" spellcheck="false"></label><label class="fld" style="flex:1 1 150px">nombre du bas<input id="ps-c" type="text" value="1101" autocomplete="off" spellcheck="false"></label></div>'
    + '<div class="row"><button type="button" class="btn" id="ps-go">Poser</button><button type="button" class="btn ghost" id="ps-step">Colonne suivante</button><button type="button" class="btn ghost" id="ps-all">Tout afficher</button></div>'
    + '<div class="out" id="ps-out" aria-live="polite"></div>';
  var out = $('ps-out');
  function setSeg(id, attr, val){ each($(id).querySelectorAll('button'), function(x){ x.setAttribute('aria-pressed', x.getAttribute(attr) === String(val) ? 'true' : 'false'); }); }
  function prepare(){
    var a = $('ps-a').value.replace(/\s+/g, '').toUpperCase(), b = $('ps-c').value.replace(/\s+/g, '').toUpperCase();
    P = null;
    if (!a || !b){ out.innerHTML = '<div class="msg info">Tape deux nombres.</div>'; return false; }
    var bad = (a + b).split('').filter(function(c){ var d = DIG.indexOf(c); return d < 0 || d >= base; });
    if (bad.length){ out.innerHTML = '<div class="msg ko">En base ' + base + ', les chiffres vont de 0 à ' + DIG.charAt(base - 1) + ' : « ' + esc(bad[0]) + ' » n\'est pas permis.</div>'; return false; }
    if (a.length > 16 || b.length > 16){ out.innerHTML = '<div class="msg ko">16 chiffres au maximum.</div>'; return false; }
    var va = parseInt(a, base), vb = parseInt(b, base);
    if (op === '-' && va < vb){ out.innerHTML = '<div class="msg meh">Le nombre du haut est plus petit que celui du bas : le résultat serait négatif. En non signé, c\'est impossible. Pour les nombres négatifs, voir les sections 6 et 7.</div>'; return false; }
    var n = Math.max(a.length, b.length);
    P = poseData(pad(a, n), pad(b, n), base, op);
    P.va = va; P.vb = vb;
    return true;
  }
  function render(){
    if (!P) return;
    var n = P.n, u = upto === null ? n : upto;
    var g = base === 2 ? 4 : 1;
    var h = poseHTML(P, op, g, {upto:u, step:(upto !== null && u < n)});
    var items = '';
    for (var i = 0; i < Math.min(u, n); i++) items += '<li>' + stepText(P.steps[i], base, op) + '</li>';
    if (op === '+' && P.cout && u === n) items += '<li>Il reste une retenue : elle devient un chiffre de plus, à gauche.</li>';
    h += '<ol class="note" style="color:var(--ink)">' + items + '</ol>';
    if (u === n){
      var r = op === '+' ? P.va + P.vb : P.va - P.vb;
      h += '<div class="msg ok"><p>Vérification en décimal : ' + nb(P.va) + (op === '+' ? ' + ' : ' − ') + nb(P.vb) + ' = ' + nb(r) + ', et (' + toBase(r, base) + ')' + sub(base) + ' = ' + nb(r) + '.</p></div>';
    } else h += '<p class="note">Colonne ' + (u + 1) + ' sur ' + n + ' à venir. Calcule-la sur ta feuille avant de cliquer.</p>';
    out.innerHTML = h;
  }
  $('ps-go').addEventListener('click', function(){ if (prepare()){ upto = 0; render(); } });
  $('ps-step').addEventListener('click', function(){
    if (!P && !prepare()) return;
    if (upto === null) upto = 0; else if (upto < P.n) upto++;
    render();
  });
  $('ps-all').addEventListener('click', function(){ if (prepare()){ upto = null; render(); } });
  each($('ps-b').querySelectorAll('button'), function(b){ b.addEventListener('click', function(){ base = +b.getAttribute('data-b'); setSeg('ps-b', 'data-b', base); P = null; out.innerHTML = '<div class="msg info">Tape deux nombres en base ' + base + ', puis « Poser ».</div>'; }); });
  each($('ps-o').querySelectorAll('button'), function(b){ b.addEventListener('click', function(){ op = b.getAttribute('data-o'); setSeg('ps-o', 'data-o', op); P = null; out.innerHTML = '<div class="msg info">Clique sur « Poser » pour commencer.</div>'; }); });
  ['ps-a', 'ps-c'].forEach(function(id){ $(id).addEventListener('input', function(){ P = null; }); $(id).addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); if (prepare()){ upto = null; render(); } } }); });
  if (prepare()){ upto = null; render(); }
})();

/* ---------- le cercle des 4 bits ---------- */
(function(){
  var root = $('ring'); if (!root) return;
  var A = 5, B = 4, NS = 'http://www.w3.org/2000/svg';
  root.innerHTML = '<p class="lbl">Le cercle des 4 bits</p><div class="ring-fig"></div>'
    + '<div class="ring-b" role="group" aria-label="Bits de B"><span class="note" style="margin:0">B =</span></div>'
    + '<div class="legend"><span><i style="background:var(--blue)"></i>arc non signé (A + B, de 0 à 15)</span><span><i style="background:var(--amber)"></i>arc signé (de −8 à 7)</span><span><i style="background:var(--red)"></i>frontières</span></div>'
    + '<div class="out" aria-live="polite"></div>';
  var fig = root.querySelector('.ring-fig'), bb = root.querySelector('.ring-b'), out = root.querySelector('.out');
  for (var i = 3; i >= 0; i--) bb.insertAdjacentHTML('beforeend', '<button type="button" class="oct-b" data-i="' + i + '" aria-label="bit de poids ' + (1 << i) + ' de B"></button>');
  var ang = function(i){ return (-90 + i * 22.5) * Math.PI / 180; };
  var P = function(i, r){ return [r * Math.cos(ang(i)), r * Math.sin(ang(i))]; };
  var f = function(x){ return x.toFixed(1); };
  function arc(from, steps, r, cls, mk){
    if (!steps) return '';
    var s = P(from, r), e = P(from + steps, r), large = Math.abs(steps) * 22.5 > 180 ? 1 : 0, sweep = steps > 0 ? 1 : 0;
    return '<path class="' + cls + '" d="M' + f(s[0]) + ',' + f(s[1]) + ' A' + r + ',' + r + ' 0 ' + large + ' ' + sweep + ' ' + f(e[0]) + ',' + f(e[1]) + '" marker-end="url(#' + mk + ')"/>';
  }
  function bnd(at, r1, r2, label, ly){
    var a = (-90 + at * 22.5) * Math.PI / 180;
    return '<line class="bnd" x1="' + f(r1 * Math.cos(a)) + '" y1="' + f(r1 * Math.sin(a)) + '" x2="' + f(r2 * Math.cos(a)) + '" y2="' + f(r2 * Math.sin(a)) + '"/>'
      + '<text class="bndt" x="' + f(r2 * Math.cos(a) + (at < 8 ? 6 : -6)) + '" y="' + f(ly) + '" text-anchor="' + (at < 8 ? 'start' : 'end') + '">' + label + '</text>';
  }
  function render(){
    var bs = B > 7 ? B - 16 : B, as = A > 7 ? A - 16 : A, R = (A + B) % 16, C = A + B >= 16, rs = R > 7 ? R - 16 : R, V = (as + bs) !== rs;
    var s = '<svg viewBox="-200 -200 400 400" role="img" aria-label="Cercle des 16 valeurs sur 4 bits. A vaut ' + A + ', B vaut ' + B + ', le résultat ' + R + '">'
      + '<defs><marker id="mk-u" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--blue)"/></marker>'
      + '<marker id="mk-s" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--amber)"/></marker></defs>';
    s += bnd(-0.5, 58, 182, 'C : 15 → 0', -186);
    s += bnd(7.5, 58, 182, 'V : 7 → −8', 194);
    for (var i = 0; i < 16; i++){
      var c = P(i, 118), u = P(i, 166), si = P(i, 72);
      s += '<g data-i="' + i + '"><circle class="cell' + (i === A ? ' a' : '') + (i === R ? ' r' : '') + '" cx="' + f(c[0]) + '" cy="' + f(c[1]) + '" r="19"/>'
        + '<text x="' + f(c[0]) + '" y="' + f(c[1] + 4) + '" text-anchor="middle" pointer-events="none">' + pad(i.toString(2), 4) + '</text></g>'
        + '<text class="u" x="' + f(u[0]) + '" y="' + f(u[1] + 5) + '" text-anchor="middle">' + i + '</text>'
        + '<text class="s" x="' + f(si[0]) + '" y="' + f(si[1] + 5) + '" text-anchor="middle">' + (i > 7 ? '−' + (16 - i) : i) + '</text>';
    }
    s += arc(A, B, 144, 'arc-u', 'mk-u') + arc(A, bs, 92, 'arc-s', 'mk-s');
    s += '<text class="ctrl" x="0" y="-14" text-anchor="middle">A + B =</text><text class="ctr" x="0" y="14" text-anchor="middle">' + pad(R.toString(2), 4) + '</text>';
    s += '</svg>';
    fig.innerHTML = s;
    each(fig.querySelectorAll('g[data-i]'), function(g){ g.addEventListener('click', function(){ A = +g.getAttribute('data-i'); render(); }); });
    each(bb.querySelectorAll('.oct-b'), function(b){ var on = (B >> +b.getAttribute('data-i')) & 1; b.textContent = on; b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    var h = '<div class="tw"><table class="c tight"><tr><th></th><th>bits</th><th>non signé</th><th>signé (C2)</th></tr>'
      + '<tr><th>A</th><td class="bits">' + pad(A.toString(2), 4) + '</td><td>' + A + '</td><td>' + sgn(as) + '</td></tr>'
      + '<tr><th>B</th><td class="bits">' + pad(B.toString(2), 4) + '</td><td>' + B + '</td><td>' + sgn(bs) + '</td></tr>'
      + '<tr><th>A + B</th><td class="bits">' + pad(R.toString(2), 4) + '</td><td>' + R + '</td><td>' + sgn(rs) + '</td></tr></table></div>';
    h += '<div class="flags"><span class="flag' + (C ? ' on' : '') + '"><b>C = ' + (C ? 1 : 0) + '</b>' + (C ? 'l\'arc bleu franchit 15 → 0 : en non signé, ' + A + ' + ' + B + ' = ' + (A + B) + ' ne tient pas sur 4 bits' : 'en non signé, ' + A + ' + ' + B + ' = ' + (A + B) + ' : juste') + '</span>'
      + '<span class="flag' + (V ? ' on' : '') + '"><b>V = ' + (V ? 1 : 0) + '</b>' + (V ? 'l\'arc orange franchit 7 → −8 : en signé, ' + sgn(as) + ' + ' + (bs < 0 ? '(' + sgn(bs) + ')' : bs) + ' = ' + sgn(as + bs) + ' sort de −8…7' : 'en signé, ' + sgn(as) + ' + ' + (bs < 0 ? '(' + sgn(bs) + ')' : bs) + ' = ' + sgn(as + bs) + ' : juste') + '</span></div>';
    out.innerHTML = h;
  }
  each(bb.querySelectorAll('.oct-b'), function(b){ b.addEventListener('click', function(){ B ^= (1 << +b.getAttribute('data-i')); render(); }); });
  render();
})();

/* ---------- la mini-UAL ---------- */
(function(){
  var root = $('alu'); if (!root) return;
  var op = '+';
  root.innerHTML = '<p class="lbl">Mini-UAL 8 bits</p>'
    + '<div class="alu-in"><label class="fld">A (−128 à 255, ou 8 bits)<input id="alu-a" type="text" value="32" autocomplete="off" spellcheck="false"></label>'
    + '<span class="seg" id="alu-o" role="group" aria-label="Opération"><button type="button" data-o="+" aria-pressed="true">+</button><button type="button" data-o="-" aria-pressed="false">−</button></span>'
    + '<label class="fld">B (−128 à 255, ou 8 bits)<input id="alu-b" type="text" value="-58" autocomplete="off" spellcheck="false"></label></div>'
    + '<div class="out" id="alu-out" aria-live="polite"></div>';
  var out = $('alu-out');
  function parse(s){
    var t = s.replace(/\s+/g, '').replace('−', '-');
    if (/^[01]{8}$/.test(t)) return {u:parseInt(t, 2), bits:true};
    if (/^[+-]?\d+$/.test(t)){ var v = parseInt(t, 10); if (v >= -128 && v <= 255) return {u:u8(v), bits:false, v:v}; return {err:'« ' + esc(s) + ' » sort de la plage −128 à 255.'}; }
    return {err:'« ' + esc(s) + ' » n\'est ni un entier entre −128 et 255, ni une suite de 8 bits.'};
  }
  function code(x, name){
    var s = s8(x.u), how;
    if (x.bits) how = 'donné directement en bits';
    else if (x.v < 0) how = 'négatif : ' + Math.abs(x.v) + ' = ' + bitsSpan(b8(-x.v)) + ', inversé ' + bitsSpan(b8((~(-x.v)) & 255)) + ', puis + 1';
    else if (x.v > 127) how = 'plus grand que 127 : entier non signé, que le complément à deux lit ' + sgn(s);
    else how = 'positif : binaire complété à gauche par des 0';
    return '<div class="alu-op"><p><b>' + name + '</b> = ' + bitsSpan(b8(x.u)) + ' <span class="note">(non signé ' + x.u + ', signé ' + sgn(s) + ')</span></p><p class="note">' + how + '</p></div>';
  }
  function run(){
    var a = parse($('alu-a').value), b = parse($('alu-b').value);
    if (a.err || b.err){ out.innerHTML = '<div class="msg ko">' + (a.err || b.err) + '</div>'; return; }
    var h = code(a, 'A') + code(b, 'B');
    var bb = b.u, opB = 'B';
    if (op === '-'){
      bb = (256 - b.u) & 255; opB = '−B';
      h += '<div class="steps"><span class="op">−B</span><span>A − B = A + (−B). On inverse B : ' + bitsSpan(b8((~b.u) & 255)) + ', puis + 1 : ' + bitsSpan(b8(bb)) + '</span>';
      if (b.u === 128) h += '<span class="why">B = −128 est son propre opposé : +128 n\'existe pas sur 8 bits. Le résultat signé débordera, sauf si A est négatif.</span>';
      h += '</div>';
    }
    var P = poseData(b8(a.u), b8(bb), 2, '+');
    var R = (a.u + bb) & 255, C = (a.u + bb) > 255;
    var trueS = op === '+' ? s8(a.u) + s8(b.u) : s8(a.u) - s8(b.u);
    var trueU = op === '+' ? a.u + b.u : a.u - b.u;
    var V = trueS < -128 || trueS > 127;
    h += poseHTML(P, '+', 4, {fixed:true, na:'A', nb:opB, nr:(C && op === '+' ? 'retenue sortante ignorée' : '')});
    h += '<div class="flags">' + (op === '+' ? '<span class="flag' + (C ? ' on' : '') + '"><b>C = ' + (C ? 1 : 0) + '</b>' + (C ? 'une retenue sort à gauche' : 'aucune retenue ne sort') + '</span>' : '')
      + '<span class="flag' + (V ? ' on' : '') + '"><b>V = ' + (V ? 1 : 0) + '</b>' + (V ? 'débordement : le vrai résultat signé, ' + sgn(trueS) + ', sort de −128…127' : 'pas de débordement') + '</span></div>';
    var uOk = trueU >= 0 && trueU <= 255;
    var pill = function(ok){ return ok ? '<span class="pill v">juste</span>' : '<span class="pill f">faux</span>'; };
    h += '<div class="alu-op"><p><b>Lecture non signée :</b> ' + bitsSpan(b8(R)) + ' = ' + R + '. Vrai résultat : ' + a.u + (op === '+' ? ' + ' : ' − ') + b.u + ' = ' + sgn(trueU) + '. ' + pill(uOk) + '</p>'
      + '<p><b>Lecture signée :</b> ' + bitsSpan(b8(R)) + ' = ' + sgn(s8(R)) + '. Vrai résultat : ' + sgn(s8(a.u)) + (op === '+' ? ' + ' : ' − ') + (s8(b.u) < 0 ? '(' + sgn(s8(b.u)) + ')' : s8(b.u)) + ' = ' + sgn(trueS) + '. ' + pill(!V) + '</p></div>';
    if (op === '-') h += '<p class="note">En soustraction, on ne lit que V : la retenue sortante n\'a pas le même sens qu\'en addition, et les processeurs ne l\'interprètent pas tous de la même façon (section 7.4). C\'est pourquoi le laboratoire ne l\'affiche pas ici.</p>';
    out.innerHTML = h;
  }
  each($('alu-o').querySelectorAll('button'), function(b){ b.addEventListener('click', function(){ op = b.getAttribute('data-o'); each($('alu-o').querySelectorAll('button'), function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); run(); }); });
  $('alu-a').addEventListener('input', run); $('alu-b').addEventListener('input', run);
  run();
})();

/* ---------- vérificateur des exercices ---------- */
function utf8(s){ return unescape(encodeURIComponent(s)); }
function fnv(s){
  var h = 0x811c9dc5, b = utf8('archi|' + s);
  for (var i = 0; i < b.length; i++){ h ^= b.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ('00000000' + h.toString(16)).slice(-8);
}
function normalize(raw, mode){
  var s = String(raw).replace(/\s+/g, '').replace(/_/g, '');
  if (mode === 'txt') return {v:s.toLowerCase()};
  if (mode === 'bits8'){ if (!/^[01]{8}$/.test(s)) return {err:'Écris exactement 8 bits (des 0 et des 1).'}; return {v:s}; }
  s = s.toUpperCase();
  if (!/^[0-9A-F]+$/.test(s)) return {err:'Écris seulement des chiffres (et des lettres A à F en hexadécimal), sans indice de base.'};
  s = s.replace(/^0+(?=.)/, '');
  return {v:s};
}
each(document.querySelectorAll('.ck'), function(ck){
  var field = ck.querySelector('input,select'), btn = ck.querySelector('button'), r = ck.querySelector('.ckr');
  var diag = {};
  (ck.getAttribute('data-diag') || '').split(';').forEach(function(p){ var i = p.indexOf('='); if (i > 0) diag[p.slice(0, i)] = p.slice(i + 1); });
  function check(){
    var n = normalize(field.value, ck.getAttribute('data-norm'));
    if (!field.value){ r.innerHTML = '<span class="pill n">écris d\'abord ta réponse</span>'; return; }
    if (n.err){ r.innerHTML = '<span class="pill n">' + n.err + '</span>'; return; }
    var h = fnv(n.v);
    if (h === ck.getAttribute('data-h')) r.innerHTML = '<span class="pill v">juste</span>';
    else if (diag[h]) r.innerHTML = '<span class="pill f">pas encore</span> ' + diag[h];
    else r.innerHTML = '<span class="pill f">pas encore</span> Relis l\'indice suivant, ou refais le calcul de contrôle.';
  }
  btn.addEventListener('click', check);
  if (field.tagName === 'INPUT') field.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); check(); } });
});
each(document.querySelectorAll('.hints'), function(hs){
  var ps = hs.querySelectorAll('p'), n = 0;
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'btn ghost';
  function lab(){ b.textContent = n < ps.length ? 'Indice ' + (n + 1) + ' sur ' + ps.length : 'Tous les indices sont affichés'; b.disabled = n >= ps.length; }
  b.addEventListener('click', function(){ if (n < ps.length){ ps[n].classList.add('shown'); n++; lab(); } });
  lab();
  hs.appendChild(b);
});
})();
