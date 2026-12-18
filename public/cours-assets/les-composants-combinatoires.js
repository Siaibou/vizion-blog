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
   Page 1 : composants combinatoires
   ====================================================================== */

/* ---------------- le MUX 4 vers 1 ---------------- */
(function(){
  var root = $('mux4'); if (!root) return;
  var D = [1, 0, 1, 1], s1 = 1, s0 = 0, view = 'bloc';
  root.innerHTML = '<p class="lbl">Le multiplexeur 4 vers 1</p><div class="row">' + segButtons([['bloc', 'le symbole'], ['arbre', 'l\'intérieur : trois MUX 2 vers 1']], view, 'Vue') + '</div><div class="duo"><div class="fig m4-fig"></div><div class="m4-info"></div></div>';
  var fig = root.querySelector('.m4-fig'), info = root.querySelector('.m4-info');
  function toggle(id){
    if (id.charAt(0) === 'D') D[+id.slice(1)] ^= 1;
    else if (id === 's1') s1 ^= 1; else if (id === 's0') s0 ^= 1;
    render();
  }
  function block(){
    var k = 2 * s1 + s0, y = [60, 105, 150, 195], s = svgOpen(420, 340, 'Multiplexeur 4 vers 1 : quatre entrées de données, deux bits de sélection, une sortie');
    for (var i = 0; i < 4; i++){
      s += wp('M52,' + y[i] + ' H160', D[i]);
      s += ipin('D' + i, 40, y[i], D[i], vnS('D' + i));
    }
    s += trap(160, 30, 270, 280, 75, 225);
    for (i = 0; i < 4; i++){
      s += txt(168, y[i] + 4, String(i), 'bs');
      if (i !== k) s += '<path d="M176,' + y[i] + ' L196,' + y[i] + '" style="stroke:var(--line);stroke-width:2"/>';
    }
    s += wp('M176,' + y[k] + ' L280,150', D[k]);
    s += txt(232, 214, 'MUX', 'bt', 'middle');
    s += wp('M280,150 H350', D[k]) + opin(362, 150, D[k], 'Y');
    var xs1 = 195, xs0 = 245;
    s += wp('M' + xs1 + ',288 V' + f1(edgeY(xs1, 160, 270, 280, 225)), s1) + ipin('s1', xs1, 300, s1, vnS('s1'), 'bottom');
    s += wp('M' + xs0 + ',288 V' + f1(edgeY(xs0, 160, 270, 280, 225)), s0) + ipin('s0', xs0, 300, s0, vnS('s0'), 'bottom');
    return s + '</svg>';
  }
  function tree(){
    var u = s0 ? D[1] : D[0], v = s0 ? D[3] : D[2], Y = s1 ? v : u, s = svgOpen(460, 340, 'Un multiplexeur 4 vers 1 construit avec trois multiplexeurs 2 vers 1');
    var yD = [50, 100, 190, 240];
    for (var i = 0; i < 4; i++){ s += wp('M52,' + yD[i] + ' H150', D[i]) + ipin('D' + i, 40, yD[i], D[i], vnS('D' + i)); }
    /* deux MUX du premier niveau, puis le MUX final */
    s += trap(150, 30, 130, 200, 45, 115) + txt(156, 54, '0') + txt(156, 104, '1');
    s += trap(150, 170, 270, 200, 185, 255) + txt(156, 194, '0') + txt(156, 244, '1');
    s += '<path d="M158,' + (s0 ? 100 : 50) + ' L200,80" class="' + wireCls(u) + '"/>';
    s += '<path d="M158,' + (s0 ? 240 : 190) + ' L200,220" class="' + wireCls(v) + '"/>';
    s += wp('M200,80 H250 V125 H300', u) + wp('M200,220 H262 V175 H300', v);
    s += '<text class="tag" x="226" y="72">u</text><text class="tag" x="226" y="212">v</text>';
    s += trap(300, 100, 200, 350, 115, 185) + txt(306, 129, '0') + txt(306, 179, '1');
    s += '<path d="M308,' + (s1 ? 175 : 125) + ' L350,150" class="' + wireCls(Y) + '"/>';
    s += wp('M350,150 H398', Y) + opin(410, 150, Y, 'Y');
    s += wp('M107,150 H175', s0) + wp('M175,150 V' + f1(edgeY(175, 150, 130, 200, 115)), s0) + wp('M175,150 V' + f1(edgeY(175, 150, 170, 200, 185)), s0) + jdot(175, 150, s0);
    s += ipin('s0', 95, 150, s0, vnS('s0'));
    s += wp('M325,278 V' + f1(edgeY(325, 300, 200, 350, 185)), s1) + ipin('s1', 325, 290, s1, vnS('s1'), 'bottom');
    return s + '</svg>';
  }
  function render(){
    fig.innerHTML = view === 'bloc' ? block() : tree();
    bindPins(fig, toggle);
    var k = 2 * s1 + s0, h = '<div class="tw"><table class="c tight tt"><tr><th>s₁</th><th>s₀</th><th class="outc">Y</th></tr>';
    for (var r = 0; r < 4; r++) h += '<tr' + (r === k ? ' class="hl"' : '') + '><td>' + (r >> 1) + '</td><td>' + (r & 1) + '</td><td class="outc">D<sub>' + r + '</sub></td></tr>';
    h += '</table></div><p>s₁s₀ = <span class="bits">' + s1 + s0 + '</span> = ' + k + ', donc Y = D<sub>' + k + '</sub> = <b>' + D[k] + '</b>.</p>';
    if (view === 'arbre') h += '<p class="note">s₀ choisit u parmi D₀, D₁ et v parmi D₂, D₃ ; puis s₁ choisit entre u et v.</p>';
    info.innerHTML = h;
  }
  bindSeg(root, function(v){ view = v; render(); });
  render();
})();

/* ---------------- le décodeur ---------------- */
(function(){
  var root = $('deco'); if (!root) return;
  var n = 2, A = [1, 0, 1], E = 1, withE = false;
  root.innerHTML = '<p class="lbl">Le décodeur</p><div class="row">' + segButtons([['2', '2 vers 4'], ['3', '3 vers 8']], '2', 'Taille') + '<label class="chk"><input type="checkbox" id="deco-e"> avec une entrée de validation E</label></div><div class="duo"><div class="fig dc-fig"></div><div class="dc-info"></div></div>';
  var fig = root.querySelector('.dc-fig'), info = root.querySelector('.dc-info');
  function val(){ var k = 0; for (var j = 0; j < n; j++) k = 2 * k + A[3 - n + j]; return k; }
  function names(){ var r = []; for (var j = n - 1; j >= 0; j--) r.push('A' + j); return r; }
  function toggle(id){ if (id === 'E') E ^= 1; else A[3 - n + names().indexOf(id)] ^= 1; render(); }
  function render(){
    var m = 1 << n, k = val(), on = !withE || E, top = 20, bot = top + m * 30 + 30, H = bot + (withE ? 80 : 20);
    var s = svgOpen(400, H, 'Décodeur ' + n + ' vers ' + m);
    s += '<rect class="blk" x="150" y="' + top + '" width="110" height="' + (bot - top) + '" rx="4"/>';
    s += txt(205, top + 20, 'décodeur', 'bt', 'middle') + txt(205, top + 36, n + ' vers ' + m, 'bs', 'middle');
    names().forEach(function(nm, j){
      var y = f1(top + 46 + (bot - top - 46) * (j + 0.5) / n), v = A[3 - n + j];
      s += wp('M72,' + y + ' H150', v) + ipin(nm, 60, y, v, vnS(nm));
    });
    for (var i = 0; i < m; i++){
      var yy = top + 45 + i * 30, v2 = on && i === k ? 1 : 0;
      s += txt(252, yy + 4, vnS('Y' + i), 'bs', 'end');
      s += wp('M260,' + yy + ' H300', v2) + '<circle class="lamp ' + (v2 ? 'on' : 'off') + '" cx="312" cy="' + yy + '" r="10"/>' + txt(330, yy + 5, String(v2), 'pv');
    }
    if (withE) s += wp('M205,' + (bot + 38) + ' V' + bot, E) + ipin('E', 205, bot + 50, E, 'E', 'left');
    fig.innerHTML = s + '</svg>';
    bindPins(fig, toggle);
    var h = '<div class="tw"><table class="c tight tt"><tr>' + names().map(function(x){ return '<th>' + vn(x) + '</th>'; }).join('') + '<th class="outc">sortie à 1</th></tr>';
    for (var r = 0; r < m; r++) h += '<tr' + (r === k && on ? ' class="hl"' : '') + '>' + bitsOf(r, n).split('').map(function(b){ return '<td>' + b + '</td>'; }).join('') + '<td class="outc">Y<sub>' + r + '</sub></td></tr>';
    h += '</table></div>';
    h += on ? '<p>Entrée <span class="bits">' + bitsOf(k, n) + '</span> = ' + k + ' : seule Y<sub>' + k + '</sub> vaut 1. C\'est le minterme m' + k + '.</p>'
            : '<p>E = 0 : le décodeur est désactivé, toutes les sorties valent 0, quelle que soit l\'entrée.</p>';
    info.innerHTML = h;
  }
  bindSeg(root, function(v){ n = +v; render(); });
  $('deco-e').addEventListener('change', function(){ withE = this.checked; render(); });
  render();
})();

/* ---------------- exercice 7 : décodeur + OU ---------------- */
(function(){
  var root = $('decor'); if (!root) return;
  var T = {Cout:[3, 5, 6, 7], S:[1, 2, 4, 7]}, target = 'Cout', con = [], inp = [0, 1, 1];
  root.innerHTML = '<div class="row"><span class="note" style="margin:0">Sortie à obtenir :</span>' + segButtons([['Cout', 'la retenue Cout'], ['S', 'la somme S']], target, 'Sortie à obtenir') + '</div><p class="note">Clique sur le rond d\'une sortie Y<sub>k</sub> pour la relier (ou la détacher) de la porte OU. Les carrés A, B, Cin servent à essayer une ligne.</p><div class="fig dr-fig"></div><div class="row"><button type="button" class="btn ghost dr-go">Vérifier</button><button type="button" class="btn ghost dr-clr">Tout détacher</button></div><div class="dr-out" aria-live="polite"></div>';
  var fig = root.querySelector('.dr-fig'), out = root.querySelector('.dr-out');
  function F(k){ return con.indexOf(k) >= 0 ? 1 : 0; }
  function render(){
    var k = 4 * inp[0] + 2 * inp[1] + inp[2], s = svgOpen(520, 310, 'Décodeur 3 vers 8 dont certaines sorties sont reliées à une porte OU', 420);
    ['A', 'B', 'Cin'].forEach(function(nm, j){ var y = 105 + j * 60; s += wp('M62,' + y + ' H110', inp[j]) + ipin('i' + j, 50, y, inp[j], nm); });
    s += '<rect class="blk" x="110" y="20" width="100" height="270" rx="4"/>' + txt(160, 40, 'décodeur', 'bt', 'middle') + txt(160, 56, '3 vers 8', 'bs', 'middle');
    var sorted = con.slice().sort(function(a, b){ return a - b; }), cnt = sorted.length, f = F(k) && 1;
    var fv = sorted.indexOf(k) >= 0 ? 1 : 0;
    for (var i = 0; i < 8; i++){
      var y = 60 + i * 30, v = i === k ? 1 : 0, c = con.indexOf(i) >= 0;
      s += txt(202, y + 4, vnS('Y' + i), 'bs', 'end') + wp('M210,' + y + ' H244', v);
      s += '<g class="ipin" data-id="c' + i + '" tabindex="0" role="button" aria-label="sortie Y' + i + (c ? ', reliée' : ', non reliée') + ' à la porte OU"><circle class="lamp ' + (c ? 'on' : 'off') + '" cx="254" cy="' + y + '" r="10"/></g>';
      if (c){
        var idx = sorted.indexOf(i), yin = cnt > 1 ? 127 + idx * 76 / (cnt - 1) : 165;
        s += wp('M264,' + y + ' H320 L360,' + f1(yin) + ' H380', v);
      }
    }
    s += '<rect class="gate" x="380" y="115" width="50" height="100" rx="2"/>' + txt(405, 137, '≥1', 'iec', 'middle');
    s += wp('M430,165 H466', fv) + opin(478, 165, fv, 'F');
    fig.innerHTML = s + '</svg>';
    bindPins(fig, function(id){
      if (id.charAt(0) === 'c'){ var j = +id.slice(1), p = con.indexOf(j); if (p >= 0) con.splice(p, 1); else con.push(j); }
      else inp[+id.slice(1)] ^= 1;
      out.innerHTML = ''; render();
    });
  }
  function check(){
    var want = T[target], bad = [];
    for (var r = 0; r < 8; r++) if ((con.indexOf(r) >= 0) !== (want.indexOf(r) >= 0)) bad.push(r);
    var h = '<div class="tw"><table class="c tight tt"><tr><th>n°</th><th>A</th><th>B</th><th>Cin</th><th class="outc">F (ton circuit)</th><th class="outc">' + target + ' attendu</th></tr>';
    for (r = 0; r < 8; r++){ var a = F(r), b = want.indexOf(r) >= 0 ? 1 : 0; h += '<tr' + (a !== b ? ' class="hl"' : '') + '><td class="zero">' + r + '</td>' + bitsOf(r, 3).split('').map(function(x){ return '<td>' + x + '</td>'; }).join('') + '<td class="outc ' + (a ? 'one' : 'zero') + '">' + a + '</td><td class="outc ' + (b ? 'one' : 'zero') + '">' + b + '</td></tr>'; }
    h += '</table></div>';
    out.innerHTML = (bad.length ? '<div class="msg ko"><b>Pas encore :</b> ' + bad.length + ' ligne' + (bad.length > 1 ? 's diffèrent' : ' diffère') + ' (surlignée' + (bad.length > 1 ? 's' : '') + ' dans la table). Relie exactement les sorties des lignes où ' + target + ' vaut 1.</div>'
      : '<div class="msg ok"><b>Juste :</b> ' + target + ' = ' + want.map(function(x){ return 'Y<sub>' + x + '</sub>'; }).join(' + ') + '. C\'est la somme de produits canonique Σm(' + want.join(', ') + '), câblée.</div>') + h;
  }
  root.querySelector('.dr-go').addEventListener('click', check);
  root.querySelector('.dr-clr').addEventListener('click', function(){ con = []; out.innerHTML = ''; render(); });
  bindSeg(root, function(v){ target = v; out.innerHTML = ''; });
  render();
})();

/* ---------------- exercice 6 : le MUX fabrique à fonctions ---------------- */
(function(){
  var root = $('muxf'); if (!root) return;
  var CH = [['0', '0'], ['1', '1'], ['c', 'c'], ['!c', '<span class="ov">c</span>']];
  var TG = {maj:{name:'la majorité', f:function(a, b, c){ return a + b + c >= 2 ? 1 : 0; }}, par:{name:'la parité a ⊕ b ⊕ c (la somme S de l\'additionneur complet)', f:function(a, b, c){ return a ^ b ^ c; }}};
  var target = 'maj', D = ['0', '0', '0', '0'];
  var h = '<div class="row"><span class="note" style="margin:0">Fonction à réaliser :</span>' + segButtons([['maj', 'majorité'], ['par', 'parité']], target, 'Fonction') + '</div><div class="tw"><table class="c tight"><tr><th>entrée</th><th>a</th><th>b</th><th>valeur à mettre</th></tr>';
  for (var k = 0; k < 4; k++) h += '<tr><td>D<sub>' + k + '</sub></td><td>' + (k >> 1) + '</td><td>' + (k & 1) + '</td><td><span class="seg mf-seg" data-k="' + k + '" role="group" aria-label="valeur de D' + k + '">' + CH.map(function(c){ return '<button type="button" data-v="' + c[0] + '" aria-pressed="' + (c[0] === '0') + '">' + c[1] + '</button>'; }).join('') + '</span></td></tr>';
  h += '</table></div><div class="row"><button type="button" class="btn ghost mf-go">Vérifier</button></div><div class="mf-out" aria-live="polite"></div>';
  root.innerHTML = h;
  var out = root.querySelector('.mf-out');
  function v(ch, c){ return ch === '0' ? 0 : ch === '1' ? 1 : ch === 'c' ? c : 1 - c; }
  each(root.querySelectorAll('.mf-seg button'), function(b){
    b.addEventListener('click', function(){
      var k = +b.parentNode.getAttribute('data-k'); D[k] = b.getAttribute('data-v');
      each(b.parentNode.querySelectorAll('button'), function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      out.innerHTML = '';
    });
  });
  each(root.querySelector('.row').querySelectorAll('.seg button'), function(b){
    b.addEventListener('click', function(){ each(b.parentNode.querySelectorAll('button'), function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); target = b.getAttribute('data-v'); out.innerHTML = ''; });
  });
  root.querySelector('.mf-go').addEventListener('click', function(){
    var t = TG[target], bad = 0, rows = '';
    for (var r = 0; r < 8; r++){
      var a = r >> 2, b = (r >> 1) & 1, c = r & 1, mine = v(D[2 * a + b], c), want = t.f(a, b, c);
      if (mine !== want) bad++;
      rows += '<tr' + (mine !== want ? ' class="hl"' : '') + '><td>' + a + '</td><td>' + b + '</td><td>' + c + '</td><td class="outc ' + (mine ? 'one' : 'zero') + '">' + mine + '</td><td class="outc ' + (want ? 'one' : 'zero') + '">' + want + '</td></tr>';
    }
    out.innerHTML = (bad ? '<div class="msg ko"><b>Pas encore :</b> ' + bad + ' ligne' + (bad > 1 ? 's' : '') + ' sur 8 ' + (bad > 1 ? 'sont fausses' : 'est fausse') + ' (surlignée' + (bad > 1 ? 's' : '') + '). Pour chaque paire (a, b), regarde les deux lignes c = 0 et c = 1 de la fonction : la valeur à mettre est 0, 1, c ou c̄.</div>'
      : '<div class="msg ok"><b>Juste :</b> ton multiplexeur réalise ' + t.name + '.</div>') + '<div class="tw"><table class="c tight tt"><tr><th>a</th><th>b</th><th>c</th><th class="outc">ton MUX</th><th class="outc">attendu</th></tr>' + rows + '</table></div>';
  });
})();

/* ---------------- additionneur 4 bits (et additionneur-soustracteur) ---------------- */
function maj(a, b, c){ return (a & b) | (a & c) | (b & c); }
function Adder(root, sub){
  var A = 7, B = 1, M = sub ? 1 : 0, slow = false, cur = null, timer = null, hot = [], step = 0, settling = false;
  if (sub){ A = 5; B = 3; }
  var PRE = sub ? [[5, 3, 1, '0101 − 0011'], [3, 5, 1, '0011 − 0101'], [8, 1, 1, '1000 − 0001'], [6, 2, 0, '0110 + 0010']]
                : [[7, 1, 0, '0111 + 0001'], [15, 1, 0, '1111 + 0001'], [6, 7, 0, '0110 + 0111'], [8, 8, 0, '1000 + 1000'], [5, 2, 0, '0101 + 0010']];
  root.innerHTML = '<p class="lbl">' + (sub ? 'L\'additionneur-soustracteur 4 bits' : 'L\'additionneur 4 bits') + '</p>'
    + '<div class="ad-bits"></div>'
    + '<div class="presets">' + PRE.map(function(p, i){ return '<button type="button" data-p="' + i + '">' + p[3] + '</button>'; }).join('') + '</div>'
    + '<div class="row"><label class="chk"><input type="checkbox" class="ad-slow"> ralenti : voir la retenue se propager</label></div>'
    + '<div class="fig ad-fig"></div><div class="ad-info" aria-live="polite"></div>';
  var fig = root.querySelector('.ad-fig'), info = root.querySelector('.ad-info');
  var groups = [{label:'A', names:['A3', 'A2', 'A1', 'A0'], get:function(i){ return (A >> (3 - i)) & 1; }, set:function(i, v){ A = (A & ~(1 << (3 - i))) | (v << (3 - i)); }},
                {label:'B', names:['B3', 'B2', 'B1', 'B0'], get:function(i){ return (B >> (3 - i)) & 1; }, set:function(i, v){ B = (B & ~(1 << (3 - i))) | (v << (3 - i)); }}];
  if (sub) groups.push({label:'M (0 : addition, 1 : soustraction)', names:['M'], get:function(){ return M; }, set:function(i, v){ M = v; }});
  var refreshBits = bitButtons(root.querySelector('.ad-bits'), groups, changed);
  function bb(i){ return ((B >> i) & 1) ^ M; }
  function stable(){
    var c = [M], s = [];
    for (var i = 0; i < 4; i++){ var a = (A >> i) & 1, b = bb(i); s.push(a ^ b ^ c[i]); c.push(maj(a, b, c[i])); }
    return {c:c, s:s};
  }
  function stepOnce(st){
    var c = [M], s = [];
    for (var i = 0; i < 4; i++){ var a = (A >> i) & 1, b = bb(i); s.push(a ^ b ^ st.c[i]); c.push(maj(a, b, st.c[i])); }
    return {c:c, s:s};
  }
  function same(p, q){ return p.c.join('') === q.c.join('') && p.s.join('') === q.s.join(''); }
  function changed(){
    if (timer){ clearInterval(timer); timer = null; }
    if (!slow || !cur){ cur = stable(); hot = []; settling = false; render(); return; }
    step = 0; settling = true; hot = [];
    render();
    timer = setInterval(function(){
      var nx = stepOnce(cur);
      if (same(nx, cur)){ clearInterval(timer); timer = null; settling = false; hot = []; render(); return; }
      hot = [];
      for (var i = 0; i < 4; i++) if (nx.c[i + 1] !== cur.c[i + 1] || nx.s[i] !== cur.s[i]) hot.push(i);
      cur = nx; step++; render();
    }, 700);
  }
  function render(){
    var st = cur, W = 690, H = 300, s = svgOpen(W, H, (sub ? 'Additionneur-soustracteur' : 'Additionneur') + ' à propagation de retenue de 4 bits', 520);
    if (sub){
      s += wp('M648,70 H' + (520 - 450 + 80), M) + wp('M660,82 V178 H620', M) + ipin('M', 660, 70, M, 'M', 'top');
    } else {
      s += txt(640, 182, '0', 'cst') + wp('M632,178 H620', 0);
    }
    for (var i = 0; i < 4; i++){
      var x = 520 - 150 * i, a = (A >> i) & 1, b = (B >> i) & 1, b2 = bb(i);
      s += wp('M' + (x + 30) + ',52 V140', a) + ipin('A' + i, x + 30, 40, a, vnS('A' + i), 'top');
      if (sub){
        var px = x + 70, py = 96, g = gateAt('xor', px - 23, py, 2);
        var ins = g.ins.map(function(p){ return {x:px - (p.y - py), y:py + (p.x - px)}; });
        s += wp('M' + (x + 60) + ',52 V' + f1(ins[1].y), b) + ipin('B' + i, x + 60, 40, b, vnS('B' + i), 'top');
        s += wp('M' + (x + 80) + ',70 V' + f1(ins[0].y), M) + jdot(x + 80, 70, M);
        s += '<g transform="rotate(90 ' + px + ' ' + py + ')">' + g.s + '</g>';
        s += wp('M' + px + ',' + (py + 23) + ' V140', b2);
      } else {
        s += wp('M' + (x + 70) + ',52 V140', b) + ipin('B' + i, x + 70, 40, b, vnS('B' + i), 'top');
      }
      var cls = 'blk' + (hot.indexOf(i) >= 0 ? ' hot' : '');
      s += '<rect class="' + cls + '" x="' + x + '" y="140" width="100" height="76" rx="6"/>';
      s += txt(x + 50, 172, 'AC' + SUBD.charAt(i), 'bt', 'middle');
      s += txt(x + 50, 205, a + '+' + b2 + '+' + st.c[i] + ' = ' + st.c[i + 1] + st.s[i], 'bm', 'middle');
      s += wp('M' + (x + 50) + ',216 V252', st.s[i]) + opin(x + 50, 264, st.s[i], vnS('S' + i), 'right');
      if (i < 3){ s += wp('M' + x + ',178 H' + (x - 50), st.c[i + 1]) + '<text class="tag" x="' + (x - 25) + '" y="170" text-anchor="middle">c' + SUBD.charAt(i + 1) + '</text>'; }
    }
    s += wp('M70,178 H36', st.c[4]) + opin(24, 178, st.c[4], 'C', 'bottom');
    s += '<text class="tag" x="' + (sub ? 640 : 626) + '" y="170" text-anchor="middle">c₀</text>';
    s += '<text class="tag" x="52" y="170" text-anchor="middle">c₄</text>';
    fig.innerHTML = s + '</svg>';
    bindPins(fig, function(id){
      if (id === 'M') M ^= 1;
      else { var i = +id.slice(1); if (id.charAt(0) === 'A') A ^= 1 << i; else B ^= 1 << i; }
      refreshBits(); changed();
    });
    renderInfo(st);
  }
  function renderInfo(st){
    var bb4 = 0; for (var i = 0; i < 4; i++) bb4 |= bb(i) << i;
    var S = 0; for (i = 0; i < 4; i++) S |= st.s[i] << i;
    var C = st.c[4], V = st.c[4] ^ st.c[3];
    var row = function(lab, cells, cls){ return '<tr><th class="sub" style="text-align:right">' + lab + '</th>' + cells.map(function(x){ return '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + x + '</td>'; }).join('') + '</tr>'; };
    var h = '<div class="tw"><table class="c tight tt">';
    h += row('retenues', [st.c[4], st.c[3], st.c[2], st.c[1], st.c[0]], 'zero');
    h += row('A', [''].concat(bitsOf(A, 4).split('')));
    if (sub && M) h += row('<span class="ov">B</span> (B inversé)', [''].concat(bitsOf(bb4, 4).split('')));
    else h += row('B', [''].concat(bitsOf(B, 4).split('')));
    h += row('résultat', [C].concat(bitsOf(S, 4).split('')), 'outc');
    h += '</table></div>';
    if (settling){ info.innerHTML = h + '<div class="msg meh"><b>Étape ' + step + ' :</b> les retenues sont en route. Les boîtes encadrées en orange viennent de changer ; les bits de somme ne sont pas encore tous justes.</div>'; return; }
    var ua = A, ub = B, sa = sgn(A, 4), sb = sgn(B, 4), sr = sgn(S, 4), subOp = sub && M;
    var op = subOp ? ' − ' : ' + ';
    var u = subOp ? (C ? 'C = 1 : pas d\'emprunt, A ≥ B. ' + ua + op + ub + ' = ' + S + ', juste.' : 'C = 0 : il y a eu un emprunt (A &lt; B). ' + ua + op + ub + ' = ' + num(ua - ub) + ' est négatif : le résultat non signé ' + S + ' est faux.')
                  : (C ? 'C = 1 : ' + ua + op + ub + ' = ' + (ua + ub) + ' ne tient pas sur 4 bits (maximum 15). Le résultat ' + S + ' est faux.' : 'C = 0 : ' + ua + op + ub + ' = ' + S + ', le résultat tient sur 4 bits.');
    var trueS = subOp ? sa - sb : sa + sb;
    var sg = V ? 'V = ' + st.c[4] + ' ⊕ ' + st.c[3] + ' = 1 : ' + num(sa) + op + pn(sb) + ' = ' + num(trueS) + ' sort de l\'intervalle −8 à 7. Le résultat lu en signé, ' + num(sr) + ', est faux.'
               : 'V = ' + st.c[4] + ' ⊕ ' + st.c[3] + ' = 0 : ' + num(sa) + op + pn(sb) + ' = ' + num(sr) + ', le résultat signé est juste.';
    h += '<div class="msg ' + ((subOp ? C : !C) ? 'ok' : 'ko') + '"><b>Sans signe :</b> ' + u + '</div>';
    h += '<div class="msg ' + (V ? 'ko' : 'ok') + '"><b>En complément à deux :</b> ' + sg + '</div>';
    if (sub) h += '<p class="note">' + (M ? 'M = 1 : les XOR inversent B et la retenue entrante c₀ vaut 1, donc le circuit calcule A + B̄ + 1 = A − B.' : 'M = 0 : les XOR recopient B et c₀ = 0, donc le circuit calcule A + B.') + '</p>';
    info.innerHTML = h;
  }
  root.querySelector('.ad-slow').addEventListener('change', function(){ slow = this.checked; if (!slow) changed(); });
  each(root.querySelectorAll('.presets button'), function(b){
    b.addEventListener('click', function(){ var p = PRE[+b.getAttribute('data-p')]; A = p[0]; B = p[1]; if (sub) M = p[2]; refreshBits(); changed(); });
  });
  cur = stable();
  render();
}
if ($('add4')) Adder($('add4'), false);
if ($('addsub')) Adder($('addsub'), true);

/* ---------------- l'UAL ---------------- */
function addN(a, b, cin){ var t = a + b + cin, c4 = (t >> 4) & 1, c3 = (((a & 7) + (b & 7) + cin) >> 3) & 1; return {r:t & 15, c:c4, v:c4 ^ c3}; }
var OPS = [
  {name:'A + B', f:function(a, b){ return addN(a, b, 0); }, useB:true},
  {name:'A − B', f:function(a, b){ return addN(a, (~b) & 15, 1); }, useB:true},
  {name:'A ET B', f:function(a, b){ return {r:a & b, c:0, v:0}; }, useB:true},
  {name:'A OU B', f:function(a, b){ return {r:a | b, c:0, v:0}; }, useB:true},
  {name:'A ⊕ B', f:function(a, b){ return {r:a ^ b, c:0, v:0}; }, useB:true},
  {name:'NON A', f:function(a){ return {r:(~a) & 15, c:0, v:0}; }, useB:false},
  {name:'A + 1', f:function(a){ return addN(a, 1, 0); }, useB:false},
  {name:'A − 1', f:function(a){ return addN(a, 15, 0); }, useB:false}
];
(function(){
  var root = $('alu'); if (!root) return;
  var A = 6, B = 5, op = 1;
  root.innerHTML = '<p class="lbl">Une UAL de 4 bits</p><div class="al-bits"></div><div class="fig al-fig"></div><div class="al-info" aria-live="polite"></div>';
  var fig = root.querySelector('.al-fig'), info = root.querySelector('.al-info');
  bitButtons(root.querySelector('.al-bits'), [
    {label:'A', names:['A3', 'A2', 'A1', 'A0'], get:function(i){ return (A >> (3 - i)) & 1; }, set:function(i, v){ A = (A & ~(1 << (3 - i))) | (v << (3 - i)); }},
    {label:'B', names:['B3', 'B2', 'B1', 'B0'], get:function(i){ return (B >> (3 - i)) & 1; }, set:function(i, v){ B = (B & ~(1 << (3 - i))) | (v << (3 - i)); }},
    {label:'code d\'opération', names:['op2', 'op1', 'op0'], get:function(i){ return (op >> (2 - i)) & 1; }, set:function(i, v){ op = (op & ~(1 << (2 - i))) | (v << (2 - i)); }}
  ], render);
  function render(){
    var s = svgOpen(600, 372, 'UAL : huit unités calculent en parallèle, un multiplexeur choisit le résultat', 460);
    s += '<path class="bus" d="M96,14 V296"/><path class="bus" d="M124,14 V296"/>' + txt(96, 10, 'A', 'pn', 'middle') + txt(124, 10, 'B', 'pn', 'middle');
    OPS.forEach(function(o, k){
      var y = 20 + 36 * k, res = o.f(A, B), sel = k === op;
      s += '<path class="bus" d="M96,' + (y + 9) + ' H150"' + (sel ? '' : ' style="stroke:var(--line)"') + '/>';
      if (o.useB) s += '<path class="bus" d="M124,' + (y + 19) + ' H150"' + (sel ? '' : ' style="stroke:var(--line)"') + '/>';
      s += '<rect class="blk' + (sel ? ' on' : '') + '" x="150" y="' + y + '" width="190" height="28" rx="4"/>';
      s += txt(160, y + 19, bitsOf(k, 3), 'bs') + txt(196, y + 19, o.name, 'bt') + txt(330, y + 19, bitsOf(res.r, 4), 'bm', 'end');
      s += '<path class="bus" d="M340,' + (y + 14) + ' H400"' + (sel ? ' style="stroke:var(--green)"' : ' style="stroke:var(--line)"') + '/>';
    });
    s += trap(400, 10, 320, 460, 50, 280) + txt(430, 168, 'MUX', 'bt', 'middle');
    var R = OPS[op].f(A, B);
    s += '<path class="bus" d="M460,165 H520" style="stroke:var(--green)"/>' + txt(528, 170, 'R = ' + bitsOf(R.r, 4), 'bt');
    s += '<path class="bus" d="M430,350 V' + f1(edgeY(430, 400, 320, 460, 280)) + '"/>' + txt(440, 352, 'op = ' + bitsOf(op, 3), 'bt');
    fig.innerHTML = s + '</svg>';
    var Z = R.r === 0 ? 1 : 0, N = (R.r >> 3) & 1, arith = [0, 1, 6, 7].indexOf(op) >= 0;
    var pill = function(n, v, why){ return '<li><span class="pill ' + (v ? 'v' : 'n') + '">' + n + ' = ' + v + '</span> ' + why + '</li>'; };
    var h = '<p><b>' + OPS[op].name + '</b> (code <span class="bits">' + bitsOf(op, 3) + '</span>) : R = <span class="bits">' + bitsOf(R.r, 4) + '</span>, soit ' + R.r + ' sans signe et ' + num(sgn(R.r, 4)) + ' en complément à deux.</p><ul style="list-style:none;padding-left:0">';
    h += pill('Z', Z, Z ? 'le résultat est nul.' : 'le résultat n\'est pas nul.');
    h += pill('N', N, 'bit de poids fort de R' + (N ? ' : négatif en signé.' : ' : positif ou nul en signé.'));
    h += pill('C', R.c, arith ? (R.c ? 'une retenue sort du dernier étage.' : 'pas de retenue sortante.') + (op === 1 || op === 7 ? ' Pour une soustraction, C = 1 veut dire « pas d\'emprunt ».' : '') : 'opération logique : mis à 0.');
    h += pill('V', R.v, arith ? (R.v ? 'débordement : le résultat signé est faux.' : 'pas de débordement signé.') : 'opération logique : mis à 0.');
    info.innerHTML = h + '</ul><p class="note">Les huit unités calculent en même temps (leurs résultats sont dans les boîtes) ; le code d\'opération choisit, par le multiplexeur, celui qui sort.</p>';
  }
  render();
})();

initGeneric();
})();
