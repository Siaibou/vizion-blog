(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };
function esc(s){ return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

/* ---------- Formats ---------- */
var NF = {};
function nf(min, max){
  var k = min + "-" + max;
  if (!NF[k]){
    try { NF[k] = new Intl.NumberFormat("fr-FR", {minimumFractionDigits:min, maximumFractionDigits:max}); }
    catch (e){ NF[k] = null; }
  }
  return NF[k];
}
function fmt(x, d){
  if (!isFinite(x)) return "—";
  if (d === undefined) d = 2;
  if (Math.abs(x) < 0.5 * Math.pow(10, -d)) x = 0;
  var f = nf(d, d), s = f ? f.format(x) : x.toFixed(d).replace(".", ",");
  return s.replace("-", "−");
}
function fmtS(x, maxd){
  if (!isFinite(x)) return "—";
  if (maxd === undefined) maxd = 2;
  if (Math.abs(x) < 0.5 * Math.pow(10, -maxd)) x = 0;
  var f = nf(0, maxd), s = f ? f.format(x) : String(+x.toFixed(maxd)).replace(".", ",");
  return s.replace("-", "−");
}
function pct(x, d){ return fmtS(x * 100, d === undefined ? 2 : d) + "\u00a0%"; }
function row(label, value, cls){ return "<div><b>" + label + "</b><span" + (cls ? " class='" + cls + "'" : "") + ">" + value + "</span></div>"; }
function spct(x, d){ var r = Math.round(x * 100 * Math.pow(10, d === undefined ? 2 : d)); return (r > 0 ? "+" : "") + pct(x, d); }
function parseNum(raw){
  var s = String(raw).replace(/[−–—]/g, "-").replace(/[\s  ]/g, "");
  s = s.replace(/[^0-9.,+\-]/g, "");
  if (s.indexOf(",") >= 0) s = s.replace(/\./g, "").replace(",", ".");
  if (!/^[+\-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return NaN;
  return parseFloat(s);
}

/* ---------- Questions « Vérifie-toi » ---------- */
each(document.querySelectorAll(".mq"), function(mq){
  var a = +mq.getAttribute("data-a"), fb = mq.querySelector(".mq-fb"), ok = mq.querySelector(".mq-ok");
  if (ok) ok.hidden = true;
  each(mq.querySelectorAll(".mq-c button"), function(b, i){
    b.addEventListener("click", function(){
      if (i === a){ b.classList.add("good"); if (fb) fb.textContent = ""; if (ok) ok.hidden = false; }
      else { b.classList.add("bad"); if (fb) fb.textContent = b.getAttribute("data-fb") || "Pas tout à fait. Relis le passage juste au-dessus, et réessaie."; }
    });
  });
});

/* ---------- Outil 1 : variations successives ---------- */
function pvRun(){
  var out = $("pv-out"), raw = $("pv-in").value.replace(/[−–—]/g, "-");
  var m = raw.match(/[+\-]?\s*\d+(?:[.,]\d+)?/g);
  if (!m){ out.innerHTML = "<p class='tool-err'>Écris au moins une variation, par exemple +10, −20.</p>"; return; }
  if (m.length > 10){ out.innerHTML = "<p class='tool-err'>Dix variations au plus.</p>"; return; }
  var ts = m.map(function(x){ return parseFloat(x.replace(/\s/g, "").replace(",", ".")); });
  for (var i = 0; i < ts.length; i++){
    if (ts[i] < -100){ out.innerHTML = "<p class='tool-err'>Une baisse ne peut pas dépasser 100 % : il ne resterait rien, et même moins que rien.</p>"; return; }
    if (ts[i] > 10000){ out.innerHTML = "<p class='tool-err'>Reste en dessous de +10 000 %.</p>"; return; }
  }
  var prod = 1, val = 100, chain = ["100"], rows = "", ks = [], sum = 0;
  ts.forEach(function(t){
    var k = 1 + t / 100; prod *= k; val *= k; sum += t; ks.push(fmtS(k, 4));
    chain.push(fmtS(val, 2));
    rows += "<span class='op'></span><span>" + (t >= 0 ? "+" : "") + fmtS(t, 2) + "\u00a0% &nbsp;→&nbsp; × " + fmtS(k, 4) + "</span>";
  });
  var g = prod - 1, h = "<div class='steps'>" + rows + "</div>";
  h += "<div class='readout'>" + row("Coefficients", ks.join(" × ") + (ts.length > 1 ? " = " + fmtS(prod, 6) : ""));
  h += row("Sur 100 €", chain.join(" → "));
  h += row("Variation globale", spct(g, 2), "k");
  h += row("Pour revenir au départ", prod === 0 ? "impossible : il ne reste rien" : spct(1 / prod - 1, 2)) + "</div>";
  if (ts.length > 1 && Math.abs(sum - g * 100) > 1e-9){
    h += "<p class='tool-note'>Si l'on additionnait les pourcentages, on trouverait " + (sum > 0 ? "+" : "") + fmtS(sum, 2) + "\u00a0% : c'est faux, parce que chaque variation s'applique au montant déjà modifié par les précédentes.</p>";
  }
  out.innerHTML = h;
}
if ($("pv")){
  $("pv-in").addEventListener("input", pvRun);
  each(document.querySelectorAll("#pv-pre button"), function(b){ b.addEventListener("click", function(){ $("pv-in").value = b.getAttribute("data-v"); pvRun(); }); });
  pvRun();
}

/* ---------- Outil 2 : simples contre composés ---------- */
function niceStep(raw){
  if (!(raw > 0)) return 1;
  var p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), f = raw / p;
  var s = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return s * p;
}
function axisLabel(v, top){
  if (top >= 1e7) return fmtS(v / 1e6, 1) + " M";
  if (top >= 1e5) return fmtS(v / 1e3, 0) + " k";
  return fmtS(v, 0);
}
function scRun(){
  var C = parseNum($("sc-c").value), t = +$("sc-t").value / 100, N = +$("sc-n").value;
  $("sc-tv").textContent = fmtS(t * 100, 1) + " %";
  $("sc-nv").textContent = N + (N > 1 ? " ans" : " an");
  var out = $("sc-out"), svg = $("sc-svg");
  if (!(C > 0) || C > 1e9){ out.innerHTML = "<p class='tool-err'>Écris un capital positif, sans espace inutile (jusqu'à un milliard).</p>"; svg.innerHTML = ""; $("sc-tab").innerHTML = ""; return; }
  var S = [], K = [], n;
  for (n = 0; n <= N; n++){ S.push(C * (1 + n * t)); K.push(C * Math.pow(1 + t, n)); }
  var ymax = Math.max(K[N], S[N]), step = niceStep(ymax / 5), top = Math.ceil(ymax / step - 1e-9) * step;
  var L = 58, R = 428, T = 12, B = 228;
  function X(i){ return L + (R - L) * i / N; }
  function Y(v){ return B - (B - T) * v / top; }
  var g = "";
  for (var v = 0; v <= top + 1e-9; v += step){
    g += "<line x1='" + L + "' y1='" + Y(v).toFixed(1) + "' x2='" + R + "' y2='" + Y(v).toFixed(1) + "' class='" + (v === 0 ? "sk" : "sm") + "'/>";
    g += "<text x='" + (L - 6) + "' y='" + (Y(v) + 4).toFixed(1) + "' text-anchor='end' class='s tm'>" + axisLabel(v, top) + "</text>";
  }
  var xs = Math.max(1, niceStep(N / 6));
  for (n = 0; n <= N; n += xs){
    g += "<line x1='" + X(n).toFixed(1) + "' y1='" + B + "' x2='" + X(n).toFixed(1) + "' y2='" + (B + 5) + "' class='sk'/>";
    g += "<text x='" + X(n).toFixed(1) + "' y='" + (B + 19) + "' text-anchor='middle' class='s tm'>" + n + "</text>";
  }
  g += "<text x='" + R + "' y='" + (B + 34) + "' text-anchor='end' class='s tm'>années</text>";
  if (2 * C <= top){
    g += "<line x1='" + L + "' y1='" + Y(2 * C).toFixed(1) + "' x2='" + R + "' y2='" + Y(2 * C).toFixed(1) + "' class='sk dash'/>";
  }
  function poly(arr, cls){
    var pts = arr.map(function(val, i){ return X(i).toFixed(1) + "," + Y(val).toFixed(1); }).join(" ");
    return "<polyline points='" + pts + "' class='" + cls + "'/>";
  }
  g += poly(S, "sb") + poly(K, "sr");
  svg.innerHTML = g;
  var dS = 1 / t, dK = Math.log(2) / Math.log(1 + t), d72 = 72 / (t * 100);
  var h = "<div class='readout'>";
  h += row("Valeur acquise, intérêts simples", fmt(S[N], 2), "s");
  h += row("Valeur acquise, intérêts composés", fmt(K[N], 2), "k");
  h += row("Écart : les intérêts des intérêts", fmt(K[N] - S[N], 2));
  h += row("Doublement en intérêts simples (1/t)", fmtS(dS, 1) + " ans");
  h += row("Doublement en intérêts composés", fmtS(dK, 1) + " ans");
  h += row("Règle de 72 (72/" + fmtS(t * 100, 1) + ")", fmtS(d72, 1) + " ans");
  h += "</div>";
  out.innerHTML = h;
  var tb = "<table class='n'><tr><th>Année</th><th>Simples</th><th>Composés</th><th>Intérêts de l'année (composés)</th><th>Écart</th></tr>";
  for (n = 1; n <= N; n++){
    tb += "<tr><td>" + n + "</td><td>" + fmt(S[n], 2) + "</td><td>" + fmt(K[n], 2) + "</td><td>" + fmt(K[n] - K[n - 1], 2) + "</td><td>" + fmt(K[n] - S[n], 2) + "</td></tr>";
  }
  $("sc-tab").innerHTML = tb + "</table>";
}
if ($("sc")){
  ["sc-c", "sc-t", "sc-n"].forEach(function(id){ $(id).addEventListener("input", scRun); });
  each(document.querySelectorAll("#sc-pre button"), function(b){
    b.addEventListener("click", function(){ $("sc-c").value = b.getAttribute("data-c"); $("sc-t").value = b.getAttribute("data-t"); $("sc-n").value = b.getAttribute("data-n"); scRun(); });
  });
  scRun();
}

/* ---------- Outil 3 : convertir un taux ---------- */
var PER = {"365":"jour", "52":"semaine", "12":"mois", "4":"trimestre", "2":"semestre"};
var PERS = {"365":"jours", "52":"semaines", "12":"mois", "4":"trimestres", "2":"semestres"};
function segVal(id){ var b = document.querySelector("#" + id + " button[aria-pressed='true']"); return b ? +b.getAttribute("data-m") : 12; }
function segInit(id, fn){
  each(document.querySelectorAll("#" + id + " button"), function(b){
    b.addEventListener("click", function(){
      each(document.querySelectorAll("#" + id + " button"), function(o){ o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      fn();
    });
  });
}
function cvA(){
  var out = $("cv-a-out"), p = parseNum($("cv-a").value), m = segVal("cv-pa");
  if (!isFinite(p) || p <= -100 || p > 100){ out.innerHTML = "<p class='tool-err'>Écris un taux entre −100 % et 100 % par période, par exemple 2 ou 0,5.</p>"; return; }
  var t = p / 100, k = Math.pow(1 + t, m), nom = t * m, eff = k - 1;
  var h = "<div class='steps'>";
  h += "<span class='op'></span><span>nominal : " + fmtS(p, 4) + " % × " + m + " = " + pct(nom, 2) + "</span>";
  h += "<span class='why'>Il y a " + m + " " + PERS[m] + " dans l'année. On multiplie, sans capitaliser.</span>";
  h += "<span class='op'></span><span>effectif : (1 + " + fmtS(t, 6) + ")<sup>" + m + "</sup> − 1 = " + fmtS(k, 4) + " − 1 = " + pct(eff, 2) + "</span>";
  h += "<span class='why'>Chaque " + PER[m] + ", les intérêts sont ajoutés à la dette et rapportent à leur tour.</span>";
  h += "</div>";
  if (t > 0){
    h += "<p class='tool-note'>Sur un an, une dette jamais remboursée est multipliée par " + fmtS(k, 3) + ". Le taux effectif vaut " + fmtS(eff / nom, 2) + " fois le taux nominal.</p>";
  }
  out.innerHTML = h;
}
function cvB(){
  var out = $("cv-b-out"), p = parseNum($("cv-b").value), m = segVal("cv-pb");
  if (!isFinite(p) || p <= -100 || p > 100000){ out.innerHTML = "<p class='tool-err'>Écris un taux effectif annuel supérieur à −100 %, par exemple 12.</p>"; return; }
  var T = p / 100, eq = Math.pow(1 + T, 1 / m) - 1, prop = T / m, back = Math.pow(1 + prop, m) - 1;
  var h = "<div class='steps'>";
  h += "<span class='op'></span><span>équivalent : (1 + " + fmtS(T, 6) + ")<sup>1/" + m + "</sup> − 1 = " + pct(eq, 4) + " par " + PER[m] + "</span>";
  h += "<span class='why'>Vérification : (1 + " + fmtS(eq, 6) + ")<sup>" + m + "</sup> − 1 = " + pct(Math.pow(1 + eq, m) - 1, 2) + ".</span>";
  h += "<span class='op'></span><span>proportionnel : " + fmtS(p, 4) + " % / " + m + " = " + pct(prop, 4) + " par " + PER[m] + "</span>";
  h += "<span class='why'>" + (T > 0 ? "Trop élevé : capitalisé " + m + " fois, il donnerait " + pct(back, 2) + " par an, et non " + pct(T, 2) + "." : "Avec un taux nul ou négatif, les deux méthodes s'écartent dans l'autre sens.") + "</span>";
  h += "</div>";
  out.innerHTML = h;
}
if ($("cv")){
  $("cv-a").addEventListener("input", cvA); $("cv-b").addEventListener("input", cvB);
  segInit("cv-pa", cvA); segInit("cv-pb", cvB);
  cvA(); cvB();
}

/* ---------- Outil 4 : flat contre dégressif ---------- */
function pvAnn(pmt, r, n){ return r === 0 ? pmt * n : pmt * (1 - Math.pow(1 + r, -n)) / r; }
function realRate(C, pmt, n){
  if (pmt * n <= C) return 0;
  var lo = 0, hi = 2;
  for (var i = 0; i < 200; i++){
    var mid = (lo + hi) / 2;
    if (pvAnn(pmt, mid, n) > C) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
function annuity(C, r, n){ return r === 0 ? C / n : C * r / (1 - Math.pow(1 + r, -n)); }
function flRun(){
  var out = $("fl-out"), C = parseNum($("fl-c").value), p = parseNum($("fl-t").value), n = parseNum($("fl-n").value);
  if (!(C > 0) || C > 1e12){ out.innerHTML = "<p class='tool-err'>Écris un montant emprunté positif.</p>"; $("fl-tab").innerHTML = ""; return; }
  if (!(p > 0) || p > 20){ out.innerHTML = "<p class='tool-err'>Écris un taux mensuel strictement positif, jusqu'à 20 %.</p>"; $("fl-tab").innerHTML = ""; return; }
  if (!(n >= 1) || n > 120 || Math.round(n) !== n){ out.innerHTML = "<p class='tool-err'>Écris une durée en mois entière, de 1 à 120.</p>"; $("fl-tab").innerHTML = ""; return; }
  var t = p / 100, If = C * t * n, Tf = C + If, Mf = Tf / n;
  var r = realRate(C, Mf, n), Md = annuity(C, t, n), Id = Md * n - C;
  var h = "<div class='cmp'>";
  h += "<div class='flat'><h5>" + fmtS(p, 2) + " % par mois, flat</h5>";
  h += "<p>Mensualité : <span>" + fmtS(Mf, 0) + "</span></p><p>Intérêts totaux : <span>" + fmtS(If, 0) + "</span></p><div class='bar flat' style='width:100%'></div></div>";
  h += "<div class='deg'><h5>" + fmtS(p, 2) + " % par mois, dégressif</h5>";
  h += "<p>Mensualité : <span>" + fmtS(Md, 0) + "</span></p><p>Intérêts totaux : <span>" + fmtS(Id, 0) + "</span></p><div class='bar deg' style='width:" + Math.max(2, Id / If * 100).toFixed(1) + "%'></div></div>";
  h += "</div>";
  h += "<div class='verdict info'>";
  h += "<p><b>Taux réel du prêt flat : " + pct(r, 2) + " par mois</b>, soit " + fmtS(r / t, 2) + " fois le taux affiché.</p>";
  h += "<p>En taux annuel : " + pct(12 * r, 1) + " nominal, " + pct(Math.pow(1 + r, 12) - 1, 1) + " effectif.</p>";
  h += "<p>Au même taux affiché, le flat coûte " + fmtS(If - Id, 0) + " de plus que le dégressif (" + fmtS((If / Id - 1) * 100, 0) + " % de plus). Un prêt dégressif à " + pct(r, 2) + " par mois coûterait exactement autant que ce prêt flat.</p>";
  h += "</div>";
  h += "<p class='tool-note'>Le taux réel est le taux dégressif qui donne les mêmes mensualités. L'outil le cherche par dichotomie : il essaie un taux, regarde si les mensualités obtenues sont trop fortes ou trop faibles, et coupe l'intervalle en deux, 200 fois de suite. Tu apprendras à poser cette équation au module F03.</p>";
  out.innerHTML = h;
  var cap = C / n, tb = "<table class='n'><tr><th>Mois</th><th>Dû au début du mois</th><th>Capital remboursé</th><th>Intérêts payés</th><th>Taux réel ce mois-là</th></tr>";
  for (var k = 1; k <= n; k++){
    var due = C - (k - 1) * cap;
    tb += "<tr><td>" + k + "</td><td>" + fmtS(due, 0) + "</td><td>" + fmtS(cap, 0) + "</td><td>" + fmtS(C * t, 0) + "</td><td>" + pct(C * t / due, 1) + "</td></tr>";
  }
  $("fl-tab").innerHTML = tb + "</table>";
}
if ($("fl")){
  ["fl-c", "fl-t", "fl-n"].forEach(function(id){ $(id).addEventListener("input", flRun); });
  each(document.querySelectorAll("#fl-pre button"), function(b){
    b.addEventListener("click", function(){ $("fl-c").value = b.getAttribute("data-c"); $("fl-t").value = b.getAttribute("data-t").replace(".", ","); $("fl-n").value = b.getAttribute("data-n"); flRun(); });
  });
  flRun();
}

/* ---------- Entraînement corrigé ---------- */
var EX = [
  {q:"Combien valent 12 % de 25 000 FCFA ?", a:3000, tol:0.5, s:"0,12 × 25 000 = 3 000 FCFA.", h:"« 12 % de V », c'est V × 12/100 = V × 0,12.", tag:"pourcentages",
   tr:[[300, "Vérifie la place de la virgule : 12 % s'écrit 0,12, pas 0,012."], [2083.33, "Tu as divisé 25 000 par 12. Il faut multiplier par 0,12."]]},
  {q:"Un prix passe de 80 € à 92 €. De combien de pour cent a-t-il augmenté ?", a:15, tol:0.01, s:"(92 − 80)/80 = 12/80 = 0,15 : +15 %.", h:"Taux d'évolution = (arrivée − départ) / départ, avec 80 comme départ.", tag:"pourcentages",
   tr:[[12, "12 € est la hausse en euros. En pour cent, on la divise par le prix de départ."], [13.04, "Tu as divisé par le prix d'arrivée. Le taux d'évolution se calcule par rapport au départ, 80."]]},
  {q:"Quel est le coefficient multiplicateur d'une baisse de 35 % ?", a:0.65, tol:0.0001, s:"1 − 0,35 = 0,65.", h:"Diminuer de t %, c'est multiplier par 1 − t/100.", tag:"pourcentages",
   tr:[[0.35, "0,35 est la part qu'on enlève. Il reste 1 − 0,35."], [1.35, "1,35 correspond à une hausse de 35 %."], [-0.35, "Un coefficient multiplicateur est positif : c'est ce qui reste, 1 − 0,35."]]},
  {q:"Une épargne gagne 20 %, puis perd 20 %. Quelle est la variation globale, en pour cent ?", a:-4, tol:0.01, s:"1,2 × 0,8 = 0,96 : une baisse de 4 %.", h:"Multiplie les deux coefficients, 1,2 et 0,8, puis compare à 1.", tag:"pourcentages",
   tr:[[0, "On n'additionne pas les pourcentages : la baisse de 20 % porte sur un montant déjà augmenté. Calcule 1,2 × 0,8."], [4, "Regarde le signe : 1,2 × 0,8 = 0,96, c'est une baisse."], [96, "0,96 est le coefficient global. La variation, c'est 0,96 − 1, exprimé en pour cent."], [-96, "0,96 est le coefficient global. La variation, c'est 0,96 − 1, exprimé en pour cent."]]},
  {q:"Après une hausse de 8 %, un loyer vaut 648 €. Combien valait-il avant ?", a:600, tol:0.01, s:"648 / 1,08 = 600 €. Vérification : 600 × 1,08 = 648.", h:"Avant × 1,08 = 648 : pour revenir en arrière, on divise par 1,08.", tag:"pourcentages",
   tr:[[596.16, "Tu as enlevé 8 % au nouveau loyer. Mais les 8 % portaient sur l'ancien : divise 648 par 1,08."], [640, "Une hausse de 8 % n'ajoute pas 8 € : divise 648 par 1,08."]]},
  {q:"La part d'adultes qui ont un compte passe de 49 % à 58 %. De combien de points de pourcentage a-t-elle augmenté ?", a:9, tol:0.01, s:"58 − 49 = 9 points.", h:"Les points de pourcentage, c'est la simple différence entre les deux pourcentages.", tag:"pourcentages",
   tr:[[18.37, "18,4 % est la hausse relative. On demande les points : la simple différence 58 − 49."]]},
  {q:"Même situation : de combien de pour cent la part a-t-elle augmenté ? Arrondis au dixième.", a:18.4, tol:0.051, s:"(58 − 49)/49 ≈ 0,184 : +18,4 %.", h:"Hausse relative = (58 − 49) / 49.", tag:"pourcentages",
   tr:[[9, "9, ce sont les points de pourcentage. En pour cent, on divise la différence par la valeur de départ, 49."], [15.52, "Tu as divisé par 58. Le départ est 49."]]},
  {q:"5 000 € sont placés à 3 % par an, en intérêts simples, pendant 4 ans. Quelle est la valeur acquise ?", a:5600, tol:0.01, s:"5 000 × (1 + 4 × 0,03) = 5 000 × 1,12 = 5 600 €.", h:"C₄ = C₀(1 + 4t) : on ajoute quatre fois 150 €.", tag:"simples",
   tr:[[5627.54, "C'est le résultat en intérêts composés. En intérêts simples, chaque année rapporte les mêmes 150 €."], [600, "600 € sont les intérêts. La valeur acquise, c'est le capital plus les intérêts."]]},
  {q:"20 000 € sont placés à 6 % par an, en intérêts simples, pendant 90 jours, avec une année de 360 jours. Combien rapportent-ils ?", a:300, tol:0.01, s:"20 000 × 0,06 × 90/360 = 300 €.", h:"I = C₀ × t × n, avec n = 90/360 d'année.", tag:"simples",
   tr:[[1200, "1 200 € correspondent à une année entière. Ici, n = 90/360."], [108000, "Tu as multiplié par 90 sans convertir les jours en années : n = 90/360."], [295.89, "Tu as pris une année de 365 jours. L'énoncé impose 360."]]},
  {q:"5 000 € sont placés à 3 % par an, en intérêts composés, pendant 4 ans. Quelle est la valeur acquise, au centime près ?", a:5627.54, tol:0.011, s:"5 000 × 1,03⁴ ≈ 5 000 × 1,125509 ≈ 5 627,54 €.", h:"C₄ = 5 000 × 1,03⁴.", tag:"composés",
   tr:[[5600, "C'est le résultat en intérêts simples. En composés, on multiplie quatre fois par 1,03."], [5150, "C'est la valeur après un an seulement : il faut 1,03 à la puissance 4."]]},
  {q:"2 000 € sont placés à 10 % par an, en intérêts composés. Combien d'intérêts rapporte la troisième année ?", a:242, tol:0.01, s:"C₂ = 2 000 × 1,1² = 2 420 €, et 10 % de 2 420 = 242 €.", h:"Calcule d'abord C₂, le capital au début de la troisième année, puis 10 % de C₂.", tag:"composés",
   tr:[[200, "200 € sont les intérêts de la première année. Pendant la troisième, le capital a grandi."], [220, "220 € sont les intérêts de la deuxième année, 10 % de 2 200."], [662, "662 € sont les intérêts des trois années ensemble. On demande la troisième seulement."]]},
  {q:"Une valeur acquise de 1 331 € a été obtenue en 3 ans à 10 % par an, en intérêts composés. Quel était le capital de départ ?", a:1000, tol:0.01, s:"1 331 / 1,1³ = 1 331 / 1,331 = 1 000 €.", h:"C₀ × 1,1³ = 1 331 : divise par 1,1³.", tag:"composés",
   tr:[[1031, "On ne retire pas trois fois 100 € : en intérêts composés, on divise par 1,1³."], [1023.85, "Tu as divisé par 1,3. Mais trois hausses de 10 % ne font pas +30 % : elles multiplient par 1,1³ = 1,331."], [931.7, "Retirer 30 % ne défait pas trois hausses de 10 % : il faut diviser par 1,1³ = 1,331."]]},
  {q:"Avec la règle de 72, en combien d'années environ un capital placé à 9 % par an double-t-il ?", a:8, tol:0.01, s:"72 / 9 = 8 ans (8,04 ans en valeur exacte).", h:"Divise 72 par le taux exprimé en pour cent.", tag:"composés",
   tr:[[11.11, "100/9, c'est le doublement en intérêts simples. La règle de 72 vaut pour les intérêts composés."], [0.125, "Divise 72 par 9, pas 9 par 72."]]},
  {q:"Quel est le taux effectif annuel d'un crédit à 1,5 % par mois, capitalisé chaque mois ? En %, au centième.", a:19.56, tol:0.011, s:"1,015¹² − 1 ≈ 1,1956 − 1 : 19,56 %.", h:"Calcule (1 + 0,015)¹² − 1, puis multiplie par 100.", tag:"taux",
   tr:[[18, "18 % est le taux nominal, 1,5 × 12. Le taux effectif tient compte des intérêts sur les intérêts."], [119.56, "1,1956 est le coefficient sur un an. Le taux, c'est 1,1956 − 1."], [1.1956, "1,1956 est le coefficient sur un an. Le taux, c'est 1,1956 − 1, en pour cent."]]},
  {q:"Quel taux mensuel est équivalent à un taux effectif annuel de 10 % ? En %, au millième.", a:0.797, tol:0.0011, s:"1,10<sup>1/12</sup> − 1 ≈ 0,00797 : 0,797 % par mois.", h:"Cherche t tel que (1 + t)¹² = 1,10 : t = 1,10<sup>1/12</sup> − 1.", tag:"taux",
   tr:[[0.833, "0,833 % est le taux proportionnel, 10/12. Il est trop élevé : capitalisé 12 fois, il donnerait plus de 10 %."]]},
  {q:"Un microcrédit de 60 000 FCFA sur 6 mois affiche « 3 % par mois, flat ». Quelle est la mensualité ?", a:11800, tol:0.5, s:"Intérêts : 60 000 × 0,03 × 6 = 10 800 FCFA. Mensualité : (60 000 + 10 800)/6 = 11 800 FCFA.", h:"Intérêts totaux = 60 000 × 0,03 × 6. Ajoute le capital, puis divise par 6.", tag:"flat",
   tr:[[10800, "10 800 FCFA sont les intérêts totaux. La mensualité rembourse aussi le capital : (60 000 + 10 800)/6."], [10000, "10 000 FCFA, c'est seulement le capital divisé par 6. Ajoute la part d'intérêts."], [1800, "1 800 FCFA sont les intérêts d'un seul mois. La mensualité contient aussi 10 000 FCFA de capital."]]},
  {q:"Même prêt : d'après le simulateur de la section 6.3, quel est son taux réel mensuel ? En %, au dixième.", a:4.9, tol:0.051, s:"Environ 4,94 % par mois, soit 1,65 fois le taux affiché.", h:"Dans le simulateur, entre 60 000, 3 et 6, puis lis la ligne « taux réel ».", tag:"flat",
   tr:[[3, "3 % est le taux affiché. Le taux réel est plus élevé, parce que les intérêts portent sur tout le capital, même déjà remboursé."]]}
];
function exCheck(i){
  var e = EX[i], raw = $("ex-in-" + i).value, out = $("ex-fb-" + i), item = $("ex-item-" + i), v = parseNum(raw);
  if (!raw.trim()){ out.innerHTML = "<p class='tool-err'>Écris ta réponse dans la case.</p>"; return; }
  if (isNaN(v)){ out.innerHTML = "<p class='tool-err'>Je ne lis pas un nombre. Écris par exemple 5627,54 ou 19,56.</p>"; return; }
  if (Math.abs(v - e.a) <= e.tol){
    out.innerHTML = "<div class='verdict ok'><p><b>Juste.</b> " + e.s + "</p></div>";
    item.setAttribute("data-ok", "1");
  } else {
    var trap = null;
    (e.tr || []).forEach(function(t){
      if (trap === null && Math.abs(v - t[0]) <= Math.max(e.tol, Math.abs(t[0]) * 0.002, 0.006)) trap = t[1];
    });
    if (trap !== null){
      out.innerHTML = "<div class='verdict ko'><p><b>Erreur classique.</b> " + esc(trap) + "</p></div>";
    } else if (Math.abs(v - e.a) <= Math.max(10 * e.tol, Math.abs(e.a) * 0.003)){
      out.innerHTML = "<div class='verdict mid'><p><b>Très proche.</b> C'est sans doute un arrondi : relis la précision demandée dans l'énoncé.</p></div>";
    } else {
      out.innerHTML = "<div class='verdict ko'><p><b>Pas tout à fait.</b> Ta réponse, " + fmtS(v, 4) + ", ne correspond pas.</p><details class='hint'><summary>Un indice</summary><div>" + e.h + "</div></details></div>";
    }
    item.setAttribute("data-ok", "0");
  }
  var nok = document.querySelectorAll(".ex-item[data-ok='1']").length;
  $("ex-score").textContent = nok ? nok + " sur " + EX.length + " réussis." : "";
}
if ($("ex-list")){
  var h = "";
  EX.forEach(function(e, i){
    h += "<div class='ex-item' id='ex-item-" + i + "'><p class='ex-q'><span class='ex-n'>" + (i + 1) + ".</span>" + e.q + "<span class='ex-tag'>" + e.tag + "</span></p>" +
      "<div class='ex-in'><input id='ex-in-" + i + "' type='text' inputmode='decimal' autocomplete='off' autocapitalize='off' spellcheck='false' aria-label='Ta réponse à l&apos;exercice " + (i + 1) + "'><button type='button' data-i='" + i + "'>Vérifier</button></div>" +
      "<div class='ex-fb' id='ex-fb-" + i + "' aria-live='polite'></div></div>";
  });
  $("ex-list").innerHTML = h + "<p class='ex-score' id='ex-score' aria-live='polite'></p>";
  each(document.querySelectorAll("#ex-list .ex-in button"), function(b){ b.addEventListener("click", function(){ exCheck(+b.getAttribute("data-i")); }); });
  EX.forEach(function(e, i){ $("ex-in-" + i).addEventListener("keydown", function(ev){ if (ev.key === "Enter"){ ev.preventDefault(); exCheck(i); } }); });
}

window.__f01 = {parseNum: parseNum, realRate: realRate, annuity: annuity, EX: EX, exCheck: exCheck, fmt: fmt, fmtS: fmtS};
})();
