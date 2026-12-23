/* 户外只聊偏好。根据真实的回答生成排练笔记，聊天不会写入曲目或加分。 */
'use strict';
const CampSongTalk=(()=>{
  const G=typeof CampSongs==='undefined'?require('./songs.js'):CampSongs;
  const D=typeof CampDebut==='undefined'?require('./debut.js'):CampDebut;
  const T=typeof CampTime==='undefined'?require('./timetable.js'):CampTime;
  const street={
    p015:['我刚把小剧场演出那段视频翻出来了。音箱一黑，你猜我看的是你哪儿？',
      ['你看我脚下有没有乱。','tide','我数了，你一步没多走。《反向开场》就靠副歌那一下急停。先把舞步练准，灯灭了也站得住。'],
      ['我还在唱，你听见了？','window','嗯，没伴奏反倒听清了。挑首一开口就有词的，像《借我一晚》。先唱第一句，主歌多排两遍。']],
    p071:['上回那场直播，剪十秒的话，你留哪段？',
      ['第一句。吸气那声也留着。','window','《借我一晚》？那口气剪掉就不像你了。'],
      ['留最后那句「晚安」。','lamp','《等潮水写完》啊。听到最后的仨人里，有我一个。']],
    p002:['我试了两种起拍。你听，一种只有吉他，一种鼓打得人心口疼。你要哪种？',
      ['吉他，给声音腾点地方。','window','那就让大家先听见你的嗓子。《借我一晚》不用等副歌，主歌第一句就能认出你。'],
      ['我想让全场一起踩下去。','tide','《反向开场》那一下停鼓，我隔壁床都跟着跳。卡点开场，副歌占一半熟练度，给它多留一遍。']],
    p004:['要是台下只坐着一个人，你想把她喊起来，还是陪她慢慢听完？',
      ['让她站起来，跟我跳。','tide','那得让她第一拍就看懂。挑《反向开场》试试，先让方老师看重心，再单排副歌。'],
      ['陪她走完最后一段夜路。','lamp','你这么一说，我想起《等潮水写完》了。别急着唱完，收尾多排一次，镜头还在等你。']]
  };
  const tips={
    p002:'起拍干净，第一句就能听出音色。《借我一晚》先练主歌。',
    p004:'高音总断就先学换气，学会了再自己排副歌。',
    p036:'《反向开场》先练副歌那个急停。卡点开场，副歌占一半。',
    p063:'动作乱先找方老师练重心，步子稳了再自己数拍。',
    p089:'开头有一小段能独自站住，老师才听得出你擅长什么。',
    p012:'早上留两小时给方老师，下午每九十分钟能排一段。想拿 A，三段都得练满。',
    p090:'想靠第一句留下印象，先练主歌，开场直接唱。',
    p038:'只剩九十分钟，就挑最不熟的一段自己排。',
    p058:'主歌再稳也得接得住副歌，别只练第一句。',
    p050:'慢歌也能让人记住。《等潮水写完》的晚安唱完再转身。',
    p070:'《等潮水写完》很吃镜头感，先让方老师帮你找机位。',
    p019:'一段不到 25%，通常剪不进去。别把收尾全留到最后。',
    p052:'选一首开口就像你自己的歌，别藏着长处。',
    p074:'留一句能被人带回家的词，专门把那段练熟。',
    p015:'副歌能让大家跟着动，《反向开场》记得把急停练熟。',
    p071:'唱完别急着转身，我还拍着呢。',
    p001:'只有一小段时间，第一句就要让人听出你是谁。',
    p020:'鼓点已经够响了，舞步得站得住，先跟老师练。',
    p014:'等船的工夫也能练一段。短练留给还没到 25% 的地方。',
    xu:'《借我一晚》听音色。声乐是长处，就让第一句先出来。',
    zhou:'《反向开场》鼓停那拍得记在脚上。课上纠动作，回来自己练副歌。',
    tang:'手脚跟不上先找方老师。动作对了，自己练这首歌才快。',
    chen:'先练收尾。我最想拍你唱《等潮水写完》，最后那声「晚安」，我肯定给你个特写。'
  };
  const active=s=>!s.idx&&!s.theme?.active&&s.phase==='field'&&!s.night&&!s.activeEvent;
  const tip=(s,id)=>active(s)&&Object.hasOwn(tips,id)?tips[id]:'';
  function question(s,id){
    if(!active(s)||G.current(s)||!Object.hasOwn(street,id))return;
    const [text,...answers]=street[id];
    return {text,answers};
  }
  function answer(s,id,i){
    const a=question(s,id)?.answers[i];
    if(!a||![0,1].includes(i))return false;
    const pref=s.song.tastes??={};
    delete pref[id];pref[id]=i;
    return a[2];
  }
  function notes(s){
    const list=[];
    for(const [id,i] of Object.entries(s.song?.tastes||{})){
      if(!Object.hasOwn(street,id)||![0,1].includes(i))continue;
      const [reply,song,text]=street[id][i+1];
      list.unshift({id,song,text,reply});
    }
    for(const source of [s.song?.asked,s.preTalk,s.roommates,s.tableTalk]){
      for(const id of Object.keys(source||{}).reverse()){
        if(!Object.hasOwn(tips,id)||list.some(r=>r.id===id))continue;
        list.push({id,text:tips[id]});
      }
    }
    return list;
  }
  // 相册保留原话。笔记只整理已经聊到的事，不新增存档字段，也不参与结算。
  const subjects={
    p002:'window',p004:'lesson',p036:'tide',p063:'lesson',p089:'window',
    p012:'deadline',p090:'window',p038:'deadline',p058:'grade',p050:'lamp',
    p070:'lamp',p019:'cut',p052:'opening',p074:'highlight',p015:'tide',
    p071:'cut',p001:'window',p020:'lesson',p014:'cut',xu:'window',zhou:'tide',
    tang:'lesson',chen:'lamp'
  };
  const drill=G.training,minutes=T.durations;
  const hints={
    lesson:['上课还是自练？','方老师带练 '+minutes.guidance+' 分钟，基本功 +'+drill.classGain+'，熟练度 +'+drill.classXp+'。\n自己选段练 '+minutes.verse+' 分钟，基本功 +1，熟练度 +'+drill.soloXp+'。'],
    deadline:['查寝前还能练一遍吗？','在练习室，最晚 '+T.stamp(T.END-minutes.guidance)+' 找方老师，或 '+T.stamp(T.END-minutes.verse)+' 开始自练。路上也算时间。'],
    grade:['三段都得练','要拿 A，主歌、副歌、收尾都得练到 100%，导师总分还得有 '+D.top+' 分。'],
    cut:['想把收尾留在正片里','想让收尾播够 4 秒，至少要练到 '+D.cutFloor+'%。能留几秒，还得看现场发挥。'],
    edit:['正片怎么只剩三秒？','三段都没入选，剪辑师会挑表现最好的那一段，留 3 秒。'],
    opening:['开场怎么选？','先唱第一句，主歌占熟练度的 '+G.weights.vocal[0]+'%。卡点起跳，副歌占熟练度的 '+G.weights.dance[1]+'%。'],
    highlight:['哪一句值得多练？','每首歌只有一段影响记忆点评分。认准排练单上标着「记忆点」的那段。']
  };
  // 这几条前三天就能问到。借水之类的闲聊只留在同学录里。
  const topics={p071:['edit'],chen:[null,'edit'],zhou:['highlight'],coach:['opening','grade']};
  function clues(s){
    if(s.idx||s.theme?.active)return [];
    const seen=new Map(),chosen=G.current(s);
    function add(id,source,key){
      if(!key||seen.has(key))return;
      const chart=G.songs.find(q=>q.id===key);
      let hint=hints[key];
      const past=!!(chart&&chosen&&chart!==chosen);
      if(chart){
        const p=D.plans[key],sing=D.opening(key)==='vocal';
        const vocal='先唱第一句 '+p.fit.vocal+' 分',dance='卡点起跳 '+p.fit.dance+' 分';
        const segment=G.labels[p.focus];
        hint=[past?'选歌时聊过《'+chart.title+'》':'《'+chart.title+'》'+(chosen?' · '+segment:'先练'+segment),
          (past?segment+'的':'')+'记忆点在「'+p.moment+'」。',sing?[vocal,dance]:[dance,vocal]];
      }
      if(hint)seen.set(key,{id,source,key,title:hint[0],body:hint[1],fit:hint[2],past});
    }
    const picked=i=>i===0||i===1;
    for(const r of notes(s))if(r.song)add(r.id,'路上',r.song);
    for(const [id,asked] of Object.entries(s.song?.asked||{}).reverse())if(asked===true&&Object.hasOwn(subjects,id))add(id,'排练',subjects[id]);
    for(const [id,k] of Object.entries(s.preTalk||{}))if(picked(k)&&Object.hasOwn(subjects,id))add(id,'练习室',subjects[id]);
    if(picked(s.roommates?.p071?.pick))add('p071','寝室','lesson');
    if(picked(s.roommates?.p015?.pick))add('p015','寝室','tide');
    for(const id of ['p071','p015']){
      const visit=s.roommates?.[id];
      if(picked(visit?.pick)&&picked(visit.follow))add(id,'寝室','deadline');
    }
    for(const [id,k] of Object.entries(s.tableTalk||{}))if(picked(k)&&Object.hasOwn(subjects,id))add(id,'食堂',subjects[id]);
    for(const [id,subjects] of Object.entries(topics)){
      const rows=s.chats?.[id];
      if(Array.isArray(rows))for(const r of rows)if(picked(r?.k)&&picked(r.pick))add(id,'闲聊',subjects[r.k]);
    }
    const list=[...seen.values()];
    // 已定歌后先看这首的笔记，再看练法。保留之前聊过的备选曲目。
    return chosen?list.sort((a,b)=>Number(a.past)-Number(b.past)||Number(b.key===chosen.id)-Number(a.key===chosen.id)):list;
  }
  function chatCaption(s,id,k){
    if(!active(s))return '';
    const key=topics[id]?.[k];
    if(!key||!clues(s).some(r=>r.key===key&&r.id===id&&r.source==='闲聊'))return '';
    return '选曲笔记 · '+({edit:'正片选段',opening:'两种开场',grade:'拿 A 的条件',highlight:'记忆点'})[key];
  }
  function practiceTarget(s){
    const rows=G.rows(s),focus=rows[D.plans[G.current(s).id].focus];
    return focus.value<D.cutFloor?focus:rows.reduce((a,b)=>a.value<=b.value?a:b);
  }
  function nextChoice(s,list,canStudy){
    const chart=G.current(s);
    if(!chart){
      const q=G.songs.find(g=>g.id===list[0]?.key);
      if(!q)return '三首都能免费试听。点「就唱这首」才会定歌。';
      return '先听《'+q.title+'》的'+G.labels[D.plans[q.id].focus]+'。'+D.skills[q.fav]+' '+s.stats[q.fav]+'，建议 '+D.plans[q.id].target+'。';
    }
    const p=D.plans[chart.id],name='《'+chart.title+'》',target=practiceTarget(s);
    if(target.value===100)return name+'三段已满。'+(G.estimate(s).high==='A'?'上场选好开头，接稳六拍，有机会拿 A。':'想冲 A，还得补'+D.skills[chart.fav]+'。');
    const progress=name+target.name+' '+target.value+'%。';
    if(target.value<D.cutFloor)return progress+'再练 '+(D.cutFloor-target.value)+' 点到 '+D.cutFloor+'%，这段才有机会播够 4 秒。';
    if(s.stats[chart.fav]<p.target&&canStudy)
      return name+D.skills[chart.fav]+' '+s.stats[chart.fav]+'，建议 '+p.target+'。可以先找方老师补基本功。';
    return progress+'这段最生疏，再练 '+(100-target.value)+' 点就满了。';
  }
  function plan(s,teacher=false){
    const g=G.current(s),rows=G.rows(s),focus=rows[G.plans[g.id].focus];
    const low=rows.slice().sort((a,b)=>a.value-b.value)[0];
    const next=focus.value<60?focus:low;
    if(low.value>=100){
      const e=G.estimate(s);
      if(e.high!=='A')return '三段都练满了。想拿 A，再补一补'+({vocal:'声乐',dance:'舞蹈',camera:'镜头感'})[g.fav]+'。';
      return '三段都练满了。上场选好开头，别把那六拍抢了。';
    }
    if(s.stats[g.fav]<G.plans[g.id].target-10&&s.energy>=42&&s.clock.minute<=1110)
      return (teacher?'咱俩先练':'还有时间，先找方老师补')+({vocal:'声乐',dance:'舞蹈',camera:'镜头感'})[g.fav]+'，再自己排'+next.name+'。';
    if(s.energy<17||s.clock.minute>1230)return '先歇会儿。下次留九十分钟给'+next.name+'。';
    return (teacher?'这遍你自己试试，':next===focus?'想让人记住这首，':'想多留几秒镜头，')+'先排'+next.name+'。'+next.cue;
  }
  // 寝室里的第二、第三个早晨。对白只看昨天练到了哪里，不自动消费行动。
  function morning(s,d){
    const g=G.current(s);
    if(!g)return (''+Tide.byRole.zhou.name+'从上铺探出头。“耳机借你。先把三首听完，再定也来得及。”');
    const rows=G.rows(s),focus=rows[G.plans[g.id].focus];
    const low=rows.slice().sort((a,b)=>a.value-b.value)[0];
    if(d===2){
      const line={
        window:'你一唱到看台，我就想起你那两本歌谱。',
        tide:'你昨晚做梦都在数拍子。鼓停那下，可得站稳。',
        lamp:'昨晚你唱完那句晚安，寝室真就没声了。'
      }[g.id];
      const ready=focus.value>=60;
      return (''+Tide.byRole.zhou.name+'从上铺探出头。“')+(ready?line:'《'+g.title+'》的'+focus.name+'，今天再唱一遍给我听？')+'”<br><em>还有两天。点熟练度旁的问号，看导师怎么评。</em>';
    }
    if(low.value===100)return (''+Tide.byRole.zhou.name+'在镜子上贴了张纸条。“明天就你一个人站台上。想好怎么开场了吗？”');
    return (''+Tide.byRole.zhou.name+'敲了敲你的耳机。“明天我坐台下。今天，陪你把<em>')+low.name+'</em>听一遍？”<br>录制前最后一天，'+low.name+'熟练度 '+low.value+'%。'+(low.value<D.cutFloor?'练到 '+D.cutFloor+'% 才有机会播够 4 秒。':low.cue);
  }
  return {tip,answer,question,notes,clues,chatCaption,practiceTarget,nextChoice,plan,morning};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CampSongTalk;
