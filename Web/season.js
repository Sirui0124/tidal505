/* The walk, floor plan and animations sit outside this file. The field clock and route costs use the active day.
   Episode changes are always explicit.
   Voting and casting each have their own seeded random stream. */
'use strict';
const IslandSeason=(()=>{
  const R=typeof IslandRatings==='undefined'?require('./ratings.js'):IslandRatings;
  const L=typeof LinLines==='undefined'?require('./lines.js'):LinLines;
  const editions=[
    {title:'初舞台',days:[1,2,3],event:L.arrival.event,edit:5,feedback:6,cut:61,rank:0,goal:'让观众记住 047',post:'第 7 天 · 主题曲教学'},
    {title:'第一次公演',short:'一公',days:[16,19,21],event:23,rank:35,cut:61,goal:'争进前 61 名',post:'第 38 天 · 二公选方向'},
    {title:'第二次公演',short:'二公',days:[38,45,49],event:52,rank:57,cut:35,goal:'争进前 35 名',post:'第 60 天 · 原创公演'},
    {title:'第三次公演',short:'三公',days:[60,67,70],event:73,rank:79,cut:22,goal:'拿一张决赛入场券',post:'第 82 天 · 决赛个人秀'},
    {title:'成团之夜',short:'决赛',days:[82,85,88],event:90,rank:90,cut:11,goal:'拿下 11 个席位之一',post:''}
  ];
  const C=typeof CampProfiles==='undefined'?require('./profiles.js'):CampProfiles;
  const T=typeof CampTime==='undefined'?require('./timetable.js'):CampTime;
  const M=typeof CampMarket==='undefined'?require('./market.js'):CampMarket;
  const E=typeof CampErrand==='undefined'?require('./errand.js'):CampErrand;
  const Song=typeof CampSongs==='undefined'?require('./songs.js'):CampSongs;
  const H=typeof CampTheme==='undefined'?require('./theme.js'):CampTheme;
  const {friends,guest,maxEnergy}=C;
  const Roster=typeof CampRoster==='undefined'?require('./roster.js'):CampRoster;
  const legacyDebut={...editions[0],days:[1,3],event:6,edit:6};
  const legacyFirst={...editions[1],days:[9,16,20]};
  const jointCost=T.rules.jointCost,firstLength=Math.min(T.durations.tang,T.durations.xu);
  const labels={...C.skills,energy:'体力',health:'健康',money:'生活费',idea:'灵感'};
  // 常规单项训练第一次的增量从 +4 逐档减到 +1。指南沿用同一组分界。
  const growthSteps=[53,66,81];
  const acts={
    vocal:{spot:'vocal',title:'练副歌',cost:34,skill:'vocal',index:0,type:'sing',sec:7.4},
    dance:{spot:'dance',title:'踩准舞步',cost:37,skill:'dance',index:0,type:'dance',sec:7.75},
    camera:{spot:'camera',title:'练直拍',cost:30,skill:'camera',index:0,type:'look',sec:6.12},
    bed:{spot:'bed',title:'在床上歇一会儿',cost:0,once:1,type:'rest',sec:3.8,energy:36},
    breather:{spot:'here',title:'原地歇脚',cost:0,once:1,type:'pause',sec:3.25,energy:T.rules.shortRest},
    replay:{spot:'replay',title:'看昨晚的回放',cost:0,once:1,type:'read',sec:4.78,skill:'camera',gain:1},
    bench:{spot:'bench',title:'坐下歇脚',cost:0,once:1,type:'sit',sec:4.8,energy:T.rules.benchRest},
    water:{spot:'waterTap',title:'喝杯椰子水',cost:0,price:M.coconutPrice,type:'drink',sec:4.3,energy:12},
    sea:{spot:'sea',title:'去海边开嗓',cost:25,once:1,type:'sing',sec:6.4,skill:'vocal',gain:2},
    pier:{spot:'pier',title:'听一会儿海',cost:0,once:1,type:'listen',sec:5.,energy:12},
    wish:{spot:'fountain',title:'许个愿',cost:0,once:1,type:'look',sec:4.,energy:4},
    food:{spot:'meal',title:'学员盒饭',cost:0,once:1,type:'eat',sec:4,energy:23},
    chicken:{spot:'meal',title:'海南鸡饭加蛋',cost:0,once:1,type:'eat',sec:4,price:20,energy:45},
    beef:{spot:'meal',title:'牛肉双拼套餐',cost:0,once:1,type:'eat',sec:4,price:50,energy:70},
    voice:{spot:'radio',title:'录电台台呼',cost:12,once:1,type:'sing',sec:5.74,wage:'voice',pay:40,bonus:'vocal',bar:50},
    host:{spot:'lounge',title:'替晚场驻唱',cost:15,once:1,type:'sing',sec:7.94,wage:'shows',pay:60,bonus:'camera',bar:45,club:true},
    arcade:{spot:'lounge',title:'跟跳节奏机',cost:8,once:1,type:'dance',sec:5.23,skill:'dance',gain:1,club:true},
    treadmill:{spot:'gym',title:'跑步练节奏',cost:12,once:1,type:'run',sec:5.35,skill:'dance',gain:2,club:true},
    stretch:{spot:'gym',title:'放松拉伸',cost:0,once:1,type:'pause',sec:4.72,energy:15,club:true},
    verse:{spot:'studio',title:'排主歌',cost:17,type:'sing',sec:6.84},
    hook:{spot:'studio',title:'排副歌',cost:17,type:'dance',sec:7.15},
    ending:{spot:'studio',title:'排收尾',cost:17,type:'look',sec:6.05},
    riff:{spot:'pier',title:'采一段浪声',cost:24,once:1,type:'listen',sec:5.15,skill:'vocal',gain:2},
    radio:{spot:'radio',title:'给路人唱一段',cost:32,once:1,type:'sing',sec:7.16,skill:'camera',gain:3},
    thanks:{spot:'fountain',title:'给老粉录一句话',cost:19,once:1,type:'look',sec:5.6,skill:'camera',gain:2}
  };
  const meals=['food','chicken','beef'];
  const menuPrices=meals.map(id=>acts[id].price?'¥'+acts[id].price:'免费').join(' / ');
  const breakfast={title:'热豆浆和鸡蛋饼',price:10,energy:6};
  const sausage=Object.freeze({id:'sausage',title:'烤肠',price:8,energy:5});
  // Accept old saves without putting retired products back on the menu.
  const validSnacks=new Set([sausage.id,'corn','cake','tofu','bowl']);
  const cartOpen=11*60;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const cap=(n,m=100)=>clamp(Math.round(n),0,m);
  const uniq=a=>[...new Set(a)];
  const ep=s=>H.active(s)?H.edition:!s.idx&&s.calendar===1?legacyDebut:s.legacyDates&&s.idx===1?legacyFirst:editions[s.idx];
  const day=s=>s.phase==='end'?s.end.day:s.phase==='rank'?ep(s).rank:s.phase==='field'?ep(s).days[s.date]:s.phase==='aired'&&(s.debutSeen||['dorm','message','last'].includes(s.episode?.cue))&&ep(s).feedback||ep(s).event;
  const names=(s,id)=>s.league.people[id]?.name||'学员';
  const here=(s,id)=>!!s.league.people[id]?.active;
  const roster=s=>Roster.roll(s,day(s));
  const known=(s,id)=>Roster.known(s,day(s),id);
  const cast=s=>friends.filter(k=>here(s,k)&&known(s,k));
  // Leave the other rooms quiet on day one unless this partner invited you.
  const available=(s,id)=>here(s,id)&&known(s,id)&&(day(s)>=3||id==='xu'||id==='tang'||id==='zhou'||id===C.first(s.bag).coach||id==='chen'&&(s.arrival==='met'||E.inStudio(s)));
  function firstMinutes(s){
    const coach=C.first(s.bag).coach;
    return Math.min(firstLength,T.durations[coach],T.durations[L.firstMeet[coach].solo]);
  }
  const free=s=>s.phase==='field'&&!s.activeEvent&&!s.night&&!T.collapsed(s)&&s.clock.minute<T.END;
  const bedside=()=>({room:'dorm',entry:'dorm',at:[-.39,-1.67,0]});
  function chance(s,label){
    let v=s.seed>>>0;
    for(let i=0;i<label.length;i++)v=Math.imul(v^label.charCodeAt(i),0x1000193);
    v^=v>>>16;v=Math.imul(v,0x7feb352d);v^=v>>>15;v=Math.imul(v,0x846ca68b);v^=v>>>16;
    return (v>>>0)/4294967296;
  }
  function cartMenu(s){
    return H.active(s)||s.idx>=1?[sausage]:[];
  }
  const breakfastDue=s=>s.phase==='field'&&!s.night&&s.breakfast==='pending'&&day(s)>1&&s.clock.minute===T.START;
  function foodQuote(s,id){
    const morning=id==='breakfast',dish=morning?breakfast:cartMenu(s).find(item=>item.id===id);
    if(!dish)return {ok:false,why:'今天没有这一样'};
    const time=T.quote(s,morning?'breakfast':'snack');
    // 早餐在当天通告和突发剧情之前。午休、回寝和读档都不会再配送。
    let why='';
    if(morning?!breakfastDue(s):!free(s))why=morning?'已过早餐时间':'暂停中';
    else if(!morning&&s.clock.minute<cartOpen)why=T.stamp(cartOpen)+' 出摊';
    else if(!time.fits)why='熄灯前来不及';
    else if(s.energy>=maxEnergy(s))why='体力已满';
    else if(s.money<dish.price)why='还差 ¥'+(dish.price-s.money);
    return {...time,...dish,ok:!why,why,gain:Math.min(maxEnergy(s)-s.energy,dish.energy)};
  }
  function eatNow(s,id){
    const q=foodQuote(s,id);
    if(!q.ok||!T.finish(s,q))return false;
    s.money-=q.price;s.energy+=q.gain;s.clock.strain=0;
    if(id==='breakfast')s.breakfast='ate';
    else {s.today.snack=id;s.today.sausages=(s.today.sausages||0)+1}
    return q;
  }
  function skipBreakfast(s){
    if(!breakfastDue(s))return false;
    s.breakfast='skipped';return true;
  }
  function create(seed,bag,reply='',look=''){
    if(look!==''&&!C.hasLook(look))throw Error('请选择一件衣服');
    if(!C.hasBag(bag))throw Error('空了一格行李');
    seed=seed>>>0||17;
    const s={version:1,calendar:2,seed,bag,look,league:R.create(seed),phase:'field',idx:0,date:0,
      stats:{...C.base},clock:T.fresh(),debut:null,
      energy:T.rules.initialEnergy,health:100,mealStreak:0,lastMeal:null,theme:null,wardrobe:false,equipped:false,bond:Object.fromEntries(friends.map(id=>[id,0])),money:M.pocket,pay:{fees:0,voice:0,shows:0,last:0},song:Song.fresh(),grade:'',scandal:0,story:0,
      unit:[],castLocked:false,center:'',vote:null,invited:[],manual:0,rounds:[],reports:[],
      moments:[],explored:[],seen:{},today:{},steps:0,done:0,idea:false,finale:false,
      activeEvent:null,record:null,end:null,schedule:[],spot:null,prev:null};
    const items=[C.first(bag)];
    if(look)items.push(C.clothes[look]);
    for(const item of items)for(const [k,n] of Object.entries(item.boost)){
      // 上限由随身物品决定。出发和读档都不额外补体力。
      if(k!=='maxEnergy')s.stats[k]=cap(s.stats[k]+n);
    }
    s.reply=reply==='seat'||reply==='rival'?reply:'';
    if(s.reply==='seat')s.bond.zhou=1;
    M.prepare(s);
    return s;
  }
  function setEvent(s,key){
    if(!L.events[key]||s.seen[key]||!free(s))return false;
    s.seen[key]=day(s);s.activeEvent=key;return true;
  }
  function end(s,key,rank){
    const pub=day(s);
    M.wrap(s);
    s.end={key,day:pub,rank:rank??null,...L.ending(key,s.bag,rank??undefined)};
    s.phase='end';s.activeEvent=null;
    return s.end;
  }
  function resolve(s,index){
    const k=s.activeEvent,choice=L.events[k]?.choices[index];
    if(!choice||s.phase!=='field')return null;
    const {fx,result}=choice;
    const stamp={day:day(s),kind:k,index,result};s.moments.push(stamp);
    s.activeEvent=null;
    for(const p of ['vocal','dance','camera'])if(fx[p])s.stats[p]=cap(s.stats[p]+fx[p]);
    s.energy=cap(s.energy+(fx.energy||0),maxEnergy(s));
    if(s.energy)s.clock.strain=0;
    s.clock.minute=Math.min(T.END,s.clock.minute+15);
    s.story=cap(s.story+(fx.story||0),2);
    if(fx.scandal!==undefined)s.scandal=fx.scandal;
    if(fx.expelled)end(s,'fight');
    else if(fx.next)setEvent(s,fx.next);
    return stamp;
  }
  function describe(s,id,mentor=''){
    const theme=H.active(s);
    const joint=!!guest[id],who=joint?guest[id]:null,act=joint?{
      spot:who.at,title:who.title,cost:id==='zhou'?23:jointCost,type:who.at==='dorm'?'read':who.at==='vocal'?'sing':who.at==='dance'?'dance':'look',
      sec:7.15,skill:who.skill
    }:acts[id];
    if(!act)return null;
    if(day(s)===1&&s.bag==='keys'&&id==='zhou')act.title='试一次停拍';
    const short=id==='breather'||id==='bench',limit=T.rules.restLimit;
    const meal=act.type==='eat',key=meal?'food':id;
    const isPart=Song.ids.includes(id),part=isPart&&!s.idx&&Song.rows(s).find(r=>r.id===id);
    const guidance=!s.idx&&!theme&&mentor==='coach'&&Song.lesson(id);
    const timing=guidance?'guidance':theme&&part?['melody','footwork','together'][part.i]:id;
    const cost=guidance?25:theme&&part?(part.i===2?30:23):act.cost;
    const seen=s.today[key]||0,plus={},when=day(s),time=T.quote(s,timing);
    const skill=part?part.key:act.skill;
    const pay=act.wage?act.pay+(s.stats[act.bonus]>=act.bar?20:0):0;
    let why='';
    if(!free(s))why='暂停中';
    else if(joint&&!available(s,id))why='不在场';
    else if(id==='camera'&&when<3&&!available(s,'chen'))why='第 3 天开放直拍';
    else if(guidance&&!Song.current(s))why='先选一首歌';
    else if(isPart&&!part)why=s.idx?'初舞台已结束':'先选一首歌';
    else if(meal&&seen)why='今天已经吃过了';
    else if((act.club||id==='voice'||id==='radio')&&when<3)why='第 3 天开放';
    else if(act.club&&s.clock.minute<T.rules.clubOpen)why=T.stamp(T.rules.clubOpen)+' 开门';
    else if(act.wage&&seen)why='今天已结账';
    else if(id==='riff'&&(s.idx!==3||s.idea))why='录音已经交了';
    else if(id==='thanks'&&(s.idx!==4||s.finale))why='已经录过了';
    else if(short&&seen)why=id==='bench'?'今天已经坐下歇过了':'今天已经原地歇过脚了';
    else if(id==='bed'&&seen)why='今天已经在床上休息过了';
    else if(act.once&&seen)why='今天试过了';
    else if(!time.fits)why=T.stamp(T.END)+' 熄灯，时间不够';
    else if((id==='water'||id==='bed'||id==='stretch')&&s.energy>=maxEnergy(s))why='体力已满';
    else if(act.price&&s.money<act.price)why=(id==='water'?'每杯 ':'')+'¥'+act.price+'，还差 ¥'+(act.price-s.money);
    else if(short&&s.energy>=limit)why='体力低于 '+limit+' 时可以歇脚';
    else if(cost>0&&s.energy<cost)why='体力不足';
    function gain(k,n){if(s.stats[k]<100)plus[k]=Math.min(n,100-s.stats[k])}
    if(act.energy)plus.energy=Math.min(act.energy,maxEnergy(s)-s.energy);
    if(joint){
      gain(who.skill,seen>0||s.stats[who.skill]>=70?1:2);gain(who.second,1);
      plus.bond=Math.min(5-s.bond[id],1);
    }else if(guidance){
      gain(skill,Song.training.classGain);
    }else if(part){
      gain(skill,1);
    }else if(act.skill){
      const level=s.stats[act.skill];
      const n=act.gain||(4-growthSteps.filter(min=>level>=min).length);
      const classes=(s.today.vocal||0)+(s.today.dance||0)+(s.today.camera||0);
      gain(act.skill,theme&&Song.lesson(id)?Math.max(2,n+1-Math.min(classes,3)):seen>1?1:seen?Math.max(1,n-1):n);
    }
    if(id==='riff'||id==='thanks')plus.story=1;
    const title=theme&&part?['唱准旋律','分解舞步','唱跳连排'][part.i]:theme&&Song.lesson(id)?(id==='camera'?'镜头':labels[id])+'课':id==='replay'&&when===1&&s.bag==='keys'?'听前奏回放':act.title;
    const practice=Song.quote(s,id,plus);
    if(practice?.full)why='这一段已练满';
    if(guidance&&!plus[skill]&&!practice?.delta.some(Boolean))why='基本功和段落都练满了';
    const type=theme&&part?(part.i?'dance':'sing'):part?({vocal:'sing',dance:'dance',camera:'look'})[part.key]:act.type;
    return {...act,title:guidance?'方老师 · '+labels[skill]+'课':title,cost,...time,id,key,why,joint,plus,seen,go:!why,skill,type,pay,practice};
  }
  // 推荐和选课共用顺序。优先补这首歌需要的能力，已满或未开放时换一门能提升的课。
  function coachLessons(s){
    const chart=Song.current(s);
    if(!chart||s.idx||H.active(s))return [];
    const skills=[chart.fav,...Song.skills.filter(k=>k!==chart.fav)];
    const list=skills.map(k=>describe(s,k,'coach'));
    const best=list.find(a=>a.go&&a.plus[a.skill])||list.find(a=>a.go);
    return best&&best!==list[0]?[best,...list.filter(a=>a!==best)]:list;
  }
  function hint(s,a){
    if(!a)return '';
    if(a.why)return a.why==='体力不足'?'需要 '+a.cost+' 体力，还差 '+(a.cost-s.energy):a.why;
    const items=[T.span(a.minutes)];
    if(a.price)items.push('¥'+a.price+(a.id==='water'?'/杯':''));
    if(a.pay)items.push('+¥'+a.pay);
    if(a.id==='bed'||a.id==='bench'||a.id==='breather')items.push('每天一次');
    if(a.cost)items.push('体力 −'+a.cost);
    for(const [k,n]of Object.entries(a.plus))if(n>0){
      if(k==='bond')items.push('♥ +'+n);
      else if(k==='story')items.push(a.id==='riff'?'原创采样':'决赛开场');
      else items.push(labels[k]+' +'+n);
    }
    const q=a.practice;
    if(q&&q.delta[q.i])items.push(q.part+' +'+q.delta[q.i]+'%');
    if(!s.today.food&&a.type!=='eat'&&a.to>T.END-T.durations.food&&s.clock.minute<=T.END-T.durations.food)items.push('结束后赶不上饭');
    return items.map(value=>value.replaceAll(' ','\u00a0')).join('　');
  }
  function startEvent(s,id){
    // Escalating a dispute requires TWO explicit choices. Walking into a room is safe.
    if(!free(s))return false;
    if(id==='pier'&&!s.seen.harbor&&day(s)>=3)return setEvent(s,'harbor');
    if(s.idx===1&&['dance','tang'].includes(id)&&!s.seen.storm){
      if((s.today.dance||s.today.tang)||chance(s,'studio-slot')<.35)return setEvent(s,'storm');
    }
    // Leave the first public team-building day free of the old video.
    const oldVideo=(s.idx===1&&s.date>=1)||s.idx===2;
    if(oldVideo&&!s.seen.clip&&(id==='replay'||id==='zhou'&&s.bond.zhou>=1))return setEvent(s,'clip');
    return false;
  }
  function meeting(s,id){
    return id==='chen'&&day(s)===3&&s.moments.some(m=>m.day===1&&m.id===id&&(m.kind==='firstMeet'||m.kind==='delivered'&&m.deal==='shoot'))?L.retake:L.firstMeet[id];
  }
  function complete(s,id,mentor='',take=null){
    const a=describe(s,id,mentor);
    if(!a?.go)return false;
    if(!T.finish(s,a))return false;
    const first=!s.explored.includes(id);
    let remark='';
    if(a.joint)remark=L.practice(id,s.bond[id],s.idx).answer;
    s.energy=cap(s.energy-a.cost+(a.plus.energy||0),maxEnergy(s));
    if(s.energy)s.clock.strain=0;
    if(a.price)s.money-=a.price;
    if(a.pay){s.money+=a.pay;s.pay[a.wage]+=a.pay}
    Song.apply(s,a.practice);
    for(const k of ['vocal','dance','camera'])if(a.plus[k])s.stats[k]+=a.plus[k];
    // Optional live take. Settle only after the normal action succeeds,
    // against the post-training value so a full phrase cannot overflow.
    let extra='';
    let beatGain=0;
    if(take?.bonus>0&&a.practice){
      const row=Song.rows(s)[a.practice.i];
      const n=Math.min(100-row.value,take.bonus>=2?2:1);
      if(n){
        (H.active(s)?s.theme:s.song).xp[row.i]+=n;
        beatGain=n;
        extra=row.name+'熟练度 +'+n+'%';
      }
    }else if(take?.bonus===2&&a.skill&&s.stats[a.skill]<100){
      s.stats[a.skill]++;extra=labels[a.skill]+' +1';
    }
    if(a.joint)s.bond[id]+=a.plus.bond;
    if(s.idx===0&&L.firstMeet[mentor]&&(id===mentor||id===L.firstMeet[mentor].solo)){
      const together=id===mentor;
      const copy=meeting(s,mentor);
      remark=copy[together?'shared':'personal'];
      if(day(s)===1&&!s.debut)s.debut={mentor,together};
      s.moments.push({kind:copy===L.retake?'retake':'firstMeet',day:day(s),id:mentor,together});
    }
    if(a.plus.story)s.story=cap(s.story+1,2);
    if(id==='riff')s.idea=true;
    if(id==='thanks')s.finale=true;
    s.today[a.key]=a.seen+1;
    if(first)s.explored.push(id);
    if(a.skill){s.done++;s.steps++}
    if(a.joint&&s.bond[id]===2){
      s.story=cap(s.story+1,2);
      s.moments.push({kind:'friend',day:day(s),id});
    }
    s.schedule.push([day(s),id,s.energy,a.from,a.to]);
    return {...a,remark,first,extra,beatGain};
  }
  function beginDay(s){
    s.phase='field';s.today={};s.steps=0;s.clock=T.fresh();
    s.energy=cap(s.energy+sleepGain(s.health),maxEnergy(s));
    s.breakfast='pending';
    s.spot=null;
    M.prepare(s);
    const when=day(s);
    // An old clip can surface either side of the first public cut. Searching
    // the dorm drive can also bring the story forward before the next ballot.
    if((s.idx===1&&s.date===1&&chance(s,'clip')<.23)||(when===45&&chance(s,'clip')<.74))setEvent(s,'clip');
    else if(when===49&&chance(s,'night')<.54)setEvent(s,'night');
    else if(when===82)setEvent(s,'mail');
  }
  function hasLead(s){
    const id=C.first(s.bag).coach;
    return !!(Song.ids.some(k=>s.today[k])||s.today.preview||s.today.camera||s.today.dance||s.today.vocal||s.today.tang||s.today.xu||s.today[id]||s.today[L.firstMeet[id].solo]);
  }
  function canWrap(s){
    return s.phase==='field'&&!s.activeEvent&&(T.collapsed(s)||day(s)>1||hasLead(s)||T.remaining(s)<firstMinutes(s)||
      s.energy===0&&!describe(s,'breather').go||
      s.energy<jointCost&&['water','bed','bench','breather','pier'].every(id=>!describe(s,id).go));
  }
  // The night scene can be resumed mid-shot. Only advanceDay settles orders
  // and schedules the next call, never a door crossing or the daytime nap.
  function nightKind(s){
    return T.collapsed(s)?'collapse':s.clock.minute>=T.END?'curfew':day(s)===1?'first':'';
  }
  function waitForNight(s){
    if(!free(s)||day(s)<3||s.clock.minute>=T.rules.clubOpen)return false;
    s.clock.minute=T.rules.clubOpen;s.clock.fraction=0;return true;
  }
  function returnHome(s){
    if(s.night||!canWrap(s)||!nightKind(s))return false;
    s.night=nightKind(s);
    s.spot=null;
    return true;
  }
  // 只在收工时更新健康。预览与结算共用这份账，跨到舞台再回训练也只睡一次。
  function sleepGain(health){
    const r=T.rules;
    return Math.max(r.sleepMin,r.sleepGain-(100-health)*r.healthPenalty);
  }
  function nightPlan(s,ate=!!s.today.food){
    const r=T.rules;
    let streak=ate&&s.health<100?(s.mealStreak||0)+1:0;
    const recover=streak>=r.healthyDays;
    const health=cap(s.health+(ate?(recover?r.healthGain:0):-r.missedMeal));
    const gain=sleepGain(health);
    return {ate,health,streak:recover?0:streak,change:health-s.health,gain,wake:cap(s.energy+gain,maxEnergy(s))};
  }
  function advanceDay(s){
    if(!canWrap(s))return false;
    const fell=T.collapsed(s),late=s.clock.minute>=T.END;
    const date=day(s);
    delete s.breakfast;
    if(s.lastMeal?.day!==date){
      const {ate,change,health,streak}=nightPlan(s);
      s.health=health;s.mealStreak=streak;s.lastMeal={day:date,ate,change};
    }
    if(!fell&&late)s.moments.push({kind:'curfew',day:day(s),minute:T.END});
    if(day(s)===1&&!fell&&s.reply==='rival'){
      s.stats.dance=cap(s.stats.dance+2);
      s.moments.push({day:1,kind:'rematch',id:'zhou'});
    }
    if(fell)s.moments.push({kind:'collapse',day:day(s),minute:s.clock.minute});
    E.close(s);
    delete s.night;s.spot=null;
    M.wrap(s);
    if(H.active(s))s.theme.introduced=true;
    if(s.date+1<ep(s).days.length){
      s.date++;beginDay(s);
      if(fell||late||(!s.idx&&!H.active(s)))s.spot=bedside();
    }else{
      if(s.idx===1)lockTeam(s);
      s.phase=s.idx===1&&!s.vote?'vote':'plan';
    }
    return true;
  }
  function desirability(s,id){
    const a=s.stats,b=s.league.people[id];
    const value=.49*Math.max(a.vocal,a.dance)+.21*Math.min(a.vocal,a.dance)+.30*a.camera;
    const ask=({xu:34,zhou:33,tang:42,chen:45,p001:46,p090:39})[id]??39;
    const effect=(id==='xu'||id==='p001'?a.dance:id==='tang'||id==='p090'?a.vocal:id==='chen'?Math.max(a.dance,a.vocal):a.camera)*.073;
    return value+effect+(s.bond[id]||0)*5.4-ask+(chance(s,'crew:'+id)-.5)*11;
  }
  function candidates(s){
    if(s.idx!==1)return [];
    return cast(s).map(id=>{
      const score=desirability(s,id),joined=s.unit.includes(id);
      const incoming=!joined&&score>=1.8&&(chance(s,'first:'+id)<.48||s.bond[id]>=2);
      const can=!joined&&free(s)&&!s.castLocked&&s.unit.length<2;
      return {id,name:names(s,id),joined,incoming,can,yes:score>=0,
        reason:joined?'同队':incoming?'邀请你':score>=0?'愿意试试':s.bond[id]?'还想再合一次':'先约一次合练',
        level:s.bond[id],tip:L.chat(id,incoming?'invite':'center',s),...guest[id]};
    });
  }
  function recruit(s,id){
    const c=candidates(s).find(p=>p.id===id);
    if(!c?.can)return null;
    if(!s.invited.includes(id))s.invited.push(id);
    if(c.yes)s.unit.push(id);
    return {ok:c.yes,name:c.name,line:L.chat(id,c.yes?'yes':'no',s),id};
  }
  function leave(s,id){
    if(s.idx!==1||!free(s)||s.castLocked)return false;
    if(!s.unit.includes(id))return false;
    s.unit=s.unit.filter(k=>k!==id);return true;
  }
  function lockTeam(s){
    if(s.castLocked||s.idx!==1)return;
    s.manual=s.unit.length;
    const ids=roster(s).map(([,id])=>id).filter(k=>here(s,k)&&!friends.includes(k)&&!s.unit.includes(k));
    ids.sort((a,b)=>chance(s,'draw:'+b)-chance(s,'draw:'+a));
    while(s.unit.length<2&&ids.length)s.unit.push(ids.shift());
    s.castLocked=true;
  }
  function candidateStats(s,id){
    const p=id==='lin'?s.stats:s.league.people[id];
    return {id,name:names(s,id),no:s.league.people[id].no,bond:s.bond[id]||0,vocal:p.vocal,dance:p.dance,camera:p.camera};
  }
  function elect(s,id){
    if(s.phase!=='vote'||s.vote||!['lin',...s.unit].includes(id))return false;
    const list=['lin',...s.unit],votes={lin:id},tie={};
    function merit(p){return p.vocal*.31+p.dance*.36+p.camera*.33}
    const total=Object.fromEntries(list.map(k=>[k,0]));
    for(const k of list)tie[k]=merit(candidateStats(s,k))+chance(s,'equal:'+k)*.05;
    for(const v of s.unit){
      const desire=chance(s,'wants:'+v);
      let best=-1e5;
      for(const k of list){
        const bond=k==='lin'?(s.bond[v]||0):0;
        const preference=k===v?desire*8-1:k==='lin'?bond*4.9+(s.manual===2?1:0):1.2;
        const score=tie[k]+preference+chance(s,'ballot:'+v+k)*7;
        if(score>best){best=score;votes[v]=k}
      }
    }
    for(const k of Object.values(votes))total[k]++;
    list.sort((a,b)=>(total[b]-total[a])||(tie[b]-tie[a]));
    const winner=list[0];
    s.vote={votes,total,winner,tied:total[winner]===1};s.center=winner;
    s.phase='elected';
    return s.vote;
  }
  function teammate(s){
    return cast(s).filter(id=>s.bond[id]>=1)
      .sort((a,b)=>s.bond[b]-s.bond[a]||chance(s,'social:'+b)-chance(s,'social:'+a))[0];
  }
  function partner(s,id){
    if(!free(s)||s.idx<2||s.idx>=4||!cast(s).includes(id)||s.bond[id]<1)return false;
    s.unit=s.unit[0]===id?[]:[id];return true;
  }
  function gift(s,id,fromBag=false){
    if(fromBag){
      if(!cast(s).includes(id)||!M.give(s,id,names(s,id)))return false;
      s.schedule.push([day(s),'candy:'+id,s.energy]);return true;
    }
    if(s.idx<2||!free(s)||s.money<18||s.today.gift||!cast(s).includes(id)||s.bond[id]>=5)return false;
    s.bond[id]++;s.money-=18;s.today.gift=1;
    s.schedule.push([day(s),'gift:'+id,s.energy]);return true;
  }
  function outfit(s){
    if(s.idx<2||!free(s))return false;
    if(!s.wardrobe){
      if(s.money<36)return false;
      s.money-=36;s.wardrobe=true;s.stats.camera=cap(s.stats.camera+2);
      s.schedule.push([day(s),'jacket',s.energy]);
    }
    s.equipped=!s.equipped;return true;
  }
  function next(s){
    if(s.phase==='elected'){s.phase='plan';return true}
    if(s.phase==='aired'){
      if(s.idx===0){
        if(H.active(s)){s.theme.active=false;newRound(s)}
        else{
          s.date=0;s.record=null;s.theme=H.start();beginDay(s);
        }
        return true;
      }
      const result=R.reveal(s.league,ep(s).rank);
      if(s.idx===1&&s.reports[0]?.audience)result.sources=[s.reports[0].support,s.reports[1].support];
      s.rounds.push(result);s.phase='rank';return true;
    }
    if(s.phase==='rank'){
      const q=s.rounds.at(-1);
      if(q.pass&&s.idx<4){newRound(s);return true}
      const key=q.pass?(q.rank===1?'first':'debut'):s.scandal===2?'scandal':['','one','two','three','final'][s.idx];
      end(s,key,q.rank);return true;
    }
    return false;
  }
  function newRound(s){
    s.idx++;s.date=0;s.unit=[];s.invited=[];s.manual=0;s.center='';s.vote=null;s.castLocked=false;
    s.scandal=0;s.story=0;s.record=null;
    beginDay(s);
  }
  function styles(s){
    if(H.active(s))return [{id:'both',title:'录制唱跳考核',tag:'《'+H.song.title+'》',brief:'连续唱跳，录完看站位。',main:true}];
    const a=s.stats,pick=a.vocal>=a.dance?'vocal':'dance';
    const opt=[
      {id:'vocal',title:'先唱第一句',tag:'声乐 '+a.vocal,brief:s.idx?'镜头推近，留下干声。':'镜头推近，主歌占 '+Song.weights.vocal[0]+'%。'},
      {id:'dance',title:'卡点起跳',tag:'舞蹈 '+a.dance,brief:s.idx?'全景起步，副歌看脚下。':'全景起步，副歌占 '+Song.weights.dance[1]+'%。'}
    ];
    if(!s.idx&&Song.current(s)){
      for(const item of opt){
        const q=Song.outcome(s,item.id);
        item.tag='试算 '+q.total+' 分';
        item.brief=(item.id==='vocal'?'主歌占熟练度 '+Song.weights.vocal[0]+'%':'副歌占熟练度 '+Song.weights.dance[1]+'%')+'<br>适配 '+q.values.fit+'　演绎 '+q.values.ability+'　·　六拍预估 '+Song.estimate(s,Song.current(s),item.id).range+' 级';
      }
    }
    if(s.idx>=2)opt.push({id:'both',title:s.idx===3&&s.idea?'把浪声编进舞里':'唱跳一起上',
      tag:'声乐 + 舞蹈',brief:'两项越接近，衔接越好。'});
    return opt.map(o=>({...o,main:s.idx>=2&&Math.abs(a.vocal-a.dance)<6?o.id==='both':o.id===pick}));
  }
  function record(s,stage){
    if(s.phase!=='plan'||!styles(s).some(q=>q.id===stage))return false;
    s.record={stage,idx:s.idx};
    s.phase='show';return true;
  }
  function broadcast(s,timing=.45){
    if(s.phase!=='show')return null;
    const a=s.record.stage;
    const fee=M.payday(s,day(s));
    timing=clamp(Number.isFinite(timing)?timing:.45,0,1);
    if(H.active(s)){
      const result=H.assess(s,Song.rows(s),timing);
      s.stats.camera+=result.bonus;
      s.theme.result={...result,fee};s.phase='aired';return s.theme.result;
    }
    const used=s.unit.filter(id=>here(s,id));
    const input={idx:s.idx,...s.stats,stage:a,camera:s.stats.camera,team:used,bond:{...s.bond},
      center:s.center==='lin',elected:s.center,timing:clamp(Number.isFinite(timing)?timing:.45,0,1),scandal:s.scandal,story:s.story};
    const song=Song.outcome(s,a,timing);
    if(song)input.debut=song;
    const report=R.broadcast(s.league,input);
    const kind=s.scandal?'scandal':report.surge||report.skill>=72?'hot':report.seconds<6?'quiet':'fair';
    s.reports.push({...report,song,fee,kind,timing:input.timing,stage:a,scandal:s.scandal,story:s.story,
       comments:L.feed(s.idx,kind,s.bag),lead:s.center});
    if(song){
      const top=report.audience.cuts.filter(c=>c.seconds).reduce((a,b)=>a.quality>=b.quality?a:b);
      const signed=report.audience.cuts[song.focus];
      const parts=Song.current(s).parts;
      s.reports.at(-1).comments=[
        signed.seconds&&song.parts[song.focus]>=60?Song.plans[song.id].fan:'刚看到「'+parts[top.i]+'」，还想再看一遍。',
        report.seconds<8?'怎么这么快就切走了？':report.surge?'从转发里找过来的，原来是 047。':('记住了，047 号'+Tide.byRole.lin.name+'。')
      ];
    }
    if(s.idx>=1)s.grade=report.grade;
    s.phase='aired';return s.reports.at(-1);
  }
  function validate(s){
    if(s?.version===1&&s.bag==='snacks')s.bag='thermos';
    if(s?.version!==1||!Number.isSafeInteger(s.seed)||!C.hasBag(s.bag)||!s.league?.people?.lin)return false;
    if(!Object.hasOwn(s,'theme')&&s.idx>=1)s.legacyDates=true;
    if(!Object.hasOwn(s,'calendar')){
      // 旧排练档的第二个可玩日实际是第 3 天。保留当天安排，不重复领补贴。
      const debut=!s.idx&&!H.active(s);
      if(debut&&s.phase==='field'&&s.date===1)s.date=2;
      s.calendar=debut&&s.phase!=='field'?1:2;
    }
    if(![1,2].includes(s.calendar))return false;
    if(s.reels!=null&&(typeof s.reels!=='object'||Array.isArray(s.reels)||Object.entries(s.reels).some(([k,v])=>
      !/^[0-8]$/.test(k)||!Array.isArray(v)||v.length!==3||!v.every(n=>Number.isSafeInteger(n)&&n>=0&&n<100000))))return false;
    if(!Object.hasOwn(s,'health'))s.health=100;
    if(!Number.isInteger(s.health)||s.health<0||s.health>100||!H.valid(s))return false;
    if(!['field','vote','elected','plan','show','aired','rank','end'].includes(s.phase)||!ep(s)?.days[s.date])return false;
    if(!Number.isFinite(s.energy)||s.energy<0||s.energy>maxEnergy(s))return false;
    if(![s.stats?.dance,s.stats?.vocal,s.stats?.camera].every(v=>Number.isFinite(v)&&v>=0&&v<=100))return false;
    if(!Array.isArray(s.reports)||!Array.isArray(s.rounds)||!Array.isArray(s.unit)||s.unit.length>2||uniq(s.unit).length!==s.unit.length)return false;
    if(s.phase==='field'&&s.activeEvent&&!L.events[s.activeEvent])return false;
    if(s.mealStreak===undefined)s.mealStreak=0;
    if(!Number.isInteger(s.mealStreak)||s.mealStreak<0||s.mealStreak>=T.rules.healthyDays)return false;
    if(s.breakfast!=null&&!['pending','ate','skipped'].includes(s.breakfast))return false;
    if(!s.today||typeof s.today!=='object'||Array.isArray(s.today))return false;
    if(s.today.snack!=null&&!validSnacks.has(s.today.snack))return false;
    if(s.today.sausages!=null&&(!Number.isSafeInteger(s.today.sausages)||s.today.sausages<0))return false;
    if(!T.restore(s)||!M.prepare(s)||!E.valid(s)||!Song.valid(s))return false;
    if(!s.idx&&!H.active(s)&&Song.current(s)&&!s.song.start)s.song.start=Song.rows(s).map(r=>r.start);
    if(s.night&&(s.phase!=='field'||s.activeEvent||s.night!==nightKind(s)||!canWrap(s)))return false;
    if(s.phase==='end'&&!s.end||s.phase==='show'&&!s.record||typeof s.league.people.lin!=='object')return false;
    s.league.people.lin.age=C.bio.lin.age;
    if(s.league.people.zhou)s.league.people.zhou.age=C.cast[C.names[21]][1];
    if(!s.bond||typeof s.bond!=='object'||Array.isArray(s.bond))s.bond={};
    for(const id of friends)if(!Number.isFinite(s.bond[id]))s.bond[id]=0;
    for(const id of Object.keys(C.entrants))C.identity(s.league.people[id]);
    for(const round of s.rounds)if(Array.isArray(round?.near)){
      for(const p of round.near)if(p?.id==='p090')p.name=C.names[89];
    }
    if(s.look!=null&&s.look!==''&&!C.hasLook(s.look))return false;
    if(s.postcard!=null&&!['home','friend'].includes(s.postcard))return false;
    if(s.reply!=null&&!['','seat','rival'].includes(s.reply))return false;
    return true;
  }
  function mission(s){
    const d=day(s),left=T.remaining(s),en=s.energy;
    const wrap=(title=d===1?'回寝收工':'结束今天的安排')=>({kind:'wrap',title});
    const target=(title,spot,person='')=>({kind:'find',title,spot,person});
    if(s.night||T.collapsed(s))return wrap('返回 603 寝室');
    if(!left)return wrap('时间到了，收工');
    if(!en){
      const warning='再走 '+T.safeMeters(s)+' 米会累倒 · ';
      if(describe(s,'breather').go)return {kind:'breathe',title:warning+'歇脚'};
      return wrap(warning+'收工');
    }
    const errand=E.mission(s);
    // 只有主动接单才先指向寄存台。拿包后照常见方老师，再把包交给林乃文。
    if(errand?.spot==='pickup')return errand;
    if(d===1&&s.arrival&&s.arrival!=='met')
      return {...target('去练习室找方老师','dance','dance'),purpose:'试听三首初舞台备选曲'};
    if(errand)return errand;
    if(left<20)return wrap('快熄灯了 · 回寝');
    if(!s.today.food&&en>=5&&(s.clock.minute>=720||en<=31||s.steps>=2)&&left>=T.durations.food+6)
      return target('去食堂吃饭','meal');
    if(H.active(s)){
      const rows=Song.rows(s),r=H.aim(s,rows);
      if(!r)return wrap('主题曲练熟了 · 收工');
      const room=r.i===0?'vocal':'dance';
      const lesson=describe(s,room),practice=describe(s,r.id);
      if(!s.steps&&r.i!==2&&lesson.go&&en>=lesson.cost+4)
        return target('找方老师上'+(r.i===0?'声乐':'舞蹈')+'课',room,room);
      if(practice.go&&en>=practice.cost+4)return target('主题曲 · '+practice.title,room,room);
      if(s.steps&&en<35)return wrap('今天练到这儿');
    }
    if(!s.idx&&!H.active(s)&&en>=acts.verse.cost){
      if(!Song.current(s))return {kind:'song',title:'初舞台选歌'};
      const g=Song.current(s),rows=Song.rows(s),plan=Song.plans[g.id],need=s.stats[g.fav]<plan.target;
      const weakest=rows.slice().sort((a,b)=>a.value-b.value)[0];
      if(weakest.value===100&&!need)return wrap(d===3?'准备好上台了':'三段已练满 · 收工');
      if(left<T.durations.verse&&canWrap(s))return wrap(d===3?'去录初舞台':'今天练到这儿');
      if(need&&(!s.steps||weakest.value===100)&&en>=28){
        const training=describe(s,g.fav,'coach');
        if(training.go)return {...target('找方老师','dance','coach'),training};
      }
      // 先让三段都能进正片，再把记忆点练稳，最后补齐其余段落。
      const focus=rows[plan.focus],r=weakest.value>=25&&focus.value<60?focus:weakest;
      const training=describe(s,r.id);
      if(training.go&&en>=acts[r.id].cost+2){
        const room=r.key==='vocal'?'vocal':'dance';
        return {...target('自己练'+r.name,room,room),training};
      }
      if(en>=jointCost&&canWrap(s))return wrap(d===3?'去录初舞台':'今天练到这儿');
    }
    if(s.idx===1&&s.unit.length<2)return {kind:'team',title:'找到两名队友'};
    if(left<T.durations.zhou&&canWrap(s))return wrap();
    // 首练后预留换房的步行消耗，别把玩家带到门口才发现体力不够。
    const water=()=>target('喝椰子水 · ¥'+acts.water.price+'/杯','waterTap');
    if(en<jointCost){
      const pause=describe(s,'breather').go;
      if(pause&&(en<=5||en+acts.breather.energy>=jointCost+3))
        return {kind:'breathe',title:'歇脚 '+T.span(T.durations.breather)+' · 体力 +'+acts.breather.energy};
      if(en>=6&&describe(s,'bench').go)return target('找把椅子歇脚 · 体力 +'+acts.bench.energy,'bench');
      if(describe(s,'bed').go&&(en<acts.water.energy||!describe(s,'water').go))return target('回 603 休息','dorm','bed');
      if(describe(s,'water').go)return water();
      if(canWrap(s))return wrap();
      if(pause)return {kind:'breathe',title:'原地歇脚'};
      if(describe(s,'pier').go)return target('去栈桥听一会儿海','pier');
      if(describe(s,'bench').go)return target('去广场长椅歇脚','bench');
      return wrap();
    }
    if(s.idx===3&&!s.idea&&describe(s,'riff').go)return target('去栈桥采一段浪声','pier');
    if(s.idx===4&&!s.finale&&describe(s,'thanks').go)return target('给老粉录一句话','fountain');
    if(s.idx===1&&s.unit.length===2){
      const who=s.unit.find(k=>guest[k]&&here(s,k)&&!s.today[k]&&describe(s,k).go);
      if(who)return target('和'+names(s,who)+'合练',guest[who].at==='camera'?'dance':guest[who].at,who);
    }
    const main=s.stats.vocal>s.stats.dance+6?'vocal':'dance';
    for(const id of [main,main==='vocal'?'dance':'vocal','camera','sea']){
      if(describe(s,id)?.go)return target(({vocal:'去声乐室练副歌',dance:'去练习室踩准舞步',camera:'练一次直拍',sea:'到海边开嗓'})[id],id==='camera'?'dance':id,id==='camera'?'camera':'');
    }
    return canWrap(s)?wrap():{kind:'breathe',title:'原地歇脚'};
  }
  return {create,mission,maxEnergy,sleepGain,nightPlan,meals,menuPrices,breakfast,breakfastDue,skipBreakfast,foodQuote,eatNow,cartOpen,cartMenu,bedside,waitForNight,meeting,hasLead,canWrap,describe,coachLessons,hint,complete,startEvent,setEvent,resolve,returnHome,advanceDay,ep,day,here,available,roster,known,cast,names,candidates,recruit,leave,elect,
    candidateStats,teammate,partner,gift,outfit,styles,record,broadcast,next,validate,guest,labels,acts,friends,editions,growthSteps};
})();
if(typeof module==='object')module.exports=IslandSeason;
