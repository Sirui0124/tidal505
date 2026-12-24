/* Stable rigs are shared by dialogue, classroom seating and stage blocking.
   Featured visitors and the vendor stream a personal P2 outfit and face. */
'use strict';
const CampCast=(()=>{
  const T=HH,pi=Math.PI,tau=pi*2;
  const sat=x=>Math.min(1,Math.max(x,0)),S=(x,a,b)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)};
  const {profiles}=CampProfiles;
  const roles={p001:'001',p090:'090',chen:'032',zhou:'022'};
  const roleNos=new Set(Object.values(roles));
  // Generic cast uses a look borrowed from another profile. Never infer
  // identity from that look or a random wardrobe index.
  function identity(id,details){
    if(id==='vendor')return '7007';
    const no=String(details?.no??'').padStart(3,'0');
    return roles[id]||(roleNos.has(no)?no:null);
  }
  const coach={no:'教练',name:'方老师',height:1.041,width:1.15,jaw:1.255,eye:.954,chin:1.177,
    hair:[.91,.84,.85],skin:[.892,.78,.715],band:0x252f3c,cover:'staff'};
  const cook={no:'食堂',name:'打饭师傅',height:1.012,width:1.14,jaw:1.32,eye:.85,chin:1.19,
    hair:[.68,.63,.57],skin:[.94,.777,.69],band:0x16645c,cover:'cook'};
  const vendor={...cook,no:'小摊',name:'许遥',height:.991,width:1.00,jaw:1.06,chin:1,eye:1.02,
    hair:[.41,.39,.35],skin:[.98,.72,.59],band:0xa83b20};
  function make(W,id,details,flavor=0){
    const basic=id==='coach'?coach:id==='cook'?cook:id==='vendor'?vendor:profiles[id]||(typeof CampRoommates!=='undefined'&&CampRoommates.profiles[id])||profiles[['zhou','tang','chen','xu'][flavor%4]];
    const c={...basic,no:details?.no||basic.no,name:details?.name||basic.name};
    const code=identity(id,details)||c.no||id;
    const actor=IslandWomen.guest(W,id,code),{root,mesh}=actor,rig=new T.Group(),up=new T.Group();
    rig.name=id;up.rotation.x=pi/2;up.add(root);rig.add(up)
    rig.scale.set(c.width||1,c.height||1,c.height||1)
    const driver=LinMotion.attach(actor,true),play=CampMotion.bind(actor)
    const result={id,rig,root,mesh,actor,play,profile:c,code,uniform}
    let time=flavor*.7+((c.height||1)-.86)*20.4
    function uniform(next=''){if(Tide.byRole[id])Venues.color(mesh,next);else mesh.tint(c.band)}
    uniform()
    let travel=null;
    function stopWalk(){
      if(travel){travel=null;driver.reset()}
    }
    function move(x,y,yaw,z){
      rig.position.set(x,y,z);rig.rotation.z=pi-yaw;rig.visible=true;return result;
    }
    function place(x,y,yaw,z=0){
      stopWalk();return move(x,y,yaw,z);
    }
    function walk(x,y,yaw,at,z=0){
      if(!code||!actor.face)return place(x,y,yaw,z);
      const h=rig.scale.y;
      if(!travel){
        play.clear();driver.reset();
        travel={x:x/h,y:y/h,face:yaw,weight:0,speed:0,contacts:0,ahead:0};
      }
      travel.at=at;
      return move(x,y,yaw,z);
    }
    function update(dt){
      time+=dt;
      if(driver.performance)stopWalk();
      const t=travel;
      if(t){
        // Blocking follows song time. A repeated audio timestamp must not
        // alternate a stopped pose and a sprint on the next browser frame.
        const elapsed=t.at-t.last;t.last=t.at;
        if(elapsed===0){rig.updateMatrixWorld(true);return}
        // Measure in bind space so a taller actor really takes a longer step.
        const x=rig.position.x/rig.scale.y,y=rig.position.y/rig.scale.y,face=pi-rig.rotation.z;
        if(elapsed>0&&elapsed<=.16)dt=elapsed;
        else if(Number.isFinite(elapsed)){
          driver.reset();t.x=x;t.y=y;t.face=face;t.weight=t.speed=0;
        }
        const inv=1/Math.max(dt,.0001),angle=face-t.face;
        t.meter=Math.hypot(x-t.x,y-t.y);t.twist=Math.atan2(Math.sin(angle),Math.cos(angle))*inv;
        const speed=t.meter*inv;
        t.push=(speed-t.speed)*inv*.094;t.speed=speed;
        t.x=x;t.y=y;t.face=face;
        t.weight+=(Math.min(1,speed*1.64)-t.weight)*(1-Math.exp(-18*dt));
      }
      actor.gaze?.(dt,t?.weight||0);
      driver.update(dt,t?.weight||0,1,t);rig.updateMatrixWorld(true);
    }
    return Object.assign(result,{place,walk,stopWalk,update,get time(){return time}});
  }
  function create(W){
    const pool=new Map(),visible=[];
    function hide(){for(const p of visible){p.stopWalk();p.rig.removeFromParent()}visible.length=0}
    function add(parent,id,details,flavor=0){
      const key=id;
      // A delayed supporting player can take her own look next time she enters.
      const prior=pool.get(key);
      if(!prior||(!prior.rig.parent&&Tide.ready.has(prior.actor.waitingFor)))pool.set(key,make(W,id,details,flavor));
      const npc=pool.get(key);
      parent.add(npc.rig);if(!visible.includes(npc))visible.push(npc);
      npc.stopWalk();npc.play.clear();
      if(npc.code)npc.uniform();
      return npc;
    }
    function ready(){
      const jobs=visible.filter(n=>n.ready).map(n=>n.ready);
      if(jobs.length)return Promise.all(jobs);
    }
    return {visible,hide,add,pool,ready};
  }
  return {create,profiles,vendor};
})();
