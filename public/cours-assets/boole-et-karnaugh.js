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
    if (/[a-dA-Dw-zW-Z]/.test(c)){ t.push({t:'VAR', v:c.toLowerCase(), p:i}); i++; continue; }
    if (/[a-zA-Z]/.test(c)) throw new PErr('« ' + c + ' » n\'est pas une entrée connue : utilise a, b, c, d (ou w, x, y, z)', i);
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
    throw new PErr('j\'attendais une entrée (a, b, c, d, w, x, y, z), 0, 1 ou « ( »', tk.p);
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

/* ======================================================================
   Fonctions données par une table (0, 1, ou 2 = case indifférente X)
   ====================================================================== */
function mtEnv(vars, i){ var e = {}; vars.forEach(function(v, j){ e[v] = (i >> (vars.length - 1 - j)) & 1; }); return e; }
function tableOf(ast, vars){ var f = []; for (var i = 0; i < (1 << vars.length); i++) f.push(evalN(ast, mtEnv(vars, i))); return f; }
function fromLists(n, on, dc){ var f = []; for (var i = 0; i < (1 << n); i++) f.push(on.indexOf(i) >= 0 ? 1 : (dc.indexOf(i) >= 0 ? 2 : 0)); return f; }
function listNum(s){ return (s || '').split(/[\s,]+/).filter(function(x){ return x !== ''; }).map(Number); }
function covers(term, i, n){ for (var j = 0; j < n; j++){ var bit = (i >> (n - 1 - j)) & 1; if (term[j] !== -1 && term[j] !== bit) return false; } return true; }
function termCells(term, n){ var c = []; for (var i = 0; i < (1 << n); i++) if (covers(term, i, n)) c.push(i); return c; }
function nLits(term){ var k = 0; term.forEach(function(x){ if (x !== -1) k++; }); return k; }
function primeImps(f, n){
  var all = [], total = Math.pow(3, n);
  for (var k = 0; k < total; k++){
    var t = [], x = k;
    for (var j = 0; j < n; j++){ t.push([0, 1, -1][x % 3]); x = Math.floor(x / 3); }
    var cl = termCells(t, n);
    if (cl.every(function(i){ return f[i] !== 0; }) && cl.some(function(i){ return f[i] === 1; })) all.push({t:t, cells:cl});
  }
  return all.filter(function(a){
    return !all.some(function(b){ return b.cells.length > a.cells.length && a.cells.every(function(i){ return b.cells.indexOf(i) >= 0; }); });
  });
}
function combos(n, k, cb){ var a = []; (function rec(s){ if (a.length === k){ cb(a); return; } for (var i = s; i < n; i++){ a.push(i); rec(i + 1); a.pop(); } })(0); }
function sortTerms(terms){
  return terms.slice().sort(function(p, q){
    var d = nLits(p) - nLits(q); if (d) return d;
    for (var j = 0; j < p.length; j++){ var a = p[j] === -1 ? 9 : p[j], b = q[j] === -1 ? 9 : q[j]; if (a !== b) return (a === 9 ? 1 : (b === 9 ? -1 : b - a)); }
    return 0;
  });
}
function minimize(f, n){
  var ones = [], i;
  for (i = 0; i < f.length; i++) if (f[i] === 1) ones.push(i);
  if (!ones.length) return {terms:[], cost:[0, 0], primes:[]};
  var P = primeImps(f, n), chosen = [];
  ones.forEach(function(o){
    var cv = P.filter(function(p){ return p.cells.indexOf(o) >= 0; });
    if (cv.length === 1 && chosen.indexOf(cv[0]) < 0) chosen.push(cv[0]);
  });
  var covered = {};
  chosen.forEach(function(p){ p.cells.forEach(function(c){ covered[c] = 1; }); });
  var rest = ones.filter(function(o){ return !covered[o]; });
  var cand = P.filter(function(p){ return chosen.indexOf(p) < 0 && p.cells.some(function(c){ return rest.indexOf(c) >= 0; }); });
  var best = rest.length ? null : [];
  for (var k = 1; k <= cand.length && !best; k++){
    var bl = null, bi = null;
    combos(cand.length, k, function(idx){
      var cov = {};
      idx.forEach(function(p){ cand[p].cells.forEach(function(c){ cov[c] = 1; }); });
      if (!rest.every(function(o){ return cov[o]; })) return;
      var l = idx.reduce(function(s, p){ return s + nLits(cand[p].t); }, 0);
      if (bl === null || l < bl){ bl = l; bi = idx.slice(); }
    });
    if (bi) best = bi.map(function(p){ return cand[p]; });
  }
  var terms = sortTerms(chosen.concat(best).map(function(p){ return p.t; }));
  return {terms:terms, cost:[terms.length, terms.reduce(function(s, t){ return s + nLits(t); }, 0)], primes:P};
}
function termHTML(t, vars){
  var parts = [];
  t.forEach(function(x, j){ if (x === 1) parts.push(vars[j]); else if (x === 0) parts.push('<span class="ov">' + vars[j] + '</span>'); });
  return parts.length ? parts.join('·') : '1';
}
function termSrc(t, vars){
  var parts = [];
  t.forEach(function(x, j){ if (x === 1) parts.push(vars[j]); else if (x === 0) parts.push('!' + vars[j]); });
  return parts.length ? parts.join('.') : '1';
}
function sopHTML(terms, vars){ return terms.length ? terms.map(function(t){ return termHTML(t, vars); }).join(' + ') : '0'; }
function sopSrc(terms, vars){ return terms.length ? terms.map(function(t){ return termSrc(t, vars); }).join(' + ') : '0'; }
function sopTerms(ast, vars){
  function lit(nd){ if (nd.t === 'var') return [nd.n, 1]; if (nd.t === 'not' && nd.args[0].t === 'var') return [nd.args[0].n, 0]; return null; }
  function term(nd){
    var t = vars.map(function(){ return -1; });
    if (nd.t === 'const') return nd.v === 1 ? t : 'empty';
    var parts = nd.t === 'and' ? nd.args : [nd];
    for (var i = 0; i < parts.length; i++){
      var L = lit(parts[i]); if (!L) return null;
      var j = vars.indexOf(L[0]); if (j < 0) return null;
      if (t[j] !== -1 && t[j] !== L[1]) return 'empty';
      t[j] = L[1];
    }
    return t;
  }
  var ts = ast.t === 'or' ? ast.args : [ast], out = [];
  for (var i = 0; i < ts.length; i++){ var x = term(ts[i]); if (x === null) return null; if (x !== 'empty') out.push(x); }
  return out;
}
function costOf(terms){ return [terms.length, terms.reduce(function(s, t){ return s + nLits(t); }, 0)]; }
function costTxt(c){ return c[0] + ' terme' + (c[0] > 1 ? 's' : '') + ' et ' + c[1] + ' lettre' + (c[1] > 1 ? 's' : ''); }
function bitsOf(i, n){ var s = ''; for (var j = n - 1; j >= 0; j--) s += (i >> j) & 1; return s; }
function cellName(i, vars){ return 'm' + i + ' (' + vars.map(function(v, j){ return v + ' = ' + ((i >> (vars.length - 1 - j)) & 1); }).join(', ') + ')'; }

/* ======================================================================
   Dessin d'un tableau de Karnaugh
   ====================================================================== */
var GRAY = {1:[0, 1], 2:[0, 1, 3, 2]};
function kl(n){ return n === 2 ? {rv:1, cv:1} : (n === 3 ? {rv:1, cv:2} : {rv:2, cv:2}); }
function cellAt(n, r, c){ var L = kl(n); return (GRAY[L.rv][r] << L.cv) | GRAY[L.cv][c]; }
function matchCode(term, from, count, code){ for (var j = 0; j < count; j++){ var bit = (code >> (count - 1 - j)) & 1, t = term[from + j]; if (t !== -1 && t !== bit) return false; } return true; }
function runs(pos, len){
  if (pos.length === len) return [{a:0, b:len - 1}];
  var segs = [], s = pos[0], p = pos[0];
  for (var i = 1; i < pos.length; i++){ if (pos[i] === p + 1) p = pos[i]; else { segs.push({a:s, b:p}); s = p = pos[i]; } }
  segs.push({a:s, b:p});
  if (segs.length === 2 && segs[0].a === 0 && segs[1].b === len - 1){ segs[0].oa = true; segs[1].ob = true; }
  return segs;
}
var VAL = ['0', '1', 'X'];
function kmapSVG(vars, f, opt){
  opt = opt || {};
  var n = vars.length, L = kl(n), R = 1 << L.rv, Cn = 1 << L.cv, C = 56, X0 = 76, Y0 = 66;
  var W = X0 + Cn * C + 18, H = Y0 + R * C + 18, s = [];
  var rowV = vars.slice(0, L.rv).join(''), colV = vars.slice(L.rv).join('');
  s.push('<svg class="kmap-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Tableau de Karnaugh à ' + n + ' entrées">');
  s.push('<line class="kdiag" x1="' + (X0 - 46) + '" y1="' + (Y0 - 46) + '" x2="' + X0 + '" y2="' + Y0 + '"/>');
  s.push('<text class="kvar" x="' + (X0 - 38) + '" y="' + (Y0 - 4) + '">' + rowV + '</text>');
  s.push('<text class="kvar" x="' + (X0 - 4) + '" y="' + (Y0 - 34) + '" text-anchor="end">' + colV + '</text>');
  var c, r;
  for (c = 0; c < Cn; c++) s.push('<text class="khead" x="' + (X0 + c * C + C / 2) + '" y="' + (Y0 - 14) + '" text-anchor="middle">' + bitsOf(GRAY[L.cv][c], L.cv) + '</text>');
  for (r = 0; r < R; r++) s.push('<text class="khead" x="' + (X0 - 16) + '" y="' + (Y0 + r * C + C / 2 + 5) + '" text-anchor="end">' + bitsOf(GRAY[L.rv][r], L.rv) + '</text>');
  for (r = 0; r < R; r++) for (c = 0; c < Cn; c++){
    var i = cellAt(n, r, c), v = f ? f[i] : null;
    s.push('<rect class="kc' + (opt.editable ? ' ed' : '') + (v === 1 ? ' v1' : (v === 2 ? ' vx' : '')) + (opt.hl === i ? ' hl' : '') + '" data-i="' + i + '" x="' + (X0 + c * C) + '" y="' + (Y0 + r * C) + '" width="' + C + '" height="' + C + '"' + (opt.editable ? ' tabindex="0" role="button" aria-label="case m' + i + ', vaut ' + (v === null ? '' : VAL[v]) + '"' : '') + '/>');
  }
  (opt.groups || []).forEach(function(g, gi){
    var t = g.term, inset = 5 + (gi % 4) * 4;
    var rp = [], cp = [];
    for (r = 0; r < R; r++) if (matchCode(t, 0, L.rv, GRAY[L.rv][r])) rp.push(r);
    for (c = 0; c < Cn; c++) if (matchCode(t, L.rv, L.cv, GRAY[L.cv][c])) cp.push(c);
    if (!rp.length || !cp.length) return;
    runs(rp, R).forEach(function(rs){
      runs(cp, Cn).forEach(function(cs){
        var x1 = cs.oa ? X0 - 9 : X0 + cs.a * C + inset, x2 = cs.ob ? X0 + Cn * C + 9 : X0 + (cs.b + 1) * C - inset;
        var y1 = rs.oa ? Y0 - 9 : Y0 + rs.a * C + inset, y2 = rs.ob ? Y0 + R * C + 9 : Y0 + (rs.b + 1) * C - inset;
        s.push('<rect class="kg k' + (g.color % 6) + (g.bad ? ' bad' : '') + '" x="' + x1 + '" y="' + y1 + '" width="' + (x2 - x1) + '" height="' + (y2 - y1) + '" rx="15"/>');
      });
    });
  });
  for (r = 0; r < R; r++) for (c = 0; c < Cn; c++){
    var ii = cellAt(n, r, c), vv = f ? f[ii] : null, cx = X0 + c * C + C / 2, cy = Y0 + r * C + C / 2;
    if (opt.idx) s.push('<text class="kidx' + (vv === null ? ' big' : '') + '" x="' + (vv === null ? cx : X0 + c * C + 5) + '" y="' + (vv === null ? cy + 6 : Y0 + r * C + 13) + '"' + (vv === null ? ' text-anchor="middle"' : '') + '>' + (vv === null ? 'm' + ii : ii) + '</text>');
    if (vv !== null) s.push('<text class="kval' + (vv === 1 ? ' v1' : (vv === 2 ? ' vx' : '')) + '" x="' + cx + '" y="' + (cy + 7) + '" text-anchor="middle">' + VAL[vv] + '</text>');
  }
  s.push('</svg>');
  return s.join('');
}
function legendHTML(groups, vars){
  if (!groups.length) return '';
  return '<div class="klegend">' + groups.map(function(g, gi){ return '<span class="kchip"><i class="k' + (g.color % 6) + (g.bad ? ' bad' : '') + '"></i><span>' + termHTML(g.term, vars) + '</span></span>'; }).join('') + '</div>';
}

/* ---------- tableaux statiques ---------- */
each(document.querySelectorAll('.kmap'), function(el){
  var vars = el.getAttribute('data-vars').split(''), n = vars.length;
  var f = el.hasAttribute('data-empty') ? null : fromLists(n, listNum(el.getAttribute('data-on')), listNum(el.getAttribute('data-dc')));
  var groups = [], name = el.getAttribute('data-name') || 'S';
  if (el.hasAttribute('data-sol')){ minimize(f, n).terms.forEach(function(t, i){ groups.push({term:t, color:i}); }); }
  if (el.getAttribute('data-terms')){
    var dashed = listNum(el.getAttribute('data-dashed'));
    el.getAttribute('data-terms').split(';').forEach(function(src, i){ var tt = sopTerms(parseExpr(src), vars); if (tt && tt.length) groups.push({term:tt[0], color:i, bad:dashed.indexOf(i) >= 0}); });
  }
  var h = '<div class="kfig">' + kmapSVG(vars, f, {idx:el.hasAttribute('data-idx'), groups:groups}) + '</div>';
  if (groups.length && !el.hasAttribute('data-nolegend')) h += legendHTML(groups, vars) + (el.hasAttribute('data-sol') ? '<p class="kres">' + name + ' = ' + sopHTML(groups.map(function(g){ return g.term; }), vars) + '</p>' : '');
  el.innerHTML = h;
});

/* ======================================================================
   L'atelier : table de vérité + tableau de Karnaugh + vérification
   ====================================================================== */
function Atelier(root, cfg){
  var vars = cfg.vars.slice(), f = cfg.f.slice(), groups = [], editable = cfg.editable !== false, name = cfg.name || 'S';
  var uid = root.id;
  var top = '';
  if (cfg.sizeSel) top += '<span class="seg" role="group" aria-label="Nombre d\'entrées">' + [2, 3, 4].map(function(k){ return '<button type="button" data-n="' + k + '" aria-pressed="' + (k === vars.length) + '">' + k + ' entrées</button>'; }).join('') + '</span>';
  if (editable) top += '<button type="button" class="btn ghost at-clear">Tout à 0</button>';
  var pre = (cfg.presets || []).map(function(p, i){ return '<button type="button" data-p="' + i + '">' + p.label + '</button>'; }).join('');
  root.innerHTML = (cfg.title ? '<p class="lbl">' + cfg.title + '</p>' : '')
    + (top ? '<div class="row">' + top + '</div>' : '')
    + (pre ? '<div class="presets">' + pre + '</div>' : '')
    + (editable ? '<p class="note at-help">Clique sur une case du tableau ou de la colonne ' + name + ' : 0 devient 1, 1 devient X (case indifférente), X redevient 0.</p>' : '')
    + '<div class="at-grid' + (cfg.noTable ? ' solo' : '') + '"><div class="at-table"' + (cfg.noTable ? ' hidden' : '') + '></div><div class="at-map"></div></div>'
    + '<details class="at-canon"' + (cfg.canonOpen ? ' open' : '') + '><summary>Formes canoniques de cette table</summary><div class="at-canon-b"></div></details>'
    + '<div class="row at-check"><label class="fld" style="flex:1 1 240px">ta simplification de ' + name + '<input id="' + uid + '-in" type="text" autocomplete="off" spellcheck="false" placeholder="par exemple ' + vars[0] + '.' + vars[1] + ' + !' + vars[0] + (vars[2] ? '.' + vars[2] : '') + '"></label><button type="button" class="btn at-go">Vérifier</button><button type="button" class="btn ghost at-sol">Montrer une solution</button></div>'
    + '<div class="at-out" aria-live="polite"></div><div class="at-circ"></div>';
  var tbl = root.querySelector('.at-table'), map = root.querySelector('.at-map'), canon = root.querySelector('.at-canon-b'), out = root.querySelector('.at-out'), circ = root.querySelector('.at-circ'), inp = $(uid + '-in');
  function cycle(i){ if (!editable) return; f[i] = (f[i] + 1) % 3; groups = []; out.innerHTML = ''; circ.innerHTML = ''; render(); }
  function renderTable(){
    var n = vars.length, h = '<div class="tw"><table class="c tight tt at-tt"><tr>' + vars.map(function(v){ return '<th>' + v + '</th>'; }).join('') + '<th class="outc">' + esc(name) + '</th><th class="sub">n°</th></tr>';
    for (var i = 0; i < (1 << n); i++){
      h += '<tr>' + bitsOf(i, n).split('').map(function(b){ return '<td>' + b + '</td>'; }).join('')
        + '<td class="outc"><button type="button" class="kv' + (f[i] === 1 ? ' v1' : (f[i] === 2 ? ' vx' : '')) + '" data-i="' + i + '"' + (editable ? '' : ' disabled') + ' aria-label="ligne ' + i + ', ' + name + ' vaut ' + VAL[f[i]] + '">' + VAL[f[i]] + '</button></td><td class="zero">' + i + '</td></tr>';
    }
    tbl.innerHTML = h + '</table></div>';
    each(tbl.querySelectorAll('.kv'), function(b){ b.addEventListener('click', function(){ cycle(+b.getAttribute('data-i')); }); });
  }
  function renderMap(){
    map.innerHTML = '<div class="kfig">' + kmapSVG(vars, f, {idx:true, groups:groups, editable:editable}) + '</div>' + legendHTML(groups, vars);
    each(map.querySelectorAll('rect.kc'), function(rc){
      rc.addEventListener('click', function(){ cycle(+rc.getAttribute('data-i')); });
      rc.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); var i = +rc.getAttribute('data-i'); cycle(i); var again = map.querySelector('rect.kc[data-i="' + i + '"]'); if (again) again.focus({preventScroll:true}); } });
    });
  }
  function renderCanon(){
    var n = vars.length, on = [], off = [], dc = [];
    f.forEach(function(v, i){ (v === 1 ? on : (v === 0 ? off : dc)).push(i); });
    var mint = on.map(function(i){ return vars.map(function(v, j){ return ((i >> (n - 1 - j)) & 1) ? v : '<span class="ov">' + v + '</span>'; }).join('·'); });
    var maxt = off.map(function(i){ return '(' + vars.map(function(v, j){ return ((i >> (n - 1 - j)) & 1) ? '<span class="ov">' + v + '</span>' : v; }).join(' + ') + ')'; });
    var h = '<p><b>Liste des 1 :</b> ' + name + ' = Σm(' + on.join(', ') + ')' + (dc.length ? ' ; cases indifférentes (X) : ' + dc.join(', ') : '') + '</p>';
    h += '<p><b>Somme de produits canonique</b> (un minterme par ligne à 1) :</p><p class="canon-e">' + name + ' = ' + (mint.length ? mint.join(' + ') : '0') + '</p>';
    h += '<p><b>Produit de sommes canonique</b> (un maxterme par ligne à 0) :</p><p class="canon-e">' + name + ' = ' + (maxt.length ? maxt.join('·') : '1') + '</p>';
    if (dc.length) h += '<p class="note">Les cases X n\'apparaissent dans aucune des deux formes : on a le droit de les prendre ou non.</p>';
    canon.innerHTML = h;
  }
  function render(){ renderTable(); renderMap(); renderCanon(); }
  function check(){
    var ast;
    circ.innerHTML = '';
    try { ast = parseExpr(inp.value); }
    catch (e){ if (!(e instanceof PErr)) throw e; out.innerHTML = '<div class="msg ko">Je n\'ai pas compris : ' + esc(e.msg) + '.</div>'; return; }
    var used = varsOf([{ast:ast}]).filter(function(v){ return vars.indexOf(v) < 0; });
    if (used.length){ out.innerHTML = '<div class="msg ko">Ici, les entrées sont ' + vars.join(', ') + ' : « ' + used.join(', ') + ' » n\'en fait pas partie.</div>'; return; }
    var n = vars.length, g = tableOf(ast, vars), wrong = [];
    for (var i = 0; i < g.length; i++) if (f[i] !== 2 && g[i] !== f[i]) wrong.push(i);
    var terms = sopTerms(ast, vars), msgs = [];
    groups = [];
    var M = minimize(f, n);
    if (terms){
      terms.forEach(function(t, k){
        var cl = termCells(t, n), zeros = cl.filter(function(c){ return f[c] === 0; });
        var grp = {term:t, color:k, bad:zeros.length > 0};
        groups.push(grp);
        var lab = '<b>' + termHTML(t, vars) + '</b>';
        if (zeros.length){ msgs.push(lab + ' couvre une case à 0 (m' + zeros.join(', m') + ') : un groupe ne doit contenir que des 1 et des X.'); return; }
        var big = M.primes.filter(function(p){ return p.cells.length > cl.length && cl.every(function(c){ return p.cells.indexOf(c) >= 0; }); });
        if (big.length){ big.sort(function(p, q){ return q.cells.length - p.cells.length; }); msgs.push(lab + ' peut être agrandi en ' + termHTML(big[0].t, vars) + ' (' + big[0].cells.length + ' cases au lieu de ' + cl.length + ') : moins de lettres pour les mêmes 1.'); }
        var others = {};
        terms.forEach(function(u, kk){ if (kk !== k) termCells(u, n).forEach(function(c){ others[c] = 1; }); });
        var mine = cl.filter(function(c){ return f[c] === 1; });
        if (mine.length && mine.every(function(c){ return others[c]; })) msgs.push(lab + ' est inutile : tous ses 1 sont déjà couverts par les autres groupes.');
        if (!mine.length) msgs.push(lab + ' ne couvre que des X : il ne sert à rien.');
      });
      var cov = {};
      terms.forEach(function(t){ termCells(t, n).forEach(function(c){ cov[c] = 1; }); });
      var miss = []; f.forEach(function(v, i){ if (v === 1 && !cov[i]) miss.push(i); });
      if (miss.length) msgs.unshift('Ces 1 ne sont couverts par aucun groupe : m' + miss.join(', m') + '.');
    }
    var h = '';
    if (wrong.length){
      h += '<div class="msg ko"><p><b>Pas encore :</b> ton expression ne donne pas la bonne valeur sur ' + wrong.length + ' case' + (wrong.length > 1 ? 's' : '') + ', par exemple ' + cellName(wrong[0], vars) + ' : elle vaut ' + g[wrong[0]] + ' au lieu de ' + f[wrong[0]] + '.</p></div>';
    } else if (terms){
      var c1 = costOf(terms), cm = M.cost, minimal = c1[0] === cm[0] && c1[1] === cm[1];
      h += '<div class="msg ' + (minimal && !msgs.length ? 'ok' : 'meh') + '"><p><b>Juste :</b> ton expression donne la bonne valeur sur toutes les cases' + (f.indexOf(2) >= 0 ? ' qui ne sont pas indifférentes' : '') + '. ' + (minimal ? 'Et elle est minimale : ' + costTxt(c1) + ', impossible de faire plus court en somme de produits.' : 'Elle utilise ' + costTxt(c1) + ' ; le minimum est ' + costTxt(cm) + '.') + '</p></div>';
    } else {
      h += '<div class="msg ok"><p><b>Juste :</b> même valeur sur toutes les cases' + (f.indexOf(2) >= 0 ? ' qui ne sont pas indifférentes' : '') + '. Ce n\'est pas une somme de produits, donc je ne peux pas dessiner de groupes. La plus petite somme de produits a ' + costTxt(M.cost) + '.</p></div>';
    }
    if (msgs.length) h += '<ul class="at-msgs">' + msgs.map(function(m){ return '<li>' + m + '</li>'; }).join('') + '</ul>';
    out.innerHTML = h;
    renderMap();
  }
  function solution(){
    var M = minimize(f, vars.length);
    groups = M.terms.map(function(t, i){ return {term:t, color:i}; });
    renderMap();
    out.innerHTML = '<div class="msg info"><p><b>Une solution minimale :</b> ' + name + ' = ' + sopHTML(M.terms, vars) + ' (' + costTxt(M.cost) + ').' + (M.terms.length ? ' Chaque couleur du tableau est un groupe, et chaque groupe donne un terme.' : '') + '</p>' + (M.terms.length && M.cost[1] ? '<p><button type="button" class="linkbtn at-draw">Dessiner le circuit de cette solution</button></p>' : '') + '</div>';
    var d = out.querySelector('.at-draw');
    if (d) d.addEventListener('click', function(){
      var div = document.createElement('div'); circ.innerHTML = ''; circ.appendChild(div);
      Circuit(div, [{name:name, ast:parseExpr(sopSrc(M.terms, vars))}], {noTable:true, init:''});
    });
  }
  root.querySelector('.at-go').addEventListener('click', check);
  root.querySelector('.at-sol').addEventListener('click', solution);
  inp.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); check(); } });
  var clr = root.querySelector('.at-clear');
  if (clr) clr.addEventListener('click', function(){ f = f.map(function(){ return 0; }); groups = []; out.innerHTML = ''; circ.innerHTML = ''; render(); });
  each(root.querySelectorAll('[data-n]'), function(b){
    b.addEventListener('click', function(){
      var k = +b.getAttribute('data-n');
      vars = ['a', 'b', 'c', 'd'].slice(0, k); f = []; for (var i = 0; i < (1 << k); i++) f.push(0);
      each(root.querySelectorAll('[data-n]'), function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      groups = []; out.innerHTML = ''; circ.innerHTML = ''; inp.value = ''; render();
    });
  });
  each(root.querySelectorAll('[data-p]'), function(b){
    b.addEventListener('click', function(){
      var p = cfg.presets[+b.getAttribute('data-p')];
      load(p.vars.split(''), fromLists(p.vars.length, p.on, p.dc || []));
      each(root.querySelectorAll('[data-n]'), function(x){ x.setAttribute('aria-pressed', +x.getAttribute('data-n') === vars.length ? 'true' : 'false'); });
    });
  });
  function load(v, ff, nm){ vars = v.slice(); f = ff.slice(); if (nm) name = nm; groups = []; out.innerHTML = ''; circ.innerHTML = ''; inp.value = ''; var lb = root.querySelector('.at-check .fld'); if (lb && lb.firstChild) lb.firstChild.nodeValue = 'ta simplification de ' + name; render(); }
  render();
  return {load:load};
}
var ATELIER = null;
(function(){
  var root = $('atelier'); if (!root) return;
  ATELIER = Atelier(root, {title:'L\'atelier de Karnaugh', vars:['a', 'b', 'c'], f:fromLists(3, [3, 5, 6, 7], []), sizeSel:true, canonOpen:false, presets:[
    {label:'majorité', vars:'abc', on:[3, 5, 6, 7]},
    {label:'Σm(0, 2, 4, 6)', vars:'abc', on:[0, 2, 4, 6]},
    {label:'les coins', vars:'abcd', on:[0, 2, 8, 10]},
    {label:'Σm(0, 1, 2, 5, 8, 9, 10)', vars:'abcd', on:[0, 1, 2, 5, 8, 9, 10]},
    {label:'consensus', vars:'abc', on:[1, 3, 6, 7]},
    {label:'damier', vars:'abc', on:[1, 2, 4, 7]},
    {label:'avec des X', vars:'abcd', on:[1, 3, 7, 11, 15], dc:[0, 2, 5]},
    {label:'le carré piège', vars:'abcd', on:[1, 5, 6, 7, 11, 12, 13, 15]}
  ]});
})();

/* ======================================================================
   Le vérificateur de calcul
   ====================================================================== */
(function(){
  var root = $('steps'); if (!root) return;
  var ex = ['a.b.c + a.b.c\' + a.b\'.c', 'a.b.(c + c\') + a.b\'.c     # mise en facteur de a·b', 'a.b + a.b\'.c     # c + c\' = 1, puis x·1 = x', 'a.(b + b\'.c)     # mise en facteur de a', 'a.(b + c)     # x + x\'·y = x + y'];
  root.innerHTML = '<p class="lbl">Le vérificateur de calcul</p><p class="note">Une expression par ligne. Tout ce qui suit un # est un commentaire : écris-y la loi utilisée.</p>'
    + '<textarea id="st-in" rows="6" wrap="off" spellcheck="false" autocomplete="off" aria-label="Une étape de calcul par ligne">' + ex.join('\n') + '</textarea>'
    + '<div class="row"><button type="button" class="btn" id="st-go">Vérifier chaque étape</button><button type="button" class="btn ghost" id="st-min">Comparer avec le minimum</button><button type="button" class="btn ghost" id="st-clear">Effacer</button></div><div id="st-out" aria-live="polite"></div>';
  var ta = $('st-in'), out = $('st-out'), last = null;
  function run(){
    var lines = ta.value.split('\n'), items = [];
    for (var i = 0; i < lines.length; i++){
      var raw = lines[i], hash = raw.indexOf('#'), src = (hash >= 0 ? raw.slice(0, hash) : raw).trim(), com = hash >= 0 ? raw.slice(hash + 1).trim() : '';
      if (!src) continue;
      try { items.push({src:src, com:com, ast:parseExpr(src), line:i + 1}); }
      catch (e){ if (!(e instanceof PErr)) throw e; out.innerHTML = '<div class="msg ko">Ligne ' + (i + 1) + ' : je n\'ai pas compris (' + esc(e.msg) + ').</div>'; last = null; return; }
    }
    if (!items.length){ out.innerHTML = '<div class="msg info">Écris au moins une expression.</div>'; last = null; return; }
    var vars = varsOf(items);
    if (vars.length > 4){ out.innerHTML = '<div class="msg ko">4 entrées au maximum.</div>'; return; }
    var h = '<ol class="st-list">', allOk = true;
    items.forEach(function(it, k){
      it.f = tableOf(it.ast, vars);
      var verdict = '';
      if (k === 0) verdict = '<span class="pill n">départ</span>';
      else {
        var prev = items[k - 1].f, bad = -1;
        for (var r = 0; r < it.f.length; r++) if (it.f[r] !== prev[r]){ bad = r; break; }
        if (bad < 0) verdict = '<span class="pill v">équivalente à la ligne précédente</span>';
        else { allOk = false; verdict = '<span class="pill f">pas équivalente</span> <span class="note">pour ' + vars.map(function(v, j){ return v + ' = ' + ((bad >> (vars.length - 1 - j)) & 1); }).join(', ') + ', elle vaut ' + it.f[bad] + ' alors que la ligne précédente vaut ' + prev[bad] + '.</span>'; }
      }
      h += '<li><span class="st-e">' + disp(it.ast, null) + '</span> <span class="note">(' + countGates([{ast:it.ast}]) + ' porte' + (countGates([{ast:it.ast}]) > 1 ? 's' : '') + ')</span>' + (it.com ? '<span class="st-c">' + esc(it.com) + '</span>' : '') + '<span class="st-v">' + verdict + '</span></li>';
    });
    h += '</ol>';
    var g0 = countGates([{ast:items[0].ast}]), g1 = countGates([{ast:items[items.length - 1].ast}]);
    if (items.length > 1) h += allOk ? '<div class="msg ok">Toutes les étapes sont justes. Tu passes de ' + g0 + ' à ' + g1 + ' portes.</div>' : '<div class="msg ko">Une étape au moins change la fonction : reprends la première ligne marquée « pas équivalente ».</div>';
    out.innerHTML = h;
    last = {vars:vars, f:items[items.length - 1].f};
  }
  $('st-go').addEventListener('click', run);
  $('st-clear').addEventListener('click', function(){ ta.value = ''; out.innerHTML = ''; last = null; ta.focus(); });
  $('st-min').addEventListener('click', function(){
    run(); if (!last) return;
    var M = minimize(last.f, last.vars.length);
    out.insertAdjacentHTML('beforeend', '<div class="msg info"><p>La plus petite somme de produits de cette fonction a ' + costTxt(M.cost) + '.</p><details><summary>Voir une forme minimale</summary><p class="canon-e">' + sopHTML(M.terms, last.vars) + '</p></details><p class="note">Une forme factorisée, comme a·(b + c), peut demander encore moins de portes qu\'une somme de produits.</p></div>');
  });
  run();
})();

/* ======================================================================
   L'afficheur 7 segments
   ====================================================================== */
var SEG = {a:[0, 2, 3, 5, 6, 7, 8, 9], b:[0, 1, 2, 3, 4, 7, 8, 9], c:[0, 1, 3, 4, 5, 6, 7, 8, 9], d:[0, 2, 3, 5, 6, 8, 9], e:[0, 2, 6, 8], f:[0, 4, 5, 6, 8, 9], g:[2, 3, 4, 5, 6, 8, 9]};
var SEGN = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
function segF(s){ var r = []; for (var i = 0; i < 16; i++) r.push(i > 9 ? 2 : (SEG[s].indexOf(i) >= 0 ? 1 : 0)); return r; }
function hseg(x1, x2, y){ return (x1) + ',' + y + ' ' + (x1 + 8) + ',' + (y - 8) + ' ' + (x2 - 8) + ',' + (y - 8) + ' ' + x2 + ',' + y + ' ' + (x2 - 8) + ',' + (y + 8) + ' ' + (x1 + 8) + ',' + (y + 8); }
function vseg(x, y1, y2){ return x + ',' + y1 + ' ' + (x + 8) + ',' + (y1 + 8) + ' ' + (x + 8) + ',' + (y2 - 8) + ' ' + x + ',' + y2 + ' ' + (x - 8) + ',' + (y2 - 8) + ' ' + (x - 8) + ',' + (y1 + 8); }
var SEGP = {a:hseg(22, 98, 16), g:hseg(22, 98, 106), d:hseg(22, 98, 196), f:vseg(14, 24, 98), b:vseg(106, 24, 98), e:vseg(14, 114, 188), c:vseg(106, 114, 188)};
var SEGL = {a:[60, -4, 'middle'], b:[124, 64, 'start'], c:[124, 154, 'start'], d:[60, 222, 'middle'], e:[-4, 154, 'end'], f:[-4, 64, 'end'], g:[60, 100, 'middle']};
function digitSVG(v, sel, names){
  var s = '<svg class="seg7-svg" viewBox="-30 -18 180 252" width="180" height="252" role="img" aria-label="Afficheur 7 segments">';
  SEGN.forEach(function(k){
    var on = v <= 9 && SEG[k].indexOf(v) >= 0;
    s += '<polygon class="sg' + (on ? ' on' : '') + (v > 9 ? ' x' : '') + (sel === k ? ' sel' : '') + '" points="' + SEGP[k] + '"/>';
    if (names) s += '<text class="sgl' + (sel === k ? ' sel' : '') + '" x="' + SEGL[k][0] + '" y="' + (SEGL[k][1] + (k === 'g' ? -14 : 0) + 4) + '" text-anchor="' + SEGL[k][2] + '">' + k + '</text>';
  });
  return s + '</svg>';
}
(function(){
  var root = $('seg7'); if (!root) return;
  var v = 5, sel = 'a';
  root.innerHTML = '<p class="lbl">Le décodeur 7 segments</p><div class="seg7-grid"><div class="seg7-left"><div class="seg7-fig"></div><div class="row" style="justify-content:center" role="group" aria-label="Entrées w x y z"></div><p class="seg7-v" aria-live="polite"></p></div><div class="seg7-right"><div class="tw seg7-t"></div></div></div>'
    + '<div class="row"><span class="note" style="margin:0">Segment étudié :</span><span class="seg" id="seg7-sel" role="group" aria-label="Segment">' + SEGN.map(function(k){ return '<button type="button" data-s="' + k + '" aria-pressed="' + (k === sel) + '">' + k + '</button>'; }).join('') + '</span></div>'
    + '<div class="lab" id="k7"></div>';
  var fig = root.querySelector('.seg7-fig'), bits = root.querySelector('.seg7-left .row'), tv = root.querySelector('.seg7-v'), tt = root.querySelector('.seg7-t');
  ['w', 'x', 'y', 'z'].forEach(function(n, j){ bits.insertAdjacentHTML('beforeend', '<button type="button" class="sbit" data-j="' + j + '" aria-label="entrée ' + n + ' (poids ' + (8 >> j) + ')"><span class="sn">' + n + '</span><span class="sb"></span></button>'); });
  var K = Atelier($('k7'), {title:'', vars:['w', 'x', 'y', 'z'], f:segF(sel), editable:false, name:sel, noTable:true});
  function render(){
    fig.innerHTML = digitSVG(v, sel, true);
    each(bits.querySelectorAll('.sbit'), function(b){ var on = (v >> (3 - +b.getAttribute('data-j'))) & 1; b.querySelector('.sb').textContent = on; b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    tv.innerHTML = '<span class="bits">' + bitsOf(v, 4) + '</span> = ' + v + (v > 9 ? ' : ce n\'est pas un chiffre. En BCD, cette combinaison n\'arrive jamais : pour chaque segment, c\'est une case indifférente (X).' : ' : l\'afficheur montre le chiffre ' + v + '.');
    var h = '<table class="c tight tt seg7-tab"><tr><th>w</th><th>x</th><th>y</th><th>z</th><th class="sub">chiffre</th>' + SEGN.map(function(k){ return '<th class="' + (k === sel ? 'selc' : '') + '">' + k + '</th>'; }).join('') + '</tr>';
    for (var i = 0; i < 16; i++){
      h += '<tr' + (i === v ? ' class="hl"' : '') + '>' + bitsOf(i, 4).split('').map(function(b){ return '<td>' + b + '</td>'; }).join('') + '<td class="zero">' + (i > 9 ? '—' : i) + '</td>'
        + SEGN.map(function(k){ var x = i > 9 ? 'X' : (SEG[k].indexOf(i) >= 0 ? '1' : '0'); return '<td class="' + (x === '1' ? 'one' : (x === 'X' ? 'xx' : 'zero')) + (k === sel ? ' selc' : '') + '">' + x + '</td>'; }).join('') + '</tr>';
    }
    tt.innerHTML = h + '</table>';
  }
  each(bits.querySelectorAll('.sbit'), function(b){ b.addEventListener('click', function(){ v ^= (8 >> +b.getAttribute('data-j')); render(); }); });
  each(root.querySelectorAll('#seg7-sel button'), function(b){
    b.addEventListener('click', function(){
      sel = b.getAttribute('data-s');
      each(root.querySelectorAll('#seg7-sel button'), function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      K.load(['w', 'x', 'y', 'z'], segF(sel), sel); render();
    });
  });
  render();
})();

/* ======================================================================
   Exercices auto-corrigés
   ====================================================================== */
each(document.querySelectorAll('.xck'), function(box){
  var id = box.getAttribute('data-id'), vars, f;
  if (box.getAttribute('data-target')){
    var tast = parseExpr(box.getAttribute('data-target'));
    vars = box.getAttribute('data-vars') ? box.getAttribute('data-vars').split('') : varsOf([{ast:tast}]);
    f = tableOf(tast, vars);
  } else {
    vars = box.getAttribute('data-vars').split('');
    f = fromLists(vars.length, listNum(box.getAttribute('data-on')), listNum(box.getAttribute('data-dc')));
  }
  var name = box.getAttribute('data-name') || 'S';
  box.insertAdjacentHTML('beforeend', '<div class="row"><label class="fld" style="flex:1 1 240px">ta réponse : ' + esc(name) + ' =<input id="' + id + '" type="text" autocomplete="off" spellcheck="false"></label><button type="button" class="btn ghost">Vérifier</button></div><div class="xr" aria-live="polite"></div>');
  var inp = $(id), r = box.querySelector('.xr');
  function check(){
    var mine;
    try { mine = parseExpr(inp.value); }
    catch (e){ if (!(e instanceof PErr)) throw e; r.innerHTML = '<div class="msg ko">Je n\'ai pas compris : ' + esc(e.msg) + '.</div>'; return; }
    var extra = varsOf([{ast:mine}]).filter(function(v){ return vars.indexOf(v) < 0; });
    if (extra.length){ r.innerHTML = '<div class="msg ko">Les entrées de cet exercice sont ' + vars.join(', ') + ' (pas ' + extra.join(', ') + ').</div>'; return; }
    var g = tableOf(mine, vars), bad = -1;
    for (var i = 0; i < g.length; i++) if (f[i] !== 2 && g[i] !== f[i]){ bad = i; break; }
    if (bad >= 0){ r.innerHTML = '<div class="msg ko"><b>Pas encore.</b> Pour ' + vars.map(function(v, j){ return v + ' = ' + ((bad >> (vars.length - 1 - j)) & 1); }).join(', ') + ', ton expression donne ' + g[bad] + ' alors qu\'il faut ' + f[bad] + '.</div>'; return; }
    var M = minimize(f, vars.length), terms = sopTerms(mine, vars), msg = '<b>Juste :</b> ton expression a la bonne table de vérité' + (f.indexOf(2) >= 0 ? ' (sur les cases qui ne sont pas indifférentes)' : '') + '.', cls = 'ok';
    if (box.hasAttribute('data-canon')){
      if (!terms || terms.some(function(t){ return nLits(t) < vars.length; })){ msg += ' Mais ce n\'est pas la forme canonique : chaque terme doit contenir toutes les lettres, une seule fois.'; cls = 'meh'; }
      else msg += ' C\'est bien la forme canonique.';
    } else if (box.hasAttribute('data-min')){
      if (terms){
        var c1 = costOf(terms);
        if (c1[0] === M.cost[0] && c1[1] === M.cost[1]) msg += ' Et elle est minimale (' + costTxt(c1) + ').';
        else { msg += ' Tu peux encore simplifier : ' + costTxt(c1) + ', alors que le minimum est ' + costTxt(M.cost) + '.'; cls = 'meh'; }
      } else {
        var gm = countGates([{ast:mine}]), gs = countGates([{ast:parseExpr(sopSrc(M.terms, vars))}]);
        msg += ' Ta forme n\'est pas une somme de produits. Elle utilise ' + gm + ' porte' + (gm > 1 ? 's' : '') + ' ; la plus petite somme de produits en utilise ' + gs + '.';
        if (gm > gs) cls = 'meh';
      }
    }
    if (box.hasAttribute('data-show') && cls === 'ok') msg += ' Forme minimale de référence : ' + esc(name) + ' = ' + sopHTML(M.terms, vars) + '.';
    r.innerHTML = '<div class="msg ' + cls + '">' + msg + '</div>';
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
window.__k = {minimize:minimize, fromLists:fromLists, sopSrc:sopSrc, primeImps:primeImps};
})();
