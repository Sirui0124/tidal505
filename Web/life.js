/* Exploration and conversation share one action list. Thumbnails and room
   labels are targets in the walkable geometry, never teleports. */
'use strict';
const IslandLife=(()=>{
  const S=IslandSeason,G=IslandGuide,L=LinLines,T=CampTime,E=CampErrand,C=CampCampus,pi=Math.PI;
  const {html,$}=CampHUD;
  const opt=(title,action,tip='',off=false)=>({title,do:action,tip,off});
  const back=(go,title='先走了')=>({title,do:go,back:true});
  const place=(id,title,x,y,z,range,extra={})=>({id,title,x,y,z,range,...extra});
  const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const hosts={gym:'gym',lounge:'lounge',meal:'meal',dorm:'dorm',vocal:'studio',dance:'studio'};
  const outdoor={dorm:'dorm',dance:'dance',vocal:'vocal',fountain:'wish',sea:'sea',pier:'pier',waterTap:'water'};
  function create(P){
    const {W,V,ui,audio,dir}=P;
    let spots=[],nearest=null,arrived=null,onExit='',pending=null,lastFrame=0,curfewAt=0;
    const get=id=>spots.find(q=>q.id===id);
    const controls={ask,field,go,task,opt,back,enter,team};
    const chatMore=controls.chatMore=CampStories.create(P,controls);
    const music=CampRehearsal.create(P,controls),camp=CampActivities.create(P,controls);
    function seatNear(){
      return spots.filter(q=>q.seat).sort((a,b)=>gap(a,P.ctrl.p)-gap(b,P.ctrl.p))[0];
    }
    function resetRoute(){
      P.target='';P.travelTitle='';arrived=null;onExit='';pending=null;
    }
    function cancel(erase=true){
      resetRoute();
      if(P.ctrl){P.ctrl.stop(erase);P.ctrl.onArrive=null}
    }
    const wing=id=>S.guest[id].at==='camera'?'dance':S.guest[id].at;
    const roomName=id=>({dance:'练习室',vocal:'声乐室',dorm:'603 寝室'})[wing(id)];
    function list(){
      const s=P.s,d=S.day(s),ins=P.room;
      spots=[];
      const include=q=>spots.push(q);
      function activity(id,x,y,z,reach,opts={}){
        const a=S.describe(s,id),store=id==='water'?CampMarket.supplies(s):s.idx>=1&&Object.hasOwn(CampMarket.sites,id);
        if(!a||!store&&a.why==='今天试过了')return;
        const spot=place(id,a.title,x,y,z,reach,{act:true,...opts,store});
        if(store){
          spot.title=({water:'水摊 · 补给',food:'食堂 · 收货',replay:'603 书桌'})[id];
          if(id===CampMarket.destination(s)&&s.pack.crate===1)spot.hint='在这里交货';
        }
        include(spot);
      }
      function guest(r,indoor=false){
        const peer=P.cast.visible.find(n=>n.id===r.id);if(!peer)return;
        include(place(r.id,S.names(s,r.id),r.px,r.py,peer.home.z+peer.profile.height*1.81+.099,indoor?.96:1.035,{
          peer,px:r.x,py:r.y,visitor:indoor?'roommate':'meet',far:indoor?6:6.8,hint:indoor?'':CampSongTalk.question(s,r.id)?'聊聊选曲':'打个招呼'
        }));
      }
      if(ins==='island'){
        if(d===1)include(place('rules','比赛公告板',-3.13,-15.34,2.43,1.42,{px:-2.32,py:-13.76,far:10}));
        const visitor=P.cast.visible.find(n=>n.id==='chen');
        if(visitor&&E.offer(s)){
          const h=visitor.home;
          const pt=s.arrival?[h.x-.72,h.y-1.03]:[-1.624,-18.407];
          include(place('chen',visitor.profile.name,...pt,h.z+visitor.profile.height*1.81+.09,1.058,
            {peer:visitor,px:h.x,py:h.y,far:8.6,hint:'取镜头包　+¥'+E.pay}));
        }else if(visitor){visitor.rig.removeFromParent();P.cast.visible.splice(P.cast.visible.indexOf(visitor),1)}
        for(const r of C.encounters(s))guest(r);
        if(d>=3)for(const id of Object.keys(C.clubs)){
          const k=C.points[id];
          include(place(id,k.title,k.x,k.y,2.25,1.435,{door:true,club:true,py:31.30,far:15,hint:s.clock.minute<T.rules.clubOpen?'18:00 开门':''}));
        }
        for(const k of ['dorm','dance','vocal']){
          const f=G.places[k];
          include(place(k,f.title,f.x,k==='dorm'?2.57:2.52,1.62,1.24,{door:true,py:2.81,far:18.77}));
        }
        const hall=G.places.meal;
        include(place('meal',hall.title,hall.x,hall.y,2.31,1.25,{door:true,py:3.5,far:18.77,
          hint:s.pack?.crate===1&&CampMarket.destination(s)==='food'?'进门交货':s.today.food?'已用餐':''}));
        include(place('note','今日通告',C.points.note.x,C.points.note.y,1.99,1.61,{act:true,far:6.1,hint:'录制 · 兼职 · 查寝'}));
        const [snack]=S.cartMenu(s);
        if(snack){
          const {x,y,title}=C.points.cart;
          include(place('cart',title,x,y,2.76,1.32,{act:true,py:y+1.02,far:15,
            hint:s.clock.minute<S.cartOpen?T.stamp(S.cartOpen)+' 出摊':CampSnackCart.name+' · '+snack.title+' ¥'+snack.price}));
        }
        activity('water',5.36,-24.78,2.439,2.1,{title:'鲜椰水摊',px:6.23,py:-23.83,far:13});
        activity('sea',-4.34,-38.54,1.03,2.71,{title:'海边开嗓'});
        if(E.state(s)==='collect')include(place('pickup','寄存台取包 · 032',-7.69,-15.36,1.49,1.41,{py:-14.2,far:14}));
        activity(s.idx===3&&!s.idea?'riff':'pier',0,-52.01,1.41,2.16);
        activity(s.idx===4&&!s.finale?'thanks':'wish',-.62,-15.43,1.97,1.62,{py:-13.75,far:9.4});
        if(d>=3)include(place('radio','海边电台',C.points.radio.x,C.points.radio.y,1.42,1.79,{act:true,far:9.4,hint:CampTheme.canAudition(s)?'主题曲片头试音':!s.today.voice?'台呼 +¥'+S.describe(s,'voice').pay:'试唱'}));
      }else{
        if(ins==='dorm')for(const r of CampRoommates.list(s))guest(r,true);
        if(ins==='studio'){
          const peer=dir.contact('coach'),{x,y}=peer.home;
          include(place('coach',peer.profile.name,x+.605,y-1.19,peer.profile.height*1.81+.025,1.04,{
            peer,px:x,py:y,far:12
          }));
        }
        if(ins!=='meal')for(const r of P.visitors){
          if(r.partner)continue;
          const peer=dir.contact(r.id);
          if(peer)include(place(r.id,peer.profile.name,r.px,r.py,peer.profile.height*1.81+.09,.95,{
            peer,px:r.x,py:r.y,visitor:'chat',story:r,far:7.8
          }));
        }
        if(ins!=='meal'&&P.cast.visible.length){
          for(const peer of P.cast.visible){
            const id=peer.id,{x,y}=peer.home;
            const newPartner=P.visitors.find(r=>r.id===id&&r.partner);
            const pt=newPartner?[newPartner.px,newPartner.py]:{zhou:[.17,.67],tang:x<3?[3.563,.459]:[3.256,.401],xu:[-2.873,1.784],chen:[4.337,-1.817]}[id];
            if(!pt)continue;
            const chosen=S.candidates(s).find(q=>q.id===id);
            include(place(id,peer.profile.name,...pt,peer.profile.height*1.81+.09,1.116,{
              peer,px:x,py:y,far:6.02,hint:s.unit.includes(id)?'同队':chosen?.incoming&&chosen.can?'<span class="flag">想邀你组队</span>':newPartner&&CampRoster.dayOf(id)===d&&!s.bond[id]?S.guest[id].type:''
            }));
          }
        }
        if(ins==='meal'){
          activity('food',0,1.48,1.47,1.24,{title:'打饭窗口',px:-1.45,py:2.28,hint:s.today.food?'已用餐':'',far:8});
          for(const q of CampDining.spots(P))include(q);
          include(place('exit','出门',0,-4,2.29,1.04,{exit:true,py:-4.21,far:7.31}));
        }else if(C.clubs[ins]){
          const room=C.clubs[ins];
          for(const id of [room.left,room.right]){
            const f=C.facilities[id],a=S.describe(s,id);
            include(place(id,f.hint,f.x,f.y,f.z,1.29,{act:true,py:f.py??f.y,far:8,hint:a.seen?'今天已完成':a.pay?'+¥'+a.pay:''}));
          }
          include(place('exit','出门',0,-4,2.29,1.04,{exit:true,py:-4.21,far:7.31}));
        }else if(ins==='studio'){
          activity('vocal',-3.548,2.119,1.909,1.18,{py:1.628,px:-3.55,far:5.57});
          activity('dance',2.36,.346,.547,1.08,{py:1.19,px:2.11,far:d===1?9.3:3.77,hide:d>=3&&P.cast.visible.some(p=>p.id==='tang')&&P.s.idx===1});
          if(S.available(s,'chen'))activity('camera',4.553,-.839,1.994,1.128,{px:5.91,py:-.785,far:3.812});
          for(const v of [-1,1])include(place(v===1?'exit':'out','出门',3.79*v,-4.66,2.51,1.548,{exit:true,far:7.2,py:-4.91}));
        }else{
          if(d>=3)activity('replay',1.41,.11,1.13,.993,{px:2.53,far:5.35});
          activity('bed',-1.624,-1.86,1.18,.98,{px:-1.97,py:-1.13,far:4.01,title:s.today.bed?'今天已休息':'在床上休息'});
          if(s.idx>=2)include(place('closet','打开衣柜',.53,2.58,2.33,1.044,{py:3.49}));
          include(place('exit','出门',0,-3.766,2.29,1.04,{exit:true,py:-3.98,far:6.12}));
        }
      }
      for(const seat of C.seats[ins]||[]){
        include(place(seat.id,seat.title,seat.px,seat.py,1.11,ins==='island'?1.61:.82,{
          act:true,activity:'bench',seat,px:seat.x,py:seat.y,far:ins==='island'?5.9:2.15,
          hint:s.today.bench?'今天歇过了':'坐下 +'+T.rules.benchRest
        }));
      }
      nearest=null;ui.reset(spots);ui.update(true);ui.prompt('');
    }
    const floor=()=>P.room==='island'?P.paths:V.room.paths;
    const talkNear=1.22,talkFar=1.87;
    function inReach(q,p=P.ctrl.p){
      const h=q.peer.rig.position,d=gap(h,p);
      if(d<talkNear||d>talkFar)return false;
      const nav=floor();
      return nav.line(h,p,.075)&&nav.clear(h,p,P.cast.visible.filter(a=>a!==q.peer).map(a=>a.home),.46);
    }
    function crossesStudio(p,q){
      return P.room==='studio'&&((p.x>1.5&&p.y>.6&&q.x<0)||(q.x>1.5&&q.y>.6&&p.x<0));
    }
    const aisle={x:2.05,y:-.49};
    // Front and two flanks. Each has a little freedom to meet the player
    // on the side they came from, or slide around a piano, bed or neighbour.
    function approach(q){
      const p=P.ctrl.p,h=q.peer.rig.position,nav=floor();
      const people=P.cast.visible.map(a=>a.home);
      const front=Math.atan2(q.x-h.x,q.y-h.y),from=Math.atan2(p.x-h.x,p.y-h.y);
      // In a tight corner, take the shortest step back or sideways while
      // keeping the speaker in view. Sweep the full leg of the move here:
      // the indoor route grid can miss the gap between a chair and a person.
      if(gap(p,h)<talkNear){
        for(let i=0;i<=28;i++)for(const radius of [1.58,1.44,1.32]){
          for(const sign of [1,-1]){
            const a=from+i*.08*sign;
            const v={x:h.x+radius*Math.sin(a),y:h.y+radius*Math.cos(a)};
            if(!nav.open(v.x,v.y,.33)||!nav.line(p,v,.26)||!nav.clear(p,v,people,.558))continue;
            if(people.some(b=>gap(v,b)<.74)||!inReach(q,v))continue;
            return {v,route:[v],people};
          }
        }
      }
      const points=[];
      for(const base of [front,front-1.86,front+1.86]){
        const offset=Math.atan2(Math.sin(from-base),Math.cos(from-base));
        const aim=base+Math.max(-.68,Math.min(.68,offset));
        const slots=[aim,base,base-.38,base+.38,base-.76,base+.76];
        outer:for(const radius of [1.58,1.44,1.32])for(const angle of slots){
          const v={x:h.x+radius*Math.sin(angle),y:h.y+radius*Math.cos(angle)};
          if(!nav.open(v.x,v.y,.34)||points.some(b=>gap(v,b)<.52))continue;
          if(people.some(a=>gap(v,a)<.76)||!inReach(q,v))continue;
          points.push(v);break outer;
        }
      }
      points.sort((a,b)=>gap(a,p)-gap(b,p));
      let best=null,min=Infinity;
      for(const v of points){
        if(gap(p,v)>=min)break;
        let route;
        if(crossesStudio(p,v)){
          const start=nav.find(p,aisle,people),end=nav.find(aisle,v,people);
          if(start.length&&end.length)route=start.concat(end);
        }
        route??=nav.find(p,v,people);
        if(!route.length)continue;
        let d=0,prev=p;
        for(const step of route){d+=gap(prev,step);prev=step}
        if(d<min){best={v,route,people};min=d}
      }
      return best;
    }
    function find(){
      const c=P.ctrl;if(!c)return null;
      let best=1e4,pick=null;
      for(const q of spots){
        const dist=gap(c.p,q),body=q.peer?gap(c.p,q.peer.rig.position):100;
        if(dist>q.range&&body>talkFar||q.hide&&dist>.741)continue;
        // Prefer a face in front of the player over a piece of furniture beyond it.
        const target=q.peer?q.peer.rig.position:q;
        const dot=((target.x-c.p.x)*Math.sin(c.yaw)+(target.y-c.p.y)*Math.cos(c.yaw))/Math.max(.1,q.peer?body:dist);
        if(q.exit&&c.p.y>(P.room==='studio'?-3.825:P.room==='dorm'?-3.173:-3.49)&&dot<.32)continue;
        const score=(q.peer?body/talkFar:dist/q.range)-.305*dot-(q.peer?.28:0)-(q.id===P.target||q.id===arrived?1.3:0)
          +(q.seat&&dist>.36?.23:0);
        if(score<best){best=score;pick=q}
      }
      return pick;
    }
    function arrival(key){arrived=key}
    function move(q,key,desc){
      if(!q)return false;
      P.ctrl.stop();P.ctrl.onArrive=arrival;
      // Approach the doorway from the avenue. From a long side route the
      // old last step crossed the threshold while the camera still faced the sea.
      const c=P.ctrl;
      // 琴边与镜前之间隔着半截墙，老师站在墙角。沿过道南边走，不从两者中间挤过去。
      if(q.peer){
        const plan=approach(q);
        if(!plan||!c.move(plan.v,key,plan.route,plan.people)){
          resetRoute();ui.note('附近有东西挡着，换个位置再聊');return false;
        }
        // Back out of a close approach without turning away and back twice.
        const h=q.peer.rig.position;
        if(gap(c.p,h)<talkNear&&c.route.length===1&&gap(c.p,plan.v)<2.14&&
          Math.cos(Math.atan2(h.x-c.p.x,h.y-c.p.y)-c.face)>.15){
          c.settle();c.backing=h;
        }
        P.target=key;P.travelTitle=desc||'';return true;
      }
      if(crossesStudio(c.p,q)){
        const tail=V.room.paths.find(aisle,q);
        if(tail.length&&c.move(aisle,key)){
          c.route.push(...tail);c.dest=tail.at(-1);
          P.target=key;P.travelTitle=desc||'';return true;
        }
      }
      if(q.door&&P.room==='island'&&(c.p.y<-6||Math.abs(c.p.x-q.x)>6.4)){
        const landing={x:q.x,y:q.club?27.72:key==='dorm'?-4.01:-.59};
        const inside=P.paths.find(landing,q);
        // 从旧档的许愿池出发时，直达声乐室的路线可能贴到池沿。沿广场边绕过，
        // 两段都通过原寻路和碰撞检查才出发。
        const via={x:-7.5,y:-10};
        const direct=inside.length&&c.move(landing,key);
        const detour=!direct&&key==='vocal'&&inside.length?P.paths.find(via,landing):[];
        if(direct||detour.length&&c.move(via,key)){
          c.route.push(...detour,...inside);c.dest=inside.at(-1);
          P.target=key;P.travelTitle=desc||'';return true;
        }
      }
      if(!P.ctrl.move(q,key)){ui.note('前面有东西挡着，换个位置再走');return false}
      P.target=key;P.travelTitle=desc||'';return true;
    }
    function toSpot(id,manual=false,follow=null){
      if(id==='errand'){id='chen';follow='errand'}
      if(id==='dance'&&P.room==='studio'&&waiting())id='coach';
      const q=get(id),c=P.ctrl;
      if(!q||P.mode!=='field')return;
      if(q.exit){exit();return}
      cancel();pending=follow;
      if(q.peer?inReach(q):gap(c.p,q)<(q.door?.582:.58)){if(q.act&&pending!=='lesson'){nearest=null;hud();return}act(q);return}
      if(!manual)audio.cue('choice');
      move(q,id,id==='food'&&follow==='meal'?'学员食堂':q.title);
    }
    function exit(next=''){
      if(P.room==='island')return;
      cancel();onExit=next;
      const q=P.room==='studio'?get(P.ctrl.p.x<0?'out':'exit'):get('exit');
      if(!move(q,q.id,'出门'))onExit='';
    }
    function go(id,partner=''){
      if(id==='errand'){
        if(!E.offer(P.s))return;
        return E.atDesk(P.s)?go('chen'):go('dance','errand');
      }
      if(id==='coach')return go('dance','coach');
      if(id==='bench'&&seatNear())return toSpot(seatNear().id);
      if(P.room!=='island'){
        if(P.room===hosts[id]){
          if(id==='meal'&&!get(partner)?.guest)toSpot('food',false,partner||'meal');
          else if(C.clubs[id])toSpot(partner||C.clubs[id].left);
          else if(partner||id!=='dorm')toSpot(partner||id);
          else ui.note('你已经在 603 寝室了');
        }else exit({id,partner});
        return;
      }
      const key=outdoor[id]||id;
      const q=get(key)||get(({wish:'thanks',pier:'riff'})[key]);
      if(!q){ui.note('这里今天已经去过了');return}
      toSpot(q.id,false,partner||(id==='meal'?'meal':null));
    }
    function toPartner(id){
      const dest=wing(id);
      if(P.mode==='dialog')field();
      go(dest,id);
    }
    async function scene(inside,entry='',pos=null){
      const s=P.s;
      dir.reset();P.cast.hide();cancel();
      if(inside==='island'){
        const show=S.day(s)>=3;
        if(!show&&!P.reception)P.reception=await makeReception(P);
        if(P.reception&&P.reception.stand.visible===show){
          P.reception.stand.visible=!show;W.shadows.buildings();
        }
        const trading=S.cartMenu(s).length>0;
        if(trading&&!P.cart)P.cart=CampSnackCart.mount(W,P.paths);
        if(P.cart&&P.cart.visible!==trading){
          P.cart.visible=trading;W.shadows.buildings();
        }
        if(show&&!P.radio)P.radio=CampRadio.mount(W,P.paths);
        if(P.radio&&P.radio.group.visible!==show){
          P.radio.group.visible=show;W.shadows.buildings();
        }
      }
      const room=await V.enter(inside==='island'?null:inside);
      P.room=inside;P.entry=entry;
      document.getElementById('notices').classList.toggle('vocalNote',inside==='studio');
      P.visitors=CampPrestage.visitors(s,inside,pos&&s.spot?.room===inside?s.spot.visitors:null);
      await P.daylight.sync(s.night==='first'?T.END:s.clock.minute);
      const c=P.ctrl=room?room.ctrl:P.island;
      c.onManual=()=>{dir.release();resetRoute();c.onArrive=null};
      const start=pos||(inside==='dorm'?[.5,-2.794,-.02]:C.clubs[inside]||inside==='meal'?[0,-3.2,0]:inside==='studio'?[entry==='vocal'?-3.79:3.79,-3.674,0]:[]);
      c.warp(inside==='island'?entry||'fountain':'dance',...start);
      c.onBlocked=()=>{cancel();ui.note('这条路被挡住了，试试点旁边的地面')};
      if(inside!=='island'){c.dist=c.targetDist=inside==='meal'?3.94:C.clubs[inside]?3.65:inside==='studio'?3.244:3.038;c.pitch=inside==='meal'?.117:C.clubs[inside]?.16:.139}
      dir.choosePeers();
      await P.cast.ready();
      Venues.color(W.actor.mesh,s.grade,s.equipped,s.look);
      W.show=true;P.talk=null;c.camera(.02);P.inRoom=P.time;
      P.guard=P.time+.47;P.ctrl.steps=0;
      if(s.night){P.mode='night';ui.toggle('act');return}
      P.mode='field';list();
      ui.toggle('field');ui.update(true);dir.relax(.03);
      for(const a of P.cast.visible)a.update(.013);
      P.save();
    }
    const waiting=()=>S.day(P.s)===1&&P.s.arrival&&P.s.arrival!=='met';
    function rules(){
      StarWelcome.board(P.s,()=>camp.audition());
    }
    function releaseDesk(){
      if(P.s.arrival==='brief'&&P.room==='island'){
        // 让开报到处前的树干，能同时看到寄存台和旁边等人的林乃文。
        P.ctrl.yaw=.36;P.ctrl.targetDist=3.85;
      }
      if(P.s.arrival&&P.s.arrival!=='met')P.s.arrival='explore';
      if(P.room==='island')P.reception?.reset();
    }
    function consult(){
      const s=P.s;
      if(CampTheme.active(s)){music.station('dance');return}
      if(!s.idx&&CampSongs.current(s))return music.coach();
      dir.teacher('dance');
      ask({speaker:'方老师',tag:s.idx?'舞蹈指导':'初舞台指导老师',
        text:s.idx?'合排的时候，余光看看身边的人。你们几个落脚的声音，得听着像一个人。':
          '还没选好？听副歌的时候，试着跟唱一句。哪首唱着最自在，就先试哪首。',
        options:[!s.idx&&opt('老师，我想先听听歌。',()=>{field();music.choose(music.coach)}),
          chatMore.offer('coach',['接着说排练',consult]),back(()=>field(),'我先自己练练。')]});
    }
    function welcome(key){
      const s=P.s,style='dialog briefing';
      if(P.room==='studio'){
        s.arrival='teacher';
        dir.teacher('dance');
        const meet=fn=>{s.arrival='met';P.save();dir.dismiss();P.talk=null;dir.choosePeers();field();fn()};
        const kit=CampProfiles.first(s.bag),message=L.arrival[s.bag==='mic'?'thermos':s.bag];
        const pref=CampSongTalk.notes(s).find(n=>n.song);
        const cue=pref?CampHUD.sq(S.names(s,pref.id))+'跟你提过《'+CampSongs.songs.find(q=>q.id===pref.song).title+'》吧？你觉得怎么样？':'想好唱哪首了吗？';
        ask({style,speaker:'方老师',tag:'初舞台指导老师',text:(''+Tide.byRole.lin.name+'，')+cue,
          options:[opt('老师，我想先听听歌。',()=>meet(()=>music.choose(music.coach))),
            opt('看看同学的练习建议',()=>meet(()=>ask({speaker:S.names(s,kit.coach),tag:'同学留言 · '+kit.room,text:message.message,
              options:[opt('去找'+S.names(s,kit.coach),()=>toPartner(kit.coach)),back(()=>field(),'我先自己练练')]}))),
            back(()=>meet(()=>{}),'看看谁在练习室')]});
        return;
      }
      const phones=L.arrival.phones,market=CampMarket;
      if(key==='phones'&&s.pack?.phones)key='claim';
      s.arrival=key;
      P.reception.group(key==='rules'?'hall':key);
      const skip=()=>welcome('phones');
      const toPlaza=()=>{releaseDesk();field()};
      const friend=Tide.byRole.zhou.name;
      const meet=s.reply==='rival'?friend+'说，今晚练习室见。':s.reply==='seat'?friend+'替你把靠窗的箱子搬下船了。':'你的登岛证里夹着一'+Tide.origin.unit+Tide.origin.item+'。';
      const address=who=>{s.postcard=who;skip()};
      if(key==='desk')ask({style,speaker:'签到员',tag:'潮汐岛 · 码头邮亭',text:'047 号，'+Tide.byRole.lin.name+'？'+meet,
        options:[opt('到！领取明信片',()=>welcome('rules')),back(skip,'先办寄存')]});
      else if(key==='rules')ask({style,speaker:'邮亭值班员',tag:'海盐邮戳 · 01',text:'第 4 天录完初舞台，我们会洗出一张你的照片。<br>收件人写谁？',
        options:[opt('寄回'+Tide.origin.home,()=>address('home')),opt('送给'+friend,()=>address('friend'))]});
      else if(key==='phones')ask({style:style+' surrender',speaker:'签到员',tag:'入营第一件事　·　交手机',
        text:phones.ask,caption:phones.aside,extra:CampSatchel.intake(s),
        options:market.phoneAnswers.map(reply=>opt(phones[reply].label,()=>{
          if(!market.deposit(s,reply))return;
          if(reply!=='none')audio.cue(reply==='one'?'detector':'plus');
          welcome('claim');
        }))});
      else if(key==='claim')ask({style:style+' surrender',speaker:'签到员',tag:'报到处　·　手机寄存',
        text:phones[s.pack.phones].line,options:[opt('继续',()=>{
          if(s.pack.phones!=='both')audio.cue('phone');
          welcome('receipt');
        })]});
      else if(key==='receipt')ask({style:style+' surrender',
        text:phones[s.pack.phones].action.replace(/[^，。！]+[，。！]/g,'<span>$&</span>'),
        extra:CampSatchel.intake(s),caption:market.allowance,
        options:[opt('收好寄存单',()=>welcome('brief'),window.IslandPhone?'报到后点背包查看':'随身背包　·　报到后按 I 查看')]});
      else ask({style,speaker:'带队编导',tag:'初舞台',
        text:'先去练习室听歌吧，方老师在那儿。',
        extra:`<ol class="debutPlan" aria-label="初舞台安排">
          <li aria-current="step"><span>今天</span><b>选歌</b></li>
          <li><span>第 2–${L.arrival.event-1} 天</span><b>排练</b></li>
          <li><span>第 ${L.arrival.event} 天</span><b>上台</b></li>
        </ol>`,focus:2,
        options:[opt('去练习室找方老师',()=>{toPlaza();go('dance','dance')}),
          opt('看比赛公告板',()=>{toPlaza();rules()}),back(toPlaza,'我先在广场找人聊聊')]});
    }
    function enter(id,partner=pending){
      cancel();audio.cue('door');
      P.transition(async()=>{
        await scene(hosts[id],id);
        // Keep the requested action across the door. Walking in by hand stops in the aisle.
        if(P.room==='studio'&&waiting())toSpot('coach',true);
        else if(id==='meal'&&partner&&!get(partner)?.guest)toSpot('food',true,partner);
        else if(partner&&(partner==='errand'||get(partner)))toSpot(partner,true);
        else if(C.clubs[id])ui.note(C.clubs[id].intro,3.7);
      },'',.212,.368);
    }
    function leave(){
      const next=onExit,key=P.room!=='studio'?P.room:P.ctrl.p.x<0?'vocal':'dance';
      const x=(G.places[key]||C.points[key]).x;
      cancel();audio.cue('door');
      P.transition(async()=>{
        await scene('island',key,[x,C.clubs[key]?29.36:1.687,pi]);P.ctrl.pitch=.108;
        if(next)go(next.id,next.partner);
      },'',.201,.374);
    }
    function field(relayout=true){
      if(P.mode==='dialog'||P.mode==='act')dir.blend(.445);
      dir.dismiss();P.talk=null;P.mode='field';P.act=null;P.play.clear();W.actor.driver.reset();
      P.ctrl.stop();resetRoute();
      if(P.ctrl.targetDist<2.32||P.ctrl.park)P.ctrl.reset();
      ui.toggle('field');if(relayout)list();ui.update(true);P.save();
    }
    function ask(data){
      P.mode='dialog';cancel();ui.ask(data);P.save();
    }
    function mailbox(id,detail,ok){
      const s=P.s,who=s.league.people[id],again=ok?null:S.describe(s,id);
      const options=ok?[opt('一起加油',()=>field())]:[
        opt(id==='zhou'?'再一起看一遍':'再合练一次',()=>task(id),S.hint(s,again),!again.go),
        opt('去找其他人',team),back(()=>field(),'先走了')];
      ask({speaker:who.name,number:who.no,heart:s.bond[id],text:detail,options,
        footer:ok?`同队　${s.unit.map(x=>S.names(s,x)).join(' · ')}　${s.unit.length} / 2`:T.stamp(s.clock.minute)+'　·　体力 '+s.energy});
    }
    function recruit(id){
      const r=S.recruit(P.s,id);if(!r){field();return}
      audio.cue(r.ok?'friend':'tick');
      mailbox(id,r.line,r.ok);
    }
    function errandOffer(){
      const s=P.s,q=L.errand,a=E.quote(s);
      if(!E.offer(s))return;
      dir.visit('chen');
      const decide=deal=>{
        if(!E.agree(s,deal)){field();return}
        P.save(false);
        const line=deal==='cash'?q.cashReply:deal==='shoot'?q.tradeReply:q.declined;
        P.transition(()=>{
          if(P.room==='island'&&s.arrival==='explore')P.ctrl.yaw=-.22;
          P.talk=null;dir.choosePeers();field();
          ui.note('林乃文　“'+line+'”',4.74);
        },'',.18,.31);
      };
      ask({speaker:'林乃文',number:s.league.people.chen.no,tag:q.tag,text:q.ask,
        footer:!a.fits?'收工前来不及送到了':'取件 '+T.span(a.minutes)+'　体力 −'+E.cost+'　另计路程',
        options:[opt(q.cash,()=>decide('cash'),'交到练习室　+¥'+E.pay,!a.fits||!s.energy),
          opt(q.trade,()=>decide('shoot'),'交件后　镜头感 +'+E.shot+'　林乃文 ♥ +1',!a.fits||!s.energy),
          opt(q.no,()=>decide('no'),'先去试排'),chatMore.offer('chen',['说回镜头包',errandOffer]),back(()=>field(),'我想想')]});
    }
    function pickUp(){
      const s=P.s,a=E.quote(s),deal=s.errand?.deal;
      if(E.state(s)!=='collect')return;
      const cannot=!a.fits?'今天来不及了':s.energy<E.cost?'体力不够，先去歇一歇':'';
      P.reception.group('pickup');
      ask({tag:'报到处寄存台　·　取件码 032',text:L.errand.pickup,
        footer:deal==='cash'?'送到练习室后收 ¥'+E.pay:'林乃文答应帮你拍一条直拍',
        options:[opt('排队领包',()=>{
          if(!E.pickup(s)){releaseDesk();field();return}
          P.save(false);
          P.transition(async()=>{
            await P.daylight.sync(s.clock.minute);
            releaseDesk();field();audio.cue('zip');
            ui.note('拿到镜头包了　<em>体力 −'+E.cost+'</em><small>'+T.stamp(a.from)+' → '+T.stamp(a.to)+'</small>');
          },'',.23,.32);
        },cannot||T.span(a.minutes)+'　体力 −'+E.cost,!!cannot),
        back(()=>{releaseDesk();field()},'等会儿再来')]});
    }
    function deliverBag(){
      const s=P.s,r=E.handover(s);
      if(!r)return;
      const gains=r.cash?'收到 ¥'+r.cash+'　现有 ¥'+s.money:'镜头感 +'+r.camera+'　林乃文 ♥ +'+r.bond;
      if(!r.cash){
        // The delivery is already settled if the player closes during this shot.
        P.save();P.talk=null;
        P.transition(()=>{
          P.mode='act';ui.toggle('act');
          P.act={id:'chen',type:'look',portrait:gains,sec:4.9,bpm:90,beat:-1,time:0};
          dir.introAct(P.act);
          html('sub',('<small>林乃文的直拍　/　047　'+Tide.byRole.lin.name+'</small><span></span><div class="bar"><i></i></div><button data-click="skip">跳过　<kbd>F</kbd></button>'));
        },'',.17,.3);
        return;
      }
      dir.visit('chen');audio.cue('plus');
      ask({speaker:'林乃文',number:s.league.people.chen.no,heart:s.bond.chen,tag:'镜头包已交还',
        text:L.errand.paid,footer:gains,
        options:[opt('收好，去排练',()=>{field();ui.note('<em>'+gains+'</em>')})]});
    }
    function chat(q,revisit=true){
      const id=q.id,s=P.s,line=CampPrestage.scene(s,id);
      if(!line)return field();
      if(P.talk?.id!==id)dir.visit(id);
      const who={speaker:S.names(s,id),number:s.league.people[id].no,tag:q.story.tag};
      if(!line.choices.length)return chatMore.more(id,who,{text:line.text,caption:CampSongTalk.tip(s,id),revisit});
      const choices=line.choices.map(([title],i)=>opt(title,()=>{
        if(!CampPrestage.answer(s,id,i))return field();
        chat(q,false);
      }));
      ask({...who,text:line.text,options:[...choices,back(()=>field(),'回头聊')]});
    }
    function addAside(id,options){
      const again=['接着说排练',()=>talk(id)],tip=CampSongTalk.tip(P.s,id);
      if(tip)options.push(opt(CampSongs.current(P.s)?'你觉得我先练什么？':'你觉得我适合唱什么？',()=>{
        const s=P.s;
        (s.song.asked??={})[id]=true;
        ask({speaker:S.names(s,id),number:s.league.people[id].no,text:tip,
          caption:CampSongs.current(s)?CampSongTalk.plan(s):'已记在选曲笔记里。',
          options:[opt('接着说排练',()=>talk(id)),chatMore.offer(id,again),back(()=>field())]});
      }));
      const first=CampPrestage.scene(P.s,id);
      if(first?.choices.length){
        const peer=P.s.league.people[id];
        const detail={speaker:peer.name,number:peer.no,tag:id==='p090'?'镜子前 · 第一句':'琴边 · 词页上两个名字'};
        const title=id==='p090'?'要我听听你的开头吗？':'你在给谁分词？';
        options.push(opt(title,()=>ask({...detail,text:first.text,options:[
          ...first.choices.map(([label,line],i)=>opt(label,()=>{
            if(!CampPrestage.answer(P.s,id,i))return talk(id);
            chatMore.more(id,detail,{text:line,again});
          })),back(()=>talk(id),'接着说排练')]})));
      }
      const note=CampPrestage.aside(P.s,id);
      const who=P.s.league.people[id];
      if(note)options.push(opt(note[0],()=>chatMore.more(id,{speaker:who.name,number:who.no},{text:note[1],again})));
      options.push(chatMore.offer(id,again));
    }
    function firstTalk(id){
      const s=P.s,d=S.day(s),copy=S.meeting(s,id);
      if(!copy||s.idx!==0||!S.available(s,id))return false;
      if(d===1?S.hasLead(s):(d!==3||id!=='chen'||s.today.camera||s.today.chen))return false;
      const duo=S.describe(s,id),solo=S.describe(s,copy.solo,id),who=s.league.people[id];
      dir.visit(id);
      const options=[opt(copy.together,()=>task(id,id),S.hint(s,duo),!duo.go),
        opt(copy.alone,()=>task(copy.solo,id),S.hint(s,solo),!solo.go)];
      if(id==='chen'&&E.offer(s))options.push(opt('镜头包还要帮你取吗？',errandOffer,'可选 · 送到后 +¥'+E.pay));
      if(!duo.go&&!solo.go&&S.describe(s,'breather')?.go)
        options.push(opt('先原地歇脚',()=>task('breather'),S.hint(s,S.describe(s,'breather'))));
      addAside(id,options);
      options.push(back(()=>field(),'我再想想'));
      ask({speaker:who.name,number:who.no,heart:s.bond[id],tag:d===1?'初舞台 · 第一次试排':'初舞台 · 镜头测试',
        text:d===3&&id==='chen'&&E.state(s)==='missed'&&copy!==L.retake?L.errand.later:copy.ask,footer:T.stamp(s.clock.minute)+'　·　体力 '+s.energy,options});
      return true;
    }
    function talk(id){
      if(firstTalk(id))return;
      const s=P.s,cand=S.candidates(s).find(q=>q.id===id),who=s.league.people[id];
      const a=S.describe(s,id),send=cand?.incoming&&cand.can,joined=s.unit.includes(id);
      const ln=L.practice(id,s.bond[id],s.idx);
      if(!P.talk||P.talk.id!==id)dir.visit(id);
      const debut=id==='p090'?'我叫罗沫。以前站后排，今天想试试转到前面来唱。你跟我换个位置？':
        id==='p001'?'周岚。你刚才唱的那句，我能接下半句吗？这支笔给你，你来分。':'';
      const fresh=debut&&!s.bond[id]&&s.preTalk?.[id]==null&&s.tableTalk?.[id]==null&&!s.chats?.[id]?.length;
      const line=send?cand.tip:fresh?debut:ln.say;
      const training=opt(a.title,()=>task(id),S.hint(s,a),!a.go);
      const invite=cand?.can&&opt(send?'好，咱们一队':'邀她一起上台',()=>recruit(id),send?'接受组队邀请':cand.reason);
      let opts=send?[invite,training]:[training,invite];
      if(id==='chen'&&E.offer(s))opts.push(opt('镜头包还要帮你取吗？',errandOffer,'可选 · 送到后 +¥'+E.pay));
      if(s.idx===1&&joined)opts.push(opt('商量换队',()=>ask({speaker:who.name,number:who.no,heart:s.bond[id],text:'咱们分开试试？',options:[
        opt('各自重新组队',()=>{S.leave(s,id);field()}),back(()=>talk(id),'继续同队')]})));
      if(s.idx===1&&!joined&&s.unit.length===2)opts.push(opt('调整我的队伍',team));
      if(s.idx>=2&&s.idx<4&&s.bond[id])opts.push(opt(joined?'这次各自准备':'约她同台',()=>{S.partner(s,id);field();ui.note(joined?'这次各自准备':'搭档　'+who.name)}));
      if(CampMarket.hasGift(s)&&s.bond[id]<5)opts.push(opt('送她护嗓糖',()=>gift(id,true),'背包 −1　♥ +1'));
      else if(s.idx>=2&&s.bond[id]<5&&s.money>=18&&!s.today.gift)opts.push(opt('送她护嗓糖',()=>gift(id),'¥ 18　♥ +1'));
      addAside(id,opts);
      opts.push(back(()=>field()));
      ask({speaker:who.name,number:who.no,heart:s.bond[id],tag:send?'邀请你组队':joined?'队友':'',text:line,options:opts});
    }
    function team(){
      const s=P.s;
      if(s.idx<1)return;
      const cand=S.candidates(s);
      const items=S.cast(s).map(id=>{
        const q=cand.find(v=>v.id===id),same=s.unit.includes(id);
        const status=q?.incoming&&q.can?'邀请你':same?'':q?.reason||'';
        const row=opt(S.names(s,id)+'　♥ '+s.bond[id]+(same?'　·　同队':''),()=>toPartner(id),
          [roomName(id),S.guest[id].type,status].filter(Boolean).join(' · '));
        row.cover=CampClassmates.avatar(CampClassmates.byId[id]);
        return row;
      });
      ask({style:'panel crewPanel',tag:S.ep(s).title,title:s.idx===1?['两个空位，留给谁？','最后一个位置，留给谁？','我们三个，一起上台'][s.unit.length]:'找人合练',text:s.unit.length?'同队　'+s.unit.map(k=>S.names(s,k)).join(' · '):'点名字，走过去找她。',
        caption:s.idx===1?'一起练过、能互补的人更愿意组队。录制前一人一票选 C 位。':'一起练能认识新朋友，熟了就可以约她同台。',options:[...items,back(()=>field(),'返回岛上')]});
    }
    function atCounter(){
      const q=P.room==='meal'&&get('food');
      return !!q&&gap(P.ctrl.p,q)<=q.range;
    }
    function suggestion(task){
      return CampGuidance.alternative(P.s,task,{room:P.room,spots,position:P.ctrl.p,target:P.target});
    }
    function goals(key){
      const task=S.mission(P.s);
      if(key){
        // Never redirect a tap to a different person if the player moved.
        const extra=suggestion(task);
        if(extra?.key!==key){ui.update(true);return}
        if(extra.person)return toSpot(extra.spot,false,'chat');
        return go(extra.spot);
      }
      if(task.spot==='meal'&&atCounter())return camp.meals();
      if(task.kind==='team')return team();
      if(task.kind==='song')return music.open();
      if(task.kind==='wrap')return P.advance();
      if(task.kind==='breathe')return breather();
      go(task.spot,task.person);
    }
    function gift(id,fromBag=false){
      const s=P.s,ok=S.gift(s,id,fromBag);
      field();
      if(ok){audio.cue('friend');ui.note(S.names(s,id)+' 接过了护嗓糖　<em>♥ +1</em>')}
    }
    function giftRoute(){
      const s=P.s;
      if(!CampMarket.hasGift(s))return;
      const options=S.cast(s).map(id=>opt(S.names(s,id)+'　♥ '+s.bond[id],()=>toPartner(id),
        s.bond[id]>=5?'已经非常熟悉':roomName(id),s.bond[id]>=5));
      ask({style:'panel crewPanel',tag:'护嗓糖　× '+s.pack.lots[2].length,title:'把糖留给谁？',text:'走过去，当面送给她。',
        options:[...options,back(()=>field(),'先收起来')]});
    }
    function shop(){
      const s=P.s;if(s.idx<2)return;
      const gear=s.wardrobe?(s.equipped?'换回班服':'穿深色外套'):'深色训练外套';
      const buy=()=>{if(S.outfit(s)){Venues.color(W.actor.mesh,s.grade,s.equipped,s.look);audio.cue('zip');field();ui.note(s.equipped?'换上了深色训练外套':'换回了班服')}};
      const can=s.money>=18&&!s.today.gift&&S.cast(s).some(k=>s.bond[k]<5);
      ask({style:'panel',tag:'生活费　¥ '+s.money,title:'岛上小卖部',text:'下一次公演，穿什么上台？',options:[
        opt(gear,buy,s.wardrobe?'已经买过了':'¥ 36　镜头感 +2',!s.wardrobe&&s.money<36),
        opt('买护嗓糖送人',()=>ask({tag:'¥ 18　♥ +1',text:'把这包糖送给谁？',options:[...S.cast(s).filter(k=>s.bond[k]<5).map(k=>opt(S.names(s,k)+'　♥ '+s.bond[k],()=>gift(k))),back(shop,'再看看')]}),s.today.gift?'今天已经送过了':'¥ 18　好感 +1',!can),back(()=>field(),'先不买')]});
    }
    function incident(){
      const s=P.s,v=L.events[s.activeEvent];
      if(!v)return;
      ask({style:'panel',tag:v.where,title:v.title,text:v.body,options:v.choices.map((c,i)=>opt(c.label,()=>{
        const r=S.resolve(s,i);P.save();
        if(s.phase==='end'){P.phase();return}
        ask({tag:v.where,text:r.result,options:[opt('继续',()=>s.activeEvent?incident():field())]});
      },c.tip))});
    }
    // Hungry trainees see the menu at the counter. A delivery or an explicit
    // trip from the backpack still opens the shop, even on an empty stomach.
    function wantsMenu(q){
      return q.id==='food'&&(!q.store||pending==='meal'||(
        pending!=='market'&&!P.s.today.food&&!(P.s.pack.crate===1&&CampMarket.destination(P.s)==='food')
      ));
    }
    function act(q,menu=q&&wantsMenu(q)){
      if(!q||P.s.clock.minute>=T.END)return;
      if(q.exit){leave();return}
      if(q.id==='rules'){rules();return}
      if(q.id==='cart'){camp.snacks();return}
      if(waiting()&&P.room==='studio'&&!q.exit){
        if(!inReach(get('coach')))toSpot('coach',true);
        else welcome('teacher');
        return;
      }
      if(waiting()&&q.peer&&S.friends.includes(q.id)&&!(q.id==='chen'&&E.atDesk(P.s))){go('dance','dance');return}
      if(q.guest||q.id==='markSteps'){CampDining.visit(P,q,controls);return}
      if(q.door){if(q.club)camp.door(q.id,pending);else enter(q.id);return}
      if(q.id==='pickup'){pickUp();return}
      if(q.id==='closet'){shop();return}
      if(q.id==='note'){camp.board();return}
      if(q.id==='radio'){camp.radio();return}
      if(q.seat){task('bench','',q.seat);return}
      if(menu){camp.meals();return}
      if(q.store){P.satchel.open();return}
      if(q.id==='host'){camp.host();return}
      if(CampSongs.lesson(q.id)&&!P.s.idx){
        if(gap(P.ctrl.p,q)>.32){cancel();pending='lesson';if(move(q,q.id,CampTheme.active(P.s)?'找方老师':'自己排练'))return;pending=null}
        music.station(q.id);return
      }
      if(q.peer){
        if(!inReach(q)){toSpot(q.id,true,pending);return}
        if(q.id==='coach'){consult();return}
        if(q.story){chat(q);return}
        if(q.visitor){camp[q.visitor](q.id);return}
        if(q.id==='chen'){
          if(pending==='chat'&&P.room==='island'&&E.atDesk(P.s)){
            dir.visit('chen');
            chatMore.more('chen',{speaker:'林乃文',number:P.s.league.people.chen.no},
              {text:('哎，'+Tide.byRole.lin.name+'！我看过你直播。要拍直拍就喊我啊，我带了三台相机，闲着也是闲着。'),revisit:true,
                again:['你在这儿等什么呢？',errandOffer]});
            return;
          }
          if(P.room==='island'||pending==='errand'){errandOffer();return}
          if(E.state(P.s)==='carry'){deliverBag();return}
        }
        talk(q.id);return;
      }
      task(q.id);
    }
    function breather(){
      const a=S.describe(P.s,'breather');
      if(!a.go){ui.note(a.why);return}
      task('breather');
    }
    function task(id,mentor='',seat=null){
      const s=P.s,a=S.describe(s,id,mentor);
      if(!a?.go){if(P.mode==='dialog')field();ui.note(a?.why==='体力不足'?'还差 '+(a.cost-s.energy)+' 体力，可以补水或回寝室':a?.why||'这里暂时不能用');return}
      if(!s.idx&&!CampSongs.current(s)&&(CampSongs.lesson(id)||a.joint)){
        music.choose(()=>task(id,mentor,seat),false,id);return;
      }
      if(s.activeEvent||S.startEvent(s,id)){incident();return}
      if(a.practice?.direct)dir.dismiss();
      cancel();P.talk=null;P.ctrl.park=false;W.show=true;W.closeup=false;
      const clip=CampAudio.training(s,a),selected=clip?.id??null;
      const bpm=clip?.bpm??100;
      const recording={...a,mentor,seat,sec:clip?.duration??a.sec,bpm,time:0,show:1,division:0,beat:-1,choice:selected,clip};
      P.daylight.prepare(a.to);
      P.transition(()=>{
        P.mode='act';P.act=recording;ui.toggle('act');
        if(clip)audio.track(selected,.18,clip.offset,false);
        if(id==='zhou')audio.cue('tap',.6);
        dir.introAct(recording);
        html('sub',`<time class="jumpTime">${T.stamp(a.from)}　→　${T.stamp(a.to)}</time><small>${a.joint?'和'+S.names(s,id)+' · ':''}${a.title}${clip?'　·　片段 '+clip.number+' / '+clip.count:''}</small><span></span><div class="bar"><i></i></div><button data-click="skip">跳过　<kbd>F</kbd></button>`);
        if(clip&&(a.practice||a.joint||a.type==='sing'||a.type==='dance'||id==='camera')){
          CampBeat.create(P,$('sub'),clip.song,recording,clip.offset);
        }
      },'',.17,.29);
    }
    function complete(skipped=false){
      if(P.mode!=='act'||P.trans)return;
      const a=P.act,s=P.s;
      if(a.portrait){
        P.transition(()=>{
          dir.endAct(a);P.act=null;P.mode='field';field();
          ui.note('林乃文　“'+L.errand.shot+'”<br><em>'+a.portrait+'</em>',4.1);
        },'',.16,.27);
        return;
      }
      const take=P.rhythm?.close();
      const r=S.complete(s,a.id,a.mentor,skipped?null:take);
      if(!r){field();return}
      CampAudio.remember(s,a.clip);
      if(a.clip)audio.track(null);
      const inc=Object.entries(a.plus).filter(([k,v])=>v>0).map(([k,v])=>(k==='bond'?S.names(s,a.id)+' ♥':k==='story'?'灵感':S.labels[k])+' +'+v);
      if(a.pay)inc.push('到账 +¥'+a.pay+'　还剩 ¥'+s.money);
      if(a.practice){
        const q=a.practice,n=q.delta[q.i]+r.beatGain;
        if(n)inc.push(q.part+' '+q.value+'% → '+(q.value+n)+'%'+(r.beatGain?'（含合拍 +'+r.beatGain+'）':''));
      }else if(r.extra)inc.push('合拍 · '+r.extra);
      if(a.price)inc.push('−¥'+a.price+'　还剩 ¥'+s.money);
      const text=inc.join('　');
      const partner=a.joint?S.candidates(s).find(v=>v.id===a.id):null;
      P.save();
      P.transition(async()=>{
        await P.daylight.sync(s.clock.minute);
        dir.endAct(a);P.act=null;P.mode='field';P.talk=null;
        if(a.choice!=null)audio.track('home',.238,0,true);
        field();audio.cue(a.joint?'friend':'plus');
        if(a.joint&&partner?.can&&s.clock.minute<T.END){
          dir.visit(a.id);
          ask({speaker:S.names(s,a.id),number:s.league.people[a.id].no,heart:s.bond[a.id],
            text:partner.incoming?(a.id==='tang'?L.firstMeet.tang.invite:partner.tip):r.remark,footer:text,
            options:[opt(partner.incoming?'好，咱们一队':'邀请她组队',()=>recruit(a.id)),back(()=>field(),'再想想')]});
        }else{
          const label=a.type==='eat'?'今天吃过正餐了　健康 '+s.health:a.id==='voice'?'台呼录好了，晚饭后播':a.id==='host'?'唱完了，场务把钱转了过来':a.id==='bed'?'歇够了，精神好多了':r.remark||a.title;
          const reminder=a.from<T.END-30&&a.to>=T.END-30&&a.to<T.END?'　·　22:00 查寝':'';
          ui.note(label+(text?'<br><em>'+text+'</em>':'')+'<small>'+T.stamp(a.from)+' → '+T.stamp(a.to)+(a.cost?'　体力 −'+a.cost:'')+reminder+'</small>',a.mentor?4.0:a.joint?3.26:2.95);
        }
      },'',.154,.293);
    }
    function doing(dt){
      const a=P.act;if(!a)return;
      a.time=Math.min(a.sec,P.rhythm?P.rhythm.step(dt):a.time+dt);const t=a.time;
      if(a.clip)audio.ramp(.55*Math.min(1,.32+t/.12,(a.sec-t)/.27));
      dir.action(a,t);
      $('sub').querySelector('.bar i').style.width=(100*t/a.sec).toFixed(2)+'%';
      const span=$('sub').querySelector('span');
      const beat=t*a.bpm/60;
      const n=Math.floor(beat);
      if(a.beat!==n){
        a.beat=n;
        if(a.id==='zhou'&&!P.rhythm)audio.cue('tap',.59);
        if(a.type==='dance')audio.cue('wood',(n%2?.57:.97)*(P.rhythm?.53:1));
        if(a.portrait&&n===5)audio.cue('snap');
        const lessonCue=a.mentor==='coach'?music.cue(a.id):CampTheme.active(P.s)&&a.id==='ending'?CampThemeLines.days[P.s.date].combo:'';
        const line=a.type==='eat'?L.table(P.s,S.day(P.s),a.id):lessonCue||(a.portrait?L.errand.cues[n<3?0:n<5?1:2]:C.facilities[a.id]?.line|| (a.practice?.direct?CampSongs.current(P.s).cues[a.practice.i]:a.id==='voice'?'晚风吹到哪儿，歌就唱到哪儿。':L.rehearsal(a.id,n,P.s.idx)));
        if(span.textContent!==line)span.textContent=line;
      }
      if(t>=a.sec&&!P.trans)complete();
    }
    function walk(dt,elapsed=dt){
      const c=P.ctrl,prev={...c.p};
      if(P.s.clock.minute>=T.END){
        if(!curfewAt){cancel();CampTouch.reset();curfewAt=P.time+1.95;ui.note('22:00　值班老师来查寝了，回 603！',2.12)}
        if(P.time>=curfewAt)P.returnHome();
        return [0,1];
      }
      curfewAt=0;
      c.tired=P.s.energy<=0;
      const stride=c.walk,args=c.update(dt),s=P.s,indoors=P.room!=='island';
      if(P.cast.visible.length){
        for(const a of P.cast.visible){
          const q=a.home,d=gap(c.p,q);
          if(d<.548){
            const dx=(c.p.x-q.x)/(d||1),dy=(c.p.y-q.y)/(d||1),x=q.x+dx*.549,y=q.y+dy*.549;
            if((indoors?V.room.paths:P.paths).open(x,y)){c.p.x=x;c.p.y=y;W.position(x,y,c.p.z,pi-c.face);c.camera(.013)}
            if(c.route.length&&gap(c.dest,q)<.59)cancel();
          }
        }
      }
      if(!P.trans){
        const minute=s.clock.minute,energy=s.energy;
        const meters=Math.min(W.travel.meter,gap(c.p,prev));
        if(indoors&&meters+.00001<W.travel.meter){
          c.motion=meters/Math.max(.0001,dt);
          c.steps-=W.travel.meter-meters;
          args[0]=c.walk=stride+(Math.min(1,c.motion*1.64)-stride)*(1-Math.exp(-18*dt));
          args[1]=Math.max(.66,c.motion/1.10625);
        }
        W.travel.meter=meters;W.travel.x=c.p.x;W.travel.y=c.p.y;
        T.walk(s,meters,elapsed,c.sprinting);
        if(s.clock.minute!==minute){
          const now=s.clock.minute;
          if(T.period(minute)[1]!==T.period(now)[1])P.daylight.sync(now).catch(P.fail);
          if(T.period(now)[1]!==T.period(now+3)[1])P.daylight.prepare(now+3);
          if(now<T.END&&now>=T.END-30&&minute<T.END-30)ui.note('值班老师提醒　22:00 熄灯查寝，别走远了。',4);
        }
        if(T.collapsed(s)){P.returnHome();return [0,1]}
        if(s.clock.minute>=T.END){cancel();P.save();return [0,1]}
        if(energy>0&&!s.energy){
          // A long tap-to-walk route should never decide to push through zero.
          cancel();CampTouch.reset();P.save();ui.update(true);
          ui.note('体力耗尽，硬撑到累倒会<em>提前收工</em>',3.2);
          return [0,1];
        }
      }
      if(P.time>P.guard&&!P.trans){
        if(indoors){
          const doorway=P.room!=='meal'||Math.abs(c.p.x)<1.04;
          if(doorway&&c.p.y<(P.room==='studio'?-4.548:P.room==='dorm'?-3.546:-3.79)&&(c.p.y<prev.y||arrived)){leave();return args}
        }else{
          for(const k of ['dorm','vocal','dance','meal','gym','lounge']){
            const q=get(k);if(!q)continue;
            const entering=(!P.target||P.target===k)&&(q.club||c.p.y<3.42)&&c.p.y>(q.club?30.7:2.23)&&(!q.club||prev.y<=30.7)&&c.p.y>prev.y+.0001&&Math.abs(c.p.x-q.x)<1.16;
            if(entering){act(q);return args}
          }
        }
        if(arrived){const q=get(arrived);arrived=null;P.target='';P.travelTitle='';if(q){if(q.act&&pending!=='lesson'){nearest=null;lastFrame=-1}else act(q);return args}}
      }
      dir.relax(dt);return args;
    }
    function hud(){
      ui.update();if(P.s.clock.minute>=T.END){ui.prompt('');return}
      const q=find();
      if(q!==nearest||P.time-lastFrame>.48){
        nearest=q;lastFrame=P.time;
        if(q&&!P.target){
          const a=S.describe(P.s,q.activity||q.id);
          const name=q.id==='chen'&&P.room==='island'?'问林乃文什么事':q.id==='chen'&&E.state(P.s)==='carry'?'交还镜头包':q.peer?'找'+q.title+'说话':q.door?'进入'+q.title:q.exit?'出门':a?.title||q.title;
          if(q.guest)ui.prompt('和'+q.title+'拼桌','聊两句 · 不用点餐');
          else if(q.club)ui.prompt(name,'18:00 开门　22:00 熄灯');
          else if(q.id==='note')ui.prompt(q.title,'看日程、接工作　不花时间');
          else if(q.id==='radio')ui.prompt(q.title,CampTheme.canAudition(P.s)?'主题曲片头试音':'录台呼 · 试唱');
          else if(!P.s.idx&&CampSongs.lesson(q.id))ui.prompt(CampTheme.active(P.s)?'上课或排歌':'自己排练',CampTheme.active(P.s)?S.describe(P.s,q.id,'coach').title+' · 唱跳自练':CampSongs.current(P.s)?'主歌 · 副歌 · 收尾':'选一首初舞台的歌');
          else if(wantsMenu(q))ui.prompt(a.go?'看看菜单':'学员食堂',a.why||S.menuPrices);
          else if(q.id==='cart')ui.prompt('看看小吃摊',q.hint);
          else if(q.store){
            const help=q.id==='water'?(!P.s.idx?'买随身补给':P.s.pack.crate?'进货':'进货 · 接单'):
              (P.s.pack.crate===1&&q.id===CampMarket.destination(P.s)?'卸货领钱 · ':'')+'卖补给'+(q.id==='replay'&&CampMarket.allowed(P.s)?' · 21 点':'');
            ui.prompt(q.title,(a.go?a.title+(a.price?' ¥'+a.price:'')+'　':'')+help);
          }else ui.prompt(name,q.act&&a?S.hint(P.s,a):'');
        }else ui.prompt('');
      }
      const goal=ui.objective;
      const key=P.target||(goal?.kind==='find'?(P.room==='island'?outdoor[goal.spot]||goal.spot:P.room==='meal'&&goal.spot==='meal'?'food':goal.person||goal.spot):'');
      ui.signs(spots,nearest?.id,key);
    }
    function use(){
      const q=find();if(q){const menu=wantsMenu(q);cancel();act(q,menu);return}
      if(P.target){cancel();return}
      let best=null,dist=1e3;
      for(const item of spots){
        const d=gap(item,P.ctrl.p);if(item.hide||item.exit||d>=dist||d>4.92)continue;
        best=item;dist=d;
      }
      if(best)toSpot(best.id);else ui.note('点左上角的目标带路，靠近后再决定怎么练');
    }
    function marketHere(){
      const q=spots.find(b=>b.store&&gap(P.ctrl.p,b)<=b.range+.025);
      return q?.id||'';
    }
    return {field,scene,list,camp,music,hud,doing,complete,ask,incident,team,shop,giftRoute,marketHere,atCounter,suggestion,goals,go,use,cancel,toSpot,exit,walk,move,task,breather,welcome,rules,
      get spots(){return spots},get nearby(){return nearest},get state(){return {target:P.target,arrived,onExit}}};
  }
  return {create,opt,back};
})();
