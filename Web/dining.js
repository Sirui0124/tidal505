/* 学员食堂。桌椅、入座镜头和学员共用同一组米制坐标，进门才建模。 */
'use strict';
const CampDining=(()=>{
  const T=HH,pi=Math.PI,half=pi/2;
  const tableX=2.87,front=-.12,back=-2.44,seat=.78,top=.766;
  const jade=0xd9a5bd,ink=0x483749,oak=0xc29583,honey=0xe8b9cd,cream=0xf6f2f0,brass=0xbfc6d0;
  function furnish({group,cut,solid,box,soft,orb,rod,post,ring,shape,screen,image,text,metal,wood,led,random}){
    // The right-hand windows open onto the same sky, ocean and palms as the studio.
    cut('east');
    for(const s of [-1,1])box(ink,5.08,s*12.5,2,.16,16,4);
    box(jade,5.04,0,.315,.12,9,.63);
    box(oak,4.96,0,.66,.28,9,.068,wood);
    box(cream,5.04,0,3.65,.14,9,.7);
    for(let i=-3;i<=3;i++)box(ink,4.97,i*1.48,1.99,.126,.074,2.68,metal);
    for(const z of [.726,2.76,3.32])box(ink,4.97,0,z,.12,9,.06,metal);
    for(let i=0;i<5;i++)box(oak,4.86,0,3.34-i*.081,.17,9,.041,wood);
    cut('top');
    box(0xffebc9,0,0,4.04,10,9.01,.14);
    for(let i=-4;i<=4;i++)box(oak,0,i,3.87,10,.096,.208,wood);
    for(const x of [-1.38,1.38]){
      box(ink,x,0,3.767,.1,9,.076,metal);
      for(const y of [-3,-1,1,3])box(0xffe6b0,x,y,3.721,.05,1.8,.018,led);
    }
    cut('south');
    box(cream,0,-4.57,2,10,.14,4);
    for(const s of [-1,1]){
      box(jade,s*.535,-4.442,1.28,1.055,.085,2.56);
      box(0x23494d,s*.535,-4.386,1.47,.898,.036,1.96,metal);
      box(oak,s*3.04,-4.46,.52,3.888,.091,1.04,wood);
      box(jade,s*3.04,-4.46,1.1,3.93,.114,.09);
      rod(brass,.024,s*.127,-4.276,.79,s*.127,-4.276,1.51);
      for(const h of [.84,1.46])rod(brass,.021,s*.127,-4.276,h,s*.127,-4.393,h);
    }
    screen(image(512,104,(a,w,h)=>{
      a.fillStyle='#126254';a.fillRect(0,0,w,h);
      text(a,'出 口   EXIT',256,57,70,'#fff8db',430);
    }),0,-4.42,2.82,1.26,.258,pi);
    cut('west');
    box(cream,-5.06,0,2,.12,20,4);
    for(let i=0;i<64;i++)box(i%3?oak:0xaa6c45,-4.974,i*.14-4.41,.536,.072,.136,1.07,wood);
    box(jade,-4.951,0,1.08,.114,9,.08);
    // A single painted panorama, seen along the aisle when leaving the counter.
    box(oak,-4.954,-1.05,2.2,.094,5.13,1.63,wood);
    screen(image(1536,460,(a,w,h)=>{
      a.fillStyle='#ffe1a3';a.fillRect(0,0,w,h);
      a.fillStyle='#f98048';a.beginPath();a.arc(1050,187,139,0,pi*2);a.fill();
      for(const [i,color] of ['#61baa9','#278887','#ffdf9c','#16595a'].entries()){
        a.fillStyle=color;a.beginPath();a.moveTo(0,h);
        for(let x=0;x<=w;x+=4)a.lineTo(x,210+i*58+Math.sin(x/141+i*.9)*43+Math.cos(x/75-i)*10);
        a.lineTo(w,h);a.fill();
      }
      text(a,'潮 汐 岛',300,100,86,'#16595a',489);
      text(a,'T I D E   /   5 0 5',290,169,28,'#16595a',390);
    }),-4.901,-1.05,2.2,4.98,1.49,half);

    cut('north');
    box(0xf9e5c3,-5,4.58,2,20,.16,4);
    box(0xe4d7dd,0,4.484,1.67,9.98,.038,2.12);
    for(let i=-23;i<=23;i++)box(0xf6f2f0,i*.216,4.46,1.67,.008,.014,2.12);
    for(let j=0;j<=9;j++)box(0xf6f2f0,0,4.46,.75+j*.216,10,.014,.008);
    box(ink,0,4.28,.513,9.9,.43,1.026);
    box(cream,0,4.248,1.042,9.93,.49,.075);
    for(const z of [1.51,1.97]){
      for(const x of [-2.67,2.67]){
        box(oak,x,4.254,z,2.48,.39,.054,wood);
        for(let i=-2;i<=2;i++){
          const u=x+.403*i;
          for(let k=0;k<4+(i&1);k++){
            post(cream,u,4.227,z+.058+k*.035,.128,.057,0);
            post(jade,u,4.227,z+.073+k*.035,.129,.008,0);
          }
        }
      }
    }
    for(let i=0;i<76;i++)box(i%2?oak:0xca915d,(i-37.5)*.132,3.51,3.25,.126,1.982,1.5,wood);
    box(ink,0,2.507,2.783,9.99,.149,.792);
    for(const z of [2.381,3.189]){
      box(oak,0,2.414,z,9.99,.134,.07,wood);
      box(0xffecf2,0,2.389,z-.044,9.96,.026,.022,led);
    }
    // A back-lit sign, priced directly from the gameplay definitions.
    const sign=image(2048,166,(a,w,h)=>{
      a.fillStyle='#473347';a.fillRect(0,0,w,h);
      for(const [i,key] of ['food','chicken','beef'].entries()){
        const dish=IslandSeason.acts[key],x=120+i*672;
        a.fillStyle='#e8b9cd';a.beginPath();a.arc(x,83,45,0,pi*2);a.fill();
        text(a,'0'+(i+1),x,87,44,'#382a3a',72);
        text(a,dish.title,x+223,85,49,'#fff9f9',289);
        text(a,dish.price?'¥ '+dish.price:'免费',x+458,86,43,'#f9cfdf',124);
        if(i<2){a.fillStyle='#bfc6d0';a.fillRect(x+558,40,3,86)}
      }
    });
    screen(sign,0,2.423,2.783,9.42,.755,0,half,.95);
    for(const s of [-1,1]){
      box(ink,4.437*s,3.423,1.21,1.126,2.014,2.42);
      for(let i=-4;i<=4;i++)box(oak,4.437*s+.119*i,2.389,1.21,.093,.075,2.42,wood);
    }
    cut('');
    const counter=CampProps.buffet();
    counter.position.set(0,2.76,.98);counter.receiveShadow=true;group.add(counter);
    solid(0,3.368,10,2.264,'stand');
    // Chopsticks to the left and right of the register.
    for(const x of [-1.58,1.6]){
      post(jade,x,2.43,1.56,.07,.26,0);
      for(let i=0;i<19;i++){
        const dx=random()*.083-.041,dy=random()*.062-.031;
        rod(honey,.0046,x+dx,2.43+dy,1.596,x+dx*1.26,2.43+dy*1.26,1.76+random()*.03,0);
      }
    }

    // 入口左手撤去一张双人桌，练习区不占正对窗口的过道。
    function chair(x,y,s){
      for(const u of [-1,1])for(const v of [-1,1]){
        rod(ink,.018,x+u*.204,y+v*.21,.015,x+u*.158,y+v*.161,.421);
      }
      soft(oak,x,y,.416,.455,.517,.052,.022,wood);
      soft(jade,x,y,.456,.436,.493,.041,.02);
      for(const k of [-1,1])rod(ink,.016,x+s*.197,y+k*.204,.4,x+s*.254,y+k*.204,.864);
      soft(oak,x+s*.249,y,.825,.061,.518,.224,.028,wood);
      soft(0xe8b9cd,x+s*.212,y,.822,.034,.48,.186,.016);
    }
    function tray(x,y,s){
      soft(ink,x,y,.781,.359,.496,.027,.012);
      for(const d of [-1,1]){
        const v=y+d*.105;
        post(cream,x,v,.824,.089,.057,0);
        orb(d>0?cream:0xe07b36,x,v,.857,.16,.16,.048);
        if(d<0)for(let i=0;i<6;i++)orb(0x649238,x+Math.sin(i)*.042,v+Math.cos(i)*.042,.876,.033,.033,.019);
      }
      for(const u of [.131,.144])rod(honey,.0043,x+s*u,y-.126,.803,x+s*u,y+.126,.803,0);
    }
    const leaf=new T.SphereGeometry(.5,9,7),shade=new T.CylinderGeometry(.081,.279,.198,28);
    const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),half);
    for(const side of [-1,1])for(const y of [front,back]){
      if(side<0&&y===back){
        for(const u of [-.93,.93])for(const v of [-.76,.76]){
          box(jade,-tableX+u,back+v,.005,.043,.31,.006);
          box(jade,-tableX+u*.856,back+v*1.176,.005,.31,.043,.006);
        }
        for(const w of [-1,1])box(brass,-tableX+w*.22,back,.006,.08,.29,.006);
        continue;
      }
      const x=side*tableX;
      solid(x,y,2.12,1.32,'chair');
      soft(oak,x,y,top-.056,.937,1.32,.073,.028,wood);
      soft(honey,x,y,top-.017,.957,1.34,.034,.016,wood);
      for(const k of [-1,1]){
        post(ink,x,y+k*.423,.364,.049,.69);
        box(ink,x,y+k*.423,.052,.658,.076,.078,metal);
        chair(x+seat*k,y,k);
      }
      if(y===front){
        tray(x+.224*side,y,side);
        if(side<0)tray(x+.224,y,1);
      }
      // One napkin caddy and a pair of condiment bottles per table.
      soft(cream,x,y+.499,.851,.226,.145,.17,.016);
      box(ink,x,y+.499,.936,.152,.024,.004);
      box(0xfffcf2,x,y+.499,.962,.125,.009,.062);
      for(const k of [-1,1]){
        const u=x+k*.176;
        post(k<0?0x913021:0x683519,u,y+.5,.826,.036,.12,0);
        post(jade,u,y+.5,.904,.025,.036,0);
      }
      cut('top');
      post(ink,x,y,3.48,.009,.97);post(brass,x,y,3.119,.049,.143);
      shape(shade,jade,x,y,2.964,1,1,1,metal,turn);
      ring(brass,x,y,2.866,.278,.008,true,metal);
      post(0xffdb98,x,y,2.862,.264,.012,led);
      orb(0xffe4a4,x,y,2.85,.152,.152,.101,led);
      cut('');
    }
    // A low planter softens the ends of the serving line.
    for(const s of [-1,1]){
      const x=4.387*s,y=1.936;
      solid(x,y,.564,.613,'stand');
      post(0xd57c50,x,y,.248,.262,.49,0);
      post(0xe59569,x,y,.471,.278,.075,0);
      post(0x573921,x,y,.513,.24,.016,0);
      for(let i=0;i<13;i++){
        const a=i*2.4,dx=Math.sin(a),dy=Math.cos(a),z=.78+random()*.531;
        const span=.21+random()*.16,tint=[0x417e57,0x75a25b,0x2b7154][i%3];
        rod(tint,.008,x+.07*dx,y+.07*dy,.51,x+span*dx,y+span*dy,z,0);
        const tip=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(dx,dy,.35+random()*1.61).normalize());
        shape(leaf,tint,x+span*dx,y+span*dy,z,.149,.067,.55,0,tip);
      }
    }
  }

  // 原先靠窗的留座不变，门边再留一桌。过道内不加碰撞。
  function populate(P){
    const s=P.s,{seats,window:visitor}=CampClassmates.seating(s);
    const add=(id,x,y,yaw,i)=>{
      const details=s.league.people[id];
      const peer=P.cast.add(P.V.scene,id,details,i);
      peer.home={x,y,yaw,z:0};peer.place(x,y,yaw);
      peer.uniform(s.idx>1?details?.grade:'');
    };
    add('cook',.28,3.54,pi+.14,0);
    for(const [i,id] of seats.entries()){
      const x=i===0?tableX+seat:i===1?-tableX-seat:-tableX+seat;
      add(id,x,front,i===1?half:-half,i+1);
    }
    if(visitor)add(visitor,tableX+seat,back,-half,Number(s.league.people[visitor].no)%4);
  }
  function spots(P){
    const list=[{id:'markSteps',title:'练两拍',x:-tableX,y:back,z:.62,range:1,px:-2.62,far:6}];
    for(const a of P.cast.visible){
      if(a.home.x<tableX||!CampClassmates.byId[a.id])continue;
      const near=a.home.y===back;
      list.push({id:near?'windowChat':'lunchChat',title:a.profile.name,x:1.22,y:a.home.y,
        z:1.64,range:.92,px:near?2.8:3.55,far:near?6:2.42,guest:a.id,visitor:'lunch',hint:'拼桌聊聊'});
    }
    return list;
  }
  function visit(P,q,{ask,field,opt,back,chatMore}){
    const leave=()=>field();
    if(q.guest){
      const person=CampClassmates.prompt(P.s,q.guest);
      if(!person)return;
      P.talk={id:q.guest,dining:true,y:q.y,base:P.time};
      const who={speaker:person.name,number:person.no,tag:'食堂 · 靠窗拼桌'};
      const tip=CampSongTalk.tip(P.s,q.guest);
      if(!person.choices.length)return chatMore.more(q.guest,who,{text:person.ask,caption:q.guest==='p071'?'':tip,revisit:true});
      const options=person.choices.map(([title,line],i)=>opt(title,()=>{
        if(!CampClassmates.reply(P.s,q.guest,i))return leave();
        chatMore.more(q.guest,who,{text:line,caption:q.guest==='p071'&&tip?'选曲笔记 · 收尾怎么进正片':tip});
      }));
      ask({...who,text:person.ask,options:[...options,back(leave,'回头聊')]});
      return;
    }
    const practice=move=>{
      P.talk={id:'markSteps',dining:true,move,base:P.time};
      const heading=move===1?'肩膀放松，跟着拍子换重心。脚步轻一点。':move===2?'最后两拍，先转肩，再抬眼看向镜头。':'这里刚好够站一个人。趁等饭，练两拍？';
      ask({speaker:(''+Tide.byRole.lin.name+''),number:'047',tag:'食堂 · 壁画旁',text:heading,
        options:[opt(move===1?'再练一次换重心':'原地换重心',()=>practice(1)),
          opt(move===2?'再练一次定点':'回头定点',()=>practice(2)),back(leave,'回到过道')]});
    };
    practice(0);
  }
  function closeup(P,q){
    const {W,play}=P,t=P.time-q.base;
    if(q.id==='markSteps'){
      const u=Math.min(1,t/3.2),b=4*u;
      W.position(-tableX,back,0,q.move===2?1.94-.66*CampMotion.ease((t-.3)/1.3):1.28);
      if(q.move===1)play.pose('dance',b,.64*Math.sin(pi*u));
      else if(q.move===2){
        const turn=CampMotion.ease((u-.23)/.32);
        play.pose('count',b,.53*Math.sin(pi*u),-.53+.69*turn,.21-.28*turn);
      }else play.pose('stand',t,.78);
      W.shot([.79,-3.58,1.53],[-tableX,back+.14,.86],Math.min(33,36*3.82/(W.cam.aspect*2.52)));
    }else{
      W.position(tableX-seat,q.y,0,half);
      play.pose('sit',t+2,1,.05*Math.sin(t),.04*Math.sin(t*2));
      const side=q.y===back?1:-1;
      W.shot([tableX-.14,q.y+side*2.12,1.48],[tableX,q.y,1.026],33);
    }
  }
  function idle(P){
    for(const [i,a] of P.cast.visible.entries()){
      const t=P.time*.78+1.83*i;
      if(a.id==='cook'){
        const look=P.mode==='dialog'?0:.24*Math.sin(.94*t);
        a.play.pose('stand',t,.67,look,.071+.086*Math.sin(t*1.64));
      }else if(a.home.y===back||P.talk?.dining&&P.talk.id===a.id){
        if(a.play.key==='dine')a.play.clear();
        a.play.pose('sit',t+2,1,.12*Math.sin(t),.053*Math.sin(2*t));
      }else{
        const turn=i===1?.37*Math.sin(.7*t):.115*Math.sin(t);
        a.play.pose('dine',t+2,1,turn,.14+.104*Math.sin(t*1.57));
      }
    }
  }
  function counter(W){
    W.position(0,1.6,0,pi);W.show=true;
    W.shot([1.83,-.24,1.93],[-.06,2.57,1.221],32);
  }
  function spoon(){
    const {bar,add,mesh,sphere,q}=CampProps.batch();
    bar(cream,.006,-.011,-.035,.062,.074,-.207,.015);
    add(sphere,cream,.083,-.222,.011,.019,.032,.007,q.setFromAxisAngle(new T.Vector3(0,0,1),.45));
    const prop=mesh(.38,.04);prop.name='汤匙';return prop;
  }
  function sit(P,act){
    const plate=act.plate=CampProps.plate(act.id);
    plate.position.set(tableX-.222,front,top+.005);
    plate.rotation.z=-half;plate.castShadow=true;plate.receiveShadow=true;
    P.V.scene.add(plate);
    P.W.position(tableX-seat,front,0,half);
  }
  function shot(P,t){
    const {W}=P;
    P.play.pose('dine',t+2,1,.09*Math.sin(t*1.82),.23-.21*CampMotion.ease((t-1.6)/1.3));
    W.show=t>=1.8;
    if(!W.show){
      W.shot([tableX-.77,front+.106-.115*t,1.35],[tableX-.225,front,.741],39+t);
    }else{
      W.shot([tableX-.24+.125*(t-1.8),front-2.06,1.416],[tableX-.05,front,1.005],30);
    }
  }
  return {furnish,populate,idle,counter,spoon,sit,shot,visit,spots,closeup};
})();
