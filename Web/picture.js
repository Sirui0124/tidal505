/* Mobile output size and optional on-island details. A quality preference
   belongs to the device, never to a character, chapter or save slot. */
'use strict';
const CampPicture=(()=>{
  const modes={
    lite:{label:'流畅',ratio:1.36,limit:620000,floor:.82},
    auto:{label:'均衡',ratio:1.78,limit:920000,floor:.68},
    sharp:{label:'清晰',ratio:2.6,limit:2170000,floor:.73}
  };
  const slot='tide505.phone.picture';
  const small=()=>navigator.deviceMemory>0&&navigator.deviceMemory<=2;
  let option=small()?'lite':'auto';
  try{
    const prev=localStorage.getItem(slot);
    if(Object.hasOwn(modes,prev))option=prev;
  }catch(_){}
  function settings(){
    const q=modes[option];
    const modest=option==='auto'&&small();
    return {handheld:true,floor:q.floor,
      scale:Math.min(devicePixelRatio||1,modest?1.62:q.ratio,
        Math.sqrt((modest?860000:q.limit)/(innerWidth*innerHeight)))};
  }
  function menu(){
    const items=Object.entries(modes).map(([k,q])=>'<button data-click="picture:'+k+
      '" aria-pressed="'+(k===option)+'">'+q.label+'</button>').join('');
    return '<section class="picture" aria-label="手机画质"><strong>画质</strong>'+items+'</section>';
  }
  function choose(key){
    if(!Object.hasOwn(modes,key))return false;
    option=key;
    try{localStorage.setItem(slot,key)}catch(_){}
    return true;
  }
  // One diffuse map at a time. The normal maps and mesh coordinates stay
  // identical. The active scene keeps its first texture if the transfer fails.
  const base=['timber','teak','palm'],more=[...base,'cement','sand'];
  function stream(P){
    if(!window.IslandPhone||!window.IslandLAN||window.islandTake)return;
    const done=new Set(),world=P.W;
    if(!window.IslandMobileAssets?.length)return;
    let active=false,retryAt=0;
    const allowed=()=>{
      const net=navigator.connection;
      if(option==='lite'||document.hidden||P.err||!P.s||P.mode==='home'||P.mode==='show'||P.mode==='act')return false;
      if(option==='auto'&&(small()||net?.saveData||/2g/.test(net?.effectiveType||'')))return false;
      return !(navigator.onLine===false&&!window.IslandDelivery?.status.ready);
    };
    const idle=async()=>{
      if(window.requestIdleCallback)await new Promise(ok=>requestIdleCallback(ok,{timeout:1200}));
      else await new Promise(ok=>setTimeout(ok,110));
      await new Promise(ok=>requestAnimationFrame(ok));
    };
    async function batch(){
      if(active||!allowed()||performance.now()<retryAt)return;
      active=true;
      try{
        const candidates=option==='sharp'?more:base;
        for(const name of candidates){
          if(done.has(name)||!window.IslandMobileAssets.includes('D_'+name))continue;
          await idle();
          if(!allowed()||option!=='sharp'&&!base.includes(name))break;
          const mats=[...world.stage.mats.values()].filter(m=>m.userData.type===name);
          if(!mats.length)continue;
          const next=await LocalIsland.texture('D_'+name,HH.SRGBColorSpace,true,true);
          try{
            await idle();
            if(!allowed()||option!=='sharp'&&!base.includes(name)){next.dispose();break}
            world.renderer.initTexture(next);
            const old=new Set(mats.map(m=>m.uniforms.colorMap.value));
            for(const m of mats)m.uniforms.colorMap.value=next;
            for(const map of old)map.dispose();
            done.add(name);
          }catch(error){next.dispose();throw error}
          finally{next.image?.close?.()}
          await new Promise(ok=>setTimeout(ok,265));
        }
      }catch(_){
        retryAt=performance.now()+30000;
      }finally{active=false}
    }
    world.mobileMaps=done;
    // A cut, hidden tab or a metered network can postpone an upgrade.
    // Only retry after play resumes. No permanent timer in the background.
    let nextAt=0;
    P.refine=()=>{
      if(!active&&P.time>=nextAt&&done.size<(option==='sharp'?more:base).length){
        nextAt=P.time+3;
        batch();
      }
    };
  }
  return {settings,choose,menu,stream};
})();
