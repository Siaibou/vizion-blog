{
const D = JSON.parse(document.getElementById('data').textContent);
const KEY = 'zh-a12-entrainement-v1';
let ST = {};
try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { ST = {}; }
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const secOf = id => id.split(':')[0];
const S = sec => ST[sec] || (ST[sec] = {t: 0, a: {}});
const getA = id => S(secOf(id)).a[id];
function setA(id, v) { S(secOf(id)).a[id] = v; touch(secOf(id)); }
function touch(sec) { S(sec).t = Date.now(); saveLocal(); queue(sec); refreshScores(); }
function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} }
const norm = s => String(s || '').replace(/[\s，,。.！!？?、：:；;“”"'‘’（）()《》…—\-]/g, '').toLowerCase();
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const frDate = s => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'}); };

/* ---------- affichage d'un exercice selon l'état enregistré ---------- */
function fbBox(el, cls, inner) { const fb = $('.fb', el); fb.className = 'fb ' + cls; fb.innerHTML = inner; fb.hidden = !inner; }
function render(id) {
  const el = document.querySelector('.it[data-id="' + id + '"]'); if (!el) return;
  const it = D.items[id], a = getA(id);
  if (it.t === 'qcm') {
    $$('.op', el).forEach(b => { b.disabled = !!a; b.classList.remove('ok', 'ko'); });
    if (!a) { fbBox(el, '', ''); return; }
    const right = $('.op[data-i="0"]', el), pick = $('.op[data-i="' + a.c + '"]', el);
    right.classList.add('ok'); if (!a.ok && pick) pick.classList.add('ko');
    fbBox(el, a.ok ? 'ok' : 'ko', '<p class="verdict">' + (a.ok ? 'Juste !' : 'Pas tout à fait') + '</p>' + (a.ok ? '' : '<p>Réponse : <span class="ans">' + esc(it.c) + '</span></p>') + '<p>' + esc(it.e) + '</p>');
  } else if (it.t === 'order') {
    const seq = (a && a.seq) || [], line = $('.line', el);
    line.innerHTML = seq.map((k, p) => '<button type="button" class="tk" data-p="' + p + '">' + esc(it.tok[k]) + '</button>').join('');
    $$('.bank .tk', el).forEach(b => { b.hidden = seq.includes(+b.dataset.k); });
    if (!a || a.ok == null) { fbBox(el, '', ''); return; }
    fbBox(el, a.ok ? 'ok' : 'ko', '<p class="verdict">' + (a.ok ? 'Juste !' : 'Pas tout à fait') + '</p>' + (a.ok ? '' : '<p>Réponse : <span class="ans">' + esc(it.acc[0]) + '</span></p>') + (it.acc.length > 1 ? '<p class="alt">Aussi accepté : ' + it.acc.slice(1).map(esc).join(' / ') + '</p>' : '') + '<p>' + esc(it.e) + '</p>');
  } else if (it.t === 'write') {
    const inp = $('.inp', el); if (a && a.v != null && document.activeElement !== inp) inp.value = a.v;
    if (!a || !a.shown) { fbBox(el, '', ''); return; }
    const head = a.auto ? '<p class="verdict">Juste !</p>' : (a.ok === true ? '<p class="verdict">Juste aussi</p>' : a.ok === false ? '<p class="verdict">À revoir</p>' : '<p class="verdict">Compare</p>');
    const selfq = a.auto ? '' : '<div class="self"><span>Ta version :</span><button type="button" class="sb" data-ok="1" aria-pressed="' + (a.ok === true) + '">Elle est juste aussi</button><button type="button" class="sb" data-ok="0" aria-pressed="' + (a.ok === false) + '">Je me suis trompé</button></div>';
    fbBox(el, a.auto || a.ok ? 'ok' : (a.ok === false ? 'ko' : 'mid'), head + '<p>Correction : <span class="ans">' + esc(it.acc[0]) + '</span></p>' + (it.acc.length > 1 ? '<p class="alt">Aussi accepté : ' + it.acc.slice(1).map(esc).join(' / ') + '</p>' : '') + '<p>' + esc(it.e) + '</p>' + selfq);
  } else if (it.t === 'paper') {
    const fb = $('.fb', el); fb.hidden = !(a && a.shown);
    $$('.sb', el).forEach(b => b.setAttribute('aria-pressed', String(!!a && a.ok === (b.dataset.ok === '1'))));
  } else if (it.t === 'self') {
    const ta = $('.inp', el); if (a && a.v != null && document.activeElement !== ta) ta.value = a.v;
    if (!a || !a.shown) { fbBox(el, '', ''); return; }
    const pts = a.pts;
    fbBox(el, pts === 2 ? 'ok' : pts === 0 ? 'ko' : 'mid', '<p>Correction : ' + it.m.map(m => '<span class="ans">' + esc(m) + '</span>').join(' ou ') + '</p><p class="alt">Vérifie :</p><ul>' + it.k.map(k => '<li>' + esc(k) + '</li>').join('') + '</ul><div class="self"><span>Ta note :</span>' + [2, 1, 0].map(n => '<button type="button" class="sb" data-pts="' + n + '" aria-pressed="' + (pts === n) + '">' + n + (n === 2 ? ' · tout juste' : n === 1 ? ' · une erreur' : ' · plusieurs') + '</button>').join('') + '</div>');
  }
}
const allIds = () => Object.keys(D.items);
function renderAll() { allIds().forEach(render); renderRedac(); refreshScores(); renderProfile(); ['A', 'B'].forEach(v => { if (S('d' + v).done) showResult(v); }); }

/* ---------- scores ---------- */
const okOf = id => { const a = getA(id), t = D.items[id].t; if (!a) return null; if (t === 'self') return a.pts == null ? null : a.pts; if (t === 'qcm') return a.ok; if (t === 'paper') return a.ok == null ? null : a.ok; return a.ok == null ? null : a.ok; };
function refreshScores() {
  Object.entries(D.blocks).forEach(([b, ids]) => {
    const done = ids.filter(id => okOf(id) != null), ok = done.filter(id => okOf(id) === true).length;
    const el = document.querySelector('[data-badge="' + b + '"]'); if (!el) return;
    el.textContent = done.length ? ok + ' juste' + (ok > 1 ? 's' : '') + ' sur ' + done.length + (done.length < ids.length ? ' · ' + (ids.length - done.length) + ' à faire' : '') : ids.length + ' exercices';
    el.className = 'badge' + (done.length ? (ok / done.length >= .8 ? ' good' : ok / done.length >= .6 ? ' mid' : ' low') : '');
  });
  ['A', 'B'].forEach(v => { const left = $('[data-left="' + v + '"]'); const n = diagIds(v).filter(id => okOf(id) == null).length; if (left) left.textContent = n ? 'Il reste ' + n + ' question' + (n > 1 ? 's' : '') + '.' : 'Tout est fait.'; });
  renderBilan();
}
const diagIds = v => D.comp.flatMap(([c]) => D.diag[v][c]);
function diagScore(v) {
  const sc = {}; let tot = 0, max = 0;
  D.comp.forEach(([c]) => { const ids = D.diag[v][c]; let p = 0, m = 0;
    ids.forEach(id => { if (D.items[id].t === 'self') { p += getA(id) && getA(id).pts || 0; m += 2; } else { p += okOf(id) === true ? 1 : 0; m += 1; } });
    sc[c] = Math.round(100 * p / m); tot += sc[c]; max += 100; });
  return {date: today(), sc, g: Math.round(100 * tot / max)};
}
const band = p => p >= 80 ? 'acq' : p >= 60 ? 'enc' : 'pri';
const bandTxt = p => p >= 80 ? 'acquis' : p >= 60 ? 'à consolider' : 'prioritaire';
function renderProfile() {
  const A = S('dA').done, B = S('dB').done, box = $('#profrows');
  if (!A && !B) { box.innerHTML = '<p class="empty">Le profil apparaîtra ici quand tu auras fait la version A.</p>' + D.comp.map(([c, l]) => '<div class="pr"><span class="lb">' + esc(l) + '</span><div class="bars"><div class="bar"><span>A</span><div class="track"><div class="fill"></div></div><b>–</b></div></div></div>').join(''); return; }
  box.innerHTML = D.comp.map(([c, l]) => '<div class="pr"><span class="lb">' + esc(l) + '</span><div class="bars">' + [['A', A], ['B', B]].filter(x => x[1]).map(([v, r]) => '<div class="bar"><span>' + v + '</span><div class="track"><div class="fill ' + band(r.sc[c]) + '" style="width:' + r.sc[c] + '%"></div></div><b>' + r.sc[c] + ' %</b></div>').join('') + '</div></div>').join('');
}
function showResult(v) {
  const r = S('d' + v).done, box = $('[data-res="' + v + '"]'); if (!r || !box) return;
  const gm = r.g >= 75 ? 'Tu as le niveau pour une bonne rédaction : soigne la précision et la relecture.' : r.g >= 55 ? 'Les bases sont là, mais des erreurs de structure te coûteraient des points : commence par les parties signalées.' : 'Priorité aux structures de base (blocs G1 à G5) et au vocabulaire des thèmes. Dans la rédaction, vise des phrases courtes et justes plutôt que longues.';
  const order = D.comp.map(([c]) => c).sort((x, y) => r.sc[x] - r.sc[y]);
  const advs = order.filter(c => r.sc[c] < 80).map(c => { const [t, anchor, txt] = D.adv[c]; const l = D.comp.find(x => x[0] === c)[1]; return '<div class="adv ' + band(r.sc[c]) + '"><b>' + esc(l) + ' · ' + r.sc[c] + ' %, ' + bandTxt(r.sc[c]) + '.</b> ' + esc(txt) + ' <a href="#' + anchor + '">Aller à ' + esc(t) + '</a></div>'; }).join('');
  const txt = '<details class="dans"><summary>Le texte de lecture avec le pinyin et la traduction</summary>' + D.dtext[v].map(([z, p, f]) => '<p class="zh">' + esc(z) + '</p><p class="py">' + esc(p) + '</p><p class="tr">' + esc(f) + '</p>').join('') + '</details>';
  box.innerHTML = '<p class="gm">Résultat global : ' + r.g + ' %. ' + esc(gm) + '</p>' + (advs || '<div class="adv acq"><b>Tout est acquis.</b> Passe directement aux rédactions d\'entraînement de la partie 3.</div>') + '<p class="alt">Version ' + v + ' faite le ' + esc(frDate(r.date)) + '. C\'est une estimation sur 27 questions, pas une note : elle sert à choisir quoi travailler.</p>' + txt;
}

/* ---------- rédactions ---------- */
function redA(r) { return S('red').a[r] || {v: '', chk: [], grid: []}; }
function counts(t) { const han = (t.match(/\p{Script=Han}/gu) || []).length; const ph = t.split(/[。！？!?]/).filter(x => x.trim()).length; return han + ' caractère' + (han > 1 ? 's' : '') + ' chinois · ' + ph + ' phrase' + (ph > 1 ? 's' : ''); }
function renderRedac() {
  $$('.red').forEach(card => { const r = card.dataset.r, a = redA(r), ta = $('.redac', card);
    if (document.activeElement !== ta) ta.value = a.v || '';
    $('.count', card).textContent = counts(ta.value);
    $$('[data-ck]', card).forEach(c => { c.checked = !!(a.chk || [])[+c.dataset.ck]; });
    $$('.gb', card).forEach(g => { const v = (a.grid || [])[+g.dataset.g]; $$('.sb', g).forEach(b => b.setAttribute('aria-pressed', String(v === +b.dataset.v))); });
    const g = a.grid || [], filled = g.filter(x => x != null).length, tot = g.reduce((s, x) => s + (x || 0), 0);
    $('.tot', card).textContent = filled === 5 ? 'Ta note : ' + tot + ' sur 10.' : 'Remplis les cinq lignes pour voir ta note sur 10.';
  });
}
function setRed(r, patch) { const a = Object.assign({v: '', chk: [], grid: []}, redA(r), patch); S('red').a[r] = a; touch('red'); }

/* ---------- bilan ---------- */
function renderBilan() {
  const rows = ['A', 'B'].map(v => { const r = S('d' + v).done; return r ? '<p><b>Version ' + v + '</b> (' + esc(frDate(r.date)) + ') : ' + r.g + ' %. ' + D.comp.map(([c, l]) => esc(l) + ' ' + r.sc[c] + ' %').join(' · ') + '</p>' : '<p><b>Version ' + v + '</b> : pas encore faite.</p>'; }).join('');
  const bd = $('#bildiag'); if (bd) bd.innerHTML = rows;
  const tb = $('#bilex'); if (!tb) return;
  tb.innerHTML = Object.entries(D.secblocks).map(([sec, bl]) => { const ids = bl.flatMap(b => D.blocks[b]); const done = ids.filter(id => okOf(id) != null); const ok = done.filter(id => okOf(id) === true).length;
    return '<tr><td><a href="#' + sec + '">' + esc(D.secnames[sec]) + '</a></td><td class="n">' + done.length + ' sur ' + ids.length + '</td><td class="n">' + (done.length ? Math.round(100 * ok / done.length) + ' %' : '–') + '</td></tr>'; }).join('');
}

/* ---------- interactions ---------- */
let typing = {};
document.addEventListener('click', ev => {
  const t = ev.target.closest('button,[data-act]'); if (!t) return;
  const it = t.closest('.it'), id = it && it.dataset.id;
  if (t.classList.contains('op') && id) { const i = +t.dataset.i; setA(id, {c: i, ok: i === 0}); render(id); return; }
  if (t.classList.contains('tk') && id) { const a = Object.assign({seq: []}, getA(id)); a.seq = a.seq.slice(); if (t.dataset.k != null) a.seq.push(+t.dataset.k); else a.seq.splice(+t.dataset.p, 1); a.ok = null; setA(id, a); render(id); return; }
  const act = t.dataset.act;
  if (act === 'check' && id) { const a = Object.assign({seq: []}, getA(id)), it2 = D.items[id]; const s = a.seq.map(k => it2.tok[k]).join(''); if (!s) return; a.ok = it2.acc.some(x => norm(x) === norm(s)); setA(id, a); render(id); return; }
  if (act === 'clear' && id) { setA(id, {seq: [], ok: null}); render(id); return; }
  if (act === 'correct' && id) { const v = $('.inp', it).value; if (!norm(v)) { $('.inp', it).focus(); return; } const auto = D.items[id].acc.some(x => norm(x) === norm(v)); setA(id, {v, shown: true, auto, ok: auto ? true : null}); render(id); return; }
  if (t.classList.contains('sb') && t.dataset.ok != null && id) { const a = Object.assign({}, getA(id)); a.ok = t.dataset.ok === '1'; if (D.items[id].t === 'paper') a.shown = true; setA(id, a); render(id); return; }
  if (act === 'show' && id) { const a = Object.assign({}, getA(id), {shown: true}); setA(id, a); render(id); return; }
  if (act === 'reveal' && id) { const a = Object.assign({}, getA(id), {v: $('.inp', it).value, shown: true}); if (a.pts === undefined) a.pts = null; setA(id, a); render(id); return; }
  if (t.dataset.pts != null && id) { const a = Object.assign({}, getA(id), {pts: +t.dataset.pts}); setA(id, a); render(id); return; }
  if (act === 'reset') { const b = t.dataset.b; D.blocks[b].forEach(x => { delete S(secOf(x)).a[x]; }); touch(secOf(D.blocks[b][0])); D.blocks[b].forEach(x => { const el = document.querySelector('.it[data-id="' + x + '"]'); if (el) { const inp = $('.inp', el); if (inp) inp.value = ''; } render(x); }); return; }
  if (act === 'score') { const v = t.dataset.v; const left = diagIds(v).filter(x => okOf(x) == null).length; if (left) { const first = diagIds(v).find(x => okOf(x) == null); const el = document.querySelector('.it[data-id="' + first + '"]'); if (el) el.scrollIntoView({behavior: 'smooth', block: 'center'}); return; } S('d' + v).done = diagScore(v); touch('d' + v); renderProfile(); showResult(v); $('#profil').scrollIntoView({behavior: 'smooth', block: 'start'}); return; }
  if (t.dataset.tab) { $$('.tab').forEach(b => b.setAttribute('aria-selected', String(b === t))); $$('.pane').forEach(p => { p.hidden = p.dataset.pane !== t.dataset.tab; }); return; }
  if (act === 'py') { const s = t.closest('.s'); const p = $('.py', s); p.hidden = !p.hidden; return; }
  if (act === 'allpy' || act === 'alltr') { const rd = t.closest('.read'); const ps = $$(act === 'allpy' ? '.py' : '.tr', rd); const show = ps.some(p => p.hidden); ps.forEach(p => { p.hidden = !show; }); return; }
  if (act === 'say') { try { const u = new SpeechSynthesisUtterance(t.dataset.say); u.lang = 'zh-CN'; u.rate = .85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} return; }
  const card = t.closest('.red');
  if (card && t.classList.contains('sb') && t.dataset.v != null) { const r = card.dataset.r, g = (redA(r).grid || []).slice(); g[+t.closest('.gb').dataset.g] = +t.dataset.v; setRed(r, {grid: g}); renderRedac(); return; }
  if (card && act === 'copy') { const ta = $('.redac', card), msg = $('.copied', card); const ok = () => { msg.textContent = 'Copié : colle-le dans notre conversation.'; }; try { navigator.clipboard.writeText(ta.value).then(ok, () => { ta.select(); msg.textContent = 'Texte sélectionné : copie-le avec Ctrl+C.'; }); } catch (e) { ta.select(); msg.textContent = 'Texte sélectionné : copie-le avec Ctrl+C.'; } return; }
  if (act === 'wipe') { if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Confirmer : tout effacer'; setTimeout(() => { t.dataset.sure = ''; t.textContent = 'Effacer toute ma progression'; }, 6000); return; } D.secs.forEach(sec => { ST[sec] = {t: Date.now(), a: {}}; queue(sec); }); saveLocal(); $$('.inp').forEach(x => { x.value = ''; }); $$('.res').forEach(x => { x.innerHTML = ''; }); renderAll(); t.dataset.sure = ''; t.textContent = 'Effacer toute ma progression'; return; }
});
document.addEventListener('input', ev => {
  const t = ev.target, it = t.closest('.it');
  if (it && t.classList.contains('inp')) { const id = it.dataset.id; clearTimeout(typing[id]); typing[id] = setTimeout(() => { const a = Object.assign({}, getA(id)); a.v = t.value; S(secOf(id)).a[id] = a; touch(secOf(id)); }, 600); return; }
  const card = t.closest('.red');
  if (card && t.classList.contains('redac')) { $('.count', card).textContent = counts(t.value); clearTimeout(typing[card.dataset.r]); typing[card.dataset.r] = setTimeout(() => setRed(card.dataset.r, {v: t.value}), 600); }
});
document.addEventListener('change', ev => { const t = ev.target, card = t.closest('.red'); if (card && t.dataset.ck != null) { const c = (redA(card.dataset.r).chk || []).slice(); c[+t.dataset.ck] = t.checked; setRed(card.dataset.r, {chk: c}); } });
if (!('speechSynthesis' in window)) $$('.sp').forEach(b => { b.hidden = true; });

/* ---------- enregistrement sur le compte (si la page le permet) ---------- */
let DB = null, BASE = '';
const READY = {}, TIMERS = {}, BUSY = {}, AGAIN = {};
function setSync(m) { const el = $('#sync'); if (el) el.textContent = m === 'ok' ? 'Tes réponses sont enregistrées sur ton compte : tu les retrouves sur tous tes appareils.' : m === 'err' ? 'Dernier enregistrement sur ton compte impossible ; tes réponses restent dans ce navigateur.' : 'Tes réponses sont enregistrées dans ce navigateur.'; }
function queue(sec) { if (!DB || !READY[sec]) return; clearTimeout(TIMERS[sec]); TIMERS[sec] = setTimeout(() => push(sec), 1200); }
async function push(sec) {
  if (BUSY[sec]) { AGAIN[sec] = true; return; } BUSY[sec] = true;
  try { await DB.collection(BASE).doc(sec).set({t: S(sec).t, d: JSON.stringify(S(sec))}); setSync('ok'); } catch (e) { setSync('err'); }
  BUSY[sec] = false; if (AGAIN[sec]) { AGAIN[sec] = false; push(sec); }
}
const withTimeout = (p, ms) => new Promise((res, rej) => { const tm = setTimeout(() => rej(new Error('délai')), ms); p.then(v => { clearTimeout(tm); res(v); }, e => { clearTimeout(tm); rej(e); }); });
async function connect() {
  if (!(window.claude && typeof window.claude.use === 'function')) return;
  try {
    const user = await window.claude.use('user'), db = await window.claude.use('db'); if (!user || !db) return;
    const uid = await user.id(); if (!uid) return; BASE = 'data/users/' + uid; DB = db;
    const col = db.collection(BASE); let changed = false;
    await Promise.all(D.secs.map(async sec => {
      try {
        const snap = await withTimeout(col.doc(sec).get(), 10000);
        const cached = !!(snap && snap.metadata && snap.metadata.fromCache);
        let r = null; if (snap && snap.exists) { try { r = JSON.parse(snap.data().d); } catch (e) { r = null; } }
        if (r && (r.t || 0) > (S(sec).t || 0)) { ST[sec] = r; changed = true; }
        if (!cached) { READY[sec] = true; if ((S(sec).t || 0) > ((r && r.t) || 0)) push(sec); }
      } catch (e) {}
    }));
    if (changed) { saveLocal(); renderAll(); }
    if (Object.keys(READY).length) setSync('ok');
  } catch (e) {}
}
renderAll();
connect();
}
