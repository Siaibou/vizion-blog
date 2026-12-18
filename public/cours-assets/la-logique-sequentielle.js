(function(){
"use strict";
/* ======================================================================
   Cœur commun : questions, expressions booléennes, circuits, exercices
   ====================================================================== */
var $ = function(id){ return document.getElementById(id); };
var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
var SETTINGS = {iec:false};
var REDRAW = [];
var SUBD = '₀₁₂₃₄₅₆₇₈₉';
/* nom de variable : les chiffres finaux passent en indice (D0 -> D₀) */
function vn(name){ var m = /^([A-Za-z]+?)(\d+)$/.exec(name); return m ? esc(m[1]) + '<sub>' + m[2] + '</sub>' : esc(name); }
function vnS(name){ var m = /^([A-Za-z]+?)(\d+)$/.exec(name); return m ? esc(m[1]) + m[2].split('').map(function(d){ return SUBD.charAt(+d); }).join('') : esc(name); }
function bitsOf(i, n){ var s = ''; for (var j = n - 1; j >= 0; j--) s += (i >> j) & 1; return s; }
function sgn(v, n){ return v >= (1 << (n - 1)) ? v - (1 << n) : v; }
function popcount(x){ var k = 0; while (x){ k += x & 1; x >>>= 1; } return k; }
function f1(x){ return Math.round(x * 10) / 10; }
function num(x){ return x < 0 ? '−' + (-x) : String(x); }
function pn(x){ return x < 0 ? '(' + num(x) + ')' : num(x); }

/* ---------- questions « Vérifie-toi » ---------- */
function initMQ(scope){
  each((scope || document).querySelectorAll('.mq'), function(mq){
    if (mq._init) return; mq._init = true;
    var a = +mq.getAttribute('data-a'), fb = mq.querySelector('.mq-fb'), ok = mq.querySelector('.mq-ok');
    if (ok) ok.hidden = true;
    each(mq.querySelectorAll('.mq-c button'), function(b, i){
      b.addEventListener('click', function(){
        if (i === a){ b.classList.add('good'); if (fb) fb.textContent = ''; if (ok) ok.hidden = false; }
        else { b.classList.add('bad'); if (fb) fb.textContent = b.getAttribute('data-fb') || 'Pas tout à fait. Relis la section juste au-dessus, et réessaie.'; }
      });
    });
  });
}

/* ======================================================================
   Expressions booléennes : analyse
   ====================================================================== */
function PErr(msg, pos){ this.msg = msg; this.pos = pos; }
var WORDS = [['xnor','FN'],['nand','FN'],['nor','FN'],['xor','XOR'],['and','AND'],['not','NOT'],['non','NOT'],['or','OR'],['et','AND'],['ou','OR']];
var DEFAULT_VARS = ['a','b','c','d','w','x','y','z'];
function tokenize(s, known){
  known = known || DEFAULT_VARS;
  var kl = known.slice().sort(function(p, q){ return q.length - p.length; });
  var t = [], i = 0;
  while (i < s.length){
    var c = s.charAt(i);
    if (/\s/.test(c)){ i++; continue; }
    var low = s.slice(i).toLowerCase(), hit = null, w;
    for (w = 0; w < WORDS.length; w++){
      var word = WORDS[w][0];
      if (low.indexOf(word) === 0 && !/[a-zà-ÿ0-9]/i.test(low.charAt(word.length))){ hit = WORDS[w]; break; }
    }
    if (hit){ t.push({t:hit[1], v:hit[0], p:i}); i += hit[0].length; continue; }
    var vh = null;
    for (w = 0; w < kl.length; w++){ if (low.indexOf(kl[w].toLowerCase()) === 0){ vh = kl[w]; break; } }
    if (vh){ t.push({t:'VAR', v:vh, p:i}); i += vh.length; continue; }
    if ('!~¬'.indexOf(c) >= 0){ t.push({t:'NOT', p:i}); i++; continue; }
    if ("'’′".indexOf(c) >= 0){ t.push({t:'POST', p:i}); i++; continue; }
    if ('.·*&∧×⋅'.indexOf(c) >= 0){ t.push({t:'AND', p:i}); i++; continue; }
    if ('+|∨'.indexOf(c) >= 0){ t.push({t:'OR', p:i}); i++; continue; }
    if ('^⊕'.indexOf(c) >= 0){ t.push({t:'XOR', p:i}); i++; continue; }
    if (c === '(' || c === ')' || c === ','){ t.push({t:c, p:i}); i++; continue; }
    if (c === '0' || c === '1'){ t.push({t:'CONST', v:+c, p:i}); i++; continue; }
    if (/[a-zA-Z]/.test(c)) throw new PErr('« ' + c + ' » n\'est pas une entrée de ce circuit (entrées : ' + known.join(', ') + ')', i);
    throw new PErr('symbole inconnu « ' + c + ' »', i);
  }
  return t;
}
function parseExpr(s, known){
  var T = tokenize(s, known), k = 0;
  if (!T.length) throw new PErr('l\'expression est vide', 0);
  var at = function(x){ return k < T.length && T[k].t === x; };
  var here = function(){ return k < T.length ? T[k].p : s.length; };
  var startsUnary = function(){ return k < T.length && (T[k].t === 'VAR' || T[k].t === 'CONST' || T[k].t === '(' || T[k].t === 'NOT' || T[k].t === 'FN'); };
  function chain(op, sub, test){
    var first = sub(), args = [first];
    while (test()){ if (at(op)) k++; args.push(sub()); }
    return args.length === 1 ? first : {t:op.toLowerCase(), args:args};
  }
  function pOr(){ return chain('OR', pXor, function(){ return at('OR'); }); }
  function pXor(){ return chain('XOR', pAnd, function(){ return at('XOR'); }); }
  function pAnd(){ return chain('AND', pUnary, function(){ return at('AND') || startsUnary(); }); }
  function pUnary(){ if (at('NOT')){ k++; return {t:'not', args:[pUnary()]}; } return pPost(); }
  function pPost(){ var a = pAtom(); while (at('POST')){ k++; a = {t:'not', args:[a]}; } return a; }
  function pAtom(){
    var tk = T[k];
    if (!tk) throw new PErr('l\'expression s\'arrête trop tôt', s.length);
    if (tk.t === 'VAR'){ k++; return {t:'var', n:tk.v}; }
    if (tk.t === 'CONST'){ k++; return {t:'const', v:tk.v}; }
    if (tk.t === '('){ k++; var e = pOr(); if (!at(')')) throw new PErr('une parenthèse n\'est pas refermée', here()); k++; return e; }
    if (tk.t === 'FN'){
      k++;
      if (!at('(')) throw new PErr(tk.v + ' s\'écrit comme une fonction : ' + tk.v + '(a, b)', here());
      k++; var args = [pOr()];
      while (at(',')){ k++; args.push(pOr()); }
      if (!at(')')) throw new PErr('il manque « ) » après les arguments de ' + tk.v, here());
      k++;
      if (args.length < 2 && tk.v !== 'nand' && tk.v !== 'nor') throw new PErr(tk.v + ' demande au moins deux arguments', tk.p);
      return {t:tk.v, args:args};
    }
    throw new PErr('j\'attendais une entrée, 0, 1 ou « ( »', tk.p);
  }
  var root = pOr();
  if (k < T.length) throw new PErr('symbole en trop', T[k].p);
  return root;
}
function parseProgram(src, known){
  var parts = src.split(/[;\n]/).map(function(x){ return x.trim(); }).filter(function(x){ return x; });
  if (!parts.length) throw new PErr('écris une expression', 0);
  return parts.map(function(p, i){
    var m = p.match(/^([A-Za-z][A-Za-z0-9]*)\s*=\s*(.*)$/);
    var name = m ? m[1] : (parts.length > 1 ? 'S' + (i + 1) : 'S');
    var e;
    try { e = parseExpr(m ? m[2] : p, known); }
    catch (err){ if (err instanceof PErr) err.msg = (parts.length > 1 ? 'sortie ' + name + ' : ' : '') + err.msg; throw err; }
    return {name:name, ast:e};
  });
}
function isLeaf(n){ return n.t === 'var' || n.t === 'const'; }
function evalN(n, env){
  switch (n.t){
    case 'var': return env[n.n] ? 1 : 0;
    case 'const': return n.v;
    case 'not': return evalN(n.args[0], env) ? 0 : 1;
  }
  var v = n.args.map(function(x){ return evalN(x, env); });
  var all = v.every(function(x){ return x; }), any = v.some(function(x){ return x; });
  var odd = v.reduce(function(s, x){ return s ^ x; }, 0);
  switch (n.t){
    case 'and': return all ? 1 : 0;
    case 'or': return any ? 1 : 0;
    case 'xor': return odd;
    case 'nand': return all ? 0 : 1;
    case 'nor': return any ? 0 : 1;
    case 'xnor': return odd ? 0 : 1;
  }
}
function varsOf(list, order){
  var acc = [];
  (function walk(n){ if (n.t === 'var'){ if (acc.indexOf(n.n) < 0) acc.push(n.n); } else if (n.args) n.args.forEach(walk); })({args:list.map(function(o){ return o.ast; })});
  if (order) return acc.sort(function(p, q){ var i = order.indexOf(p), j = order.indexOf(q); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
  return acc.sort();
}
var PREC = {or:1, xor:2, and:3};
function ovl(s, svg){ return svg ? '<tspan style="text-decoration:overline">' + s + '</tspan>' : '<span class="ov">' + s + '</span>'; }
function disp(n, parent, svg){
  if (n.t === 'var') return svg ? vnS(n.n) : vn(n.n);
  if (n.t === 'const') return String(n.v);
  if (n.t === 'not') return ovl(disp(n.args[0], null, svg), svg);
  if (n.t === 'nand' || n.t === 'nor' || n.t === 'xnor'){
    var sym = n.t === 'nand' ? '·' : (n.t === 'nor' ? ' + ' : ' ⊕ ');
    return ovl(n.args.map(function(x){ return disp(x, n.t === 'nand' ? 'and' : (n.t === 'nor' ? 'or' : 'xor'), svg); }).join(sym), svg);
  }
  var s = n.args.map(function(x){ return disp(x, n.t, svg); }).join(n.t === 'and' ? '·' : (n.t === 'or' ? ' + ' : ' ⊕ '));
  return (parent && PREC[parent] && PREC[n.t] < PREC[parent]) || (parent && parent !== n.t && PREC[parent] === PREC[n.t]) ? '(' + s + ')' : s;
}
function key(n){ return n.t === 'var' ? n.n : n.t === 'const' ? String(n.v) : n.t + '(' + n.args.map(key).join(',') + ')'; }
function gatesOf(n, acc, seen){
  if (isLeaf(n)) return acc;
  n.args.forEach(function(x){ gatesOf(x, acc, seen); });
  var k = key(n);
  if (!seen[k]){ seen[k] = 1; acc.push(n); }
  return acc;
}

/* ======================================================================
   Dessin des portes et des circuits
   ====================================================================== */
var ROW = 30, PIN = 20, COLW = 104, GW = 46, BUB = 8;
var INVERT = {not:1, nand:1, nor:1, xnor:1};
var IECL = {not:'1', and:'&', or:'≥1', xor:'=1', nand:'&', nor:'≥1', xnor:'=1'};
function bodyH(n){ var k = n.args.length; return n.t === 'not' ? 26 : Math.max(36, (k - 1) * PIN + 20); }
function backX(n, gx, py, top, h){
  if (SETTINGS.iec || n.t === 'not' || n.t === 'and' || n.t === 'nand') return gx;
  var t = (py - top) / h, Wo = GW - (INVERT[n.t] ? BUB : 0) - ((n.t === 'xor' || n.t === 'xnor') ? 7 : 0);
  return gx + 0.5 * Wo * t * (1 - t);
}
function shape(n, gx, top, h){
  var b = INVERT[n.t] ? BUB : 0, W = GW, s = '', y2 = top + h, cy = top + h / 2;
  if (SETTINGS.iec){
    var w = 38;
    s += '<rect class="gate" x="' + gx + '" y="' + top + '" width="' + w + '" height="' + h + '" rx="2"/>';
    s += '<text class="iec" x="' + (gx + w / 2) + '" y="' + (top + 15) + '" text-anchor="middle">' + IECL[n.t] + '</text>';
    if (b) s += '<circle class="gate" cx="' + (gx + w + 4) + '" cy="' + cy + '" r="4"/>';
    return {s:s, out:gx + w + (b ? 8 : 0)};
  }
  if (n.t === 'not'){
    s += '<path class="gate" d="M' + gx + ',' + top + ' L' + (gx + 30) + ',' + cy + ' L' + gx + ',' + y2 + ' Z"/>';
    s += '<circle class="gate" cx="' + (gx + 34) + '" cy="' + cy + '" r="4"/>';
    return {s:s, out:gx + 38};
  }
  var Wb = W - b;
  if (n.t === 'and' || n.t === 'nand'){
    var r = Math.min(h / 2, Wb * 0.55), flat = Wb - r;
    s += '<path class="gate" d="M' + gx + ',' + top + ' H' + f1(gx + flat) + ' A' + f1(r) + ',' + f1(h / 2) + ' 0 0 1 ' + f1(gx + flat) + ',' + y2 + ' H' + gx + ' Z"/>';
  } else {
    var off = (n.t === 'xor' || n.t === 'xnor') ? 7 : 0, x0 = gx + off, Wo = Wb - off;
    s += '<path class="gate" d="M' + x0 + ',' + top + ' Q' + f1(x0 + 0.25 * Wo) + ',' + cy + ' ' + x0 + ',' + y2 + ' Q' + f1(x0 + 0.62 * Wo) + ',' + y2 + ' ' + f1(x0 + Wo) + ',' + cy + ' Q' + f1(x0 + 0.62 * Wo) + ',' + top + ' ' + x0 + ',' + top + ' Z"/>';
    if (off) s += '<path class="gate-l" d="M' + gx + ',' + top + ' Q' + f1(gx + 0.25 * Wo) + ',' + cy + ' ' + gx + ',' + y2 + '"/>';
  }
  if (b) s += '<circle class="gate" cx="' + (gx + Wb + 4) + '" cy="' + cy + '" r="4"/>';
  return {s:s, out:gx + W};
}
/* une porte posée à la main : type, abscisse, ordonnée du centre, nombre d'entrées */
function gateAt(t, gx, cy, k){
  var n = {t:t, args:[]}, i;
  for (i = 0; i < (t === 'not' ? 1 : (k || 2)); i++) n.args.push({});
  var h = bodyH(n), top = cy - h / 2, sh = shape(n, gx, top, h), ins = [];
  for (i = 0; i < n.args.length; i++){
    var py = n.args.length === 1 ? cy : cy + (i - (n.args.length - 1) / 2) * PIN;
    ins.push({x:backX(n, gx, py, top, h), y:py});
  }
  return {s:sh.s, out:sh.out, y:cy, ins:ins};
}
function wireCls(v){ return v === null || v === undefined ? 'w wn' : (v ? 'w w1' : 'w w0'); }
function wp(d, v){ return '<path class="' + wireCls(v) + '" d="' + d + '"/>'; }
function jdot(x, y, v){ return '<circle class="jn ' + (v ? 'on' : 'off') + '" cx="' + x + '" cy="' + y + '" r="3.6"/>'; }
/* broche d'entrée cliquable (carré) et broche de sortie (rond) */
function ipin(id, x, y, v, label, lpos){
  var s = '<g class="ipin" data-id="' + id + '" tabindex="0" role="button" aria-label="entrée ' + esc(label.replace(/<[^>]*>/g, '')) + ', vaut ' + v + '"><rect class="ibox ' + (v ? 'on' : 'off') + '" x="' + (x - 12) + '" y="' + (y - 12) + '" width="24" height="24" rx="3"/><text class="pv" x="' + x + '" y="' + (y + 5) + '" text-anchor="middle">' + v + '</text></g>';
  if (label){
    var p = lpos || 'left';
    if (p === 'left') s += '<text class="pn" x="' + (x - 18) + '" y="' + (y + 5) + '" text-anchor="end">' + label + '</text>';
    else if (p === 'top') s += '<text class="pn" x="' + x + '" y="' + (y - 18) + '" text-anchor="middle">' + label + '</text>';
    else if (p === 'bottom') s += '<text class="pn" x="' + x + '" y="' + (y + 31) + '" text-anchor="middle">' + label + '</text>';
  }
  return s;
}
function opin(x, y, v, label, lpos){
  var s = '<circle class="opin ' + (v ? 'on' : 'off') + '" cx="' + x + '" cy="' + y + '" r="12"/><text class="pv" x="' + x + '" y="' + (y + 5) + '" text-anchor="middle">' + v + '</text>';
  if (label){
    var p = lpos || 'right';
    if (p === 'right') s += '<text class="pn" x="' + (x + 18) + '" y="' + (y + 5) + '">' + label + '</text>';
    else if (p === 'bottom') s += '<text class="pn" x="' + x + '" y="' + (y + 31) + '" text-anchor="middle">' + label + '</text>';
    else if (p === 'top') s += '<text class="pn" x="' + x + '" y="' + (y - 18) + '" text-anchor="middle">' + label + '</text>';
  }
  return s;
}
/* relie les broches cliquables d'un SVG à une fonction */
function bindPins(root, fn){
  each(root.querySelectorAll('.ipin'), function(g){
    var go = function(){ var id = g.getAttribute('data-id'); fn(id); var again = root.querySelector('.ipin[data-id="' + id + '"]'); if (again) again.focus({preventScroll:true}); };
    g.addEventListener('click', go);
    g.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); go(); } });
  });
}

function draw(outputs, env, opt){
  opt = opt || {};
  var vars = varsOf(outputs, opt.order), nv = vars.length;
  var railX = {};
  vars.forEach(function(v, j){ railX[v] = 24 + j * 34; });
  var x0 = 24 + nv * 34 + 8;
  function height(n){ return isLeaf(n) ? 0 : 1 + Math.max.apply(null, n.args.map(height)); }
  var H = 0; outputs.forEach(function(o){ H = Math.max(H, height(o.ast)); });
  var gateX = function(col){ return x0 + (col - 1) * COLW + 46; };
  var xOut = x0 + H * COLW + 46;
  var slot = 0, nodes = [];
  function place(n){
    if (isLeaf(n)){ n._y = slot * ROW; slot++; return; }
    n.args.forEach(place);
    var ys = n.args.map(function(c){ return c._y; });
    n._y = ys.reduce(function(a, b){ return a + b; }, 0) / ys.length;
    n._h = height(n);
    nodes.push(n);
  }
  outputs.forEach(function(o, oi){ if (oi) slot += 0.6; place(o.ast); });
  var maxY = (slot - 1) * ROW;
  var nameW = Math.max.apply(null, outputs.map(function(o){ return o.name.length; })) * 10 + 30;
  var svgW = xOut + 40 + nameW, top = -64, svgH = maxY + 30 - top;
  var parts = [], junctions = [], railBottom = {};
  vars.forEach(function(v){ railBottom[v] = -26; });
  var labels = [];
  function srcOf(c){
    if (c.t === 'var'){ junctions.push({x:railX[c.n], y:c._y, v:env[c.n] ? 1 : 0}); railBottom[c.n] = Math.max(railBottom[c.n], c._y); return {x:railX[c.n], y:c._y}; }
    if (c.t === 'const'){ parts.push('<text class="cst" x="' + (x0 - 6) + '" y="' + (c._y + 4) + '" text-anchor="end">' + c.v + '</text>'); return {x:x0 - 2, y:c._y}; }
    return {x:c._out, y:c._y};
  }
  nodes.sort(function(a, b){ return a._h - b._h; });
  var gateSvg = [];
  nodes.forEach(function(n){
    var gx = gateX(n._h), h = bodyH(n), topY = n._y - h / 2, k = n.args.length;
    var sh = shape(n, gx, topY, h);
    n._out = sh.out;
    gateSvg.push(sh.s);
    n.args.forEach(function(c, j){
      var py = k === 1 ? n._y : n._y + (j - (k - 1) / 2) * PIN;
      var src = srcOf(c), cv = evalN(c, env);
      var down = src.y < py;
      var bend = gx - 12 - 8 * (down ? (k - 1 - j) : j);
      var px = backX(n, gx, py, topY, h), d;
      if (Math.abs(src.y - py) < 0.5) d = 'M' + f1(src.x) + ',' + f1(src.y) + ' H' + f1(px);
      else d = 'M' + f1(src.x) + ',' + f1(src.y) + ' H' + f1(bend) + ' V' + f1(py) + ' H' + f1(px);
      parts.push(wp(d, cv));
    });
    if (opt.labels) labels.push('<text class="wl" x="' + f1(n._out + 4) + '" y="' + f1(n._y - 6) + '">' + disp(n, null, true) + '</text>');
  });
  outputs.forEach(function(o){
    var n = o.ast, src = srcOf(n), v = evalN(n, env);
    parts.push(wp('M' + f1(src.x) + ',' + f1(src.y) + ' H' + (xOut + 10), v));
    parts.push(opin(xOut + 22, f1(n._y), v, vnS(o.name)));
  });
  var rails = [];
  vars.forEach(function(v){
    var x = railX[v], val = env[v] ? 1 : 0;
    rails.push(wp('M' + x + ',-26 V' + f1(railBottom[v]), val));
    rails.push('<g class="ipin" data-v="' + esc(v) + '" tabindex="0" role="button" aria-label="entrée ' + esc(v) + ', vaut ' + val + '"><rect class="ibox ' + (val ? 'on' : 'off') + '" x="' + (x - 12) + '" y="-50" width="24" height="24" rx="3"/><text class="pv" x="' + x + '" y="-33" text-anchor="middle">' + val + '</text></g>');
    rails.push('<text class="pn" x="' + x + '" y="-56" text-anchor="middle">' + vnS(v) + '</text>');
  });
  var jn = junctions.map(function(j){ return jdot(j.x, f1(j.y), j.v); });
  return '<svg viewBox="0 ' + top + ' ' + svgW + ' ' + svgH + '" width="' + svgW + '" height="' + svgH + '" style="max-width:100%;height:auto;min-width:' + Math.min(svgW, 300) + 'px" role="img" aria-label="Circuit logique">'
    + rails.join('') + parts.join('') + jn.join('') + gateSvg.join('') + labels.join('') + '</svg>';
}

/* ---------- table de vérité ---------- */
function tableHTML(outputs, env, opt){
  opt = opt || {};
  var vars = varsOf(outputs, opt.order), cols = [], seen = {};
  if (!opt.noSub) outputs.forEach(function(o){ gatesOf(o.ast, cols, seen); });
  var outKeys = outputs.map(function(o){ return key(o.ast); });
  cols = cols.filter(function(c){ return outKeys.indexOf(key(c)) < 0 && c.t !== 'not'; });
  var h = '<div class="tw"><table class="c tight tt"><tr>';
  vars.forEach(function(v){ h += '<th>' + vn(v) + '</th>'; });
  cols.forEach(function(c){ h += '<th class="sub">' + disp(c, null) + '</th>'; });
  outputs.forEach(function(o){ h += '<th class="outc">' + vn(o.name) + (isLeaf(o.ast) || opt.hideExpr ? '' : ' = ' + disp(o.ast, null)) + '</th>'; });
  h += '</tr>';
  var n = Math.pow(2, vars.length);
  for (var r = 0; r < n; r++){
    var e = {}, cur = true;
    vars.forEach(function(v, j){ e[v] = (r >> (vars.length - 1 - j)) & 1; if (env && (env[v] ? 1 : 0) !== e[v]) cur = false; });
    h += '<tr' + (env && cur ? ' class="hl"' : '') + '>';
    vars.forEach(function(v){ h += '<td>' + e[v] + '</td>'; });
    cols.forEach(function(c){ var x = evalN(c, e); h += '<td class="' + (x ? 'one' : 'zero') + '">' + x + '</td>'; });
    outputs.forEach(function(o){ var x = evalN(o.ast, e); h += '<td class="outc ' + (x ? 'one' : 'zero') + '">' + x + '</td>'; });
    h += '</tr>';
  }
  return h + '</table></div>';
}
function sameTable(o1, o2, order){
  var vars = varsOf([o1, o2], order), n = Math.pow(2, vars.length);
  for (var r = 0; r < n; r++){
    var e = {};
    vars.forEach(function(v, j){ e[v] = (r >> (vars.length - 1 - j)) & 1; });
    if (evalN(o1.ast, e) !== evalN(o2.ast, e)) return e;
  }
  return null;
}
function countGates(list){ var seen = {}, acc = []; list.forEach(function(o){ gatesOf(o.ast, acc, seen); }); return acc.length; }
function tooBig(outputs){
  var g = 0, d = 0;
  function walk(n, dep){ if (isLeaf(n)) return; g++; d = Math.max(d, dep); n.args.forEach(function(x){ walk(x, dep + 1); }); }
  outputs.forEach(function(o){ walk(o.ast, 1); });
  return g > 18 || d > 7;
}

/* ---------- un circuit vivant ---------- */
function Circuit(root, outputs, opt){
  opt = opt || {};
  var env = {}, vars = varsOf(outputs, opt.order);
  (opt.init || '').split('').forEach(function(ch, i){ if (vars[i]) env[vars[i]] = ch === '1' ? 1 : 0; });
  vars.forEach(function(v){ if (env[v] === undefined) env[v] = 0; });
  function render(){
    var h = '';
    if (tooBig(outputs)) h += '<div class="msg meh">Circuit trop grand pour le dessin : la table de vérité est quand même calculée.</div>';
    else h += '<div class="circ-fig">' + draw(outputs, env, {order:opt.order}) + '</div>';
    if (opt.verdict){
      var diff = sameTable(outputs[0], outputs[1], opt.order);
      h += diff ? '<div class="msg ko"><b>Pas équivalentes :</b> pour ' + Object.keys(diff).map(function(v){ return vn(v) + ' = ' + diff[v]; }).join(', ') + ', ' + vn(outputs[0].name) + ' et ' + vn(outputs[1].name) + ' diffèrent.</div>'
                : '<div class="msg ok"><b>Équivalentes :</b> les deux sorties ont la même colonne dans la table.</div>';
    }
    if (!opt.noTable) h += tableHTML(outputs, env, {hideExpr:opt.hideExpr, noSub:opt.noSub, order:opt.order});
    root.innerHTML = h;
    each(root.querySelectorAll('.ipin'), function(g){
      var tog = function(){ var v = g.getAttribute('data-v'); env[v] = env[v] ? 0 : 1; render(); var again = root.querySelector('.ipin[data-v="' + v + '"]'); if (again) again.focus({preventScroll:true}); };
      g.addEventListener('click', tog);
      g.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tog(); } });
    });
  }
  render();
  REDRAW.push(render);
  return {render:render, env:env};
}
function listVars(s){ return s ? s.split(',').map(function(x){ return x.trim(); }).filter(function(x){ return x; }) : null; }
function initCirc(scope){
  each((scope || document).querySelectorAll('.circ[data-expr]'), function(el){
    if (el._init) return; el._init = true;
    var known = listVars(el.getAttribute('data-vars')), outs;
    try { outs = parseProgram(el.getAttribute('data-expr'), known); } catch (e){ el.textContent = 'Erreur : ' + (e.msg || e); return; }
    Circuit(el, outs, {order:known, init:el.getAttribute('data-init') || '', noTable:el.hasAttribute('data-notable'), hideExpr:el.hasAttribute('data-hide'), noSub:el.hasAttribute('data-nosub') || el.hasAttribute('data-hide'), verdict:el.hasAttribute('data-verdict')});
  });
}

/* ---------- choix des symboles ---------- */
function initSym(){
  each(document.querySelectorAll('.symtog'), function(box){
    box.innerHTML = '<span class="note" style="margin:0">Symboles :</span><span class="seg" role="group" aria-label="Famille de symboles"><button type="button" data-s="us" aria-pressed="true">américains (Logisim)</button><button type="button" data-s="iec" aria-pressed="false">européens (CEI)</button></span>';
  });
  each(document.querySelectorAll('.symtog button'), function(b){
    b.addEventListener('click', function(){
      SETTINGS.iec = b.getAttribute('data-s') === 'iec';
      each(document.querySelectorAll('.symtog button'), function(x){ x.setAttribute('aria-pressed', (x.getAttribute('data-s') === 'iec') === SETTINGS.iec ? 'true' : 'false'); });
      REDRAW.forEach(function(f){ f(); });
    });
  });
}

/* ---------- exercices : expression à écrire ---------- */
function initXck(){
  each(document.querySelectorAll('.xck'), function(box){
    var known = listVars(box.getAttribute('data-vars'));
    var target = {name:'S', ast:parseExpr(box.getAttribute('data-target'), known)};
    var id = box.getAttribute('data-id'), name = box.getAttribute('data-name') || 'S';
    box.insertAdjacentHTML('beforeend', '<div class="row"><label class="fld" style="flex:1 1 240px">ta réponse : ' + vn(name) + ' =<input id="' + id + '" type="text" autocomplete="off" spellcheck="false"></label><button type="button" class="btn ghost">Vérifier</button></div><div class="xr" aria-live="polite"></div>');
    var inp = $(id), r = box.querySelector('.xr');
    function check(){
      var mine;
      try { mine = parseExpr(inp.value, known); }
      catch (e){ if (!(e instanceof PErr)) throw e; r.innerHTML = '<div class="msg ko">Je n\'ai pas compris : ' + esc(e.msg) + '.</div>'; return; }
      var mo = {name:'toi', ast:mine};
      var diff = sameTable(target, mo, known);
      if (diff){
        var vs = Object.keys(diff);
        r.innerHTML = '<div class="msg ko"><b>Pas encore.</b> Pour ' + vs.map(function(v){ return vn(v) + ' = ' + diff[v]; }).join(', ') + ', ton expression donne ' + evalN(mine, diff) + ' alors qu\'il faut ' + evalN(target.ast, diff) + '.</div>';
        return;
      }
      r.innerHTML = '<div class="msg ok"><b>Juste :</b> ton expression a exactement la même table de vérité. ' + (box.hasAttribute('data-show') ? 'Une réponse possible : ' + vn(name) + ' = ' + disp(target.ast, null) + '.' : '') + '</div>';
    }
    box.querySelector('button').addEventListener('click', check);
    inp.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); check(); } });
  });
}

/* ---------- exercices : réponse courte (nombres, bits) ---------- */
function normA(s){ return String(s).toLowerCase().replace(/[\s  ]+/g, '').replace(/[−–]/g, '-').replace(/,/g, '.'); }
function initQA(){
  each(document.querySelectorAll('.qa'), function(box, bi){
    var fields = [];
    if (box.getAttribute('data-fields')){
      box.getAttribute('data-fields').split(';').forEach(function(p){ var i = p.indexOf('::'); fields.push({lab:p.slice(0, i).trim(), ans:p.slice(i + 2).split('|')}); });
    } else fields.push({lab:box.getAttribute('data-label') || 'ta réponse', ans:(box.getAttribute('data-ans') || '').split('|')});
    var num = box.hasAttribute('data-num'), tol = +(box.getAttribute('data-tol') || 1e-9);
    var h = '<div class="qa-f">';
    fields.forEach(function(f, i){ h += '<label class="fld" id="qa' + bi + '_' + i + 'l">' + f.lab + '<input id="qa' + bi + '_' + i + '" type="text" inputmode="' + (num ? 'decimal' : 'text') + '" autocomplete="off" spellcheck="false"></label>'; });
    h += '<button type="button" class="btn ghost">Vérifier</button></div><div class="xr" aria-live="polite"></div>';
    box.insertAdjacentHTML('beforeend', h);
    var r = box.querySelector('.xr');
    function good(f, v){
      var x = normA(v);
      if (!x) return false;
      return f.ans.some(function(a){
        if (num){ var p = parseFloat(x.replace(/[^0-9.\-e]/g, '')), q = parseFloat(a); return isFinite(p) && Math.abs(p - q) <= tol * Math.max(1, Math.abs(q)); }
        return normA(a) === x;
      });
    }
    function check(){
      var bad = [], empty = false;
      fields.forEach(function(f, i){
        var inp = $('qa' + bi + '_' + i), lab = $('qa' + bi + '_' + i + 'l');
        if (!normA(inp.value)) empty = true;
        var ok = good(f, inp.value);
        lab.classList.toggle('ok', ok); lab.classList.toggle('ko', !ok);
        if (!ok) bad.push(f.lab.replace(/<[^>]*>/g, '').replace(/\s*=\s*$/, ''));
      });
      if (!bad.length) r.innerHTML = '<div class="msg ok"><b>Juste.</b> ' + (box.getAttribute('data-ok') || '') + '</div>';
      else r.innerHTML = '<div class="msg ko"><b>Pas encore' + (fields.length > 1 ? ' pour : ' + bad.join(', ') : '') + '.</b> ' + (empty ? 'Remplis chaque case. ' : '') + (box.getAttribute('data-hint') || 'Reprends le calcul pas à pas.') + '</div>';
    }
    box.querySelector('button').addEventListener('click', check);
    each(box.querySelectorAll('input'), function(inp){ inp.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); check(); } }); });
  });
}

/* ---------- indices progressifs ---------- */
function initHints(){
  each(document.querySelectorAll('.hints'), function(hs){
    var ps = hs.querySelectorAll('p'), n = 0;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn ghost';
    function lab(){ b.textContent = n < ps.length ? 'Indice ' + (n + 1) + ' sur ' + ps.length : 'Tous les indices sont affichés'; b.disabled = n >= ps.length; }
    b.addEventListener('click', function(){ if (n < ps.length){ ps[n].classList.add('shown'); n++; lab(); } });
    lab();
    hs.appendChild(b);
  });
}

/* ---------- boutons de bits ---------- */
/* groups : [{label, names:['A3',...], get(i), set(i)}] ; crée des boutons .sbit */
function bitButtons(container, groups, onChange){
  container.innerHTML = '<div class="bitrow">' + groups.map(function(g, gi){
    return '<div class="bitgrp"><span class="gl">' + g.label + '</span><span class="gb">' + g.names.map(function(nm, i){
      return '<button type="button" class="sbit" data-g="' + gi + '" data-i="' + i + '" aria-label="' + esc(nm) + '"><span class="sn">' + vn(nm) + '</span><span class="sb"></span></button>';
    }).join('') + '</span></div>';
  }).join('') + '</div>';
  function refresh(){
    each(container.querySelectorAll('.sbit'), function(b){
      var g = groups[+b.getAttribute('data-g')], v = g.get(+b.getAttribute('data-i'));
      b.querySelector('.sb').textContent = v;
      b.setAttribute('aria-pressed', v ? 'true' : 'false');
      if (g.disabled) b.disabled = !!g.disabled();
    });
  }
  each(container.querySelectorAll('.sbit'), function(b){
    b.addEventListener('click', function(){ var g = groups[+b.getAttribute('data-g')], i = +b.getAttribute('data-i'); g.set(i, g.get(i) ? 0 : 1); refresh(); if (onChange) onChange(); });
  });
  refresh();
  return refresh;
}
function segButtons(items, cur, label){
  return '<span class="seg" role="group" aria-label="' + esc(label) + '">' + items.map(function(it){ return '<button type="button" data-v="' + esc(it[0]) + '" aria-pressed="' + (it[0] === cur) + '">' + it[1] + '</button>'; }).join('') + '</span>';
}
function bindSeg(scope, fn){
  each(scope.querySelectorAll('.seg button'), function(b){
    b.addEventListener('click', function(){
      each(b.parentNode.querySelectorAll('button'), function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      fn(b.getAttribute('data-v'), b);
    });
  });
}

/* ---------- petits outils SVG ---------- */
function svgOpen(W, H, label, minw){ return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="max-width:100%;height:auto;min-width:' + (minw || Math.min(W, 320)) + 'px" role="img" aria-label="' + esc(label) + '">'; }
function trap(x1, y1a, y1b, x2, y2a, y2b){ return '<path class="gate" d="M' + x1 + ',' + y1a + ' L' + x2 + ',' + y2a + ' L' + x2 + ',' + y2b + ' L' + x1 + ',' + y1b + ' Z"/>'; }
/* ordonnée du bord haut ou bas d'un trapèze en x */
function edgeY(x, x1, ya, x2, yb){ return ya + (yb - ya) * (x - x1) / (x2 - x1); }
function txt(x, y, s, cls, anchor){ return '<text class="' + (cls || 'bs') + '" x="' + x + '" y="' + y + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + s + '</text>'; }

function initGeneric(){ initMQ(); initCirc(); initSym(); initXck(); initQA(); initHints(); }

/* ======================================================================
   Page 2 : logique séquentielle
   ====================================================================== */
var QB = ovl('Q', true);            /* Q barre, en SVG */
function arr(s){ return s.split('').map(Number); }
function clkStr(n){ var s = ''; for (var k = 0; k < n; k++) s += (k % 4 >= 2) ? '1' : '0'; return s; }

/* ---------------- dessin d'un chronogramme ----------------
   rows : [{label, type:'clk'|'bit'|'bus'|'bars', v:[...], cls, edit, bad:[...]}]
   une valeur null est inconnue (pointillés) */
function chronoSVG(rows, opt){
  opt = opt || {};
  var n = opt.n || 0; rows.forEach(function(r){ n = Math.max(n, r.v.length); });
  var cw = opt.cw || 24, rh = 34, lw = opt.lw || 64, pad = opt.pad || 0;
  var W = lw + n * cw + 12, H = rows.length * rh + 8 + pad;
  var X = function(k){ return lw + k * cw; };
  var s = '<svg class="chrono" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="max-width:100%;height:auto;min-width:' + Math.min(W, opt.minw || 420) + 'px" role="img" aria-label="' + esc(opt.label || 'Chronogramme') + '">';
  var clk = null; rows.forEach(function(r){ if (r.type === 'clk' && !clk) clk = r; });
  var k;
  if (clk) for (k = 1; k < clk.v.length; k++) if (clk.v[k - 1] === 0 && clk.v[k] === 1) s += '<line class="ce" x1="' + X(k) + '" y1="4" x2="' + X(k) + '" y2="' + (rows.length * rh + 4) + '"/>';
  rows.forEach(function(r, i){
    var top = i * rh + 6, hi = top + 4, lo = top + rh - 10, mid = (hi + lo) / 2;
    if (r.edit) s += '<rect class="rowbg" x="' + lw + '" y="' + (top - 1) + '" width="' + (n * cw) + '" height="' + (rh - 4) + '" rx="4"/>';
    if (r.bad) r.bad.forEach(function(b, j){ if (b) s += '<rect class="bad" x="' + X(j) + '" y="' + (top - 1) + '" width="' + cw + '" height="' + (rh - 4) + '"/>'; });
    s += '<text class="cl" x="' + (lw - 8) + '" y="' + (mid + 5) + '" text-anchor="end">' + r.label + '</text>';
    if (r.type === 'bus'){
      var a = 0;
      while (a < r.v.length){
        var b2 = a; while (b2 + 1 < r.v.length && r.v[b2 + 1] === r.v[a]) b2++;
        var xa = X(a), xb = X(b2 + 1);
        if (r.v[a] === null) s += '<line class="unk" x1="' + xa + '" y1="' + mid + '" x2="' + xb + '" y2="' + mid + '"/>';
        else {
          s += '<path class="bz" d="M' + xa + ',' + mid + ' L' + (xa + 4) + ',' + hi + ' H' + (xb - 4) + ' L' + xb + ',' + mid + ' L' + (xb - 4) + ',' + lo + ' H' + (xa + 4) + ' Z"/>';
          if (xb - xa >= 22) s += '<text class="bzt" x="' + ((xa + xb) / 2) + '" y="' + (mid + 4) + '" text-anchor="middle">' + esc(r.v[a]) + '</text>';
        }
        a = b2 + 1;
      }
    } else if (r.type === 'bars'){
      r.v.forEach(function(x, j){ if (x){ var h = (lo - hi) * x / 4; s += '<rect class="bar" x="' + (X(j) + 3) + '" y="' + (lo - h) + '" width="' + (cw - 6) + '" height="' + h + '"/>'; } });
      s += '<line class="unk" x1="' + lw + '" y1="' + lo + '" x2="' + X(r.v.length) + '" y2="' + lo + '"/>';
    } else {
      var d = '', prev = null;
      for (k = 0; k < r.v.length; k++){
        var v = r.v[k];
        if (v === null || v === undefined){ if (prev !== null) prev = null; s += '<line class="unk" x1="' + X(k) + '" y1="' + mid + '" x2="' + X(k + 1) + '" y2="' + mid + '"/>'; continue; }
        var y = v ? hi : lo;
        if (prev === null) d += 'M' + X(k) + ',' + y; else if (prev !== v) d += 'V' + y;
        d += 'H' + X(k + 1); prev = v;
      }
      if (d) s += '<path class="wv' + (r.type === 'clk' ? ' ck' : '') + (r.cls ? ' ' + r.cls : '') + '" d="' + d + '"/>';
      if (r.type === 'clk') for (k = 1; k < r.v.length; k++) if (r.v[k - 1] === 0 && r.v[k] === 1) s += '<path class="ca" d="M' + (X(k) - 4) + ',' + (mid + 4) + ' L' + X(k) + ',' + (mid - 3) + ' L' + (X(k) + 4) + ',' + (mid + 4) + '"/>';
    }
    if (r.edit){
      s += '<g class="ed" data-row="' + r.edit.row + '" tabindex="0" role="group" aria-label="ligne ' + esc(r.edit.name) + ' à compléter : flèches gauche et droite pour choisir un instant, Entrée pour inverser la suite">';
      for (k = 0; k < n; k++) s += '<rect class="hit" data-k="' + k + '" x="' + X(k) + '" y="' + (top - 1) + '" width="' + cw + '" height="' + (rh - 4) + '"/>';
      s += '<rect class="cur" x="' + (X(r.edit.cur || 0) + 1) + '" y="' + top + '" width="' + (cw - 2) + '" height="' + (rh - 6) + '" style="visibility:' + (r.edit.focus ? 'visible' : 'hidden') + '"/>';
      s += '</g>';
    }
  });
  if (opt.extra) s += opt.extra(X, rh, lw);
  return s + '</svg>';
}
function histRows(hist, defs, N){
  var h = hist.slice(-N);
  return defs.map(function(d){ return {label:d.label, type:d.type || 'bit', v:h.map(function(e){ return e[d.key]; })}; });
}

/* ---------------- deux inverseurs en boucle ---------------- */
(function(){
  var root = $('bist'); if (!root) return;
  var Q = 1;
  root.innerHTML = '<p class="lbl">Deux inverseurs en boucle</p><div class="row">' + segButtons([['1', 'état Q = 1'], ['0', 'état Q = 0']], '1', 'État') + '</div><div class="fig bi-fig"></div><p class="note bi-t" aria-live="polite"></p>';
  var fig = root.querySelector('.bi-fig'), t = root.querySelector('.bi-t');
  function render(){
    var nq = 1 - Q, s = svgOpen(360, 180, 'Deux portes NON dont chaque sortie est reliée à l\'entrée de l\'autre');
    var g1 = gateAt('not', 150, 50), g2 = gateAt('not', 150, 140);
    s += wp('M188,50 H300', Q) + wp('M260,50 V140 H188', Q) + jdot(260, 50, Q) + opin(312, 50, Q, 'Q');
    s += wp('M150,140 H90 V50 H150', nq);
    s += g1.s + '<g transform="rotate(180 169 140)">' + g2.s + '</g>';
    s += '<text class="tag" x="224" y="40">Q = ' + Q + '</text><text class="tag" x="70" y="100" text-anchor="end">' + QB + ' = ' + nq + '</text>';
    fig.innerHTML = s + '</svg>';
    t.innerHTML = 'La porte du bas reçoit Q = ' + Q + ' et sort ' + nq + ' ; la porte du haut reçoit ' + nq + ' et sort ' + Q + ' : on retombe sur Q = ' + Q + '. Cet état se maintient tout seul.';
  }
  bindSeg(root, function(v){ Q = +v; render(); });
  render();
})();

/* ---------------- l'oscillateur en anneau ---------------- */
(function(){
  var root = $('ring'); if (!root) return;
  var s = svgOpen(420, 120, 'Trois portes NON en anneau');
  var xs = [80, 190, 300];
  s += '<path class="w wn" d="M338,50 H370 V100 H40 V50 H80"/>';
  s += '<path class="w wn" d="M118,50 H190"/><path class="w wn" d="M228,50 H300"/>';
  xs.forEach(function(x){ s += gateAt('not', x, 50).s; });
  s += '<text class="tag" x="150" y="40" text-anchor="middle">a</text><text class="tag" x="260" y="40" text-anchor="middle">b</text><text class="tag" x="354" y="40" text-anchor="middle">c</text>';
  s += '</svg>';
  var a = [0], b = [1], c = [0];
  for (var t = 1; t < 18; t++){ a.push(1 - c[t - 1]); b.push(1 - a[t - 1]); c.push(1 - b[t - 1]); }
  root.innerHTML = s + chronoSVG([{label:'a', v:a}, {label:'b', v:b}, {label:'c', v:c}], {cw:22, label:'Chronogramme des trois signaux de l\'anneau'});
})();

/* ---------------- le verrou RS ---------------- */
(function(){
  var root = $('srl'); if (!root) return;
  var S = 0, R = 0, Q = 0, Qb = 1, hist = [], note = '';
  root.innerHTML = '<p class="lbl">Le verrou RS à portes NOR</p><div class="fig sr-fig"></div><div class="row"><button type="button" class="btn ghost sr-rel">Relâcher S et R en même temps</button><button type="button" class="btn ghost sr-clr">Effacer le chronogramme</button></div><div class="sr-msg" aria-live="polite"></div><div class="fig sr-chr"></div>';
  var fig = root.querySelector('.sr-fig'), msg = root.querySelector('.sr-msg'), chr = root.querySelector('.sr-chr'), rel = root.querySelector('.sr-rel');
  function stepOnce(){ var nq = (R || Qb) ? 0 : 1, nb = (S || Q) ? 0 : 1, ch = nq !== Q || nb !== Qb; Q = nq; Qb = nb; return ch; }
  function settle(){ for (var i = 0; i < 20; i++) if (!stepOnce()) return true; return false; }
  function rec(){ hist.push({S:S, R:R, Q:Q, Qb:Qb}); if (hist.length > 40) hist.shift(); }
  function render(){
    var s = svgOpen(480, 230, 'Verrou RS : deux portes NOR croisées');
    var top = gateAt('nor', 200, 70, 2), bot = gateAt('nor', 200, 160, 2);
    s += wp('M62,60 H' + f1(top.ins[0].x), R) + ipin('R', 50, 60, R, 'R');
    s += wp('M62,170 H' + f1(bot.ins[1].x), S) + ipin('S', 50, 170, S, 'S');
    s += wp('M246,70 H400', Q) + opin(412, 70, Q, 'Q');
    s += wp('M246,160 H400', Qb) + opin(412, 160, Qb, QB);
    s += wp('M300,70 V100 L170,124 V150 H' + f1(bot.ins[0].x), Q) + jdot(300, 70, Q);
    s += wp('M320,160 V128 L180,104 V80 H' + f1(top.ins[1].x), Qb) + jdot(320, 160, Qb);
    s += top.s + bot.s;
    fig.innerHTML = s + '</svg>';
    bindPins(fig, function(id){ if (id === 'S') S ^= 1; else R ^= 1; note = ''; settle(); rec(); render(); });
    rel.disabled = !(S && R);
    var m;
    if (note) m = note;
    else if (S && R) m = '<div class="msg ko"><b>S = R = 1 : combinaison interdite.</b> Les deux portes reçoivent un 1, donc Q = <span class="ov">Q</span> = 0 : les deux sorties ne sont plus complémentaires. Essaie « relâcher S et R en même temps ».</div>';
    else if (S) m = '<div class="msg ok"><b>S = 1 : mise à 1.</b> Q = 1. Remets S à 0 : Q restera à 1.</div>';
    else if (R) m = '<div class="msg ok"><b>R = 1 : mise à 0.</b> Q = 0. Remets R à 0 : Q restera à 0.</div>';
    else m = '<div class="msg info"><b>S = R = 0 : mémorisation.</b> Les deux NOR se comportent comme deux NON en boucle : Q garde sa valeur, ici ' + Q + '.</div>';
    msg.innerHTML = m;
    chr.innerHTML = hist.length ? chronoSVG(histRows(hist, [{label:'S', key:'S'}, {label:'R', key:'R'}, {label:'Q', key:'Q'}, {label:QB, key:'Qb'}], 16), {cw:28, n:16, label:'Chronogramme du verrou RS'}) : '';
  }
  rel.addEventListener('click', function(){
    if (!(S && R)) return;
    S = 0; R = 0;
    for (var i = 0; i < 6; i++){ stepOnce(); rec(); }
    var r = Math.random() < 0.5 ? 1 : 0; Q = r; Qb = 1 - r; rec();
    note = '<div class="msg meh"><b>Métastabilité.</b> Avec deux portes parfaitement identiques, Q et <span class="ov">Q</span> passent ensemble à 1, puis ensemble à 0, sans fin : le chronogramme le montre. Dans un vrai circuit, une porte est toujours un peu plus rapide, et le verrou finit par tomber d\'un côté, au hasard. Cette fois, il est tombé sur Q = ' + r + '. Recommence : le résultat peut changer.</div>';
    render();
  });
  root.querySelector('.sr-clr').addEventListener('click', function(){ hist = []; rec(); render(); });
  rec();
  render();
})();

/* ---------------- le verrou D ---------------- */
(function(){
  var root = $('dlat'); if (!root) return;
  var D = 1, E = 0, Q = 0, view = 'bloc', hist = [];
  root.innerHTML = '<p class="lbl">Le verrou D</p><div class="row">' + segButtons([['bloc', 'le symbole'], ['int', 'l\'intérieur']], view, 'Vue') + '</div><div class="fig dl-fig"></div><div class="dl-msg" aria-live="polite"></div><div class="fig dl-chr"></div>';
  var fig = root.querySelector('.dl-fig'), msg = root.querySelector('.dl-msg'), chr = root.querySelector('.dl-chr');
  function rec(){ hist.push({D:D, E:E, Q:Q}); if (hist.length > 40) hist.shift(); }
  function upd(){ if (E) Q = D; rec(); }
  function render(){
    var s, Sv = D & E, Rv = (1 - D) & E;
    if (view === 'bloc'){
      s = svgOpen(420, 210, 'Symbole du verrou D');
      s += '<rect class="blk' + (E ? ' on' : '') + '" x="180" y="40" width="120" height="130" rx="4"/>' + txt(240, 112, 'verrou D', 'bt', 'middle') + txt(240, 130, E ? 'transparent' : 'verrouillé', 'bs', 'middle');
      s += wp('M72,70 H180', D) + ipin('D', 60, 70, D, 'D') + txt(188, 74, 'D', 'bs');
      s += wp('M72,140 H180', E) + ipin('E', 60, 140, E, 'E') + txt(188, 144, 'E', 'bs');
      s += wp('M300,70 H348', Q) + opin(360, 70, Q, 'Q') + txt(292, 74, 'Q', 'bs', 'end');
      s += wp('M300,140 H348', 1 - Q) + opin(360, 140, 1 - Q, QB) + '<text class="bs" x="292" y="144" text-anchor="end">' + QB + '</text>';
    } else {
      s = svgOpen(510, 240, 'Intérieur du verrou D : deux portes ET, une porte NON et un verrou RS', 420);
      var a1 = gateAt('and', 200, 70, 2), a2 = gateAt('and', 200, 160, 2), nt = gateAt('not', 110, 210);
      s += wp('M52,60 H200', D) + wp('M90,60 V210 H110', D) + jdot(90, 60, D) + ipin('D', 40, 60, D, 'D');
      s += wp('M52,135 H175', E) + wp('M175,135 V80 H200', E) + wp('M175,135 V150 H200', E) + jdot(175, 135, E) + ipin('E', 40, 135, E, 'E');
      s += wp('M148,210 H185 V170 H200', 1 - D);
      s += wp('M246,70 H290', Sv) + wp('M246,160 H290', Rv);
      s += '<text class="tag" x="268" y="62" text-anchor="middle">S</text><text class="tag" x="268" y="152" text-anchor="middle">R</text>';
      s += '<rect class="blk" x="290" y="40" width="90" height="150" rx="4"/>' + txt(335, 112, 'verrou', 'bt', 'middle') + txt(335, 128, 'RS', 'bt', 'middle');
      s += txt(298, 74, 'S', 'bs') + txt(298, 164, 'R', 'bs') + txt(372, 74, 'Q', 'bs', 'end') + '<text class="bs" x="372" y="164" text-anchor="end">' + QB + '</text>';
      s += wp('M380,70 H440', Q) + opin(452, 70, Q, 'Q') + wp('M380,160 H440', 1 - Q) + opin(452, 160, 1 - Q, QB);
      s += a1.s + a2.s + nt.s;
      s += '<text class="tag" x="160" y="226" text-anchor="middle">' + ovl('D', true) + '</text>';
    }
    fig.innerHTML = s + '</svg>';
    bindPins(fig, function(id){ if (id === 'D') D ^= 1; else E ^= 1; upd(); render(); });
    msg.innerHTML = E ? '<div class="msg ok"><b>E = 1 : transparent.</b> Q recopie D' + (view === 'int' ? ' (S = D·E = ' + Sv + ', R = D̄·E = ' + Rv + ')' : '') + '. Change D : Q suit.</div>'
                      : '<div class="msg info"><b>E = 0 : verrouillé.</b> ' + (view === 'int' ? 'S = R = 0, le verrou RS mémorise. ' : '') + 'Q garde la valeur ' + Q + ', même si D change.</div>';
    chr.innerHTML = chronoSVG(histRows(hist, [{label:'D', key:'D'}, {label:'E', key:'E'}, {label:'Q', key:'Q'}], 16), {cw:28, n:16, label:'Chronogramme du verrou D'});
  }
  bindSeg(root, function(v){ view = v; render(); });
  rec(); render();
})();

/* ---------------- la bascule D ---------------- */
(function(){
  var root = $('dff'); if (!root) return;
  var D = 1, C = 0, M = 1, Q = 0, view = 'bloc', hist = [];
  root.innerHTML = '<p class="lbl">La bascule D</p><div class="row">' + segButtons([['bloc', 'le symbole'], ['int', 'l\'intérieur : maître et esclave']], view, 'Vue') + '</div><div class="fig df-fig"></div><div class="row"><button type="button" class="btn df-edge">Front montant</button></div><div class="df-msg" aria-live="polite"></div><div class="fig df-chr"></div>';
  var fig = root.querySelector('.df-fig'), msg = root.querySelector('.df-msg'), chr = root.querySelector('.df-chr'), last = '';
  function rec(){ hist.push({C:C, D:D, M:M, Q:Q}); if (hist.length > 40) hist.shift(); }
  function setD(){ D ^= 1; if (!C) M = D; last = C ? 'D a changé pendant CLK = 1 : le maître est fermé, Q ne bouge pas.' : 'D a changé pendant CLK = 0 : le maître le suit, mais l\'esclave est fermé : Q ne bouge pas.'; rec(); }
  function setC(){ C ^= 1; if (C){ Q = M; last = 'Front montant : le maître se ferme sur D = ' + M + ', l\'esclave s\'ouvre et le recopie. Q = ' + Q + '.'; } else { M = D; last = 'Front descendant : l\'esclave se ferme (Q reste à ' + Q + '), le maître se rouvre et suit D.'; } rec(); }
  function render(){
    var s;
    if (view === 'bloc'){
      s = svgOpen(420, 210, 'Symbole de la bascule D');
      s += '<rect class="blk" x="170" y="40" width="120" height="130" rx="4"/>' + txt(230, 112, 'bascule D', 'bt', 'middle');
      s += wp('M72,70 H170', D) + ipin('D', 60, 70, D, 'D') + txt(178, 74, 'D', 'bs');
      s += wp('M72,140 H170', C) + ipin('C', 60, 140, C, 'CLK') + '<path class="tri" d="M170,130 L184,140 L170,150"/>';
      s += wp('M290,70 H338', Q) + opin(350, 70, Q, 'Q') + txt(282, 74, 'Q', 'bs', 'end');
      s += wp('M290,140 H338', 1 - Q) + opin(350, 140, 1 - Q, QB) + '<text class="bs" x="282" y="144" text-anchor="end">' + QB + '</text>';
    } else {
      s = svgOpen(560, 250, 'Bascule D maître-esclave : deux verrous D en série', 440);
      var nt = gateAt('not', 80, 165);
      s += wp('M42,70 H150', D) + ipin('D', 30, 70, D, 'D');
      s += '<rect class="blk' + (C ? ' dim' : ' on') + '" x="150" y="40" width="100" height="110" rx="4"/>' + txt(200, 96, 'maître', 'bt', 'middle') + txt(200, 112, C ? 'verrouillé' : 'transparent', 'bs', 'middle') + txt(158, 74, 'D', 'bs') + txt(158, 124, 'E', 'bs') + txt(242, 74, 'Q', 'bs', 'end');
      s += wp('M250,70 H350', M) + '<text class="tag" x="300" y="62" text-anchor="middle">M = ' + M + '</text>';
      s += '<rect class="blk' + (C ? ' on' : ' dim') + '" x="350" y="40" width="100" height="110" rx="4"/>' + txt(400, 96, 'esclave', 'bt', 'middle') + txt(400, 112, C ? 'transparent' : 'verrouillé', 'bs', 'middle') + txt(358, 74, 'D', 'bs') + txt(358, 124, 'E', 'bs') + txt(442, 74, 'Q', 'bs', 'end');
      s += wp('M450,70 H498', Q) + opin(510, 70, Q, 'Q');
      s += wp('M42,215 H300 V120 H350', C) + wp('M70,215 V165 H80', C) + jdot(70, 215, C) + ipin('C', 30, 215, C, '');
      s += txt(30, 245, 'CLK', 'pn', 'middle');
      s += wp('M118,165 H130 V120 H150', 1 - C) + '<text class="tag" x="128" y="186">' + ovl('CLK', true) + '</text>';
      s += nt.s;
    }
    fig.innerHTML = s + '</svg>';
    bindPins(fig, function(id){ if (id === 'D') setD(); else setC(); render(); });
    msg.innerHTML = last ? '<div class="msg info">' + last + '</div>' : '<div class="msg info">CLK = 0 : Q ne change pas. Clique sur « Front montant », ou mets CLK à 1.</div>';
    chr.innerHTML = chronoSVG(histRows(hist, [{label:'CLK', key:'C', type:'clk'}, {label:'D', key:'D'}, {label:'M', key:'M'}, {label:'Q', key:'Q'}], 16), {cw:28, n:16, label:'Chronogramme de la bascule D'});
  }
  root.querySelector('.df-edge').addEventListener('click', function(){ if (C) setC(); setC(); render(); });
  bindSeg(root, function(v){ view = v; render(); });
  rec(); render();
})();

/* ---------------- verrou ou bascule : la comparaison ---------------- */
(function(){
  var root = $('cmp'); if (!root) return;
  var CLK = arr(clkStr(24)), D = arr('000111100000111100011000');
  var QL = [], QF = [], k, show = {L:false, F:false};
  for (k = 0; k < 24; k++){ QL.push(CLK[k] ? D[k] : (k ? QL[k - 1] : 0)); QF.push(k && !CLK[k - 1] && CLK[k] ? D[k] : (k ? QF[k - 1] : 0)); }
  root.innerHTML = '<p class="lbl">Même horloge, même D : verrou ou bascule ?</p><p class="note">Les deux sorties partent de 0. Le verrou reçoit CLK sur son entrée E.</p><div class="fig cm-fig"></div><div class="row"><button type="button" class="btn ghost" data-s="L">Montrer Q du verrou</button><button type="button" class="btn ghost" data-s="F">Montrer Q de la bascule</button></div><div class="cm-msg" aria-live="polite"></div>';
  var fig = root.querySelector('.cm-fig'), msg = root.querySelector('.cm-msg');
  function render(){
    var nul = CLK.map(function(){ return null; });
    fig.innerHTML = chronoSVG([{label:'CLK', type:'clk', v:CLK}, {label:'D', v:D}, {label:'Q verrou', v:show.L ? QL : nul, cls:'sol'}, {label:'Q bascule', v:show.F ? QF : nul, cls:'sol'}], {lw:90, label:'Comparaison du verrou D et de la bascule D'});
    var m = '';
    if (show.L) m += '<p><b>Le verrou</b> recopie D pendant tout le temps où CLK = 1 : regarde le deuxième créneau haut, où D retombe à 0 pendant que CLK vaut encore 1 : Q retombe aussi.</p>';
    if (show.F) m += '<p><b>La bascule</b> ne change qu\'aux fronts montants (les pointillés) : entre deux fronts, Q est une ligne droite, quoi que fasse D.</p>';
    msg.innerHTML = m ? '<div class="msg info">' + m + '</div>' : '';
  }
  each(root.querySelectorAll('[data-s]'), function(b){ b.addEventListener('click', function(){ show[b.getAttribute('data-s')] = true; render(); }); });
  render();
})();

/* ---------------- figure de l'horloge ---------------- */
(function(){
  var root = $('clkfig'); if (!root) return;
  var v = arr(clkStr(20)).slice(0, 18);
  root.innerHTML = chronoSVG([{label:'CLK', type:'clk', v:v}], {cw:28, pad:68, label:'Signal d\'horloge, avec sa période, ses fronts montants et descendants', extra:function(X){
    var y = 52, s = '';
    s += '<path class="annl" d="M' + X(2) + ',' + y + ' H' + X(6) + '"/><path class="annf" d="M' + X(2) + ',' + y + ' l7,-4 v8 z M' + X(6) + ',' + y + ' l-7,-4 v8 z"/>';
    s += '<text class="ann" x="' + ((X(2) + X(6)) / 2) + '" y="' + (y + 16) + '" text-anchor="middle">période T</text>';
    s += '<path class="annl" d="M' + X(10) + ',' + 44 + ' V' + 66 + '"/><text class="ann" x="' + X(10) + '" y="80" text-anchor="middle">front montant</text>';
    s += '<path class="annl" d="M' + X(12) + ',' + 44 + ' V' + 94 + '"/><text class="ann" x="' + (X(12) + 4) + '" y="100" text-anchor="start">front descendant</text>';
    return s;
  }});
})();

/* ---------------- le registre avec chargement ---------------- */
(function(){
  var root = $('reg'); if (!root) return;
  var Q = 0, D = 5, L = 1, C = 0, hist = [];
  function tick(){ var b = Q; if (L) Q = D; hist.push({L:L, D:D, b:b, a:Q}); if (hist.length > 30) hist.shift(); }
  tick(); D = 12; L = 0; tick(); L = 1; tick(); D = 3; L = 0;
  root.innerHTML = '<p class="lbl">Un registre de 4 bits avec commande de chargement</p><div class="rg-bits"></div><div class="row"><button type="button" class="btn rg-tick">Front d\'horloge</button><button type="button" class="btn ghost rg-clr">Remise à zéro</button></div><div class="fig rg-fig"></div><div class="rg-msg" aria-live="polite"></div><div class="fig rg-chr"></div><div class="tw rg-hist"></div>';
  var fig = root.querySelector('.rg-fig'), msg = root.querySelector('.rg-msg'), ht = root.querySelector('.rg-hist'), chr = root.querySelector('.rg-chr');
  var refresh = bitButtons(root.querySelector('.rg-bits'), [
    {label:'D', names:['D3', 'D2', 'D1', 'D0'], get:function(i){ return (D >> (3 - i)) & 1; }, set:function(i, v){ D = (D & ~(1 << (3 - i))) | (v << (3 - i)); }},
    {label:'Load', names:['Load'], get:function(){ return L; }, set:function(i, v){ L = v; }}
  ], render);
  function render(){
    var s = svgOpen(720, 300, 'Registre de 4 bits : quatre bascules D, chacune précédée d\'un multiplexeur commandé par Load', 560);
    s += wp('M74,160 H' + (110 + 145 * 3 + 25), L) + ipin('L', 62, 160, L, 'Load');
    s += wp('M74,205 H' + (110 + 145 * 3 + 95), C) + ipin('C', 62, 205, C, 'CLK');
    for (var j = 0; j < 4; j++){
      var i = 3 - j, x = 110 + 145 * j, d = (D >> i) & 1, q = (Q >> i) & 1, mo = L ? d : q;
      s += wp('M' + x + ',52 V85 H' + (x + 10), d) + ipin('D' + i, x, 40, d, vnS('D' + i), 'top');
      s += trap(x + 10, 70, 140, x + 40, 80, 130) + txt(x + 15, 89, '1') + txt(x + 15, 129, '0');
      s += wp('M' + (x + 25) + ',160 V' + f1(edgeY(x + 25, x + 10, 140, x + 40, 130)), L) + jdot(x + 25, 160, L);
      s += wp('M' + (x + 40) + ',105 H' + (x + 70), mo);
      s += '<rect class="blk" x="' + (x + 70) + '" y="75" width="50" height="70" rx="3"/>' + txt(x + 76, 109, 'D', 'bs') + txt(x + 114, 99, 'Q', 'bs', 'end') + '<path class="tri" d="M' + (x + 87) + ',145 L' + (x + 95) + ',135 L' + (x + 103) + ',145"/>';
      s += wp('M' + (x + 95) + ',205 V145', C) + jdot(x + 95, 205, C);
      s += wp('M' + (x + 120) + ',95 H' + (x + 130) + ' V250', q) + wp('M' + (x + 130) + ',185 H' + (x - 8) + ' V125 H' + (x + 10), q) + jdot(x + 130, 185, q);
      s += opin(x + 130, 262, q, vnS('Q' + i), 'right');
    }
    fig.innerHTML = s + '</svg>';
    bindPins(fig, function(id){
      if (id === 'L') L ^= 1; else if (id === 'C') return doTick(); else if (id.charAt(0) === 'D') D ^= 1 << +id.slice(1);
      refresh(); render();
    });
    var lastH = hist[hist.length - 1];
    msg.innerHTML = '<div class="msg info">Le registre contient <span class="bits">' + bitsOf(Q, 4) + '</span>. Au prochain front, ' + (L ? 'Load = 1 : il chargera D = <span class="bits">' + bitsOf(D, 4) + '</span>.' : 'Load = 0 : chaque multiplexeur renvoie Q sur D, le registre gardera <span class="bits">' + bitsOf(Q, 4) + '</span>.') + '</div>';
    var h = '<table class="c tight hist"><tr><th>front</th><th>Load</th><th>D</th><th>Q avant</th><th>Q après</th></tr>';
    var first = Math.max(0, hist.length - 6);
    for (var k = first; k < hist.length; k++){ var e = hist[k]; h += '<tr' + (k === hist.length - 1 ? ' class="hl"' : '') + '><td>' + (k + 1) + '</td><td>' + e.L + '</td><td class="bits">' + bitsOf(e.D, 4) + '</td><td class="bits">' + bitsOf(e.b, 4) + '</td><td class="bits">' + bitsOf(e.a, 4) + (e.L ? '' : ' <span class="note">gardé</span>') + '</td></tr>'; }
    ht.innerHTML = h + '</table>';
    var rows = [{label:'CLK', type:'clk', v:[]}, {label:'Load', v:[]}, {label:'D', type:'bus', v:[]}, {label:'Q', type:'bus', v:[]}];
    hist.slice(-8).forEach(function(e){ rows[0].v.push(0, 1); rows[1].v.push(e.L, e.L); rows[2].v.push(bitsOf(e.D, 4), bitsOf(e.D, 4)); rows[3].v.push(bitsOf(e.b, 4), bitsOf(e.a, 4)); });
    chr.innerHTML = chronoSVG(rows, {cw:30, n:16, minw:420, label:'Chronogramme du registre'});
  }
  function doTick(){ C = 1; tick(); render(); setTimeout(function(){ C = 0; render(); }, 350); }
  root.querySelector('.rg-tick').addEventListener('click', doTick);
  root.querySelector('.rg-clr').addEventListener('click', function(){ Q = 0; render(); });
  render();
})();

/* ---------------- le compteur ---------------- */
(function(){
  var root = $('cnt'); if (!root) return;
  var Q = 0, En = 1, mod = 16, C = 0, hist = [], timer = null;
  function next(q){ return mod === 10 && q === 9 ? 0 : (q + 1) & 15; }
  function tick(){ var b = Q; if (En) Q = next(Q); hist.push({b:b, a:Q}); if (hist.length > 40) hist.shift(); }
  for (var i = 0; i < 6; i++) tick();
  root.innerHTML = '<p class="lbl">Un compteur : un registre et un additionneur</p><div class="row"><span class="ct-bits"></span>' + segButtons([['16', 'modulo 16'], ['10', 'modulo 10']], '16', 'Modulo') + '</div><div class="row"><button type="button" class="btn ct-tick">Front d\'horloge</button><button type="button" class="btn ghost ct-auto">Lecture automatique</button><button type="button" class="btn ghost ct-rst">Remise à zéro</button></div><div class="fig ct-fig"></div><div class="ct-msg" aria-live="polite"></div><div class="fig ct-chr"></div>';
  var fig = root.querySelector('.ct-fig'), msg = root.querySelector('.ct-msg'), chr = root.querySelector('.ct-chr'), auto = root.querySelector('.ct-auto');
  bitButtons(root.querySelector('.ct-bits'), [{label:'En (validation)', names:['En'], get:function(){ return En; }, set:function(i, v){ En = v; }}], render);
  function render(){
    var q1 = (Q + 1) & 15, nx = next(Q), s = svgOpen(600, 230, 'Compteur : la sortie du registre passe dans un additionneur qui ajoute 1, et revient sur l\'entrée du registre', 480);
    s += '<path class="bus" d="M250,125 H330"/><path class="bus" d="M410,125 H' + (mod === 10 ? 440 : 560) + '"/>';
    if (mod === 10) s += '<path class="bus" d="M530,125 H560"/>';
    s += '<path class="bus" d="M560,125 V40 H96 V105 H130"/>';
    s += '<rect class="blk" x="130" y="80" width="120" height="90" rx="4"/>' + txt(190, 120, 'registre', 'bt', 'middle') + txt(190, 136, '4 bits', 'bs', 'middle') + txt(138, 109, 'D', 'bs') + txt(138, 154, 'WE', 'bs') + txt(242, 129, 'Q', 'bs', 'end') + '<path class="tri" d="M182,170 L190,160 L198,170"/>';
    s += '<rect class="blk" x="330" y="95" width="80" height="60" rx="4"/>' + txt(370, 122, 'additionneur', 'bs', 'middle') + txt(370, 141, '+ 1', 'bt', 'middle');
    if (mod === 10) s += '<rect class="blk" x="440" y="95" width="90" height="60" rx="4"/>' + txt(485, 120, 'si 10', 'bs', 'middle') + txt(485, 138, 'alors 0', 'bs', 'middle');
    s += wp('M74,150 H130', En) + ipin('E', 62, 150, En, 'En');
    s += wp('M74,205 H190 V170', C) + ipin('C', 62, 205, C, 'CLK');
    s += txt(290, 115, bitsOf(Q, 4), 'bv', 'middle') + txt(330, 32, 'Q + 1 = ' + bitsOf(q1, 4) + (mod === 10 && q1 !== nx ? ' → ' + bitsOf(nx, 4) : ''), 'bv', 'middle');
    fig.innerHTML = s + '</svg>';
    bindPins(fig, function(id){ if (id === 'E'){ En ^= 1; render(); } else doTick(); });
    var L = hist[hist.length - 1], fl = L ? popcount(L.b ^ L.a) : 0;
    msg.innerHTML = '<div class="msg info">Q = <span class="bits">' + bitsOf(Q, 4) + '</span> = ' + Q + '. ' + (L ? 'Au dernier front : <span class="bits">' + bitsOf(L.b, 4) + '</span> → <span class="bits">' + bitsOf(L.a, 4) + '</span>, <span class="flip">' + fl + '</span> bit' + (fl > 1 ? 's ont' : ' a') + ' basculé.' : '') + (En ? '' : ' En = 0 : le compteur est arrêté, le registre garde sa valeur.') + '</div>';
    var rows = [{label:'CLK', type:'clk', v:[]}, {label:'Q₀', v:[]}, {label:'Q₁', v:[]}, {label:'Q₂', v:[]}, {label:'Q₃', v:[]}, {label:'Q', type:'bus', v:[]}, {label:'bascules', type:'bars', v:[]}];
    hist.slice(-16).forEach(function(e){
      rows[0].v.push(0, 1);
      for (var b = 0; b < 4; b++) rows[1 + b].v.push((e.b >> b) & 1, (e.a >> b) & 1);
      rows[5].v.push(String(e.b), String(e.a));
      rows[6].v.push(0, popcount(e.a ^ e.b));
    });
    chr.innerHTML = chronoSVG(rows, {cw:16, lw:74, n:32, label:'Chronogramme du compteur'}) + '<p class="note">La dernière ligne compte, à chaque front, les bits qui basculent (de 0 à 4).</p>';
  }
  function doTick(){ C = 1; tick(); render(); setTimeout(function(){ C = 0; render(); }, 250); }
  root.querySelector('.ct-tick').addEventListener('click', doTick);
  root.querySelector('.ct-rst').addEventListener('click', function(){ Q = 0; render(); });
  auto.addEventListener('click', function(){
    if (timer){ clearInterval(timer); timer = null; auto.textContent = 'Lecture automatique'; }
    else { timer = setInterval(doTick, 700); auto.textContent = 'Pause'; }
  });
  bindSeg(root, function(v){ mod = +v; if (mod === 10 && Q > 9) Q = 0; hist = []; render(); });
  render();
})();

/* ---------------- le LFSR ---------------- */
(function(){
  var root = $('lfsr'); if (!root) return;
  var st = 1, n = 0, seq = ['0001'];
  root.innerHTML = '<div class="row"><button type="button" class="btn lf-t">Front d\'horloge</button><button type="button" class="btn ghost lf-15">15 fronts d\'un coup</button><button type="button" class="btn ghost lf-r">Repartir de 0001</button></div><div class="fig lf-fig"></div><p class="lf-seq" aria-live="polite"></p>';
  var fig = root.querySelector('.lf-fig'), sq = root.querySelector('.lf-seq');
  function step(){ var fb = ((st >> 3) ^ (st >> 2)) & 1; st = ((st << 1) & 15) | fb; n++; seq.push(bitsOf(st, 4)); if (seq.length > 17) seq.shift(); }
  function render(){
    var s = svgOpen(520, 190, 'Registre à décalage de 4 bits dont le bit entrant est le XOR de Q3 et Q2');
    var fb = ((st >> 3) ^ (st >> 2)) & 1, xs = [80, 190, 300, 410];
    for (var i = 0; i < 4; i++){
      var x = xs[i], q = (st >> i) & 1;
      s += '<rect class="blk" x="' + x + '" y="90" width="60" height="50" rx="3"/>' + txt(x + 30, 112, vnS('Q' + i), 'bt', 'middle') + txt(x + 30, 130, String(q), 'pv', 'middle') + '<path class="tri" d="M' + (x + 22) + ',140 L' + (x + 30) + ',132 L' + (x + 38) + ',140"/>';
      if (i < 3) s += wp('M' + (x + 60) + ',115 H' + xs[i + 1], q);
    }
    var q3 = (st >> 3) & 1, q2 = (st >> 2) & 1, px = 330, py = 40, g = gateAt('xor', px - 23, py, 2);
    var ins = g.ins.map(function(p){ return {x:2 * px - p.x, y:2 * py - p.y}; });
    s += wp('M470,115 H495 V' + f1(ins[1].y) + ' H' + f1(ins[1].x), q3);
    s += wp('M375,115 V' + f1(ins[0].y) + ' H' + f1(ins[0].x), q2) + jdot(375, 115, q2);
    s += '<g transform="rotate(180 ' + px + ' ' + py + ')">' + g.s + '</g>';
    s += wp('M' + (px - 23) + ',' + py + ' H40 V115 H80', fb) + '<text class="tag" x="170" y="31" text-anchor="middle">Q₃ ⊕ Q₂ = ' + fb + '</text>';
    s += '<path class="w wn" d="M40,170 H440"/>';
    xs.forEach(function(x){ s += '<path class="w wn" d="M' + (x + 30) + ',170 V140"/>'; });
    s += txt(36, 186, 'CLK', 'bs');
    fig.innerHTML = s + '</svg>';
    sq.innerHTML = 'État Q₃Q₂Q₁Q₀ = <span class="bits">' + bitsOf(st, 4) + '</span> ' + (n ? 'après ' + n + ' front' + (n > 1 ? 's' : '') : 'au départ') + '. Derniers états : <span class="bits">' + seq.join(' → ') + '</span>' + (n && n % 15 === 0 && st === 1 ? '. <b>Retour à 0001 après 15 fronts.</b>' : '.');
  }
  root.querySelector('.lf-t').addEventListener('click', function(){ step(); render(); });
  root.querySelector('.lf-15').addEventListener('click', function(){ for (var i = 0; i < 15; i++) step(); render(); });
  root.querySelector('.lf-r').addEventListener('click', function(){ st = 1; n = 0; seq = ['0001']; render(); });
  render();
})();

/* ---------------- la machine séquentielle (figure) ---------------- */
(function(){
  var root = $('fsm'); if (!root) return;
  var s = svgOpen(600, 210, 'Machine séquentielle synchrone : logique combinatoire, registre d\'état, rétroaction');
  var ah = function(x, y){ return '<path class="arw" d="M' + x + ',' + y + ' l-10,-6 v12 z"/>'; };
  s += '<path class="bus" d="M20,70 H112"/>' + ah(120, 70) + txt(20, 58, 'entrées', 'bs');
  s += '<rect class="blk" x="120" y="40" width="170" height="90" rx="6"/>' + txt(205, 80, 'logique', 'bt', 'middle') + txt(205, 97, 'combinatoire', 'bt', 'middle');
  s += '<path class="bus" d="M290,85 H352"/>' + ah(360, 85) + txt(325, 75, 'état suivant', 'bs', 'middle');
  s += '<rect class="blk" x="360" y="55" width="120" height="60" rx="6"/>' + txt(420, 82, 'registre', 'bt', 'middle') + txt(420, 99, 'd\'état', 'bt', 'middle') + '<path class="tri" d="M412,115 L420,105 L428,115"/>';
  s += '<path class="w wn" d="M420,180 V115"/>' + txt(420, 196, 'CLK', 'bs', 'middle');
  s += '<path class="bus" d="M480,85 H572"/>' + ah(580, 85) + txt(548, 75, 'sorties', 'bs', 'middle');
  s += '<path class="bus" d="M510,85 V160 H90 V110 H112"/>' + ah(120, 110) + '<circle cx="510" cy="85" r="5" style="fill:var(--ink)"/>' + txt(300, 152, 'état actuel', 'bs', 'middle');
  root.innerHTML = s + '</svg>';
})();

/* ---------------- exercices de chronogramme ---------------- */
var CHX = {
  chx1:{rows:[['CLK', 'clk', clkStr(24)], ['D', 'bit', '111000011111000111100111']], ans:[{n:'Q', rule:'dff'}]},
  chx2:{rows:[['E', 'bit', '001110000110001111000011'], ['D', 'bit', '111011001100111001100110']], ans:[{n:'Q', rule:'dlatch'}]},
  chx3:{rows:[['S', 'bit', '001100000001000010000000'], ['R', 'bit', '000000100110001000001100']], ans:[{n:'Q', rule:'sr'}]},
  chx4:{rows:[['CLK', 'clk', clkStr(24)], ['En', 'bit', '111100001111111100001111'], ['D', 'bit', '111100001001111000011111']], ans:[{n:'Q', rule:'en'}]},
  chx5:{rows:[['CLK', 'clk', clkStr(24)]], ans:[{n:'Q₀', rule:'cnt', bit:0}, {n:'Q₁', rule:'cnt', bit:1}]}
};
function chxSolve(cfg){
  var sig = {}; cfg.rows.forEach(function(r){ sig[r[0]] = arr(r[2]); });
  var n = cfg.rows[0][2].length, clk = sig.CLK, e = [];
  for (var k = 0; k < n; k++) e.push(!!(clk && k > 0 && clk[k - 1] === 0 && clk[k] === 1));
  return cfg.ans.map(function(a){
    var q = [], cnt = 0;
    for (var k = 0; k < n; k++){
      var p = k ? q[k - 1] : 0, v;
      if (a.rule === 'dff') v = e[k] ? sig.D[k] : p;
      else if (a.rule === 'dlatch') v = sig.E[k] ? sig.D[k] : p;
      else if (a.rule === 'sr') v = sig.S[k] ? 1 : (sig.R[k] ? 0 : p);
      else if (a.rule === 'en') v = e[k] && sig.En[k] ? sig.D[k] : p;
      else { if (e[k]) cnt++; v = (cnt >> a.bit) & 1; }
      q.push(v);
    }
    return q;
  });
}
each(document.querySelectorAll('.chx'), function(root){
  var cfg = CHX[root.id]; if (!cfg) return;
  var sol = chxSolve(cfg), n = sol[0].length, ans = cfg.ans.map(function(){ var r = []; for (var k = 0; k < n; k++) r.push(0); return r; });
  var cur = cfg.ans.map(function(){ return 0; }), showSol = false, bad = null, focusRow = null, busy = false, CW = 24, LW = 64;
  root.innerHTML = '<div class="fig cx-fig"></div><div class="row"><button type="button" class="btn ghost cx-go">Vérifier</button><button type="button" class="btn ghost cx-sol" disabled>Montrer la correction</button><button type="button" class="btn ghost cx-clr">Recommencer</button></div><div class="cx-msg" aria-live="polite"></div>';
  var fig = root.querySelector('.cx-fig'), msg = root.querySelector('.cx-msg'), bs = root.querySelector('.cx-sol');
  function flip(r, k){ for (var j = k; j < n; j++) ans[r][j] ^= 1; bad = null; msg.innerHTML = ''; }
  /* le curseur du clavier se déplace sans redessiner le chronogramme */
  function placeCur(){
    each(fig.querySelectorAll('.ed'), function(g){
      var r = +g.getAttribute('data-row'), c = g.querySelector('.cur');
      if (!c) return;
      c.setAttribute('x', LW + cur[r] * CW + 1);
      c.style.visibility = focusRow === r ? 'visible' : 'hidden';
    });
  }
  function render(){
    LW = showSol ? 84 : 64;
    var rows = cfg.rows.map(function(r){ return {label:r[0], type:r[1], v:arr(r[2])}; });
    cfg.ans.forEach(function(a, i){
      rows.push({label:a.n, v:ans[i], cls:'ans', edit:{row:i, name:a.n, cur:cur[i], focus:focusRow === i}, bad:bad ? bad[i] : null});
      if (showSol) rows.push({label:a.n + ' juste', v:sol[i], cls:'sol'});
    });
    busy = true;
    fig.innerHTML = chronoSVG(rows, {lw:LW, cw:CW, minw:560, label:'Chronogramme à compléter'});
    each(fig.querySelectorAll('.ed'), function(g){
      var r = +g.getAttribute('data-row');
      each(g.querySelectorAll('.hit'), function(h){ h.addEventListener('click', function(){ cur[r] = +h.getAttribute('data-k'); focusRow = r; flip(r, cur[r]); render(); }); });
      g.addEventListener('focus', function(){ focusRow = r; placeCur(); });
      g.addEventListener('keydown', function(ev){
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft'){ ev.preventDefault(); cur[r] = Math.max(0, Math.min(n - 1, cur[r] + (ev.key === 'ArrowRight' ? 1 : -1))); placeCur(); }
        else if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); flip(r, cur[r]); render(); }
      });
    });
    if (focusRow !== null){ var gg = fig.querySelector('.ed[data-row="' + focusRow + '"]'); if (gg) gg.focus({preventScroll:true}); }
    busy = false;
  }
  root.addEventListener('focusout', function(ev){
    if (busy) return;
    var t = ev.relatedTarget;
    if (!(t && root.contains(t) && t.classList && t.classList.contains('ed'))){ focusRow = null; placeCur(); }
  });
  root.querySelector('.cx-go').addEventListener('click', function(){
    var tot = 0;
    bad = ans.map(function(a, i){ return a.map(function(v, k){ var b = v !== sol[i][k]; if (b) tot++; return b; }); });
    bs.disabled = false; focusRow = null;
    msg.innerHTML = tot ? '<div class="msg ko"><b>Pas encore :</b> ' + tot + ' créneau' + (tot > 1 ? 'x sont faux' : ' est faux') + ' (en rouge). Reprends à partir du premier.</div>' : '<div class="msg ok"><b>Juste :</b> ton chronogramme est exact.</div>';
    if (!tot) bad = null;
    render();
  });
  bs.addEventListener('click', function(){ showSol = !showSol; bs.textContent = showSol ? 'Cacher la correction' : 'Montrer la correction'; render(); });
  root.querySelector('.cx-clr').addEventListener('click', function(){ ans = ans.map(function(a){ return a.map(function(){ return 0; }); }); cur = cur.map(function(){ return 0; }); bad = null; showSol = false; bs.textContent = 'Montrer la correction'; bs.disabled = true; msg.innerHTML = ''; render(); });
  render();
});

initGeneric();
})();
