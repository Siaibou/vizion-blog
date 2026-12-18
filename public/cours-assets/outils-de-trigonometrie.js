(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function num(v, d){ var s = v.toFixed(d === undefined ? 2 : d); if (/^-?0\.0+$/.test(s)) s = s.replace('-', ''); return s.replace('-', '−').replace('.', ','); }

/* ---------- Questions « Quel outil ? » ---------- */
each(document.querySelectorAll('.mq'), function(mq){
  var a = +mq.getAttribute('data-a'), fb = mq.querySelector('.mq-fb'), ok = mq.querySelector('.mq-ok');
  if (ok) ok.hidden = true;
  each(mq.querySelectorAll('.mq-c button'), function(b, i){
    b.addEventListener('click', function(){
      if (i === a){ b.classList.add('good'); if (fb) fb.textContent = ''; if (ok) ok.hidden = false; }
      else { b.classList.add('bad'); if (fb) fb.textContent = b.getAttribute('data-fb') || 'Pas tout à fait. Relis le tableau du début de la page.'; }
    });
  });
});

/* ---------- Outil 2 : mesure principale ---------- */
function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while (b){ var t = a % b; a = b; b = t; } return a; }
function ceilDiv(a, b){ return -Math.floor(-a / b); } // b > 0, entiers
/* n·π/d affiché proprement, fraction empilée */
function fpi(n, d, opts){
  opts = opts || {};
  if (n === 0) return '0';
  var neg = n < 0, a = Math.abs(n), top = (a === 1 ? '' : a) + 'π', s;
  s = d === 1 ? top : '<span class="q"><span>' + top + '</span><span>' + d + '</span></span>';
  return (neg ? '−' : (opts.plus ? '+ ' : '')) + s;
}
function parseAngle(raw){
  var s = String(raw).replace(/\s+/g, '').replace(/[−–—]/g, '-').replace(/pi/gi, 'π');
  var m = s.match(/^([+-]?)(\d{0,7})(π?)(?:\/(\d{1,7}))?$/);
  if (!m || (!m[2] && !m[3])) return {err:'Écris l\'angle sous la forme aπ/b, par exemple -415π/11, 23pi/4 ou 3π.'};
  if (!m[3]) return {err:'Écris l\'angle avec π, par exemple 23π/4 (ou 23pi/4).'};
  var p = (m[2] ? parseInt(m[2], 10) : 1) * (m[1] === '-' ? -1 : 1), q = m[4] ? parseInt(m[4], 10) : 1;
  if (q === 0) return {err:'Le dénominateur ne peut pas être 0.'};
  return {p:p, q:q};
}
function mpSteps(p, q){
  var L = [];
  function line(op, html, why){ L.push('<span class="op">' + op + '</span><span>' + html + '</span>' + (why ? '<span class="why">' + why + '</span>' : '')); }
  var t = p / (2 * q);
  var K = ceilDiv(p - q, 2 * q);            // le seul entier qui ramène dans ]−1 ; 1]
  var r = p - 2 * K * q, g = gcd(r, q), rn = r / g, rd = q / g;
  var tie = ((p - q) % (2 * q) === 0);
  var tStr = Number.isInteger(t) ? num(t, 0) : '≈ ' + num(t);
  line('', fpi(p, q) + ' ÷ 2π = <span class="q"><span>' + (p < 0 ? '−' : '') + Math.abs(p) + '</span><span>' + (2 * q) + '</span></span> ' + (Number.isInteger(t) ? '= ' + num(t, 0) : tStr),
       'Étape 1 : l\'angle contient ' + (Number.isInteger(t) ? 'exactement ' + num(t, 0) : 'environ ' + num(t)) + ' tours.');
  var kwhy;
  if (tie) kwhy = 'Étape 2 : ' + num(t, 1) + ' est à égale distance de ' + K + ' et de ' + (K + 1) + '. On prend k = ' + M(K) + ', car l\'autre choix donnerait −π, exclu de ]−π ; π].';
  else kwhy = 'Étape 2 : l\'entier le plus proche de ' + (Number.isInteger(t) ? num(t, 0) : num(t)) + ' est ' + M(K) + '.';
  line('', 'k = ' + M(K), kwhy);
  if (K === 0){
    L.push('<span class="op"></span><span class="why" style="margin-top:2px">k = 0 : l\'angle est déjà dans ]−π ; π]. Il n\'y a aucun tour à enlever.</span>');
  } else {
    var turns = 2 * Math.abs(K);
    var big = 2 * Math.abs(K) * q;
    var sign = K > 0 ? '−' : '+';
    var w3 = K > 0 ? 'Étape 3 : on enlève ' + K + ' tour' + (K > 1 ? 's' : '') + ', soit ' + turns + 'π'
                   : 'Étape 3 : on ajoute ' + (-K) + ' tour' + (-K > 1 ? 's' : '') + ', soit ' + turns + 'π';
    w3 += q === 1 ? '.' : ', écrit avec le dénominateur ' + q + ' : ' + turns + 'π = ' + big + 'π/' + q + '.';
    var mid = q === 1 ? '' : ' = ' + fpi(p, q) + ' ' + sign + ' ' + fpi(big, q);
    line('', fpi(p, q) + ' ' + sign + ' ' + turns + 'π' + mid + ' = ' + fpi(r, q), w3);
    if (g > 1 && r !== 0) line('=', fpi(rn, rd), 'On simplifie la fraction par ' + g + '.');
  }
  var c = rn / rd;
  line('', '<span class="q"><span>' + M(rn) + '</span><span>' + rd + '</span></span> ' + (Number.isInteger(c) ? '= ' + num(c, 0) : '≈ ' + num(c)) + ' ∈ ]−1 ; 1]',
       'Étape 4 : le coefficient de π est bien dans ]−1 ; 1].');
  return '<div class="steps">' + L.join('') + '</div><div class="verdict ok"><p><b>Mesure principale : <span class="mr">' + fpi(rn, rd) + '</span></b></p></div>';
}
function M(n){ return String(n).replace('-', '−'); }
function mpRun(){
  var out = $('mp-out'), a = parseAngle($('mp-in').value);
  if (a.err){ out.innerHTML = '<p class="mp-err">' + esc(a.err) + '</p>'; return; }
  out.innerHTML = mpSteps(a.p, a.q);
}
if ($('mp')){
  $('mp-in').addEventListener('input', mpRun);
  each(document.querySelectorAll('#mp-pre button'), function(b){ b.addEventListener('click', function(){ $('mp-in').value = b.getAttribute('data-v'); mpRun(); }); });
  mpRun();
}

/* ---------- Outil 7 : explorateur d'angles associés ---------- */
var AX = {
  neg:  {lab:'−x',      f:function(x){ return -x; },             c:'cos x',  s:'−sin x', why:'Symétrie par rapport à l\'axe horizontal : même abscisse, ordonnée opposée.'},
  pimx: {lab:'π − x',   f:function(x){ return Math.PI - x; },     c:'−cos x', s:'sin x',  why:'Symétrie par rapport à l\'axe vertical : même hauteur, abscisse opposée.'},
  pipx: {lab:'x + π',   f:function(x){ return x + Math.PI; },     c:'−cos x', s:'−sin x', why:'Point diamétralement opposé : les deux coordonnées changent de signe.'},
  hmx:  {lab:'π/2 − x', f:function(x){ return Math.PI / 2 - x; }, c:'sin x',  s:'cos x',  why:'Symétrie par rapport à la diagonale : le cosinus et le sinus s\'échangent.'},
  hpx:  {lab:'x + π/2', f:function(x){ return x + Math.PI / 2; }, c:'−sin x', s:'cos x',  why:'Un quart de tour de plus : les coordonnées s\'échangent, et le nouveau cosinus prend un signe moins.'},
  tpx:  {lab:'x + 2π',  f:function(x){ return x + 2 * Math.PI; }, c:'cos x',  s:'sin x',  why:'Un tour complet de plus : on revient exactement au même point.'}
};
var axK = 'pimx';
function axDraw(){
  var svg = $('ax-svg'); if (!svg) return;
  var deg = +$('ax-x').value, x = deg * Math.PI / 180, A = AX[axK], y = A.f(x);
  var cx = 160, cy = 160, R = 112;
  function Pt(t, r){ r = r === undefined ? R : r; return [cx + r * Math.cos(t), cy - r * Math.sin(t)]; }
  function F(v){ return Math.round(v * 10) / 10; }
  var s = [];
  s.push('<line x1="' + (cx - R - 22) + '" y1="' + cy + '" x2="' + (cx + R + 22) + '" y2="' + cy + '" class="sm"/>');
  s.push('<line x1="' + cx + '" y1="' + (cy + R + 22) + '" x2="' + cx + '" y2="' + (cy - R - 22) + '" class="sm"/>');
  s.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" class="st"/>');
  if (axK === 'hmx'){ var d = R * 1.1 / Math.SQRT2; s.push('<line x1="' + F(cx - d) + '" y1="' + F(cy + d) + '" x2="' + F(cx + d) + '" y2="' + F(cy - d) + '" class="sm dash"/>'); }
  if (axK === 'neg') s.push('<line x1="' + (cx - R - 22) + '" y1="' + cy + '" x2="' + (cx + R + 22) + '" y2="' + cy + '" class="sr thin dash"/>');
  if (axK === 'pimx') s.push('<line x1="' + cx + '" y1="' + (cy + R + 22) + '" x2="' + cx + '" y2="' + (cy - R - 22) + '" class="sr thin dash"/>');
  var M1 = Pt(x), M2 = Pt(y);
  if (axK === 'pipx') s.push('<line x1="' + F(M1[0]) + '" y1="' + F(M1[1]) + '" x2="' + F(M2[0]) + '" y2="' + F(M2[1]) + '" class="sr thin dash"/>');
  if (axK === 'hpx' || axK === 'tpx'){
    var r2 = 34, t1 = x, t2 = axK === 'hpx' ? x + Math.PI / 2 : x + 2 * Math.PI - 0.35;
    var a1 = Pt(t1, r2), a2 = Pt(t2, r2), large = (t2 - t1) > Math.PI ? 1 : 0;
    s.push('<path d="M' + F(a1[0]) + ',' + F(a1[1]) + ' A' + r2 + ',' + r2 + ' 0 ' + large + ' 0 ' + F(a2[0]) + ',' + F(a2[1]) + '" class="sr thin" marker-end="url(#ah)"/>');
  }
  // projections : x en bleu, l'angle associé en rouge
  function proj(P, cls){
    s.push('<line x1="' + F(P[0]) + '" y1="' + F(P[1]) + '" x2="' + F(P[0]) + '" y2="' + cy + '" class="' + cls + ' thin dash"/>');
    s.push('<line x1="' + F(P[0]) + '" y1="' + F(P[1]) + '" x2="' + cx + '" y2="' + F(P[1]) + '" class="' + cls + ' thin dash"/>');
    s.push('<line x1="' + F(P[0]) + '" y1="' + (cy - 6) + '" x2="' + F(P[0]) + '" y2="' + (cy + 6) + '" class="' + cls + '"/>');
    s.push('<line x1="' + (cx - 6) + '" y1="' + F(P[1]) + '" x2="' + (cx + 6) + '" y2="' + F(P[1]) + '" class="' + cls + '"/>');
  }
  proj(M1, 'sb');
  if (axK !== 'tpx') proj(M2, 'sr');
  s.push('<circle cx="' + F(M1[0]) + '" cy="' + F(M1[1]) + '" r="6" class="ptb"/>');
  if (axK !== 'tpx') s.push('<circle cx="' + F(M2[0]) + '" cy="' + F(M2[1]) + '" r="6" class="ptr"/>');
  function lab(t, txt, cls, extra){
    var P = Pt(t, R + 18), c = Math.cos(t), anchor = Math.abs(c) < 0.3 ? 'middle' : (c > 0 ? 'start' : 'end');
    s.push('<text x="' + F(P[0]) + '" y="' + F(P[1] + 5 + (extra || 0)) + '" text-anchor="' + anchor + '" class="mt ' + cls + ' halo">' + txt + '</text>');
  }
  lab(x, 'x', 'tb', axK === 'tpx' ? -9 : 0);
  lab(y, axK === 'tpx' ? 'x + 2π' : A.lab, 'tr', axK === 'tpx' ? 11 : 0);
  svg.innerHTML = s.join('');
  $('ax-xv').textContent = deg + '°, soit ' + num(x, 2) + ' rad';
  var cX = Math.cos(x), sX = Math.sin(x), cY = Math.cos(y), sY = Math.sin(y);
  $('ax-out').innerHTML =
    '<b class="r">cos(' + A.lab + ')</b><span>= ' + A.c + ' ≈ ' + num(cY) + '</span>' +
    '<b class="r">sin(' + A.lab + ')</b><span>= ' + A.s + ' ≈ ' + num(sY) + '</span>' +
    '<b class="b">pour x</b><span>cos x ≈ ' + num(cX) + ' ; sin x ≈ ' + num(sX) + '</span>';
  $('ax-why').textContent = A.why;
}
if ($('ax')){
  $('ax-x').addEventListener('input', axDraw);
  each(document.querySelectorAll('#ax .ax-btns button'), function(b){
    b.addEventListener('click', function(){
      axK = b.getAttribute('data-k');
      each(document.querySelectorAll('#ax .ax-btns button'), function(o){ o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      axDraw();
    });
  });
  axDraw();
}

window.__outils = {mpSteps: mpSteps, parseAngle: parseAngle, AX: AX};
})();
