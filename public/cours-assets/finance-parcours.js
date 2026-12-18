(function(){
  "use strict";
  var root = document.querySelector(".parcours");
  if (!root) return;
  var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };
  var mods = root.querySelectorAll(".mod:not(.proj)"), projs = root.querySelectorAll(".mod.proj");
  function done(el){ return el.getAttribute("data-statut") === "fait"; }
  function count(list){ var n = 0; each(list, function(el){ if (done(el)) n++; }); return n; }

  /* la prochaine étape : le premier module qui n'est pas fait */
  var next = null;
  each(mods, function(m){ if (!next && !done(m)) next = m; });
  if (next) next.classList.add("next");

  /* une barre de progression par phase */
  each(root.querySelectorAll(".phase[data-phase]"), function(ph){
    var ms = ph.querySelectorAll(".mod:not(.proj)"), ps = ph.querySelectorAll(".mod.proj");
    var d = count(ms), t = ms.length, box = ph.querySelector(".prog");
    if (!box || !t) return;
    var txt = d + " module" + (d > 1 ? "s" : "") + " sur " + t;
    if (ps.length) txt += ", " + count(ps) + " projet" + (count(ps) > 1 ? "s" : "") + " sur " + ps.length;
    box.innerHTML = "<span class='bar'><i style='width:" + Math.round(d / t * 100) + "%'></i></span><span>" + txt + "</span>";
  });

  /* le résumé de la partie 8 */
  var res = root.querySelector("#resume");
  if (res){
    var dm = count(mods), dp = count(projs), h = "";
    h += "<p><span class='big'>" + dm + " / " + mods.length + "</span> modules terminés, " + dp + " / " + projs.length + " projets.</p>";
    if (next){
      var code = next.querySelector(".code"), title = next.querySelector("h4");
      h += "<p>Prochaine étape : <a href='#" + next.id + "'>" + (code ? code.textContent : "") + ", " + (title ? title.textContent : "") + "</a>.</p>";
    } else {
      h += "<p>Tous les modules sont faits : il est temps de réviser ce parcours pour le master.</p>";
    }
    res.innerHTML = h;
  }
})();
