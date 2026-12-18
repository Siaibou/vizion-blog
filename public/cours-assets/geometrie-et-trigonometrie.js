(function(){
  var cx=170, cy=160, R=115, r=30;
  function $(id){return document.getElementById(id);}
  var rng=$('uc-range'); if(!rng) return;
  var radEx={0:'0',30:'π/6',45:'π/4',60:'π/3',90:'π/2',120:'2π/3',135:'3π/4',150:'5π/6',180:'π',210:'7π/6',225:'5π/4',240:'4π/3',270:'3π/2',300:'5π/3',315:'7π/4',330:'11π/6',360:'2π'};
  var mag={0:'1',30:'√3/2',45:'√2/2',60:'1/2',90:'0'};
  var tmag={0:'0',30:'√3/3',45:'1',60:'√3'};
  function fmt(v){ if(Math.abs(v)<5e-4) v=0; return v.toFixed(3).replace('.',',').replace('-','−'); }
  function set(el,a){ for(var k in a) el.setAttribute(k,a[k]); }
  function show(el,on){ el.style.display = on ? '' : 'none'; }
  function refA(d){ var a=d%180; return a<=90 ? a : 180-a; }
  function withApprox(ex,v){ return (ex.indexOf('√')>-1 || ex.indexOf('/')>-1) ? ex+' ≈ '+fmt(v) : ex; }
  function upd(d){
    var t=d*Math.PI/180, c=Math.cos(t), s=Math.sin(t);
    var mx=cx+R*c, my=cy-R*s;
    set($('uc-om'),{x1:cx,y1:cy,x2:mx,y2:my});
    set($('uc-cos'),{x1:cx,y1:cy,x2:mx,y2:cy});
    set($('uc-sin'),{x1:mx,y1:cy,x2:mx,y2:my});
    set($('uc-mk'),{x1:mx,y1:my,x2:cx,y2:my});
    set($('uc-m'),{cx:mx,cy:my});
    set($('uc-ml'),{x:cx+(R+18)*c, y:cy-(R+18)*s+5});
    var hl=$('uc-hl'); set(hl,{x:mx, y: s>=0 ? cy+18 : cy-8}); show(hl, Math.abs(c)>0.12);
    var kl=$('uc-kl'); set(kl,{x: c>=0 ? cx-8 : cx+8, y:my+5, 'text-anchor': c>=0 ? 'end':'start'}); show(kl, Math.abs(s)>0.12);
    var arc=$('uc-arc');
    if(d<0.5){ arc.setAttribute('d',''); }
    else if(d>359.5){ arc.setAttribute('d','M'+(cx+r)+','+cy+' A'+r+','+r+' 0 1 0 '+(cx-r)+','+cy+' A'+r+','+r+' 0 1 0 '+(cx+r)+','+cy); }
    else { arc.setAttribute('d','M'+(cx+r)+','+cy+' A'+r+','+r+' 0 '+(d>180?1:0)+' 0 '+(cx+r*c)+','+(cy-r*s)); }
    var ok=Math.abs(c)>1e-6 && Math.abs(s/c)<=1.35;
    ['uc-it','uc-mt','uc-t','uc-tl'].forEach(function(id){ show($(id), ok); });
    if(ok){
      var ty=cy-R*(s/c);
      set($('uc-it'),{x1:cx+R,y1:cy,x2:cx+R,y2:ty});
      set($('uc-mt'),{x1:mx,y1:my,x2:cx+R,y2:ty});
      set($('uc-t'),{cx:cx+R,cy:ty});
      set($('uc-tl'),{x:cx+R+9,y:ty+5});
    }
    var rem = Object.prototype.hasOwnProperty.call(radEx,d);
    $('r-ang').textContent = rem ? (d+'° = '+radEx[d]+' rad') : (d+'° ≈ '+fmt(t)+' rad');
    if(rem){
      var ra=refA(d), cm=mag[ra], sm=mag[90-ra];
      var cs=(c<-1e-9 && cm!=='0')?'−':'', ss=(s<-1e-9 && sm!=='0')?'−':'';
      $('r-cos').textContent = withApprox(cs+cm,c);
      $('r-sin').textContent = withApprox(ss+sm,s);
      if(Math.abs(c)<1e-9){ $('r-tan').textContent='indéfinie (cos θ = 0)'; }
      else { var tm=tmag[ra], ts=(s*c<-1e-9 && tm!=='0')?'−':''; $('r-tan').textContent = withApprox(ts+tm,s/c); }
    } else {
      $('r-cos').textContent='≈ '+fmt(c);
      $('r-sin').textContent='≈ '+fmt(s);
      $('r-tan').textContent = Math.abs(c)<1e-9 ? 'indéfinie' : '≈ '+fmt(s/c);
    }
  }
  rng.addEventListener('input',function(e){ upd(+e.target.value); });
  var bs=document.querySelectorAll('#uc .presets button');
  for(var i=0;i<bs.length;i++){ bs[i].addEventListener('click',function(){ rng.value=this.getAttribute('data-d'); upd(+rng.value); }); }
  upd(+rng.value);
})();
