/* One player rig and one renderer. The acoustic room, dorm and TV floor reuse
   the island's textures and post-processing chain without rendering the island twice. */
'use strict';
const Venues=(()=>{
  const T=HH, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),V=T.Vector3;
  const tex=v=>({value:v});
  const cut={west:[-1,0],east:[1,0],north:[0,1],south:[0,-1]};
  // Same clearance field representation and A* as the island. Only a few square
  // metres need to be sampled in an interior, so do it once on entry.
  function survey(plan,w,h){
    const N=288,pitch=(Math.max(w,h)+1)/N,low=-pitch*N*.5;
    const out=new ArrayBuffer(16+N*N*5);
    new Uint32Array(out,0,1)[0]=N;new Float32Array(out,4,3).set([low,low,pitch]);
    const gaps=new Uint8Array(out,16+2*N*N,N*N);
    const solids=new Uint8Array(out,16+3*N*N,2*N*N);
    const list=plan.block.map(p=>({...p,c:Math.cos(p.r),s:Math.sin(p.r)}));
    const reach=new Map([['camera',1.75],['stand',1.54],['bed',2.35],['chair',.91],['desk',.86]]);
    for(let k=0;k<N*N;k++){
      const x=low+((k%N)+.5)*pitch,y=low+(Math.floor(k/N)+.5)*pitch;
      let d=Math.min(w*.5-Math.abs(x),h*.5-Math.abs(y)),lim=0;
      for(const b of list){
        const u=x-b.x,v=y-b.y;
        const q=b.type==='circle'?Math.sqrt(u*u+v*v)-b.r:Math.max(Math.abs(u*b.c+v*b.s)-b.w*.5,Math.abs(v*b.c-u*b.s)-b.d*.5);
        d=Math.min(d,q);
        if(q<0&&Math.abs(b.x)<w/2&&Math.abs(b.y)<h/2)lim=Math.max(lim,reach.get(b.tag)||2.6);
      }
      gaps[k]=clamp(Math.round(d*100),0,255);
      if(lim>0){solids[2*k]=64;solids[2*k+1]=Math.round(64+32*lim)}
    }
    const routes=IslandPaths.parse(out);
    // Fade a wall behind the camera. At a bunk only the bed slows the boom.
    const boom=routes.boom;
    if(!plan.tight)routes.boom=(a,b)=>Math.max(1.11,boom(a,b));
    return routes;
  }
  const vary=`
    varying vec3 interiorWorld;
    varying vec2 interiorST;
    flat varying float interiorId;
  `;
  const frag=`
    uniform sampler2D atlas;
    uniform sampler2D floorTex,wallTex;
    uniform mat4 floorVP,wallVP;
    uniform float mirrorPass,roomTime,venue,bars;
    uniform vec3 shade0,shade1,markA,markB,centre047,partnerA,partnerB;
    uniform vec2 extent;
    #ifdef CAMP_MAP
      uniform sampler2D colorMap,dataMap;
    #endif
    float grate(vec2 p){ vec2 a=fract(p*.1031);a+=dot(a,a.yx+33.33);return fract(a.x*a.y); }
    vec3 floorReflection(vec3 p){
      vec4 img=floorVP*vec4(p,1.);
      vec2 q=img.xy/img.w*.5+.5;
      float f=clamp(length(p-cameraPosition)*.013,.02,.2);
      vec2 off=vec2(.00086,.004)*f*4.;
      vec3 a=texture2D(floorTex,q).rgb*.4;
      a+=.15*(texture2D(floorTex,q+off).rgb+texture2D(floorTex,q-off).rgb+
        texture2D(floorTex,q+off*vec2(-.5,2.)).rgb+texture2D(floorTex,q+off*vec2(.5,-2.)).rgb);
      return min(vec3(8.),a);
    }
    float sole(vec3 a){
      vec2 q=interiorWorld.xy-a.xy;
      return (1.-smoothstep(.012,.18,abs(a.z)))*exp(-dot(q,q)*85.);
    }
  `;
  function material(typ,fl,shared,U){
    const clear=typ==='@window'||typ==='@glass';
    const m=new T.MeshStandardMaterial({side:T.DoubleSide,depthWrite:!clear,transparent:clear,roughness:1,metalness:1,toneMapped:false});
    m.shadowSide=T.DoubleSide;m.forceSinglePass=true;
    const useMap=typ&&typ[0]!=='@';
    const flags=(fl.reflection?'M':'')+(fl.lacquer?'F':'');
    m.customProgramCacheKey=()=>'pc-hall-v2'+(useMap?'T':'')+flags;
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,shared,U);
      if(useMap)shader.defines.CAMP_MAP=1;
      if(fl.reflection)shader.defines.CAMP_MIRROR=1;
      if(fl.lacquer)shader.defines.CAMP_FLOOR=1;
      shader.vertexShader='attribute float matId;\n'+vary+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 objRoom=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          objRoom=instanceMatrix*objRoom;
        #endif
        interiorWorld=(modelMatrix*objRoom).xyz;interiorST=uv;interiorId=matId;
      `);
      shader.fragmentShader=vary+frag+shader.fragmentShader
      .replace('#include <color_fragment>',`
        int keyRoom=int(interiorId+.5);
        vec4 tint=texelFetch(atlas,ivec2(keyRoom,0),0);
        vec4 flags=texelFetch(atlas,ivec2(keyRoom,1),0);
        vec4 extra=texelFetch(atlas,ivec2(keyRoom,2),0);
        vec3 RGB=tint.rgb;
        #ifdef CAMP_MAP
          vec2 st=interiorST*flags.w;
          vec3 data=texture2D(dataMap,st).rgb;
          RGB*=texture2D(colorMap,st).rgb;
          #ifdef CAMP_FLOOR
            if(venue<.5){
              RGB=RGB*vec3(.81,1.03,1.27)+vec3(.059,.054,.049);
              RGB=mix(RGB,vec3(dot(RGB,vec3(.3,.59,.11))),.34);
            }
          #endif
        #else
          float weave=grate(floor(interiorWorld.xy*740.+interiorWorld.zz*553.));
          float fade=1.-smoothstep(1.,4.,distance(interiorWorld,cameraPosition));
          RGB*=1.+.087*(weave-.53)*fade*extra.z;
        #endif
        float rimWood=max(abs(interiorWorld.x)/extent.x,abs(interiorWorld.y)/extent.y);
        float ao=(1.-.24*exp(-abs(interiorWorld.z)*3.))*(1.-.26*smoothstep(.83,1.,rimWood));
        if(interiorWorld.z<.015){
          ao=(1.-.39*smoothstep(.86,1.,rimWood));
          vec2 q=interiorWorld.xy-centre047.xy;
          ao*=1.-.61*exp(-dot(q,q)*7.);
          q.x+=.26;q.y+=.069;
          ao*=1.-.52*exp(-q.x*q.x*2.51-q.y*q.y*15.);
          ao*=1.-.72*max(sole(markA),sole(markB));
          if(partnerA.z<1.){
            vec2 feet=interiorWorld.xy-.5*(partnerA.xy+partnerB.xy);
            ao*=(1.-.48*exp(-dot(feet,feet)*7.))*(1.-.72*max(sole(partnerA),sole(partnerB)));
          }
        }
        if(venue<.5&&interiorWorld.z<.041){
          vec3 v=interiorWorld;
          float z=v.z+(extent.x-v.x)*.431;
          float y=v.y+(extent.x-v.x)*.36;
          float strip=abs(fract(y*3.5/extent.y+.5)-.5)*extent.y/3.5;
          float window=smoothstep(.604,.791,z)*(1.-smoothstep(3.097,3.42,z));
          window*=smoothstep(.055,.166,strip)*(1.-smoothstep(extent.y-.51,extent.y-.28,abs(y)));
          float blind=mix(.17,1.,smoothstep(.26,.48,abs(fract(z*9.72+.5)-.5)));
          float band=mix(1.,blind,smoothstep(1.19,2.15,z));
          RGB*=vec3(.87,.91,.98)+vec3(.61,.43,.26)*window*band;
        }
        diffuseColor=vec4(RGB*ao,extra.w);
        vec3 glow=RGB*extra.y;
        if(venue>.5&&extra.y>.5){
          vec3 hue=mix(shade0,shade1,.5+.5*sin(.74*interiorWorld.x+interiorWorld.y*.51+roomTime));
          glow=mix(glow,glow*hue,step(.54,tint.r)*.97)*(.74+.37*bars);
        }
      `)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=tint.a;
        #ifdef CAMP_MAP
        roughnessFactor=clamp(tint.a+(data.b-.46)*.16,.09,.93);
        #endif`)
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=flags.x;')
      .replace('#include <normal_fragment_maps>',`
        #ifdef CAMP_MAP
          vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
          vec2 ds=dFdx(st),dt=dFdy(st);
          vec3 v=cross(dy,normal),u=cross(normal,dx);
          vec3 A=v*ds.x+u*dt.x,B=v*ds.y+u*dt.y;
          vec2 dN=(data.rg*2.-1.)*flags.z;
          normal=normalize(normal+(A*dN.x+B*dN.y)*inversesqrt(max(1e-12,max(dot(A,A),dot(B,B)))));
        #endif
      `)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance=glow;')
      .replace('#include <opaque_fragment>',`
        float nl=saturate(dot(normal,normalize(vViewPosition)));
        vec3 sheen=mix(vec3(.87,.83,.77),vec3(.54,.78,1.),.5+.5*normal.y);
        outgoingLight+=sheen*(.018+.116*pow(1.-nl,3.))*flags.x*RGB;
        #ifdef CAMP_MIRROR
          vec4 uvRefl=wallVP*vec4(interiorWorld,1.);
          vec2 qRefl=uvRefl.xy/uvRefl.w*.5+.5;
          outgoingLight=mirrorPass>.5?vec3(.086,.107,.137):texture2D(wallTex,qRefl).rgb*vec3(.81,.86,.87)+.016;
        #endif
        #ifdef CAMP_FLOOR
          if(mirrorPass<.5&&abs(interiorWorld.z)<.008){
            float f=pow(1.-nl,3.);
            outgoingLight=mix(outgoingLight,floorReflection(interiorWorld),venue>.5?.19+.36*f:.069+.17*f);
          }
        #endif
        #include <opaque_fragment>
      `);
    };
    return m;
  }
  // Share the ordinary interior camera, sole shadows and the same floor target.
  // The canvas holds painted contact shadows and stays cached with its room.
  function clubFloor(mesh,U,gym){
    const mat=mesh.material;
    mat.customProgramCacheKey=()=>gym?'club-track-floor':'club-velvet-floor';
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,U);
      shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        interiorWorld=(modelMatrix*vec4(transformed,1.)).xyz;
      `);
      shader.fragmentShader=vary+frag+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 q=interiorWorld.xy-centre047.xy;
        float ao=(1.-.54*exp(-dot(q,q)*7.))*(1.-.74*max(sole(markA),sole(markB)));
        float wall=max(abs(interiorWorld.x)/extent.x,abs(interiorWorld.y)/extent.y);
        ao*=1.-.57*smoothstep(.89,1.,wall);
        float fresnel=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
        outgoingLight=ao*mix(outgoingLight,floorReflection(interiorWorld),${gym?'.021+.055*fresnel':'.086+.171*fresnel'});
        #include <opaque_fragment>
      `);
    };
  }
  function buildLight(scene,type){
    const spot=type==='show',warm=type==='dorm';
    const sky=new T.HemisphereLight(warm?0xffdec7:0xcfeaff,0xf6bc92,spot?.84:warm?1.18:1.42);
    sky.position.set(0,0,1);
    const sun=new T.DirectionalLight(spot?0xfff2df:0xffe3bd,spot?2.04:warm?1.51:3.29);
    if(spot)sun.position.set(3.3,-4.8,5.8);else sun.position.set(8.6,2.4,4.19);
    sun.castShadow=true;
    const span=spot?7.5:warm?5.3:8.45;
    Object.assign(sun.shadow.camera,{left:-span,right:span,bottom:-span,top:span,near:.23,far:32});
    sun.shadow.camera.up.set(0,0,1);sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.setScalar(window.IslandPhone?1024:2048);sun.shadow.bias=-.00017;sun.shadow.normalBias=.012;
    const bounce=new T.DirectionalLight(spot?0xc7f5ff:0xfff4e5,spot?.71:.61);
    bounce.position.set(-4.1,-4.34,3.4);
    const bulbs=[0,1,2].map(()=>new T.PointLight(0xffd7aa,14,9,2));
    if(spot){
      bulbs[0].position.set(-2.41,1.2,2.2);bulbs[1].position.set(2.41,1.3,2.1);bulbs[2].position.set(-.5,-2.1,1.8);
    }else if(warm){
      bulbs[0].position.set(2.45,-.15,1.48);bulbs[1].position.set(-1.34,1.94,2.98);bulbs[2].position.set(.32,-2.27,2.89);
      bulbs[0].intensity=4.4;
    }else{
      bulbs[0].position.set(-3.4,2.5,3);bulbs[1].position.set(2.6,2.5,3.3);bulbs[2].position.set(-1.64,-2.1,3.34);
    }
    scene.add(sun,sun.target,bounce,sky,...bulbs);
    return {sun,sky,bounce,bulbs};
  }
  function reflected(renderer,scene,cam,U){
    const texture=(w,h)=>new T.WebGLRenderTarget(w,h,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
    const a=window.IslandPhone?texture(392,222):texture(678,382),b=window.IslandPhone?texture(492,282):texture(864,493),alt=new T.PerspectiveCamera();
    const v=new V(),target=new V(),saved=new T.Color();
    function draw(wall,pass){
      const dst=wall?b:a,key=wall?'wall':'floor';
      alt.position.copy(cam.position);
      cam.getWorldDirection(v);
      if(wall){alt.position.y=2*4.821-alt.position.y;v.y=-v.y;alt.up.set(0,0,1)}
      else{alt.position.z*=-1;v.z=-v.z;alt.up.set(0,0,-1)}
      alt.lookAt(target.copy(alt.position).add(v));
      alt.fov=Math.min(104,cam.fov*1.07);alt.near=.04;alt.far=208;alt.aspect=cam.aspect;
      alt.updateProjectionMatrix();alt.updateMatrixWorld(true);
      U[key+'VP'].value.multiplyMatrices(alt.projectionMatrix,alt.matrixWorldInverse);
      U.mirrorPass.value=1;U[key+'Tex'].value=null;
      renderer.getClearColor(saved);
      renderer.setRenderTarget(dst);renderer.setClearColor(0x14242a,0);
      pass(alt,wall?'panel':'floor');
      renderer.render(scene,alt);
      renderer.setRenderTarget(null);renderer.setClearColor(saved,0);
      U[key+'Tex'].value=dst.texture;U.mirrorPass.value=0;
    }
    return {draw};
  }
  const palette={A:0xf45678,B:0xffbd38,C:0x12b5b3,F:0x91a0b6};
  function color(mesh,grade,jacket=false,look=''){
    if(!mesh?.dye)return;
    mesh.fabric?.(!grade&&!jacket&&look?look:'camp')
    mesh.tint?.(jacket?0x263b59:palette[grade]||(mesh.fabric?null:CampProfiles.clothes[look]?.band));
    const personal=!grade&&look&&CampProfiles.hasLook(look)?CampProfiles.clothes[look].band:0;
    mesh.dye.band.value.setHex(palette[grade]||personal||0x0a64d4);
    mesh.dye.mix.value=grade||personal?1:0;mesh.dye.ink.value=jacket?1:0;
  }
  function create(W){
    const {renderer,actor,rig,cam,film}=W,body=actor.mesh,cache=new Map();
    // Indoor shadow samplers and exterior depth samplers must never reuse
    // the same per-material uniform list when we return through a door.
    const exterior=body.material,interior=exterior.clone();
    const face=actor.face,faceOut=face.material,faceIn=faceOut.clone();
    faceIn.onBeforeCompile=face.baseProgram;
    faceIn.customProgramCacheKey=()=>'lin-interior-P2-head';
    interior.onBeforeCompile=body.baseProgram;
    interior.customProgramCacheKey=()=>'lin-interior-v3';
    const feet=['R','L'].map(k=>actor.root.getObjectByName('foot'+k));
    let room=null,clock=0,last=-10,reflectedFov=0,reflectedAspect=0;
    const reflectedPosition=new V(),reflectedRotation=new T.Quaternion();
    const scene=new T.Scene(),sky=W.light.background.clone();
    sky.frustumCulled=false;
    const U={floorTex:tex(null),wallTex:tex(null),floorVP:tex(new T.Matrix4()),wallVP:tex(new T.Matrix4()),
      mirrorPass:tex(0),venue:tex(0),roomTime:tex(0),bars:tex(0),shade0:tex(new T.Color(0x45adff)),shade1:tex(new T.Color(0xff819e)),
      extent:tex(new T.Vector2()),centre047:tex(new V()),markA:tex(new V()),markB:tex(new V()),
      partnerA:tex(new V(0,0,2)),partnerB:tex(new V(0,0,2))};
    const refl=reflected(renderer,scene,cam,U);
    const ctx={scene,sky,U,cache,get seaTint(){return ocean.material.uniforms.tint.value},get room(){return room},get time(){return clock}};
    const palms=W.stage.trees?.()||new T.Group();
    const ocean=new T.Mesh(new T.PlaneGeometry(360,410),new T.ShaderMaterial({side:T.DoubleSide,
      uniforms:{localTime:U.roomTime,tint:{value:new T.Color(0xffffff)}},vertexShader:`varying vec3 vp;
        void main(){vp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vp,1.);}`,
      fragmentShader:`varying vec3 vp;uniform float localTime;uniform vec3 tint;
        void main(){
          vec2 q=vp.xy;float t=localTime;
          float r=sin(q.x*4.1+.81*sin(.67*q.y+.46*t)-.71*t)+.47*cos(q.x*9.2+q.y*1.514+t);
          float b=smoothstep(11.,17.,q.x+.233*r+sin(.43*q.y));
          vec3 foam=vec3(.99,.91,.79);
          vec3 sand=mix(foam,vec3(.47,.755,.521),1.-smoothstep(9.,12.43,q.x));
          vec3 surf=mix(vec3(.13,.683,.769),vec3(.063,.31,.493),smoothstep(14.,61.,q.x));
          surf+=.11*r*(1.-smoothstep(26.,81.,q.x))+.44*pow(max(0.,r*.677),10.);
          surf=mix(surf,vec3(.95,1.084,1.24),smoothstep(80.,172.,length(q)));
          gl_FragColor=vec4(tint*mix(sand,surf,b),1.);
        }`}));
    ocean.position.set(180,0,-2.73);
    const geometry=(key)=>key==='studio'?[StudioPlan,13.6,10.4]:key==='dorm'?[BunkPlan,7.23,8.35]:[ConcertPlan,22,19];
    async function make(key){
      if(key==='gym'||key==='lounge'||key==='meal'){
        const group=new T.Group(),lamp=buildLight(group,key),w=10,h=9;
        const scenery=CampClub.build(key,group,lamp,U.roomTime),plan=scenery.plan;
        clubFloor(scenery.floor,U,key!=='lounge');
        const paths=survey(plan,w,h);
        return {group,w,h,key,plan,lamp,paths,scenery,ctrl:IslandGuide.build(W,paths)};
      }
      const [plan,w,h]=geometry(key);
      const group=new T.Group(),build=(type,fl,shared)=>{
        const mat=material(type,fl,shared,U);
        if(shared.colorMap){
          const maps=[...W.stage.mats.values()].find(m=>m.userData.type===type);
          if(!maps)throw Error('缺少室内材质 '+type);
          shared.colorMap.value=maps.uniforms.colorMap.value;shared.dataMap.value=maps.uniforms.dataMap.value;
        }
        return mat;
      };
      const scenery=await IslandStage.build(renderer,group,build,()=>{}, {},plan);
      const lamp=buildLight(group,key);
      const paths=key==='show'?null:survey(plan,w,h);
      const origin={group,w,h,key,plan,lamp,paths,scenery,ctrl:paths&&IslandGuide.build(W,paths)};
      if(key==='show'&&typeof Showlights!=='undefined')origin.lights=Showlights.create(W,origin,U);
      return origin;
    }
    function get(key){if(!cache.has(key))cache.set(key,make(key));return cache.get(key)}
    async function enter(key){
      const next=key?await get(key):null;
      if(next===room)return room;
      if(room)scene.remove(room.group);
      const was=room;room=next;last=-100;
      W.detailView(!!room);
      if(room){
        scene.add(room.group,rig);
        if(!was){
          body.material=interior;face.material=faceIn;
          scene.add(sky,ocean,palms);
        }
        U.venue.value=+(key==='show');sky.visible=ocean.visible=palms.visible=key!=='show';
        palms.position.set(room.w*.5-27.14,12.8,key==='studio'?-2.22:-3.18);
        ocean.position.z=palms.position.z-.35;
        U.extent.value.set(room.w*.5,room.h*.5);
        renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
        renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
      }else{
        body.material=exterior;face.material=faceOut;
        W.sc.add(rig);renderer.shadowMap.enabled=false;renderer.shadowMap.autoUpdate=true;
        film.uniforms.outputFx.value=W.pref.fx===false?0:1;
        W.light.uniforms.night.value=IslandSkies[W.sky].practicals;
        W.light.uniforms.actor.value=1;W.show=true;W.closeup=false;
      }
      return room;
    }
    function visibility(camera,pass=''){
      const p=camera.position;
      for(const mesh of room.scenery.meshes){
        const f=mesh.userData.flags;
        const wall=f.cut;
        let visible=true;
        if(wall){
          if(wall==='top')visible=pass!=='floor'&&p.z<(f.height??(room.key==='dorm'?3.32:4.02));
          else{
            const [x,y]=cut[wall];
            // The door hardware extends 0.197 m into the room. Bringing
            // the wall back at its base plane could cover the entire lens
            // for one frame on the way in (or on a reverse orbit).
            const clearance=f.clearance??(wall==='south'?.276:.145);
            visible=p.x*x+p.y*y<(x?room.w:room.h)*.5-clearance;
          }
        }
        if(pass==='floor'&&(f.floor||f.lacquer||mesh.name.endsWith('_Slab')))visible=false;
        if(pass==='panel'&&f.reflection)visible=false;
        mesh.visible=visible;
      }
    }
    function draw(dt,walk=0,speed=1,partner=null){
      if(!room)return W.render(dt,walk,speed);
      if(W.pref.handheld)W.pacing(dt,walk>.15);
      clock+=dt;W.light.uniforms.seconds.value=U.roomTime.value=clock;
      const {key}=room,show=key==='show',live=W.show;
      if(live&&room.scenery.adjust)room.scenery.adjust(cam,rig.position);
      cam.updateMatrixWorld(true);
      const dist=cam.position.distanceTo(U.centre047.value.copy(rig.position).addScaledVector(cam.up,1.34));
      U.centre047.value.copy(rig.position);
      actor.driver.select(live?dist:11,walk>.14,live&&W.closeup);
      // Both lighting setups share the resident P2 maps, including close-ups.
      actor.update(dt,walk,null,speed);rig.visible=live;rig.updateMatrixWorld(true);
      if(live){
        feet[0].localToWorld(U.markA.value.set(0,-.092,.062));
        feet[1].localToWorld(U.markB.value.set(0,-.092,.062));
      }else{U.markA.value.z=U.markB.value.z=2}
      if(partner?.code&&partner.rig.visible&&partner.actor.face){
        const joints=partner.actor.driver.byName;
        joints.footR.localToWorld(U.partnerA.value.set(0,-.092,.062));
        joints.footL.localToWorld(U.partnerB.value.set(0,-.092,.062));
      }else U.partnerA.value.z=U.partnerB.value.z=2;
      W.light.uniforms.night.value=show?1:Math.max(.17,IslandSkies[W.sky].practicals);
      const high=body.geometry;
      // Refresh immediately on a camera cut. A view-projection matrix from a
      // previous shot can clamp most of a mirror to a single line of texels.
      const cameraCut=reflectedPosition.distanceToSquared(cam.position)>.32*.32||
        Math.abs(reflectedRotation.dot(cam.quaternion))<.99955||
        Math.abs(reflectedFov-cam.fov)>1.6||reflectedAspect!==cam.aspect;
      if(cameraCut||clock-last>(walk>.06?.046:show?.048:.097)){
        last=clock;reflectedPosition.copy(cam.position);reflectedRotation.copy(cam.quaternion);
        reflectedFov=cam.fov;reflectedAspect=cam.aspect;
        body.geometry=actor.driver.levels.far||actor.driver.levels.street;
        const profiles=room.scenery.meshes;
        for(const m of profiles)m.visible=true;
        renderer.shadowMap.needsUpdate=true;
        if(key==='studio')refl.draw(true,visibility);
        refl.draw(false,visibility);body.geometry=high;
      }
      visibility(cam);
      film.uniforms.outputFx.value=.74;
      film.uniforms.aperture.value=0; // Keep the full cast sharp when zooming in.
      film.uniforms.depthFocus.value=Math.max(.76,dist-.084);
      W.count=film.render(scene,cam,(show?.17:key==='dorm'?.34:.22)+W.ev);
      W.frame++;W.dt=dt;return W.count;
    }
    return Object.assign(ctx,{enter,draw,get});
  }
  return {create,color,survey,palette};
})();
