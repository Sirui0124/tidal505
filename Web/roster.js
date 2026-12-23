/* 在营名单仍按原赛制计票。这里只安排小汐能结识的人，不抽取比赛随机数。 */
'use strict';
const CampRoster=(()=>{
  const opening=[
    [1,'zhou'],[1,'xu'],[1,'tang'],[1,'chen'],[1,'p015'],[1,'p071'],
    [2,'p002'],[3,'p004'],
    [7,'p090'],[8,'p089'],[9,'p001'],[11,'p019'],
    [16,'p036'],[19,'p050']
  ];
  const first=new Map(opening.map(([day,id])=>[id,day]));
  // 初次顺位后，给仍在营的两对老相识优先留位。缺席时从原故事库中递补。
  const pairs=[['p052','p038'],['p020','p014']];
  const later=[...pairs.flat(),'p012','p063','p070','p058','p074'];
  const dates=[38,45,49,60];
  const limit=opening.length+dates.length;
  const dayOf=id=>first.get(id);
  function roll(s,day){
    const rows=opening.filter(([d])=>d<=day);
    if(day<dates[0])return rows;
    // 回看往期以当时的离营记录为准，二公淘汰不抹掉已经认识的朋友。
    const left=new Map();
    for(const round of s.rounds||[])for(const id of round.leaving||[])left.set(id,round.day);
    const played=new Set();
    for(const d of dates){
      if(day<d)break;
      const choices=later.filter(id=>!played.has(id)&&(s.league.people[id]?.active||left.get(id)>d));
      const partner=pairs.find(pair=>pair.includes(rows.at(-1)[1]))?.find(id=>choices.includes(id));
      const together=pairs.find(pair=>pair.every(id=>choices.includes(id)));
      const who=partner||together?.[0]||choices[0];
      if(who){rows.push([d,who]);played.add(who)}
    }
    return rows;
  }
  const known=(s,day,id)=>first.has(id)?day>=first.get(id):later.includes(id)&&roll(s,day).some(([,k])=>k===id);
  const sections=[[1,'同批报到'],[2,'初舞台前'],[7,'主题曲教学'],[16,'一公排练'],[38,'一公之后']];
  const group=day=>sections.filter(([d])=>day>=d).at(-1)[1];
  return {roll,known,dayOf,group,limit};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampRoster;
