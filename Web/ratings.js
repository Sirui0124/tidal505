/* 《潮汐岛90天》写实版。每位选手有自己的基础观众、练习偏好、发挥和剪辑。
 * 只在公布顺位时排序。存档直接保存 create 返回的整份对象，无浏览器依赖。 */
'use strict';
const IslandRatings=(()=>{
  const D=typeof CampDebut==='undefined'?require('./debut.js'):CampDebut;
  const days=[6,23,52,73,90],titles=['初舞台','第一次公演','第二次公演','第三次公演','成团之夜'];
  const cut=[null,61,35,22,11],units=[170,410,910,1540,3130];
  const {names,cast,identity}=typeof CampProfiles==='undefined'?require('./profiles.js'):CampProfiles;
  const {feedback}=typeof LinLines==='undefined'?require('./lines.js'):LinLines;
  const styles=[['声乐',41,26,24],['主舞',26,41,24],['唱跳',33,33,26],['人气',29,27,38]];
  const clamp=(v,lo=0,hi=100)=>Math.max(lo,Math.min(hi,v));
  const round=v=>Math.round(clamp(v));
  // 只有 league.rng 决定下一次抽样。刷新、查看名册和打开报告都不会消耗随机数。
  function random(league){
    let x=league.rng=(league.rng+0x6d2b79f5)>>>0;
    x=Math.imul(x^(x>>>15),x|1);
    x^=x+Math.imul(x^(x>>>7),x|61);
    return ((x^(x>>>14))>>>0)/4294967296;
  }
  function create(seed=1){
    const league={seed:seed>>>0,rng:seed>>>0,next:0,pending:null,done:false,people:{}};
    const roll=()=>random(league);
    names.forEach((name,i)=>{
      const no=String(i+1).padStart(3,'0'),preset=cast[name];
      const [spec,v,d,c]=styles[Math.floor(roll()*styles.length)];
      const level=(roll()+roll()+roll()-1.5)*23;
      const talent=n=>round(n+level+12*(roll()-.5));
      const [id,age,specialty,vocal,dance,camera,fans]=preset||[
        'p'+no,18+Math.floor(roll()*9),spec,talent(v),talent(d),talent(c),
        round(2+27*roll()**2+(spec==='人气'?7:0)+level*.4)
      ];
      const p={id,no,name,age,specialty,vocal,dance,camera,fans,
        effort:clamp(.17+.73*roll()+level*.008,.13,1),lot:roll(),active:true,votes:0,grade:null,team:[]};
      if(id==='lin')p.job='个人练习生';
      if(id==='chen')p.job='短视频舞者';
      if(id==='zhou')p.job='驻唱鼓手';
      identity(p);
      const member=Tide.ordered[i]
      Object.assign(p,{name:member.name,age:member.age,job:member.title,memberId:member.id,number:member.number,profileSpecialty:member.specialty});

      league.people[id]=p;
    });
    return league;
  }
  const active=l=>Object.keys(l.people).filter(id=>l.people[id].active);

  function player(l,input){
    if(l.done||l.pending!==null||!input||input.idx!==l.next)throw Error('请先完成上一期，再录制这场舞台。');
    const {vocal,dance,camera,stage,timing=.45,scandal=0,story=0,center=false,team=[],bond={}}=input;
    if(![vocal,dance,camera].every(v=>Number.isFinite(v)&&v>=0&&v<=100)||
       !['vocal','dance','both'].includes(stage)||!Number.isFinite(timing)||timing<0||timing>1||
       ![0,1,2].includes(story)||![0,1,2].includes(scandal)||!Array.isArray(team)||!bond||typeof bond!=='object'){
      throw Error('舞台资料不完整。');
    }
    const partners=[...new Set(team)].filter(id=>typeof id==='string'&&id!=='lin'&&
      Object.hasOwn(l.people,id)&&l.people[id].active).slice(0,2);
    const bonds={};
    for(const id of partners)bonds[id]=Number.isFinite(bond[id])?clamp(bond[id],0,5):0;
    const rehearsal=!input.idx&&Number.isFinite(input.rehearsal)?clamp(input.rehearsal,-6,12):0;
    return {vocal,dance,camera,stage,timing,scandal,story,rehearsal,center:!!center,team:partners,bond:bonds,
      debut:input.idx===0?input.debut:null,elected:partners.includes(input.elected)?input.elected:''};
  }

  // 场外选手也会取舍。有人专攻强项，有人多做拍摄，也有人没能排满训练。
  function prepare(p,idx,roll){
    const primary=p.specialty==='主舞'?'dance':p.specialty==='声乐'?'vocal':p.specialty==='人气'?'camera':null;
    for(let i=0;i<[4,6,7,7,8][idx];i++){
      if(roll()>p.effort)continue;
      const pick=roll(),main=primary||(p.vocal<=p.dance?'vocal':'dance');
      const key=pick<.53?main:pick<.69?'dance':pick<.84?'vocal':'camera';
      p[key]=round(p[key]+(p[key]>=80?2:p[key]>=63?3:4));
    }
    const stage=Math.abs(p.vocal-p.dance)<11?'both':p.vocal>p.dance?'vocal':'dance';
    const story=roll(),scandal=roll();
    return {stage,center:false,timing:.16+.54*roll(),story:story<.05?2:story<.27?1:0,
      scandal:scandal<.016?2:scandal<.085?1:0,team:[],bond:{}};
  }
  function fit(p,stage){
    if(stage==='both')return .5*(p.vocal+p.dance)+Math.max(0,4-.23*Math.abs(p.vocal-p.dance));
    const w=stage==='vocal'?.82:.18;
    return w*p.vocal+(1-w)*p.dance;
  }
  // 队友双方共用同一份默契。每组只有一个中心位，小汐的投票结果由前面的组队玩法传来。
  function formTeams(l,ids,plans,roll){
    const rest=ids.filter(id=>id!=='lin'&&!plans.lin.team.includes(id));
    for(let i=rest.length-1;i>0;i--){
      const j=Math.floor(roll()*(i+1));
      [rest[i],rest[j]]=[rest[j],rest[i]];
    }
    function form(group){
      let lead=null,best=-Infinity;
      for(const id of group){
        const t=plans[id],p=l.people[id];
        t.team=group.filter(other=>other!==id);
        if(id!=='lin'){
          const rating=fit(p,t.stage)*.6+p.camera*.4+roll()*16;
          if(rating>best){best=rating;lead=id;}
        }
      }
      if(group.includes('lin')){
        if(plans.lin.center)lead='lin';
        else if(plans.lin.elected)lead=plans.lin.elected;
      }
      if(lead)plans[lead].center=true;
      for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
        const a=group[i],b=group[j];
        const value=a==='lin'?plans.lin.bond[b]:Math.min(5,Math.floor(roll()*4)+(l.people[a].team.includes(b)?2:0));
        plans[a].bond[b]=plans[b].bond[a]=value;
      }
    }
    if(plans.lin.team.length)form(['lin',...plans.lin.team]);
    // 尾数 4 人拆成两组双人舞台，避免留下单人组。
    for(let i=0;i<rest.length;){
      const size=rest.length-i===4?2:3;
      form(rest.slice(i,i+size));i+=size;
    }
  }

  // 初舞台的观众反馈来自实际留下的片段。沿用同一批选手和首轮累计票池。
  function firstAir(p,t,roll){
    const song=t.debut,{cuts,seconds,response,conversion}=D.edit(song);
    const surge=roll()<.02+(cuts[song.focus].seconds>=4?song.values.memory*.001:0)+t.story*.025;
    const buzz=Math.round((roll()+roll()-1)*5)+(surge?6:0)+t.story*2;
    const popularity=round(response+buzz+p.camera*.07+p.fans*.1);
    const newFans=popularity*conversion;
    const audienceVotes=popularity*55;
    const support=Math.max(1,audienceVotes+newFans);
    // fans 是历轮沿用的 0–100 观众基础，新增关注人数另记，不拿指数冒充人数。
    const before=p.fans;
    p.fans=round(before+newFans/100);
    p.debutAudience={popularity,newFans};
    const {total:skill,grade}=song;
    Object.assign(p,{skill,grade,seconds,support,votes:support,team:[],center:false});
    const audience={cuts,popularity,newFans,audienceVotes,before,after:p.fans,buzz,conversion};
    return {skill,grade,seconds,support,votes:p.votes,surge,chemistry:0,edit:0,audience};
  }
  // 公演及其余选手沿用原计票流程。
  function air(p,t,people,idx,roll){
    if(!idx&&t.debut)return firstAir(p,t,roll);
    let chemistry=0,partner=0;
    for(const other of t.team){
      chemistry+=t.bond[other]/t.team.length;
      partner+=fit(people[other],t.stage)/t.team.length;
    }
    const group=t.team.length?chemistry*.92+(partner-44)*.08:0;
    const live=(t.timing-.45)*15,noise=(roll()+roll()-1)*7;
    const skill=round(fit(p,t.stage)+live+noise+group+(t.rehearsal||0));
    const edit=(roll()+roll()-1)*6;
    const seconds=Math.max(2,Math.round(2+skill*.14+p.camera*.15+p.fans*.04+edit+
      (t.center?3:0)+chemistry*.55+t.story*1.7+t.scandal));
    // 顺序很重要。热议可能增加时长，争议仍使其中一部分观众放弃投票。
    const surge=roll()<.026+skill*.00065+p.camera*.0008+t.story*.027;
    const trend=(roll()+roll()-1)*10+(surge?7:0);
    const points=skill*.51+p.camera*.18+(seconds-2)*.71+p.fans*.1+t.story*1.9+trend;
    const support=Math.max(1,Math.round(units[idx]*points*[1,.9,.75][t.scandal]));
    const grade=skill>=65?'A':skill>=52?'B':skill>=40?'C':'F';
    p.votes=(idx===1?p.votes:0)+support;
    p.fans=round(.45*p.fans+.55*(support/units[idx]));
    p.grade=grade;p.team=t.team.slice();p.center=!!t.center;
    p.skill=skill;p.seconds=seconds;p.support=support;
    return {skill,seconds,support,votes:p.votes,grade,surge,chemistry,edit};
  }
  function stream(episode,channel){
    const state={rng:(episode+Math.imul(channel,0x9e3779b9))>>>0};
    return ()=>random(state);
  }
  // 初舞台同公司登台、按个人评级。小汐还在选手席时，只在副本上走自己的随机序列。
  // 现场和结算共用 prepare 与 air。不会消耗原始种子，也不会把同公司误记成一公队友。
  function guestGrades(league,ids){
    if(league.next>1)return {};
    const grades={},episode=Math.floor(random({rng:league.rng})*4294967296);
    for(const id of ids){
      const p=league.people[id];
      if(!p||id==='lin')continue;
      if(league.next===1){grades[id]=p.grade;continue}
      const guest={...p},plan=prepare(guest,0,stream(episode,+p.no));
      grades[id]=air(guest,plan,{},0,stream(episode,100+Number(p.no))).grade;
    }
    return grades;
  }
  function broadcast(league,input){
    const first=player(league,input),idx=input.idx,ids=active(league),people=league.people;
    // 每期从存档取一次种子，练习、组队、播出各有抽样序列。改选队友不会重掷某人的现场失误。
    const episode=Math.floor(random(league)*4294967296),plans={lin:first};
    Object.assign(people.lin,{vocal:first.vocal,dance:first.dance,camera:first.camera});
    for(const id of ids)if(id!=='lin')plans[id]=prepare(people[id],idx,stream(episode,+people[id].no));
    if(idx>0||first.team.length)formTeams(league,ids,plans,stream(episode,0));
    let x;
    for(const id of ids){
      const result=air(people[id],plans[id],people,idx,stream(episode,100+Number(people[id].no)));
      if(id==='lin')x=result;
    }
    league.next++;
    if(idx)league.pending=idx;
    const {skill,seconds,support,votes,grade,surge}=x;
    return {idx,day:days[idx],title:titles[idx],team:first.team.slice(),skill,seconds,support,votes,grade,surge,
      ...(x.audience?{audience:x.audience,note:first.debut.review,reason:first.debut.advice[3]}:feedback(people.lin,first,x))};
  }
  function reveal(league,announced){
    if(league.done||league.pending===null)throw Error('这一期没有待公布的顺位。');
    const idx=league.pending,k=cut[idx],people=league.people;
    const order=active(league).map(id=>people[id]).sort((a,b)=>
      b.votes-a.votes||b.support-a.support||b.skill-a.skill||b.lot-a.lot);
    const rank=order.indexOf(people.lin)+1,pass=rank<=k;
    const leaving=order.slice(k).map(p=>p.id);
    order.forEach((p,i)=>{p.rank=i+1;p.active=i<k;});
    const start=clamp(rank-3,0,order.length-5);
    const near=order.slice(start,start+5).map(({id,name,rank,votes})=>({id,name,rank,votes}));
    league.pending=null;
    league.done=!pass||idx===4;
    return {idx,day:announced??days[idx],rank,cut:k,total:order.length,pass,votes:people.lin.votes,
      threshold:order[k-1].votes,leaving,near};
  }
  return {create,broadcast,reveal,active,guestGrades};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=IslandRatings;
