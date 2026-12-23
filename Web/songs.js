/* 初舞台曲库与排练表。三段进度只用于这一场，基本功带去下一轮。
   全曲用于试听和分句排练，录制沿用舞台短版。被提前选中的歌与原初舞台调换，整季每首只演一次。 */
'use strict';
const CampSongs=(()=>{
  const D=typeof CampDebut==='undefined'?require('./debut.js'):CampDebut;
  const H=typeof CampTheme==='undefined'?require('./theme.js'):CampTheme;
  const skills=['vocal','dance','camera'],ids=['verse','hook','ending'],labels=['主歌','副歌','收尾'];
  const songs=[
    {id:'window',track:0,title:'借我一晚',style:'吉他弹唱',line:'直播时，楼下总有人跟着唱副歌。今天想听清台下的声音。',
      parts:['天台的门得往上提','高音换气','抬眼找镜头'],focus:[0,0,2],fav:'vocal',
      cues:['第一句，像跟人说话。','在「天台」前换气。','抬头，看看谁在听。'],review:['第一句出来，台下就安静了。','副歌一进，前排跟着唱了。','你抬眼那一下，正好切了近景。']},
    {id:'tide',track:3,title:'反向开场',style:'电子舞曲',line:('小剧场的舞跳到一半，音响断了。'+Tide.byRole.zhou.name+'在台下喊完了剩下的拍子。'),
      parts:['切分进拍','急停转身','踩点定格'],focus:[1,1,2],fav:'dance',
      cues:['拍手声后，左脚先走。','鼓一停，肩膀收住。','红灯亮了，停两拍。'],review:['脚一踩下去，鼓正好进来。','副歌那个急停，节目组放了两遍。','灯都灭了，你还稳稳站在点上。']},
    {id:'lamp',track:2,title:'等潮水写完',style:'钢琴慢歌',line:'我把潮声录进了给朋友的信。她离开海岛那天，信才刚寄到。',
      parts:['对镜轻唱','长音接气','转身离场'],focus:[2,0,1],fav:'camera',
      cues:['把那台机子当成老听众。','气留到最后一个字。','钢琴一停，再转身。'],review:['镜头推过来，你没躲。','尾音落下去，钢琴正好接上。','转身的背影，留到了片尾。']}
  ];
  const original=s=>songs.find(q=>q.id===s.song?.id);
  const current=s=>H.active(s)?H.song:original(s);
  const fresh=()=>({id:'',xp:[0,0,0],takes:[0,0,0]});
  const valid=s=>{
    if(s.song==null)s.song=fresh();
    const p=s.song;
    if([p.tastes,p.asked].some(v=>v!=null&&(typeof v!=='object'||Array.isArray(v))))return false;
    if(p.start!=null&&(!Array.isArray(p.start)||p.start.length!==3||!p.start.every(v=>Number.isInteger(v)&&v>=0&&v<=28)))return false;
    return !!(p.id===''||original(s))&&[p.xp,p.takes].every(a=>Array.isArray(a)&&a.length===3&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=100));
  };
  function track(s){
    const k=current(s)?.track||0;
    return !s.idx?k:k===s.idx?0:s.idx;
  }
  function pick(s,id){
    if(s.idx||H.active(s)||!['field','plan'].includes(s.phase)||s.activeEvent||s.night||!songs.some(q=>q.id===id)||s.song.id||s.song.takes.some(Boolean))return false;
    s.song.id=id;
    // 定歌时记下起点，之后只给实际练到的段落加进度。
    s.song.start=rows(s).map(r=>r.start);
    return true;
  }
  // 旧档保留原来的起点算法，初舞台第一次继续练习前再固定下来。
  function rows(s,score=s.stats,chart=current(s)){
    if(!chart)return [];
    if(H.active(s))return H.rows(s,score,ids);
    const all=skills.reduce((n,k)=>n+score[k],0);
    return ids.map((id,i)=>{
      const key=skills[chart.focus[i]],mix=score[key]*.6+score[chart.fav]*.25+all*.05;
      const start=s.song.start?.[i]??Math.round(mix*.28);
      const value=Math.min(100,start+s.song.xp[i]);
      return {id,i,key,mix,start,value,name:labels[i],part:chart.parts[i],cue:chart.cues[i]};
    });
  }
  const drills={vocal:0,dance:1,camera:2,xu:0,tang:1,chen:2,zhou:0,p001:0,p090:1};
  const lesson=id=>skills.includes(id);
  const weights={vocal:[42,32,26],dance:[22,50,28]};
  const training={classGain:6,classXp:8,soloXp:14,jointXp:10};
  function estimate(s,chart=current(s),style){
    if(s.idx||H.active(s)||!chart)return null;
    return D.forecast(chart,s.stats,rows(s,s.stats,chart).map(r=>r.value),weights,style);
  }
  // 基本功课或合练只带一段，优先补同一项里最生疏的。
  function quote(s,id,gains){
    if(s.idx||!current(s))return;
    const target=ids.indexOf(id),direct=target>=0;
    if(!direct&&!Object.hasOwn(drills,id))return;
    const a=rows(s),after={...s.stats};
    for(const k of skills)after[k]+=gains[k]||0;
    // 合练和上课都顺带过一遍相关段落。没有专门的舞段时，舞步课练转场。
    const unfinished=a.filter(r=>r.value<100).sort((x,y)=>x.value-y.value);
    const theme=H.active(s);
    const i=direct?target:theme?drills[id]:(unfinished.find(q=>q.key===skills[drills[id]])||unfinished[0])?.i??drills[id];
    const row=a[i],added=theme?H.delta(s,row,direct,lesson(id)):direct?training.soloXp:lesson(id)?training.classXp:training.jointXp;
    const out=theme?rows(s,after):a;
    const xp=out.map((r,j)=>Math.min(100-r.value,j===i?added:theme&&(!direct||i===2)?1:0));
    const delta=out.map((r,j)=>r.value+xp[j]-a[j].value);
    return {i,xp,delta,direct,part:row.name,value:row.value,full:direct&&row.value>=100};
  }
  function apply(s,q){
    if(!q)return;
    const book=H.active(s)?s.theme:s.song;
    if(book===s.song&&!book.start)book.start=rows(s).map(r=>r.start);
    q.xp.forEach((n,i)=>book.xp[i]+=n);
    if(q.direct)book.takes[q.i]++;
  }
  function outcome(s,style,timing,chart=current(s)){
    if(s.idx||H.active(s)||!chart)return null;
    const parts=rows(s,s.stats,chart).map(q=>q.value);
    const stage=weights[style]?style:D.opening(chart.id);
    const sheet=D.score(chart,s.stats,parts,stage,weights[stage],timing);
    return {...sheet,title:chart.title,parts,level:sheet.values.mastery,review:sheet.advice[1]};
  }
  return {plans:D.plans,songs,skills,ids,labels,weights,current,track,fresh,valid,pick,rows,lesson,training,estimate,quote,apply,outcome};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampSongs;
