(function(){
  const $=id=>document.getElementById(id);
  const stage=$('stage'), canvas=$('c3d');
  const fmt=n=>String(Math.round(n*10)/10).replace('.',',');
  let W=18,H=12;
  function showArea(){ $('marea').textContent=fmt(W*H)+' m²'; }
  function fallback(){ canvas.hidden=true; $('fb3d').hidden=false; $('dimW').hidden=true; $('dimH').hidden=true; $('mplay').hidden=true; }

  let three=null;
  try{ if(!window.THREE) throw 0; three=init(); }catch(e){ fallback(); }

  function bind(range,num,set){
    const on=v=>{ v=Math.min(+range.max,Math.max(+range.min,+v||+range.min)); range.value=v; num.value=v; set(v); showArea(); if(three) three.rebuild(false); };
    range.addEventListener('input',()=>on(range.value));
    num.addEventListener('change',()=>on(num.value));
  }
  bind($('mw'),$('mwn'),v=>W=v); bind($('mh'),$('mhn'),v=>H=v);
  $('mplay').addEventListener('click',()=>three&&three.rebuild(true));
  $('mgo').addEventListener('click',()=>{
    const d=$('desc'), s=$('svc');
    if(s) s.value='Ponteggi per facciate';
    if(d) d.value='Facciata: larghezza '+fmt(W)+' m, altezza '+fmt(H)+' m, superficie del ponteggio '+fmt(W*H)+' m².';
    const q=$('preventivo'); if(q) q.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  });
  showArea();

  function init(){
    const T=THREE, calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
    const scene=new T.Scene(), cam=new T.PerspectiveCamera(32,1,0.1,600);
    const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    const dark=()=>{const c=new T.Color(css('--bg'));return c.r+c.g+c.b<1.2};
    scene.add(new T.HemisphereLight(0xffffff,0x8a93a6,0.95));
    const sun=new T.DirectionalLight(0xffffff,0.75); sun.position.set(30,50,40); scene.add(sun);

    const M={ steel:new T.MeshLambertMaterial(), brace:new T.MeshLambertMaterial(), plank:new T.MeshLambertMaterial(),
              wall:new T.MeshLambertMaterial(), win:new T.MeshLambertMaterial(), ground:new T.MeshLambertMaterial(),
              dim:new T.LineBasicMaterial() };
    function paint(){
      M.steel.color.set(0xf1f4fb); M.brace.color.set(0xbcd0fa); M.plank.color.set(0xe6c592);
      M.wall.color.set(0x1f4188); M.win.color.set(0x7fa2ea); M.ground.color.set(0x1a3672);
      M.dim.color.set(0xffffff); }
    paint();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{paint();draw()});
    new MutationObserver(()=>{paint();draw()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

    const tubeG=new T.CylinderGeometry(1,1,1,8), boxG=new T.BoxGeometry(1,1,1);
    const root=new T.Group(); scene.add(root);
    let parts=[], meshes=[], lifts=1, progress=0, target=0, yaw=-0.55, pitch=0.2, dist=40, cx=0, cy=0, dragging=false, touched=false;
    const UP=new T.Vector3(0,1,0), q=new T.Quaternion(), v=new T.Vector3(), s=new T.Vector3(), m=new T.Matrix4();

    function rebuild(replay){
      while(root.children.length){ const o=root.children.pop(); if(o.isInstancedMesh) o.dispose&&o.dispose(); else if(o.geometry&&o.geometry!==boxG) o.geometry.dispose(); }
      const bays=Math.max(1,Math.round(W/2.5)), bl=W/bays; lifts=Math.max(1,Math.round(H/2)); const lh=H/lifts;
      const z0=0.3, z1=1.3, r=0.05;
      // building
      const wall=new T.Mesh(boxG,M.wall); wall.scale.set(W,H,7); wall.position.set(W/2,H/2,-3.5); root.add(wall);
      const ground=new T.Mesh(boxG,M.ground); ground.scale.set(W+30,0.1,34); ground.position.set(W/2,-0.05,2); root.add(ground);
      const cols=Math.max(1,Math.round(W/3)), rows=Math.max(1,Math.round(H/3));
      const win=new T.InstancedMesh(boxG,M.win,cols*rows); let k=0;
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){ m.compose(v.set((i+.5)*W/cols,(j+.55)*H/rows,0.01),q.identity(),s.set(W/cols*.5,H/rows*.55,0.04)); win.setMatrixAt(k++,m); }
      root.add(win);
      // scaffold parts: tube(a,b,level,kind) / plank
      parts=[];
      const tube=(ax,ay,az,bx,by,bz,level,kind)=>parts.push({t:kind||'steel',a:[ax,ay,az],b:[bx,by,bz],level});
      for(let l=0;l<lifts;l++){
        const y0=l*lh, y1=(l+1)*lh;
        for(let i=0;i<=bays;i++){ const x=i*bl;
          tube(x,y0,z0,x,y1,z0,l); tube(x,y0,z1,x,y1,z1,l);       // standards
          tube(x,y1,z0,x,y1,z1,l+.35);                             // transom
        }
        for(let i=0;i<bays;i++){ const x=i*bl;
          tube(x,y1,z0,x+bl,y1,z0,l+.45); tube(x,y1,z1,x+bl,y1,z1,l+.45);   // ledgers
          tube(x,y1+1,z1,x+bl,y1+1,z1,l+.8);                                 // guardrail
          parts.push({t:'plank',p:[x+bl/2,y1+.06,(z0+z1)/2],d:[bl-.06,.05,z1-z0-.06],level:l+.6});
          if(i%4===(l%2?2:0)) tube(x,y0,z1,x+bl,y1,z1,l+.7,'brace');          // face brace
        }
        for(let i=0;i<=bays;i++) tube(i*bl,y1,z1,i*bl,y1+1,z1,l+.75);        // guard posts
      }
      const mk=(geo,mat,list)=>{ const im=new T.InstancedMesh(geo,mat,Math.max(1,list.length)); im.userData.list=list; im.frustumCulled=false; root.add(im); return im; };
      meshes=[ mk(tubeG,M.steel,parts.filter(p=>p.t==='steel')), mk(tubeG,M.brace,parts.filter(p=>p.t==='brace')), mk(boxG,M.plank,parts.filter(p=>p.t==='plank')) ];
      meshes.forEach(im=>im.userData.r=r);
      // dimension lines
      const g=new T.BufferGeometry(), zd=3.2, xd=-1.6, e=.35;
      g.setAttribute('position',new T.Float32BufferAttribute([0,0,zd,W,0,zd, 0,0,zd-e,0,0,zd+e, W,0,zd-e,W,0,zd+e, xd,0,z1,xd,H,z1, xd-e,0,z1,xd+e,0,z1, xd-e,H,z1,xd+e,H,z1],3));
      root.add(new T.LineSegments(g,M.dim));
      root.userData.dim={w:[W/2,0,zd],h:[xd,H/2,z1]};
      // camera fit
      cx=W/2; cy=H/2; const fov=cam.fov*Math.PI/180, asp=cam.aspect||1.5;
      dist=Math.max((H+5)/2/Math.tan(fov/2),(W+7)/2/Math.tan(fov/2)/asp)*1.04+3;
      target=lifts+1;
      if(replay&&!calm) progress=0; else if(calm||progress>0) progress=target;
      draw(); kick();
    }
    function place(){
      for(const im of meshes){ const list=im.userData.list, r=im.userData.r;
        list.forEach((p,i)=>{
          const f=Math.min(1,Math.max(0,(progress-p.level)*1.6));
          if(p.t==='plank'){ m.compose(v.set(p.p[0],p.p[1]+(1-f)*1.2,p.p[2]),q.identity(),s.set(p.d[0]*f,p.d[1]*f,p.d[2]*f)); }
          else{ const ax=p.a,bx=p.b; v.set(bx[0]-ax[0],bx[1]-ax[1],bx[2]-ax[2]); const len=v.length(); q.setFromUnitVectors(UP,v.normalize());
            s.set(r*f,len*f,r*f); v.set(ax[0]+(bx[0]-ax[0])*f/2,ax[1]+(bx[1]-ax[1])*f/2,ax[2]+(bx[2]-ax[2])*f/2); m.compose(v,q,s); }
          im.setMatrixAt(i,m);
        });
        im.count=list.length; im.instanceMatrix.needsUpdate=true;
      }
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
      if(!touched&&!calm&&seen&&!dragging){ yaw=-0.55+Math.sin(t/4200)*0.16; more=true; }
      draw(); if(more&&visible) kick(); }
    function kick(){ if(!raf){ raf=requestAnimationFrame(t=>{ if(!last) last=t; tick(t); }); } }
    let visible=false;
    new IntersectionObserver(es=>{ visible=es[0].isIntersecting; if(visible){ seen=true; last=0; kick(); } },{threshold:.25}).observe(stage);
    new ResizeObserver(()=>{ rebuildFit(); }).observe(stage);
    function rebuildFit(){ const w=stage.clientWidth,h=stage.clientHeight; if(!w||!h) return; cam.aspect=w/h; cam.updateProjectionMatrix();
      const fov=cam.fov*Math.PI/180; dist=Math.max((H+5)/2/Math.tan(fov/2),(W+7)/2/Math.tan(fov/2)/cam.aspect)*1.04+3; draw(); }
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
