/* 基本功指南只读当前存档。分段用于描述表现，不加成、不解锁、不写回存档。 */
'use strict';
const CampAbilities=(()=>{
  const S=typeof IslandSeason==='undefined'?require('./season.js'):IslandSeason;
  const G=typeof CampSongs==='undefined'?require('./songs.js'):CampSongs;
  const D=typeof CampDebut==='undefined'?require('./debut.js'):CampDebut;
  const H=typeof CampTheme==='undefined'?require('./theme.js'):CampTheme;
  const starts=[0,20,35,...S.growthSteps];
  const levels={
    vocal:[
      ['跟唱找音','跟着原唱找准第一句的音'],
      ['跟伴奏唱','听着伴奏，能唱准短句'],
      ['能独唱一段','关掉原唱，也能独唱一段主歌'],
      ['长句换气','唱长句时，换气不打断歌词'],
      ['控制强弱','副歌唱得开，回到主歌能收住'],
      ['唱跳稳音','跳完一段快舞，还能唱稳长音']
    ],
    dance:[
      ['数拍子','看领舞的脚步，跟着数八拍'],
      ['能跟拍','跟着队友踩准鼓点'],
      ['独立跳一段','不用看队友，也能跳完一段副歌'],
      ['换位不掉拍','从后排换到前排，脚下不乱'],
      ['能领齐舞','起跳、急停都能给全队带拍'],
      ['临场补位','队形散了，能在下一拍补回空位']
    ],
    camera:[
      ['找机位','要找一会儿，才知道哪台在拍'],
      ['定点看镜头','站在标记上，能找到正面镜头'],
      ['能接特写','镜头推近，眼神和表情都稳得住'],
      ['能跟切镜','从正面切到侧面，眼神跟得上'],
      ['走位接镜头','边跳边换位，也能对上下一台机位'],
      ['能带动观众','趁着特写递出话筒，带全场一起唱']
    ]
  };
  const ranges=Object.fromEntries(G.skills.map(key=>[key,levels[key].map(([short,text],i)=>({
    min:starts[i],max:(starts[i+1]??101)-1,short,text
  }))]));
  const band=(key,value)=>ranges[key].find(r=>value<=r.max);
  const openings={vocal:'先唱第一句',dance:'卡点起跳'};
  const moments={
    window:'第一句得唱准，还要留足气唱副歌。',
    tide:'鼓声一停，转身也要收住。',
    lamp:'最后那句「晚安」要看着镜头唱。'
  };
  const themeUse={
    vocal:'声乐影响旋律和唱跳。想边跳边唱稳，先补声乐、舞蹈里较弱的一项。',
    dance:'舞蹈影响舞步和唱跳。想边跳边唱稳，先补声乐、舞蹈里较弱的一项。',
    camera:'镜头感影响三段的熟练度和考核分。想站前排，三段都要到 60%，总分至少 75。'
  };
  // 每次点开重新报价。沿用实际课程的可用条件、封顶和段落分配，不把打拍奖励算进去。
  function practice(s,key){
    const a=S.describe(s,key,s.idx?'':'coach'),before=s.stats[key],p=a.practice;
    const next=before+(a.go?a.plus[key]||0:0);
    const rows=[{name:S.labels[key],from:before,to:next}];
    if(a.go&&p){
      const parts=G.rows(s);
      p.delta.forEach((gain,i)=>{
        if(gain)rows.push({name:parts[i].name+'熟练度',from:parts[i].value,to:parts[i].value+gain,unit:'%'});
      });
    }
    const reason=a.why==='暂停中'?'录制期间不能练习。':a.why?S.hint(s,a):'';
    return {title:a.title,cost:a.cost,minutes:a.minutes,why:a.why,reason,next,rows};
  }
  function otherPractice(s,key){
    const rows=G.rows(s).filter(r=>r.value<100).sort((a,b)=>a.value-b.value);
    if(!rows.length)return '三段都练满了，可以检查一下开场选哪种更合适。';
    const row=rows.find(r=>r.key===key)||rows[0],solo=S.describe(s,row.id);
    if(!solo.go)return '想补基本功就找方老师，想把某一段练熟就自己练。';
    return '现在可以自己练'+row.name+'。用 '+solo.minutes+' 分钟、'+solo.cost+' 点体力，这段熟练度能从 '+row.value+'% 练到 '+(row.value+solo.practice.delta[row.i])+'%。';
  }
  function view(s,key){
    const name=S.labels[key],value=s.stats[key],current=band(key,value);
    const data={key,name,value,current,ranges:ranges[key]};
    if(H.active(s))return {...data,title:'主题曲《'+H.song.title+'》',use:themeUse[key],
      course:practice(s,key),note:'同一天连着上课，基本功涨得慢些。这里按跳过打拍子计算。'};
    if(s.idx){
      const use=key==='camera'?'镜头感越好，正片越容易多留几秒，观众也更愿意投票。':
        '选「'+openings[key]+'」开场，现场表现更看重'+name+'。'+(s.idx>=2?'选唱跳时，两项越接近越好。':'');
      const gains=['低于 '+S.growthSteps[0]+' 点时 +4',...S.growthSteps.map((n,i)=>n+' 点起 +'+(3-i))];
      const note=value===100?(G.skills.every(k=>s.stats[k]===100)?'三项基本功都已满。':'这项已满，换一项练更划算。'):
        '每天第一次练这项，'+gains.join('，')+'。同一天重复练，涨得会慢些。';
      return {...data,title:S.ep(s).title,use,course:practice(s,key),note};
    }
    const chosen=G.current(s),song=chosen||G.songs.find(c=>c.fav===key),style=D.opening(song.id);
    const target=D.plans[song.id].target,main=S.labels[song.fav],gap=target-s.stats[song.fav];
    const title=(chosen?'':'选歌参考 · ')+'《'+song.title+'》';
    const aim=gap>0?'建议把'+main+'练到 '+target+'，还差 '+gap+' 点。':main+'已达到建议的 '+target+' 点。';
    let impact=moments[song.id];
    if(key!==song.fav)impact=key==='camera'?'镜头感影响播出后的人气。':'只有选「'+openings[key]+'」开场，'+name+'才计入演绎。';
    const use=impact+aim;
    const score=stats=>G.outcome({...s,stats},style,undefined,song).values.ability;
    const opening='按「'+openings[style]+'」开场、跳过六拍试算';
    const from=score(s.stats);
    if(!chosen)return {...data,title,use,preview:opening+'，演绎能力 '+from+' 分。',
      note:'选好歌后，想补基本功就找方老师。想把某一段练熟，自己练更快。'};
    const course=practice(s,key);
    if(!course.why)course.rows.push({name:'演绎能力',from,to:score({...s.stats,[key]:course.next})});
    const note=course.why?otherPractice(s,key):opening+'。导师取四项平均分。';
    return {...data,title,use,course,note};
  }
  return {band,view};
})();
if(typeof module==='object')module.exports=CampAbilities;
