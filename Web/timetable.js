/* All field time is in game minutes. Rendering, menus and save/load never pay a cost.
   Elapsed field seconds drive the clock. Only fatigue depends on the path. */
'use strict';
const CampTime=(()=>{
  const START=8*60+10, END=22*60;
  // 报到单、引导、训练与移动都读取相同的基础值。
  const rules=Object.freeze({initialEnergy:60,sleepGain:50,sleepMin:20,healthPenalty:1,jointCost:29,walkMeters:12,runMeters:8,
    strainMeters:12,shortRest:6,benchRest:20,restLimit:30,runSpeed:2.858,sprintCutoff:2.07,secondsPerMinute:10,clubOpen:18*60,missedMeal:10,healthyDays:3,healthGain:5});
  const durations={guidance:120,vocal:210,dance:240,camera:120,bed:105,replay:55,bench:45,water:20,sea:100,
    pier:35,wish:10,food:50,chicken:50,beef:50,voice:60,radio:100,riff:125,thanks:65,xu:180,tang:180,chen:125,zhou:95,p090:155,p001:150,breather:45,
    melody:125,footwork:125,together:165,cameraBag:75,trade:5,tea:10,bar:10,breakfast:10,snack:15,unload:60,table:30,verse:90,hook:90,ending:90,treadmill:60,stretch:40,host:60,arcade:30};
  const periods=[
    [0,'day','早晨'],[660,'noon','午间'],[825,'noon','下午'],[950,'amber','斜阳'],
    [1065,'sunset','日落'],[1150,'blue','夜晚']
  ];
  const stamp=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');
  function span(n){return (n>=60?Math.floor(n/60)+'小时':'')+(n%60?n%60+'分钟':'')}
  function period(m){
    for(let i=periods.length-1;i>=0;i--)if(m>=periods[i][0])return periods[i];
    return periods[0];
  }
  function fresh(minute=START){return {minute,fraction:0,meters:0,debt:0,strain:0,spent:0,started:minute}}
  function restore(s){
    if(!s.clock){
      // Only old saves lack a clock. Keep their original energy and awards.
      let elapsed=0;
      for(const [id,n] of Object.entries(s.today||{}))elapsed+=(durations[id]||0)*n;
      s.clock=fresh(Math.min(END,START+elapsed));
    }
    const q=s.clock;
    if(q&&q.strain===undefined)q.strain=0;
    return !!q&&Number.isFinite(q.strain)&&q.strain>=0&&q.strain<=rules.strainMeters&&(!q.strain||!s.energy)&&Number.isInteger(q.minute)&&q.minute>=START&&q.minute<=END&&
      [q.fraction,q.meters,q.debt,q.spent].every(n=>Number.isFinite(n)&&n>=0)&&q.debt<1&&q.fraction<1;
  }
  function collapsed(s){return s.energy===0&&s.clock.strain>=rules.strainMeters}
  function safeMeters(s){return Math.max(0,Math.ceil(rules.strainMeters-s.clock.strain))}
  function walk(s,meters,dt,sprint=meters>dt*rules.sprintCutoff){
    const q=s.clock;
    if(s.phase!=='field'||s.activeEvent||s.night||collapsed(s)||q.minute>=END||!Number.isFinite(meters)||meters<0||!Number.isFinite(dt)||dt<0)return;
    // Fractional distance costs survive doors, mode changes and reloads.
    q.meters+=meters;
    const unit=sprint?rules.runMeters:rules.walkMeters;
    // Only travel *after* the last point was paid counts. A pause, wall or door
    // can't consume this buffer. Crossing zero mid-frame works at any frame rate.
    const extra=s.energy?Math.max(0,meters-(s.energy-q.debt)*unit):meters;
    const debt=q.debt+meters/unit,whole=Math.floor(debt+1e-9);
    q.debt=Math.max(0,debt-whole);
    if(whole){
      const paid=Math.min(whole,s.energy);
      s.energy-=paid;q.spent+=paid;
    }
    if(!s.energy){
      const strain=q.strain+extra;
      q.strain=strain>=rules.strainMeters-1e-8?rules.strainMeters:strain;
    }
    const f=q.fraction+dt/rules.secondsPerMinute,m=Math.floor(f+1e-9);
    q.fraction=Math.max(0,f-m);q.minute=Math.min(END,q.minute+m);
  }
  function quote(s,id){
    const from=s.clock.minute,minutes=durations[id]||0,to=from+minutes;
    return {from,minutes,to,fits:minutes>0&&to<=END};
  }
  function finish(s,a){
    if(a.from!==s.clock.minute||a.to>END||a.to<=a.from)return false;
    s.clock.minute=a.to;
    return true;
  }
  function remaining(s){return Math.max(0,END-s.clock.minute)}
  return {START,END,rules,stamp,period,span,fresh,restore,collapsed,safeMeters,walk,quote,finish,remaining,durations};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampTime;
