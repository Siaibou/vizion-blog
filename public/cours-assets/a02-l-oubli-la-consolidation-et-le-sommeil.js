(function(){
"use strict";
var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };

/* ---------- questions « Vérifie-toi » ---------- */
each(document.querySelectorAll(".mq"), function(mq){
  var a = +mq.getAttribute("data-a"), fb = mq.querySelector(".mq-fb"), ok = mq.querySelector(".mq-ok");
  if (ok) ok.hidden = true;
  each(mq.querySelectorAll(".mq-c button"), function(b, i){
    b.addEventListener("click", function(){
      if (i === a){ b.classList.add("good"); if (fb) fb.textContent = ""; if (ok) ok.hidden = false; }
      else { b.classList.add("bad"); if (fb) fb.textContent = b.getAttribute("data-fb") || "Pas tout à fait. Relis la section juste au-dessus, et réessaie."; }
    });
  });
});

/* ---------- indices progressifs ---------- */
each(document.querySelectorAll(".hints"), function(hs){
  var ps = hs.querySelectorAll("p"), n = 0;
  var b = document.createElement("button");
  b.type = "button"; b.className = "btn ghost";
  function lab(){ b.textContent = n < ps.length ? "Indice " + (n + 1) + " sur " + ps.length : "Tous les indices sont affichés"; b.disabled = n >= ps.length; }
  b.addEventListener("click", function(){ if (n < ps.length){ ps[n].classList.add("shown"); n++; lab(); } });
  lab();
  hs.appendChild(b);
});

/* ---------- laboratoire : économie au réapprentissage ---------- */
(function(){
  var ia = document.getElementById("eco-a"), ib = document.getElementById("eco-b");
  var go = document.getElementById("eco-go"), out = document.getElementById("eco-out");
  if (!ia || !ib || !go || !out) return;
  function num(s){ var v = String(s).trim().replace(",", "."); return /^\d+(\.\d+)?$/.test(v) ? parseFloat(v) : NaN; }
  function fr(x){ return (Math.round(x * 100) / 100).toString().replace(".", ",").replace("-", "−"); }
  function pct(x){ return (Math.round(x * 1000) / 10).toString().replace(".", ",").replace("-", "−") + " %"; }
  function run(){
    var a = num(ia.value), b = num(ib.value);
    if (isNaN(a) || isNaN(b) || a <= 0){
      out.innerHTML = '<div class="msg meh">Entre deux durées en minutes, la première plus grande que zéro (par exemple 20 et 13).</div>';
      return;
    }
    var s = (a - b) / a;
    var h = '<div class="msg info"><p><b>Économie</b> = (' + fr(a) + " − " + fr(b) + ") ÷ " + fr(a) + " = " + fr(a - b) + " ÷ " + fr(a) + " = " + fr(s) + ", soit <b>" + pct(s) + "</b>.</p>";
    if (s >= 1) h += "<p>Tu n'as eu besoin d'aucune répétition : rien n'était oublié.</p>";
    else if (s > 0) h += "<p>Tu as gagné " + pct(s) + " du travail : même si tu ne savais plus tout réciter, une trace restait. Il te restait " + pct(1 - s) + " du travail à refaire.</p>";
    else if (s === 0) h += "<p>Tout était à refaire : aucune économie mesurable. Avec des notions comprises et reliées, c'est rare ; avec des syllabes sans sens et un long délai, ça arrive.</p>";
    else h += "<p>Réapprendre t'a pris plus de temps que la première fois : une économie négative. C'est inhabituel ; cherche une autre cause (fatigue, conditions différentes, matériel plus difficile).</p>";
    h += "</div>";
    out.innerHTML = h;
  }
  go.addEventListener("click", run);
  [ia, ib].forEach(function(inp){ inp.addEventListener("keydown", function(e){ if (e.key === "Enter"){ e.preventDefault(); run(); } }); });
})();
})();
