(function(){
"use strict";
var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };

/* questions «&#160;Vérifie-toi&#160;» */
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

/* indices progressifs */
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
