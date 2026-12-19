(function(){
  const svg=document.getElementById('itmap'); if(!svg) return;
  const stage=document.getElementById('mapstage'), pin=document.getElementById('pin'), lab=document.getElementById('pinlab');
  const msn=document.getElementById('msn'), mss=document.getElementById('mss'), go=document.getElementById('msgo');
  const paths=[...svg.querySelectorAll('path')], rows=[...document.querySelectorAll('button.rrow')];
  let cur='lazio';
  function status(p){ return p.classList.contains('base')?'base operativa':p.classList.contains('on')?'operiamo qui':'su richiesta'; }
  function pick(id){ cur=id;
    paths.forEach(p=>p.classList.toggle('sel',p.dataset.r===id));
    rows.forEach(r=>r.classList.toggle('sel',r.dataset.r===id));
    const p=svg.querySelector('[data-r="'+id+'"]'); msn.textContent=p.dataset.n; mss.textContent=status(p); }
  paths.forEach(p=>{ p.setAttribute('tabindex','0'); p.setAttribute('role','button'); p.setAttribute('aria-label',p.dataset.n+', '+status(p));
    p.addEventListener('click',()=>pick(p.dataset.r)); p.addEventListener('mouseenter',()=>pick(p.dataset.r));
    p.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); pick(p.dataset.r); } }); });
  rows.forEach(r=>{ r.addEventListener('click',()=>pick(r.dataset.r)); r.addEventListener('mouseenter',()=>pick(r.dataset.r)); r.addEventListener('focus',()=>pick(r.dataset.r)); });
  go.addEventListener('click',()=>{ const d=document.getElementById('desc'); if(!d) return; const t='Regione: '+msn.textContent+'.';
    d.value=d.value.replace(/^Regione: [^.]*\.\s*/,''); d.value=t+(d.value?' '+d.value:''); });
  // Rome pin: place from the map's own outline (west of Sardegna, east of Puglia, north of Trentino, south of Calabria)
  function merc(lat){ return Math.log(Math.tan(Math.PI/4+lat*Math.PI/360)); }
  function bb(id){ return svg.querySelector('[data-r="'+id+'"]').getBBox(); }
  let px=0, py=0;
  try{ const sa=bb('sardinia'), ap=bb('apulia'), tr=bb('trentino-south-tyrol'), ca=bb('calabria');
    const x0=sa.x, x1=ap.x+ap.width, y0=tr.y, y1=ca.y+ca.height;
    px=x0+(12.48-8.13)/(18.52-8.13)*(x1-x0);
    py=y0+(merc(47.09)-merc(41.9))/(merc(47.09)-merc(37.92))*(y1-y0);
    pin.setAttribute('transform','translate('+px+','+py+')'); pin.style.display=''; lab.style.display='';
  }catch(e){}
  function placeLab(){ if(!px) return; const pt=svg.createSVGPoint(); pt.x=px; pt.y=py; const m=svg.getScreenCTM(); if(!m) return;
    const s=pt.matrixTransform(m), r=stage.getBoundingClientRect(); lab.style.left=(s.x-r.left)+'px'; lab.style.top=(s.y-r.top)+'px'; }
  placeLab(); window.addEventListener('resize',placeLab); if(window.ResizeObserver) new ResizeObserver(placeLab).observe(stage);
  // reveal: regions appear from north to south when the map scrolls into view
  const calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!calm&&window.IntersectionObserver){ svg.classList.add('pre');
    const sorted=paths.slice().sort((a,b)=>a.getBBox().y-b.getBBox().y);
    const io=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)){ io.disconnect(); svg.classList.remove('pre');
      sorted.forEach((p,i)=>{ p.style.opacity='0'; setTimeout(()=>{ p.style.opacity=''; },60*i); }); } },{threshold:.25});
    io.observe(svg); }
  pick('lazio');
})();
