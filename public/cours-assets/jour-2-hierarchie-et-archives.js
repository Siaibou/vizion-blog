var PAGE = "pdm-jour-2-hierarchie-et-archives";
(function () {
  function lire(cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } }
  function ecrire(cle, val) { try { localStorage.setItem(cle, val); } catch (e) {} }

  // Boutons « Copier » des blocs Racket
  function selectionner(bouton, code) {
    var r = document.createRange();
    r.selectNodeContents(code);
    var s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
    bouton.textContent = 'Sélectionné : Ctrl+C';
  }
  document.querySelectorAll('.code .copy').forEach(function (bouton) {
    bouton.addEventListener('click', function () {
      var code = bouton.closest('.code').querySelector('code');
      var texte = code.textContent;
      var fini = function () {
        bouton.textContent = 'Copié';
        setTimeout(function () { bouton.textContent = 'Copier'; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texte).then(fini, function () { selectionner(bouton, code); });
      } else {
        selectionner(bouton, code);
      }
    });
  });

  // Mode prédiction : les résultats « ; → » sont floutés jusqu'au clic
  var bouton = document.getElementById('predict');
  var CLE = 'pf1-mode-prediction';
  if (bouton) {
  function appliquer(actif) {
    document.body.classList.toggle('predict', actif);
    bouton.setAttribute('aria-pressed', actif ? 'true' : 'false');
    bouton.textContent = actif ? 'Mode prédiction : activé' : 'Mode prédiction';
    document.querySelectorAll('.res.shown').forEach(function (r) { r.classList.remove('shown'); });
  }
  appliquer(lire(CLE) === '1');
  bouton.addEventListener('click', function () {
    var actif = !document.body.classList.contains('predict');
    appliquer(actif);
    ecrire(CLE, actif ? '1' : '0');
  });
  document.addEventListener('click', function (e) {
    if (!document.body.classList.contains('predict')) return;
    var r = e.target.closest('.res');
    if (r) r.classList.toggle('shown');
  });
  }

  // Listes à cocher : chaque case est retenue dans ce navigateur
  document.querySelectorAll('ul.tasks input[type=checkbox]').forEach(function (c) {
    var cle = 'pf1-' + PAGE + '-' + c.id;
    var v = lire(cle);
    if (v !== null) c.checked = v === '1';
    c.addEventListener('change', function () { ecrire(cle, c.checked ? '1' : '0'); });
  });
})();
