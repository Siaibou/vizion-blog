(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
var SETTINGS = {iec:false};
var REDRAW = [];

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

/* ======================================================================
   Expressions booléennes : analyse
   ====================================================================== */
function PErr(msg, pos){ this.msg = msg; this.pos = pos; }
var WORDS = [['xnor','FN'],['nand','FN'],['nor','FN'],['xor','XOR'],['and','AND'],['not','NOT'],['non','NOT'],['or','OR'],['et','AND'],['ou','OR']];
function tokenize(s){
  var t = [], i = 0, m;
  while (i < s.length){
    var c = s.charAt(i);
    if (/\s/.test(c)){ i++; continue; }
    var low = s.slice(i).toLowerCase(), hit = null;
    for (var w = 0; w < WORDS.length; w++){
      var word = WORDS[w][0];
      if (low.indexOf(word) === 0 && !/[a-zà-ÿ]/i.test(low.charAt(word.length))){ hit = WORDS[w]; break; }
    }
    if (hit){ t.push({t:hit[1], v:hit[0], p:i}); i += hit[0].length; continue; }
    if ('!~¬'.indexOf(c) >= 0){ t.push({t:'NOT', p:i}); i++; continue; }
    if ("'’′".indexOf(c) >= 0){ t.push({t:'POST', p:i}); i++; continue; }
    if ('.·*&∧×⋅'.indexOf(c) >= 0){ t.push({t:'AND', p:i}); i++; continue; }
    if ('+|∨'.indexOf(c) >= 0){ t.push({t:'OR', p:i}); i++; continue; }
    if ('^⊕'.indexOf(c) >= 0){ t.push({t:'XOR', p:i}); i++; continue; }
    if (c === '(' || c === ')' || c === ','){ t.push({t:c, p:i}); i++; continue; }
    if (c === '0' || c === '1'){ t.push({t:'CONST', v:+c, p:i}); i++; continue; }
    if (/[a-dA-D]/.test(c)){ t.push({t:'VAR', v:c.toLowerCase(), p:i}); i++; continue; }
    if (/[a-zA-Z]/.test(c)) throw new PErr('« ' + c + ' » n\'est pas une entrée connue : utilise a, b, c ou d', i);
    throw new PErr('symbole inconnu « ' + c + ' »', i);
  }
  return t;
}
function parseExpr(s){
  var T = tokenize(s), k = 0;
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
    throw new PErr('j\'attendais une entrée (a, b, c, d), 0, 1 ou « ( »', tk.p);
  }
  var root = pOr();
  if (k < T.length) throw new PErr('symbole en trop', T[k].p);
  return root;
}
function parseProgram(src){
  var parts = src.split(/[;\n]/).map(function(x){ return x.trim(); }).filter(function(x){ return x; });
  if (!parts.length) throw new PErr('écris une expression', 0);
  return parts.map(function(p, i){
    var m = p.match(/^([A-Za-z][A-Za-z0-9]*)\s*=\s*(.*)$/);
    var name = m ? m[1] : (parts.length > 1 ? 'S' + (i + 1) : 'S');
    var e;
    try { e = parseExpr(m ? m[2] : p); }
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
function varsOf(list){
  var acc = [];
  (function walk(n){ if (n.t === 'var'){ if (acc.indexOf(n.n) < 0) acc.push(n.n); } else if (n.args) n.args.forEach(walk); })({args:list.map(function(o){ return o.ast; })});
  return acc.sort();
}
var PREC = {or:1, xor:2, and:3};
function disp(n, parent){
  if (n.t === 'var') return n.n;
  if (n.t === 'const') return String(n.v);
  if (n.t === 'not') return '<span class="ov">' + disp(n.args[0], null) + '</span>';
  if (n.t === 'nand' || n.t === 'nor' || n.t === 'xnor'){
    var sym = n.t === 'nand' ? '·' : (n.t === 'nor' ? ' + ' : ' ⊕ ');
    return '<span class="ov">' + n.args.map(function(x){ return disp(x, n.t === 'nand' ? 'and' : (n.t === 'nor' ? 'or' : 'xor')); }).join(sym) + '</span>';
  }
  var s = n.args.map(function(x){ return disp(x, n.t); }).join(n.t === 'and' ? '·' : (n.t === 'or' ? ' + ' : ' ⊕ '));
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
   Dessin des circuits
   ====================================================================== */
var ROW = 30, PIN = 20, COLW = 104, GW = 46, BUB = 8;
var INVERT = {not:1, nand:1, nor:1, xnor:1};
var IECL = {not:'1', and:'&', or:'≥1', xor:'=1', nand:'&', nor:'≥1', xnor:'=1'};
function f1(x){ return Math.round(x * 10) / 10; }
function bodyH(n){ var k = n.args.length; return n.t === 'not' ? 26 : Math.max(36, (k - 1) * PIN + 20); }
function backX(n, gx, py, top, h){
  if (SETTINGS.iec || n.t === 'not' || n.t === 'and' || n.t === 'nand') return gx;
  var t = (py - top) / h, Wo = GW - (INVERT[n.t] ? BUB : 0) - ((n.t === 'xor' || n.t === 'xnor') ? 7 : 0);
  return gx + 0.5 * Wo * t * (1 - t);
}
function shape(n, gx, top, h, val){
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
function wireCls(v){ return v ? 'w w1' : 'w w0'; }

function draw(outputs, env, opt){
  opt = opt || {};
  var vars = varsOf(outputs), nv = vars.length;
  var railX = {}, i;
  vars.forEach(function(v, j){ railX[v] = 24 + j * 32; });
  var x0 = 24 + nv * 32 + 8;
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
  var svgW = xOut + 70, top = -64, svgH = maxY + 30 - top;
  var parts = [], junctions = [], railBottom = {};
  vars.forEach(function(v){ railBottom[v] = -26; });
  var labels = [];
  function wire(src, val, pins){ // src {x,y}, pins: [{x,y,bend}]
    pins.forEach(function(p){
      var d;
      if (Math.abs(src.y - p.y) < 0.5) d = 'M' + f1(src.x) + ',' + f1(src.y) + ' H' + f1(p.x);
      else d = 'M' + f1(src.x) + ',' + f1(src.y) + ' H' + f1(p.bend) + ' V' + f1(p.y) + ' H' + f1(p.x);
      parts.push('<path class="' + wireCls(val) + '" d="' + d + '"/>');
    });
  }
  function srcOf(c){
    if (c.t === 'var'){ junctions.push({x:railX[c.n], y:c._y, v:env[c.n] ? 1 : 0}); railBottom[c.n] = Math.max(railBottom[c.n], c._y); return {x:railX[c.n], y:c._y}; }
    if (c.t === 'const'){ parts.push('<text class="cst" x="' + (x0 - 6) + '" y="' + (c._y + 4) + '" text-anchor="end">' + c.v + '</text>'); return {x:x0 - 2, y:c._y}; }
    return {x:c._out, y:c._y};
  }
  // gates, by increasing height so that child outputs are known
  nodes.sort(function(a, b){ return a._h - b._h; });
  var gateSvg = [];
  nodes.forEach(function(n){
    var gx = gateX(n._h), h = bodyH(n), topY = n._y - h / 2, k = n.args.length;
    var sh = shape(n, gx, topY, h, 0);
    n._out = sh.out;
    gateSvg.push(sh.s);
    n.args.forEach(function(c, j){
      var py = k === 1 ? n._y : n._y + (j - (k - 1) / 2) * PIN;
      var src = srcOf(c), cv = evalN(c, env);
      var down = src.y < py;
      var bend = gx - 12 - 8 * (down ? (k - 1 - j) : j);
      wire(src, cv, [{x:backX(n, gx, py, topY, h), y:py, bend:bend}]);
    });
    if (opt.labels) labels.push('<text class="wl" x="' + f1(n._out + 4) + '" y="' + f1(n._y - 6) + '">' + svgDisp(n) + '</text>');
  });
  // outputs
  outputs.forEach(function(o){
    var n = o.ast, src = srcOf(n), v = evalN(n, env);
    parts.push('<path class="' + wireCls(v) + '" d="M' + f1(src.x) + ',' + f1(src.y) + ' H' + (xOut + 10) + '"/>');
    parts.push('<circle class="opin ' + (v ? 'on' : 'off') + '" cx="' + (xOut + 22) + '" cy="' + f1(n._y) + '" r="12"/><text class="pv" x="' + (xOut + 22) + '" y="' + f1(n._y + 5) + '" text-anchor="middle">' + v + '</text>');
    parts.push('<text class="pn" x="' + (xOut + 40) + '" y="' + f1(n._y + 5) + '">' + esc(o.name) + '</text>');
  });
  // rails and input pins
  var rails = [];
  vars.forEach(function(v){
    var x = railX[v], val = env[v] ? 1 : 0;
    rails.push('<path class="' + wireCls(val) + '" d="M' + x + ',-26 V' + f1(railBottom[v]) + '"/>');
    rails.push('<g class="ipin" data-v="' + v + '" tabindex="0" role="button" aria-label="entrée ' + v + ', vaut ' + val + '"><rect class="ibox ' + (val ? 'on' : 'off') + '" x="' + (x - 12) + '" y="-50" width="24" height="24" rx="3"/><text class="pv" x="' + x + '" y="-33" text-anchor="middle">' + val + '</text></g>');
    rails.push('<text class="pn" x="' + x + '" y="-56" text-anchor="middle">' + v + '</text>');
  });
  var jn = junctions.map(function(j){ return '<circle class="jn ' + (j.v ? 'on' : 'off') + '" cx="' + j.x + '" cy="' + f1(j.y) + '" r="3.6"/>'; });
  var svg = '<svg viewBox="0 ' + top + ' ' + svgW + ' ' + svgH + '" width="' + svgW + '" height="' + svgH + '" style="max-width:100%;height:auto;min-width:' + Math.min(svgW, 300) + 'px" role="img" aria-label="Circuit logique">'
    + rails.join('') + parts.join('') + jn.join('') + gateSvg.join('') + labels.join('') + '</svg>';
  return svg;
}
function svgDisp(n){
  // plain-text label for SVG: overline rendered with a tspan
  var h = disp(n, null);
  return h.replace(/<span class="ov">/g, '<tspan style="text-decoration:overline">').replace(/<\/span>/g, '</tspan>');
}

/* ---------- table de vérité ---------- */
function tableHTML(outputs, env, opt){
  opt = opt || {};
  var vars = varsOf(outputs), cols = [], seen = {};
  if (!opt.noSub) outputs.forEach(function(o){ gatesOf(o.ast, cols, seen); });
  var outKeys = outputs.map(function(o){ return key(o.ast); });
  cols = cols.filter(function(c){ return outKeys.indexOf(key(c)) < 0; });
  var h = '<div class="tw"><table class="c tight tt"><tr>';
  vars.forEach(function(v){ h += '<th>' + v + '</th>'; });
  cols.forEach(function(c){ h += '<th class="sub">' + disp(c, null) + '</th>'; });
  outputs.forEach(function(o){ h += '<th class="outc">' + esc(o.name) + (isLeaf(o.ast) || opt.hideExpr ? '' : ' = ' + disp(o.ast, null)) + '</th>'; });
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
function sameTable(o1, o2){
  var vars = varsOf([o1, o2]), n = Math.pow(2, vars.length);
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
  return g > 16 || d > 7;
}

/* ---------- un circuit vivant ---------- */
function Circuit(root, outputs, opt){
  opt = opt || {};
  var env = {}, vars = varsOf(outputs);
  (opt.init || '').split('').forEach(function(ch, i){ if (vars[i]) env[vars[i]] = ch === '1' ? 1 : 0; });
  vars.forEach(function(v){ if (env[v] === undefined) env[v] = 0; });
  function render(){
    var h = '';
    if (tooBig(outputs)) h += '<div class="msg meh">Circuit trop grand pour le dessin : la table de vérité est quand même calculée.</div>';
    else h += '<div class="circ-fig">' + draw(outputs, env, {labels:opt.labels && opt.labels()}) + '</div>';
    if (opt.verdict){
      var diff = sameTable(outputs[0], outputs[1]);
      h += diff ? '<div class="msg ko"><b>Pas équivalentes :</b> pour ' + Object.keys(diff).map(function(v){ return v + ' = ' + diff[v]; }).join(', ') + ', ' + esc(outputs[0].name) + ' et ' + esc(outputs[1].name) + ' diffèrent.</div>'
                : '<div class="msg ok"><b>Équivalentes :</b> les deux sorties ont la même colonne dans la table. Les deux circuits calculent la même fonction.</div>';
    }
    if (!opt.noTable) h += tableHTML(outputs, env, {hideExpr:opt.hideExpr, noSub:opt.noSub});
    root.innerHTML = h;
    each(root.querySelectorAll('.ipin'), function(g){
      var tog = function(){ var v = g.getAttribute('data-v'); env[v] = env[v] ? 0 : 1; render(); var again = root.querySelector('.ipin[data-v="' + v + '"]'); if (again && opt.keepFocus !== false) again.focus({preventScroll:true}); };
      g.addEventListener('click', tog);
      g.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tog(); } });
    });
  }
  render();
  REDRAW.push(render);
  return {render:render, env:env};
}
each(document.querySelectorAll('.circ[data-expr]'), function(el){
  var outs;
  try { outs = parseProgram(el.getAttribute('data-expr')); } catch (e){ el.textContent = 'Erreur : ' + (e.msg || e); return; }
  Circuit(el, outs, {init:el.getAttribute('data-init') || '', noTable:el.hasAttribute('data-notable'), hideExpr:el.hasAttribute('data-hide'), noSub:el.hasAttribute('data-nosub') || el.hasAttribute('data-hide'), verdict:el.hasAttribute('data-verdict')});
});

/* ---------- les six portes ---------- */
var GATES = [
  {k:'not', fr:'NON', en:'NOT', e:'a\'', rule:'La sortie est l\'inverse de l\'entrée.', ana:'La lampe du frigo : allumée quand la porte n\'est <i>pas</i> fermée.', py:'not a'},
  {k:'and', fr:'ET', en:'AND', e:'a.b', rule:'1 seulement si toutes les entrées valent 1.', ana:'Un coffre à deux serrures : il faut la clé du directeur <i>et</i> celle du caissier.', py:'a and b'},
  {k:'or', fr:'OU', en:'OR', e:'a+b', rule:'1 dès qu\'au moins une entrée vaut 1.', ana:'Le plafonnier d\'une voiture : il s\'allume si la portière avant <i>ou</i> la portière arrière est ouverte.', py:'a or b'},
  {k:'xor', fr:'OU exclusif', en:'XOR', e:'a^b', rule:'1 si les deux entrées sont différentes.', ana:'La lampe d\'un escalier, avec un interrupteur en bas et un en haut : basculer l\'un ou l\'autre change son état.', py:'a != b   (sur des bits : a ^ b)'},
  {k:'nand', fr:'NON-ET', en:'NAND', e:'nand(a,b)', rule:'0 seulement si toutes les entrées valent 1.', ana:'Le voyant « passage autorisé » d\'un sas : allumé, sauf si les deux portes sont ouvertes en même temps.', py:'not (a and b)'},
  {k:'nor', fr:'NON-OU', en:'NOR', e:'nor(a,b)', rule:'1 seulement si toutes les entrées valent 0.', ana:'Le voyant « tout est fermé » d\'une voiture : allumé seulement si aucune portière n\'est ouverte.', py:'not (a or b)'}
];
(function(){
  var gal = $('gal'); if (!gal) return;
  function render(){
    gal.innerHTML = GATES.map(function(g){
      var outs = parseProgram('S = ' + g.e), n = outs[0].ast;
      var h = n.t === 'not' ? 26 : 36, sh = shape(n, 30, 12, h, 0), cy = 12 + h / 2;
      var pins = n.t === 'not' ? [cy] : [cy - 10, cy + 10];
      var w = pins.map(function(py){ return '<path class="w w0" d="M6,' + py + ' H' + backX(n, 30, py, 12, h) + '"/>'; }).join('') + '<path class="w w0" d="M' + sh.out + ',' + cy + ' H' + (sh.out + 22) + '"/>';
      return '<div class="gcard"><svg viewBox="0 0 110 60" width="110" height="60" role="img" aria-label="symbole ' + g.en + '">' + w + sh.s + '</svg>'
        + '<p class="gname">' + g.fr + ' <span class="en">(' + g.en + ')</span></p><p class="gexpr">S = ' + disp(n, null) + '</p></div>';
    }).join('');
  }
  render(); REDRAW.push(render);
})();

/* ---------- le banc d'essai ---------- */
(function(){
  var root = $('pg'); if (!root) return;
  var cur = 1, env = {a:1, b:0};
  root.innerHTML = '<p class="lbl">Le banc d\'essai des portes</p><div class="seg" role="group" aria-label="Choisir la porte">'
    + GATES.map(function(g, i){ return '<button type="button" data-i="' + i + '" aria-pressed="' + (i === cur) + '">' + g.fr + '</button>'; }).join('') + '</div>'
    + '<div class="pg-body"></div>';
  var body = root.querySelector('.pg-body');
  function render(){
    var g = GATES[cur], outs = parseProgram('S = ' + g.e), n = outs[0].ast;
    var h = '<div class="pg-grid"><div class="circ-fig">' + draw(outs, env, {}) + '</div><div class="pg-info"><p class="gname">' + g.fr + ' <span class="en">(' + g.en + ')</span></p>'
      + '<p><b>Notation :</b> S = ' + disp(n, null) + '</p><p><b>Règle :</b> ' + g.rule + '</p><p><b>Image :</b> ' + g.ana + '</p><p><b>Python :</b> <code>' + esc(g.py) + '</code></p></div></div>';
    h += tableHTML(outs, env, {noSub:true});
    body.innerHTML = h;
    each(body.querySelectorAll('.ipin'), function(p){
      var tog = function(){ var v = p.getAttribute('data-v'); env[v] = env[v] ? 0 : 1; render(); var a = body.querySelector('.ipin[data-v="' + v + '"]'); if (a) a.focus({preventScroll:true}); };
      p.addEventListener('click', tog);
      p.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tog(); } });
    });
  }
  each(root.querySelectorAll('.seg button'), function(b){
    b.addEventListener('click', function(){ cur = +b.getAttribute('data-i'); each(root.querySelectorAll('.seg button'), function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); render(); });
  });
  render(); REDRAW.push(render);
})();

/* ---------- choix des symboles ---------- */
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

/* ---------- la lampe : série et parallèle ---------- */
(function(){
  var root = $('lamp'); if (!root) return;
  var mode = 'serie', a = 1, b = 0;
  root.innerHTML = '<p class="lbl">Deux interrupteurs, une lampe</p><div class="row"><span class="seg" role="group" aria-label="Montage"><button type="button" data-m="serie" aria-pressed="true">en série</button><button type="button" data-m="para" aria-pressed="false">en parallèle</button></span></div><div class="lamp-fig"></div><div class="row" style="justify-content:center"><button type="button" class="btn ghost" data-s="a"></button><button type="button" class="btn ghost" data-s="b"></button></div><div class="out" aria-live="polite"></div>';
  var fig = root.querySelector('.lamp-fig'), out = root.querySelector('.out');
  function sw(x, y, closed, name){
    var end = closed ? (x + 34) + ',' + y : (x + 28) + ',' + (y - 18);
    return '<circle class="term" cx="' + x + '" cy="' + y + '" r="3.5"/><circle class="term" cx="' + (x + 36) + '" cy="' + y + '" r="3.5"/><path class="sw' + (closed ? ' on' : '') + '" d="M' + x + ',' + y + ' L' + end + '"/><text class="swl" x="' + (x + 18) + '" y="' + (y + 22) + '" text-anchor="middle">' + name + ' = ' + (closed ? 1 : 0) + '</text>';
  }
  function render(){
    var on = mode === 'serie' ? (a && b) : (a || b), s = '<svg viewBox="0 0 360 170" role="img" aria-label="Pile, deux interrupteurs ' + (mode === 'serie' ? 'en série' : 'en parallèle') + ' et une lampe ' + (on ? 'allumée' : 'éteinte') + '">';
    var c = on ? 'cw on' : 'cw';
    // pile à gauche, lampe à droite
    s += '<path class="' + c + '" d="M30,70 V30 H' + (mode === 'serie' ? '90' : '120') + '"/>';
    if (mode === 'serie'){
      s += '<path class="' + c + '" d="M126,30 H170 M206,30 H330 V70"/>';
      s += sw(90, 30, a, 'a') + sw(170, 30, b, 'b');
    } else {
      s += '<path class="' + c + '" d="M120,30 V12 H150 M120,30 V62 H150 M186,12 H220 V62 H186 M220,30 H330 V70"/>';
      s += sw(150, 12, a, 'a') + sw(150, 62, b, 'b');
    }
    s += '<path class="' + c + '" d="M330,110 V150 H30 V100"/>';
    s += '<path class="bat" d="M18,78 H42 M24,90 H36"/><text class="swl" x="50" y="90">pile</text>';
    s += '<circle class="bulb' + (on ? ' on' : '') + '" cx="330" cy="90" r="20"/><path class="fil" d="M318,82 L342,98 M342,82 L318,98"/><text class="swl" x="300" y="128" text-anchor="end">lampe = ' + (on ? 1 : 0) + '</text>';
    s += '</svg>';
    fig.innerHTML = s;
    root.querySelector('[data-s="a"]').textContent = (a ? 'Ouvrir' : 'Fermer') + ' a';
    root.querySelector('[data-s="b"]').textContent = (b ? 'Ouvrir' : 'Fermer') + ' b';
    out.innerHTML = '<div class="msg ' + (on ? 'ok' : 'info') + '">' + (mode === 'serie' ? 'En série, le courant doit traverser a <b>puis</b> b : la lampe vaut a <b>ET</b> b = ' + (on ? 1 : 0) + '.' : 'En parallèle, le courant passe par a <b>ou</b> par b : la lampe vaut a <b>OU</b> b = ' + (on ? 1 : 0) + '.') + '</div>';
  }
  each(root.querySelectorAll('[data-m]'), function(btn){ btn.addEventListener('click', function(){ mode = btn.getAttribute('data-m'); each(root.querySelectorAll('[data-m]'), function(x){ x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'); }); render(); }); });
  root.querySelector('[data-s="a"]').addEventListener('click', function(){ a = a ? 0 : 1; render(); });
  root.querySelector('[data-s="b"]').addEventListener('click', function(){ b = b ? 0 : 1; render(); });
  render();
})();

/* ---------- le laboratoire ---------- */
(function(){
  var root = $('lab'); if (!root) return;
  var PRE = [
    ['a.b + !a.c', 'S = a·b + ā·c'],
    ['(a + b).c\'', 'S = (a + b)·c̄'],
    ['S1 = !(a.b) ; S2 = !a + !b', 'De Morgan 1'],
    ['S1 = !(a + b) ; S2 = !a . !b', 'De Morgan 2'],
    ['S1 = a ^ b ; S2 = a.!b + !a.b', 'XOR de deux façons'],
    ['S1 = a.(b + c) ; S2 = a.b + a.c', 'distributivité'],
    ['S1 = !(a.b) ; S2 = !a . !b', 'erreur classique'],
    ['S = a ^ b ; R = a.b', 'demi-additionneur']
  ];
  root.innerHTML = '<p class="lbl">Le laboratoire des circuits</p>'
    + '<div class="row"><label class="fld" style="flex:1 1 260px">expression (ou plusieurs, séparées par « ; »)<input id="lab-in" type="text" value="a.b + !a.c" autocomplete="off" spellcheck="false"></label><button type="button" class="btn" id="lab-go">Dessiner</button></div>'
    + '<div class="presets">' + PRE.map(function(p){ return '<button type="button" data-x="' + esc(p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div>'
    + '<div class="row"><label class="chk"><input type="checkbox" id="lab-lbl"> écrire l\'expression transportée par chaque fil</label></div>'
    + '<div id="lab-out" aria-live="polite"></div>';
  var inp = $('lab-in'), out = $('lab-out'), lbl = $('lab-lbl'), C = null;
  function run(){
    var outs;
    try { outs = parseProgram(inp.value); }
    catch (e){ if (!(e instanceof PErr)) throw e; out.innerHTML = '<div class="msg ko">Je n\'ai pas compris : ' + esc(e.msg) + '.</div>'; return; }
    var vars = varsOf(outs);
    if (vars.length > 4){ out.innerHTML = '<div class="msg ko">4 entrées au maximum (a, b, c, d).</div>'; return; }
    if (outs.length > 3){ out.innerHTML = '<div class="msg ko">3 sorties au maximum.</div>'; return; }
    var div = document.createElement('div');
    out.innerHTML = ''; out.appendChild(div);
    REDRAW = REDRAW.filter(function(f){ return !f._lab; });
    C = Circuit(div, outs, {verdict:outs.length === 2 && /^S\d+$/.test(outs[0].name) && /^S\d+$/.test(outs[1].name), labels:function(){ return lbl.checked; }});
    REDRAW[REDRAW.length - 1]._lab = true;
    var g = countGates(outs);
    out.insertAdjacentHTML('beforeend', '<p class="note">' + g + ' porte' + (g > 1 ? 's' : '') + ' (sous-expressions identiques comptées une fois). Clique sur les carrés pour changer les entrées.</p>');
  }
  $('lab-go').addEventListener('click', run);
  inp.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); run(); } });
  lbl.addEventListener('change', function(){ if (C) C.render(); });
  each(root.querySelectorAll('.presets button'), function(b){ b.addEventListener('click', function(){ inp.value = b.getAttribute('data-x'); run(); }); });
  run();
})();

/* ---------- exercices auto-corrigés ---------- */
each(document.querySelectorAll('.xck'), function(box){
  var target = parseProgram('S = ' + box.getAttribute('data-target'))[0];
  var only = box.getAttribute('data-only');
  var id = box.getAttribute('data-id');
  box.insertAdjacentHTML('beforeend', '<div class="row"><label class="fld" style="flex:1 1 240px">ton expression<input id="' + id + '" type="text" autocomplete="off" spellcheck="false"></label><button type="button" class="btn ghost">Vérifier</button></div><div class="xr" aria-live="polite"></div>');
  var inp = $(id), r = box.querySelector('.xr');
  function check(){
    var mine;
    try { mine = parseExpr(inp.value); }
    catch (e){ if (!(e instanceof PErr)) throw e; r.innerHTML = '<div class="msg ko">Je n\'ai pas compris : ' + esc(e.msg) + '.</div>'; return; }
    if (only){
      var bad = [];
      (function walk(n){ if (!isLeaf(n)){ if (n.t !== only && bad.indexOf(n.t) < 0) bad.push(n.t); n.args.forEach(walk); } })(mine);
      if (bad.length){ r.innerHTML = '<div class="msg ko">Seules les portes ' + only.toUpperCase() + ' sont permises ici (tu utilises : ' + bad.join(', ') + ').</div>'; return; }
    }
    var mo = {name:'toi', ast:mine};
    var diff = sameTable(target, mo);
    if (diff){
      var vs = Object.keys(diff);
      r.innerHTML = '<div class="msg ko"><b>Pas encore.</b> Pour ' + vs.map(function(v){ return v + ' = ' + diff[v]; }).join(', ') + ', ton expression donne ' + evalN(mine, diff) + ' alors qu\'il faut ' + evalN(target.ast, diff) + '.</div>';
      return;
    }
    var g = countGates([mo]), best = box.getAttribute('data-best');
    var extra = best ? (g <= +best ? ' Avec ' + g + ' portes, c\'est le minimum possible.' : ' Tu utilises ' + g + ' portes : on peut descendre à ' + best + '.') : '';
    r.innerHTML = '<div class="msg ok"><b>Juste :</b> ton expression a exactement la même table de vérité. ' + (box.hasAttribute('data-show') ? 'Une réponse possible : S = ' + disp(target.ast, null) + '.' : '') + extra + '</div>';
  }
  box.querySelector('button').addEventListener('click', check);
  inp.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); check(); } });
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
