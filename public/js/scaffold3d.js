/* The façade measuring tool: sizes in, scaffold area out, with the extras a job may need.
   The drawing is an illustration; only the areas and lengths are calculated. */
(function(){
  const $=id=>document.getElementById(id);
  const stage=$('stage'), canvas=$('c3d');
  const fmt=n=>String(Math.round(n*10)/10).replace('.',',');
  let W=18,H=12;
  // what can be added to the scaffold: [key, words for the quote, the measure shown beside it]
  const EXTRAS=[['fan','mantovana parasassi',()=>fmt(W)+' m'],['load','piano di carico'],['net','reti di protezione',()=>fmt(W*H)+' m²'],
    ['hang','ponteggio sospeso'],['life','linea vita',()=>fmt(W)+' m'],['dbl','ponteggio doppio'],['sign','segnaletica e protezioni'],['site','cantierizzazione']];
  const extra={}; EXTRAS.forEach(e=>extra[e[0]]=false);
  function showArea(){ $('marea').textContent=fmt(W*H)+' m²'; EXTRAS.forEach(e=>{ const l=$('m'+e[0]+'l'); if(l&&e[2]) l.textContent=e[2](); }); }
  function fallback(){ canvas.hidden=true; $('fb3d').hidden=false; $('dimW').hidden=true; $('dimH').hidden=true; $('mplay').hidden=true; }

  let three=null;
  try{ if(!window.THREE) throw 0; three=init(); }catch(e){ three=null; fallback(); }

  function bind(range,num,set){
    const on=v=>{ v=Math.min(+range.max,Math.max(+range.min,+v||+range.min)); range.value=v; num.value=v; set(v); showArea(); if(three) three.rebuild(false); };
    range.addEventListener('input',()=>on(range.value));
    num.addEventListener('change',()=>on(num.value));
  }
  bind($('mw'),$('mwn'),v=>W=v); bind($('mh'),$('mhn'),v=>H=v);
  $('mplay').addEventListener('click',()=>three&&three.rebuild(true));
  EXTRAS.forEach(e=>{ const b=$('m'+e[0]); if(!b) return; b.addEventListener('click',()=>{ extra[e[0]]=!extra[e[0]]; b.setAttribute('aria-pressed',String(extra[e[0]])); if(three) three.rebuild(false); }); });
  $('mgo').addEventListener('click',()=>{
    const d=$('desc'), s=$('svc'), ex=EXTRAS.filter(e=>extra[e[0]]).map(e=>e[1]+(e[2]?' '+e[2]():''));
    if(s) s.value='Ponteggi per facciate';
    if(d) d.value='Facciata: larghezza '+fmt(W)+' m, altezza '+fmt(H)+' m, superficie del ponteggio '+fmt(W*H)+' m².'+(ex.length?' Da aggiungere: '+ex.join(', ')+'.':'');
    const q=$('preventivo'); if(q) q.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  });
  showArea();

  function init(){
    const T=THREE, calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
    const scene=new T.Scene(), cam=new T.PerspectiveCamera(32,1,0.1,600);
    scene.add(new T.HemisphereLight(0xffffff,0x8a93a6,0.95));
    const sun=new T.DirectionalLight(0xffffff,0.75); sun.position.set(30,50,40); scene.add(sun);

    const M={ steel:new T.MeshLambertMaterial({color:0xf1f4fb}), brace:new T.MeshLambertMaterial({color:0xbcd0fa}), plank:new T.MeshLambertMaterial({color:0xe6c592}),
              wall:new T.MeshLambertMaterial({color:0x1f4188}), win:new T.MeshLambertMaterial({color:0x7fa2ea}), ground:new T.MeshLambertMaterial({color:0x1a3672}),
              white:new T.MeshLambertMaterial({color:0xffffff}),
              net:new T.MeshLambertMaterial({color:0xe9f0ff,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false}),
              dim:new T.LineBasicMaterial({color:0xffffff}) };

    const tubeG=new T.CylinderGeometry(1,1,1,8), boxG=new T.BoxGeometry(1,1,1), planeG=new T.PlaneGeometry(1,1);
    const root=new T.Group(); scene.add(root);
    let parts=[], meshes=[], net=null, lifts=1, loadBay=-1, cutY=0, zo=1.3, progress=0, target=0, yaw=-0.55, pitch=0.2, dist=40, cx=0, cy=0, dragging=false, touched=false;
    const UP=new T.Vector3(0,1,0), q=new T.Quaternion(), v=new T.Vector3(), s=new T.Vector3(), m=new T.Matrix4(), Q0=new T.Quaternion();
    const FAN_RUN=1.25, FAN_RISE=.7, qFan=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.atan2(FAN_RISE,FAN_RUN));
    const ex={}; EXTRAS.forEach(e=>ex[e[0]]=0);            // how far each extra has come in, 0 to 1
    const ease=x=>1-Math.pow(1-x,3);
    // the kinds of piece: tubes of a radius, or boxes
    const KINDS=[['steel',tubeG,M.steel,.05],['brace',tubeG,M.brace,.05],['pad',tubeG,M.white,.1],['plank',boxG,M.plank],['fan',boxG,M.plank],['white',boxG,M.white],['fence',boxG,M.brace]];

    function rebuild(replay){
      while(root.children.length){ const o=root.children.pop(); if(o.isInstancedMesh) o.dispose&&o.dispose(); else if(o.geometry&&o.geometry!==boxG&&o.geometry!==planeG) o.geometry.dispose(); }
      const bays=Math.max(1,Math.round(W/2.5)), bl=W/bays; lifts=Math.max(1,Math.round(H/2)); const lh=H/lifts;
      const z0=0.3, z1=1.3;
      // building
      const wall=new T.Mesh(boxG,M.wall); wall.scale.set(W,H,7); wall.position.set(W/2,H/2,-3.5); root.add(wall);
      const ground=new T.Mesh(boxG,M.ground); ground.scale.set(W+30,0.1,34); ground.position.set(W/2,-0.05,2); root.add(ground);
      const cols=Math.max(1,Math.round(W/3)), rows=Math.max(1,Math.round(H/3));
      const win=new T.InstancedMesh(boxG,M.win,cols*rows); let k=0;
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){ m.compose(v.set((i+.5)*W/cols,(j+.55)*H/rows,0.01),q.identity(),s.set(W/cols*.5,H/rows*.55,0.04)); win.setMatrixAt(k++,m); }
      root.add(win);

      parts=[];
      const tube=(ax,ay,az,bx,by,bz,level,kind,x)=>parts.push({t:kind||'steel',a:[ax,ay,az],b:[bx,by,bz],level,x});
      const box=(kind,px,py,pz,dx,dy,dz,level,x)=>parts.push({t:kind,p:[px,py,pz],d:[dx,dy,dz],level,x});
      // the scaffold itself; with "ponteggio doppio" a second row stands in front of the first
      zo=extra.dbl?z1+1:z1;                                         // the outer face, where the extras hang
      const row=(za,zb,x)=>{ for(let l=0;l<lifts;l++){ const y0=l*lh, y1=(l+1)*lh;
        for(let i=0;i<=bays;i++){ const X=i*bl;
          if(!x) tube(X,y0,za,X,y1,za,l); tube(X,y0,zb,X,y1,zb,l,0,x);     // standards
          tube(X,y1,za,X,y1,zb,l+.35,0,x);                                 // transom
          tube(X,y1,zb,X,y1+1,zb,l+.75,0,x); }                             // guard posts
        for(let i=0;i<bays;i++){ const X=i*bl;
          if(!x) tube(X,y1,za,X+bl,y1,za,l+.45); tube(X,y1,zb,X+bl,y1,zb,l+.45,0,x);   // ledgers
          tube(X,y1+1,zb,X+bl,y1+1,zb,l+.8,0,x);                                       // guardrail
          box('plank',X+bl/2,y1+.06,(za+zb)/2,bl-.06,.05,zb-za-.06,l+.6,x);
          if(i%4===(l%2?2:0)) tube(X,y0,zb,X+bl,y1,zb,l+.7,'brace',x); } } };          // face brace
      row(z0,z1); row(z1,z1+1,'dbl');
      // "ponteggio sospeso": the lower lifts go, and the rest hangs from beams on the roof
      const cut=lifts>=2?Math.max(1,Math.round(lifts*.4)):0; cutY=cut*lh;
      parts.forEach(p=>{ const low=p.a?Math.min(p.a[1],p.b[1]):p.p[1]; p.cut=low<cutY-1e-6; });
      for(let i=0;i<=bays;i++){ const X=i*bl, yb=H+1.25;
        tube(X,yb,-1.8,X,yb,zo+.12,lifts+.2,0,'hang'); tube(X,H,-1.8,X,yb,-1.8,lifts+.2,0,'hang');
        tube(X,H,z0,X,yb,z0,lifts+.2,0,'hang'); tube(X,H+1,zo,X,yb,zo,lifts+.2,0,'hang'); }
      const base=extra.hang?cutY:0;                                 // where the scaffold's foot is
      // mantovana parasassi: a sloping fan of boards along the whole front, above the passage
      const fl=Math.max(extra.hang?cut:0,Math.min(lifts,lifts>=3?2:1)), fy=fl*lh, fanLen=Math.hypot(FAN_RUN,FAN_RISE);
      loadBay=Math.floor(bays/2);
      for(let i=0;i<bays;i++){ const X=i*bl; parts.push({t:'fan',x:'fan',bay:i,p:[X+bl/2,fy+FAN_RISE/2+.05,zo+FAN_RUN/2],d:[bl-.06,.05,fanLen],level:fl+.2}); }
      for(let i=0;i<=bays;i++){ const X=i*bl, b=i===bays?i-1:i;
        parts.push({t:'steel',x:'fan',bay:b,a:[X,fy,zo],b:[X,fy+FAN_RISE,zo+FAN_RUN],level:fl+.1});
        parts.push({t:'steel',x:'fan',bay:b,a:[X,fy-.9,zo],b:[X,fy+FAN_RISE*.7,zo+FAN_RUN*.7],level:fl+.1}); }
      // piano di carico: a platform standing out from one bay, with rails on three sides
      const pl=Math.min(lifts,Math.max(1,Math.round(lifts*.6),extra.hang?cut+1:0)), py=pl*lh, x0=loadBay*bl, x1=x0+bl, z2=zo+1.9;
      const lt=(ax,ay,az,bx,by,bz,kind)=>tube(ax,ay,az,bx,by,bz,pl+.3,kind,'load');
      [x0,x1].forEach(X=>{ lt(X,extra.hang?py:0,z2,X,py+1,z2); lt(X,py,zo,X,py,z2); lt(X,py+1,zo,X,py+1,z2); lt(X,py+.5,zo,X,py+.5,z2);
        if(!extra.hang) for(let l=1;l<pl;l++) lt(X,l*lh,zo,X,l*lh,z2);
        lt(X,py-lh,zo,X,py,z2,'brace'); });
      lt(x0,py,z2,x1,py,z2); lt(x0,py+1,z2,x1,py+1,z2); lt(x0,py+.5,z2,x1,py+.5,z2);
      box('plank',(x0+x1)/2,py+.06,(zo+z2)/2,bl-.06,.05,z2-zo-.06,pl+.4,'load');
      // linea vita: posts and a line along the roof edge
      const posts=Math.max(2,Math.round(W/5)+1);
      for(let i=0;i<posts;i++){ const X=.3+i*(W-.6)/(posts-1); tube(X,H,-1,X,H+1,-1,lifts+.3,0,'life'); }
      parts.push({t:'steel',x:'life',thin:.5,a:[.3,H+.9,-1],b:[W-.3,H+.9,-1],level:lifts+.4});
      // segnaletica e protezioni: sign boards on the front, padding on the legs at street level
      for(let i=0;i<bays;i++) if(bays<3||i%3===1) box('white',i*bl+bl/2,base+1.55,zo+.07,.75,.75,.04,.6,'sign');
      if(!extra.hang) for(let i=0;i<=bays;i++) tube(i*bl,0,zo,i*bl,1.7,zo,.5,'pad','sign');
      // cantierizzazione: the site fence in front and at the sides, and the site cabin
      const zf=zo+3.6, xa=-4.2, xb=W+1.6, n=Math.max(2,Math.round((xb-xa)/2.2)), pw=(xb-xa)/n;
      for(let i=0;i<n;i++) box('fence',xa+(i+.5)*pw,1,zf,pw-.08,2,.05,.2+i/n*.6,'site');
      [xa,xb].forEach(X=>{ for(let j=0;j<2;j++) box('fence',X,1,zf*(j+.5)/2,.05,2,zf/2-.08,.3,'site'); });
      box('white',-2.9,1.2,1.9,1.7,2.4,3,.9,'site');

      meshes=KINDS.map(K=>{ const list=parts.filter(p=>p.t===K[0]), im=new T.InstancedMesh(K[1],K[2],Math.max(1,list.length));
        im.userData={list,r:K[3],box:K[1]===boxG}; im.frustumCulled=false; root.add(im); return im; });
      // reti di protezione: a light sheet over the outer face, unrolled from the top
      net=new T.Mesh(planeG,M.net); net.visible=false; root.add(net);
      // dimension lines
      const g=new T.BufferGeometry(), zd=zo+(extra.site?4.4:1.9), xd=-1.6, e=.35;
      g.setAttribute('position',new T.Float32BufferAttribute([0,0,zd,W,0,zd, 0,0,zd-e,0,0,zd+e, W,0,zd-e,W,0,zd+e, xd,0,z1,xd,H,z1, xd-e,0,z1,xd+e,0,z1, xd-e,H,z1,xd+e,H,z1],3));
      root.add(new T.LineSegments(g,M.dim));
      root.userData.dim={w:[W/2,0,zd],h:[xd,H/2,z1]};
      fit();
      target=lifts+1;
      if(replay&&!calm) progress=0; else if(calm||progress>0) progress=target;
      if(calm) for(const k in ex) ex[k]=extra[k]?1:0;
      draw(); kick();
    }
    // frame the building, with room for what stands beside or above it
    function fit(){
      const w=stage.clientWidth,h=stage.clientHeight; if(w&&h){ cam.aspect=w/h; cam.updateProjectionMatrix(); }
      const fov=cam.fov*Math.PI/180, asp=cam.aspect||1.5, side=extra.site?4.6:0, front=extra.site?1.6:0, top=(extra.hang||extra.life)?1.6:0;
      cx=W/2-side/2; cy=(H+top-front*.4)/2;
      dist=Math.max((H+top+front+5)/2/Math.tan(fov/2),(W+side+front+7)/2/Math.tan(fov/2)/asp)*1.04+3;
    }
    function gate(p){ let k=1;
      if(p.x){ k=ease(ex[p.x]); if(p.x==='fan'&&p.bay===loadBay) k*=1-ease(ex.load); }   // the fan opens where the platform stands
      if(p.cut) k*=1-ease(ex.hang);
      return k; }
    function place(){
      for(const im of meshes){ const list=im.userData.list, r=im.userData.r;
        list.forEach((p,i)=>{
          const f=Math.min(1,Math.max(0,(progress-p.level)*1.6))*gate(p);
          if(im.userData.box){ m.compose(v.set(p.p[0],p.p[1]+(1-f)*(p.t==='fan'?.8:1.2),p.p[2]),p.t==='fan'?qFan:Q0,s.set(p.d[0]*f,p.d[1]*f,p.d[2]*f)); }
          else{ const ax=p.a,bx=p.b, rr=r*(p.thin||1); v.set(bx[0]-ax[0],bx[1]-ax[1],bx[2]-ax[2]); const len=v.length(); q.setFromUnitVectors(UP,v.normalize());
            s.set(rr*f,len*f,rr*f); v.set(ax[0]+(bx[0]-ax[0])*f/2,ax[1]+(bx[1]-ax[1])*f/2,ax[2]+(bx[2]-ax[2])*f/2); m.compose(v,q,s); }
          im.setMatrixAt(i,m);
        });
        im.count=list.length; im.instanceMatrix.needsUpdate=true;
      }
      if(net){ const built=Math.min(1,Math.max(0,progress/(lifts+1))), k=ease(ex.net)*built, bottom=cutY*ease(ex.hang), h=(H+1-bottom)*k;
        net.visible=k>0; net.scale.set(W,Math.max(.001,h),1); net.position.set(W/2,H+1-h/2,zo+.07); }
    }
    function label(el,p,txt){ v.set(p[0],p[1],p[2]).project(cam); const w=stage.clientWidth,h=stage.clientHeight;
      el.style.transform='translate(-50%,-50%) translate('+((v.x+1)/2*w).toFixed(1)+'px,'+((1-v.y)/2*h).toFixed(1)+'px)'; el.textContent=txt; }
    function draw(){
      const w=stage.clientWidth,h=stage.clientHeight; if(!w||!h) return;
      if(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio())){ renderer.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); }
      cam.position.set(cx+Math.sin(yaw)*Math.cos(pitch)*dist, cy+Math.sin(pitch)*dist, Math.cos(yaw)*Math.cos(pitch)*dist);
      cam.lookAt(cx,cy,0); place(); renderer.render(scene,cam);
      const d=root.userData.dim; if(d){ label($('dimW'),d.w,fmt(W)+' m'); label($('dimH'),d.h,fmt(H)+' m'); }
    }
    let raf=0, seen=false, last=0;
    function tick(t){ raf=0; const dt=Math.min(.05,(t-last)/1000||0); last=t; let more=false;
      if(seen&&progress<target){ progress=Math.min(target,progress+dt*Math.max(2.2,target/2.4)); more=true; }
      if(seen) for(const k in ex){ const want=extra[k]?1:0; if(ex[k]!==want){ ex[k]=ex[k]<want?Math.min(want,ex[k]+dt*1.4):Math.max(want,ex[k]-dt*2.4); more=true; } }
      if(!touched&&!calm&&seen&&!dragging){ yaw=-0.55+Math.sin(t/4200)*0.16; more=true; }
      draw(); if(more&&visible) kick(); }
    function kick(){ if(!raf){ raf=requestAnimationFrame(t=>{ if(!last) last=t; tick(t); }); } }
    let visible=false;
    new IntersectionObserver(es=>{ visible=es[0].isIntersecting; if(visible){ seen=true; last=0; kick(); } },{threshold:.25}).observe(stage);
    new ResizeObserver(()=>{ fit(); draw(); }).observe(stage);
    // drag to turn (vertical swipes still scroll the page)
    let px=0,py=0;
    canvas.addEventListener('pointerdown',e=>{ dragging=true; touched=true; px=e.clientX; py=e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove',e=>{ if(!dragging) return; yaw=Math.max(-1.25,Math.min(1.25,yaw-(e.clientX-px)*0.006)); pitch=Math.max(0.03,Math.min(0.9,pitch+(e.clientY-py)*0.004)); px=e.clientX; py=e.clientY; draw(); });
    const end=()=>{ dragging=false; }; canvas.addEventListener('pointerup',end); canvas.addEventListener('pointercancel',end);
    canvas.addEventListener('keydown',e=>{ if(e.key==='ArrowLeft'||e.key==='ArrowRight'){ touched=true; yaw=Math.max(-1.25,Math.min(1.25,yaw+(e.key==='ArrowLeft'?-.1:.1))); draw(); } });
    canvas.tabIndex=0;
    cam.aspect=(stage.clientWidth||3)/(stage.clientHeight||2);
    rebuild(false);
    return {rebuild};
  }
})();
