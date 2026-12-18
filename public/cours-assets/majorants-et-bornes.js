(function(){
"use strict";
var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };
function fmt(v){
  var r = Math.round(v * 1000) / 1000;
  if (r === 0) r = 0;
  return String(r).replace('-', '−').replace('.', ',');
}
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

/* ---------- Questions « Vérifie-toi » ---------- */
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
      if (i === a){ b.classList.add('good'); if (fb) fb.textContent = ''; if (ok) ok.hidden = false; advance(mq); }
      else { b.classList.add('bad'); if (fb) fb.textContent = b.getAttribute('data-fb') || 'Pas tout à fait. Relis la définition juste au-dessus, et réessaie.'; }
    });
  });
});
each(document.querySelectorAll('.seq'), function(sq){
  var items = [];
  each(sq.children, function(ch){ if (ch.classList.contains('mq') || ch.classList.contains('seq-end')) items.push(ch); });
  for (var i = 1; i < items.length; i++) items[i].hidden = true;
});

/* ---------- Les ensembles du laboratoire ----------
   above(c) : un élément de A strictement plus grand que c, ou null si c est un majorant
   below(c) : un élément de A strictement plus petit que c, ou null si c est un minorant
   nearSup(e) / nearInf(e) : un élément de A dans ]sup − e ; sup] / [inf ; inf + e[ */
function range(a, b){ var r = []; for (var i = a; i <= b; i++) r.push(i); return r; }
var SETS = {
  ferme: {label:'[1 ; 2]', vmin:-0.25, vmax:2.75, c0:2.3, ticks:[0,0.5,1,1.5,2,2.5], seg:[1,2,true,true],
    sup:2, inf:1, supIn:true, infIn:true, maj:'[2 ; +∞[', mino:']−∞ ; 1]',
    above:function(c){ return c < 2 ? {v:2, t:'2'} : null; },
    below:function(c){ return c > 1 ? {v:1, t:'1'} : null; },
    nearSup:function(){ return {v:2, t:'2'}; },
    nearInf:function(){ return {v:1, t:'1'}; }},
  semi: {label:'[1 ; 2[', vmin:-0.25, vmax:2.75, c0:1.9, ticks:[0,0.5,1,1.5,2,2.5], seg:[1,2,true,false],
    sup:2, inf:1, supIn:false, infIn:true, maj:'[2 ; +∞[', mino:']−∞ ; 1]',
    above:function(c){ if (c >= 2) return null; var x = c < 1 ? 1 : (c + 2) / 2; return {v:x, t:fmt(x)}; },
    below:function(c){ return c > 1 ? {v:1, t:'1'} : null; },
    nearSup:function(e){ var x = Math.max(1, 2 - e / 2); return {v:x, t:fmt(x)}; },
    nearInf:function(){ return {v:1, t:'1'}; }},
  ouvert: {label:']0 ; 1[', vmin:-0.5, vmax:1.5, c0:0.9, ticks:[-0.5,0,0.5,1,1.5], seg:[0,1,false,false],
    sup:1, inf:0, supIn:false, infIn:false, maj:'[1 ; +∞[', mino:']−∞ ; 0]',
    above:function(c){ if (c >= 1) return null; var x = (Math.max(c, 0) + 1) / 2; return {v:x, t:fmt(x)}; },
    below:function(c){ if (c <= 0) return null; var x = Math.min(c, 1) / 2; return {v:x, t:fmt(x)}; },
    nearSup:function(e){ var x = Math.max(1 - e / 2, 0.5); return {v:x, t:fmt(x)}; },
    nearInf:function(e){ var x = Math.min(e / 2, 0.5); return {v:x, t:fmt(x)}; }},
  inv: {label:'{1/n ; n ∈ ℕ*}', vmin:-0.15, vmax:1.25, c0:0.3, ticks:[0,0.5,1], pts:range(1,80).map(function(n){ return 1/n; }),
    sup:1, inf:0, supIn:true, infIn:false, maj:'[1 ; +∞[', mino:']−∞ ; 0]',
    above:function(c){ return c < 1 ? {v:1, t:'1 (n = 1)'} : null; },
    below:function(c){ if (c <= 0) return null; var n = Math.floor(1 / c) + 1; while (1 / n >= c) n++; return {v:1/n, t:'1/' + n + ' ≈ ' + fmt(1/n) + ' (n = ' + n + ')'}; },
    nearSup:function(){ return {v:1, t:'1'}; },
    nearInf:function(e){ var n = Math.floor(1 / e) + 1; while (1 / n >= e) n++; return {v:1/n, t:'1/' + n + ' ≈ ' + fmt(1/n)}; }},
  croiss: {label:'{1 − 1/n ; n ∈ ℕ*}', vmin:-0.25, vmax:1.25, c0:0.8, ticks:[0,0.5,1], pts:range(1,80).map(function(n){ return 1 - 1/n; }),
    sup:1, inf:0, supIn:false, infIn:true, maj:'[1 ; +∞[', mino:']−∞ ; 0]',
    above:function(c){ if (c >= 1) return null; if (c < 0) return {v:0, t:'0 (n = 1)'}; var n = Math.floor(1 / (1 - c)) + 1; while (1 - 1 / n <= c) n++; return {v:1 - 1/n, t:'1 − 1/' + n + ' ≈ ' + fmt(1 - 1/n) + ' (n = ' + n + ')'}; },
    below:function(c){ return c > 0 ? {v:0, t:'0 (n = 1)'} : null; },
    nearSup:function(e){ var n = Math.floor(1 / e) + 1; while (1 - 1 / n <= 1 - e) n++; return {v:1 - 1/n, t:'1 − 1/' + n + ' ≈ ' + fmt(1 - 1/n)}; },
    nearInf:function(){ return {v:0, t:'0'}; }},
  nat: {label:'ℕ', vmin:-1.5, vmax:11.5, cmax:10.5, c0:6.5, ticks:[0,2,4,6,8,10], pts:range(0,11), more:true,
    sup:null, inf:0, supIn:false, infIn:true, maj:'aucun', mino:']−∞ ; 0]',
    above:function(c){ var x = c < 0 ? 0 : Math.floor(c) + 1; return {v:x, t:String(x)}; },
    below:function(c){ return c > 0 ? {v:0, t:'0'} : null; },
    nearSup:null,
    nearInf:function(){ return {v:0, t:'0'}; }}
};
var ORDER = ['ferme', 'semi', 'ouvert', 'inv', 'croiss', 'nat'];

function pill(yes){ return '<span class="pill ' + (yes ? 'v' : 'f') + '">' + (yes ? 'oui' : 'non') + '</span>'; }

function initLab(root){
  var id = root.id, full = root.getAttribute('data-mode') === 'full';
  var key = root.getAttribute('data-set') || 'ferme', S = SETS[key], c = S.c0, eps = 0.1, zones = full;
  var h = '<div class="lab-sets" role="group" aria-label="Choisir l\'ensemble A">'
    + ORDER.map(function(k){ return '<button type="button" data-k="' + k + '" aria-pressed="' + (k === key) + '">' + SETS[k].label + '</button>'; }).join('')
    + '</div><div class="lab-fig"></div>'
    + '<div class="lab-ctrl"><label for="' + id + '-c">Ton nombre c = <span class="mr" id="' + id + '-cv"></span></label><input type="range" id="' + id + '-c" step="0.005"></div>';
  if (full) h += '<div class="lab-ctrl"><label for="' + id + '-e">ε = <span class="mr" id="' + id + '-ev"></span></label><input type="range" id="' + id + '-e" min="0.01" max="1" step="0.01" value="0.1"></div>';
  else h += '<p class="lab-tog"><label><input type="checkbox" id="' + id + '-z">Montrer tous les majorants et tous les minorants</label></p>';
  h += '<div class="lab-read" aria-live="polite"></div>';
  root.innerHTML = h;
  var fig = root.querySelector('.lab-fig'), read = root.querySelector('.lab-read');
  var cIn = document.getElementById(id + '-c'), cV = document.getElementById(id + '-cv');
  var eIn = document.getElementById(id + '-e'), eV = document.getElementById(id + '-ev'), zIn = document.getElementById(id + '-z');

  function setSet(k){
    key = k; S = SETS[k];
    each(root.querySelectorAll('.lab-sets button'), function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-k') === k ? 'true' : 'false'); });
    cIn.min = (S.cmin !== undefined ? S.cmin : S.vmin); cIn.max = (S.cmax !== undefined ? S.cmax : S.vmax);
    cIn.value = S.c0; c = S.c0;
    render();
  }

  function draw(ab, be){
    var W = Math.round(Math.max(330, Math.min(640, fig.clientWidth || 640))), H = full ? 184 : 156, y0 = full ? 112 : 96, L = 30, R = W - 30;
    var X = function(v){ return L + (v - S.vmin) / (S.vmax - S.vmin) * (R - L); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Droite graduée : l\'ensemble ' + esc(S.label) + ' en bleu, le nombre c = ' + fmt(c) + ' en rouge">';
    if (zones){
      if (S.sup !== null){
        s += '<rect x="' + X(S.sup) + '" y="' + (y0 - 30) + '" width="' + (R + 14 - X(S.sup)) + '" height="26" class="fsg"/>';
        s += '<line x1="' + X(S.sup) + '" y1="' + (y0 - 30) + '" x2="' + X(S.sup) + '" y2="' + (y0 - 4) + '" class="sg zline"/>';
        s += (X(S.sup) + 72 > W) ? '<text x="' + (W - 4) + '" y="' + (y0 - 36) + '" text-anchor="end" class="s tg">majorants</text>' : '<text x="' + (X(S.sup) + 6) + '" y="' + (y0 - 36) + '" class="s tg">majorants</text>';
      }
      if (S.inf !== null){
        s += '<rect x="' + (L - 10) + '" y="' + (y0 - 30) + '" width="' + (X(S.inf) - L + 10) + '" height="26" class="fsa"/>';
        s += '<line x1="' + X(S.inf) + '" y1="' + (y0 - 30) + '" x2="' + X(S.inf) + '" y2="' + (y0 - 4) + '" class="sa zline"/>';
        s += (X(S.inf) < 74) ? '<text x="4" y="' + (y0 - 36) + '" class="s ta">minorants</text>' : '<text x="' + (X(S.inf) - 6) + '" y="' + (y0 - 36) + '" text-anchor="end" class="s ta">minorants</text>';
      }
    }
    var ns = null, ni = null;
    if (full){
      if (S.sup !== null){
        ns = S.nearSup(eps);
        var a1 = Math.max(X(S.sup - eps), L - 10);
        s += '<rect x="' + a1 + '" y="' + (y0 - 13) + '" width="' + (X(S.sup) - a1) + '" height="26" class="epsband"/>';
        s += '<text x="' + X(S.sup) + '" y="20" text-anchor="middle" class="mt tb bold">sup A</text>';
        s += '<line x1="' + X(S.sup) + '" y1="26" x2="' + X(S.sup) + '" y2="' + (y0 - 42) + '" class="sb dash" style="stroke-width:1.2"/>';
      }
      if (S.inf !== null){
        ni = S.nearInf(eps);
        var b1 = Math.min(X(S.inf + eps), R + 14);
        s += '<rect x="' + X(S.inf) + '" y="' + (y0 - 13) + '" width="' + (b1 - X(S.inf)) + '" height="26" class="epsband"/>';
        s += '<text x="' + X(S.inf) + '" y="20" text-anchor="middle" class="mt tb bold">inf A</text>';
        s += '<line x1="' + X(S.inf) + '" y1="26" x2="' + X(S.inf) + '" y2="' + (y0 - 42) + '" class="sb dash" style="stroke-width:1.2"/>';
      }
    }
    s += '<line x1="' + (L - 10) + '" y1="' + y0 + '" x2="' + (R + 14) + '" y2="' + y0 + '" class="sm" marker-end="url(#ah-i)"/>';
    S.ticks.forEach(function(t){
      var x = X(t);
      s += '<line x1="' + x + '" y1="' + (y0 - 4) + '" x2="' + x + '" y2="' + (y0 + 4) + '" class="sm"/>';
      s += '<text x="' + x + '" y="' + (y0 + 21) + '" text-anchor="middle" class="s tm">' + fmt(t) + '</text>';
    });
    if (S.seg){
      var a = X(S.seg[0]), b = X(S.seg[1]);
      s += '<line x1="' + a + '" y1="' + y0 + '" x2="' + b + '" y2="' + y0 + '" class="labA"/>';
      s += '<circle cx="' + a + '" cy="' + y0 + '" r="6" class="' + (S.seg[2] ? 'fb' : 'ptopen') + '"/>';
      s += '<circle cx="' + b + '" cy="' + y0 + '" r="6" class="' + (S.seg[3] ? 'fb' : 'ptopen') + '"/>';
    }
    if (S.pts) S.pts.forEach(function(p){ s += '<circle cx="' + X(p).toFixed(1) + '" cy="' + y0 + '" r="3.6" class="fb"/>'; });
    if (S.more) s += '<text x="' + (R + 4) + '" y="' + (y0 - 10) + '" text-anchor="end" class="tb">…</text>';
    [ab, be].forEach(function(w){
      if (!w) return;
      s += '<circle cx="' + X(w.v) + '" cy="' + y0 + '" r="10" class="ring"/>';
      s += '<text x="' + X(w.v) + '" y="' + (y0 + 40) + '" text-anchor="middle" class="s ta">témoin</text>';
    });
    if (ns) s += '<circle cx="' + X(ns.v) + '" cy="' + y0 + '" r="8" class="ringb"/>';
    if (ni) s += '<circle cx="' + X(ni.v) + '" cy="' + y0 + '" r="8" class="ringb"/>';
    var xc = X(c);
    s += '<line x1="' + xc + '" y1="' + (y0 - 48) + '" x2="' + xc + '" y2="' + (y0 + 8) + '" class="sr"/>';
    s += '<circle cx="' + xc + '" cy="' + y0 + '" r="4" class="fr"/>';
    s += '<text x="' + xc + '" y="' + (y0 - 53) + '" text-anchor="middle" class="mt tr">c</text>';
    s += '</svg>';
    fig.innerHTML = s;
    return {ns:ns, ni:ni};
  }

  function render(){
    cV.textContent = fmt(c);
    if (eV) eV.textContent = fmt(eps);
    var ab = S.above(c), be = S.below(c);
    var near = draw(ab, be);
    var r = '<div class="lab-row"><span>c est-il un <b>majorant</b> de A ?</span>' + pill(!ab) + '<span class="lab-why">'
      + (ab ? 'Non : x = ' + ab.t + ' appartient à A et x &gt; c. Ce seul témoin fait tomber « pour tout x ∈ A, x ≤ c ».'
            : 'Oui : tous les éléments de A sont inférieurs ou égaux à c.') + '</span></div>';
    r += '<div class="lab-row"><span>c est-il un <b>minorant</b> de A ?</span>' + pill(!be) + '<span class="lab-why">'
      + (be ? 'Non : x = ' + be.t + ' appartient à A et x &lt; c. Ce seul témoin fait tomber « pour tout x ∈ A, x ≥ c ».'
            : 'Oui : tous les éléments de A sont supérieurs ou égaux à c.') + '</span></div>';
    if (zones) r += '<div class="lab-sum"><span>Majorants : ' + S.maj + '</span><span>Minorants : ' + S.mino + '</span></div>';
    if (full){
      var supT = S.sup === null ? 'n\'existe pas' : fmt(S.sup), infT = S.inf === null ? 'n\'existe pas' : fmt(S.inf);
      var maxT = (S.sup !== null && S.supIn) ? fmt(S.sup) : (S.sup !== null ? 'n\'existe pas (sup A ∉ A)' : 'n\'existe pas');
      var minT = (S.inf !== null && S.infIn) ? fmt(S.inf) : (S.inf !== null ? 'n\'existe pas (inf A ∉ A)' : 'n\'existe pas');
      r += '<div class="lab-sum"><span>sup A = ' + supT + '</span><span>inf A = ' + infT + '</span><span>max A : ' + maxT + '</span><span>min A : ' + minT + '</span></div>';
      var e1 = S.sup === null
        ? '<p><b>Côté sup :</b> A n\'est pas majorée, donc pas de borne supérieure. Rien à tester de ce côté.</p>'
        : '<p><b>Côté sup :</b> x = ' + near.ns.t + ' appartient à A et x &gt; sup A − ε = ' + fmt(S.sup - eps) + '.</p>';
      var e2 = '<p><b>Côté inf :</b> x = ' + near.ni.t + ' appartient à A et x &lt; inf A + ε = ' + fmt(S.inf + eps) + '.</p>';
      r += '<div class="lab-eps"><p>Caractérisation avec ε = ' + fmt(eps) + ' : la page cherche un élément de A dans chaque bande bleue.</p>' + e1 + e2 + '</div>';
    }
    read.innerHTML = r;
  }

  each(root.querySelectorAll('.lab-sets button'), function(b){ b.addEventListener('click', function(){ setSet(b.getAttribute('data-k')); }); });
  cIn.addEventListener('input', function(){ c = parseFloat(cIn.value); render(); });
  if (eIn) eIn.addEventListener('input', function(){ eps = parseFloat(eIn.value); render(); });
  if (zIn) zIn.addEventListener('change', function(){ zones = zIn.checked; render(); });
  var lastW = 0;
  window.addEventListener('resize', function(){ var w = fig.clientWidth; if (Math.abs(w - lastW) > 8){ lastW = w; render(); } });
  setSet(key);
  lastW = fig.clientWidth;
}
each(document.querySelectorAll('div.lab[id]'), initLab);
window.__labSets = SETS;
})();
