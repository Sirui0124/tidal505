/* Linear HDR lighting. Nine irradiance coefficients integrated from the same
   spherical skies as Cycles. The moving clouds, water, highlights and wetness
   are evaluated in world units, with a shared sun and exposure. */
'use strict';
const IslandLight=(()=>{
  const T=HH;
  const vertex=`
    attribute float matId;
    uniform float seconds;
    varying vec3 posW;
    varying vec3 normW;
    flat varying float slot;
    varying vec2 st;
    void main(){
      slot=matId;
      #if defined(HAS_MAP) || defined(OCEAN)
        st=uv;
      #else
        st=vec2(0.);
      #endif
      mat4 world=modelMatrix;
      #ifdef USE_INSTANCING
        world*=instanceMatrix;
      #endif
      vec3 p=(world*vec4(position,1.)).xyz;
      normW=mat3(world)*normal;
      #ifdef SAIL
        float shift=world[3].x*.103+world[3].y*.038;
        float flick=sin(seconds*1.69+shift);
        p.z+=.075*sin(seconds*1.54+shift)+.011*flick*position.x;
        p.xy+=.019*flick*position.z*world[1].xy;
        p.x+=sin(seconds*.283+shift)*.27;
      #endif
      #ifdef WIND
        float weight=clamp(.015*dot(position,position)+.001,0.,.24);
        float breeze=sin(seconds*1.46+p.x*.678+p.y*.162)+.43*sin(seconds*2.73+p.y*.92+p.z*.81);
        p+=weight*(vec3(.26,.15,-.09)*breeze+vec3(.024,-.054,.039)*sin(4.31*seconds+p.y*6.));
      #endif
      #ifdef SPLASH
        float ph=seconds*23.-length(position.xy)*15.+position.z*2.2;
        float radial=length(position.xy);
        float w=smoothstep(.79,2.46,radial);
        p.xy+=vec2(cos(ph),sin(ph*1.13))*(.0015+.005*w);
        p.z+=w*(.004+.023*smoothstep(2.32,2.6,radial))*sin(ph*1.32);
      #endif
      #ifdef OCEAN
        float q=clamp(1.-(abs(p.x)+abs(p.y))*.0005,0.,1.);
        p.z+=q*(.029*sin(p.y*2.93+p.x*.83-seconds*2.92)+.021*sin(p.y*3.81-p.x*.47-seconds*3.31));
      #endif
      posW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`;
  const env=`
    const float PI=3.14159265359;
    float sat(float x){return clamp(x,0.,1.);}
    float pow5(float x){float a=x*x;return a*a*x;}
    uniform float seconds,night,skyYaw,skyPower;
    uniform vec3 sunDir,sunColor,floorBounce;
    uniform sampler2D skyMap;
    vec3 skyLight(vec3 dir,float mip){
      vec2 uvSky=vec2(.5-(atan(dir.y,dir.x)+skyYaw)*.1591549431,.5+asin(clamp(dir.z,-1.,1.))*.3183098862);
      ${typeof IslandPack==='undefined'?'return textureLod(skyMap,uvSky,mip).rgb*skyPower;':'return max(vec3(0.),exp2(textureLod(skyMap,uvSky,mip).rgb*9.5)-1.)*(skyPower*.125);'}
    }
    vec3 haze(vec3 dir, float dist){
      vec3 air=skyLight(normalize(vec3(dir.xy,max(.033,dir.z))),5.);
      return mix(min(air,vec3(1.25)),vec3(.43,.56,.73)*(.73-.54*night),.25);
    }
    vec3 perspectiveAir(vec3 c,vec3 viewDir,float dist){
      float fall=1.-exp(-max(0.,dist-4.)*.0012);
      return mix(c,haze(-viewDir,dist),min(fall,.98));
    }
  `;
  const irradiance=`
    uniform vec3 sh[9];
    vec3 indirect(vec3 n){
      vec3 light=.886226925*sh[0]+1.02332671*(n.y*sh[1]+n.z*sh[2]+n.x*sh[3])
        +.85808553*(n.x*n.y*sh[4]+n.y*n.z*sh[5]+n.x*n.z*sh[7])
        +(.74312387*n.z*n.z-.24770796)*sh[6]+.42904276*(n.x*n.x-n.y*n.y)*sh[8];
      return max(vec3(.01),light*.318309886);
    }
  `;
  const shadow=`
    uniform highp sampler2DShadow sunDepth;
    uniform mat4 sunVP;
    uniform float shadowUnit,shadowTexel;
    uniform vec3 feet;
    uniform float actor;
    uniform highp sampler2DShadow actorDepth;
    uniform mat4 actorVP;
    float sunlight(vec3 p, vec3 n) {
      if(night>.999)return 0.;
      vec3 off=n*shadowUnit*(.46+.78*(1.-abs(dot(n,sunDir))))+sunDir*shadowUnit*.42;
      vec3 uv=(sunVP*vec4(p+off,1.)).xyz*.5+.5;
      float vis=1.;
      if(min(uv.x,uv.y)>.001&&max(uv.x,uv.y)<.999&&uv.z<1.&&uv.z>0.){
        vec2 o=vec2(shadowTexel,.35*shadowTexel);
        vis=(texture(sunDepth,uv+vec3(o,0.))+texture(sunDepth,uv-vec3(o,0.))+
          texture(sunDepth,uv+vec3(o.y,-o.x,0.))+texture(sunDepth,uv+vec3(-o.y,o.x,0.)))*.25;
      }
      if(actor>.1&&p.z<feet.z+1.95){
        vec3 a=(actorVP*vec4(p+n*.002,1.)).xyz*.5+.5;
        if(min(a.x,a.y)>.004&&max(a.x,a.y)<.996&&a.z<1.&&a.z>0.){
          vec2 b=vec2(.0037,0.);
          float shade=(texture(actorDepth,a+vec3(b,0.))+texture(actorDepth,a-vec3(b,0.))+
            texture(actorDepth,a+vec3(b.yx,0.))+texture(actorDepth,a-vec3(b.yx,0.)))*.25;
          vis=min(vis,shade);
        }
      }
      return vis;
    }
  `;
  const probes=`
    uniform highp sampler3D enclosure;
    uniform sampler2D groundOcc;
    vec2 cover(vec3 p, vec3 n){
      vec3 q=(p+vec3(48.,58.,2.))/vec3(96.,96.,18.);
      vec2 above=texture(enclosure,clamp(q+n*vec3(.0035,.0035,.018),vec3(.0001),vec3(.9999))).rg;
      vec2 touch=texture(groundOcc,q.xy).rg;
      float nearFloor=(1.-smoothstep(.047,.32,abs(p.z)))*smoothstep(.1,.95,n.z);
      if(p.y< -28.01&&p.z<.2)nearFloor=smoothstep(.38,.91,n.z);
      vec3 edge=smoothstep(vec3(.0),vec3(.028,.028,.052),min(q,1.-q));
      return mix(vec2(1.),mix(above,touch,nearFloor),edge.x*edge.y*edge.z);
    }
  `;
  const surface=`
    varying vec3 posW;
    varying vec3 normW;
    flat varying float slot;
    varying vec2 st;
    uniform sampler2D atlas;
    uniform sampler2D sprayNoise;
    uniform vec3 contactA,contactB;
    uniform float wetAir,mirrorPass;
    #ifdef WATER_PLANE
      uniform mat4 mirrorVP;
      uniform sampler2D mirrorFrame;
      uniform float surfaceView;
    #endif
    uniform vec4 bulbs[6];
    uniform vec3 photons[6];
    #ifdef HAS_MAP
      uniform sampler2D colorMap,dataMap;
    #endif
    float grain(vec2 uv){return texture(sprayNoise,uv*.00390625).r;}
    float fractal(vec2 p){
      return .52*grain(p)+.274*grain(p*2.231+1.44)+.143*grain(p*5.314)+.063*grain(p*12.787);
    }
    vec3 textureNormal(vec3 N,vec3 dp,vec2 mapUv,vec2 xy){
      vec3 dx=dFdx(dp),dy=dFdy(dp);
      vec2 tx=dFdx(mapUv),ty=dFdy(mapUv);
      vec3 c1=cross(dy,N),c2=cross(N,dx);
      vec3 tangent=c1*tx.x+c2*ty.x;
      vec3 bitangent=c1*tx.y+c2*ty.y;
      float s=inversesqrt(max(1e-20,max(dot(tangent,tangent),dot(bitangent,bitangent))));
      return normalize(N*sqrt(1.-min(.985,dot(xy,xy)))+(tangent*xy.x+bitangent*xy.y)*s);
    }
    vec3 foamNormal(vec3 n,vec2 p,float scale){
      vec2 a=p*vec2(1.44,4.57)*scale;
      vec2 b=p*mat2(.58,.73,-.73,.58)*vec2(1.65,3.8)*scale;
      vec2 fl=texture(sprayNoise,(a-vec2(.48,2.6)*seconds)/256.).gb-.5;
      fl+=.65*(texture(sprayNoise,(b+vec2(.5,-2.1)*seconds)/256.).gb-.5);
      fl+=.26*(texture(sprayNoise,((a+b)*4.6-vec2(2.7,4.)*seconds)/256.).gb-.5);
      return normalize(n+vec3(fl,0.)*(scale>1.?.178:.265));
    }
    vec3 fresnel(vec3 f0,float hv){return f0+(vec3(1.)-f0)*pow5(1.-hv);}
    vec3 specGGX(float rough,float nv,float nl,float nh,float vh,vec3 f0){
      float a=rough*rough,a2=a*a;
      float m=nh*nh*(a2-1.)+1.;
      float D=a2/(PI*m*m);
      float V=.5/max(.001,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
      return fresnel(f0,vh)*D*V;
    }
    float shadowFoot(vec3 p,vec3 foot){
      vec3 d=(p-foot)*vec3(6.33,6.33,15.);
      return exp(-dot(d,d));
    }
    void main(){
      vec4 a=texelFetch(atlas,ivec2(int(slot),0),0);
      vec4 b=texelFetch(atlas,ivec2(int(slot),1),0);
      vec4 c=texelFetch(atlas,ivec2(int(slot),2),0);
      int kind=int(c.x+.5);
      vec3 base=a.rgb;
      float rough=a.a,metal=b.x,coat=b.y,detail=c.z,emit=c.y;
      vec3 N0=normalize(normW)*(gl_FrontFacing?1.:-1.);
      vec3 N=N0;
      vec3 view=cameraPosition-posW;
      float distanceW=length(view);
      vec3 V=view/max(.0001,distanceW);
      float mirror=0.;
      vec2 plane=posW.xy+posW.z*vec2(.36,.933);
      #ifdef HAS_MAP
        vec2 tile=st*b.w;
        base*=texture(colorMap,tile).rgb;
        vec3 map=texture(dataMap,tile).rgb;
        float strength=b.z;
        rough*=.61+.60*map.b;
        if(kind==6){
          float value=fractal(posW.xy*1.16+1.97);
          float rain=wetAir*(1.-smoothstep(.321,.525,value));
          float soil=1.-rain;
          rough*=1.-.784*rain;strength*=1.-.89*rain;
          coat+=.7*rain;base*=1.-.395*rain;
          mirror=rain*smoothstep(.91,1.,N0.z);
        }else if(kind==7){
          float patches=fractal(posW.xy*1.37);
          float damp=smoothstep(.48,.945,-posW.z+.154*patches);
          base*=(.53+.55*patches)*(1.-.64*damp);
          strength*=1.-.72*damp;rough*=1.-.765*damp;coat+=.61*damp;
          mirror=coat*smoothstep(.75,1.,N0.z);
        }
        N=textureNormal(N0,posW,tile,(map.xy*2.-1.)*strength);
      #else
        if(kind>=3&&kind<=5){
          base*=.555+.432*fractal(plane*(kind==5?23.:7.));
        }else if(kind==10)N=foamNormal(N,plane,5.86);
        else if(kind==11){
          N=normalize(N+vec3(.06*cos(seconds*8.9-length(posW.xy+vec2(0.,11.))*39.),.015,.04));
        }else if(kind==12){
          N=foamNormal(N,plane,1.);
          base=mix(vec3(.076,.289,.294),vec3(.003,.036,.067),smoothstep(41.,66.,-posW.y));
          mirror=.83;
        }else if(kind==13){
          base*=(.74+.39*grain(plane*68.))*(.81+.19*sin(seconds*2.63+5.66*plane.y+1.4*plane.x));
        }
        else if(detail>.04){
          vec3 dotty=texture(sprayNoise,plane*(kind==2?1.33:.58)).rgb-.5;
          rough+=dotty.r*.124;N=normalize(N+dotty.yzx*detail*.095);
        }
      #endif
      float visibility=sunlight(posW,N0);
      vec2 space=cover(posW,N0);
      float occ=mix(.132,1.,space.x*space.y);
      occ=mix(occ,sqrt(occ),.36);
      if(kind==3||kind==4)occ=mix(occ,1.,.15);
      if(actor>.1&&abs(posW.z-feet.z)<.75){
        vec3 gap=posW-feet;
        occ-=.26*exp(-dot(gap,gap)*6.13);
        occ*=1.-min(.82,.82*(shadowFoot(posW,contactA)+shadowFoot(posW,contactB)));
      }
      float trans=kind==3?.34:(kind==4?.48:0.);
      rough=clamp(rough,.079,.995);
      vec3 halfDir=normalize(sunDir+V);
      float nl=dot(N,sunDir),nv=max(.001,dot(N,V));
      float nh=sat(dot(N,halfDir)),vh=sat(dot(V,halfDir));
      vec3 driftX=dFdx(N),driftY=dFdy(N);
      float variance=dot(driftX,driftX)+dot(driftY,driftY);
      rough=min(.986,sqrt(rough*rough+min(.086,variance*.31)));
      vec3 f0=mix(vec3(.038+coat*.012),base,metal);
      vec3 direct=sunColor*visibility;
      vec3 diff=base*(1.-metal)*(.97-trans*.46);
      vec3 lit=diff*direct*(max(nl,0.)+max(-nl,0.)*trans)/PI;
      vec3 envDiff=indirect(N)*.89;
      lit+=diff*envDiff*occ;
      vec3 refl=reflect(-V,N);
      vec3 envSpec=skyLight(refl,min(8.,rough*8.1));
      envSpec=mix(floorBounce,envSpec,smoothstep(-.18,.075,refl.z));
      envSpec=min(envSpec,vec3(1.07+2.1*(1.-rough)));
      #ifdef WATER_PLANE
        if(surfaceView>.002){
          vec4 at=mirrorVP*vec4(posW.xy,-.872,1.);
          vec2 tex=at.xy/at.w*.5+.5;
          tex+=vec2(.018,.042)*N.xy;
          float soft=clamp(distanceW*.036,.12,1.9);
          vec4 draw=textureLod(mirrorFrame,tex,soft);
          float border=min(min(tex.x,tex.y),min(1.-tex.x,1.-tex.y));
          float bound=surfaceView*smoothstep(.022,.09,border);
          vec3 nearby=mix(envSpec,draw.rgb/max(.041,draw.a),draw.a);
          envSpec=mix(envSpec,nearby,bound);
          mirror*=1.-surfaceView;
        }
      #endif
      vec3 envF=f0+(max(vec3(1.-rough),f0)-f0)*pow5(1.-nv);
      vec3 specular=envF*envSpec*(1.-.61*rough)*occ;
      specular+=min(specGGX(rough,nv,max(nl,0.),nh,vh,f0)*max(nl,0.)*direct,vec3(42.));
      if(coat>.05)specular+=coat*.47*min(specGGX(max(.092,rough*.59),nv,max(nl,0.),nh,vh,vec3(.038))*max(nl,0.)*direct,vec3(16.));
      if(kind==2)lit+=base*pow5(1.-nv)*envDiff*.22;
      if(night>.085){
        for(int i=0;i<6;i++){
          vec3 d=bulbs[i].xyz-posW;
          float d2=dot(d,d);
          float fall=max(0.,1.-d2*.015625);
          vec3 l=d*inversesqrt(d2+.001);
          float ink=max(0.,dot(N,l));
          vec3 shine=photons[i]*fall*fall/max(d2,bulbs[i].w);
          float noH=sat(dot(N,normalize(V+l)));
          lit+=shine*(ink*diff*.318+f0*pow(noH,66.)*ink*2.);
        }
      }
      if(kind==1)emit*=.32+night*.94;
      if(mirrorPass>.5&&kind!=8&&kind!=9){
        gl_FragColor=vec4(perspectiveAir(lit+specular+emit*base,V,distanceW),1.);return;
      }
      float alpha=mirror*.82;
      vec3 color=lit+specular+emit*base;
      #ifdef OCEAN
      if(kind==12){
        float thin=1.-smoothstep(.01,.64,st.x);
        vec3 sand=mix(vec3(.289,.234,.168),vec3(.052,.254,.216),smoothstep(.02,.22,st.x));
        color=mix(color,sand*(envDiff+max(0.,nl)*direct/PI)*(.56-.36*pow5(1.-nv))+specular,thin);
      }
      #ifndef WATER_PLANE
      else if(kind==13){
        float coverage=fractal(plane*64.6+1.3*seconds);
        float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(coverage<.35+.37*dither)discard;
      }
      #endif
      #endif
      #ifdef TRANSLUCENT
        float grazing=pow5(1.-nv);
        alpha=mix(c.w,.98,.87*grazing);
        if(kind==8||kind==9){
          color=lit*.106+envSpec*(.174+.63*grazing)*base*sqrt(occ)+specular*.79;
        }
        if(kind==11||kind==10){
          color=lit*(kind==11?.195:.41)+specular*1.24+envSpec*(.18+.53*grazing)*sqrt(occ);
          if(kind==11)color+=base*(.16+.31*pow(1.-nv,2.))*visibility;
          else color+=vec3(.016,.16,.134)*night;
        }
      #endif
      gl_FragColor=vec4(perspectiveAir(color,V,distanceW),alpha);
    }`;
  function noise(){
    const bytes=new Uint8Array(256*256*4);
    let seed=312903;
    for(let k=0;k<bytes.length;k++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      bytes[k]=seed>>>24;
    }
    const t=new T.DataTexture(bytes,256,256);
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
    t.generateMipmaps=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;
    return t;
  }
  function create(renderer,scene){
    const V=T.Vector3,U=value=>({value});
    const uniforms={
      mirrorVP:U(new T.Matrix4()),mirrorFrame:U(null),surfaceView:U(0),mirrorPass:U(0),
      enclosure:U(null),groundOcc:U(null),beauty:U(0),seconds:U(0),skyMap:U(null),skyYaw:U(0),skyPower:U(1),night:U(.05),wetAir:U(1),
      sunDir:U(new V()),sunColor:U(new V()),floorBounce:U(new V()),sprayNoise:U(noise()),
      sh:U(Array.from({length:9},()=>new V())),sunDepth:U(null),sunVP:U(new T.Matrix4()),
      actorDepth:U(null),actorVP:U(new T.Matrix4()),actor:U(0),
      feet:U(new V()),contactA:U(new V()),contactB:U(new V()),shadowUnit:U(.016),shadowTexel:U(1/4096),
      bulbs:U(Array.from({length:6},()=>new T.Vector4())),photons:U(Array.from({length:6},()=>new V()))
    };
    function material(type,flags,extra){
      const defs={};
      if(type&&type[0]!=='@')defs.HAS_MAP=1;
      if(flags.foliage)defs.WIND=1;
      if(flags.boat)defs.SAIL=1;
      if(type==='@ocean')defs.WATER_PLANE=1;
      if(flags.surface==='drops')defs.SPLASH=1;
      if(type==='@ocean'||flags.surface==='crest')defs.OCEAN=1;
      const glass=['@water','@pool','@glass','@window'].includes(type);
      if(glass)defs.TRANSLUCENT=1;
      const m=new T.ShaderMaterial({
        defines:defs,uniforms:{...uniforms,...extra},vertexShader:vertex,fragmentShader:env+irradiance+shadow+probes+surface,
        side:glass&&(type==='@glass'||type==='@window')?T.FrontSide:T.DoubleSide,
        transparent:glass,depthWrite:!glass,forceSinglePass:true,toneMapped:false
      });
      return m;
    }
    const background=new T.Mesh(new T.SphereGeometry(1700,48,36),new T.ShaderMaterial({
      uniforms,side:T.BackSide,depthTest:true,depthWrite:false,
      vertexShader:`varying vec3 dir;void main(){
        dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
        gl_Position.z=gl_Position.w;
      }`,
      fragmentShader:env+`varying vec3 dir;void main(){
        vec3 d=normalize(dir);
        d.z=max(.001,d.z);
        vec3 col=skyLight(normalize(d),.15);
        gl_FragColor=vec4(min(col,vec3(64.)),0.);
      }`
    }));
    background.renderOrder=50;background.frustumCulled=false;scene.add(background);
    const key=new T.DirectionalLight(0xffffff,1.),probe=new T.LightProbe();
    const wrap=new T.HemisphereLight(0xeaf7ff,0xffecd3,.38);wrap.position.set(0,0,1);
    scene.add(key,probe,wrap);
    const fill=new T.DirectionalLight(0xe0efff,.28);
    scene.add(fill);
    const lights=IslandPlan.lights.map((x,k)=>{
      const p=new V().fromArray(x.at),c=new T.Color('#'+x.c),w=x.w*.072;
      return {p,c:w?new V(c.r*w,c.g*w,c.b*w):new V(),r:x.r,dist:0,w,night:x.night};
    });
    function practicals(eye){
      const t=uniforms.night.value;if(t<.085)return;
      for(const a of lights)a.dist=eye.distanceToSquared(a.p)/(a.w+.55);
      lights.sort((a,b)=>a.dist-b.dist);
      for(let i=0;i<6;i++){
        const a=lights[i];if(!a)continue;
        uniforms.bulbs.value[i].set(a.p.x,a.p.y,a.p.z,Math.max(.021,a.r*a.r));
        uniforms.photons.value[i].copy(a.c).multiplyScalar(a.night?t:1.);
      }
    }
    async function ambient(){
      const [v,g]=await Promise.all([LocalIsland.get('Volume'),LocalIsland.get('Contact')]);
      const [x,y,z]=new Uint32Array(v,0,3),n=new Uint32Array(g,0,1)[0];
      const volume=new T.Data3DTexture(new Uint8Array(v,12),x,y,z);
      const atlas=new T.DataTexture(new Uint8Array(g,4),n,n);
      for(const t of [volume,atlas]){
        t.format=T.RGFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;
        t.unpackAlignment=1;t.needsUpdate=true;
      }
      uniforms.enclosure.value=volume;uniforms.groundOcc.value=atlas;
    }
    function change(k,map){
      const s=IslandSkies[k];
      uniforms.sunDir.value.fromArray(s.axis);uniforms.sunColor.value.fromArray(s.sun);
      uniforms.skyYaw.value=s.yaw;uniforms.skyPower.value=s.sky;uniforms.skyMap.value=map;
      uniforms.night.value=s.practicals;uniforms.floorBounce.value.fromArray(s.bottom);
      uniforms.wetAir.value=k==='day'?.69:k==='noon'?.74:.94;
      uniforms.sh.value.forEach((v,i)=>{v.fromArray(s.sh[i]);probe.sh.coefficients[i].copy(v)});
      key.position.copy(uniforms.sunDir.value);
      key.color.fromArray(s.sun);key.intensity=.89;
      wrap.intensity=.46-.17*s.practicals;
      fill.position.set(-s.axis[0]*2.,-s.axis[1]*2.,1.15);fill.intensity=.34-.18*s.practicals;
    }
    function portrait(actor){
      const m=actor.mesh.material,base=m.onBeforeCompile;
      m.onBeforeCompile=(shader,renderer)=>{
        base(shader,renderer);
        Object.assign(shader.uniforms,uniforms);
        shader.vertexShader='varying vec3 place047;\n'+shader.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\nplace047=(modelMatrix*vec4(transformed,1.)).xyz;');
        shader.fragmentShader='varying vec3 place047;\nuniform vec3 sunDir;uniform float night;uniform float beauty;\n'+shadow+probes+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          vec3 geo047=inverseTransformDirection(normal,viewMatrix);
          float shade047=sunlight(place047,geo047);
          vec2 room047=cover(place047,geo047);
          reflectedLight.indirectDiffuse*=.41+.59*room047.x*room047.y;
          reflectedLight.directDiffuse*=.16+.84*shade047;
          reflectedLight.directSpecular*=.11+.89*shade047;
          // Moving bounce from the light canvas above the portrait lens.
          vec3 eye047=normalize(vViewPosition);
          float facing047=clamp(dot(eye047,normal),0.,1.);
          vec3 main047=normalize(vec3(.36,.51,.83));
          float chin047=clamp(.52+.48*dot(main047,normal),.0,1.);
          ${actor.mesh.name==='LinFace'? `
          // Keep the shaded side of the nose and cheek legible in open sky.
          reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.024,.989,.963)
            *(.69+.37*chin047*chin047),face047);
          `:''}
          float hair047=0.${actor.mesh.name==='LinFace'?'*(1.-face047)':''};
          float spec047=pow(max(0.,dot(normal,normalize(main047+eye047))),17.);
          float rim047=pow(1.-facing047,2.81);
          reflectedLight.indirectDiffuse+=diffuseColor.rgb${actor.mesh.name==='LinFace'?'*(1.-.32*face047)':''}*(vec3(.957,.951,1.)*(.034+.045*beauty)
             +vec3(1.,.946,.899)*(.053+.33*beauty)*chin047*chin047);
          reflectedLight.indirectSpecular+=vec3(.78,.86,1.)*(.013+.05*beauty)*rim047
            +vec3(.88,.936,1.)*(.015+.055*beauty)*spec047*hair047;
        `).replace('#include <dithering_fragment>','#include <dithering_fragment>\n gl_FragColor.a=0.;');
      };
      m.customProgramCacheKey=()=>'lc047-ambient-D-'+actor.mesh.name;m.needsUpdate=true;
    }
    return {uniforms,ambient,material,background,change,portrait,practicals,key,probe};
  }
  return {create};
})();
