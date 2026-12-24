'use strict';
const IslandWorld=(()=>{
  const T=HH;
  async function load(canvas,{progress=()=>{},initial='day',prefs={}}={}){
    const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false,stencil:false,premultipliedAlpha:false});
    renderer.setPixelRatio(1);
    renderer.autoClear=true;renderer.setClearColor(0x0b1f2d,0);
    const cam=new T.PerspectiveCamera(51,1,.048,1950.);
    cam.up.set(0,0,1);
    const sc=new T.Scene(),scenery=new T.Group(),rig=new T.Group(),root=new T.Group();
    root.rotation.x=Math.PI/2;rig.add(root);
    sc.add(scenery,rig);scenery.name='Island';rig.name='LinChe';
    const light=IslandLight.create(renderer,sc),u=light.uniforms;
    const film=IslandFilm.create(renderer,light,prefs);
    const stats={renderer,sc,cam,rig,scenery,film,light,frame:0,show:!prefs.empty,ev:0,loaded:false,sky:initial,dt:0,pref:prefs};
    let currentSky,scale=prefs.scale||1,stamp=0;
    const done={景物:0,材质:0,人物:0,天空:0,光影:0};
    function note(label,value){
      done[label]=value;
      const total=done.景物*.105+done.材质*.416+done.人物*.314+done.天空*.065+done.光影*.10;
      progress(label,total,done);
    }
    const adapt=prefs.adapt!==false&&typeof IslandPack!=='undefined';
    let resolution=1,viewW=1,viewH=1,sample=0,budget=0,late=0,walked=0,good=0,cooldown=1.2;
    function resetWindow(){sample=budget=late=walked=0}
    // The mobile canvas must have as many physical pixels as the film
    // pass. Leaving it at layout size downscaled every high-DPI frame twice.
    function applySize(){
      const r=scale*(stats.lensSize?1:resolution);
      const w=Math.max(1,Math.round(viewW*r)),h=Math.max(1,Math.round(viewH*r));
      if(prefs.handheld){
        if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
      }else if(canvas.width!==viewW||canvas.height!==viewH)renderer.setSize(viewW,viewH,false);
      film.size(w,h);
    }
    function detailView(active){
      if(prefs.handheld)return;
      if(active===!!stats.lensSize)return;
      stats.lensSize=active;stats.resolution=active?1:resolution;
      applySize();
      resetWindow();good=0;cooldown=.95;
    }
    function pacing(dt,moving){
      if(!adapt||prefs.adapt===false||dt<=0||dt>.14)return;
      detailView(!!stats.closeup);
      if(stats.closeup&&!prefs.handheld){
        film.uniforms.outputFx.value=prefs.fx===false?0:1;
        return;
      }
      cooldown-=dt;
      if(cooldown<=0){
        sample++;budget+=dt;
        if(dt>.026)late++;
        if(moving)walked++;
        if(budget>.72&&sample>=10){
          const ms=budget*1000/sample;
          stats.fps=Math.round(1000/ms);
          // Several missed frames in a moving window, never one loading spike.
          const phone=prefs.handheld,walking=walked*2>=sample;
          const behind=phone ? ms>(walking?31:37) :
            ms>28.5||(walking&&ms>18.8&&late>=3&&late>sample*.11);
          const floor=phone?Math.min(1,prefs.floor+(walking?0:.1)):.76;
          good=(phone?ms<(walking?20:25):ms<18.7&&late<=1)?good+1:0;
          const stable=good>=(walking?(phone?7:14):(phone?3:4));
          const next=behind?Math.max(floor,resolution-.12):
            stable?Math.min(1,resolution+.12):Math.max(floor,resolution);
          if(Math.abs(next-resolution)>.001){
            resolution=next;applySize();
            cooldown=behind?1.35:2.25;good=0;
          }
          resetWindow();
        }
      }
      stats.resolution=resolution;
      if(prefs.fx!==false)film.uniforms.outputFx.value=moving&&((stats.fps||60)<51||resolution<1)?.7:1;
    }
    function resize(w=innerWidth,h=innerHeight,ratio=scale){
      if(prefs.handheld&&(scale!==ratio||viewW!==w||viewH!==h)){
        resetWindow();good=0;cooldown=1.2;resolution=1;
      }
      scale=ratio;viewW=w;viewH=h;applySize();cam.aspect=w/h;
      cam.updateProjectionMatrix();
    }
    resize();
    const compact=typeof IslandPack!=='undefined';
    if(compact&&!prefs.empty)IslandPack.preheat?.();
    const compile=compact&&prefs.prewarm!==false&&renderer.compileAsync&&renderer.extensions.has('KHR_parallel_shader_compile');
    const post=compile?film.warm():null;
    post?.catch(()=>{});
    async function loadPlayer(){
      const player=await IslandWomen.load(t=>note('人物',t*.84));
      // Upload each PBR map while the island loads. No camera-triggered texture upload.
      const maps=new Set([player.mesh,player.face].flatMap(m=>[m.material.map,m.material.normalMap,m.material.roughnessMap]));
      for(const tex of maps){
        if(!tex)continue;
        renderer.initTexture(tex);
        if(!document.hidden)await new Promise(done=>requestAnimationFrame(done));
      }
      return player;
    }
    // Only the lead blocks boarding. The reception group has priority over
    // cast members that will not appear until later in the season.
    const reception=['g003',Tide.byRole.zhou.id,Tide.byRole.tang.id,'g007','g009','g010'];
    const guests=IslandWomen.prepare(reception);
    const [actor,stage,map]=await Promise.all([
      prefs.empty?null:loadPlayer(),
      IslandStage.build(renderer,scenery,light.material,note,prefs).then(async stage=>{
        await stage.textures();return stage;
      }),
      IslandStage.sky(initial).then(sky=>{note('天空',1);return sky}),
      light.ambient()
    ]);
    const shoes=actor?['R','L'].map(x=>actor.root.getObjectByName('foot'+x)):[];
    note('人物',1);
    if(actor){
      root.add(actor.root);
      if(typeof LinMotion!=='undefined'){
        LinMotion.attach(actor,true,renderer);
        actor.travel=stats.travel={meter:0,twist:0,ahead:0,push:0,cycle:0,contacts:0};
      }
    }
    const mirror=IslandMirror.create(renderer,sc,rig,light,stage);
    const shadows=IslandShadows.build(renderer,sc,scenery,rig,light,stage,actor,prefs);
    if(actor){light.portrait(actor);light.portrait({mesh:actor.face})}
    async function sky(key,tex){
      const st=++stamp;
      const k=tex||await IslandStage.sky(key);
      if(stamp!==st){k.dispose();return false}
      renderer.initTexture(k);k.image?.close?.();light.change(key,k);
      if(currentSky)currentSky.dispose();
      currentSky=k;stats.sky=key;shadows.buildings();return true;
    }
    function position(x,y,z,angle){
      rig.position.set(x,y,z);rig.rotation.z=angle;rig.updateMatrixWorld(true);
    }
    function shot(eye,focus,lens=28){
      cam.position.fromArray(eye);cam.lookAt(new T.Vector3().fromArray(focus));
      cam.fov=Math.atan(18./(lens*cam.aspect))*360/Math.PI;
      cam.updateProjectionMatrix();
    }
    const expose={day:.47,noon:.48,amber:.065,sunset:.5,blue:1.1};
    let elapsed=0;
    function frame(dt,walk=0,speed=1){
      pacing(dt,walk>.15);elapsed+=dt;u.seconds.value=elapsed;
      cam.updateMatrixWorld(true);
      const live=!!actor&&stats.show;
      if(actor){
        const d=Math.hypot(cam.position.x-rig.position.x,cam.position.y-rig.position.y,cam.position.z-rig.position.z-1.38);
        actor.driver?.select(live?d:10,walk>.19,!!stats.closeup);
        actor.update(dt,walk,null,speed);rig.updateMatrixWorld(true);
        u.feet.value.copy(rig.position);
        if(live){
          if(shoes[0])shoes[0].localToWorld(u.contactA.value.set(0,-.091,.068));
          if(shoes[1])shoes[1].localToWorld(u.contactB.value.set(0,-.091,.068));
        }
      }
      shadows.body(elapsed,live);
      light.practicals(rig.position);
      mirror.update(elapsed,cam,rig.position);
      rig.visible=live;
      stage.cull(cam);
      const fromLens=Math.hypot(cam.position.x-rig.position.x,cam.position.y-rig.position.y,cam.position.z-rig.position.z-1.38);
      const near=live?T.MathUtils.smoothstep(3.45-fromLens,.06,2.19):0.;
      u.beauty.value=near;
      film.uniforms.aperture.value=0; // Close-up skin detail does not require depth blur.
      film.uniforms.depthFocus.value=Math.max(.83,fromLens-.085);
      const count=film.render(sc,cam,expose[stats.sky]+stats.ev);
      stats.count=count;stats.frame++;stats.dt=dt;
      return count;
    }
    Object.assign(stats,{actor,stage,mirror,shadows,resize,detailView,pacing,skyTime:sky,position,shot,render:frame});
    // Link programmes off the critical rendering path where WebGL supports it.
    if(compile){
      const output=renderer.getRenderTarget();
      renderer.setRenderTarget(film.full);
      const ready=renderer.compileAsync(sc,cam);
      renderer.setRenderTarget(output);
      await Promise.all([post,ready]);
    }
    await sky(initial,map);
    note('材质',1);
    note('光影',.35);
    stats.loaded=true;
    stats.populate=()=>guests.then(()=>IslandWomen.prepare(Object.keys(Tide.paths).filter(k=>k!==Tide.who&&!reception.includes(k))));
    stats.details=stage.streaming?new Promise((ok,no)=>setTimeout(()=>stage.textures(true).then(ok,no),800)):Promise.resolve();
    stats.details.catch(e=>{stats.detailError=e.message;console.error(e)});
    return stats;
  }
  return {load};
})();
