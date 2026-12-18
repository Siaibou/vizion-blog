/* Fonctions pures : conversions, écriture à la Python, garde-fou. Aucune ne touche à la page. */
var ENC = (function(){
  "use strict";
  var HX = "0123456789abcdef";
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  function h2(b){ return HX.charAt(b >> 4) + HX.charAt(b & 15); }
  function bin(b, w){ var s = b.toString(2); while (s.length < w) s = '0' + s; return s; }
  function utf8(s){ return Array.prototype.slice.call(new TextEncoder().encode(s)); }
  function utf8dec(bytes){ try { return new TextDecoder('utf-8', {fatal:true}).decode(new Uint8Array(bytes)); } catch (e){ return null; } }
  function latin1(bytes){ var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return s; }
  function hexOf(bytes, sep){ return bytes.map(h2).join(sep || ''); }
  function isHexDigit(c){ return c.length === 1 && HX.indexOf(c.toLowerCase()) >= 0; }
  function isSpace(c){ return c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\x0b' || c === '\x0c'; }

  /* Même algorithme que bytes.fromhex de Python : des espaces sont permises entre les paires, pas au milieu. */
  function fromhex(s){
    var out = [], i = 0, n = s.length;
    function bad(p){
      var c = p < n ? s.charAt(p) : '', why;
      if (c === '' || isSpace(c)) why = 'Il manque un chiffre : un octet s\'écrit toujours avec deux chiffres hexadécimaux. La longueur est sans doute impaire (un 0 de tête oublié).';
      else if ((c === 'x' || c === 'X') && p > 0 && s.charAt(p - 1) === '0') why = 'bytes.fromhex n\'accepte pas le préfixe 0x : enlève-le.';
      else why = '« ' + c + ' » n\'est pas un chiffre hexadécimal (0 à 9, a à f).';
      return {err:'ValueError: non-hexadecimal number found in fromhex() arg at position ' + p, why:why};
    }
    while (i < n){
      if (isSpace(s.charAt(i))){ i++; continue; }
      if (!isHexDigit(s.charAt(i))) return bad(i);
      if (i + 1 >= n || !isHexDigit(s.charAt(i + 1))) return bad(i + 1);
      out.push(parseInt(s.substr(i, 2), 16));
      i += 2;
    }
    return {bytes:out};
  }
  function parseList(raw){
    var s = raw.replace(/[\[\]()]/g, ' ').trim();
    if (!s) return {bytes:[]};
    var parts = s.split(/[\s,;]+/).filter(function(x){ return x; }), out = [];
    for (var i = 0; i < parts.length; i++){
      if (!/^\d+$/.test(parts[i])) return {err:'« ' + parts[i] + ' » n\'est pas un entier positif.'};
      var v = parseInt(parts[i], 10);
      if (v > 255) return {err:'ValueError: bytes must be in range(0, 256)', why:v + ' ne tient pas dans un octet, qui va de 0 à 255.'};
      out.push(v);
    }
    return {bytes:out};
  }

  function b64Groups(bytes){
    var gs = [];
    for (var i = 0; i < bytes.length; i += 3){
      var g = bytes.slice(i, i + 3), n = g.length;
      var x = ((g[0] || 0) << 16) | ((g[1] || 0) << 8) | (g[2] || 0);
      var vals = [(x >> 18) & 63, (x >> 12) & 63, (x >> 6) & 63, x & 63];
      gs.push({bytes:g, n:n, vals:vals, chars:vals.map(function(v, k){ return k <= n ? B64.charAt(v) : '='; })});
    }
    return gs;
  }
  function b64enc(bytes){ return b64Groups(bytes).map(function(g){ return g.chars.join(''); }).join(''); }
  function b64dec(raw){
    var s = raw.replace(/\s+/g, '');
    if (!s) return {bytes:[], groups:[]};
    for (var i = 0; i < s.length; i++){
      var c = s.charAt(i);
      if (c !== '=' && B64.indexOf(c) < 0)
        return {err:'« ' + c + ' » ne fait pas partie de l\'alphabet Base64' + (c === '-' || c === '_' ? ' standard : c\'est un caractère de la variante base64url (section 4.8).' : '.') + ' Par défaut, base64.b64decode l\'ignorerait sans rien dire ; avec validate=True, il lève une erreur. Ce laboratoire préfère te le signaler.'};
    }
    var eq = s.indexOf('=');
    if (eq >= 0 && !/^=+$/.test(s.slice(eq))) return {err:'Le signe = ne peut apparaître qu\'à la fin.'};
    var pad = eq >= 0 ? s.length - eq : 0;
    if (pad > 2) return {err:'Il y a au plus deux = à la fin.'};
    if (s.length % 4) return {err:'Longueur ' + s.length + ' : ce n\'est pas un multiple de 4, il manque des caractères ou du remplissage. Python lève binascii.Error: Incorrect padding.'};
    var out = [], groups = [];
    for (var j = 0; j < s.length; j += 4){
      var cs = s.substr(j, 4).split(''), p = cs.filter(function(ch){ return ch === '='; }).length;
      var vals = cs.map(function(ch){ return ch === '=' ? 0 : B64.indexOf(ch); });
      var x = (vals[0] << 18) | (vals[1] << 12) | (vals[2] << 6) | vals[3];
      var bs = [(x >> 16) & 255, (x >> 8) & 255, x & 255].slice(0, 3 - p);
      var canon = p === 0 || (p === 1 ? (vals[2] & 3) === 0 : (vals[1] & 15) === 0);
      groups.push({bytes:bs, n:3 - p, vals:vals, chars:cs, canon:canon});
      out = out.concat(bs);
    }
    return {bytes:out, groups:groups};
  }

  function toBig(bytes, order){
    var seq = order === 'little' ? bytes.slice().reverse() : bytes, v = BigInt(0), k = BigInt(256);
    for (var i = 0; i < seq.length; i++) v = v * k + BigInt(seq[i]);
    return v;
  }
  function divSteps(n){
    var steps = [], m = n, k = BigInt(256), zero = BigInt(0);
    while (m > zero){ var q = m / k; steps.push({n:m, q:q, r:Number(m % k)}); m = q; }
    return steps;
  }
  function fromBig(n, len, order){
    var lsb = divSteps(n).map(function(st){ return st.r; });
    if (len !== null && len !== undefined){
      if (lsb.length > len) return {err:'OverflowError: int too big to convert', why:'Le nombre demande ' + lsb.length + ' octets, plus que les ' + len + ' imposés.'};
      while (lsb.length < len) lsb.push(0);
    }
    return {bytes:order === 'little' ? lsb : lsb.slice().reverse()};
  }
  function parseBig(raw){
    var s = raw.replace(/[\s_]/g, '');
    if (/^0x[0-9a-fA-F]+$/.test(s) || /^\d+$/.test(s)) return {n:BigInt(s)};
    if (/^-/.test(s)) return {err:'Ce laboratoire ne prend que des entiers positifs ou nuls.'};
    return {err:'Écris un entier décimal (comme 4745505) ou hexadécimal avec 0x (comme 0x486921).'};
  }

  var FLAG = /crypto[{\/]/;
  function flagLike(s){ return FLAG.test(s); }
  function bytesFlag(bytes){ return FLAG.test(latin1(bytes)); }

  function pyBytes(bytes){
    var q = (bytes.indexOf(39) >= 0 && bytes.indexOf(34) < 0) ? 34 : 39, s = '';
    for (var i = 0; i < bytes.length; i++){
      var b = bytes[i];
      if (b === 92) s += '\\\\';
      else if (b === q) s += '\\' + String.fromCharCode(q);
      else if (b === 9) s += '\\t';
      else if (b === 10) s += '\\n';
      else if (b === 13) s += '\\r';
      else if (b >= 32 && b < 127) s += String.fromCharCode(b);
      else s += '\\x' + h2(b);
    }
    return 'b' + String.fromCharCode(q) + s + String.fromCharCode(q);
  }
  function pyStr(str){
    var q = (str.indexOf("'") >= 0 && str.indexOf('"') < 0) ? '"' : "'", s = '';
    Array.from(str).forEach(function(ch){
      var c = ch.codePointAt(0);
      if (ch === '\\') s += '\\\\';
      else if (ch === q) s += '\\' + q;
      else if (ch === '\t') s += '\\t';
      else if (ch === '\n') s += '\\n';
      else if (ch === '\r') s += '\\r';
      else if (c < 32 || (c >= 127 && c <= 160) || c === 173) s += '\\x' + h2(c);
      else s += ch;
    });
    return q + s + q;
  }

  return {HX:HX, B64:B64, h2:h2, bin:bin, utf8:utf8, utf8dec:utf8dec, latin1:latin1, hexOf:hexOf, fromhex:fromhex, parseList:parseList,
          b64Groups:b64Groups, b64enc:b64enc, b64dec:b64dec, toBig:toBig, divSteps:divSteps, fromBig:fromBig, parseBig:parseBig,
          flagLike:flagLike, bytesFlag:bytesFlag, pyBytes:pyBytes, pyStr:pyStr};
})();

;

(function(){
"use strict";
var E = ENC;
var $ = function(id){ return document.getElementById(id); };
var each = function(list, fn){ Array.prototype.forEach.call(list, fn); };
function esc(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function nb(x){ var s = String(x), out = ''; for (var i = 0; i < s.length; i++){ if (i > 0 && (s.length - i) % 3 === 0) out += ' '; out += s.charAt(i); } return out; }
function grp4(s){ var out = ''; for (var i = 0; i < s.length; i++){ if (i > 0 && (s.length - i) % 4 === 0) out += ' '; out += s.charAt(i); } return out; }
function plural(n, w){ return n + ' ' + w + (n > 1 ? 's' : ''); }
function seg(id, attr, val){ each($(id).querySelectorAll('button'), function(x){ x.setAttribute('aria-pressed', x.getAttribute(attr) === String(val) ? 'true' : 'false'); }); }
var CTRL = ['NUL','SOH','STX','ETX','EOT','ENQ','ACK','BEL','BS','HT','LF','VT','FF','CR','SO','SI','DLE','DC1','DC2','DC3','DC4','NAK','SYN','ETB','CAN','EM','SUB','ESC','FS','GS','RS','US'];
function asciiName(b){ if (b < 32) return CTRL[b]; if (b === 127) return 'DEL'; if (b === 32) return 'espace'; if (b < 127) return "'" + String.fromCharCode(b) + "'"; return 'hors ASCII'; }
function guardHTML(){ return '<div class="msg meh"><p><b>Ce résultat ressemble à un flag CryptoHack</b> : il contient crypto{ ou crypto/. Le laboratoire ne l\'affiche pas. Ce défi se fait dans ton terminal Python, et ses indices sont en <a href="#p9">section 9</a>.</p></div>'; }
function errHTML(r){ return '<div class="msg ko">' + (r.why ? '<code class="py">' + esc(r.err) + '</code>' + esc(r.why) : esc(r.err)) + '</div>'; }
function decodeCell(bytes){ var t = E.utf8dec(bytes); return t === null ? '<span class="c-r">UnicodeDecodeError</span> : pas de l\'UTF-8 valide' : esc(E.pyStr(t)); }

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

/* ---------- grille Base64 : 3 octets, 24 bits, 4 caractères ---------- */
function charLabel(b){ return (b > 32 && b < 127) ? "'" + esc(String.fromCharCode(b)) + "' " : ''; }
function b64Grid(g){
  var n = g.n, h = '', i, k, s;
  var label = 'octets ' + g.bytes.map(E.h2).join(' ') + ', caractères ' + g.chars.join('');
  h += '<div class="b64" role="img" aria-label="' + esc(label) + '">';
  for (i = 0; i < 3; i++){
    if (i < n) h += '<span class="lb m y' + i + '" style="grid-column:span 8">' + charLabel(g.bytes[i]) + '0x' + E.h2(g.bytes[i]) + '</span>';
    else h += '<span class="lb no" style="grid-column:span 8">pas d\'octet</span>';
  }
  var bits = '';
  for (i = 0; i < n; i++) bits += E.bin(g.bytes[i], 8);
  for (k = 0; k < 24; k++){
    var by = Math.floor(k / 8), cut = (k % 8 === 0 && k > 0) ? ' gs' : '';
    h += by < n ? '<span class="bt y' + by + cut + '">' + bits.charAt(k) + '</span>' : '<span class="bt no' + cut + '"></span>';
  }
  var sx = g.vals.map(function(v){ return E.bin(v, 6); }).join(''), used = 6 * (n + 1);
  for (k = 0; k < 24; k++){
    var cut2 = (k % 6 === 0 && k > 0) ? ' gs' : '';
    if (k < 8 * n) h += '<span class="bt y' + Math.floor(k / 8) + cut2 + '">' + sx.charAt(k) + '</span>';
    else if (k < used) h += '<span class="bt pz' + (sx.charAt(k) === '1' ? ' bad' : '') + cut2 + '">' + sx.charAt(k) + '</span>';
    else h += '<span class="bt no' + cut2 + '"></span>';
  }
  for (s = 0; s < 4; s++){
    if (s <= n) h += '<span class="lb" style="grid-column:span 6"><b>' + g.vals[s] + '</b> → <b class="c-b">' + esc(E.B64.charAt(g.vals[s])) + '</b></span>';
    else h += '<span class="lb eqc" style="grid-column:span 6">=</span>';
  }
  return h + '</div>';
}
each(document.querySelectorAll('.b64fig'), function(el){
  var g = E.b64Groups(E.fromhex(el.getAttribute('data-hex')).bytes)[0];
  el.innerHTML = '<p class="b64t">' + esc(el.getAttribute('data-t')) + '</p>' + b64Grid(g);
});
(function(){
  var el = $('alpha'); if (!el) return;
  var h = '';
  for (var v = 0; v < 64; v++){
    var cls = v < 26 ? 'u' : (v < 52 ? 'l' : (v < 62 ? 'd' : 's'));
    h += '<span class="' + cls + '"><b>' + esc(E.B64.charAt(v)) + '</b><i>' + v + '</i></span>';
  }
  el.innerHTML = h;
})();

/* ---------- la table ASCII ---------- */
(function(){
  var root = $('ascii'); if (!root) return;
  var showCtl = false, sel = 65;
  root.innerHTML = '<p class="lbl">La table ASCII</p>'
    + '<div class="row"><label class="chk"><input type="checkbox" id="asc-ctl"> afficher les caractères de contrôle (colonnes 0 et 1)</label></div>'
    + '<div class="asc-w"><table class="asc" id="asc-t"></table></div>'
    + '<div class="legend"><span><i style="background:var(--soft-g)"></i>chiffres</span><span><i style="background:var(--soft-b)"></i>majuscules</span><span><i style="background:var(--soft-a)"></i>minuscules</span><span><i style="background:var(--card)"></i>ponctuation et symboles</span><span><i style="background:var(--paper);border-style:dashed"></i>contrôle</span></div>'
    + '<div class="asc-d" id="asc-d" aria-live="polite"></div>';
  var tab = $('asc-t'), det = $('asc-d');
  var CTRLFR = {0:'l\'octet nul. En C, il marque la fin d\'une chaîne de caractères (section 3.5).', 7:'la sonnerie (bell) : le terminal émet un bip.', 8:'le retour arrière (backspace).', 9:'la tabulation horizontale, \\t.', 10:'le saut de ligne (line feed), \\n : la fin de ligne sous Linux.', 13:'le retour chariot (carriage return), \\r : Windows termine ses lignes par \\r\\n.', 27:'l\'échappement (escape) : il commence les séquences qui colorent ton terminal.', 127:'l\'effacement (delete). Sur un ruban perforé, les sept trous percés : tous les bits à 1.'};
  var PUN = {'{':'L\'accolade ouvrante : les flags de CryptoHack ont la forme crypto{…}.', '}':'L\'accolade fermante : les flags de CryptoHack ont la forme crypto{…}.', '+':'Un des deux symboles de l\'alphabet Base64, de valeur 62 (section 4.3).', '/':'Un des deux symboles de l\'alphabet Base64, de valeur 63 (section 4.3).', '=':'Le caractère de remplissage du Base64 (section 4.5).', '\\':'L\'antislash annonce un échappement dans une chaîne Python (\\n, \\x41) : lui-même s\'écrit donc \'\\\\\'.', "'":'L\'apostrophe : dans une chaîne Python délimitée par des apostrophes, il faut l\'échapper, ou délimiter la chaîne par des guillemets.', '-':'Utilisé par la variante base64url à la place de + (section 4.8).', '_':'Utilisé par la variante base64url à la place de / (section 4.8).'};
  function cat(c){ if (c < 32 || c === 127) return 'ctl'; if (c === 32) return 'sp'; if (c >= 48 && c <= 57) return 'dig'; if (c >= 65 && c <= 90) return 'up'; if (c >= 97 && c <= 122) return 'lo'; return 'pun'; }
  function face(c){ if (c < 32) return CTRL[c]; if (c === 127) return 'DEL'; if (c === 32) return 'SP'; return esc(String.fromCharCode(c)); }
  function pyChr(c){ if (c === 9) return "'\\t'"; if (c === 10) return "'\\n'"; if (c === 13) return "'\\r'"; if (c < 32 || c === 127) return "'\\x" + E.h2(c) + "'"; if (c === 39) return '"\'"'; if (c === 92) return "'\\\\'"; return "'" + String.fromCharCode(c) + "'"; }
  function bits7(c, hl){ var s = E.bin(c, 7), out = ''; for (var i = 0; i < 7; i++){ if (i === 3) out += ' '; out += i === hl ? '<span class="bh">' + s.charAt(i) + '</span>' : s.charAt(i); } return '<span class="bits">' + out + '</span>'; }
  function rang(n){ return n === 1 ? '1<sup>re</sup>' : n + '<sup>e</sup>'; }
  function render(){
    var cols = showCtl ? [0, 1, 2, 3, 4, 5, 6, 7] : [2, 3, 4, 5, 6, 7];
    var h = '<tr><th></th>' + cols.map(function(c){ return '<th scope="col">' + c + '</th>'; }).join('') + '</tr>';
    for (var r = 0; r < 16; r++){
      h += '<tr><th scope="row">' + E.HX.charAt(r) + '</th>';
      cols.forEach(function(col){
        var c = col * 16 + r;
        h += '<td><button type="button" class="ak ' + cat(c) + '" data-c="' + c + '" aria-pressed="' + (c === sel) + '" aria-label="code ' + c + ', ' + esc(asciiName(c)) + '">' + face(c) + '</button></td>';
      });
      h += '</tr>';
    }
    tab.innerHTML = h;
    each(tab.querySelectorAll('.ak'), function(b){
      b.addEventListener('click', function(){
        sel = +b.getAttribute('data-c'); render(); detail();
        var again = tab.querySelector('[data-c="' + sel + '"]'); if (again) again.focus({preventScroll:true});
      });
    });
  }
  function detail(){
    var c = sel, k = cat(c), letter = (k === 'up' || k === 'lo'), py = esc(pyChr(c)), t;
    var big = k === 'ctl' ? face(c) : (c === 32 ? '␣' : esc(String.fromCharCode(c)));
    var h = '<div class="asc-big' + (k === 'ctl' ? ' sm' : '') + '">' + big + '</div><div>';
    h += '<p><b>code ' + c + '</b> = 0x' + E.h2(c) + ' = ' + bits7(c, letter ? 1 : -1) + '</p>';
    h += '<p class="note">colonne ' + (c >> 4) + ', ligne ' + E.HX.charAt(c & 15) + ' : les deux chiffres hexadécimaux du code</p>';
    h += '<p>Python : <code>chr(' + c + ')</code> donne <code>' + py + '</code>' + (k !== 'ctl' ? ' et <code>ord(' + py + ')</code> donne ' + c : '') + '.</p>';
    if (k === 'dig') t = 'Un chiffre : sa valeur, ' + (c - 48) + ', est le chiffre hexadécimal de droite du code. D\'où ord(' + py + ') − ord(\'0\') = ' + c + ' − 48 = ' + (c - 48) + '.';
    else if (k === 'up') t = 'Une majuscule, la ' + rang(c & 31) + ' lettre de l\'alphabet (' + c + ' &amp; 0x1f = ' + (c & 31) + '). Sa minuscule, \'' + String.fromCharCode(c + 32) + '\', vaut ' + (c + 32) + ' = 0x' + E.h2(c + 32) + ' : seul le bit souligné change, celui de poids 32.';
    else if (k === 'lo') t = 'Une minuscule, la ' + rang(c & 31) + ' lettre de l\'alphabet (' + c + ' &amp; 0x1f = ' + (c & 31) + '). Sa majuscule, \'' + String.fromCharCode(c - 32) + '\', vaut ' + (c - 32) + ' = 0x' + E.h2(c - 32) + ' : seul le bit souligné change, celui de poids 32.';
    else if (k === 'sp') t = 'L\'espace, le premier caractère imprimable. Son code, 0x20, est aussi le bit de la casse : \'a\' = \'A\' + 0x20.';
    else if (k === 'ctl') t = 'Un caractère de contrôle' + (CTRLFR[c] ? ' : ' + esc(CTRLFR[c]) : ' : il commandait le téléscripteur, et ne s\'affiche pas.');
    else t = PUN[String.fromCharCode(c)] ? esc(PUN[String.fromCharCode(c)]) : 'Un signe de ponctuation ou un symbole.';
    det.innerHTML = h + '<p>' + t + '</p></div>';
  }
  $('asc-ctl').addEventListener('change', function(){ showCtl = this.checked; if (!showCtl && sel < 32) sel = 65; render(); detail(); });
  render(); detail();
})();

/* ---------- le traducteur d'octets ---------- */
(function(){
  var root = $('trad'); if (!root) return;
  var mode = 'txt';
  var EX = {txt:'Clé AES', hex:'3925841d02dc09fbdc118597196a0b32', list:'[72, 105, 33]'};
  var LB = {txt:'texte (encodé en UTF-8)', hex:'chaîne hexadécimale', list:'liste d\'entiers de 0 à 255'};
  root.innerHTML = '<p class="lbl">Le traducteur d\'octets</p>'
    + '<div class="row"><span class="seg" id="tr-m" role="group" aria-label="Ce que tu tapes"><button type="button" data-m="txt" aria-pressed="true">texte</button><button type="button" data-m="hex" aria-pressed="false">hexadécimal</button><button type="button" data-m="list" aria-pressed="false">liste d\'entiers</button></span></div>'
    + '<div class="row"><label class="fld" style="flex:1 1 260px"><span id="tr-l">' + LB.txt + '</span><input id="tr-in" type="text" value="' + esc(EX.txt) + '" autocomplete="off" spellcheck="false"></label></div>'
    + '<div class="out" id="tr-out" aria-live="polite"></div>';
  var inp = $('tr-in'), out = $('tr-out');
  function run(){
    var raw = inp.value, r = mode === 'txt' ? {bytes:E.utf8(raw)} : (mode === 'hex' ? E.fromhex(raw) : E.parseList(raw));
    if (r.err){ out.innerHTML = errHTML(r); return; }
    var b = r.bytes, h = '';
    if (E.bytesFlag(b) && !E.flagLike(raw)){ out.innerHTML = guardHTML(); return; }
    if (!b.length){ out.innerHTML = '<div class="msg info">Rien à traduire : tape quelque chose.</div>'; return; }
    if (mode === 'txt'){
      var chars = Array.from(raw);
      h += '<p class="grpt">les caractères, et leurs octets en UTF-8</p><div class="tw"><table class="c tight bt"><tr><th>caractère</th><th>point de code</th><th>octets UTF-8</th></tr>';
      chars.slice(0, 24).forEach(function(ch){
        var cp = ch.codePointAt(0), u = E.utf8(ch);
        h += '<tr><td>' + (cp <= 32 || cp === 127 ? asciiName(cp) : esc(ch)) + '</td><td>' + cp + ' = U+' + cp.toString(16).toUpperCase().padStart(4, '0') + '</td><td class="bits">' + E.hexOf(u, ' ') + (u.length > 1 ? ' <span class="note">(' + u.length + ' octets)</span>' : '') + '</td></tr>';
      });
      if (chars.length > 24) h += '<tr><td colspan="3">… et ' + plural(chars.length - 24, 'autre caractère') + '</td></tr>';
      h += '</table></div>';
    }
    h += '<p class="grpt">les octets</p><div class="tw"><table class="c tight bt"><tr><th>n°</th><th>décimal</th><th>hexa</th><th>binaire</th><th>lecture ASCII</th></tr>';
    b.slice(0, 48).forEach(function(x, i){
      h += '<tr><td>' + i + '</td><td>' + x + '</td><td class="bits">' + E.h2(x) + '</td><td class="bits">' + grp4(E.bin(x, 8)) + '</td><td class="r">' + esc(asciiName(x)) + '</td></tr>';
    });
    if (b.length > 48) h += '<tr><td colspan="5">… et ' + plural(b.length - 48, 'autre octet') + '</td></tr>';
    h += '</table></div>';
    var pr = b.filter(function(x){ return x >= 32 && x < 127; }).length;
    h += '<div class="cv-grid"><b>longueur</b><span>' + plural(b.length, 'octet') + '</span>'
      + '<b>hexadécimal</b><span>' + E.hexOf(b) + '</span>'
      + '<b>Python</b><span>' + esc(E.pyBytes(b)) + '</span>'
      + '<b>liste</b><span>[' + b.join(', ') + ']</span>'
      + '<b>.decode()</b><span>' + decodeCell(b) + '</span>'
      + '<b>imprimables</b><span>' + pr + ' sur ' + b.length + '</span></div>';
    out.innerHTML = h;
  }
  inp.addEventListener('input', run);
  each($('tr-m').querySelectorAll('button'), function(btn){
    btn.addEventListener('click', function(){ mode = btn.getAttribute('data-m'); seg('tr-m', 'data-m', mode); $('tr-l').textContent = LB[mode]; inp.value = EX[mode]; run(); });
  });
  run();
})();

/* ---------- la machine Base64 ---------- */
(function(){
  var root = $('b64lab'); if (!root) return;
  var dir = 'enc', imode = 'txt';
  root.innerHTML = '<p class="lbl">La machine Base64</p>'
    + '<div class="row"><span class="seg" id="b6-d" role="group" aria-label="Sens"><button type="button" data-d="enc" aria-pressed="true">encoder</button><button type="button" data-d="dec" aria-pressed="false">décoder</button></span>'
    + '<span class="seg" id="b6-m" role="group" aria-label="Format de la donnée à encoder"><button type="button" data-m="txt" aria-pressed="true">texte</button><button type="button" data-m="hex" aria-pressed="false">hexadécimal</button></span></div>'
    + '<div class="row"><label class="fld" style="flex:1 1 260px"><span id="b6-l"></span><input id="b6-in" type="text" value="Hello" autocomplete="off" spellcheck="false"></label></div>'
    + '<div class="out" id="b6-out" aria-live="polite"></div>';
  var inp = $('b6-in'), out = $('b6-out');
  function ui(){
    $('b6-l').textContent = dir === 'dec' ? 'texte Base64 à décoder' : (imode === 'hex' ? 'octets à encoder, en hexadécimal' : 'texte à encoder (en UTF-8)');
    $('b6-m').hidden = dir === 'dec';
  }
  function run(){
    var raw = inp.value, h = '', r, groups, bytes, res = '';
    if (dir === 'enc'){
      r = imode === 'hex' ? E.fromhex(raw) : {bytes:E.utf8(raw)};
      if (r.err){ out.innerHTML = errHTML(r); return; }
      bytes = r.bytes; res = E.b64enc(bytes);
      if ((E.flagLike(res) || E.bytesFlag(bytes)) && !E.flagLike(raw)){ out.innerHTML = guardHTML(); return; }
      if (!bytes.length){ out.innerHTML = '<div class="msg info">Rien à encoder : base64.b64encode(b\'\') donne b\'\'.</div>'; return; }
      groups = E.b64Groups(bytes);
    } else {
      r = E.b64dec(raw);
      if (r.err){ out.innerHTML = errHTML(r); return; }
      bytes = r.bytes; groups = r.groups;
      if (E.bytesFlag(bytes) && !E.flagLike(raw)){ out.innerHTML = guardHTML(); return; }
      if (!groups.length){ out.innerHTML = '<div class="msg info">Rien à décoder.</div>'; return; }
    }
    groups.slice(0, 6).forEach(function(g, i){
      h += '<div class="b64w"><p class="b64t">groupe ' + (i + 1) + ' sur ' + groups.length + (g.n < 3 ? ' : ' + plural(g.n, 'octet') + ', avec remplissage' : '') + (g.canon === false ? ' <span class="c-r">(bits de remplissage non nuls)</span>' : '') + '</p>' + b64Grid(g) + '</div>';
    });
    if (groups.length > 6) h += '<p class="note">… et ' + plural(groups.length - 6, 'autre groupe') + ', calculés de la même façon.</p>';
    var n = bytes.length;
    if (dir === 'enc'){
      h += '<div class="cv-grid"><b>résultat</b><span>' + esc(res) + '</span><b>Python</b><span>base64.b64encode(…) donne b\'' + esc(res) + '\'</span><b>taille</b><span>' + plural(n, 'octet') + ' → 4 × ⌈' + n + '/3⌉ = ' + res.length + ' caractères</span></div>';
    } else {
      h += '<div class="cv-grid"><b>octets</b><span>' + E.hexOf(bytes, ' ') + '</span><b>Python</b><span>' + esc(E.pyBytes(bytes)) + '</span><b>.decode()</b><span>' + decodeCell(bytes) + '</span></div>';
      if (groups.some(function(g){ return g.canon === false; })) h += '<div class="msg meh">Les bits de remplissage en rouge ne sont pas tous nuls. Python décode quand même et les ignore : ce sont les deux Base64 pour les mêmes octets de la section 4.5.</div>';
    }
    out.innerHTML = h;
  }
  inp.addEventListener('input', run);
  each($('b6-d').querySelectorAll('button'), function(btn){
    btn.addEventListener('click', function(){ dir = btn.getAttribute('data-d'); seg('b6-d', 'data-d', dir); inp.value = dir === 'dec' ? 'SGVsbG8=' : (imode === 'hex' ? '414553' : 'Hello'); ui(); run(); });
  });
  each($('b6-m').querySelectorAll('button'), function(btn){
    btn.addEventListener('click', function(){ imode = btn.getAttribute('data-m'); seg('b6-m', 'data-m', imode); inp.value = imode === 'hex' ? '414553' : 'Hello'; ui(); run(); });
  });
  ui(); run();
})();

/* ---------- octets et grand entier ---------- */
(function(){
  var root = $('biglab'); if (!root) return;
  var dir = 'b2i', imode = 'txt', order = 'big';
  root.innerHTML = '<p class="lbl">Octets et grand entier</p>'
    + '<div class="row"><span class="seg" id="bg-d" role="group" aria-label="Sens"><button type="button" data-d="b2i" aria-pressed="true">octets → entier</button><button type="button" data-d="i2b" aria-pressed="false">entier → octets</button></span>'
    + '<span class="seg" id="bg-o" role="group" aria-label="Ordre des octets"><button type="button" data-o="big" aria-pressed="true">gros-boutiste</button><button type="button" data-o="little" aria-pressed="false">petit-boutiste</button></span></div>'
    + '<div class="row"><span class="seg" id="bg-m" role="group" aria-label="Format des octets"><button type="button" data-m="txt" aria-pressed="true">texte</button><button type="button" data-m="hex" aria-pressed="false">hexadécimal</button></span></div>'
    + '<div class="row"><label class="fld" style="flex:2 1 220px"><span id="bg-l"></span><input id="bg-in" type="text" value="Hi!" autocomplete="off" spellcheck="false"></label>'
    + '<label class="fld" style="flex:1 1 120px" id="bg-lw" hidden><span>longueur imposée</span><input id="bg-len" type="text" inputmode="numeric" placeholder="minimale" autocomplete="off"></label></div>'
    + '<div class="out" id="bg-out" aria-live="polite"></div>';
  var inp = $('bg-in'), lenIn = $('bg-len'), out = $('bg-out');
  function ORD(){ return "'" + order + "'"; }
  function ui(){
    $('bg-m').hidden = dir !== 'b2i';
    $('bg-lw').hidden = dir !== 'i2b';
    $('bg-l').textContent = dir === 'i2b' ? 'entier (décimal, ou hexadécimal avec 0x)' : (imode === 'hex' ? 'octets, en hexadécimal' : 'octets, tapés comme du texte (UTF-8)');
  }
  function pick(len){ return len <= 14 ? Array.from({length:len}, function(_, i){ return i; }) : [0, 1, 2, 3, 4, 5, -1, len - 4, len - 3, len - 2, len - 1]; }
  function b2i(){
    var raw = inp.value, r = imode === 'hex' ? E.fromhex(raw) : {bytes:E.utf8(raw)};
    if (r.err){ out.innerHTML = errHTML(r); return; }
    var b = r.bytes;
    if (E.bytesFlag(b) && !E.flagLike(raw)){ out.innerHTML = guardHTML(); return; }
    if (!b.length){ out.innerHTML = '<div class="msg info">Aucun octet : int.from_bytes(b\'\', ' + ORD() + ') donne 0.</div>'; return; }
    var seq = order === 'little' ? b.slice().reverse() : b, v = BigInt(0), K = BigInt(256), rows = [];
    seq.forEach(function(x){ var prev = v; v = v * K + BigInt(x); rows.push({x:x, prev:prev, v:v}); });
    var h = '<p class="grpt">méthode de Horner' + (order === 'little' ? ', en lisant les octets de droite à gauche (petit-boutiste)' : '') + ' : valeur = valeur × 256 + octet</p>';
    h += '<div class="tw"><table class="c tight bt"><tr><th>octet</th><th>calcul</th><th>valeur</th></tr>';
    pick(rows.length).forEach(function(i){
      if (i < 0){ h += '<tr><td colspan="3">… ' + plural(rows.length - 10, 'étape') + ' de plus …</td></tr>'; return; }
      var rw = rows[i];
      h += '<tr><td>' + rw.x + ' <span class="note">(' + E.h2(rw.x) + ')</span></td><td>' + nb(rw.prev) + ' × 256 + ' + rw.x + '</td><td>' + nb(rw.v) + '</td></tr>';
    });
    h += '</table></div>';
    h += '<div class="cv-grid"><b>entier</b><span>' + nb(v) + '</span><b>en hexadécimal</b><span>0x' + v.toString(16) + '</span><b>taille</b><span>' + (v > BigInt(0) ? v.toString(2).length : 0) + ' bits, ' + plural(b.length, 'octet') + '</span><b>Python</b><span>int.from_bytes(' + esc(E.pyBytes(b)) + ', ' + ORD() + ')</span></div>';
    if (order === 'big' && b[0] === 0) h += '<div class="msg meh">Le premier octet est nul : il ne change pas le nombre. Au retour, long_to_bytes le perdra (section 5.7).</div>';
    out.innerHTML = h;
  }
  function i2b(){
    var raw = inp.value, p = E.parseBig(raw);
    if (p.err){ out.innerHTML = '<div class="msg ko">' + esc(p.err) + '</div>'; return; }
    var lenRaw = lenIn.value.trim(), len = null;
    if (lenRaw){
      if (!/^\d+$/.test(lenRaw) || +lenRaw > 4096){ out.innerHTML = '<div class="msg ko">La longueur imposée doit être un entier entre 0 et 4096.</div>'; return; }
      len = +lenRaw;
    }
    var steps = E.divSteps(p.n), r = E.fromBig(p.n, len, order);
    if (r.err){ out.innerHTML = errHTML(r); return; }
    var b = r.bytes, h = '';
    if (E.bytesFlag(b) && !E.flagLike(raw)){ out.innerHTML = guardHTML(); return; }
    if (!steps.length) h += '<div class="msg info">0 n\'a aucun chiffre non nul : (0).to_bytes(0, ' + ORD() + ') donne b\'\', alors que long_to_bytes(0) donne b\'\\x00\'.</div>';
    else {
      h += '<p class="grpt">divisions successives par 256 : les restes sont les octets</p><div class="tw"><table class="c tight bt"><tr><th>division</th><th>quotient</th><th>reste</th></tr>';
      pick(steps.length).forEach(function(i){
        if (i < 0){ h += '<tr><td colspan="3">… ' + plural(steps.length - 10, 'division') + ' de plus …</td></tr>'; return; }
        var st = steps[i];
        h += '<tr><td>' + nb(st.n) + ' ÷ 256</td><td>' + nb(st.q) + '</td><td class="rest">' + st.r + ' <span class="note">(' + E.h2(st.r) + ')</span></td></tr>';
      });
      h += '</table></div>';
      h += '<p class="note" style="margin-top:0">' + (order === 'big' ? 'Gros-boutiste : on lit les restes de bas en haut ; le dernier reste est l\'octet de poids fort, il vient en premier.' : 'Petit-boutiste : on lit les restes de haut en bas ; le premier reste, l\'octet de poids faible, vient en premier.') + '</p>';
    }
    var extra = len !== null && len > steps.length ? len - steps.length : 0;
    h += '<div class="cv-grid"><b>octets</b><span>' + (b.length ? E.hexOf(b, ' ') : '(aucun)') + '</span><b>Python</b><span>' + esc(E.pyBytes(b)) + '</span><b>.decode()</b><span>' + decodeCell(b) + '</span><b>longueur</b><span>' + plural(b.length, 'octet') + (extra ? ', dont ' + plural(extra, 'octet nul') + ' ajouté' + (extra > 1 ? 's' : '') : ' : le minimum, (bit_length() + 7) // 8') + '</span></div>';
    out.innerHTML = h;
  }
  function run(){ if (dir === 'b2i') b2i(); else i2b(); }
  inp.addEventListener('input', run);
  lenIn.addEventListener('input', run);
  each($('bg-d').querySelectorAll('button'), function(btn){
    btn.addEventListener('click', function(){ dir = btn.getAttribute('data-d'); seg('bg-d', 'data-d', dir); inp.value = dir === 'i2b' ? '4745505' : (imode === 'hex' ? '486921' : 'Hi!'); lenIn.value = ''; ui(); run(); });
  });
  each($('bg-o').querySelectorAll('button'), function(btn){
    btn.addEventListener('click', function(){ order = btn.getAttribute('data-o'); seg('bg-o', 'data-o', order); run(); });
  });
  each($('bg-m').querySelectorAll('button'), function(btn){
    btn.addEventListener('click', function(){ imode = btn.getAttribute('data-m'); seg('bg-m', 'data-m', imode); inp.value = imode === 'hex' ? '486921' : 'Hi!'; ui(); run(); });
  });
  ui(); run();
})();

/* ---------- l'atelier des couches ---------- */
(function(){
  var root = $('atelier'); if (!root) return;
  var OPS = [
    {id:'encode', label:'.encode()', from:['str'], ex:'x.encode()', f:function(x){ return {t:'bytes', v:E.utf8(x.v)}; }},
    {id:'decode', label:'.decode()', from:['bytes'], ex:'x.decode()', f:function(x){ var s = E.utf8dec(x.v); return s === null ? {err:'UnicodeDecodeError: \'utf-8\' codec can\'t decode', why:'Ces octets ne sont pas de l\'UTF-8 valide : ce n\'est pas du texte (section 2.5).'} : {t:'str', v:s}; }},
    {id:'hex', label:'.hex()', from:['bytes'], ex:'x.hex()', f:function(x){ return {t:'str', v:E.hexOf(x.v)}; }},
    {id:'fromhex', label:'bytes.fromhex()', from:['str'], ex:'bytes.fromhex(x)', f:function(x){ var r = E.fromhex(x.v); return r.err ? r : {t:'bytes', v:r.bytes}; }},
    {id:'b64e', label:'base64.b64encode()', from:['bytes'], ex:'base64.b64encode(x)', f:function(x){ return {t:'bytes', v:E.utf8(E.b64enc(x.v))}; }},
    {id:'b64d', label:'base64.b64decode()', from:['str', 'bytes'], ex:'base64.b64decode(x)', f:function(x){ var r = E.b64dec(x.t === 'str' ? x.v : E.latin1(x.v)); return r.err ? {err:'binascii.Error', why:r.err} : {t:'bytes', v:r.bytes}; }},
    {id:'b2l', label:'bytes_to_long()', from:['bytes'], ex:'bytes_to_long(x)', f:function(x){ return {t:'int', v:E.toBig(x.v, 'big')}; }},
    {id:'l2b', label:'long_to_bytes()', from:['int'], ex:'long_to_bytes(x)', f:function(x){ var b = E.fromBig(x.v, null, 'big').bytes; return {t:'bytes', v:b.length ? b : [0]}; }},
    {id:'int', label:'int()', from:['str'], ex:'int(x)', f:function(x){
      if (/^\s*\d+\s*$/.test(x.v)) return {t:'int', v:BigInt(x.v.trim())};
      if (/^\s*-\d+\s*$/.test(x.v)) return {err:'(refusé par le laboratoire)', why:'Python accepte un entier négatif, mais les conversions en octets de cette page ne concernent que les entiers positifs ou nuls.'};
      return {err:'ValueError: invalid literal for int() with base 10: ' + E.pyStr(x.v), why:'int() attend des chiffres décimaux.'};
    }},
    {id:'hexn', label:'hex()[2:]', from:['int'], ex:'hex(x)[2:]', f:function(x){ return {t:'str', v:x.v.toString(16)}; }}
  ];
  var PRE = [
    {lab:'Le bon chemin (4.7)', s:'4869', ops:['fromhex', 'b64e', 'decode']},
    {lab:'Le piège des deux couches (4.7)', s:'4869', ops:['encode', 'b64e', 'decode']},
    {lab:'Aller-retour par un entier', s:'Hi!', ops:['encode', 'b2l', 'l2b', 'decode']},
    {lab:'Le piège de hex() (5.7)', s:'2570', ops:['int', 'hexn', 'fromhex']}
  ];
  root.innerHTML = '<p class="lbl">L\'atelier des couches</p>'
    + '<div class="row"><label class="fld" style="flex:1 1 240px">point de départ : un texte (str)<input id="at-in" type="text" value="4869" autocomplete="off" spellcheck="false"></label></div>'
    + '<div class="presets" id="at-pre">' + PRE.map(function(p, i){ return '<button type="button" data-p="' + i + '">' + esc(p.lab) + '</button>'; }).join('') + '</div>'
    + '<ol class="ch-h" id="at-h"></ol>'
    + '<div id="at-msg" aria-live="polite"></div>'
    + '<p class="grpt" style="margin-top:10px">applique une fonction à la valeur actuelle x</p>'
    + '<div class="ch-ops" id="at-ops">' + OPS.map(function(o){ return '<button type="button" data-o="' + o.id + '">' + esc(o.label) + '</button>'; }).join('') + '</div>'
    + '<div class="row"><button type="button" class="btn ghost" id="at-undo">Annuler la dernière étape</button><button type="button" class="btn ghost" id="at-reset">Revenir au départ</button></div>';
  var start = '4869', chain = [], msg = '';
  function opById(id){ return OPS.filter(function(o){ return o.id === id; })[0]; }
  function cur(){ return chain.length ? chain[chain.length - 1].val : {t:'str', v:start}; }
  function repr(x){ return x.t === 'str' ? E.pyStr(x.v) : (x.t === 'bytes' ? E.pyBytes(x.v) : String(x.v)); }
  function desc(x){
    if (x.t === 'bytes') return plural(x.v.length, 'octet');
    if (x.t === 'str') return plural(Array.from(x.v).length, 'caractère');
    return (x.v > BigInt(0) ? x.v.toString(2).length : 0) + ' bits';
  }
  function spoils(x){ if (E.flagLike(start)) return false; if (x.t === 'str') return E.flagLike(x.v); if (x.t === 'bytes') return E.bytesFlag(x.v); return false; }
  function line(n, label, x, current){
    return '<li' + (current ? ' class="ch-cur"' : '') + '><span class="ch-n">' + n + '</span><span><span class="ch-e">' + esc(label) + '</span><br><span class="ch-v">' + esc(repr(x)) + '</span><span class="tp ' + x.t + '">' + x.t + '</span> <span class="note">' + desc(x) + '</span></span></li>';
  }
  function render(){
    var h = line(0, 'départ : x', {t:'str', v:start}, !chain.length);
    chain.forEach(function(st, i){ h += line(i + 1, 'x = ' + st.op.ex, st.val, i === chain.length - 1); });
    $('at-h').innerHTML = h;
    $('at-msg').innerHTML = msg;
    var t = cur().t;
    each($('at-ops').querySelectorAll('button'), function(b){
      var ok = opById(b.getAttribute('data-o')).from.indexOf(t) >= 0;
      b.disabled = !ok;
      b.title = ok ? '' : 'Ne s\'applique pas à un ' + t;
    });
    $('at-undo').disabled = !chain.length;
  }
  function apply(op){
    var r = op.f(cur());
    if (r.err){ msg = errHTML(r); render(); return false; }
    if (spoils(r)){ msg = guardHTML(); render(); return false; }
    chain.push({op:op, val:r}); msg = ''; render(); return true;
  }
  function preset(k){
    var p = PRE[k];
    start = p.s; $('at-in').value = p.s; chain = []; msg = '';
    for (var i = 0; i < p.ops.length; i++){ if (!apply(opById(p.ops[i]))) break; }
    render();
  }
  each($('at-ops').querySelectorAll('button'), function(b){ b.addEventListener('click', function(){ apply(opById(b.getAttribute('data-o'))); }); });
  each($('at-pre').querySelectorAll('button'), function(b){ b.addEventListener('click', function(){ preset(+b.getAttribute('data-p')); }); });
  $('at-in').addEventListener('input', function(){ start = this.value; chain = []; msg = ''; render(); });
  $('at-undo').addEventListener('click', function(){ chain.pop(); msg = ''; render(); });
  $('at-reset').addEventListener('click', function(){ chain = []; msg = ''; render(); });
  preset(0);
})();
})();
