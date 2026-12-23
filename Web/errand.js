/* 林乃文的镜头包限登岛日寄送，不占随身背包的补给格。 */
'use strict';
const CampErrand=(()=>{
  const T=typeof CampTime==='undefined'?require('./timetable.js'):CampTime;
  const pay=200,cost=14,shot=3;
  const state=s=>s?.errand?.state;
  const open=s=>s?.phase==='field'&&s.idx===0&&!s.theme?.active&&s.date===0&&!s.night&&!s.activeEvent&&!T.collapsed(s)&&T.remaining(s)>0;
  const offer=s=>open(s)&&!s.errand&&(!s.arrival?!s.done:s.arrival==='explore'||s.arrival==='met')&&s.league.people.chen?.active;
  // 讲解散场后在报到处接单。去过练习室的玩家仍可在那里问林乃文。
  const atDesk=s=>offer(s)&&s.arrival!=='met';
  const pending=s=>state(s)==='collect'||state(s)==='carry';
  const inStudio=s=>state(s)==='carry'||state(s)==='done';
  function valid(s){
    if(s.errand==null)return true;
    const {state,deal}=s.errand;
    if(state==='declined')return deal==='no';
    if(!['cash','shoot'].includes(deal))return false;
    if(pending(s))return s.idx===0&&!s.theme?.active&&s.date===0&&s.phase==='field';
    return state==='done'||state==='missed';
  }
  function quote(s){
    const a=T.quote(s,'cameraBag'),r=T.rules;
    // 报到处到练习楼，再走到镜头旁。以最快跑速估算，实际路程另计。
    const minReturn=24/(r.runSpeed*r.secondsPerMinute);
    return {...a,fits:a.fits&&a.to+s.clock.fraction+minReturn<T.END};
  }
  function agree(s,deal){
    if(!offer(s)||!['cash','shoot','no'].includes(deal))return false;
    const no=deal==='no';
    if(!no&&(!quote(s).fits||!s.energy))return false;
    s.errand={state:no?'declined':'collect',deal};
    s.moments.push({day:1,kind:'errand',id:'chen',deal});
    return true;
  }
  function pickup(s){
    const a=quote(s);
    if(!open(s)||state(s)!=='collect'||!a.fits||s.energy<cost||!T.finish(s,a))return false;
    s.energy-=cost;
    s.errand.state='carry';
    s.schedule.push([1,'cameraBag',s.energy,a.from,a.to]);
    return true;
  }
  function handover(s){
    if(!open(s)||state(s)!=='carry')return false;
    const cash=s.errand.deal==='cash',camera=cash?0:Math.min(100-s.stats.camera,shot),bond=cash?0:Math.min(1,5-s.bond.chen);
    s.errand.state='done';
    if(cash)s.money+=pay;
    s.stats.camera+=camera;s.bond.chen+=bond;
    s.moments.push({day:1,kind:'delivered',id:'chen',deal:s.errand.deal});
    // A promised close-up also fulfils the notebook invitation. It is a gift,
    // not a second paid rehearsal. Other invitations are still open.
    if(!cash&&s.bag==='book'&&!s.debut&&!['camera','chen','dance','tang','vocal','xu'].some(id=>s.today[id])){
      s.debut={mentor:'chen',together:true};
      s.steps++;s.done++;s.today.preview=1;
      s.moments.push({day:1,kind:'firstMeet',id:'chen',together:true});
    }
    return {cash:cash?pay:0,camera,bond};
  }
  function close(s){
    if(!pending(s))return;
    s.errand.state='missed';
    s.moments.push({day:1,kind:'unfilled',id:'chen'});
  }
  function mission(s){
    if(!open(s)||!pending(s)||!s.energy)return null;
    if(state(s)==='carry')return {kind:'find',title:'去练习室把镜头包交给林乃文',spot:'dance',person:'chen'};
    if(!quote(s).fits)return null;
    if(s.energy<cost)return null;
    return {kind:'find',title:'回报到处取镜头包',spot:'pickup',person:''};
  }
  return {pay,cost,shot,state,offer,atDesk,pending,inStudio,valid,quote,agree,pickup,handover,close,mission};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampErrand;
