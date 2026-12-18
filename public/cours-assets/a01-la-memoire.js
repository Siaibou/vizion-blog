(function(){
"use strict";
var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };

/* ---------- questions «&#160;Vérifie-toi&#160;» ---------- */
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

/* ---------- indices progressifs ---------- */
each(document.querySelectorAll('.hints'), function(hs){
  var ps = hs.querySelectorAll('p'), n = 0;
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'btn ghost';
  function lab(){ b.textContent = n < ps.length ? 'Indice ' + (n + 1) + ' sur ' + ps.length : 'Tous les indices sont affichés'; b.disabled = n >= ps.length; }
  b.addEventListener('click', function(){ if (n < ps.length){ ps[n].classList.add('shown'); n++; lab(); } });
  lab();
  hs.appendChild(b);
});

/* ---------- laboratoire : lettres au hasard ou sigles connus ---------- */
(function(){
  var root = document.getElementById('lab-span'); if (!root) return;
  var CONS = 'BCDFGHJKLMNPQRSTVWXZ';
  var SIGLES = ['SNCF', 'RATP', 'HTML', 'PDF', 'CSS', 'URL', 'SMS', 'TVA', 'EDF', 'SQL', 'WIFI', 'PHP', 'HTTP', 'ONU', 'DVD', 'GPS', 'RAM', 'CPU', 'JPEG', 'IBAN'];
  var show = root.querySelector('.sp-show'), form = root.querySelector('.sp-form'), inp = root.querySelector('.sp-in');
  var okb = root.querySelector('.sp-ok'), msg = root.querySelector('.sp-msg'), go = root.querySelectorAll('.sp-go');
  var res = [null, null], cur = -1, target = '', chunks = [], timer = null, waiting = false;
  function rnd(n){ return Math.floor(Math.random() * n); }
  function spaced(s){ return s.split('').join(' '); }
  /* plus longue sous-suite commune : les lettres retrouvées dans le bon ordre */
  function lcs(a, b){
    var prev = [], row, i, j;
    for (j = 0; j <= b.length; j++) prev.push(0);
    for (i = 1; i <= a.length; i++){
      row = [0];
      for (j = 1; j <= b.length; j++) row.push(a.charAt(i - 1) === b.charAt(j - 1) ? prev[j - 1] + 1 : Math.max(prev[j], row[j - 1]));
      prev = row;
    }
    return prev[b.length];
  }
  function make(t){
    if (t === 0){
      var s = '';
      while (s.length < 10){ var c = CONS.charAt(rnd(CONS.length)); if (s.indexOf(c) < 0) s += c; }
      chunks = [s];
      return s;
    }
    var pool = SIGLES.slice();
    chunks = [];
    while (chunks.length < 4) chunks.push(pool.splice(rnd(pool.length), 1)[0]);
    return chunks.join('');
  }
  function start(t){
    if (timer || waiting) return;
    cur = t; target = make(t);
    msg.innerHTML = ''; form.hidden = true; inp.value = '';
    var left = 5;
    show.innerHTML = '<span class="sp-l">' + spaced(target) + '</span><span class="sp-count">disparaît dans ' + left + ' s</span>';
    timer = setInterval(function(){
      left--;
      if (left > 0){ show.querySelector('.sp-count').textContent = 'disparaît dans ' + left + ' s'; return; }
      clearInterval(timer); timer = null; waiting = true;
      show.innerHTML = '<span class="sp-count">À toi : tape les lettres dont tu te souviens, dans l\'ordre.</span>';
      form.hidden = false; inp.focus();
    }, 1000);
  }
  function check(){
    if (!waiting) return;
    waiting = false;
    var typed = inp.value.toUpperCase().replace(/[^A-Z]/g, '');
    var sc = lcs(typed, target);
    res[cur] = sc;
    form.hidden = true;
    show.innerHTML = '<span class="sp-count">C\'était :</span><span class="sp-l">' + (cur === 1 ? chunks.join(' · ') : spaced(target)) + '</span>';
    var h = '<div class="msg info"><b>Essai ' + (cur + 1) + ' :</b> ' + sc + ' lettre' + (sc > 1 ? 's' : '') + ' sur ' + target.length + ', retrouvée' + (sc > 1 ? 's' : '') + ' dans le bon ordre.</div>';
    if (cur === 0){
      go[1].disabled = false;
      h += '<p class="note">Lance maintenant l\'essai 2.</p>';
    } else if (res[0] !== null){
      if (sc > res[0]) h += '<div class="msg ok"><b>' + sc + ' lettres contre ' + res[0] + '</b>, alors que l\'essai 2 en contenait plus. Ces lettres formaient des sigles que tu connais : ' + chunks.join(', ') + '. Pour ta mémoire de travail, ' + target.length + ' lettres sont devenues 4 morceaux. C\'est le chunking : ta mémoire à long terme a fait le travail.</div>';
      else h += '<div class="msg meh">Tes deux scores sont proches. Regarde la suite de l\'essai 2 : ' + chunks.join(', ') + '. Si tu n\'as pas vu les sigles pendant l\'affichage, recommence l\'essai 2 en les cherchant : c\'est exactement ce que fait un expert, qui reconnaît des configurations connues.</div>';
      h += '<p class="note">Pendant l\'essai 1, tu t\'es sans doute répété les lettres à voix intérieure : c\'est la boucle phonologique de la section 3.4. Pour sentir la limite sans cette aide, refais l\'essai 1 en comptant à voix haute de 3 en 3 à rebours, à partir de 100, pendant l\'affichage.</p>';
    }
    msg.innerHTML = h;
  }
  each(go, function(b){ b.addEventListener('click', function(){ start(+b.getAttribute('data-t')); }); });
  okb.addEventListener('click', check);
  inp.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); check(); } });
})();
})();
