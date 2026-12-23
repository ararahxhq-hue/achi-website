/* The room measuring tool for interior works: sizes in, square metres out.
   The drawing is an illustration; only the areas are calculated. */
(function(){
  const $=id=>document.getElementById(id);
  const stage=$('stage2'), canvas=$('c3r'); if(!stage||!canvas) return;
  const fmt=n=>String(Math.round(n*100)/100).replace('.',',');
  let W=5,L=4,H=2.7;
  const on={paint:true,board:false,ceil:false};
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
      grid:new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.2}), frame:new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.65}) };
    const planeG=new T.PlaneGeometry(1,1), UP=new T.Vector3(0,1,0), FLAT=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);
    const root=new T.Group(); scene.add(root);
    const v=new T.Vector3(), q=new T.Quaternion(), s=new T.Vector3(), m=new T.Matrix4();
    const clamp=x=>Math.min(1,Math.max(0,x)), ease=x=>1-Math.pow(1-x,3);
    let walls=[], boards=[], boardIM=null, ceilIM=null, nx=1, nz=1, paints=[];
    const p={board:0,paint:0,ceil:0};
    let yaw=0.7, pitch=0.5, dist=12, cx=0, cy=0, cz=0, dragging=false, touched=false;

    const at=(w,t,y,d)=>v.set(w.s[0]+w.u[0]*t+w.n[0]*d, y, w.s[2]+w.u[2]*t+w.n[2]*d);
    function flatMesh(mat,w,t,y,d,sw,sh){ const o=new T.Mesh(planeG,mat); o.position.copy(at(w,t,y,d)); o.rotation.y=w.ry; o.scale.set(sw,sh,1); root.add(o); return o; }

    function rebuild(){
      while(root.children.length){ const o=root.children.pop(); if(o.isInstancedMesh&&o.dispose) o.dispose(); else if(o.geometry&&o.geometry!==planeG) o.geometry.dispose(); }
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
      fit(); go();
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
      if(seen){ const want={board:on.board?1:0, ceil:on.ceil?1:0, paint:on.paint?1:0};
        if(p.board!==want.board){ want.paint=0; if(p.paint>0) want.board=p.board; }   // the paint comes off, the sheets move, then the paint goes back on
        for(const k in p){ if(p[k]!==want[k]){ const sp=(k==='paint'?.6:.8)*dt; p[k]=p[k]<want[k]?Math.min(want[k],p[k]+sp):Math.max(want[k],p[k]-sp*(k==='paint'?2.6:1.6)); more=true; } }
        if(p.board!==(on.board?1:0)||p.paint!==(on.paint&&p.board===(on.board?1:0)?1:0)) more=true; }
      if(!touched&&!calm&&seen&&!dragging){ yaw=.7+Math.sin(t/4200)*.2; more=true; }
      draw(); if(more&&visible) kick(); }
    function kick(){ if(!raf) raf=requestAnimationFrame(t=>{ if(!last) last=t; tick(t); }); }
    function go(){ if(calm){ p.board=on.board?1:0; p.ceil=on.ceil?1:0; p.paint=on.paint?1:0; } last=0; draw(); kick(); }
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
