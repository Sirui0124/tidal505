'use strict';
const IslandShadows=(()=>{
  const T=HH;
  function target(size,span){
    const depth=new T.DepthTexture(size,size,T.UnsignedIntType);
    depth.minFilter=depth.magFilter=T.LinearFilter;
    depth.compareFunction=T.LessEqualCompare;
    const dst=new T.WebGLRenderTarget(size,size,{depthTexture:depth,format:T.RedFormat,type:T.UnsignedByteType,
      generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
    const cam=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.04,245.);
    cam.up.set(0,0,1);
    function update(dir,o,pv){
      cam.position.copy(o).addScaledVector(dir,107);
      cam.lookAt(o);cam.updateMatrixWorld(true);
      pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    }
    return {dst,depth,cam,size,span,update};
  }
  function build(renderer,world,scenery,rig,light,stage,actor,prefs={}){
    const u=light.uniforms;
    const limit=renderer.capabilities.maxTextureSize;
    const vista=target(Math.min(limit,prefs.sunSize||5120),109.);
    const detail=target(512,2.56);
    // Visitors move independently of Lin. They must never be baked into the plaza.
    const guests=new T.Group();
    guests.name='Plaza visitors';world.add(guests);
    const center=new T.Vector3(0,-9,3),focus=new T.Vector3();
    renderer.setRenderTarget(detail.dst);renderer.clear();renderer.setRenderTarget(null);
    u.sunDepth.value=vista.depth;u.actorDepth.value=detail.depth;
    u.shadowTexel.value=1/vista.size;u.shadowUnit.value=vista.span/vista.size;
    const depth=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false});
    const motion=new T.MeshDepthMaterial({side:T.FrontSide,colorWrite:false});
    if(actor){
      const ap=actor.mesh.material.onBeforeCompile;
      motion.onBeforeCompile=(shader,renderer)=>ap(shader,renderer);
      motion.customProgramCacheKey=()=>'motion-shadow-047';
    }
    function hide(){
      light.background.visible=false;world.overrideMaterial=depth;
      renderer.setRenderTarget(vista.dst);renderer.clear();
    }
    function reset(){
      renderer.setRenderTarget(null);world.overrideMaterial=null;
      light.background.visible=true;scenery.visible=true;rig.visible=!!actor;guests.visible=true;
    }
    function buildings(){
      vista.update(u.sunDir.value,center,u.sunVP.value);
      stage.cull(vista.cam,true);
      hide();rig.visible=false;guests.visible=false;scenery.visible=true;
      if(u.night.value<.999)renderer.render(world,vista.cam);
      reset();
    }
    let previous=-5,oldX=-1000,oldY=-1000;
    function body(elapsed,show){
      u.actor.value=show?1:0;
      if(!show||!actor||u.night.value>=.999)return;
      // A travelling body can outrun a cached shadow by several centimetres
      // before the very next frame. The white back panel then alternates
      // between sun and shade. Draw the cheap rig on the very same pose.
      const limit=prefs.shadowEvery??(actor.driver?0:.061);
      const moved=Math.abs(rig.position.x-oldX)+Math.abs(rig.position.y-oldY);
      if(elapsed-previous<limit&&moved<.106)return;
      previous=elapsed;oldX=rig.position.x;oldY=rig.position.y;
      const partner=guests.children[0],near=partner&&partner.position.distanceToSquared(rig.position)<12;
      const zoom=near?.47:1;
      if(detail.cam.zoom!==zoom){detail.cam.zoom=zoom;detail.cam.updateProjectionMatrix()}
      focus.copy(rig.position);
      if(near)focus.lerp(partner.position,.5);
      focus.z+=.91;
      detail.update(u.sunDir.value,focus,u.actorVP.value);
      renderer.setRenderTarget(detail.dst);renderer.clear();
      // The private uniform palette only belongs to Lin. With a second skeleton
      // in this pass use Three's per-object skinning, including rigid accessories.
      const parcel=actor.parcel?.visible?actor.parcel:null,cup=actor.cup;
      const face=actor.face,faceMat=face.material;
      const body=actor.mesh,hq=body.geometry,skin=body.material,cloth=parcel?.material,paper=cup?.material;
      scenery.visible=false;light.background.visible=false;rig.visible=true;
      if(near)world.overrideMaterial=depth;
      else if(parcel||cup){
        body.material=motion;face.material=motion;
        if(parcel)parcel.material=depth;
        if(cup)cup.material=depth;
      }else world.overrideMaterial=motion;
      guests.visible=!!near;
      if(actor.driver?.levels.far)body.geometry=actor.driver.levels.far;
      try{renderer.render(world,detail.cam)}
      finally{
        body.geometry=hq;
        if(parcel||cup){body.material=skin;face.material=faceMat}
        if(parcel)parcel.material=cloth;
        if(cup)cup.material=paper;
        reset();
      }
    }
    return {buildings,body,vista,detail,guests};
  }
  return {build};
})();
