/* 第二幕在两场比赛之间独立结算。保留初舞台的选曲、五场正片和一公淘汰规则。 */
'use strict';
const CampTheme=(()=>{
  const edition={title:'主题曲考核',days:[7,8,9,10,11,12,13],event:14,rank:0,goal:'唱稳了再把动作加上',post:'第 16 天 · 一公组队'};
  const song={title:'第五拍',id:'theme',track:5,
    parts:['副歌换气','转身卡点','带动作唱完整首'],cues:['吸半口，尾音别虚。','右脚踩点，转身收住。','脚下别停，副歌接上！']};
  const names=['旋律','舞步','唱跳'],skills=['vocal','dance','camera'];
  const active=s=>!!s?.theme?.active;
  const start=()=>({active:true,introduced:false,xp:[0,0,0],takes:[0,0,0],result:null});
  const auditionDates='第 '+edition.days[0]+'–'+edition.event+' 天';
  // 第 14 天直接进入录制准备，开拍前仍可交样带。旧存档没有 submission 字段。
  function canAudition(s){
    return active(s)&&!s.theme.submission&&(
      s.phase==='field'&&!!edition.days[s.date]&&!s.night&&!s.activeEvent||
      s.phase==='plan'&&s.date===edition.days.length-1);
  }
  function submit(s,part){
    if(!canAudition(s)||!['主歌','副歌'].includes(part))return false;
    s.theme.submission=part;return true;
  }
  const bounded=n=>Number.isInteger(n)&&n>=0&&n<=100;
  const triplet=a=>Array.isArray(a)&&a.length===3&&a.every(bounded);
  function valid(s){
    if(s.theme==null)return true;
    const t=s.theme;
    if(t.submission!=null&&!['主歌','副歌'].includes(t.submission))return false;
    if(!triplet(t.xp)||!triplet(t.takes)||typeof t.introduced!=='boolean'||typeof t.active!=='boolean')return false;
    if(t.active&&(s.idx!==0||!edition.days[s.date]||s.phase==='rank'||s.phase==='vote'||s.phase==='elected'))return false;
    if(t.active&&s.phase!=='end'&&!!t.result!==(s.phase==='aired'))return false;
    return t.result==null?t.active:triplet(t.result.parts)&&bounded(t.result.score)&&['strong','voice','dance','weak'].includes(t.result.review);
  }
  function rows(s,score,ids){
    const {vocal:v,dance:d,camera:c}=score,weak=Math.min(v,d);
    const mixes=[v*.8+d*.1+c*.1,d*.8+v*.1+c*.1,weak*.5+(v+d)*.2+c*.1];
    return ids.map((id,i)=>{
      const mix=mixes[i],value=Math.min(100,Math.round(.2*mix)+s.theme.xp[i]);
      const key=i===2?(v<d?'vocal':'dance'):skills[i];
      return {id,i,key,mix,value,name:names[i],part:song.parts[i],cue:song.cues[i]};
    });
  }
  function delta(s,row,direct,coach){
    // 唱跳连排看两项中较弱的一项。分开练过再合，对拍和换气更容易兼顾。
    if(!direct)return coach?6:7;
    if(row.i!==2)return 12+Math.round(.18*row.mix);
    const [v,d]=s.theme.xp;
    return 7+Math.round(.12*row.mix+.075*Math.min(v,d,80));
  }
  function aim(s,rows){
    const available=rows.filter(q=>q.value<100);
    if(!available.length)return null;
    const target=[0,1,0,1,2,2,2][s.date];
    if(!s.steps&&rows[target]?.value<70)return rows[target];
    const weakest=available.sort((a,b)=>a.value-b.value)[0];
    if(weakest.i===2&&Math.min(rows[0].value,rows[1].value)<35)return rows[0].value<=rows[1].value?rows[0]:rows[1];
    return weakest;
  }
  function assess(s,rows,timing){
    const parts=rows.map(r=>r.value),[v,d,c]=parts,level=Math.round((v+d+2*c)*.25);
    const skill=.4*(s.stats.vocal+s.stats.dance)+.2*s.stats.camera;
    const score=Math.max(0,Math.min(100,Math.round(.68*level+.20*skill+.12*100*timing)));
    const front=score>=75&&Math.min(v,d,c)>=60,middle=score>=52&&Math.min(v,d,c)>=30;
    return {parts,level,score,timing,slot:front?'前排':middle?'中排':'后排',
      bonus:Math.min(front?3:middle?2:0,100-s.stats.camera),
      review:front||middle&&Math.abs(v-d)<15&&c>=60?'strong':v>d+12?'voice':d>v+12?'dance':'weak'};
  }
  return {edition,song,active,auditionDates,canAudition,submit,start,valid,rows,delta,aim,assess};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampTheme;
