/* Camera placement in world space. Only the camera moves during establishing
   shots. Navigation and animated feet are still controlled by the game. */
'use strict';
const CampDirection=(()=>{
  const T=HH,S=IslandSeason,pi=Math.PI,tau=pi*2;
  const {ease,clamp}=CampMotion;
  const lerp=(a,b,r)=>a+r*(b-a),turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
  const ang=(x,y)=>Math.atan2(x,y);
  function create(P){
    const {W,V}=P,cam=W.cam,play=P.play;
    let old,from,at=0;
    const tmp=new T.Vector3(),quat=new T.Quaternion();
    function mark(){old={eye:cam.position.clone(),quat:cam.quaternion.clone(),fov:cam.fov};return old}
    function blend(sec=.46){
      from=mark();at=P.time;from.sec=sec;
      if(P.mode==='dialog'&&P.talk?.center)from.center=P.talk.center;
    }
    function smooth(){
      if(!from)return;
      const t=ease((P.time-at)/from.sec);
      if(t<1){
        const h=from.center;
        if(h){
          // Orbit around the speakers. A straight chord can pass through a
          // head when the player calls out from the other side of the room.
          const a=from.eye.x-h.x,b=from.eye.y-h.y,x=cam.position.x-h.x,y=cam.position.y-h.y;
          const radius=lerp(Math.hypot(a,b),Math.hypot(x,y),t);
          const yaw=turn(ang(a,b),ang(x,y),t);
          cam.position.set(h.x+radius*Math.sin(yaw),h.y+radius*Math.cos(yaw),lerp(from.eye.z,cam.position.z,t));
        }else cam.position.lerpVectors(from.eye,tmp.copy(cam.position),t);
        quat.copy(cam.quaternion);cam.quaternion.copy(from.quat).slerp(quat,t);
        cam.fov=lerp(from.fov,cam.fov,t);cam.updateProjectionMatrix();
      }else from=null;
    }
    function reset(){from=null;play.clear();W.closeup=false;W.show=true}
    function choosePeers(){
      const s=P.s;P.cast.hide();
      const add=(id,x,y,yaw)=>{
        if(!S.here(s,id))return;
        const outdoors=P.room==='island',z=outdoors?P.paths.height(x,y):0;
        const p=P.cast.add(outdoors?W.shadows.guests:V.scene,id,s.league.people[id],P.cast.visible.length);
        p.home={x,y,yaw,z};p.place(x,y,yaw,z);
        p.uniform(s.idx>1?s.league.people[id]?.grade:'');
      };
      if(P.room==='island'){
        if(P.reception?.stand.visible)P.reception.staff();
        if(P.cart?.visible)CampSnackCart.staff(P);
        if(CampErrand.atDesk(s)){
          if(s.arrival)add('chen',-4.73,-14.89,-2.54);
          else add('chen',-.49,-18.026,-1.961);
        }
        for(const r of CampCampus.encounters(s))add(r.id,r.x,r.y,r.yaw);
      }else if(P.room==='meal'){
        CampDining.populate(P);
      }else if(P.room==='studio'){
        add('tang',4.22,1.24,-2.62);
        add('xu',-2.18,2.86,-2.76);
        if(S.available(s,'chen'))add('chen',5.49,-1.86,-.83);
        // 镜前固定教学位，不随串门的练习生轮换。
        const coach=P.cast.add(V.scene,'coach',{name:'方老师',no:'教练'},3);
        coach.home={x:1.095,y:.95,yaw:2.67,z:0};
        coach.place(coach.home.x,coach.home.y,coach.home.yaw,0);
      }else if(P.room==='dorm'&&s.night){
        // The first roommate is Zhou. After eliminations, use a remaining
        // housemate, never a contestant who has already left the island.
        const who=['zhou',...S.cast(s),...S.roster(s).map(([,id])=>id)].find(k=>k!=='lin'&&S.here(s,k));
        if(who)add(who,-1.039,-1.048,-2.12);
      }else if(P.room==='dorm'){
        if(S.available(s,'zhou'))add('zhou',-.76,1.54,2.61);
        for(const r of CampRoommates.list(s))add(r.id,r.x,r.y,r.yaw);
      }
      if(P.room==='studio'||P.room==='dorm'&&!s.night)
        for(const r of P.visitors)add(r.id,r.x,r.y,r.yaw);
    }
    function lineup(){
      const s=P.s;
      P.cast.hide();
      let center=s.center&&s.unit.includes(s.center)?s.center:'lin';
      const group=CampAudio.performance(s).idx!==CampSongs.track(s);
      const keys=Tide.formation(s,group);
      if(!keys.includes(center))center='lin';
      const rest=keys.filter(k=>k!==center);
      const order=rest.length>2?[center,...rest]:rest.length===2?[rest[0],center,rest[1]]:rest.length?[rest[0],center]:[center];
      P.band=order.map((id,i)=>{
        const isLead=id===center;
        // Stagger the back line between shoulders. Preserve the original two-
        // and three-person marks and the result of the in-team centre vote.
        let x=(i-(order.length-1)*.5)*(rest.length===2?1.65:1.79),y=isLead?.013:.517;
        if(order.length>3){
          const back=i>4;
          x=(i%2?-1:1)*(back?Math.ceil((i-4)/2)-.5:Math.ceil(i/2))*(back?1.61:1.34);
          y=.013+(back?1.37:0)+Math.abs(x)*.152;
        }
        const ref=id==='lin'?null:P.cast.add(V.scene,id,s.league.people[id],i);
        if(ref){ref.place(x,y,pi);ref.uniform();if(order.length>3)ref.mesh.fabric?.('chorus',i%3)}
        else W.position(x,y,.0005,0);
        return {id,ref,x,y,c:isLead,pose:ref?.play||play,offset:ref?(i%2?-.026:.038):0};
      });
      P.me=P.band.find(q=>q.id==='lin');
      P.lead=P.band.find(q=>q.c);
    }
    function contact(id){return P.cast.visible.find(n=>n.id===id)}
    function relax(dt,freeze=false){
      const c=P.ctrl,s=P.s;
      if(P.room==='meal')return CampDining.idle(P);
      for(const a of P.cast.visible){
        const {x,y,yaw}=a.home;if(freeze)continue;
        const dx=c.p.x-x,dy=c.p.y-y,r=Math.hypot(dx,dy);
        const attention=(1.-ease((r-1.27)/2.33)),want=ang(dx,dy);
        const t=P.time+({tang:1,zhou:1.7,chen:2.1,xu:3.4}[a.id]||0);
        const base=a.id==='tang'&&r>2.6?pi:yaw;
        const focus=turn(base,want,attention);
        const diff=turn(a.rig.rotation.z,pi-focus,1)-a.rig.rotation.z;
        const rate=clamp(diff*4.38,-3.55,3.55),prior=a.attendRate||0;
        a.attendRate=prior+clamp(rate-prior,-dt*19,dt*19);
        a.rig.rotation.z+=a.attendRate*dt;
        const angle=pi-a.rig.rotation.z;
        const see=Math.atan2(Math.sin(want-angle),Math.cos(want-angle));
        const look=-clamp(see,-.65,.65)*attention+.11*Math.sin(t*.963);
        if(a.id==='tang')a.play.pose('dance',t*1.667,.92*(1-attention),look,.018*Math.cos(t*4),.62);
        else if(a.id==='zhou'&&attention>.33)a.play.pose('hello',Math.min(3.922,(P.time-P.inRoom)*1.19),attention,look,.026*Math.sin(4.1*t));
        else a.play.pose(a.id==='zhou'||a.id==='p015'?'count':a.id==='chen'||a.id==='p071'?'read':'stand',t*.893,.73*(1.-attention),look,.043*Math.sin(t*1.62));
      }
    }
    // 声乐、镜头课只在教学镜头内借位，不修改场景中的站位。
    function teacher(id){
      const npc=contact('coach');if(!npc)return;
      const p=P.ctrl.p,[x,y]={vocal:[-4.69,2.47],camera:[3.62,.05]}[id]||[npc.home.x,npc.home.y];
      if(x!==npc.home.x||y!==npc.home.y)npc.place(x,y,ang(p.x-x,p.y-y),0);
      for(const peer of P.cast.visible)if(peer!==npc)peer.rig.visible=false;
      visit('coach');
    }
    function dismiss(){
      const a=contact('coach');if(!a)return;
      const {x,y,yaw,z}=a.home;
      // 回到自由走动时，镜前两人的名牌避开玩家肩膀。
      if(P.talk?.id==='coach'&&Math.hypot(P.ctrl.p.x-x,P.ctrl.p.y-y)<1.9)P.ctrl.yaw=.2;
      if(P.talk&&P.visitors.some(r=>r.key==='mirror'&&r.id===P.talk.id)){
        P.ctrl.yaw=-.49;P.ctrl.targetDist=Math.max(P.ctrl.targetDist,3.94);
      }
      if(Math.hypot(a.rig.position.x-x,a.rig.position.y-y)>.01)a.place(x,y,yaw,z);
      a.play.clear();
      for(const peer of P.cast.visible)peer.rig.visible=true;
      P.talk=null;
    }
    function shotSide(a,center,face,dist){
      const nav=P.room==='island'?P.paths:V.room.paths;
      const nx=Math.sin(face),ny=Math.cos(face),p=P.ctrl.p,h=a.rig.position;
      const score=side=>{
        const eye={x:center.x+ny*side*dist-nx*.92,y:center.y-nx*side*dist-ny*.92,z:center.z+1.58};
        let cost=Math.hypot(cam.position.x-eye.x,cam.position.y-eye.y);
        for(const q of [h,p]){
          const head={x:q.x,y:q.y,z:q.z+1.56};
          const blocked=Math.hypot(eye.x-q.x,eye.y-q.y)-nav.boom(head,eye);
          if(blocked>.1)cost+=6+blocked;
        }
        return cost;
      };
      return score(1)<score(-1)?1:-1;
    }
    function visit(id){
      const a=contact(id);if(!a)return;
      // A rehearsal cut already fades through black. Settle into the
      // two-shot underneath the curtain rather than flying through a dancer.
      const cut=P.trans?.done;
      const p=P.ctrl.p,h=a.rig.position,dx=h.x-p.x,dy=h.y-p.y;
      const center={x:p.x+.55*dx,y:p.y+.55*dy,z:(p.z+h.z)*.5};
      const face=ang(dx,dy),dist=2.48+Math.max(0,Math.hypot(dx,dy)-1.25)*.91;
      const side=shotSide(a,center,face,dist);
      const yaw=P.ctrl.face,other=pi-a.rig.rotation.z;
      const selfTo=turn(yaw,face+side*.19,1),peerTo=turn(other,face+pi-side*.22,1);
      const duration=.28+.262*Math.max(Math.abs(selfTo-yaw),Math.abs(peerTo-other));
      if(cut)from=null;
      else {blend(Math.max(.56,duration*.89));from.center=center}
      a.attendRate=0;
      P.ctrl.settle();
      P.talk={id,base:P.time-(cut?duration:0),yaw,other,selfTo,peerTo,duration,side,center,dist};
    }
    function chat(q){
      if(q.dining)return CampDining.closeup(P,q);
      if(q.id==='vendor')return CampSnackCart.counter(P,P.time-q.base);
      const c=P.ctrl,a=contact(q.id);if(!a)return;
      const {x,y}=c.p,p=a.rig.position,dx=p.x-x,dy=p.y-y;
      const face=ang(dx,dy),distance=Math.hypot(dx,dy),t=P.time-q.base,u=ease(t/q.duration);
      const self=lerp(q.yaw,q.selfTo,u),other=lerp(q.other,q.peerTo,u);
      W.show=true;
      a.rig.rotation.z=pi-other;W.position(x,y,c.p.z,pi-self);c.face=self;
      const f=1-ease((t-2.29)/.7);
      const see=(yaw,target)=>clamp(yaw-turn(yaw,target,1),-.51,.51)*ease(t/.18);
      a.play.pose('talk',Math.min(3.96,t*1.186),u*f,see(other,face+pi)+.052*Math.sin(1.58*t),.016*Math.sin(t*7.32));
      play.pose('talk',Math.max(0,t-2.13)*1.028,.34*(1.-f),see(self,face)+.048*Math.cos(t*1.8),.032*Math.sin(3.64*t)+.029);
      const nx=dx/Math.max(.01,distance),ny=dy/Math.max(.01,distance);
      const which=q.side,dist=q.dist-.14*ease(t/3.7);
      // Three-quarter two-shot from the free side of the conversation.
      const centerX=q.center.x,centerY=q.center.y;
      const sideX=ny*which,sideY=-nx*which;
      const floor=P.room==='island'?(c.p.z+p.z)*.5:0;
      const eyes=[centerX+sideX*dist-nx*.917,centerY+sideY*dist-ny*.917,floor+1.56+.097*Math.cos(t*.416)];
      W.shot(eyes,[centerX-dx*.015,centerY-dy*.015,floor+1.256],30.68);
    }
    // In a two-shot a roommate may stand between the camera and a speaker.
    // Cull only intervening rigs for this draw, preserving their poses and places.
    function draw(dt,walk,speed){
      const q=P.mode==='dialog'&&P.talk;
      const partner=q&&!q.dining&&contact(q.id);
      if(!partner)return V.draw(dt,walk,speed,P.mode==='act'?P.act?.partner:null);
      const eye=cam.position,hidden=[];
      function blocks(p,target){
        const dx=target.x-eye.x,dy=target.y-eye.y,x=p.x-eye.x,y=p.y-eye.y;
        const t=(x*dx+y*dy)/Math.max(.001,dx*dx+dy*dy);
        return t>0&&t<.92&&Math.hypot(x-dx*t,y-dy*t)<.48;
      }
      for(const {rig} of P.cast.visible){
        if(!rig.visible||rig===partner.rig)continue;
        if(blocks(rig.position,W.rig.position)||blocks(rig.position,partner.rig.position)){
          hidden.push(rig);rig.visible=false;
        }
      }
      try{return V.draw(dt,walk,speed,partner)}
      finally{for(const rig of hidden)rig.visible=true}
    }
    function counter(){
      from=null;CampDining.counter(W);
    }
    // Approach the existing rehearsal mark during the opening bars. Start
    // on the open side of the piano, camera and bunk respectively.
    const arrivals={
      p001:{dx:1.18,dy:-.64,pace:1.34,eye:[-2.84,-1.58,1.32],at:[-2.25,2.36,.97]},
      chen:{dx:.87,dy:-1.03,pace:1.25,eye:[4.36,-5.84,1.32],at:[5.35,-1.92,.94]},
      zhou:{dx:-1.06,dy:.52,pace:1.44,eye:[1.22,-2.14,1.24],at:[-.45,1.34,.91]}
    };
    function introAct(act){
      const c=P.ctrl,a=contact(act.id);
      const spots={
        p090:[2.378,.89,0],p001:[-3.54,2.119,pi],
        dance:[2.529,.34,0],tang:[2.378,.89,0],xu:[-3.54,2.119,pi],vocal:[-3.548,2.12,pi],
        camera:[4.56,-.839,pi*.5],chen:[4.56,-.84,pi*.5],zhou:[.57,1.04,-1.119],
        replay:[1.38,.03,pi*.5],bed:[-2.486,-1.967,pi*.5],bench:[7.31,-9.108,pi]
      };
      const facility=CampCampus.facilities[act.id];
      if(facility)spots[act.id]=facility.pose;
      if(act.spot==='radio'){
        const {x,y}=CampCampus.points.radio;spots[act.id]=[x,y,-pi/2,.002];
      }
      if(act.seat){
        const {x,y,yaw,z}=act.seat;spots.bench=[x,y,yaw,z];
      }
      if(act.practice?.direct)spots[act.id]=spots[act.type==='dance'?'dance':act.skill];
      if(spots[act.id]){
        if(facility||act.spot==='radio'||act.practice?.direct||act.id==='p090'||act.id==='p001'||act.id==='bed'||act.id==='replay'||act.id==='bench')act.returnTo={...c.p,yaw:c.yaw,face:c.face,pitch:c.pitch};
        const [x,y,yaw,z=0]=spots[act.id];c.p.x=x;c.p.y=y;c.p.z=z;c.face=yaw;
      }
      act.base={...c.p,yaw:c.face};act.partner=a;
      if(act.id==='water')play.carryCup();
      if(a)act.partnerHome={...a.home};
      W.position(c.p.x,c.p.y,c.p.z,pi-c.face);
      if(act.type==='eat'){CampDining.sit(P,act);return}
      if(P.room==='meal')return;
      if(a&&act.id==='p001')a.place(-2.18,2.86,-2.76);
      if(a&&act.id==='p090')a.place(4.22,1.24,-2.62);
      if(a&&act.id==='zhou')a.place(-.63,1.442,1.944);
      if(a&&act.id==='chen')a.place(5.47,-1.75,-.802);
      const route=arrivals[act.id];
      if(route&&a?.code&&a.actor.face&&P.room===(act.id==='zhou'?'dorm':'studio')){
        const {x,y}=a.rig.position,{dx,dy,pace}=route;
        const duration=Math.hypot(dx,dy)/pace+.2;
        act.arrival={x,y,yaw:pi-a.rig.rotation.z,duration};
        a.walk(x+dx,y+dy,ang(-dx,-dy),0);
      }
      for(const b of P.cast.visible)if(b!==a){
        b.rig.visible=act.mentor==='coach'?b.id==='coach':!(b.id==='coach'||act.id==='p090'||act.id==='p001'||P.visitors?.some(r=>r.id===b.id)||act.id==='tang'&&b.id==='chen'||act.type==='dance'&&b.id==='tang'||
          P.room==='dorm'&&(act.id==='bench'||act.id==='zhou'||act.id==='bed'||act.id==='replay')&&b.id!=='zhou');
        b.play.pose(b.id==='chen'?'read':'',0,0);
      }
    }
    function approach(act,t){
      const mark=act.arrival;
      if(!mark)return false;
      const {x,y,yaw,duration}=mark;
      if(t>=duration+.47)return false;
      const {dx,dy,eye,at}=arrivals[act.id];
      // Integrate a short acceleration and braking ramp, at a constant
      // speed in between. Leave time to settle before the close-up.
      const r=.2,u=clamp(t,0,duration);
      const left=(u<r?duration-r-u*u/(2*r):u>duration-r?(duration-u)**2/(2*r):duration-u-r*.5)/(duration-r);
      const heading=turn(ang(-dx,-dy),yaw,ease((t-duration+.25)/.51));
      act.partner.walk(x+dx*left,y+dy*left,heading,t);
      W.shot(eye,at,31);
      return true;
    }
    function footwork(act,t){
      const a=act.partner,other=a?.play;
      const song=act.bpm,beats=t*song/60;
      const swap=!!a&&P.s.idx<=1;
      const lead=2.405,second=4.224;
      let start=swap?3.05:.51;
      // Both use distance-matched trajectories to exchange marks on the tape.
      const walk=(m,rev,z)=>{
        if(rev&&a.code==='090'&&a.actor.face&&t>=.68){
          // Pass behind the singer before closing the depth gap to the
          // first dance mark. The tangent steers his feet on the curved path.
          const f=.5-.5*Math.cos(pi*clamp((t-.83)/2.025));
          const heading=-pi*.5-Math.atan2(2*(z-.498)*f,second-lead);
          a.walk(lerp(second,lead,f),lerp(z,.498,f*f),heading*ease((t-.68)/.46)*(1-ease((t-2.40)/.64)),t);
          return;
        }
        const u=clamp((t-.975)/1.789),d=(.5-.5*Math.cos(u*pi)),mix=ease(u/.27)*(1-ease((u-.76)/.24));
        const x=lerp(rev?second:lead,rev?lead:second,d);
        const yaw=(rev?-1:1)*pi*.5*(ease((t-.724)/.527)-ease((t-2.526)/.51));
        if(rev)a.place(x,z,yaw);
        else {W.position(x,z,0,pi-yaw);P.ctrl.p.x=x;P.ctrl.p.y=z}
        if(t<.68){m.pose(rev?'talk':'',1.27,rev?.62:0,rev?-.51:.4);return}
        const dvr=rev?a.actor.driver:W.actor.driver;
        dvr.performance=driver=>driver.animate(LinStride.clips.walk,.232+d*(second-lead)/1.413,mix);
      };
      if(swap&&t<start){
        walk(play,false,.247);walk(other,true,1.269);
        if(t<1.04)W.shot([2.167,-2.86,1.43],[3.49,.87,1.19],28.);
        else if(t<2.49)W.shot([3.139+.31*t,2.891,.516],[3.288,.691,.386],27.47);
        else W.shot([3.712,-3.78,1.258],[3.25,.996,1.136],29.);
      }else{
        const q=t-start,switched=swap;
        const h=q*song/60,weight=ease((q+.072)/.411)*(1.-ease((t-act.sec+.42)/.396));
        W.position(switched?second:lead,.339,0,pi);
        if(a){
          a.place(switched?lead:second,.498,0);
          other.pose('dance',h+.127,weight,0,0,.67);
        }
        play.pose('dance',h-(a?.107:0),weight);
        if(q<1.32)W.shot([2.8+.17*q,-3.94,1.31],[(a?3.29:2.42),.606,1.095],31.35);
        else if(q<3.55)W.shot([4.184-q*.211,4.31,1.433-.196*(q-1.31)],[a?3.32:2.43,.47,1.109],29.28);
        else if(q<5.79)W.shot([2.741-.213*(q-3.6),-3.392,1.546],[a?3.25:2.43,.297,1.21],29.1);
        else W.shot([4.53,.24+3.68,.971],[2.41,.413,1.044],34.14);
      }
      if(t>act.sec-.061){P.ctrl.p.x=swap?second:lead;P.ctrl.p.y=.339;P.ctrl.face=0}
    }
    function action(act,t){
      const a=act.partner,b=act.base,beat=t*act.bpm/60;
      if(act.plate)return CampDining.shot(P,t);
      if(act.mentor==='coach')contact('coach')?.play.pose('count',t,.69,.04);
      const facility=CampCampus.facilities[act.id];
      if(facility){
        const run=act.id==='treadmill',mat=act.id==='stretch',show=act.id==='host';
        if(run)W.actor.driver.performance=d=>d.animate(LinStride.clips.jog,t*1.255,1);
        else if(mat)play.pose('stretch',t/act.sec);
        else play.gesture(act.type,t,act.sec,act.bpm);
        const [x,y,z]=facility.eye;
        const eye=[x+(show?-.088:.047)*t,y-.046*t,z],height=show?1.318:run?1.204:mat?1.23:1.12;
        // 横屏按身高限制推近，给跑步的起伏与拉伸时举起的手留空间。
        const frame=36*Math.hypot(eye[0]-b.x,eye[1]-b.y)/(cam.aspect*(mat?2.09:show?1.47:1.76));
        W.shot(eye,[b.x,b.y,b.z+height],Math.min(show?33:39.4,frame));
        return;
      }
      if(act.type==='dance'){footwork(act,t);return}
      if(act.spot==='radio'){
        play.gesture('sing',t,act.sec,act.bpm);
        if(t<3.49)W.shot([-34.948+.06*t,-19.719-.05*t,1.632],[-34.369,-22.25,1.488],36.5);
        else W.shot([-35.214+.053*(t-3.49),-24.711,1.64],[-34.431,-22.25,1.419],35.4);
        return;
      }
      if(act.id==='breather'){
        play.pose('pause',t/act.sec);
        if(P.room==='studio'&&Math.hypot(b.x+3.55,b.y-2.12)<1.04)
          W.shot([b.x-1.96+.055*t,b.y-1.26,1.497],[b.x+.07,b.y-.077,1.027],38.4);
        else P.ctrl.camera(.016);
        return;
      }
      play.gesture(act.type,t,act.sec,act.bpm);
      if(act.id==='bench'){
        const nx=Math.sin(b.yaw),ny=Math.cos(b.yaw),desk=P.room==='dorm';
        const eye=desk?[-.36,Math.max(-3.12,Math.min(3.12,b.y+(b.y>1?-1.72:1.72))),1.37]:
          [b.x+nx*2.86+ny*(1.88-.094*t),b.y+ny*2.86-nx*(1.88-.094*t),b.z+1.06+.067*t];
        W.shot(eye,[b.x+.075*nx,b.y+.075*ny,b.z+.856],desk?33.5:31.4);
        return;
      }
      if(act.id==='bed'){
        W.shot([-.155,-3.081+.157*t,1.069],[-2.255,-1.954,.91],29.1);
        return;
      }
      if(act.id==='zhou')play.pose('count',beat*.92,.81*ease(t/.45)*(1-ease((t-act.sec+.4)/.4)),.073,.051*Math.sin(beat*pi));
      if(approach(act,t))return;
      if(a){
        a.play.gesture(act.id==='zhou'?'count':act.id==='chen'?'read':act.type,t,act.sec,act.bpm,.13,.52);
        if(act.arrival)a.play.weight*=ease((t-act.arrival.duration-.47)/.32);
      }
      if(act.id==='zhou'){
        if(t<3.0)W.shot([-.964+.163*t,-1.59,1.54],[.05,1.35,1.232],32.62);
        else W.shot([1.34,-.95-.15*(t-3),1.356],[.02,1.267,1.247],28.61);
      }else if(act.id==='vocal'||act.id==='xu'||act.id==='p001'||act.practice?.direct&&act.skill==='vocal'){
        if(t<3.13)W.shot([-1.713-.12*t,-.638,1.77],[-3.442,1.975,1.304],35.7);
        else if(t<5.12||!a)W.shot([-4.93-.082*t,.31,1.61],[-3.5,2.1,1.44],47.31);
        else W.shot([-4.83,-.371,1.43],[-2.913,2.38,1.262],30.5);
      }else if(['camera','chen'].includes(act.id)||act.practice?.direct&&act.skill==='camera'){
        if(act.portrait&&t>=1.96){
          const dolly=ease((t-1.96)/2.94);
          W.shot([5.99-.2*dolly,-1.075+.21*dolly,1.654],[4.55,-.84,1.492+.023*dolly],29.5);
        }else if(t<3.88)W.shot([5.371,-3.478,1.48],[4.94,-.852,1.272],31.6);
        else W.shot([5.747,-2.922,.994],[4.55,-.81,1.12],31.84);
      }else{
        const z=b.z+1.07,o=b.yaw+(act.id==='pier'?.72:pi-.768)+.188*t;
        W.shot([b.x-3.78*Math.sin(o),b.y-3.78*Math.cos(o),z+.421],[b.x,b.y,z],29.91);
      }
    }
    function stumble(t,dt){
      play.pose('falter',t);
      const c=P.ctrl;
      c.camera(dt);
      // Tilt along with him without moving the lens through a wall.
      cam.rotateX(-Math.atan2(.63*ease((t-.19)/.76),Math.max(1.38,c.dist)));
      cam.updateMatrixWorld(true);
    }
    function bedside(act,t){
      const a=P.cast.visible[0],f=ease(t/act.sec);
      if(act.firstNight){
        W.position(-2.81,-1.966,0,0);
        play.pose('lying',t);
        if(a)a.play.pose('stand',t*.61,.7,.04,.25);
        if(act.page===0||act.page===act.pages.length-1)
          W.shot([.33,-3.34+.03*f,1.34],[-1.84,-1.38,1.163],37.4);
        else W.shot([-1.44-.07*f,-2.19+.065*f,1.395],[-2.82,-1.55,.716],28.7);
        return;
      }
      play.gesture('rest',t,act.sec);
      if(a)a.play.pose('stand',t*.8,.82,.08,.11+.038*Math.sin(3.6*t));
      W.shot([.24-.32*f,-4.02+.43*f,1.334],[-1.641,-1.553,1.058],35.6);
    }
    function endAct(act){
      if(act.plate){
        act.plate.removeFromParent();act.plate.geometry.dispose();act.plate.material.dispose();W.show=true;
      }
      if(P.room!=='meal')for(const a of P.cast.visible){
        a.place(a.home.x,a.home.y,a.home.yaw,a.home.z||0);a.play.clear();
      }
      if(act.id==='tang'&&P.s.idx<=1&&act.partner){
        const a=act.partner;a.home={x:2.33,y:1.16,yaw:2.35};a.place(2.33,1.16,2.35);
        P.ctrl.p.x=4.196;P.ctrl.p.y=.254;
      }
      play.clear();W.actor.driver.reset();
      const c=P.ctrl;
      c.yaw=act.id==='breather'?c.yaw:act.id==='zhou'?.119:act.id==='tang'?-.38:act.id==='vocal'||act.id==='xu'?.97:c.face;
      c.pitch=.119;
      if(act.returnTo){
        const {x,y,z,yaw,face,pitch}=act.returnTo;
        Object.assign(c.p,{x,y,z});Object.assign(c,{yaw,face,pitch});
      }
      if(P.room==='studio'&&Math.hypot(c.p.x+3.55,c.p.y-2.12)<.68&&Math.cos(c.yaw)>.91)c.yaw=.97;
      W.position(c.p.x,c.p.y,c.p.z,pi-c.face);
    }
    function monitor(time,state,beat=0){
      const s=P.s,room=P.V.room;
      if(room?.key!=='show')return;
      const performing=state==='show',t=performing?beat:time*.906+2.76;
      const lineup=P.band,ensemble=lineup.length>1;
      const a=s.record?.stage;
      const main=P.me;
      const lock=performing&&P.time-P.lastHit<.27?1:0;
      room.lights.set(s.idx,t,lock);
      for(const p of lineup){
        const offset=p.offset,move=p.pose,z=p.y;
        const early=time<1.78;
        let x=p.x,depth=z,yaw=0;
        if(performing){
          const start=ease((beat+.047)/.788),end=1-ease((beat-46.2)/1.781);
          const edge=clamp(start*end);
          const debut=!s.idx&&!s.theme?.active&&CampSongs.current(s);
          const formula=debut&&beat>=16?(debut.fav==='dance'?'dance':'stand'):
            a==='vocal'||a==='both'&&beat<15.73?'stand':'dance';
          if(formula==='dance'){
            const rate=beat+offset;
            move.pose('dance',rate,edge,0,0,p.c?.05:.59);
          }else{
            move.pose('stand',beat*.731+offset,edge*(p.id==='lin'||p.c?1:.8),.13*Math.sin(.487*beat),-.044);
          }
          if(beat>47.9)move.pose('',0,0,0,.28*ease((beat-47.93)/1.68));
          if(ensemble){yaw=p.x*.056;if(lineup.length>3){x+=.085*Math.sin(beat*.79+offset)*edge;depth+=.07*Math.sin(beat*1.57+offset)*edge}}
        }else{
          const gap=(time+offset*29);
          move.pose('',0,0,-.16*Math.sin(gap*.66),.033*Math.cos(gap*1.17)-.026);
          if(state!=='vote'&&state!=='elected'&&p.id!=='lin')depth+=.483;
        }
        if(p.ref)p.ref.place(x,depth,pi-yaw);else W.position(x,depth,.001,yaw);
      }
      const angle=(b,d,r,h,eye=1.094,lens=32,offset=0)=>W.shot([offset+d*Math.sin(b),r-d*Math.cos(b),h],[offset,r,eye],lens);
      if(!performing){
        if(state==='vote'||state==='elected')W.shot([.113*Math.sin(time*.81),-5.84,1.697],[0,0,1.159],31.51);
        else if(state==='rank')W.shot([main.x+.377,-3.065+.072*Math.sin(time*.88),1.416],[main.x-.674,.007,1.334],32.);
        else W.shot([main.x-.703+.097*Math.cos(time*.47),-2.521-.042*Math.sin(time*.67),1.402],[main.x-.463,main.y,1.353],38.23);
        return;
      }
      if(lineup.length>3){
        const mass=lineup.length>5,travel=mass?8.55:6.94;
        const cut=t%48;
        if(cut>=5&&cut<8||cut>=24&&cut<28||cut>=40&&cut<43)
          angle(.23*Math.sin(t*.49),3.23,main.y,1.495,1.275,32.2,main.x);
        else if(cut>=16&&cut<19||cut>=32&&cut<35)
          angle(.32*Math.cos(t*.48),travel*.83,.89,2.6,1.02,34.);
        else angle(.073*Math.sin(t*.36),travel+.20*Math.cos(t*.4),mass?.91:.35,mass?3.23:1.96,1.05,31.);
        return;
      }
      const wide=ensemble?5.21:4.16;
      if(t<4.)angle(-.16+.052*t,wide+1.787-t*.379,.17,1.427+.87*(1-t*.25),1.312,32.);
      else if(t<8.)angle(.251+.063*(t-4),2.947-.084*(t-4),main.y,.921+.133*(t-4),1.325,37.,main.x);
      else if(t<12.)angle(-.31+.049*(t-8),wide-.054*(t-8),.06,1.26,1.078,ensemble?32.11:34.);
      else if(t<16.)angle(.316-.079*(t-12.),3.03-.073*(t-12.),P.lead.y,.982,1.256,32.28,P.lead.x);
      else if(t<20.)angle(-.15+.046*(t-16),wide+.55-.157*(t-16),.098,1.532-.123*(t-16.),1.06,32.38);
      else if(t<24.)angle(.56-.028*(t-20),wide+.15,.054,.733,1.172,30.14);
      else if(t<28.)angle(-.34+.143*(t-24),2.966-.058*(t-24),main.y,1.44,1.415,43.76,main.x);
      else if(t<32.)angle(-.288+.069*(t-28),wide+.067*(t-28),.096,.875,1.142,31.81);
      else if(t<36.)angle(.51-.143*(t-32),wide-.073*(t-32),.135,1.006+.18*(t-32),1.17,31.92);
      else if(t<40.)angle(-.2+.036*(t-36),wide+.966,.145,2.012,1.007,33.49);
      else if(t<44.)angle(-.19+.098*(t-40),3.046-.17*(t-40),main.y,1.351,1.322,36.3,main.x);
      else angle(.075-.01*(t-44),wide+.121*(t-44),.13,.947+.112*(t-44),1.27,32.);
    }
    return {teacher,dismiss,counter,blend,smooth,draw,reset,release:()=>{from=null},choosePeers,lineup,contact,relax,visit,chat,introAct,action,stumble,bedside,endAct,monitor};
  }
  return {create};
})();
