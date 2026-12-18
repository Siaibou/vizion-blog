{
'use strict';
const $ = id => document.getElementById(id);
const each = (l, f) => Array.prototype.forEach.call(l, f);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const DIG = '0123456789ABCDEF';
const NB = ' ';
const pad = (s, n) => { while (s.length < n) s = '0' + s; return s; };
const bitsOf = (i, n) => pad(i.toString(2), n);
const nb = v => { const s = String(Math.abs(v)); let o = ''; for (let i = 0; i < s.length; i++){ if (i > 0 && (s.length - i) % 3 === 0 && s.length > 4) o += NB; o += s.charAt(i); } return (v < 0 ? '−' : '') + o; };
const store = {
  get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch (e){ return null; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (e){} }
};

/* ---------------- onglets ---------------- */
const PANELS = ['sujet-a', 'corrige-a', 'sujet-b', 'corrige-b', 'sujet-c', 'corrige-c', 'sujet-d', 'corrige-d'];
const DUR = {'sujet-a':7200, 'sujet-b':7200, 'sujet-c':5400, 'sujet-d':5400};
let current = 'sujet-a', miniUpdate = () => {}, onSujet = () => {};
function show(id){
  current = id;
  PANELS.forEach(p => {
    const el = $('p-' + p), on = p === id;
    el.hidden = !on; el.classList.toggle('on', on);
    const t = $('t-' + p); t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
  });
  document.querySelector('.chrono').style.visibility = id.indexOf('sujet') === 0 ? 'visible' : 'hidden';
  onSujet(id);
  miniUpdate();
}
function route(){ const h = location.hash.slice(1); show(PANELS.indexOf(h) >= 0 ? h : 'sujet-a'); }
each(document.querySelectorAll('.tabs [role=tab]'), (b, i, list) => {
  b.addEventListener('click', () => {
    const id = b.getAttribute('data-p');
    if (location.hash.slice(1) !== id) location.hash = id;
    show(id);
    const bar = document.querySelector('.bar2'); if (bar.getBoundingClientRect().top < 0) bar.scrollIntoView();
  });
  b.addEventListener('keydown', e => {
    const tabs = document.querySelectorAll('.tabs [role=tab]'), k = Array.prototype.indexOf.call(tabs, b);
    let j = -1;
    if (e.key === 'ArrowRight') j = (k + 1) % tabs.length; else if (e.key === 'ArrowLeft') j = (k + tabs.length - 1) % tabs.length;
    if (j >= 0){ e.preventDefault(); tabs[j].focus(); tabs[j].click(); }
  });
});
window.addEventListener('hashchange', route);
route();

/* ---------------- chronomètre ---------------- */
{
  let T = 7200; const out = $('ch-t'), go = $('ch-go'), rz = $('ch-rz'), mini = $('ch-mini');
  let bandSeen = true;
  let st = store.get('devoir-blanc-chrono') || {left:T, run:false, at:0, T:T}, timer = null;
  if (!st.T) st.T = 7200;
  T = st.T;
  const hm = x => x === 7200 ? '2 h' : '1 h 30';
  const left = () => Math.max(0, st.run ? st.left - (Date.now() - st.at) / 1000 : st.left);
  const fmt = s => { s = Math.ceil(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h + ':' + pad(String(m), 2) + ':' + pad(String(x), 2); };
  function paint(){
    const l = left();
    out.textContent = l > 0 ? fmt(l) : 'Terminé';
    out.classList.toggle('over', l <= 0);
    mini.textContent = out.textContent; mini.classList.toggle('over', l <= 0);
    miniUpdate();
    go.textContent = st.run ? 'Pause' : (st.left < T && st.left > 0 ? 'Reprendre' : 'Démarrer');
    rz.textContent = 'Remettre à ' + hm(DUR[current] || T);
    if (l <= 0 && st.run){ st = {left:0, run:false, at:0, T:T}; store.set('devoir-blanc-chrono', st); stop(); paint(); }
  }
  function stop(){ if (timer){ clearInterval(timer); timer = null; } }
  function start(){ stop(); timer = setInterval(paint, 500); }
  go.addEventListener('click', () => {
    if (st.run){ st = {left:left(), run:false, at:0, T:T}; stop(); }
    else { if (left() <= 0) st.left = T; st = {left:st.left, run:true, at:Date.now(), T:T}; start(); }
    store.set('devoir-blanc-chrono', st); paint();
  });
  rz.addEventListener('click', () => { stop(); T = DUR[current] || T; st = {left:T, run:false, at:0, T:T}; store.set('devoir-blanc-chrono', st); paint(); });
  onSujet = id => { const d = DUR[id]; if (!d || d === T || st.run || st.left !== T) return; T = d; st = {left:T, run:false, at:0, T:T}; store.set('devoir-blanc-chrono', st); paint(); };
  onSujet(current);
  miniUpdate = () => { mini.hidden = bandSeen || current.indexOf('sujet') !== 0 || !(st.run || st.left < T); };
  mini.addEventListener('click', () => { const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; document.querySelector('.bar2').scrollIntoView({behavior:calm ? 'auto' : 'smooth'}); });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { bandSeen = es[es.length - 1].isIntersecting; miniUpdate(); }).observe(document.querySelector('.chrono'));
  if (st.run) start();
  paint();
}

/* ---------------- expressions booléennes ---------------- */
function PErr(msg){ this.msg = msg; }
const WORDS = [['xnor', 'FN'], ['nand', 'FN'], ['nor', 'FN'], ['xor', 'XOR']];
const VARS = 'abcdwxyz';
function tokenize(s){
  const t = []; let i = 0;
  while (i < s.length){
    const c = s.charAt(i);
    if (/\s/.test(c)){ i++; continue; }
    const low = s.slice(i).toLowerCase(); let hit = null;
    for (const w of WORDS) if (low.indexOf(w[0]) === 0 && !/[a-z]/.test(low.charAt(w[0].length))){ hit = w; break; }
    if (hit){ t.push({t:hit[1], v:hit[0]}); i += hit[0].length; continue; }
    if (VARS.indexOf(c) >= 0){ t.push({t:'VAR', v:c}); i++; continue; }
    if ('!'.indexOf(c) >= 0){ t.push({t:'NOT'}); i++; continue; }
    if ('.·'.indexOf(c) >= 0){ t.push({t:'AND'}); i++; continue; }
    if (c === '+'){ t.push({t:'OR'}); i++; continue; }
    if (c === '^'){ t.push({t:'XOR'}); i++; continue; }
    if ('(),'.indexOf(c) >= 0){ t.push({t:c}); i++; continue; }
    if (c === '0' || c === '1'){ t.push({t:'CONST', v:+c}); i++; continue; }
    throw new PErr('symbole inconnu ' + c);
  }
  return t;
}
function parseExpr(s){
  const T = tokenize(s); let k = 0;
  const at = x => k < T.length && T[k].t === x;
  const startsUnary = () => k < T.length && ['VAR', 'CONST', '(', 'NOT', 'FN'].indexOf(T[k].t) >= 0;
  function chain(op, sub, test){ const first = sub(), args = [first]; while (test()){ if (at(op)) k++; args.push(sub()); } return args.length === 1 ? first : {t:op.toLowerCase(), args}; }
  const pOr = () => chain('OR', pXor, () => at('OR'));
  const pXor = () => chain('XOR', pAnd, () => at('XOR'));
  const pAnd = () => chain('AND', pUnary, () => at('AND') || startsUnary());
  function pUnary(){ if (at('NOT')){ k++; return {t:'not', args:[pUnary()]}; } return pAtom(); }
  function pAtom(){
    const tk = T[k];
    if (!tk) throw new PErr('fin inattendue');
    if (tk.t === 'VAR'){ k++; return {t:'var', n:tk.v}; }
    if (tk.t === 'CONST'){ k++; return {t:'const', v:tk.v}; }
    if (tk.t === '('){ k++; const e = pOr(); if (!at(')')) throw new PErr('parenthèse'); k++; return e; }
    if (tk.t === 'FN'){ k++; if (!at('(')) throw new PErr('fonction'); k++; const args = [pOr()]; while (at(',')){ k++; args.push(pOr()); } if (!at(')')) throw new PErr('parenthèse'); k++; return {t:tk.v, args}; }
    throw new PErr('symbole inattendu');
  }
  const root = pOr();
  if (k < T.length) throw new PErr('symbole en trop');
  return root;
}
function parseOut(src){
  const m = src.match(/^\s*([A-Za-z][A-Za-z0-9]*)\s*=\s*(.*)$/);
  return {name:m ? m[1] : '', ast:parseExpr(m ? m[2] : src)};
}
const isLeaf = n => n.t === 'var' || n.t === 'const';
function evalN(n, env){
  if (n.t === 'var') return env[n.n] ? 1 : 0;
  if (n.t === 'const') return n.v;
  if (n.t === 'not') return evalN(n.args[0], env) ? 0 : 1;
  const v = n.args.map(x => evalN(x, env)), all = v.every(x => x), any = v.some(x => x), odd = v.reduce((s, x) => s ^ x, 0);
  return {and:all ? 1 : 0, or:any ? 1 : 0, xor:odd, nand:all ? 0 : 1, nor:any ? 0 : 1, xnor:odd ? 0 : 1}[n.t];
}
function varsOf(list){
  const acc = [];
  (function walk(n){ if (n.t === 'var'){ if (acc.indexOf(n.n) < 0) acc.push(n.n); } else if (n.args) n.args.forEach(walk); })({args:list.map(o => o.ast)});
  return acc.sort((p, q) => VARS.indexOf(p) - VARS.indexOf(q));
}
const PREC = {or:1, xor:2, and:3};
function disp(n, parent){
  if (n.t === 'var') return n.n;
  if (n.t === 'const') return String(n.v);
  if (n.t === 'not') return '<span class="ov">' + disp(n.args[0], null) + '</span>';
  if (n.t === 'nand' || n.t === 'nor' || n.t === 'xnor'){
    const inner = n.t === 'nand' ? 'and' : (n.t === 'nor' ? 'or' : 'xor');
    return '<span class="ov">' + n.args.map(x => disp(x, inner)).join(inner === 'and' ? '·' : (inner === 'or' ? ' + ' : ' ⊕ ')) + '</span>';
  }
  const s = n.args.map(x => disp(x, n.t)).join(n.t === 'and' ? '·' : (n.t === 'or' ? ' + ' : ' ⊕ '));
  return (parent && PREC[parent] && PREC[n.t] < PREC[parent]) || (parent && parent !== n.t && PREC[parent] === PREC[n.t]) ? '(' + s + ')' : s;
}

/* ---------------- logigrammes ---------------- */
const ROW = 30, PIN = 20, COLW = 104, GW = 46, BUB = 8;
const INV = {not:1, nand:1, nor:1, xnor:1};
const f1 = x => Math.round(x * 10) / 10;
const bodyH = n => n.t === 'not' ? 26 : Math.max(36, (n.args.length - 1) * PIN + 20);
function backX(n, gx, py, top, h){
  if (n.t === 'not' || n.t === 'and' || n.t === 'nand') return gx;
  const t = (py - top) / h, Wo = GW - (INV[n.t] ? BUB : 0) - ((n.t === 'xor' || n.t === 'xnor') ? 7 : 0);
  return gx + 0.5 * Wo * t * (1 - t);
}
function shape(n, gx, top, h){
  const b = INV[n.t] ? BUB : 0, y2 = top + h, cy = top + h / 2; let s = '';
  if (n.t === 'not'){
    s += '<path class="gate" d="M' + gx + ',' + top + ' L' + (gx + 30) + ',' + cy + ' L' + gx + ',' + y2 + ' Z"/><circle class="gate" cx="' + (gx + 34) + '" cy="' + cy + '" r="4"/>';
    return {s, out:gx + 38};
  }
  const Wb = GW - b;
  if (n.t === 'and' || n.t === 'nand'){
    const r = Math.min(h / 2, Wb * 0.55), flat = Wb - r;
    s += '<path class="gate" d="M' + gx + ',' + top + ' H' + f1(gx + flat) + ' A' + f1(r) + ',' + f1(h / 2) + ' 0 0 1 ' + f1(gx + flat) + ',' + y2 + ' H' + gx + ' Z"/>';
  } else {
    const off = (n.t === 'xor' || n.t === 'xnor') ? 7 : 0, x0 = gx + off, Wo = Wb - off;
    s += '<path class="gate" d="M' + x0 + ',' + top + ' Q' + f1(x0 + 0.25 * Wo) + ',' + cy + ' ' + x0 + ',' + y2 + ' Q' + f1(x0 + 0.62 * Wo) + ',' + y2 + ' ' + f1(x0 + Wo) + ',' + cy + ' Q' + f1(x0 + 0.62 * Wo) + ',' + top + ' ' + x0 + ',' + top + ' Z"/>';
    if (off) s += '<path class="gate-l" d="M' + gx + ',' + top + ' Q' + f1(gx + 0.25 * Wo) + ',' + cy + ' ' + gx + ',' + y2 + '"/>';
  }
  if (b) s += '<circle class="gate" cx="' + (gx + Wb + 4) + '" cy="' + cy + '" r="4"/>';
  return {s, out:gx + GW};
}
function drawCirc(outputs, env, stat){
  const vars = varsOf(outputs), railX = {};
  vars.forEach((v, j) => { railX[v] = 24 + j * 34; });
  const x0 = 24 + vars.length * 34 + 8;
  const height = n => isLeaf(n) ? 0 : 1 + Math.max.apply(null, n.args.map(height));
  let H = 0; outputs.forEach(o => { H = Math.max(H, height(o.ast)); });
  const gateX = col => x0 + (col - 1) * COLW + 46, xOut = x0 + H * COLW + 46;
  let slot = 0; const nodes = [], seen = {};
  const keyOf = n => n.t === 'var' ? n.n : (n.t === 'const' ? String(n.v) : n.t + '(' + n.args.map(keyOf).join(',') + ')');
  const real = c => c._alias || c;
  function place(n){
    if (isLeaf(n)){ n._y = slot * ROW; slot++; return; }
    const key = keyOf(n);
    if (seen[key]){ n._alias = seen[key]; return; }
    seen[key] = n;
    n.args.forEach(place);
    n._y = n.args.reduce((a, c) => a + real(c)._y, 0) / n.args.length; n._h = height(n); nodes.push(n);
  }
  outputs.forEach((o, oi) => { if (oi) slot += 0.6; place(o.ast); });
  const maxY = (slot - 1) * ROW, nameW = Math.max.apply(null, outputs.map(o => o.name.length)) * 11 + (stat ? 30 : 48);
  const W = xOut + 26 + nameW, top = stat ? -54 : -74, Hh = maxY + 30 - top;
  const wc = v => stat ? 'w wn' : (v ? 'w w1' : 'w w0');
  const parts = [], dots = [], railBottom = {}, gates = [];
  vars.forEach(v => { railBottom[v] = -26; });
  function srcOf(c){
    if (c.t === 'var'){ dots.push('<circle class="jn' + (stat ? '' : (env[c.n] ? ' on' : ' off')) + '" cx="' + railX[c.n] + '" cy="' + f1(c._y) + '" r="3.6"/>'); railBottom[c.n] = Math.max(railBottom[c.n], c._y); return {x:railX[c.n], y:c._y}; }
    if (c.t === 'const'){ parts.push('<text class="pv" x="' + (x0 - 6) + '" y="' + (c._y + 4) + '" text-anchor="end">' + c.v + '</text>'); return {x:x0 - 2, y:c._y}; }
    c = real(c);
    return {x:c._out, y:c._y, node:c};
  }
  const fan = new Map();
  nodes.sort((a, b) => a._h - b._h);
  nodes.forEach(n => {
    const gx = gateX(n._h), h = bodyH(n), topY = n._y - h / 2, k = n.args.length, sh = shape(n, gx, topY, h);
    n._out = sh.out; gates.push(sh.s);
    n.args.slice().sort((p, q) => real(p)._y - real(q)._y).forEach((c, j) => {
      const py = k === 1 ? n._y : n._y + (j - (k - 1) / 2) * PIN, src = srcOf(c), cv = stat ? 0 : evalN(c, env);
      const bend = gx - 12 - 8 * (src.y < py ? (k - 1 - j) : j), px = backX(n, gx, py, topY, h), straight = Math.abs(src.y - py) < 0.5;
      const d = straight ? 'M' + f1(src.x) + ',' + f1(src.y) + ' H' + f1(px) : 'M' + f1(src.x) + ',' + f1(src.y) + ' H' + f1(bend) + ' V' + f1(py) + ' H' + f1(px);
      parts.push('<path class="' + wc(cv) + '" d="' + d + '"/>');
      if (src.node){ if (!fan.has(src.node)) fan.set(src.node, []); fan.get(src.node).push({straight, bend, v:cv}); }
    });
  });
  fan.forEach((ws, node) => {
    if (ws.length < 2) return;
    const bends = ws.filter(w => !w.straight).map(w => w.bend), anyStraight = ws.some(w => w.straight), mx = Math.max.apply(null, bends);
    bends.filter((b, i) => bends.indexOf(b) === i).forEach(b => {
      if (b === mx && !anyStraight && bends.filter(x => x === b).length < 2) return;
      dots.push('<circle class="jn' + (stat ? '' : (ws[0].v ? ' on' : ' off')) + '" cx="' + f1(b) + '" cy="' + f1(node._y) + '" r="3.6"/>');
    });
  });
  outputs.forEach(o => {
    const n = real(o.ast), src = srcOf(n), v = stat ? 0 : evalN(n, env);
    if (stat){
      parts.push('<path class="w wn" d="M' + f1(src.x) + ',' + f1(src.y) + ' H' + (xOut + 12) + '"/><circle class="pe" cx="' + (xOut + 17) + '" cy="' + f1(n._y) + '" r="5"/><text class="pn" x="' + (xOut + 28) + '" y="' + f1(n._y + 6) + '">' + esc(o.name) + '</text>');
    } else {
      parts.push('<path class="' + wc(v) + '" d="M' + f1(src.x) + ',' + f1(src.y) + ' H' + (xOut + 10) + '"/><circle class="opin ' + (v ? 'on' : 'off') + '" cx="' + (xOut + 22) + '" cy="' + f1(n._y) + '" r="12"/><text class="pv" x="' + (xOut + 22) + '" y="' + f1(n._y + 5) + '" text-anchor="middle">' + v + '</text><text class="pn" x="' + (xOut + 40) + '" y="' + f1(n._y + 6) + '">' + esc(o.name) + '</text>');
    }
  });
  const rails = [];
  vars.forEach(v => {
    const x = railX[v], val = env[v] ? 1 : 0;
    rails.push('<path class="' + wc(val) + '" d="M' + x + ',-26 V' + f1(railBottom[v]) + '"/>');
    if (stat) rails.push('<circle class="pe" cx="' + x + '" cy="-26" r="5"/><text class="pn" x="' + x + '" y="-36" text-anchor="middle">' + v + '</text>');
    else rails.push('<g class="ipin" data-v="' + v + '" tabindex="0" role="button" aria-label="entrée ' + v + ', vaut ' + val + '"><rect class="ibox ' + (val ? 'on' : 'off') + '" x="' + (x - 12) + '" y="-50" width="24" height="24" rx="3"/><text class="pv" x="' + x + '" y="-33" text-anchor="middle">' + val + '</text></g><text class="pn" x="' + x + '" y="-56" text-anchor="middle">' + v + '</text>');
  });
  return '<svg viewBox="0 ' + top + ' ' + W + ' ' + Hh + '" width="' + W + '" height="' + Hh + '" style="min-width:' + Math.min(W, 340) + 'px" role="img" aria-label="Logigramme de ' + esc(outputs.map(o => o.name).join(', ')) + '">' + rails.join('') + parts.join('') + dots.join('') + gates.join('') + '</svg>';
}
each(document.querySelectorAll('.circ[data-expr]'), el => {
  const outs = el.getAttribute('data-expr').split(';').map(parseOut), stat = el.hasAttribute('data-static');
  const vars = varsOf(outs), env = {};
  vars.forEach((v, i) => { env[v] = (el.getAttribute('data-init') || '').charAt(i) === '1' ? 1 : 0; });
  function render(){
    el.innerHTML = drawCirc(outs, env, stat) + (stat ? '' : '<p class="hint">Clique sur les carrés d\'entrée pour changer leur valeur.</p>');
    if (stat) return;
    each(el.querySelectorAll('.ipin'), g => {
      const tog = () => { const v = g.getAttribute('data-v'); env[v] = env[v] ? 0 : 1; render(); const a = el.querySelector('.ipin[data-v="' + v + '"]'); if (a) a.focus({preventScroll:true}); };
      g.addEventListener('click', tog);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tog(); } });
    });
  }
  render();
});

/* ---------------- tables de vérité ---------------- */
const cell = v => v === 2 ? '<td class="xx">X</td>' : '<td class="' + (v ? 'one' : 'zero') + '">' + v + '</td>';
const cellO = v => v === 2 ? '<td class="o xx">X</td>' : '<td class="o ' + (v ? 'one' : 'zero') + '">' + v + '</td>';
const SEG = {a:[0, 2, 3, 5, 6, 7, 8, 9], b:[0, 1, 2, 3, 4, 7, 8, 9], c:[0, 1, 3, 4, 5, 6, 7, 8, 9], d:[0, 2, 3, 5, 6, 8, 9], e:[0, 2, 6, 8], f:[0, 4, 5, 6, 8, 9], g:[2, 3, 4, 5, 6, 8, 9]};
each(document.querySelectorAll('.tt'), el => {
  if (!el.hasAttribute('data-vars') && !el.hasAttribute('data-seg7') && !el.hasAttribute('data-cmp')) return;
  const blank = el.hasAttribute('data-blank');
  let h = '';
  if (el.hasAttribute('data-seg7')){
    const segs = el.getAttribute('data-seg7').split(',');
    h += '<tr><th>w</th><th>x</th><th>y</th><th>z</th><th>chiffre</th>' + segs.map(s => '<th class="o">' + s + '</th>').join('') + '</tr>';
    for (let i = 0; i < 16; i++){
      h += '<tr>' + bitsOf(i, 4).split('').map(b => '<td>' + b + '</td>').join('') + '<td class="zero">' + (i > 9 ? '—' : i) + '</td>';
      h += segs.map(s => blank ? '<td class="o blank"></td>' : cellO(i > 9 ? 2 : (SEG[s].indexOf(i) >= 0 ? 1 : 0))).join('') + '</tr>';
    }
  } else if (el.hasAttribute('data-cmp')){
    h += '<tr><th>a</th><th>b</th><th>c</th><th>d</th><th>A</th><th>B</th><th class="o">E</th><th class="o">G</th></tr>';
    for (let i = 0; i < 16; i++){
      const A = i >> 2, B = i & 3;
      h += '<tr>' + bitsOf(i, 4).split('').map(b => '<td>' + b + '</td>').join('') + '<td class="zero">' + A + '</td><td class="zero">' + B + '</td>';
      h += blank ? '<td class="o blank"></td><td class="o blank"></td>' : cellO(A === B ? 1 : 0) + cellO(A > B ? 1 : 0);
      h += '</tr>';
    }
  } else {
    const vars = el.getAttribute('data-vars').split(''), n = vars.length;
    const cols = blank ? [] : el.getAttribute('data-exprs').split(';').map(s => { s = s.trim(); const o = s.charAt(0) === '*'; const p = parseOut(o ? s.slice(1) : s); return {o, name:p.name, ast:p.ast}; });
    const k = blank ? +el.getAttribute('data-blank') : 0;
    h += '<tr>' + vars.map(v => '<th>' + v + '</th>').join('');
    cols.forEach(c => { h += '<th' + (c.o ? ' class="o"' : '') + '>' + (c.name ? esc(c.name) : disp(c.ast, null)) + '</th>'; });
    for (let j = 0; j < k; j++) h += '<th class="blank"></th>';
    h += '</tr>';
    for (let r = 0; r < (1 << n); r++){
      const env = {}; vars.forEach((v, j) => { env[v] = (r >> (n - 1 - j)) & 1; });
      h += '<tr>' + vars.map(v => '<td>' + env[v] + '</td>').join('') + cols.map(c => (c.o ? cellO : cell)(evalN(c.ast, env))).join('');
      for (let j = 0; j < k; j++) h += '<td class="blank"></td>';
      h += '</tr>';
    }
  }
  if (el.tagName === 'TABLE') el.innerHTML = h; else el.innerHTML = '<div class="tw"><table class="tt">' + h + '</table></div>';
});

/* ---------------- tableaux de Karnaugh (ab en colonne, cd en ligne) ---------------- */
const GRAY = {1:[0, 1], 2:[0, 1, 3, 2]};
function parseTerm(src, vars){
  const t = vars.map(() => -1);
  src.trim().split('.').forEach(l => { l = l.trim(); const neg = l.charAt(0) === '!', v = neg ? l.slice(1) : l, j = vars.indexOf(v); if (j < 0) throw new PErr('lettre ' + v); t[j] = neg ? 0 : 1; });
  return t;
}
const termHTML = (t, vars) => { const p = []; t.forEach((x, j) => { if (x === 1) p.push(vars[j]); else if (x === 0) p.push('<span class="ov">' + vars[j] + '</span>'); }); return p.length ? p.join('·') : '1'; };
const listNum = s => (s || '').split(/[\s,]+/).filter(x => x !== '').map(Number);
function runs(pos, len){
  if (pos.length === len) return [{a:0, b:len - 1}];
  const segs = []; let s = pos[0], p = pos[0];
  for (let i = 1; i < pos.length; i++){ if (pos[i] === p + 1) p = pos[i]; else { segs.push({a:s, b:p}); s = p = pos[i]; } }
  segs.push({a:s, b:p});
  if (segs.length === 2 && segs[0].a === 0 && segs[1].b === len - 1){ segs[0].oa = true; segs[1].ob = true; }
  return segs;
}
function matchCode(t, from, count, code){ for (let j = 0; j < count; j++){ const bit = (code >> (count - 1 - j)) & 1, x = t[from + j]; if (x !== -1 && x !== bit) return false; } return true; }
function kmapSVG(vars, f, opt){
  const n = vars.length, cv = n >= 3 ? 2 : 1, rv = n - cv, Cn = 1 << cv, R = 1 << rv, C = 46, X0 = 72, Y0 = 64;
  const W = X0 + Cn * C + 16, H = Y0 + R * C + 16, s = [];
  const idx = (r, c) => (GRAY[cv][c] << rv) | GRAY[rv][r];
  s.push('<svg class="km" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Tableau de Karnaugh, ' + vars.slice(0, cv).join('') + ' en colonne, ' + vars.slice(cv).join('') + ' en ligne">');
  s.push('<line class="kd" x1="' + (X0 - 46) + '" y1="' + (Y0 - 46) + '" x2="' + X0 + '" y2="' + Y0 + '"/>');
  s.push('<text class="kv" x="' + (X0 - 4) + '" y="' + (Y0 - 34) + '" text-anchor="end">' + vars.slice(0, cv).join('') + '</text>');
  s.push('<text class="kv" x="' + (X0 - 40) + '" y="' + (Y0 - 4) + '">' + vars.slice(cv).join('') + '</text>');
  for (let c = 0; c < Cn; c++) s.push('<text class="kh" x="' + (X0 + c * C + C / 2) + '" y="' + (Y0 - 12) + '" text-anchor="middle">' + bitsOf(GRAY[cv][c], cv) + '</text>');
  for (let r = 0; r < R; r++) s.push('<text class="kh" x="' + (X0 - 12) + '" y="' + (Y0 + r * C + C / 2 + 5) + '" text-anchor="end">' + bitsOf(GRAY[rv][r], rv) + '</text>');
  for (let r = 0; r < R; r++) for (let c = 0; c < Cn; c++) s.push('<rect class="kc" x="' + (X0 + c * C) + '" y="' + (Y0 + r * C) + '" width="' + C + '" height="' + C + '"/>');
  (opt.groups || []).forEach((g, gi) => {
    const inset = 4 + (gi % 4) * 3, rp = [], cp = [];
    for (let r = 0; r < R; r++) if (matchCode(g.t, cv, rv, GRAY[rv][r])) rp.push(r);
    for (let c = 0; c < Cn; c++) if (matchCode(g.t, 0, cv, GRAY[cv][c])) cp.push(c);
    runs(rp, R).forEach(rs => runs(cp, Cn).forEach(cs => {
      const x1 = cs.oa ? X0 - 8 : X0 + cs.a * C + inset, x2 = cs.ob ? X0 + Cn * C + 8 : X0 + (cs.b + 1) * C - inset;
      const y1 = rs.oa ? Y0 - 8 : Y0 + rs.a * C + inset, y2 = rs.ob ? Y0 + R * C + 8 : Y0 + (rs.b + 1) * C - inset;
      s.push('<rect class="kg k' + (gi % 4) + (g.bad ? ' bad' : '') + '" x="' + x1 + '" y="' + y1 + '" width="' + (x2 - x1) + '" height="' + (y2 - y1) + '" rx="13"/>');
    }));
  });
  for (let r = 0; r < R; r++) for (let c = 0; c < Cn; c++){
    const i = idx(r, c), cx = X0 + c * C + C / 2, cy = Y0 + r * C + C / 2;
    if (opt.idx) s.push('<text class="ki" x="' + (X0 + c * C + 4) + '" y="' + (Y0 + r * C + 11) + '">' + i + '</text>');
    if (f){ const v = f[i]; s.push('<text class="kx' + (v === 1 ? ' v1' : (v === 2 ? ' vx' : '')) + '" x="' + cx + '" y="' + (cy + 7) + '" text-anchor="middle">' + (v === 2 ? 'X' : v) + '</text>'); }
  }
  s.push('</svg>');
  return s.join('');
}
each(document.querySelectorAll('.km'), el => {
  if (el.tagName.toLowerCase() === 'svg') return;
  const vars = el.getAttribute('data-vars').split(''), n = vars.length;
  let f = null, groups = [];
  if (!el.hasAttribute('data-blank')){
    const on = listNum(el.getAttribute('data-on')), x = listNum(el.getAttribute('data-x'));
    f = []; for (let i = 0; i < (1 << n); i++) f.push(on.indexOf(i) >= 0 ? 1 : (x.indexOf(i) >= 0 ? 2 : 0));
    const dashed = listNum(el.getAttribute('data-dashed'));
    groups = (el.getAttribute('data-terms') || '').split(';').filter(s => s.trim()).map((src, i) => ({t:parseTerm(src, vars), bad:dashed.indexOf(i) >= 0}));
    /* contrôle : chaque groupe plein ne contient que des 1 et des X, et les groupes pleins couvrent tous les 1 */
    const cov = {}, check = groups.length > 0;
    groups.forEach(g => { for (let i = 0; i < (1 << n); i++){ let ok = true; for (let j = 0; j < n; j++){ const b = (i >> (n - 1 - j)) & 1; if (g.t[j] !== -1 && g.t[j] !== b) ok = false; } if (ok){ if (f[i] === 0) console.error('groupe sur un 0', el.getAttribute('data-terms')); if (!g.bad) cov[i] = 1; } } });
    if (check) f.forEach((v, i) => { if (v === 1 && !cov[i]) console.error('1 non couvert m' + i, el.getAttribute('data-terms')); });
  }
  let h = kmapSVG(vars, f, {idx:el.hasAttribute('data-idx'), groups});
  if (groups.length){
    h += '<div class="kleg">' + groups.map((g, i) => '<span><i class="k' + (i % 4) + (g.bad ? ' bad' : '') + '"></i>' + termHTML(g.t, vars) + (g.bad ? ' (inutile)' : '') + '</span>').join('') + '</div>';
    h += '<p class="kres">' + esc(el.getAttribute('data-name') || 'S') + ' = ' + groups.filter(g => !g.bad).map(g => termHTML(g.t, vars)).join(' + ') + '</p>';
  }
  el.innerHTML = h;
});

/* ---------------- opérations posées ---------------- */
function poseData(a, b, base, op){
  const n = Math.max(a.length, b.length); a = pad(a, n); b = pad(b, n);
  const res = [], marks = []; let c = 0, br = 0;
  for (let k = 0; k <= n; k++) marks.push('');
  for (let k = 0; k < n; k++){
    const da = DIG.indexOf(a.charAt(n - 1 - k)), db = DIG.indexOf(b.charAt(n - 1 - k));
    if (op === '+'){ const s = da + db + c; res[k] = s % base; c = Math.floor(s / base); if (c) marks[k + 1] = '1'; }
    else { const t = da - db - br; if (br) marks[k] = '−1'; res[k] = t < 0 ? t + base : t; br = t < 0 ? 1 : 0; }
  }
  return {n, a, b, res, marks, cout:op === '+' ? c : 0};
}
each(document.querySelectorAll('.pose'), el => {
  const base = +el.getAttribute('data-base'), op = el.getAttribute('data-op'), fixed = el.hasAttribute('data-w');
  const P = poseData(el.getAttribute('data-a'), el.getAttribute('data-b'), base, op), n = P.n, grp = base === 2 ? 4 : 1;
  const g = i => (grp > 1 && i > 0 && (n - i) % grp === 0) ? 'g' : '';
  const carryCls = el.getAttribute('data-carry') === 'eac' ? 'x eac' : (fixed ? 'x lost' : 'x d');
  let nr = el.getAttribute('data-nr');
  if (nr === null && fixed && base === 2 && op === '+') nr = 'C = ' + P.cout;
  const h = ['<div class="pose-w"><table class="pose">'];
  if (P.marks.some(m => m)){
    let r = '<tr class="cr"><td class="op"></td><td class="x">' + (op === '+' ? P.marks[n] : '') + '</td>';
    for (let i = 0; i < n; i++) r += '<td class="' + g(i) + '">' + P.marks[n - 1 - i] + '</td>';
    h.push(r + '<td class="nt">' + (op === '+' ? 'retenues' : 'emprunts') + '</td></tr>');
  }
  const row = (str, sym, note) => { let r = '<tr><td class="op">' + sym + '</td><td class="x"></td>'; for (let i = 0; i < n; i++) r += '<td class="' + g(i) + '">' + str.charAt(i) + '</td>'; return r + '<td class="nt">' + esc(note || '') + '</td></tr>'; };
  h.push(row(P.a, '', el.getAttribute('data-na')), row(P.b, op === '+' ? '+' : '−', el.getAttribute('data-nb')));
  let rr = '<tr class="res"><td class="op"></td>' + (P.cout ? '<td class="' + carryCls + '"' + (fixed ? ' title="retenue sortante"' : '') + '>1</td>' : '<td class="x"></td>');
  for (let i = 0; i < n; i++) rr += '<td class="d ' + g(i) + '">' + DIG.charAt(P.res[n - 1 - i]) + '</td>';
  h.push(rr + '<td class="nt">' + esc(nr || '') + '</td></tr></table></div>');
  el.innerHTML = h.join('');
});

/* ---------------- puissances de 2, divisions, paquets ---------------- */
each(document.querySelectorAll('.p2'), el => {
  const v = +el.getAttribute('data-n'), k = v.toString(2).length;
  let h1 = '<tr><th>poids</th>', h2 = '<tr><th>bit</th>';
  for (let j = k - 1; j >= 0; j--){ const on = (v >> j) & 1; h1 += '<th>' + nb(1 << j) + '</th>'; h2 += '<td class="' + (on ? 'on' : 'zero') + '">' + on + '</td>'; }
  el.innerHTML = '<table class="p2">' + h1 + '</tr>' + h2 + '</tr></table>';
});
each(document.querySelectorAll('.dv'), el => {
  const b = +el.getAttribute('data-base'); let q = +el.getAttribute('data-n'), h = '<table class="dv"><tr><th>division</th><th>quotient</th><th>reste</th></tr>';
  while (q > 0){ h += '<tr><td>' + nb(q) + ' ÷ ' + b + '</td><td>' + nb(Math.floor(q / b)) + '</td><td class="r">' + DIG.charAt(q % b) + '</td></tr>'; q = Math.floor(q / b); }
  el.innerHTML = h + '</table>';
});
each(document.querySelectorAll('.paq'), el => {
  const bits = el.getAttribute('data-bits'), size = +el.getAttribute('data-size'), p = (size - bits.length % size) % size, s = pad(bits, bits.length + p);
  let h = '<div class="grp" role="img" aria-label="' + bits + ' en paquets de ' + size + ' bits">';
  for (let i = 0; i < s.length; i += size){
    const ch = s.substr(i, size); let shown = '';
    for (let j = 0; j < size; j++) shown += (i + j < p) ? '<i>' + ch.charAt(j) + '</i>' : ch.charAt(j);
    h += '<span class="gc"><span class="gb">' + shown + '</span><span class="gd">' + DIG.charAt(parseInt(ch, 2)) + '</span></span>';
  }
  el.innerHTML = '<div class="tw" style="margin:4px 0">' + h + '</div></div>';
});

/* ---------------- afficheur 7 segments ---------------- */
{
  const hs = (x1, x2, y) => x1 + ',' + y + ' ' + (x1 + 8) + ',' + (y - 8) + ' ' + (x2 - 8) + ',' + (y - 8) + ' ' + x2 + ',' + y + ' ' + (x2 - 8) + ',' + (y + 8) + ' ' + (x1 + 8) + ',' + (y + 8);
  const vs = (x, y1, y2) => x + ',' + y1 + ' ' + (x + 8) + ',' + (y1 + 8) + ' ' + (x + 8) + ',' + (y2 - 8) + ' ' + x + ',' + y2 + ' ' + (x - 8) + ',' + (y2 - 8) + ' ' + (x - 8) + ',' + (y1 + 8);
  const SP = {a:hs(22, 98, 16), g:hs(22, 98, 106), d:hs(22, 98, 196), f:vs(14, 24, 98), b:vs(106, 24, 98), e:vs(14, 114, 188), c:vs(106, 114, 188)};
  const SL = {a:[60, -4, 'middle'], b:[124, 64, 'start'], c:[124, 154, 'start'], d:[60, 224, 'middle'], e:[-4, 154, 'end'], f:[-4, 64, 'end'], g:[60, 90, 'middle']};
  const digit = (v, w) => '<svg viewBox="-10 -6 136 216" width="' + w + '" height="' + Math.round(w * 216 / 136) + '" role="img" aria-label="chiffre ' + v + '">' + 'abcdefg'.split('').map(k => '<polygon class="sg' + (SEG[k].indexOf(v) >= 0 ? ' on' : '') + '" points="' + SP[k] + '"/>').join('') + '</svg>';
  each(document.querySelectorAll('.s7[data-digits]'), el => {
    let big = '<svg viewBox="-34 -22 188 260" width="150" height="207" role="img" aria-label="Afficheur avec le nom des segments a à g">' + 'abcdefg'.split('').map(k => '<polygon class="sg" points="' + SP[k] + '"/><text class="sgl" x="' + SL[k][0] + '" y="' + (SL[k][1] + 5) + '" text-anchor="' + SL[k][2] + '">' + k + '</text>').join('') + '</svg>';
    let small = '<div class="digits">';
    for (let v = 0; v < 10; v++) small += '<div style="text-align:center">' + digit(v, 46) + '<div class="cap" style="margin:0">' + v + '</div></div>';
    el.innerHTML = '<div>' + big + '</div>' + small + '</div>';
  });
}

/* ---------------- chronogrammes ---------------- */
each(document.querySelectorAll('.chr'), el => {
  const sig = {}, order = [];
  el.getAttribute('data-sig').split(';').forEach(p => { const m = p.split('='); sig[m[0].trim()] = m[1].trim().split('').map(Number); order.push(m[0].trim()); });
  const H = sig.H, n = H.length, blank = el.hasAttribute('data-blank');
  const edge = i => i > 0 && H[i] === 1 && H[i - 1] === 0;
  const F = {
    latch: (d, h) => { let q = 0; return d.map((x, i) => (q = h[i] ? x : q)); },
    ff: (d, h) => { let q = 0; return d.map((x, i) => (q = edge(i) ? x : q)); },
    ffclr: (d, h, c) => { let q = 0; return d.map((x, i) => (q = c[i] ? 0 : (edge(i) ? x : q))); },
    tog: h => { let q = 0; return h.map((x, i) => (q = edge(i) ? 1 - q : q)); }
  };
  Object.keys(sig).forEach(k => { if (k !== 'H') for (let i = 1; i < n; i++) if (edge(i) && sig[k][i] !== sig[k][i - 1]) console.error('chronogramme : ' + k + ' change sur un front, pas ' + i); });
  const rows = order.map(k => ({label:k, v:sig[k], given:true}));
  el.getAttribute('data-rows').split(';').forEach(r => {
    const m = r.match(/^\s*(.+?)\s*=\s*(\w+)\(([^)]*)\)\s*$/);
    rows.push({label:m[1], v:F[m[2]].apply(null, m[3].split(',').map(x => sig[x.trim()])), given:false});
  });
  const LW = 104, SW = 24, LH = 46, A = 22, W = LW + n * SW + 10, Hh = rows.length * LH + 14;
  const s = ['<svg class="cg" viewBox="0 0 ' + W + ' ' + Hh + '" width="' + W + '" height="' + Hh + '" role="img" aria-label="Chronogramme">'];
  for (let i = 1; i < n; i++) if (edge(i)) s.push('<line class="cg-e" x1="' + (LW + i * SW) + '" y1="4" x2="' + (LW + i * SW) + '" y2="' + (Hh - 4) + '"/>');
  rows.forEach((r, j) => {
    const y1 = 10 + j * LH + 6, y0 = y1 + A;
    s.push('<text class="cg-l" x="' + (LW - 10) + '" y="' + (y0 - 4) + '" text-anchor="end">' + esc(r.label) + '</text>');
    if (!r.given && blank){
      s.push('<line class="cg-g" x1="' + LW + '" y1="' + y1 + '" x2="' + (LW + n * SW) + '" y2="' + y1 + '"/><line class="cg-g" x1="' + LW + '" y1="' + y0 + '" x2="' + (LW + n * SW) + '" y2="' + y0 + '"/>');
      s.push('<path class="cg-w" d="M' + LW + ',' + y0 + ' h' + (SW / 2) + '"/>');
      return;
    }
    let d = 'M' + LW + ',' + (r.v[0] ? y1 : y0);
    for (let i = 0; i < n; i++){ const y = r.v[i] ? y1 : y0; d += ' V' + y + ' H' + (LW + (i + 1) * SW); }
    s.push('<path class="cg-w' + (r.given ? '' : ' cg-a') + '" d="' + d + '"/>');
  });
  s.push('</svg>');
  el.innerHTML = s.join('');
});

/* ---------------- verrous dessinés ---------------- */
each(document.querySelectorAll('.latch'), el => {
  const kind = el.getAttribute('data-kind'), s = [], X = kind === 'd' ? 190 : 60, nor = {t:'nor', args:[0, 0]};
  const w = d => s.push('<path class="w wn" d="' + d + '"/>'), dot = (x, y) => s.push('<circle class="jn" cx="' + x + '" cy="' + y + '" r="3.6"/>');
  const txt = (x, y, t, a, c) => s.push('<text class="' + (c || 'pn') + '" x="' + x + '" y="' + y + '" text-anchor="' + (a || 'start') + '">' + t + '</text>');
  const g1 = shape(nor, X, 20, 40), g2 = shape(nor, X, 120, 40), px = (py, top) => f1(backX(nor, X, py, top, 40));
  const xo = g1.out, xb = xo + 24, xl = X - 22;
  w('M' + xo + ',40 H' + (xo + 70)); w('M' + xo + ',140 H' + (xo + 70));
  dot(xb, 40); dot(xb, 140);
  w('M' + xb + ',40 V66 L' + xl + ',112 V130 H' + px(130, 120));
  w('M' + xb + ',140 V114 L' + xl + ',68 V50 H' + px(50, 20));
  txt(xo + 76, 45, 'Q'); txt(xo + 76, 145, 'Q̄');
  if (kind === 'rs'){
    w('M10,30 H' + px(30, 20)); w('M10,150 H' + px(150, 120));
    txt(4, 26, 'R'); txt(4, 168, 'S');
  } else {
    const and = {t:'and', args:[0, 0]}, ga = shape(and, 100, 10, 40), gb = shape(and, 100, 130, 40), nt = shape({t:'not', args:[0]}, 48, 7, 26);
    s.push(ga.s, gb.s, nt.s);
    w('M10,140 H100'); dot(30, 140); w('M30,140 V20 H48'); w('M' + nt.out + ',20 H100');
    w('M10,96 H80'); dot(80, 96); w('M80,96 V40 H100'); w('M80,96 V160 H100');
    w('M' + ga.out + ',30 H' + px(30, 20)); w('M' + gb.out + ',150 H' + px(150, 120));
    txt(4, 135, 'D'); txt(4, 91, 'H'); txt(ga.out + 6, 24, 'R', 'start', 'pv'); txt(gb.out + 6, 168, 'S', 'start', 'pv');
  }
  s.push(g1.s, g2.s);
  const W = xo + 100;
  el.innerHTML = '<svg viewBox="0 0 ' + W + ' 180" width="' + W + '" height="180" role="img" aria-label="' + (kind === 'rs' ? 'Verrou RS en portes NOR' : 'Verrou D : deux ET et un NON devant un verrou RS en portes NOR') + '">' + s.join('') + '</svg>';
});

/* ---------------- boîtier mémoire ---------------- */
each(document.querySelectorAll('.chip'), el => {
  const na = +el.getAttribute('data-a'), nd = +el.getAttribute('data-d'), P = 17, Hb = Math.max(na, nd) * P + 24, x0 = 70, x1 = 230, s = [];
  s.push('<rect class="chip-b" x="' + x0 + '" y="10" width="' + (x1 - x0) + '" height="' + Hb + '" rx="4"/>');
  for (let i = 0; i < na; i++){ const y = 26 + i * P; s.push('<path class="w wn" d="M24,' + y + ' H' + x0 + '"/><text class="chip-t" x="18" y="' + (y + 4) + '" text-anchor="end">A' + i + '</text>'); }
  for (let i = 0; i < nd; i++){ const y = 26 + i * P; s.push('<path class="w wn" d="M' + x1 + ',' + y + ' H' + (x1 + 40) + '"/><text class="chip-t" x="' + (x1 + 46) + '" y="' + (y + 4) + '">D' + i + '</text>'); }
  const yb = 10 + Hb;
  s.push('<path class="w wn" d="M120,' + yb + ' V' + (yb + 22) + '"/><text class="chip-t" x="120" y="' + (yb + 36) + '" text-anchor="middle">CS</text>');
  s.push('<path class="w wn" d="M180,' + yb + ' V' + (yb + 22) + '"/><text class="chip-t" x="180" y="' + (yb + 36) + '" text-anchor="middle">W/R̄</text>');
  const W = x1 + 80, H = yb + 44;
  el.innerHTML = '<svg viewBox="-24 0 ' + (W + 24) + ' ' + H + '" width="' + (W + 24) + '" height="' + H + '" role="img" aria-label="Boîtier mémoire à ' + na + ' lignes d\'adresse et ' + nd + ' lignes de données">' + s.join('') + '</svg>';
});

/* ---------------- grille de notation ---------------- */
{
  const L = {cmb:'https://claude.ai/artifact/CzZw1q9fSnY2p977JmjhxD', seq:'https://claude.ai/artifact/6JqPFqH3sn9iztL3AjBvZ7', bin:'https://claude.ai/artifact/Jk1cLjvFtNNsWqrjH3NpJN', enc:'https://claude.ai/artifact/QFKPQDNBKtPum4Xvdmv69R', por:'https://claude.ai/artifact/Qu6Qq1xDuxR2SzvBEoh2Bv', kar:'https://claude.ai/artifact/K56b8N8ecmhLWD3r9dechs'};
  const EX0 = [
    ['Numération', 2.5, 'bin', 'Le binaire, sections 1 à 3'],
    ['Entiers signés', 2.5, 'bin', 'Le binaire, section 6'],
    ['Calcul binaire, retenue, débordement', 3, 'bin', 'Le binaire, sections 6.3 et 7'],
    ['Autres bases, caractères, virgule', 2, 'bin', 'Le binaire, sections 4 et 8'],
    ['Portes logiques et logigrammes', 2.5, 'por', 'Les portes logiques, sections 2 à 5'],
    ['Algèbre de Boole', 2.5, 'kar', 'Boole et Karnaugh, sections 2 et 3'],
    ['Tableaux de Karnaugh', 2, 'kar', 'Boole et Karnaugh, section 5'],
    [null, 3, 'kar', 'Boole et Karnaugh, sections 5.7 à 7']
  ];
  const fr = x => String(Math.round(x * 100) / 100).replace('.', ',');
  const saved = store.get('devoir-blanc-notes') || {};
  each(document.querySelectorAll('.score'), el => {
    const s = el.getAttribute('data-s'), vals = (saved[s] || []).slice();
    let EX = EX0;
    try { if (el.hasAttribute('data-ex')) EX = JSON.parse(el.getAttribute('data-ex')); } catch (e){ console.error('data-ex', e); }
    let h = '<div class="tw"><table class="sc"><thead><tr><th>exercice</th><th>sur</th><th>tes points</th><th>si moins de la moitié</th></tr></thead><tbody>';
    EX.forEach((e, i) => {
      const name = e[0] || (s === 'A' ? 'Problème : afficheur 7 segments' : 'Problème : comparateur');
      h += '<tr><td>' + (i + 1) + '. ' + name + '</td><td class="n">' + fr(e[1]) + '</td><td class="n"><input type="text" inputmode="decimal" id="sc-' + s + '-' + i + '" aria-label="Points obtenus à l\'exercice ' + (i + 1) + ', sur ' + fr(e[1]) + '" value="' + esc(vals[i] || '') + '"></td><td class="rv" id="rv-' + s + '-' + i + '"></td></tr>';
    });
    h += '</tbody><tfoot><tr><td>Total</td><td class="n">20</td><td class="n total" id="tot-' + s + '" colspan="2"></td></tr></tfoot></table></div><button type="button" class="btn" id="clr-' + s + '">Effacer mes points</button>';
    el.innerHTML = h;
    function sum(){
      let t = 0, any = false;
      EX.forEach((e, i) => {
        const inp = $('sc-' + s + '-' + i), raw = inp.value.trim().replace(',', '.'), v = parseFloat(raw), rv = $('rv-' + s + '-' + i);
        vals[i] = inp.value.trim();
        if (raw !== '' && !isNaN(v)){ const c = Math.max(0, Math.min(e[1], v)); t += c; any = true; rv.innerHTML = c < e[1] / 2 ? 'à revoir : <a href="' + L[e[2]] + '">' + e[3] + '</a>' : ''; }
        else rv.innerHTML = '';
      });
      $('tot-' + s).textContent = any ? fr(t) + ' / 20' : '';
      saved[s] = vals; store.set('devoir-blanc-notes', saved);
    }
    EX.forEach((e, i) => $('sc-' + s + '-' + i).addEventListener('input', sum));
    $('clr-' + s).addEventListener('click', () => { EX.forEach((e, i) => { $('sc-' + s + '-' + i).value = ''; }); sum(); });
    sum();
  });
}
}
