/* 第 4 天。试听和现场共用同一张评分表。等级只由这四项决定，观众在剪辑后投票。 */
'use strict';
const CampDebut=(()=>{
  const rubric=[
    {key:'fit',name:'舞台适配'},{key:'memory',name:'记忆点'},
    {key:'ability',name:'演绎能力'},{key:'mastery',name:'熟练度'}
  ];
  const skills={vocal:'声乐',dance:'舞蹈',camera:'镜头感'};
  const plans={
    window:{fit:{vocal:92,dance:60},focus:0,base:32,target:52,
      moment:'天台的门得往上提',why:'吉他一响就有人声，第一句能让老师听清你的音色。',
      off:'一上来就跳，盖住了第一句的气声。',good:'你把「看台」唱得很轻，最后一排都听进去了。',weak:'「看台」两个字还在赶，别急着接下一句。',
      fan:('那个在屋顶开演唱会的女生，叫'+Tide.byRole.lin.name+'对吧？')},
    tide:{fit:{vocal:61,dance:90},focus:1,base:42,target:45,
      moment:'鼓停时的急转',why:'用脚步带出鼓点，短短一个八拍就能看出舞蹈功底。',
      off:'开场站着唱，第一组鼓点就这么过去了。',good:'鼓停了，肩膀也停了。那一秒比跳满八拍都好看。',weak:'鼓声收住了，你的脚还在找位置。',
      fan:'鼓停那下我跟着屏住气了！'},
    lamp:{fit:{vocal:76,dance:53},focus:2,base:49,target:38,
      moment:'唱给夜归人的晚安',why:'慢歌得等到收尾才听懂故事。开头轻一点，像只唱给一个人听。',
      off:'这段钢琴太轻，开场的大动作抢了词。',good:'那句「晚安」落下来，我才知道你一直在等谁回家。',weak:'最后一句没站稳，听众还没等到你说完晚安。',
      fan:'刚走到楼下，听到这句晚安又停了一会儿。'}
  };
  const cap=v=>Math.max(0,Math.min(100,Math.round(v)));
  // 使用界面上看得见的四个整数。只把最终平均分取整一次，评级也用这个数。
  const average=values=>Math.round(rubric.reduce((sum,item)=>sum+values[item.key],0)/rubric.length);
  const opening=id=>plans[id].fit.vocal>=plans[id].fit.dance?'vocal':'dance';
  const top=94,cutFloor=25;
  const complete=parts=>parts.length===3&&parts.every(v=>v===100);
  // 不能拿四舍五入的加权熟练度判满，99 / 100 / 100 仍有一句没练完。
  const grade=(n,parts)=>n>=top&&complete(parts)?'A':n>=65?'B':n>=50?'C':'F';
  const band='A ≥ '+top+' 且三段全满　 B ≥ 65　 C ≥ 50　 F < 50';
  function score(chart,stats,parts,style,shares,timing=.42){
    const p=plans[chart.id],focus=p.focus;
    const fit=p.fit[style],memory=cap(p.base+parts[focus]*.5);
    const base=cap(100*(stats[chart.fav]*.8+stats[style]*.2)/p.target);
    const ability=cap(base+Math.round((timing-.42)*18)),live=ability-base;
    const weighted=cap(parts.reduce((sum,v,i)=>sum+shares[i]*v,0)/100);
    const mastery=complete(parts)?100:Math.min(99,weighted);
    const values={fit,memory,ability,mastery};
    const total=average(values);
    const worst=parts.indexOf(Math.min(...parts));
    const advice=[
      style===opening(chart.id)?p.why:p.off,
      parts[focus]>=60?p.good:p.weak,
      (ability>=80?skills[chart.fav]+'撑得住这首，难的地方也没躲。':ability>=60?'这首你能接住，难的地方还得再松一点。':'这首对你还有点吃力，先跟我补一补'+skills[chart.fav]+'。'),
      parts[worst]<60?'再排一次「'+chart.parts[worst]+'」。'+chart.cues[worst]:'三段都能连起来了，收住最后一拍再下台。'
    ];
    if(!complete(parts)&&total>=top)advice[3]='分够了，可「'+chart.parts[worst]+'」才到 '+parts[worst]+'%。三段都要练满，才能给 A。';
    if(complete(parts)&&total<top)advice[3]='三段都练满了。要上 A 还差 '+(top-total)+' 分，'+(style!==opening(chart.id)?'换个开场会更合适。':'再磨一磨'+skills[chart.fav]+'。');
    return {id:chart.id,method:'average',values,total,grade:grade(total,parts),focus,live,style,advice,top};
  }
  // 只变开场和六拍命中，使用现场同一套评分。没有抽签或预发奖励。
  function forecast(chart,stats,parts,weights,style){
    const picks=style?[style]:Object.keys(weights);
    const list=picks.flatMap(k=>[.42,1].map(t=>score(chart,stats,parts,k,weights[k],t)));
    list.sort((a,b)=>a.total-b.total);
    const first=list[0],best=list.at(-1);
    return {low:first.grade,high:best.grade,min:first.total,max:best.total,full:complete(parts),
      range:first.grade===best.grade?best.grade:first.grade+'–'+best.grade};
  }
  // 一段最多留 7 秒，最短的母带段落也有 7.74 秒。正片按歌曲原顺序播放。
  function edit(song){
    const {parts,focus,values:{fit,memory,ability,mastery}}=song;
    const cuts=parts.map((v,i)=>{
      const quality=cap(.45*v+.25*ability+.15*fit+.15*memory+(i===focus?10:0));
      const seconds=v<cutFloor?0:quality>=78?7:quality>=60?6:quality>=45?4:0;
      return {i,quality,seconds};
    });
    if(!cuts.some(c=>c.seconds))cuts.reduce((a,b)=>a.quality>=b.quality?a:b).seconds=3;
    const seconds=cuts.reduce((n,c)=>n+c.seconds,0);
    // 没播出招牌段时，观众只能从其余片段认识小汐。
    const seen=cuts[focus].seconds>=4?memory:0;
    const response=fit*.15+seen*.25+ability*.2+mastery*.15+seconds*1.35;
    const conversion=Math.round(6+.18*ability+.12*mastery+.10*seen);
    return {cuts,seconds,response,conversion};
  }
  return {plans,rubric,skills,opening,average,score,edit,grade,band,forecast,top,cutFloor,complete};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampDebut;
