/* Water reflection from a camera mirrored in the mean sea plane. The capture
   reuses the actual hulls, rope work, boulders and opposite shoreline. */
'use strict';
const IslandMirror=(()=>{
  const T=HH,water=-.872;
  function create(renderer,scene,rig,lighting,stage){
    const u=lighting.uniforms;
    const buffer=new T.WebGLRenderTarget(window.IslandPhone?512:928,window.IslandPhone?288:522,{
      type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
      minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true
    });
    const cam=new T.PerspectiveCamera();cam.up.set(0,0,1);
    const waterline=new T.Plane(new T.Vector3(0,0,1),.91),clip=new T.Plane();
    const eye=new T.Vector3(),dir=new T.Vector3(),q=new T.Vector3();
    const saved=new T.Color(),here=new T.Vector3(0,0,-100),look=new T.Vector3();
    let last=-1;
    u.mirrorFrame.value=buffer.texture;
    renderer.setRenderTarget(buffer);renderer.clear();renderer.setRenderTarget(null);
    function update(clock,main,point){
      const coast=Math.max(-point.y-23.,Math.abs(point.x)-32.,point.y-22.);
      if(coast<0){u.surfaceView.value=0;return}
      u.surfaceView.value=T.MathUtils.smoothstep(coast,0,6);
      main.getWorldDirection(dir);
      const changed=main.position.distanceToSquared(here)>.0014||dir.distanceToSquared(look)>.0004;
      if(clock-last<(changed?.038:.124))return;
      here.copy(main.position);look.copy(dir);last=clock;
      eye.copy(main.position);eye.z=2*water-eye.z;dir.z*=-1;
      cam.position.copy(eye);cam.lookAt(q.copy(eye).add(dir));
      cam.fov=Math.min(104,main.fov*1.16);cam.near=.059;cam.far=1980.;cam.aspect=main.aspect;
      cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
      // Clip at the waterline before rasterization. The reflected eye is below
      // it. At this vertical FOV (<=104 degrees) the slope is <1.63 per unit
      // of camera depth, so z'=plane-w lies within [-w,w] above the water.
      clip.copy(waterline).applyMatrix4(cam.matrixWorldInverse);
      const m=cam.projectionMatrix.elements,n=clip.normal;
      m[2]=n.x;m[6]=n.y;m[10]=n.z+1;m[14]=clip.constant;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      u.mirrorVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
      stage.cull(cam,false,false,true);
      lighting.background.visible=false;rig.visible=false;u.mirrorPass.value=1;
      renderer.getClearColor(saved);
      const alpha=renderer.getClearAlpha();
      renderer.setClearColor(0,0);renderer.setRenderTarget(buffer);renderer.render(scene,cam);
      renderer.setRenderTarget(null);renderer.setClearColor(saved,alpha);
      lighting.background.visible=true;u.mirrorPass.value=0;
    }
    return {update,buffer};
  }
  return {create};
})();
