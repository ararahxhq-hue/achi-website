/* The room measuring tool for interior works: sizes in, square metres out.
   The drawing is an illustration; only the areas are calculated. */
(function(){
  const $=id=>document.getElementById(id);
  const stage=$('stage2'), canvas=$('c3r'); if(!stage||!canvas) return;
  const fmt=n=>String(Math.round(n*100)/100).replace('.',',');
  let W=5,L=4,H=2.7;
  const on={paint:true,board:false,ceil:false,furn:false,decor:false};
  const floorA=()=>W*L, wallA=()=>2*(W+L)*H;
  function show(){
    $('rarea').textContent=fmt(floorA())+' m²';
    $('rm-paint').textContent=fmt(wallA()+floorA())+' m²';
    $('rm-board').textContent=fmt(wallA())+' m²';
    $('rm-ceil').textContent=fmt(floorA())+' m²';
  }
  function fallback(){ canvas.hidden=true; $('fb3r').hidden=false; ['rdW','rdL','rdH'].forEach(i=>$(i).hidden=true); const h=stage.querySelector('.hint'); if(h) h.hidden=true; }

  let three=null;
  try{ if(!window.THREE) throw 0; three=init(); }catch(e){ three=null; fallback(); }

  function bind(range,num,set){
    const lo=+range.min, hi=+range.max;
    const use=(v,fromNum)=>{ v=Math.round(Math.min(hi,Math.max(lo,+String(v).replace(',','.')||lo))*100)/100; range.value=v; if(!fromNum||+num.value!==v) num.value=v; set(v); show(); if(three) three.rebuild(); };
    range.addEventListener('input',()=>use(range.value,false));
    num.addEventListener('change',()=>use(num.value,true));
  }
  bind($('rw'),$('rwn'),v=>W=v); bind($('rl'),$('rln'),v=>L=v); bind($('rh'),$('rhn'),v=>H=v);
  Object.keys(on).forEach(k=>{ const b=$('rj-'+k); b.addEventListener('click',()=>{ on[k]=!on[k]; b.setAttribute('aria-pressed',String(on[k])); if(three) three.go(); }); });
  $('rgo').addEventListener('click',()=>{
    const d=$('desc'), s=$('svc'), jobs=[];
    if(on.paint) jobs.push('tinteggiatura di pareti e soffitto '+fmt(wallA()+floorA())+' m²');
    if(on.board) jobs.push('cartongesso sulle pareti '+fmt(wallA())+' m²');
    if(on.ceil) jobs.push('controsoffitto '+fmt(floorA())+' m²');
    if(on.furn) jobs.push('arredamento');
    if(on.decor) jobs.push("decorazione d'interni");
    if(s) s.value='Lavori interni e finiture';
    if(d) d.value='Stanza: larghezza '+fmt(W)+' m, lunghezza '+fmt(L)+' m, altezza '+fmt(H)+' m, superficie '+fmt(floorA())+' m².'+(jobs.length?' Lavori: '+jobs.join('; ')+'.':'');
    const q=$('preventivo'); if(q) q.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  });
  show();

  function init(){
    const T=THREE, calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
    const scene=new T.Scene(), cam=new T.PerspectiveCamera(32,1,0.1,400);
    scene.add(new T.HemisphereLight(0xffffff,0x8a93a6,0.9));
    const sun=new T.DirectionalLight(0xffffff,0.55); scene.add(sun);
    const M={ floor:new T.MeshLambertMaterial({color:0x1a3672}), wall:new T.MeshLambertMaterial({color:0x4168b8}),
      board:new T.MeshLambertMaterial({color:0xbfcdea}), paint:new T.MeshLambertMaterial({color:0xffffff}),
      edge:new T.MeshBasicMaterial({color:0xffffff}), door:new T.MeshLambertMaterial({color:0x16306b}), win:new T.MeshLambertMaterial({color:0x9fbaf0}),
      ceil:new T.MeshLambertMaterial({color:0x8fb0f5,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false}),
      sofa:new T.MeshLambertMaterial({color:0x8fb0f5}), wood:new T.MeshLambertMaterial({color:0xe6c592}), cloth:new T.MeshLambertMaterial({color:0xbcd0fa}), rug:new T.MeshLambertMaterial({color:0x5f86d6}),
      grid:new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.2}), frame:new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.65}) };
    const planeG=new T.PlaneGeometry(1,1), boxG=new T.BoxGeometry(1,1,1), cylG=new T.CylinderGeometry(.5,.5,1,18), ballG=new T.SphereGeometry(.5,14,10), KEEP=[planeG,boxG,cylG,ballG], UP=new T.Vector3(0,1,0), FLAT=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);
    const root=new T.Group(); scene.add(root);
    const v=new T.Vector3(), q=new T.Quaternion(), s=new T.Vector3(), m=new T.Matrix4();
    const clamp=x=>Math.min(1,Math.max(0,x)), ease=x=>1-Math.pow(1-x,3);
    let walls=[], boards=[], boardIM=null, ceilIM=null, nx=1, nz=1, paints=[], things=[];
    const p={board:0,paint:0,ceil:0,furn:0,decor:0};
    let yaw=0.7, pitch=0.5, dist=12, cx=0, cy=0, cz=0, dragging=false, touched=false;

    const at=(w,t,y,d)=>v.set(w.s[0]+w.u[0]*t+w.n[0]*d, y, w.s[2]+w.u[2]*t+w.n[2]*d);
    function flatMesh(mat,w,t,y,d,sw,sh){ const o=new T.Mesh(planeG,mat); o.position.copy(at(w,t,y,d)); o.rotation.y=w.ry; o.scale.set(sw,sh,1); root.add(o); return o; }

    function rebuild(){
      while(root.children.length){ const o=root.children.pop(); if(o.isInstancedMesh&&o.dispose) o.dispose(); else if(o.geometry&&KEEP.indexOf(o.geometry)<0) o.geometry.dispose(); }
      walls=[ {s:[0,0,0],u:[1,0,0],n:[0,0,1],ry:0,len:W}, {s:[W,0,0],u:[0,0,1],n:[-1,0,0],ry:-Math.PI/2,len:L},
              {s:[W,0,L],u:[-1,0,0],n:[0,0,-1],ry:Math.PI,len:W}, {s:[0,0,L],u:[0,0,-1],n:[1,0,0],ry:Math.PI/2,len:L} ];
      // floor with a one-metre grid
      const floor=new T.Mesh(planeG,M.floor); floor.quaternion.copy(FLAT); floor.scale.set(W,L,1); floor.position.set(W/2,0,L/2); root.add(floor);
      const gp=[]; for(let x=1;x<W;x++) gp.push(x,.01,0,x,.01,L); for(let z=1;z<L;z++) gp.push(0,.01,z,W,.01,z);
      const gg=new T.BufferGeometry(); gg.setAttribute('position',new T.Float32BufferAttribute(gp,3)); root.add(new T.LineSegments(gg,M.grid));
      // the room's edges, so its size reads even where the near walls are cut away
      const fp=[0,0,0,W,0,0, W,0,0,W,0,L, W,0,L,0,0,L, 0,0,L,0,0,0, 0,H,0,W,H,0, W,H,0,W,H,L, W,H,L,0,H,L, 0,H,L,0,H,0, 0,0,0,0,H,0, W,0,0,W,H,0, W,0,L,W,H,L, 0,0,L,0,H,L];
      const fg=new T.BufferGeometry(); fg.setAttribute('position',new T.Float32BufferAttribute(fp,3)); root.add(new T.LineSegments(fg,M.frame));
      walls.forEach(w=>flatMesh(M.wall,w,w.len/2,H/2,0,w.len,H));
      // a door and a window, for scale (not deducted from the areas)
      const dh=Math.min(2.1,H-.2), dt=Math.min(W-.75,Math.max(.75,W*.72)); flatMesh(M.door,walls[0],dt,dh/2,.07,.9,dh);
      const ww=Math.min(1.4,L-.9), wy=Math.min(1.5,H*.56); flatMesh(M.win,walls[3],L/2,wy,.07,ww,Math.min(1.1,H*.42));
      // plasterboard sheets, 1.2 m wide
      boards=[]; walls.forEach(w=>{ const n=Math.max(1,Math.ceil(w.len/1.2)), bw=w.len/n; for(let i=0;i<n;i++) boards.push({w,t:(i+.5)*bw,bw}); });
      boardIM=new T.InstancedMesh(planeG,M.board,boards.length); boardIM.frustumCulled=false; root.add(boardIM);
      // paint: one coat sweeping along each wall, with a bright leading edge
      paints=walls.map(w=>({w,coat:flatMesh(M.paint,w,0,H/2,.05,.001,H),edge:flatMesh(M.edge,w,0,H/2,.06,.07,H)}));
      // false ceiling: 60 cm tiles on a grid, a little under the real ceiling
      nx=Math.max(1,Math.ceil(W/.6)); nz=Math.max(1,Math.ceil(L/.6));
      ceilIM=new T.InstancedMesh(planeG,M.ceil,nx*nz); ceilIM.frustumCulled=false; root.add(ceilIM);
      furnish(dt,ww,wy);
      fit(); go();
    }
    // furniture and decor, placed by the room's size: an illustration, not a layout
    function furnish(dt,ww,wy){
      things=[];
      const add=(k,mat,x,y,z,dx,dy,dz,g,need)=>{ const o=new T.Mesh(g||boxG,mat); o.visible=false; root.add(o); things.push({k,o,need,p:[x,y,z],d:[dx,dy,dz]}); };
      const legs=(x,z,dx,dz,h)=>{ [-1,1].forEach(a=>[-1,1].forEach(b=>add('furn',M.wood,x+a*(dx/2-.05),h/2,z+b*(dz/2-.05),.05,h,.05))); };
      // sofa on the back wall, between the corner and the door
      const free=dt-.45, sw=Math.min(2.2,Math.max(.6,free-.45)), sx=Math.max(free/2,sw/2+.2), deep=L>=2.8;
      const dine=W>=4.5&&L>=4, tx=Math.min(W-1.55,sx+sw/2+2.2), tz=Math.min(L-1.4,3.6);   // the table stays near the sofa, so a large room does not scatter them
      add('furn',M.sofa,sx,.26,.56,sw,.36,.88); add('furn',M.sofa,sx,.55,.2,sw,.5,.2);
      [-1,1].forEach(a=>add('furn',M.sofa,sx+a*(sw/2-.09),.42,.56,.18,.4,.88));
      if(sw>=1.4) [-1,1].forEach(a=>add('decor',M.paint,sx+a*sw*.22,.58,.37,.42,.3,.12,0,'furn')); else add('decor',M.paint,sx,.58,.37,.36,.3,.12,0,'furn');
      if(deep){ const tw=Math.min(1,sw*.55); add('decor',M.rug,sx,.012,.95+Math.min(1.6,L-1.4)/2,Math.min(sw+.3,sx*2-.1,dine?2*(tx-.85-sx):9),.02,Math.min(1.6,L-1.4));
        add('furn',M.wood,sx,.36,1.7,tw,.05,.55); legs(sx,1.7,tw,.55,.34); }
      // pictures over the sofa
      const py=Math.min(1.55,H-.55);
      (sw>=1.4?[-.42,.42]:[0]).forEach(a=>{ add('decor',M.door,sx+a,py,.1,.6,.74,.04); add('decor',M.win,sx+a,py,.125,.46,.6,.02); });
      // a lamp between the sofa and the door, a plant on the other side of the door
      const lx=sx+sw/2+.28; if(lx+.18<free){ add('decor',M.paint,lx,.015,.32,.3,.03,.3,cylG); add('decor',M.paint,lx,.75,.32,.035,1.5,.035,cylG); add('decor',M.wood,lx,1.56,.32,.36,.3,.36,cylG); }
      const px=dt+.45+.4; if(px+.3<W){ add('decor',M.paint,px,.2,.35,.34,.4,.34,cylG); add('decor',M.sofa,px,.66,.35,.52,.56,.52,ballG); add('decor',M.sofa,px,1.02,.35,.36,.42,.36,ballG); }
      // curtains and their rod at the window
      const top=wy+Math.min(1.1,H*.42)/2+.2, ch=top-.05;
      [-1,1].forEach(a=>add('decor',M.cloth,.11,.05+ch/2,L/2+a*(ww/2+.12),.06,ch,.38)); add('decor',M.paint,.11,top+.03,L/2,.04,.04,Math.min(ww+.9,L-.1));
      // a bookcase beside the window, with its books
      const bw=Math.min(1.6,L/2-ww/2-.5), bh=Math.min(1.9,H-.4);
      if(bw>=.7){ const bz=Math.min(L-.15-bw/2,L/2+ww/2+.45+bw/2); add('furn',M.wood,.275,bh/2,bz,.35,bh,bw); for(let i=1;i<=3;i++) add('decor',M.paint,.455,bh*i/4,bz,.02,.2,bw-.2,0,'furn'); }
      // a table and four chairs where the room leaves the space
      if(dine){
        add('furn',M.wood,tx,.74,tz,1.5,.05,.85); legs(tx,tz,1.5,.85,.72);
        [-1,1].forEach(a=>[-1,1].forEach(b=>{ add('furn',M.sofa,tx+a*.4,.23,tz+b*.68,.42,.46,.42); add('furn',M.sofa,tx+a*.4,.7,tz+b*.87,.42,.5,.05); })); }
    }
    function fit(){
      const w=stage.clientWidth||3, h=stage.clientHeight||2; cam.aspect=w/h; cam.updateProjectionMatrix();
      cx=W/2; cy=H*.46; cz=L/2;
      const fv=cam.fov*Math.PI/180, fh=2*Math.atan(Math.tan(fv/2)*cam.aspect);
      dist=.5*Math.hypot(W,L,H)/Math.sin(Math.min(fv,fh)/2)*.93;
      dist=Math.max(dist,(H*.54+.3)/Math.tan(fv/2));
    }
    function place(){
      const N=boards.length;
      boards.forEach((b,i)=>{ const f=ease(clamp((p.board-i/N*.7)/.3));
        at(b.w,b.t,H*f/2,.03+(1-f)*.5); q.setFromAxisAngle(UP,b.w.ry); s.set(Math.max(.0001,(b.bw-.035)*f),Math.max(.0001,H*f),1); m.compose(v,q,s); boardIM.setMatrixAt(i,m); });
      boardIM.instanceMatrix.needsUpdate=true; boardIM.visible=p.board>0;
      paints.forEach((o,k)=>{ const f=clamp(p.paint*4-k), len=o.w.len;
        o.coat.visible=f>0; o.coat.scale.set(Math.max(.001,len*f),H,1); o.coat.position.copy(at(o.w,len*f/2,H/2,.05));
        o.edge.visible=f>0&&f<1; o.edge.position.copy(at(o.w,len*f,H/2,.06)); });
      const yc=H-Math.min(.3,H*.1), tw=W/nx, tl=L/nz;
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){ const f=ease(clamp((p.ceil-(i+j)/(nx+nz)*.7)/.3));
        v.set((i+.5)*tw,yc+(1-f)*.9,(j+.5)*tl); s.set(Math.max(.0001,(tw-.05)*f),Math.max(.0001,(tl-.05)*f),1); m.compose(v,FLAT,s); ceilIM.setMatrixAt(i*nz+j,m); }
      ceilIM.instanceMatrix.needsUpdate=true; ceilIM.visible=p.ceil>0;
      const cnt={furn:0,decor:0}, idx={furn:0,decor:0}; things.forEach(t=>cnt[t.k]++);
      things.forEach(t=>{ let f=ease(clamp((p[t.k]-idx[t.k]++/cnt[t.k]*.6)/.4)); if(t.need) f*=ease(clamp(p[t.need]));   // books and cushions need their furniture
        t.o.visible=f>0; t.o.position.set(t.p[0],t.p[1]+(1-f)*.6,t.p[2]); t.o.scale.set(Math.max(.0001,t.d[0]*f),Math.max(.0001,t.d[1]*f),Math.max(.0001,t.d[2]*f)); });
    }
    function label(el,x,y,z,txt){ v.set(x,y,z).project(cam); const w=stage.clientWidth,h=stage.clientHeight;
      el.style.transform='translate(-50%,-50%) translate('+((v.x+1)/2*w).toFixed(1)+'px,'+((1-v.y)/2*h).toFixed(1)+'px)'; el.textContent=txt; }
    function draw(){
      const w=stage.clientWidth,h=stage.clientHeight; if(!w||!h) return;
      const pr=renderer.getPixelRatio();
      if(canvas.width!==Math.round(w*pr)||canvas.height!==Math.round(h*pr)){ renderer.setSize(w,h,false); fit(); }
      const ox=Math.sin(yaw)*Math.cos(pitch)*dist, oy=Math.sin(pitch)*dist, oz=Math.cos(yaw)*Math.cos(pitch)*dist;
      cam.position.set(cx+ox,cy+oy,cz+oz); cam.lookAt(cx,cy,cz);
      sun.position.set(ox-oz*.45,oy+dist*.5,oz+ox*.45);
      place(); renderer.render(scene,cam);
      const nearZ=oz>0?L:0, nearX=ox>0?W:0;
      label($('rdW'),W/2,0,nearZ,fmt(W)+' m'); label($('rdL'),nearX,0,L/2,fmt(L)+' m'); label($('rdH'),W-nearX,H/2,L-nearZ,fmt(H)+' m');
    }
    let raf=0, seen=false, visible=false, last=0;
    function tick(t){ raf=0; const dt=Math.min(.05,(t-last)/1000||0); last=t; let more=false;
      if(seen){ const want={board:on.board?1:0, ceil:on.ceil?1:0, paint:on.paint?1:0, furn:on.furn?1:0, decor:on.decor?1:0};
        if(p.board!==want.board){ want.paint=0; if(p.paint>0) want.board=p.board; }   // the paint comes off, the sheets move, then the paint goes back on
        for(const k in p){ if(p[k]!==want[k]){ const sp=(k==='paint'?.6:.8)*dt; p[k]=p[k]<want[k]?Math.min(want[k],p[k]+sp):Math.max(want[k],p[k]-sp*(k==='paint'?2.6:1.6)); more=true; } }
        if(p.board!==(on.board?1:0)||p.paint!==(on.paint&&p.board===(on.board?1:0)?1:0)) more=true; }
      if(!touched&&!calm&&seen&&!dragging){ yaw=.7+Math.sin(t/4200)*.2; more=true; }
      draw(); if(more&&visible) kick(); }
    function kick(){ if(!raf) raf=requestAnimationFrame(t=>{ if(!last) last=t; tick(t); }); }
    function go(){ if(calm){ for(const k in p) p[k]=on[k]?1:0; } last=0; draw(); kick(); }
    new IntersectionObserver(es=>{ visible=es[0].isIntersecting; if(visible){ seen=true; last=0; kick(); } },{threshold:.25}).observe(stage);
    new ResizeObserver(()=>{ fit(); draw(); }).observe(stage);
    // drag to turn (vertical swipes still scroll the page)
    let px=0,py=0;
    canvas.addEventListener('pointerdown',e=>{ dragging=true; touched=true; px=e.clientX; py=e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove',e=>{ if(!dragging) return; yaw-=(e.clientX-px)*.006; pitch=Math.max(.2,Math.min(1.15,pitch+(e.clientY-py)*.004)); px=e.clientX; py=e.clientY; draw(); });
    const end=()=>{ dragging=false; }; canvas.addEventListener('pointerup',end); canvas.addEventListener('pointercancel',end);
    canvas.addEventListener('keydown',e=>{ if(e.key==='ArrowLeft'||e.key==='ArrowRight'){ touched=true; yaw+=e.key==='ArrowLeft'?-.12:.12; draw(); } });
    canvas.tabIndex=0;
    rebuild();
    return {rebuild,go};
  }
})();
