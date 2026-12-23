'use strict';
const IslandGuide=(()=>{
  const T=HH,tau=Math.PI*2;
  const runSpeed=typeof CampTime==='undefined'?2.858:CampTime.rules.runSpeed;
  const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const exp=(speed,t)=>1-Math.exp(-speed*t);
  const view=(x,y,yaw,pitch=.14,dist=4.13)=>({x,y,yaw,pitch,dist});
  // Each entry has an approach for walking and an optional establishing camera.
  const places={
    dorm:{title:'603 寝室',x:-28,y:1.92,at:view(-29.12,-5.73,.116,.048,4.45),look:0,photo:'dorm'},
    vocal:{title:'声乐室',x:-6,y:2.36,at:view(-6.72,-2.42,.149,.064,4.12),look:0,photo:'front'},
    dance:{title:'练习室',x:6,y:2.36,at:view(6.81,-2.63,-.143,.052,4.1),look:0,photo:'front'},
    meal:{title:'学员食堂',x:28,y:2.37,at:view(26.476,-4.17,.162,.054,4.216),look:0,photo:'cart'},
    hall:{title:'入营走廊',x:0,y:30.16,at:view(-2.64,24.09,.22,.063,4.32),look:0,photo:'front'},
    fountain:{title:'许愿池',x:-.62,y:-15.43,at:view(-2.32,-18.64,.116,.117,4.69),look:0,photo:'front'},
    waterTap:{title:'鲜椰水摊',x:5.36,y:-24.78,at:view(4.38,-25.72,.53,.17,3.44),look:0,photo:'cart'},
    sea:{title:'双子沙滩',x:-4.34,y:-38.54,at:view(-8.13,-39.6,2.155,.127,4.37),look:2.36,photo:'bay'},
    pier:{title:'栈桥尽头',x:0,y:-52.01,at:view(-.15,-48.74,3.233,.105,4.58),look:3.456,photo:'pier'}
  };
  const names={noon:'午后',day:'晴昼',amber:'斜阳',sunset:'落日',blue:'暮蓝'};
  function nearby(p){
    let near='',d=1e9;
    for(const [name,v]of Object.entries(places)){
      const t=Math.hypot(v.x-p.x,v.y-p.y);
      if(t<d){near=name;d=t}
    }
    return [near,d];
  }
  function district(p){
    const {x,y}=p;
    if(y<-35.2&&Math.abs(x)<(y<-49.72?3.48:1.74))return y<-49.4?'栈桥尽头':'海上栈桥';
    if(y<-27.99)return '双子沙滩';
    if(Math.hypot(6.1-x,-23.9-y)<4.6)return '鲜椰水摊';
    if(y<-20.51)return '滨海步道';
    if(y>16.46)return (Math.abs(x)<10.5&&y>26.8)?'入营走廊':'合练广场';
    if(y>-6.8&&x<-17.1)return '宿舍楼下';
    if(y>-6.8&&x>17.6)return '学员食堂';
    if(y>-5.5&&Math.abs(x)<12.)return Math.abs(x)<2.3?'大岛训练营':x>0?'练习室门口':'声乐室门口';
    if(Math.hypot(x,y+11)<9.2)return '许愿池广场';
    return '椰林大道';
  }
  // Rooms share the player's pace. Route changes only clear directional input.
  const createPace=()=>({shifts:new Set(),run:false});
  function build(world,paths){
    const pace=world.pace||createPace();
    const p={x:0,y:0,z:0};
    const ctrl={p,travel:world.travel,yaw:0,face:0,pitch:0,dist:0,targetDist:4.,walk:0,speed:0,sprinting:false,first:false,steps:0,route:[],goal:'',park:false,motion:0,keys:new Set()};
    const P=new T.Vector3(),eye=new T.Vector3(),ray=new T.Raycaster();
    const look=new T.Vector3(),target=new T.Vector3(),viewDir=new T.Vector3();
    let lastYaw=0;
    let lastBoom=30,fix=0,hang=0,userTurn=-100,time=0,freezeCamera=false;
    let lastDX=0,lastDY=0,align=null,turnSpeed=0,dragStop=true,takeover=false;
    const dir=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
    function stop(erase=true){
      takeover=false;
      ctrl.people=ctrl.backing=null;
      ctrl.route.length=0;ctrl.goal='';ctrl.dest=null;hang=0;align=null;dragStop=true;
      if(erase)ctrl.keys.clear();
    }
    function settle(){
      turnSpeed=ctrl.speed=ctrl.motion=ctrl.walk=0;
      if(world.travel)world.travel.backing=false;
    }
    function warp(name,x,y,yaw){
      const site=places[name]||places.fountain,v=site.at;
      const at=paths.nearest(x??v.x,y??v.y,.33,3.7)||paths.nearest(v.x,v.y,.34);
      stop();Object.assign(p,at);p.z=paths.height(p.x,p.y);
      ctrl.yaw=yaw??v.yaw;ctrl.face=ctrl.yaw;ctrl.pitch=v.pitch;
      ctrl.dist=ctrl.targetDist=v.dist;ctrl.walk=ctrl.speed=0;ctrl.first=false;ctrl.park=false;
      lastBoom=50;userTurn=-100;fix=0;turnSpeed=0;lastDX=lastDY=0;world.actor?.driver?.reset();
      world.position(p.x,p.y,p.z,Math.PI-ctrl.face);
      camera(.01);
      return at;
    }
    function move(goal,key='',planned=null,people=null){
      if(!goal)return false;
      const route=planned||paths.find(p,goal,people);
      if(!route.length)return false;
      stop();
      ctrl.people=people;
      ctrl.route=route;ctrl.dest=route.at(-1);ctrl.goal=key;ctrl.park=false;userTurn=-100;
      if(!ctrl.first&&ctrl.targetDist<2.6)ctrl.targetDist=4.12;
      fix=0;
      return true;
    }
    function walkTo(name){return move(places[name],name)}
    function locate(clientX,clientY){
      const box=world.renderer.domElement.getBoundingClientRect();
      const ndc=new T.Vector2((clientX-box.left)/box.width*2-1,1-(clientY-box.top)/box.height*2);
      ray.setFromCamera(ndc,world.cam);
      return paths.ray(ray.ray.origin,ray.ray.direction);
    }
    // Capture the *displayed* view when taking over from a route, portrait or
    // dialogue blend. Keep any pointer delta delivered since the last frame.
    function takeControl(){
      world.cam.getWorldDirection(viewDir);
      const visible=Math.atan2(viewDir.x,viewDir.y);
      if(Math.hypot(viewDir.x,viewDir.y)>.01)ctrl.yaw+=angle(lastYaw,visible);
      lastYaw=visible;
      if(ctrl.park)ctrl.targetDist=4.12;
      // Match the coasting cutoff below. A fresh start, like a handover
      // from navigation, must travel along the chosen screen direction.
      const straightStart=!!ctrl.route.length||ctrl.speed<=.025;
      ctrl.onManual?.();
      stop(false);ctrl.park=false;dragStop=false;userTurn=time;
      takeover=straightStart;
    }
    function key(code,on){
      if(code==='ShiftLeft'||code==='ShiftRight'){
        if(on)pace.shifts.add(code);else pace.shifts.delete(code);
        return;
      }
      if(on){
        if(dir.includes(code)&&!ctrl.keys.has(code))takeControl();
        ctrl.keys.add(code);
      }else ctrl.keys.delete(code);
    }
    function rotate(dx,dy){
      align=null;
      const f=(ctrl.first?.00278:.0041)*Math.min(1,1280/innerWidth);
      ctrl.yaw-=dx*f;ctrl.pitch=clamp(ctrl.pitch+dy*f,-.48,1.34);userTurn=time;
    }
    function zoom(amount){
      if(ctrl.first&&amount>0)ctrl.first=false;
      ctrl.targetDist=clamp(ctrl.targetDist*Math.exp(.00123*amount),1.035,8.6);
      userTurn=time;
    }
    function reset(){
      align=null;ctrl.pitch=.151;ctrl.targetDist=4.34;ctrl.yaw=ctrl.face;ctrl.first=false;ctrl.park=false;userTurn=-100;
    }
    function portrait(){
      if(ctrl.park){reset();return}
      stop();ctrl.first=false;ctrl.park=true;
      ctrl.yaw=ctrl.face+Math.PI+.171;ctrl.targetDist=1.298;ctrl.pitch=.032;
      userTurn=time;
    }
    function camera(dt){
      if(freezeCamera)return;
      const C=world.cam;lastYaw=ctrl.yaw;
      ctrl.dist+=(ctrl.targetDist-ctrl.dist)*exp(12,dt);
      const near=1-clamp((ctrl.dist-1.55)/1.85,0,1);
      const pitch=clamp(ctrl.pitch,ctrl.first?-.974:-.48,1.342);
      const basisX=Math.sin(ctrl.yaw),basisY=Math.cos(ctrl.yaw);
      const d=ctrl.dist;
      let h=1.31+near*.181;
      const dx=basisX*Math.cos(pitch),dy=basisY*Math.cos(pitch),dz=-Math.sin(pitch);
      look.set(dx,dy,dz);
      P.set(p.x,p.y,p.z+h);
      if(ctrl.first){
        eye.copy(P);eye.z=p.z+1.647+.014*Math.sin((world.travel?.cycle||0)*tau*2-.73)*ctrl.walk;
        C.position.copy(eye);C.lookAt(target.copy(eye).add(look));
        C.fov=65;world.show=false;
      }else{
        // Pull tight at a wall. Keep the camera on the player's side of the
        // obstruction until the whole boom clears it, then ease back out.
        const off=(1.-near)*Math.min(.602,d*.137);
        const vx=basisY*off,vy=-basisX*off;
        eye.copy(P).addScaledVector(look,-d);
        eye.x+=vx;eye.y+=vy;
        const width=eye.distanceTo(P);
        const limit=paths.boom(P,eye);
        lastBoom=Math.min(limit,lastBoom+(limit-lastBoom)*exp(7.8,dt));
        C.position.lerpVectors(P,eye,Math.min(1,lastBoom/width));
        const side=Math.min(1,lastBoom/width);
        target.copy(P);target.x+=vx*side;target.y+=vy*side;
        if(lastBoom<.83){
          world.show=false;
          C.position.set(p.x,p.y,p.z+1.65);C.lookAt(target.copy(C.position).add(look));
        }else{
          C.lookAt(target);world.show=true;
        }
        C.fov=49.8-near*10.6;
      }
      C.updateProjectionMatrix();C.updateMatrixWorld(true);
    }
    // Keep the turning side through the +/- pi boundary. Brake before facing
    // the new heading, including rapid changes between opposite movement keys.
    function steer(target,dt){
      let d=angle(ctrl.face,target);
      if(Math.abs(d)>3.035&&d*turnSpeed<0&&Math.abs(turnSpeed)>.5)d-=Math.sign(d)*tau;
      const rate=clamp(d*10.4,-5.35,5.35);
      const before=turnSpeed;
      turnSpeed+=clamp(rate-before,-36*dt,36*dt);
      const step=(before+turnSpeed)*.5*dt;
      if(step*d>=0&&Math.abs(step)>=Math.abs(d)){
        ctrl.face+=d;turnSpeed=0;
      }else ctrl.face+=step;
      return d;
    }
    function follow(dt){
      const d=angle(ctrl.yaw,ctrl.face);
      ctrl.yaw+=clamp(d*exp(4.3,dt),-3.42*dt,3.42*dt);
    }
    function advance(dt){
      time+=dt;
      const down=(...keys)=>keys.some(c=>ctrl.keys.has(c))?1:0;
      const turn=down('KeyZ')-down('KeyQ');
      if(turn){align=null;ctrl.yaw+=turn*1.78*dt;userTurn=time}
      const x=ctrl.stick?.x??(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'));
      const y=ctrl.stick?.y??(down('KeyW','ArrowUp')-down('KeyS','ArrowDown'));
      const forward=Math.hypot(x,y);
      // The faster phone guide still walks. Charge a run only on player input.
      const run=pace.run||pace.shifts.size>0||!!down('ShiftLeft','ShiftRight');
      ctrl.sprinting=!ctrl.tired&&(run||!!ctrl.stick?.sprint);
      let distance=0,dx=0,dy=0,goal=0,point,ahead=0;
      if(forward){
        dx=(y*Math.sin(ctrl.yaw)+x*Math.cos(ctrl.yaw))/forward;
        dy=(y*Math.cos(ctrl.yaw)-x*Math.sin(ctrl.yaw))/forward;
        goal=run?runSpeed:(ctrl.stick?.speed??1.408);
      }else if(ctrl.route.length){
        point=ctrl.route[0];let gap=paths.dist(point,p);
        while(point&&gap<.033){ctrl.route.shift();point=ctrl.route[0];if(point)gap=paths.dist(point,p)}
        if(point){
          dx=(point.x-p.x)/gap;dy=(point.y-p.y)/gap;
          if(ctrl.backing)ctrl.sprinting=false;
          goal=ctrl.backing?.74:ctrl.sprinting?runSpeed:1.476;
          if(ctrl.route.length===1)goal=Math.min(goal,Math.max(.372,gap*4.36));
        }
      }
      if(goal>0){
        if(ctrl.tired)goal=Math.min(goal,.94);
        const a=ctrl.backing?Math.atan2(ctrl.backing.x-p.x,ctrl.backing.y-p.y):Math.atan2(dx,dy);
        ahead=steer(a,dt);
        if(point&&time-userTurn>2.3&&!ctrl.backing&&(!ctrl.people||paths.dist(p,ctrl.dest)>2.2))follow(dt);
        // Keep the small turning arc when changing direction mid-stride.
        // Planned routes, first steps and handovers stay on their line.
        const remaining=angle(ctrl.face,a);
        const direct=point||takeover;
        if(!direct&&Math.abs(remaining)>.0001){
          const heading=ctrl.face+clamp(remaining*.32,-.23,.23);
          dx=Math.sin(heading);dy=Math.cos(heading);
        }
        lastDX=dx;lastDY=dy;dragStop=!!point;
        if(Math.abs(remaining)<.01)takeover=false;
        const f=clamp(1-Math.abs(remaining)/(direct?1.65:2.05),0,1);
        const drive=f*f*(3-2*f);
        const target=goal*(direct?1:drive);
        ctrl.speed+=(target-ctrl.speed)*exp(drive<.65?17:goal>2.?7.5:10.4,dt);
        const stride=Math.min(dt*ctrl.speed*(direct?drive:1),point?paths.dist(point,p):10.);
        distance=paths.step(p,dx*stride,dy*stride);
        ctrl.steps+=distance;
        if(point){
          hang=drive>.25&&distance<.006*dt?hang+dt:0;
          if(hang>.454){
            const dest=ctrl.dest,key=ctrl.goal;
            if(++fix>1||!move(dest,key,null,ctrl.people)){stop();ctrl.onBlocked?.()}
            else fix=1;
          }
          if(paths.dist(point,p)<.022)ctrl.route.shift();
        }
      }else{
        takeover=false;
        ctrl.speed*=Math.exp(-dt*14.9);
        if(!dragStop&&ctrl.speed>.025&&!ctrl.route.length){
          distance=paths.step(p,lastDX*ctrl.speed*dt,lastDY*ctrl.speed*dt);
          ctrl.steps+=distance;
        }
        if(align!==null){
          const d=ahead=steer(align,dt);
          if(time-userTurn>2.3){follow(dt);ctrl.pitch+=(.092-ctrl.pitch)*exp(6.,dt)}
          if(time-userTurn<2.3||Math.abs(d)<.002&&Math.abs(angle(ctrl.yaw,align))<.016)align=null;
        }else{
          turnSpeed*=Math.exp(-dt*22.);
          ctrl.face+=turnSpeed*dt;
        }
      }
      if(!ctrl.route.length&&ctrl.dest){
        const end=ctrl.goal;stop(false);
        if(end&&places[end]){
          const a=places[end].look;
          if(time-userTurn>2.3)align=a;
        }
        ctrl.onArrive?.(end);
      }
      const targetH=paths.height(p.x,p.y);
      p.z+=(targetH-p.z)*exp(27.,dt);
      if(world.travel)world.travel.ahead=ahead;
      return distance;
    }
    function update(dt){
      const oldFace=ctrl.face,oldSpeed=ctrl.speed;
      // Stable acceleration and collision response across 24–144 Hz. Only
      // calculate the camera, pose and foot contacts once per displayed frame.
      const n=Math.max(1,Math.ceil(dt/.020)),slice=dt/n;
      if(world.travel)world.travel.backing=!!ctrl.backing;
      let distance=0;
      for(let i=0;i<n;i++)distance+=advance(slice);
      const inv=1/Math.max(.0001,dt);
      ctrl.motion=distance*inv;
      ctrl.walk+=(Math.min(1,ctrl.motion*1.64)-ctrl.walk)*exp(18.,dt);
      const tr=world.travel;
      if(tr){tr.x=p.x;tr.y=p.y;tr.face=ctrl.face;tr.meter=distance;tr.twist=angle(oldFace,ctrl.face)*inv;tr.push=(ctrl.speed-oldSpeed)*inv*.094;tr.sprinting=ctrl.sprinting}
      world.closeup=ctrl.park;
      world.position(p.x,p.y,p.z+.0005,Math.PI-ctrl.face);
      camera(dt);
      return [ctrl.walk,Math.max(.66,ctrl.motion/1.10625)];
    }
    return Object.assign(ctrl,{pace,warp,move,walkTo,stop,settle,locate,takeControl,key,rotate,zoom,reset,portrait,update,camera,
      setFreeze:value=>{freezeCamera=value},getDistrict:()=>district(p),near:()=>nearby(p)});
  }
  return {build,createPace,places,names,nearby,district};
})();
