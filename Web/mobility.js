/* Shared PC controller for the showroom, island and indoor performances. */
'use strict';
const LinMotion=(()=>{
  const T=HH;
  const sat=v=>Math.max(0,Math.min(1,v));
  const smooth=x=>sat(x)*sat(x)*(3.-2.*sat(x));
  const parsed=new WeakMap();
  // Metres in bind space. The stage applies the character's height separately.
  // Shoulder, elbow, forearm lag and chest angles are walking-only offsets.
  const walks={
    '001':{stride:1.445,width:.068,sway:.021,lift:.96,arm:-.041,elbow:.024,lag:0,chest:-.027,twist:-.017},
    '090':{stride:1.374,width:.057,sway:.023,lift:1.13,arm:.023,elbow:-.015,lag:-.019,chest:-.012,twist:.023},
    '032':{stride:1.438,width:.075,sway:.032,lift:.93,arm:-.016,elbow:.034,lag:.054,chest:.008,twist:.017},
    '022':{stride:1.339,width:.063,sway:.026,lift:1.06,arm:.044,elbow:-.063,lag:.015,chest:.037,twist:.008}
  };
  function decode(clip){
    if(!parsed.has(clip)){
      const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(clip.value):Uint8Array.from(atob(clip.value),c=>c.charCodeAt(0));
      parsed.set(clip,Float32Array.from(new Int16Array(bytes.buffer),x=>x/30000));
    }
    return parsed.get(clip);
  }
  function attach(actor,detail=false,renderer=null){
    if(!actor||actor.driver)return actor?.driver;
    const root=actor.root,mesh=actor.mesh;
    const nodes=LinStride.names.map(n=>root.getObjectByName(n));
    if(nodes.some(n=>!n))throw Error('角色骨骼版本不一致');
    const A=new T.Quaternion(),B=new T.Quaternion(),C=new T.Quaternion(),P=new T.Vector3(),Q=new T.Vector3();
    const byName=Object.fromEntries(nodes.map(n=>[n.name,n]));
    const tracks=LinStride.clips,levels={street:mesh.geometry};
    let pitch=0,lean=0,phase=.216,jog=0,lead=0,moveWeight=0,now=0,last=-1;
    let reach=0,strike=0,brake=0;
    // A visitor's face and personal sole data arrive after the shared rig.
    let hero=!!actor.face&&detail,style=hero&&walks[mesh.userData?.code];
    let corner=0,sink=0,hipHeight=null,walkMix=0,walkBlend=0,fromSprint=false;
    const driver={nodes,byName,levels,track:'idle',quality:'street',stride:0,performance:null,travel:0};
    const arm=nodes.map(n=>/^(?:clavicle|upperarm|lowerarm|hand)/.test(n.name));
    function animate(a,t,w=1,b=null,r=0,armMix=w){
      const arr=decode(a),second=b&&decode(b);
      const x=((t%1)+1)%1*a.n,i=Math.floor(x),f=x-i;
      const row=a.stride*i,next=a.stride*((i+1)%a.n);
      const tmp=(d,p,q)=>p.fromArray(d,row).lerp(q.fromArray(d,next),f);
      tmp(arr,P,Q);
      if(second){
        Q.set(second[row]*(1-f)+second[next]*f,second[row+1]*(1-f)+second[next+1]*f,second[row+2]*(1-f)+second[next+2]*f);
        P.lerp(Q,r);
      }
      nodes[0].position.lerp(P,w);
      for(let k=0;k<nodes.length;k++){
        const offset=3+4*k;
        A.fromArray(arr,row+offset).slerp(B.fromArray(arr,next+offset),f);
        if(second){
          B.fromArray(second,row+offset).slerp(C.fromArray(second,next+offset),f);
          A.slerp(B,r);
        }
        nodes[k].quaternion.slerp(A.normalize(),arm[k]?armMix:w);
      }
    }
    function turn(name,x,y,z){
      byName[name].quaternion.multiply(A.setFromEuler(euler.set(x,y,z,'YXZ')));
    }
    const euler=new T.Euler();
    // The P2 character uses the same game mesh in the field and close-ups.
    // The ensemble has its own immutable far mesh. Camera changes do no I/O.
    levels.far=levels.street;
    const warm=()=>{},select=()=>{};
    driver.releasePortrait=()=>{};
    driver.farRequest=Promise.resolve();
    driver.quality=actor.face?'P2':'cast';
    // Joint-space blends between a straight idle and bent knees can put
    // the soles below the floor. Resolve at the two ankles while blending.
    const links=['L','R'].map(side=>['thigh','calf','foot'].map(k=>byName[k+side]));
    const ankle=new T.Vector3(),offset=new T.Vector3(),rot=new T.Quaternion();
    function support(){
      const hip=nodes[0];let y=0;
      for(const chain of links){
        ankle.copy(hip.position);rot.copy(hip.quaternion);
        for(const b of chain){
          ankle.add(offset.copy(b.position).applyQuaternion(rot));rot.multiply(b.quaternion);
        }
        const a=offset.set(0,0,1).applyQuaternion(rot).y;
        const h=.095*Math.sqrt(Math.max(0,1-a*a))+(a>0?.059*a:-.126*a);
        y=Math.max(y,h-ankle.y);
      }
      hip.position.y+=Math.min(.033,y);
    }
    // Contact-space correction only during stance. Keep the captured heel
    // and toe roll. The knee bends in the original mocap plane. Anchors live in
    // horizontal island coordinates and are thrown away at cuts or teleports.
    const feet=links.map(([upper,lower,foot],i)=>({
      upper,lower,foot,a:lower.position.length(),b:foot.position.length(),
      offset:i*.5,anchor:false,x:0,y:0,heading:0,shift:0,side:i?-1:1,
      goal:new T.Vector3(),rot:new T.Quaternion(),ball:byName[i?'ballR':'ballL'],
      prevX:NaN,prevY:NaN,lift:0,gain:0,stepping:false
    }));
    const start=new T.Vector3(),knee=new T.Vector3(),end=new T.Vector3(),sole=new T.Vector3();
    const reachDir=new T.Vector3(),hinge=new T.Vector3(),joint=new T.Vector3(),goal=new T.Vector3();
    const q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion();
    const Y=new T.Vector3(0,1,0);
    // Template trainers in ankle space, in mm. Last component is the
    // fraction following the ball joint. Sample both sides and the heel.
    const outline=[
      [-54,-93,-43,0],[12,-93,-54,0],[4,-92,-60,0],[-3,-89,-71,0],
      [25,-92,-51,0],[-47,-89,-63,0],[-34,-98,128,0],[54,-98,116,0],
      [54,-98,131,0],[49,-98,159,.38],[-23,-98,175,.72],[-27,-98,166,.53],
      [38,-96,184,.86],[-3,-95,196,.98],[-7,-93,203,1],[12,-92,205,1]
    ];
    const footUp=new T.Vector3(),toeUp=new T.Vector3(),invFoot=new T.Quaternion();
    function floorHeight(leg){
      // Dot products in the bind frame avoid transforming every shoe vertex.
      footUp.copy(Y).applyQuaternion(invFoot.copy(q3).invert());
      toeUp.copy(footUp).applyQuaternion(invFoot.copy(leg.ball.quaternion).invert()).sub(footUp);
      const at=toeUp.dot(leg.ball.position)*1000;
      let h=0;
      for(const p of mesh.userData?.soles?.[leg.side===1?0:1]||outline){
        const x=p[0]*leg.side;
        const v=footUp.x*x+footUp.y*p[1]+footUp.z*p[2]+p[3]*(toeUp.x*x+toeUp.y*p[1]+toeUp.z*p[2]-at);
        h=Math.max(h,-v);
      }
      return h*.001+.00035;
    }
    // Smooth cyclic samples at 5% intervals. Phase zero is heel contact.
    // Heights in mm, pitch in degrees (positive toe-up). The ankle rolls
    // from the heel onto the sole, then the forefoot while the heel rises.
    const pitchKeys=[15,5,1.6,1.55,1.5,1.45,1.4,.85,-.6,-4.6,-12,-29,-47,-51,-43,-31,-15,-1,9,16.5];
    const toeKeys=[0,0,0,0,0,0,0,.2,.7,4.5,10,20,24,17,8,3,1,0,0,0];
    const liftKeys=[0,0,0,0,0,0,0,0,0,0,0,0,3,26,34,24,18,32,39,16];
    const hipKeys=[874,871,882,895,905,910,907,901,893,884];
    function cycle(keys,t){
      const n=keys.length,x=t*n,i=Math.floor(x),f=x-i;
      const a=keys[(i+n-1)%n],b=keys[i%n],c=keys[(i+1)%n],d=keys[(i+2)%n];
      return b+.5*f*((c-a)+f*((2*a-5*b+4*c-d)+f*(3*(b-c)+d-a)));
    }
    const ankleAxis=new T.Vector3(1,0,0),radian=Math.PI/180;
    function shoeGoal(leg,tr,dt,mps,t,co,si){
      const rest=mps<.08&&Math.abs(tr.twist)<.46;
      const w=smooth(moveWeight),run=smooth(jog),u=t>.78?t-1:t;
      const stride=driver.stride;
      // Bring the heel forward, roll the shoe, then lift off the toe. The
      // swing is free, while the support point stays in island coordinates.
      const load=smooth((u+.108)/.116)*(1-smooth((u-.363)/.192))*(1-run);
      const anticipate=smooth((Math.abs(tr.ahead||0)-.06)/1.04);
      const approach=tr.backing?0:w*(1-.93*Math.min(corner,anticipate))*smooth(mps/1.07);
      const targetZ=(.223-u)*stride;
      sole.z+=(targetZ-sole.z)*load*approach;
      let rollZ=0;
      if(walkMix>0){
        // A shortened first step after a turn puts the ankle behind the
        // usual footprint. Roll onto the forefoot as the hip passes it.
        const plantZ=.370+(style?(style.stride-1.413)*.26:0);
        const behind=leg.anchor ? plantZ-stride*t-si*(leg.x-tr.x)-co*(leg.y-tr.y) : 0;
        const rollTime=t+Math.min(.105,Math.max(0,behind/stride))*
          smooth((t-.21)/.13)*(1-smooth((t-.39)/.19));
        const pitch=cycle(pitchKeys,rollTime)*radian,toe=cycle(toeKeys,rollTime)*radian;
        const tilt=Math.asin(Math.min(1,Math.max(-1,offset.set(0,0,1).applyQuaternion(q3).y)));
        q3.multiply(B.setFromAxisAngle(ankleAxis,(tilt-pitch)*walkMix));
        leg.ball.quaternion.slerp(B.setFromAxisAngle(ankleAxis,-toe),walkMix);
        // The anchor is the flat sole's projected centre. Pivot on the
        // contacting part of the shoe so rolling does not move that point.
        const alpha=pitch-.026;
        rollZ=walkMix*(alpha>0?-.055*(1-Math.cos(alpha))-.093*Math.sin(alpha):
          .155*(1-Math.cos(alpha))-.055*Math.sin(alpha)-.043*Math.sin(alpha+toe));
        const flight=smooth((t-.586)/.411);
        const supportZ=plantZ-stride*t+flight*stride;
        sole.z+=(supportZ-sole.z)*walkMix;
        const width=(style?.width??.066)+.012*Math.sin(flight*Math.PI);
        sole.x+=(leg.side*width-sole.x)*walkMix;
      }
      sole.x+=.022*leg.side*corner*(1-run);
      if(tr.backing){
        sole.x=leg.side*.097;
        sole.z=-.048;
      }
      const x=tr.x-co*sole.x+si*sole.z,y=tr.y+si*sole.x+co*sole.z;
      const off=.392-.17*run;
      const release=smooth((u-off)/(.175-.076*run));
      const swing=smooth((t-.558)/.154)*(1-smooth((t-.78)/.202));
      const plantEarly=tr.backing?1:Math.max(smooth((corner-.08)/.64),smooth((.75-mps)/.60)*(tr.push<-.01?1:0));
      let lift=.046*swing*w*(1-plantEarly),gain=0;
      if(walkMix>0)lift+=(Math.max(0,cycle(liftKeys,t))*.001*(style?.lift??1)*(1-plantEarly)-lift)*walkMix;
      let dx=leg.x-x,dy=leg.y-y,slip=Math.hypot(dx,dy);
      const other=feet[leg.side===1?1:0];
      if(slip>1.6){leg.anchor=false;leg.shift=0}
      const planted=u>=-.018+.081*run&&u<=off;
      const tilt=Math.abs(offset.set(0,0,1).applyQuaternion(q3).y);
      leg.stepping=false;
      const landing=tr.backing||(w<.72&&tilt<.126||plantEarly>.65&&u>-.2&&u<.46)&&lift<.003+.005*walkMix&&run<.28;
      if(!leg.anchor&&(planted||landing)){
        leg.anchor=true;leg.x=x;leg.y=y;leg.heading=tr.face;
        dx=dy=slip=0;leg.gain=1;
      }
      if(leg.anchor){
        const yaw=Math.atan2(Math.sin(tr.face-leg.heading),Math.cos(tr.face-leg.heading));
        const farther=Math.hypot(leg.x-tr.x,leg.y-tr.y)>Math.hypot(other.x-tr.x,other.y-tr.y)-.012;
        const gather=(rest||mps<.44&&tr.push<-.01)&&w<.86&&slip>.028&&(w<.22||farther)&&leg.gain>.77;
        const rotate=Math.abs(tr.twist)>1.55&&mps<.37;
        const pivot=tr.backing?slip>.094:!rest&&(
          rotate&&Math.abs(yaw)>.39&&farther||w>.38&&(slip>.103&&u<off||Math.abs(yaw)>.5&&u<.41));
        // Give the more extended foot the recovery step. Hand off the
        // weight to the other leg before transferring the next support.
        const changeFoot=gather&&other.anchor||pivot&&(other.lift<.007||Math.abs(yaw)>.47);
        if(!leg.shift&&!other.shift&&!other.stepping&&changeFoot){
          leg.shift=.0001;
          leg.duration=tr.backing?.254:gather?.18+Math.min(.09,slip*.37):.177;
        }
        gain=tr.backing?1:1-release*smooth((w-.45)/.4)*(1-plantEarly*smooth((.6-u)/.18));
        if(!leg.shift&&lift>.006&&u<-.08&&w<.82){gain=0}
        if(!leg.shift&&u>off&&leg.gain<.75&&gain>leg.gain){
          gain=Math.max(0,leg.gain-12*dt);
        }
        if(leg.shift){
          leg.stepping=true;
          const s=leg.shift=Math.min(1,leg.shift+dt/leg.duration);
          lift=Math.max(lift,.041*smooth(s/.42)*smooth((1-s)/.42));
          gain=1-smooth((s-.144)/.712);
          if(s>=.81){
            leg.shift=0;
            leg.anchor=planted||w<.72||plantEarly>.5;
            leg.x=x;leg.y=y;leg.heading=tr.face;gain=1;dx=dy=0;
          }
        }
        else if(gain<.001)leg.anchor=false;
        if(leg.anchor){
          const yawFix=leg.heading===tr.face?0:Math.max(-.57,Math.min(.57,yaw))*gain;
          q3.premultiply(B.setFromAxisAngle(Y,yawFix));
        }
      }
      leg.lift=lift;leg.gain=gain;
      const floor=floorHeight(leg);
      lift+=(Math.max(0,end.y-floor)-lift)*run;
      goal.copy(sole);
      goal.x+=(-co*dx+si*dy)*gain;
      goal.z+=(si*dx+co*dy)*gain;
      // A new heading may move the desired contact by an entire stride.
      // Carry the remainder forward while keeping the shoe off the ground.
      const px=tr.x-co*goal.x+si*goal.z,py=tr.y+si*goal.x+co*goal.z;
      const sx=leg.prevX-px,sy=leg.prevY-py,d=Math.hypot(sx,sy),limit=dt*(5.63+run*3.4);
      leg.sweep=d>0?smooth((d/Math.max(dt,.0001)-.2)/.93)*smooth(corner*9):0;
      const carry=d>limit+.007*walkMix&&d<.80?1-limit/d:0;
      if(carry){
        goal.x+=(-co*sx+si*sy)*carry;
        goal.z+=(si*sx+co*sy)*carry;
        // During a pivot, keep clearance until the recovering foot has
        // travelled the remaining distance, even at a low frame rate.
        const clearance=walkMix>0?Math.min(.016,limit*.25):.059;
        lift=Math.max(lift,.033*smooth((d-limit)/clearance));
        leg.lift=lift;
      }
      leg.prevX=carry?px+sx*carry:px;leg.prevY=carry?py+sy*carry:py;
      goal.sub(offset.set(0,-.098,.021).applyQuaternion(q3));
      if(walkMix>0)goal.z+=rollZ+walkMix*(offset.z-.021);
      goal.y=floor+lift;
      // Extra hip clearance requested by this leg before the IK solve.
      const vx=goal.x-start.x,vz=goal.z-start.z,vy=goal.y-start.y;
      leg.sink=Math.max(0,-vy-Math.sqrt(Math.max(.25,(leg.a+leg.b-.003)**2-vx*vx-vz*vz)));
      leg.load=smooth((.48-u)/.095)*gain*(1-walkMix*(1-smooth((u+.01)/.053)));
      leg.roll=smooth((tilt-.04)/.20)*(1-run);
      leg.goal.copy(goal);leg.rot.copy(q3);
    }
    function resetFeet(){
      for(const f of feet){
        f.anchor=f.stepping=false;f.shift=f.lift=f.gain=0;f.prevX=f.prevY=NaN;
      }
      corner=sink=walkMix=walkBlend=0;hipHeight=null;fromSprint=false;
    }
    function legPose({upper,lower,foot}){
      const hip=nodes[0];
      start.copy(upper.position).applyQuaternion(hip.quaternion).add(hip.position);
      q1.multiplyQuaternions(hip.quaternion,upper.quaternion);
      knee.copy(lower.position).applyQuaternion(q1).add(start);
      q2.multiplyQuaternions(q1,lower.quaternion);
      end.copy(foot.position).applyQuaternion(q2).add(knee);
      q3.multiplyQuaternions(q2,foot.quaternion);
      sole.set(0,-.098,.021).applyQuaternion(q3).add(end);
    }
    function plant(tr,dt,mps){
      if(!tr||!Number.isFinite(tr.x)||!Number.isFinite(tr.face))return;
      const hip=nodes[0],co=Math.cos(tr.face),si=Math.sin(tr.face);
      if(hero){
        for(const leg of feet){
          legPose(leg);
          shoeGoal(leg,tr,dt,mps,(phase+leg.offset)%1,co,si);
        }
        const gap=Math.min(feet[0].lift,feet[1].lift);
        if(gap>0||corner>.001)for(const leg of feet){
          const other=feet[leg.side===1?1:0];
          // A recovery step can overlap the next swing. Keep the fast shoe
          // clear until its heel slows and put the weight on the slower one.
          const hold=other.stepping?leg.lift:gap;
          const support=leg.stepping?0:Math.max(0,hold-.023*leg.sweep);
          const lower=Math.min(support,leg.lift-.013*leg.sweep)*(1-smooth(jog));
          leg.goal.y-=lower;leg.sink+=lower;
        }
        // A straight stride can shorten as the toe rolls off. During
        // braking and pivoting leave room for the planted leg to bend.
        const transfer=Math.max(smooth(corner*2),smooth(1-mps/1.26),smooth(Math.abs(tr.push||0)*4));
        let duck=0;
        for(const leg of feet)duck=Math.max(duck,Math.min(.003+.041*Math.max(leg.load,transfer),leg.sink));
        sink+=Math.max(-dt*.26,Math.min(dt*.46,duck-sink));
        hip.position.y-=sink;
      }
      for(const leg of feet){
        const {upper,lower,foot,a,b}=leg;
        const t=(phase+leg.offset)%1,off=.34-.136*jog;
        legPose(leg);
        if(hero){
          goal.copy(leg.goal);q3.copy(leg.rot);
          const vx=goal.x-start.x,vz=goal.z-start.z,vy=goal.y-start.y;
          // Ease into extension as the ankle rolls. Keep full horizontal
          // range when the shoe is flat to avoid sliding the support foot.
          const cap=(a+b-.0022)**2-vy*vy,flat=vx*vx+vz*vz;
          const pad=(.037-.024*walkMix)*leg.roll;
          if(flat>cap-pad&&cap>0&&flat>0){
            const r=pad>0&&flat<cap+pad?flat-(flat-cap+pad)**2/(4*pad):cap;
            const s=Math.sqrt(Math.max(0,r/flat));goal.x=start.x+s*vx;goal.z=start.z+s*vz;
          }
        }
        else{
          const x=tr.x-co*sole.x+si*sole.z,y=tr.y+si*sole.x+co*sole.z;
          // Keep a supporting sole in world space through braking. A small
          // recovery step, rather than joint interpolation, returns it to rest.
          const rest=mps<.085&&Math.abs(tr.twist)<.45;
          const rolling=offset.set(0,0,1).applyQuaternion(q3).y;
          const lifted=sole.y>.024||Math.abs(rolling)>.18;
          const atHeel=t<.077-.032*jog||t>.90;
          const stance=t<off+.055&&!atHeel;
          let dx=leg.x-x,dy=leg.y-y,slip=Math.hypot(dx,dy);
          if(slip>.52||lifted&&leg.shift===0){
            leg.anchor=false;leg.shift=0;
          }
          if(!rest&&leg.shift>0){leg.anchor=false;leg.shift=0}
          if(!leg.anchor){
            if(sole.y>.011||Math.abs(rolling)>.097||(!rest&&!stance&&moveWeight>.42))continue;
            leg.anchor=true;leg.heading=tr.face;leg.x=x;leg.y=y;
            dx=dy=slip=0;
          }
          const yaw=Math.atan2(Math.sin(tr.face-leg.heading),Math.cos(tr.face-leg.heading));
          let gain=1,raise=0;
          if(rest){
            const other=feet[leg.offset===0?1:0];
            if(!leg.shift&&moveWeight<.22&&slip>.021&&other.anchor&&!other.shift)leg.shift=.00001;
            if(leg.shift){
              leg.shift=Math.min(1,leg.shift+dt/(.155+Math.min(.12,slip*.43)));
              gain=1-smooth((leg.shift-.08)/.84);
              raise=Math.sin(Math.PI*leg.shift)**2*Math.min(.053,.015+.17*slip);
              if(leg.shift>=1){leg.shift=0;leg.anchor=false;continue}
            }
          }else{
            gain=1-smooth((t-off)/(.106-.028*jog));
            if(atHeel&&moveWeight>.45)gain=0;
            // Plant the turn about the weighted foot. Step out before crossing
            // the other ankle or exceeding leg reach, keeping the knee flexed.
            const swing=Math.max(smooth((slip-.102)/.164),smooth((Math.abs(yaw)-.67)/.84));
            raise=.055*Math.sin(Math.PI*swing);
            gain*=1-swing;
            if(gain<.0001){leg.anchor=false;continue}
          }
          if(slip>.32&&!leg.shift){leg.anchor=false;continue}
          const angle=Math.max(-.58,Math.min(.58,yaw))*gain;
          q3.premultiply(B.setFromAxisAngle(Y,angle));
          const height=(rest&&moveWeight<.55?0:Math.max(0,sole.y-.002)) + raise;
          goal.copy(sole);
          goal.x+=(-co*dx+si*dy)*gain;
          goal.z+=(si*dx+co*dy)*gain;
          goal.y=height;
          goal.sub(offset.set(0,-.098,.021).applyQuaternion(q3));
        }
        reachDir.subVectors(goal,start);
        const length=reachDir.length(),r=Math.min(a+b-.001,Math.max(Math.abs(a-b)+.001,length));
        reachDir.normalize();
        hinge.subVectors(knee,start);
        hinge.addScaledVector(reachDir,-hinge.dot(reachDir));
        if(hero){
          // Preserve the captured bend without allowing a near-straight
          // leg to flip the knee sideways when the heading reverses.
          offset.set(.045*leg.side,0,1);
          offset.addScaledVector(reachDir,-offset.dot(reachDir)).normalize();
          const bend=smooth((hinge.length()-.008)/.08);
          hinge.normalize();
          const agree=smooth((hinge.dot(offset)+.21)/.95);
          hinge.lerp(offset,1-bend*agree*(.72-.42*corner)*(1-.76*walkMix));
        }
        if(hinge.lengthSq()<.00004){
          hinge.set(0,0,1);hinge.addScaledVector(reachDir,-hinge.dot(reachDir));
        }
        const along=(a*a-b*b+r*r)/(2*r);
        joint.copy(start).addScaledVector(reachDir,along).addScaledVector(hinge.normalize(),Math.sqrt(Math.max(0,a*a-along*along)));
        goal.copy(start).addScaledVector(reachDir,r);
        A.setFromUnitVectors(P.subVectors(knee,start).normalize(),Q.subVectors(joint,start).normalize());
        q1.premultiply(A);
        A.setFromUnitVectors(P.subVectors(end,knee).normalize(),Q.subVectors(goal,joint).normalize());
        q2.premultiply(A);
        upper.quaternion.copy(hip.quaternion).invert().multiply(q1);
        lower.quaternion.copy(q1).invert().multiply(q2);
        foot.quaternion.copy(q2).invert().multiply(q3);
      }
    }
    function update(dt,weight,speed,info){
      if(detail&&!hero&&actor.face){
        hero=true;style=walks[mesh.userData?.code];resetFeet();
      }
      now+=dt;
      animate(tracks.idle,now*.244);
      if(mesh.dye?.curl)mesh.dye.curl.value=.19;
      if(driver.performance){resetFeet();driver.performance(driver,dt);return}
      const distance=info?.meter??dt*1.10625*speed*weight;
      const mps=distance/Math.max(.0001,dt);
      const turnVel=info?.twist||0;
      if(hero){
        const arc=smooth((Math.abs(turnVel)-1.1)/5.6);
        corner+=(arc-corner)*(1-Math.exp(-dt*(arc>corner?18:10)));
      }
      const fast=smooth((mps-1.66)/.99);
      jog+=(fast-jog)*(1-Math.exp(-dt*(fast>jog?10.1:8.4)));
      const stride=1.413+.708*jog+(style&&!info?.sprinting?(style.stride-1.413)*walkMix:0);
      const pivot=sat(Math.abs(turnVel)*.158)*(1.-sat(mps/.91));
      const drive=info?.backing?.26*weight:sat(weight+.48*pivot);
      const settling=drive<moveWeight;
      moveWeight+=(drive-moveWeight)*(1-Math.exp(-dt*(settling?13.3:18.5)));
      reach+=(moveWeight-reach)*(1-Math.exp(-dt*(settling?12.7:20.4)));
      if(reach<.003&&moveWeight<.003&&drive<.002)reach=moveWeight=0;
      driver.stride=stride;
      driver.travel+=distance;
      if(moveWeight){
        if(now-last>.18)phase=(strike++%2===0?.211:.711);
        const before=phase;
        const gather=settling?.38*moveWeight*(1-sat(mps/.73)):0;
        phase=(phase+distance/stride+dt*(pivot*.86+gather))%1;
        if(info){
          info.cycle=phase;
          if(mps>.13&&(before<.5)!==(phase<.5))info.contacts=(info.contacts||0)+1;
        }
        last=now;
        const walking=hero?1-smooth(jog):0;
        const blend=smooth(moveWeight)*(1-.56*corner*walking);
        animate(tracks.walk,phase,blend,jog>.0001?tracks.jog:null,jog,smooth(reach)*(1-walking*(.135+.22*corner)));
        if((!hero||!Number.isFinite(info?.x))&&(moveWeight<.99||jog>.003&&jog<.997))support();
        if(hero){
          const hip=nodes[0];
          hip.position.y+=walking*blend*(.883-hip.position.y)*.325;
          hip.position.y-=walking*(.017*corner+.012*smooth((.83-mps)/.65)*moveWeight*smooth(-(info?.push||0)*1.75));
          const counter=walking*blend*Math.sin(phase*Math.PI*2-.13);
          turn('spine_02',0,.021*counter,.009*counter);
          turn('neck_01',0,-.012*counter,-.008*counter);
        }
        if(mesh.dye?.curl)mesh.dye.curl.value=.19+.11*reach+.67*jog*reach;
        const look=.048*Math.sin(1.53*now+.31)*Math.sin(.71*now-.21)*reach;
        turn('head',-.012*Math.sin(now*2.24)*reach,look,0);
        const follow=.029*reach*Math.sin(now*1.57);
        turn('lowerarmL',follow,0,0);turn('lowerarmR',-.83*follow,0,0);
      }
      if(hero){
        const hip=nodes[0];
        hipHeight=hipHeight===null?hip.position.y:hipHeight+(hip.position.y-hipHeight)*(1-Math.exp(-dt*34));
        hip.position.y+=(hipHeight-hip.position.y)*(1-smooth(jog));
        // Retain mocap timing, shoulder counter-rotation and the run. Shape
        // the walk before IK so the weight-bearing knee can yield then extend.
        const straight=1-smooth(corner*2.3);
        if(info?.sprinting)fromSprint=true;
        else if(mps<.08||info?.push>=-.05)fromSprint=false;
        const target=fromSprint||info?.backing||!Number.isFinite(info?.x)?0:
          straight*smooth((mps-.35)/.84)*(1-smooth((mps-1.52)/.57))*smooth(moveWeight);
        walkBlend+=Math.max(-dt*6,Math.min(dt*4.9,target-walkBlend));
        walkMix=smooth(walkBlend);
        if(walkMix){
          const a=phase*2*Math.PI;
          // A shorter step needs a slightly higher hip at heel contact.
          const height=cycle(hipKeys,phase*2)*.001-(style?(style.stride-1.413)*.10*Math.cos(a)**2:0);
          hip.position.y+=(height-hip.position.y)*walkMix;
          hip.position.x+=((style?.sway??.027)*Math.sin(a-.28)-hip.position.x)*.68*walkMix;
          const roll=(.052*Math.sin(a+.11)-hip.rotation.z)*.78*walkMix;
          turn('pelvis',0,0,roll);
          turn('spine_01',0,0,-.87*roll);
          if(style){
            const forward=style.chest*walkMix,twist=style.twist*walkMix*Math.cos(a-.13);
            turn('spine_02',forward,twist,0);
            turn('neck_01',-.65*forward,-.68*twist,0);
          }
          for(const s of ['L','R']){
            const sign=s==='L'?1:-1;
            const swing=style?sign*style.arm*Math.cos(a-.15):0;
            const follow=style?style.elbow+sign*style.lag*Math.sin(a-.18):0;
            turn('upperarm'+s,walkMix*(.041-.015*sign*Math.cos(a-.15)+swing),0,0);
            turn('lowerarm'+s,walkMix*(.039-.071*sign*Math.cos(a-.3)+follow),0,0);
          }
        }
      }
      plant(info,dt,mps);
      const acc=Math.min(1.4,Math.max(-1.42,info?.push||0));
      brake+=(Math.min(0,acc)-brake)*(1-Math.exp(-dt*10.4));
      pitch+=((acc*.04-.013*brake)-pitch)*(1-Math.exp(-dt*14.));
      lean+=(Math.min(1,Math.max(-1,turnVel/4.))*Math.min(1.,mps*.62)-lean)*(1-Math.exp(-dt*9.));
      lead+=(Math.min(.55,Math.max(-.55,(info?.ahead||0)*.44+turnVel*.037))-lead)*(1-Math.exp(-dt*17.4));
      turn('spine_01',pitch,-lead*.17,lean*.061);
      turn('spine_03',-.23*pitch,-lead*.18,lean*.038);
      turn('neck_01',-.53*pitch,-lead*.28,-lean*.033);
      turn('head',-.29*pitch,-lead*.46,-lean*.04);
      const breathing=.0062*Math.sin(now*2.47+.13);
      for(const s of ['L','R'])turn('clavicle'+s,0,0,(s==='L'?1:-1)*breathing);
      driver.track=moveWeight<.032?'idle':jog<.48?'walk':'jog';
    }
    Object.assign(driver,{select,warm,update,turn,animate,reset(){resetFeet();moveWeight=reach=brake=jog=lead=lean=pitch=strike=0;last=-1;phase=.211}});
    actor.driver=driver;
    return driver;
  }
  return {attach};
})();
