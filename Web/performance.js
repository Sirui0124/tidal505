/* The dance mirror, rehearsal and the TV mix use the same original phrases.
   Time is in beats. Blends are calculated in local bone space. */
'use strict';
const CampMotion=(()=>{
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>clamp(x)**2*(3.-2*clamp(x));
  // Match the kiosk's cream and teal cups. Build the body, rolled rim, lid
  // and straw as one mesh only when the first drink is bought.
  function freshCup(driver){
    const T=HH,j=driver.byName,hand=j.handR,head=j.head,origin=j.pelvis.parent;
    const cream=0xfff0cb,mint=0x137e77,edge=0x82d7b8,gold=0xffbf48;
    const rings=[[-.064,0,mint],[-.064,.032,mint],[-.061,.0345,mint],[-.056,.0337,mint],
      [-.009,.038,mint],[-.008,.0382,edge],[-.004,.0388,edge],[-.003,.0389,cream],
      [.045,.043,cream],[.047,.043,gold],[.05,.0433,gold],[.052,.044,cream],
      [.053,.046,cream],[.056,.047,cream],[.06,.046,cream],[.061,.043,cream],
      [.065,.041,cream],[.066,.006,cream],[.067,.0044,gold],[.144,.0044,gold],
      [.145,.0044,cream],[.145,.003,cream],[.129,.003,mint]];
    const v=[],c=[],faces=[],rgb=new T.Color(),steps=48;
    for(const [height,radius,color] of rings){
      const first=v.length/3;rgb.setHex(color);
      for(let i=0;i<steps;i++){
        const w=i*Math.PI*2/steps,a=first+i,b=first+(i+1)%steps;
        v.push(Math.sin(w)*radius,height,Math.cos(w)*radius);c.push(rgb.r,rgb.g,rgb.b);
        if(first)faces.push(a-steps,b-steps,a,a,b-steps,b);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
    geo.setIndex(faces);geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.56}));
    mesh.name='椰水杯';mesh.position.set(.055,-.065,.006);mesh.castShadow=true;
    const up=new T.Vector3(0,1,0),axis=new T.Vector3(),target=new T.Vector3(),centre=new T.Vector3(),inv=new T.Matrix4();
    return {mesh,hold(beat){
      // Keep the cup upright until he raises it, then point the straw at his lips.
      const mix=ease((beat-.66)/.71)*(1-ease((beat-2.65)/.59));
      driver.turn('neck_01',.089*mix,0,0);driver.turn('head',.133*mix,0,0);
      hand.updateWorldMatrix(true,false);head.updateWorldMatrix(true,false);
      centre.copy(mesh.position).applyMatrix4(hand.matrixWorld);
      target.set(0,.017,.096).applyMatrix4(head.matrixWorld).sub(centre).normalize();
      axis.copy(up).transformDirection(origin.matrixWorld).lerp(target,mix).normalize();
      axis.transformDirection(inv.copy(hand.matrixWorld).invert());
      mesh.quaternion.setFromUnitVectors(up,axis);
    }};
  }
  function bind(actor){
    const d=actor.driver;
    let cup=null,spoon=null;
    const play={key:'',bar:0,weight:0,look:0,nod:0,variation:0,hold:0};
    // Both seats use the same skeleton. Choose the hip height from the seat,
    // then solve the knee so the soles stay on the floor while he settles.
    function seated(driver,bed,b){
      const j=driver.byName,t=b*.25,breath=Math.sin(b*1.84);
      const h=(bed?.677:.567)+.031*(1-ease(t*4.2))+.003*breath;
      const lean=(bed?.515:.32)+.098*(1-ease(t*3.6))+.023*breath;
      j.pelvis.position.set(0,h,0);j.pelvis.quaternion.identity();
      j.spine_01.rotation.set(lean*.59,0,0);
      j.spine_02.rotation.set(lean*.3,.033*breath,bed?.042:-.042);
      j.spine_03.rotation.set(lean*.11,0,0);
      j.neck_01.rotation.set(-lean*.3,0,0);
      j.head.rotation.set((bed?.36:.08)-lean*.57+.058*breath,.14*Math.sin(b*1.37),bed?-.09:0);
      for(const side of ['L','R']){
        const s=side==='L'?1:-1,calf=s>0?.016:-.206;
        const y=h-.003-.098-.388*Math.cos(calf)+.038*Math.sin(calf);
        const thigh=-Math.acos(clamp(y/Math.hypot(.429,.005),-1,1))+Math.atan2(.005,.429);
        j['thigh'+side].rotation.set(thigh,s*(bed?.125:.17),0,'YXZ');
        j['calf'+side].rotation.set(calf-thigh,0,0);
        j['foot'+side].rotation.set(-calf,0,0);
        j['ball'+side].quaternion.identity();
        const brace=bed?s<0:s>0;
        j['upperarm'+side].rotation.set(-lean+(brace?.24:-.195),0,brace?s*.06:-s*.14);
        j['lowerarm'+side].rotation.set(brace?.025:bed?-.105:-.189,0,-s*(brace?.032:.18));
        j['hand'+side].rotation.set(brace?-.768:-.359,s*(brace?.8:.55),-s*.116);
      }
    }
    // The hips sit back as the knees buckle. Solve both legs in their own
    // sagittal plane, keeping the ankles at the same point on the floor.
    function falter(j,t,pause=false){
      const breath=pause?ease(t*4.5)*(1-ease((t-.72)*3.7))*(.94+.06*Math.sin(t*14)):0;
      const drop=pause?.19*breath:ease((t-.22)/.66),sag=pause?1.12*breath:ease(t/.58),hold=pause?0:ease((t-.82)/.44);
      const h=.913-.471*drop+.031*hold,z=.012-.154*drop;
      const lean=.22*sag+.79*drop-.055*hold;
      j.pelvis.position.set(0,h,z);j.pelvis.quaternion.identity();
      j.spine_01.rotation.set(lean*.53,0,-.055*drop);
      j.spine_02.rotation.set(lean*.32,-.087*sag,0);
      j.spine_03.rotation.set(lean*.15,0,0);
      j.neck_01.rotation.set(.13*sag,0,0);
      j.head.rotation.set(.24*sag-.13*hold,-.12*drop,.08*drop);
      for(const side of ['L','R']){
        const sign=side==='L'?1:-1;
        const a=j['calf'+side].position,b=j['foot'+side].position;
        const L=Math.hypot(a.y,a.z),R=Math.hypot(b.y,b.z);
        const y=h+j['thigh'+side].position.y-.098;
        const dz=.012+a.z+b.z-z,r=Math.hypot(y,dz);
        const tilt=Math.atan2(dz,y);
        const thigh=Math.atan2(a.z,-a.y)-tilt-Math.acos(clamp((L*L+r*r-R*R)/(2*L*r),-1,1));
        const shin=Math.atan2(b.z,-b.y)-tilt+Math.acos(clamp((R*R+r*r-L*L)/(2*R*r),-1,1));
        j['thigh'+side].rotation.set(thigh,0,0);
        j['calf'+side].rotation.set(shin-thigh,0,0);
        j['foot'+side].rotation.set(-shin,0,0);
        j['ball'+side].quaternion.identity();
        const reach=side==='L'?.24:.11;
        j['upperarm'+side].rotation.set(-lean-reach*drop,0,sign*(-.12+.11*drop+.16*Math.sin(drop*Math.PI)));
        j['lowerarm'+side].rotation.set(-.16-.18*drop,0,-sign*.11);
        j['hand'+side].rotation.set(.15*drop,sign*.22,0);
      }
    }
    function stretch(j,t){
      // 双脚立稳，肩带先带动手臂，侧腰稍晚发力。换边时落回同一个站姿。
      falter(j,0);
      const side=t<.5?1:-1,k=(t%.5)*2;
      const lift=ease(k/.32)*(1-ease((k-.70)/.3));
      const bend=ease((k-.18)/.28)*(1-ease((k-.6)/.3));
      j.spine_01.rotation.z=.14*side*bend;
      j.spine_02.rotation.z=.103*side*bend;
      j.spine_03.rotation.z=.065*side*bend;
      j.neck_01.rotation.set(-.044*bend,-side*.09*lift,.058*side*bend);
      j.head.rotation.set(-.08*bend,-side*.14*lift,-.117*side*bend);
      for(const arm of ['L','R']){
        const sign=arm==='L'?1:-1,up=sign===side;
        j['upperarm'+arm].rotation.set(-.115*lift,sign*(up?.19:-.1)*lift,sign*(-.12+(up?2.81:.036)*lift));
        j['lowerarm'+arm].rotation.set(-.16-(up?.072:.08)*lift,0,sign*(-.11+(up?.68:-.06)*lift));
        j['hand'+arm].rotation.set(-.08*lift,sign*(.22+.34*lift),-sign*.09*lift);
      }
    }
    // Local Y follows the mattress toward the pillow, local Z faces the ceiling.
    function lying(j,t){
      const breath=Math.sin(t*1.52),turn=.46+.078*Math.sin(t*.68);
      j.pelvis.position.set(0,.762,0);
      j.pelvis.rotation.set(-Math.PI*.5,0,0);
      j.spine_01.rotation.set(.016+.006*breath,0,0);
      j.spine_02.rotation.set(.022+.009*breath,.045,0);
      j.spine_03.rotation.set(.055,.027,0);
      j.neck_01.rotation.set(.067,.08,0);
      j.head.rotation.set(.056+.014*breath,turn,-.05);
      for(const side of ['L','R']){
        const sign=side==='L'?1:-1;
        const bend=sign>0?.092:.32;
        j['thigh'+side].rotation.set(-bend,.092*sign,.067*sign);
        j['calf'+side].rotation.set(2*bend,0,0);
        j['foot'+side].rotation.set(.25,.19*sign,0);
        j['ball'+side].quaternion.identity();
        if(side==='L'){
          j.upperarmL.rotation.set(-.21,.04,.17);
          j.lowerarmL.rotation.set(-.62+.014*breath,.12,-1.54);
          j.handL.rotation.set(.1,-1.2,.15);
        }else{
          j.upperarmR.rotation.set(.034,-.03,-.065);
          j.lowerarmR.rotation.set(.08,0,.29);
          j.handR.rotation.set(.12,-.24,.06);
        }
      }
    }
    function drive(driver){
      const {key,bar,variation,weight}=play;
      const clip=CampClips.clips;
      if(key==='falter'||key==='pause')falter(driver.byName,bar,key==='pause');
      else if(key==='stretch')stretch(driver.byName,bar);
      else if(key==='lying')lying(driver.byName,bar);
      else if(key==='dine'){
        seated(driver,false,bar);
        const j=driver.byName,lift=.5+.5*Math.sin(bar*1.87);
        j.upperarmL.rotation.set(-.47,0,.08);
        j.lowerarmL.rotation.set(-1.172,.18,-.14);
        j.handL.rotation.set(.05,1.43,-.12);
        j.upperarmR.rotation.set(-.47,0,-.14);
        j.lowerarmR.rotation.set(-1.39-.29*lift,-.11,.17);
        j.handR.rotation.set(.13+.22*lift,-.33,.12);
        if(actor.mesh.dye)actor.mesh.dye.curl.value=.58;
      }else if(key==='sit'||key==='rest')seated(driver,key==='rest',bar);
      else if(key==='dance'||key==='jump'){
        const b=bar+(key==='jump'?8:0);
        const v=(b%16+16)%16;
        const loop=v>=8?clip.flight:clip.line;
        driver.animate(loop,v/8,weight);
        driver.turn('neck_01',.031*Math.sin(b*Math.PI+.731)*weight,variation*.09*weight,0);
        driver.turn('head',.037*Math.sin(b*Math.PI*2+.1)*weight,.064*Math.cos(b*1.25)*weight,0);
        if(actor.mesh.dye)actor.mesh.dye.curl.value=.19+weight*(.37+.23*Math.sin(b*3.14159));
      }else if(clip[key]){
        driver.animate(clip[key],bar/4,weight);
        if(key==='stand'){
          driver.turn('spine_03',.023*weight,Math.sin(bar*1.57)*.085*weight,0);
          driver.turn('head',(.036*Math.sin(bar*3.14159+.47)-.069)*weight,.071*Math.sin(bar*1.54)*weight,0);
        }
        if(actor.mesh.dye)actor.mesh.dye.curl.value=.19+weight*(key==='sip'?.82:key==='count'?.38:.118);
      }
      driver.turn('neck_01',play.nod*.28,play.look*.34,-play.look*.043);
      driver.turn('head',play.nod*.72,play.look*.66,-play.look*.035);
      if(cup?.mesh.parent&&key==='sip')cup.hold(bar);
      driver.track=key||'idle';
    }
    function pose(key,beat=0,mix=1,look=0,nod=0,v=0){
      if(key==='dine'&&!spoon?.parent){spoon??=CampDining.spoon();d.byName.handR.add(spoon)}
      play.key=key;play.bar=beat;play.weight=ease(mix);play.look=clamp(look,-.89,.89);play.nod=clamp(nod,-.37,.43);play.variation=v;
      d.performance=drive;
    }
    // 换位片段也临时接管骨骼。中途跳过时必须一并释放，才能回到走路状态。
    function carryCup(){cup??=freshCup(d);actor.cup=cup.mesh;d.byName.handR.add(cup.mesh)}
    function clear(){
      if(cup?.mesh.parent){cup.mesh.removeFromParent();actor.cup=null}
      spoon?.removeFromParent();d.performance=null;play.key='';
    }
    function gesture(key,t,seconds,bpm=100,delay=0,v=0){
      const elapsed=Math.max(0,t-delay);
      const weight=ease(elapsed/.41)*(1.-ease((t-seconds+.48)/.46));
      const b=elapsed*bpm/60;
      if(key==='dance')pose('dance',b,weight,0,0,v);
      else if(key==='sing')pose('stand',b*.73,weight,0,0,v);
      else if(key==='look')pose('hello',Math.min(3.997,4*t/seconds),weight,0,.043*Math.sin(t*5));
      else if(key==='drink'||key==='eat')pose('sip',4*t/seconds,weight);
      else if(key==='read')pose('read',4*t/seconds,weight);
      else if(key==='count')pose('count',b,weight);
      else if(key==='sit'||key==='rest')pose(key,4*t/seconds,1);
      else pose('ear',4*t/seconds,weight,.4*Math.sin(t*.829),-.091);
    }
    return Object.assign(play,{pose,clear,gesture,carryCup});
  }
  return {bind,ease,clamp};
})();
