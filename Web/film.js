/* HDR scene resolve. Screen-space contact, planar rain reflections, multi-scale
   lens scatter, AgX roll-off. Input/output are kept linear until the final pass. */
'use strict';
const IslandFilm=(()=>{
  const T=HH;
  const vertex=`varying vec2 vUv;
    void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
  const blur=`varying vec2 vUv;
    uniform sampler2D source;
    uniform vec2 radius;
    uniform float threshold;
    vec3 one(vec2 p){
      vec3 c=texture(source,p).rgb;
      float lum=max(max(c.r,c.g),c.b);
      return min(c,vec3(7.))*mix(1.,smoothstep(.64,1.77,lum),threshold);
    }
    void main(){
      vec2 o=radius;
      vec3 b=4.*one(vUv);
      b+=one(vUv+o)+one(vUv-o)+one(vUv+vec2(o.x,-o.y))+one(vUv+vec2(-o.x,o.y));
      gl_FragColor=vec4(b*.125,1.);
    }`;
  const main=`varying vec2 vUv;
    uniform sampler2D film,dist,g1,g2,g3,g4,g5;
    uniform mat4 lens,invLens,viewWorld,clipWorld;
    uniform vec2 texel,planes,sunUV;
    uniform float exposure,night,outputFx,air,glare,depthFocus,aperture;
    uniform vec3 eye;
    float linearDepth(float z){return planes.x*planes.y/(planes.y-z*(planes.y-planes.x));}
    float noise21(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    vec3 viewPos(vec2 uv,float z){
      vec4 q=invLens*vec4(uv*2.-1.,z*2.-1.,1.);
      return q.xyz/q.w;
    }
    float yVal(vec3 c){return dot(c,vec3(.25,.65,.10));}
    vec4 depthFetch(vec2 uv){return textureLod(dist,uv,0.);}
    vec3 colorAt(vec2 uv){return textureLod(film,uv,0.).rgb;}
    vec3 resolve(vec2 p,vec3 color){
      vec3 a=colorAt(p+texel*vec2(-1.,-1.));
      vec3 b=colorAt(p+texel*vec2(1.,-1.));
      vec3 c=colorAt(p+texel*vec2(-1.,1.));
      vec3 d=colorAt(p+texel*vec2(1.,1.));
      float ya=sqrt(yVal(a)),yb=sqrt(yVal(b)),yc=sqrt(yVal(c)),yd=sqrt(yVal(d)),y=sqrt(yVal(color));
      float mi=min(y,min(min(ya,yb),min(yc,yd))),mx=max(y,max(max(ya,yb),max(yc,yd)));
      if(mx-mi<max(.023,mx*.102))return color;
      vec2 dir=vec2((yc+yd)-(ya+yb),(ya+yc)-(yb+yd));
      dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+max(.00625,.008*(ya+yb+yc+yd))),vec2(-5.),vec2(5.))*texel;
      vec3 iside=.5*(colorAt(p-.1667*dir)+colorAt(p+.1667*dir));
      vec3 outside=.5*iside+.25*(colorAt(p-.5*dir)+colorAt(p+.5*dir));
      float val=yVal(outside);
      return mix(color,(val<mi*mi||val>mx*mx)?iside:outside,.74);
    }
    vec3 neighbor(vec2 d){
      vec2 uv=vUv+d*texel;
      return viewPos(uv,depthFetch(uv).x);
    }
    float occlusion(vec3 p,float rand){
      if(-p.z>64.)return 1.;
      vec3 dx=p-neighbor(vec2(-1.,0.)),dx2=neighbor(vec2(1.,0.))-p;
      vec3 dy=p-neighbor(vec2(0.,-1.)),dy2=neighbor(vec2(0.,1.))-p;
      dx=abs(dx.z)<abs(dx2.z)?dx:dx2;dy=abs(dy.z)<abs(dy2.z)?dy:dy2;
      vec3 norm=normalize(cross(dx,dy));
      float angle=rand*6.283185;
      vec2 dir=vec2(cos(angle),sin(angle));
      float sum=0.;
      float radius=min(76.,.39*lens[1][1]/(-p.z*texel.y));
      // Retain the entire sampling radius on a busy outdoor walk. Interior
      // lighting and close-ups keep the full twelve contacts.
      int taps=outputFx<.72?8:12;
      for(int i=0;i<12;i++){
        if(i>=taps)break;
        float d=(float(i)+.47+rand*.34)/float(taps);
        vec3 q=neighbor(dir*max(1.45,d*d*radius));
        dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
        vec3 v=q-p;
        float r=dot(v,v);
        float cosine=dot(norm,v)*inversesqrt(.000021+r);
        sum+=max(0.,cosine-.126)*max(0.,1.-r*2.56);
      }
      return clamp(1.-sum*(1.74/float(taps)),.34,1.);
    }
    vec3 rainReflection(vec3 rgb,vec3 world,float mask,float rand){
      vec3 dir=normalize(world-eye);
      vec3 rd=vec3(dir.xy,-dir.z);
      vec2 jitter=vec2(sin(world.x*72.+sin(world.y*18.)),cos(world.y*39.-world.x*15.));
      rd.xy+=jitter*mix(.037,.005,mask);
      vec4 q=clipWorld*vec4(world+rd*39.,1.);
      vec3 begin=vec3(vUv,depthFetch(vUv).r);
      vec3 end=q.xyz/q.w*.5+.5;
      vec3 stepRay=end-begin;
      if(q.w<0.)return rgb;
      float prev=0.;
      for(int i=0;i<23;i++){
        float t=(float(i)+.8+rand*.44)/23.;
        t*=t;
        vec3 p=begin+t*stepRay;
        if(min(p.x,p.y)<.001||max(p.x,p.y)>.999)break;
        float depth=depthFetch(p.xy).r;
        if(depth<p.z&&depth<.999999){
          float below=prev,above=t;
          for(int j=0;j<4;j++){
            float mid=(below+above)*.5;
            vec3 a=begin+mid*stepRay;
            if(depthFetch(a.xy).r<a.z)above=mid;else below=mid;
          }
          vec3 hit=begin+above*stepRay;
          float zz=linearDepth(hit.z),real=linearDepth(depthFetch(hit.xy).r);
          if(abs(zz-real)<.46+.038*zz&&zz>length(world-eye)*.56){
            vec2 edge=min(hit.xy,1.-hit.xy);
            float fall=smoothstep(.0,.071,min(edge.x,edge.y))*smoothstep(.006,.056,above);
            float fres=.088+.91*pow(1.-abs(dir.z),4.9);
            vec3 bounce=min(vec3(4.),colorAt(hit.xy));
            return mix(rgb,bounce,fall*fres*mask*.81);
          }
        }
        prev=t;
      }
      return rgb;
    }
    vec3 bokeh(vec2 p,vec3 rgb,float depth,float rand){
      float mask=smoothstep(depthFocus+.29,depthFocus+.95,depth);
      float r=mask*aperture*.018*max(0.,1.-depthFocus/depth);
      if(r<.0007)return rgb;
      float spin=rand*6.2831853;
      vec2 dir=vec2(cos(spin),sin(spin))*vec2(texel.x/texel.y,1.);
      vec3 sum=rgb;float div=1.;
      for(int i=0;i<34;i++){
        float t=sqrt((float(i)+rand+.56)/35.);
        vec2 at=p+dir*t*r;
        float pointZ=linearDepth(depthFetch(at).x);
        float accept=smoothstep(depthFocus+.2,depthFocus+.61,pointZ);
        vec3 c=colorAt(at);
        float highlight=1.+.83*smoothstep(.56,2.63,yVal(c));
        sum+=c*highlight*accept;div+=highlight*accept;
        dir=mat2(-.737369,.67549*texel.y/texel.x,-.67549*texel.x/texel.y,-.737369)*dir;
      }
      return mix(rgb,sum/div,mask);
    }
    void main(){
      vec4 sample0=texture(film,vUv);
      float z=depthFetch(vUv).r;
      float rand=noise21(gl_FragCoord.xy);
      vec3 color=resolve(vUv,sample0.rgb);
      if(z<.999999&&outputFx>.5){
        vec3 v=viewPos(vUv,z);
        vec3 p=(viewWorld*vec4(v,1.)).xyz;
        if(outputFx>.9&&sample0.a>.06&&((abs(p.z)<.059)||(p.z<-.72)))color=rainReflection(color,p,sample0.a,rand);
        color*=occlusion(v,rand);
      }
      if(aperture>.012)color=bokeh(vUv,color,linearDepth(z),rand);
      vec3 bloom=.25*texture(g1,vUv).rgb+.28*texture(g2,vUv).rgb+.23*texture(g3,vUv).rgb+
        .16*texture(g4,vUv).rgb+.08*texture(g5,vUv).rgb;
      color+=bloom*(.095+night*.132);
      if(glare>.001){
        vec2 d=(sunUV-vUv)*vec2(texel.y/texel.x,1.);
        float glow=exp(-3.6*length(d))*glare;
        color+=vec3(1.,.746,.47)*glow*.14;
      }
      float vignette=dot(vUv-.5,vUv-.5);
      color*=exposure*(1.044-.485*vignette);
      gl_FragColor=vec4(max(color,vec3(0.)),1.);
      #include <tonemapping_fragment>
      gl_FragColor.rgb=max(vec3(0.),(gl_FragColor.rgb-.168)*1.079+.168);
      gl_FragColor.rgb=mix(vec3(yVal(gl_FragColor.rgb)),gl_FragColor.rgb,1.076);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=vec3((rand-.5)*.0042);
    }`;
  function create(renderer,light,prefs={}){
    const supports=renderer.extensions.has('EXT_color_buffer_float');
    const type=supports?T.HalfFloatType:T.UnsignedByteType;
    const samples=prefs.samples??0;
    const full=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples});
    const chain=Array.from({length:5},()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false}));
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
    const u=value=>({value});
    const half=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:blur,depthTest:false,depthWrite:false,
      uniforms:{source:u(null),radius:u(new T.Vector2()),threshold:u(1)},toneMapped:false});
    const uniforms={film:u(full.texture),dist:u(full.depthTexture),texel:u(new T.Vector2(1,1)),planes:u(new T.Vector2()),
      exposure:u(1.),depthFocus:u(4.),aperture:u(0.),outputFx:u(prefs.fx===false?0:1),lens:u(null),invLens:u(null),viewWorld:u(null),
      clipWorld:u(new T.Matrix4()),night:light.uniforms.night,eye:u(new T.Vector3()),sunUV:u(new T.Vector2()),glare:u(0.),air:u(.5)};
    for(let i=0;i<chain.length;i++)uniforms['g'+(i+1)]=u(chain[i].texture);
    const final=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:main,depthTest:false,depthWrite:false,uniforms});
    const post=new T.Mesh(geo,final),lens=new T.Camera();
    post.frustumCulled=false;
    renderer.toneMapping=T.AgXToneMapping;renderer.toneMappingExposure=1.;
    const sun=new T.Vector3();
    function size(w,h){w=Math.round(w);h=Math.round(h);full.setSize(w,h);uniforms.texel.value.set(1/w,1/h);
      chain.forEach(t=>{w=Math.max(1,w>>1);h=Math.max(1,h>>1);t.setSize(w,h)});
    }
    function render(sc,cam,ev){
      renderer.setRenderTarget(full);renderer.render(sc,cam);
      const count={...renderer.info.render};
      post.material=half;
      let source=full;
      for(let i=0;i<chain.length;i++){
        const dst=chain[i];
        half.uniforms.source.value=source.texture;
        half.uniforms.threshold.value=i===0?1:0;
        half.uniforms.radius.value.set(.938/source.width,.938/source.height);
        renderer.setRenderTarget(dst);renderer.render(post,lens);source=dst;
      }
      post.material=final;
      uniforms.lens.value=cam.projectionMatrix;uniforms.invLens.value=cam.projectionMatrixInverse;
      uniforms.viewWorld.value=cam.matrixWorld;uniforms.clipWorld.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
      uniforms.planes.value.set(cam.near,cam.far);uniforms.eye.value.copy(cam.position);
      uniforms.exposure.value=Math.pow(2,ev);
      sun.copy(light.uniforms.sunDir.value).multiplyScalar(420).add(cam.position).project(cam);
      uniforms.sunUV.value.set(sun.x*.5+.5,sun.y*.5+.5);
      uniforms.glare.value=sun.z<1.&&light.uniforms.night.value<.99?Math.max(0,1.-Math.hypot(sun.x,sun.y)*.72):0;
      renderer.setRenderTarget(null);renderer.render(post,lens);
      return count;
    }
    function warm(){
      // Link both post passes while the scene streams. Match each real output
      // type so the first frame reuses its actual shader programme.
      const original=renderer.getRenderTarget();
      try{
        renderer.setRenderTarget(chain[0]);
        const glow=renderer.compileAsync(new T.Mesh(geo,half),lens);
        renderer.setRenderTarget(null);
        return Promise.all([glow,renderer.compileAsync(post,lens)]);
      }finally{renderer.setRenderTarget(original)}
    }
    return {size,render,full,chain,uniforms,warm};
  }
  return {create};
})();
