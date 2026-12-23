/* 许遥的推车停在食堂左手边。小道具和烤肠都合并到推车网格。 */
'use strict';
const CampSnackCart=(()=>{
  const {name,no}=CampCast.vendor;
  const icon=`<svg class="grillIcon" viewBox="0 0 80 80" aria-hidden="true">
    <path d="M9 71 32 48" stroke="#884220" stroke-width="7"/><path d="M9 71 32 48" stroke="#ffe7a1" stroke-width="3"/>
    <g transform="rotate(-40 42 39)" stroke-width="2.2" stroke="#7e301d">
      <rect x="11" y="25" width="65" height="27" rx="13.5" fill="#be4225"/>
      <rect x="12" y="26" width="62" height="20" rx="10" stroke="none" fill="#ee6d32"/>
      <path d="M19 34q2-4 7-4m40 1 2 1" stroke="#ffd395" stroke-width="3"/>
      <path d="m30 26 4 12 2-12m6 0 4 13 2-13m6 0 4 11 2-11" fill="#ffbd6a" stroke="#9e391c"/>
    </g>
    <path d="M17 29q-4-4-1-8t0-8m10 9q-4-4-1-8t0-8" stroke="#a65426" stroke-width="2.5"/>
  </svg>`;
  function staff(P){
    const {x,y,z}=P.cart.position;
    const person=P.cast.add(P.W.shadows.guests,'vendor',{name,no});
    person.home={x,y:y+.71,z,yaw:Math.PI};
    person.place(x,y+.71,Math.PI,z);
  }
  function mount(W,paths){
    const {x,y}=CampCampus.points.cart,T=HH,half=Math.PI/2;
    const cart=new T.Group();
    cart.visible=false;cart.name=name+'的小吃摊';
    cart.position.set(x,y+1.08,paths.height(x,y+1.08)+.005);
    const {add,box,bar,sphere,mesh,q}=CampProps.batch();
    const blue=0x154946,coral=0xcd4421,ivory=0xffedbe,tin=0xcac7b9,wood=0xb56936,rubber=0x24272a;
    // 两个大轮和两只支脚。台面以下的彩漆木板夹在包边里。
    for(const side of [-1,1]){
      const X=side*.76;
      for(const [r,c] of [[.193,rubber],[.148,tin],[.112,blue],[.036,tin]])
        bar(c,r,X,-.184,.193,X+side*(.105-.21*r),-.184,.193);
      bar(blue,.025,X,.23,.015,X,.23,.53);
      bar(blue,.017,X,-.25,.86,X,-.25,2.27);
      bar(blue,.017,X,.25,.86,X,.25,2.38);
      bar(blue,.022,X,-.54,2.17,X,.52,2.38);
      bar(blue,.012,X,-.25,1.97,X,-.47,2.18);
      add(sphere,0xffbf5c,X,-.44,1.99,.065,.065,.096);
      bar(tin,.01,X,-.44,2.06,X,-.44,2.2);
    }
    box(blue,0,0,.58,1.51,.66,.57);
    for(let i=-8;i<=8;i++)box(i%3?wood:0xc3783d,i*.086,-.339,.585,.082,.022,.51);
    box(blue,0,0,.895,1.73,.777,.087);
    box(wood,0,0,.943,1.76,.79,.033);
    const tilt=new T.Vector3(1,0,0);
    for(let i=-5;i<=5;i++){
      const c=i%2?coral:ivory,u=i*.18;
      box(c,u,0,2.286,.181,1.2,.046,q.setFromAxisAngle(tilt,.185));
      box(c,u,-.59,2.101,.181,.022,.16);
      bar(c,.09,u,-.602,2.025,u,-.579,2.025);
    }
    // Two rows of skewers on a steel roller grill. All parts share the cart's material.
    const red=0xae3422,steel=0xb4b9b9,dark=0x423b39;
    box(red,-.18,-.025,1.015,1.01,.53,.11);
    box(dark,-.18,-.025,1.071,.964,.49,.018);
    for(const u of [-.675,.315])box(steel,u,-.025,1.089,.024,.53,.053);
    for(let i=0;i<7;i++)bar(steel,.023,-.669,-.261+i*.078,1.085,.303,-.261+i*.078,1.085);
    for(const u of [-.60,-.48]){
      bar(dark,.037,u,-.309,1.013,u,-.284,1.013);
      box(ivory,u,-.311,1.028,.006,.004,.019);
    }
    for(let i=0;i<5;i++)box(dark,.084+i*.032,-.291,1.012,.013,.005,.06);
    const tip=new T.SphereGeometry(1,10,6);
    for(let row=0;row<5;row++)for(const side of [-1,1]){
      if(row===3&&side<0||row===1&&side>0)continue;
      const cx=-.18+side*(.19+.022*Math.sin(row*4+side)),cy=-.222+row*.078,cz=1.107;
      const color=[0xc4471d,0xcd5123,0xb83618][(row+side+1)%3];
      bar(0xe2b36d,.003,cx,cy,cz,cx+side*.231,cy,cz);
      bar(color,.024,cx-.099,cy,cz,cx+.099,cy,cz);
      for(const dir of [-1,1])add(tip,color,cx+dir*.099,cy,cz,.022,.024,.024);
      for(let j=-2;j<=2;j++){
        const u=cx+j*.037;
        bar(0x882509,.0025,u-.009,cy-.023,cz+.004,u+.001,cy-.017,cz+.017);
        bar(0xf39548,.0027,u+.001,cy-.017,cz+.017,u+.013,cy-.003,cz+.024);
      }
    }
    // Sauce bottles, a bamboo skewer cup and folded takeaway sleeves.
    for(const [u,v,t] of [[.412,-.041,red],[.54,-.004,0xeaa028]]){
      bar(t,.055,u,v,.96,u,v,1.149);
      add(sphere,t,u,v,1.145,.055,.055,.035);
      bar(ivory,.035,u,v,1.166,u,v,1.191);
      add(new T.CylinderGeometry(.006,.017,.062,12),ivory,u,v,1.218,1,1,1,q.setFromAxisAngle(tilt,half));
    }
    bar(blue,.063,.674,.081,.96,.674,.081,1.106);
    bar(ivory,.064,.674,.081,1.083,.674,.081,1.099);
    for(let i=0;i<13;i++){
      const a=i*2.4;
      bar(wood,.004,.674+.028*Math.sin(a),.081+.028*Math.cos(a),1.103,.674+.066*Math.sin(a),.081+.064*Math.cos(a),1.236+.018*Math.cos(i));
    }
    for(let i=0;i<6;i++)box(i%2?0xf8e4bc:0xe5bf8e,.547+i*.003,-.208,.963+.006*i,.337,.125,.006);
    const body=mesh(.68,.045);body.castShadow=body.receiveShadow=true;cart.add(body);
    const cv=document.createElement('canvas');cv.width=768;cv.height=240;
    const a=cv.getContext('2d');
    a.fillStyle='#124c48';a.fillRect(0,0,768,240);
    a.lineWidth=5;a.strokeStyle='#e9c27a';a.strokeRect(14,14,740,212);
    a.fillStyle='#fff1d3';a.font='bold 119px "Microsoft YaHei",sans-serif';
    a.textAlign='center';a.fillText([...name,'烤','肠'].join(' '),384,164);
    const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const sign=new T.Mesh(new T.PlaneGeometry(1.22,.381),new T.MeshBasicMaterial({map:texture}));
    sign.rotation.x=half;sign.position.set(0,-.356,.591);cart.add(sign);
    W.scenery.add(cart);
    CampRadio.obstacle(cart,paths,x,cart.position.y,.89,.42);
    return cart;
  }
  // Wrist targets in centimetres from shoulder centre. Mirror across the chest.
  // [reach sideways, height, depth, fan angle from upright, palm turn, fingertip pitch, optional overhead weight].
  const down=[27,-38,15,141,30,23],scoop=[21,-20,28,46,57,47],
    crossNear=[-4.8,-4.4,40,-40,81,3],crossFar=[-1.8,-5.6,21,-33,75,-9],
    flower=[5,2,22,53,92,-4],cheek=[11,7,17,23,83,-8],flick=[13,6,20,62,106,10],
    wave=[29,6,22,25,90,-4],twist=[31,4,25,-20,54,22],
    high=[42,15,20,42,77,-4],
    dish=[18,-12,28,-58,22,31],under=[3,-9,28,-73,16,15],
    knock=[25,-3,23,-16,64,24],push=[25,2,44,7,89,-6],
    cat=[20,13,20,-9,91,7],paw=[20,9,28,4,86,75],
    // Follow the tilted cap. The higher screen-right wrist is closer to the centre.
    earL=[4.7,38.7,8.8,2,84,0,1],earR=[11.6,36.7,8.9,13,82,0,1],
    flickL=[5.2,37.9,9.6,22,93,23,1],flickR=[12.1,36,9.6,33,93,23,1],
    fold=[11,-9,31,-14,60,27],pop=[21,12,28,19,91,5];
  // Beat, left, right, side bend, chest turn, neck roll, dip. Each hook repeats
  // with a change of accent, then stops dead before he goes back to selling.
  const steps=[
    [[0,down,down,0,0,0,0],[.52,scoop,scoop,0,0,0,.88],
     [1,crossFar,crossNear,.01,0,.02,.22],[1.23,crossFar,crossNear,0,0,0,.30],
     [1.59,flower,flower,-.04,0,.06,.16],[2,cheek,flick,-.13,-.14,-.185,0],
     [2.55,flick,cheek,-.09,-.08,-.10,.36],[3,crossFar,crossNear,0,.03,0,.23],
     [3.24,crossFar,crossNear,.02,.02,.03,.34],[3.60,flower,flower,.075,.04,.09,.12],
     [4,flick,cheek,.14,.14,.18,0],[4.49,cheek,flick,.085,.065,.07,.48],
     [5,wave,under,-.14,-.23,.27,0],[5.49,twist,dish,-.19,-.14,.08,.32],
     [6,wave,under,-.145,-.19,.29,.02],[6.46,fold,fold,0,0,.01,.71],
     [7,under,wave,.14,.23,-.27,0],[7.49,dish,twist,.19,.14,-.08,.32],
     [8,under,wave,.145,.19,-.29,.02],[8.51,scoop,scoop,0,.03,.03,.99],
     [9,crossFar,crossNear,0,0,0,.37],[9.48,flower,flower,-.04,-.06,.03,.16],
     [10,cheek,high,-.135,-.21,-.18,0],[10.89,cheek,high,-.135,-.21,-.18,0],
     [11.54,scoop,scoop,0,0,.04,.67],[12,down,down,0,0,0,0]],
    [[0,down,down,0,0,0,0],[.55,fold,fold,0,0,.07,.84],
     [1,push,knock,-.13,-.21,.30,0],[1.54,knock,push,.125,.21,-.27,.21],
     [2,push,knock,-.13,-.21,.30,0],[2.54,fold,fold,-.12,-.04,.16,.51],
     [3,knock,push,.13,.21,-.30,0],[3.54,push,knock,-.125,-.21,.27,.21],
     [4,knock,push,.13,.21,-.30,0],[4.55,crossNear,crossFar,0,0,0,.82],
     [5,cat,cat,.125,-.13,-.27,.01],[5.47,paw,cat,.17,-.09,-.13,.22],
     [6,cat,paw,.13,-.16,-.31,0],[6.55,paw,paw,0,0,-.05,.53],
     [7,cat,cat,-.125,.13,.27,.01],[7.47,cat,paw,-.17,.09,.13,.22],
     [8,paw,cat,-.13,.16,.31,0],[8.53,paw,paw,0,0,.07,.53],
     [9,crossNear,crossFar,0,0,0,.75],[9.5,pop,pop,0,0,0,.11],
     [10,earL,earR,.12,.04,.16,0],[10.27,flickL,earR,.12,.04,.16,0],
     [10.55,earL,flickR,.12,.04,.16,0],[10.82,earL,earR,.12,.04,.16,0],[10.94,earL,earR,.12,.04,.16,0],
     [11.51,fold,fold,.045,.05,.01,.83],[12,down,down,0,0,0,0]]
  ];

  // Solve both arms in the chest frame. The wrist drives the hand, while
  // the elbow pole and shoulder rise keep the sleeve clear of the apron.
  function armSolver(T){
    const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion(),rad=Math.PI/180;
    const wrist=vec(),elbow=vec(),ray=vec(),tip=vec(),fore=vec(),y=vec(),x=vec(),z=vec();
    const frame=new T.Matrix4(),euler=new T.Euler(),upperQ=quat(),lowerQ=quat(),handQ=quat(),swivel=quat(),limit=quat();
    const rest={};
    function hinge(a,b,q){
      y.copy(a).normalize().negate();x.crossVectors(y,b).normalize();z.crossVectors(x,y);
      return q.setFromRotationMatrix(frame.makeBasis(x,y,z));
    }
    return function gesture(j,name,s,from,to,m,roll,beat,accent,w){
      const clav=j['clavicle'+name],upper=j['upperarm'+name],lower=j['lowerarm'+name],hand=j['hand'+name];
      const ref=rest[name]??={shoulder:hinge(lower.position,hand.position,quat()).invert(),
        fore:quat().setFromUnitVectors(fore.copy(hand.position).normalize(),y.set(0,-1,0)),
        a:lower.position.length(),b:hand.position.length()};
      const value=k=>from[k]+(to[k]-from[k])*(k>=3?roll:m);
      // Establish the two depths before wrists cross, and separate laterally before releasing.
      const layer=((from===crossNear||from===crossFar)?1-m:0)+((to===crossNear||to===crossFar)?m:0);
      const near=from===crossNear||to===crossNear;
      const split=1-(1-layer)**3;
      const h=value(1)*.01,depth=value(2)*.01+(near ? .090 : -.064)*(split-layer);
      // Let the elbows travel forward and the wrists clear the glasses on the way down.
      const crown=(from[6]||0)*(1-m)+(to[6]||0)*m;
      const arc=.32*crown*(1-crown);
      const shrug=(.048*Math.sin(beat*2-.53)+s*.058*Math.cos(beat-.37))*accent;
      const collar=swivel.setFromEuler(euler.set(-.036,-s*(.5*depth-.06),s*(.088+.56*h+shrug+.21*crown),'YXZ'));
      wrist.set(s*(value(0)*.01+arc),.107+h,depth).sub(clav.position).sub(tip.copy(upper.position).applyQuaternion(collar));
      const d=Math.min(wrist.length(),ref.a+ref.b-.003),along=(ref.a*ref.a+d*d-ref.b*ref.b)/(2*d);
      ray.copy(wrist).normalize();wrist.copy(ray).multiplyScalar(d);
      elbow.set(s*(.57+Math.max(0,h)*2.4-.45*crown),-1,-.32+2.75*crown+(near?1.22:1.13)*split);
      elbow.addScaledVector(ray,-elbow.dot(ray)).setLength(Math.sqrt(Math.max(0,ref.a**2-along**2))).addScaledVector(ray,along);
      fore.subVectors(wrist,elbow).normalize();
      hinge(elbow,fore,upperQ).multiply(ref.shoulder);
      clav.quaternion.slerp(collar,w);
      upper.quaternion.slerp(collar.invert().multiply(upperQ),w);
      // Carry pronation into the forearm rather than wringing the wrist.
      handQ.setFromEuler(euler.set(-value(5)*rad,s*value(4)*rad,s*(180-value(3))*rad,'ZXY'));
      tip.set(0,-1,0).applyQuaternion(handQ);
      swivel.setFromUnitVectors(tip,fore);
      lowerQ.copy(swivel).multiply(handQ).multiply(ref.fore);
      const angle=2*Math.acos(Math.min(1,swivel.w));
      if(angle>1.22)handQ.premultiply(limit.identity().slerp(swivel,1-1.22/angle));
      lower.quaternion.slerp(upperQ.invert().multiply(lowerQ),w);
      hand.quaternion.slerp(lowerQ.invert().multiply(handQ),w);
    };
  }

  function encore(P,done,custom){
    const T=HH,variant=custom??((P.s.today.sausages-1)%steps.length),keys=steps[variant],ease=CampMotion.ease;
    const q=new T.Quaternion(),e=new T.Euler(),drop=new T.Vector3(),axis=new T.Vector3(),knee=new T.Vector3(),
      hipQ=new T.Quaternion(),shinQ=new T.Quaternion(),v=new T.Vector3(),pose=new T.Vector3(),unit=new T.Vector3();
    const gesture=armSolver(T);
    // Soft off-beat taps follow the wrist accents. Skip immediately mutes pending cues.
    const syncopation=variant?[3,7,11,13,15,21]:[3,7,11,15,19];
    let stop=Infinity,last=-1;
    const seq={variant,talkAt:Math.min(3.94,P.time-P.talk.base),age:0,weight:0,done,skip(){stop=Math.min(stop,seq.age)},advance,drive};
    function advance(t){
      seq.age=t;
      seq.weight=ease(t/.28)*ease((4.8-t)/.35)*ease((stop+.22-t)/.22);
      seq.pull=ease(t/.55)*ease((4.8-t)/.52)*ease((stop+.22-t)/.22);
      const halfBeat=Math.floor(t*5+1e-6);
      if(halfBeat>last&&halfBeat<22&&t<stop){
        last=halfBeat;
        if(halfBeat===20)P.audio.cue('ping',.64);
        else if(halfBeat&&halfBeat%2===0)P.audio.cue(halfBeat%4?'tap':'snap',halfBeat%4 ? .43 : .25);
        else if(syncopation.includes(halfBeat))P.audio.cue('tick',.31);
      }
      return t>=Math.min(stop+.22,4.8);
    }
    function drive(driver,dt){
      seq.base(driver,dt);
      const j=driver.byName,w=seq.weight,b=Math.min(12,seq.age/.4),a=b*Math.PI;
      if(w<=0)return;
      let n=1;while(n<keys.length-1&&keys[n][0]<b)n++;
      const l=keys[n-1],r=keys[n],u=(b-l[0])/(r[0]-l[0]),m=ease(u);
      const wristMix=ease((u-.115)/.83);
      const accent=1-.94*ease((b-9.82)/.25)*ease((11.45-b)/.46);
      const at=i=>l[i]+(r[i]-l[i])*m;
      const bend=at(3),yaw=at(4),tilt=at(5),bow=at(6);
      const bounce=(.5-.5*Math.cos(2*a))*accent,shake=Math.sin(2*a-.62)*accent;
      const dip=.015+.041*bounce+.052*bow;
      const side=-.254*bend+.018*Math.sin(a-.54)*accent;
      function rot(bone,x,y,z,order='YXZ'){
        bone.quaternion.slerp(q.setFromEuler(e.set(x,y,z,order)),w);
      }
      pose.set(side,.918-dip,.012-.44*dip);
      j.pelvis.position.lerp(pose,w);rot(j.pelvis,0,0,0);
      rot(j.spine_01,.045+.115*bow,yaw*.33,bend*.45);
      rot(j.spine_02,.056*bow,yaw*.41,bend*.35);
      rot(j.spine_03,.032*shake+.063*bow,yaw*.26,bend*.20+.041*Math.sin(2*a)*accent);
      rot(j.neck_01,-.03+.055*bow,-.27*yaw,tilt*.33);
      rot(j.head,-.075+.104*Math.cos(2*a-.64)*accent+.14*bow,-.31*yaw+.102*Math.sin(a-.3)*accent,tilt*.67+.046*Math.cos(2*a+.19)*accent);
      for(const name of ['L','R']){
        const s=name==='L'?1:-1,i=s===1?1:2;
        gesture(j,name,s,l[i],r[i],m,wristMix,a,accent,w);
        // Two-bone knee solve with feet fixed in bind space despite the side shuffle.
        const hip=j['thigh'+name],shin=j['calf'+name],foot=j['foot'+name];
        drop.set(s*.119,.098,-.021).sub(pose).sub(hip.position);
        const A=shin.position.length(),B=foot.position.length(),d=drop.length(),h=(A*A+d*d-B*B)/(2*d);
        axis.copy(drop).normalize();knee.set(s*.18,0,1);
        knee.addScaledVector(axis,-knee.dot(axis)).setLength(Math.sqrt(Math.max(0,A*A-h*h))).addScaledVector(axis,h);
        hipQ.setFromUnitVectors(v.copy(shin.position).normalize(),unit.copy(knee).normalize());
        shinQ.setFromUnitVectors(v.copy(foot.position).normalize(),drop.sub(knee).normalize());
        hip.quaternion.slerp(hipQ,w);
        shin.quaternion.slerp(hipQ.invert().multiply(shinQ),w);
        foot.quaternion.slerp(shinQ.invert(),w);
        rot(j['ball'+name],0,0,0);
      }
    }
    return seq;
  }
  function counter(P,t){
    const {x,y,z}=P.cart.position,a=P.dir.contact('vendor'),dance=P.talk.dance;
    P.W.show=false;
    a.rig.rotation.z=0;
    if(dance&&dance.advance(t)&&!P.after){dance.done();return}
    const idle=dance?Math.max(0,dance.talkAt-t*6):t;
    a.play.pose('talk',Math.min(3.94,idle),.55,.07*Math.sin(2*idle),.041*Math.cos(2.2*idle));
    let pull=0;
    if(dance){
      dance.base=a.actor.driver.performance;
      a.actor.driver.performance=dance.drive;
      pull=dance.pull;
    }
    P.W.shot([x+.43-.345*pull,y-1.58+.125*pull,z+1.657-.135*pull],[x+.07-.056*pull,y+.43,z+1.337+.107*pull],30-.6*pull);
  }
  return {name,icon,mount,staff,counter,encore};
})();

