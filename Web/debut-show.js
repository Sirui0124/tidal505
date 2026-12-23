/* 用已结算的镜头表重放。这里不再发补贴、抽剪辑或记票。 */
'use strict';
const CampDebutShow=(()=>{
  const D=CampDebut,G=CampSongs,{sq,html}=CampHUD;
  const fmt=v=>v.toLocaleString('zh-CN');
  function open(P,dialog,next,opt,post){
    const {s,audio,ui}=P,r=s.reports[0],a=r.audience,q=r.song,chart=G.current(s);
    const style='panel debutPanel',title='《'+sq(q.title)+'》';
    const master=CampAudio.performance(s),dates=IslandSeason.ep(s);
    const included=a.cuts.filter(c=>c.seconds>0);
    if(!s.episode||typeof s.episode!=='object'||Array.isArray(s.episode))s.episode={};
    const reel=s.episode;
    // 同场等级在这一期定格，之后的主题曲评级和公演都不能改写。
    if(s.league.next===1)reel.grades=FirstEpisode.board(s);
    function recap(){
      P.recut=null;
      Venues.color(P.W.actor.mesh,s.grade,s.equipped,s.look);
      if(reel.endingSeen||s.debutSeen)return feedback();
      CampEpisode.open(P,'feedback',feedback);
    }
    const echo=s.debut?.together?LinLines.firstMeet[s.debut.mentor]?.echo:'';
    const room=()=>{
      P.recut=null;
      audio.track(master.idx,.21,CampAudio.part(master.idx,q.focus),true);
    };
    function critique(){
      room();
      const lines=D.rubric.map((d,i)=>`<div><b>${d.name}</b><strong>${q.values[d.key]}</strong><p>${sq(q.advice[i])}</p></div>`).join('');
      const method=q.method==='average'?'四项取平均，四舍五入':'沿用录制时的计分规则';
      dialog({style,tag:'第 '+dates.event+' 天　·　初舞台　/　方老师点评',
        extra:`<div class="tally">${r.grade}<small>级　${r.skill} 分　${title}</small></div>
          <div class="demoHint">${method}<br>${q.top?D.band:'录制时标准　A ≥ 80　 B ≥ 65　 C ≥ 50'}</div><div class="judges">${lines}</div>
          <div class="demoHint">${D.skills[chart.fav]} ${s.stats[chart.fav]}　·　现场节拍对演绎分 ${q.live>=0?'+':''}${q.live}　·　${q.style==='dance'?'卡点起跳':'先唱第一句'}</div>`,
        options:[opt('看正片',play,'第 '+dates.edit+' 天 · 看看哪几段播出了'),opt(s.debutSeen?'直接看播出反馈':'略过正片，看结局',recap,'第 35 天首次公布顺位')]});
    }
    function feedback(){
      room();s.debutSeen=true;reel.endingSeen=true;delete reel.cue;
      const rows=a.cuts.map(c=>`<div class="${c.seconds?'kept':'omit'}"><b>${G.labels[c.i]}</b><span>${chart.parts[c.i]}${c.i===q.focus?' · 记忆点':''}</span><em>${q.parts[c.i]}%</em><strong>${c.seconds?c.seconds+' 秒':'未播'}</strong></div>`).join('');
      const friend=CampSongTalk.notes(s).find(n=>n.song===q.id);
      const kept=a.cuts[q.focus].seconds>=4;
      let letter='';
      if(friend?.id==='p071'){
        const line=q.id==='lamp'?(kept?'这回听你说「晚安」的可不止仨人了。':'喂，还欠我一声「晚安」呢。'):
          (kept?'听见没？那口气还在。':'下回用我剪的。第一句全留。');
        letter='卢真凑过来　“'+line+'”';
      }else if(friend)letter=CampHUD.sq(s.league.people[friend.id].name)+'发来消息　“'+(kept?'你说的那段，真播了！我给你录下来了。':'我等到字幕都出来了。下回单独演给我看？')+'”';
      const lead=included.reduce((x,y)=>x.quality>=y.quality?x:y);
      const why=lead.seconds===3?'三段都没过剪辑线，只留了最稳的几秒。':
        included.length===3?'三段都过了剪辑线，整首歌的起承转合都在。':
        '留下了'+included.map(c=>G.labels[c.i]).join('和')+'。其余段落'+(a.cuts.filter(c=>!c.seconds).every(c=>q.parts[c.i]<D.cutFloor)?'熟练度没到 '+D.cutFloor+'%。':'在镜头里还不够稳。');
      dialog({style,tag:'第 '+dates.feedback+(' 天　·　初舞台播出反馈　/　047 '+Tide.byRole.lin.name+''),
        extra:`<div class="tally">${r.seconds}<small>秒　${title}　${r.grade} 级</small></div>
          <div class="cutList">${rows}</div><p class="demoHint">${why}<br>${a.cuts[q.focus].seconds>=4?'记忆点播出，带动人气和关注。':a.cuts[q.focus].seconds?'镜头太短，没能把记忆点完整留下。':'记忆点没播，少了一次吸引新粉的机会。'}</p>
          <div class="feed"><div>${sq(r.comments[0])}</div><div>${letter||sq(echo||r.comments[1])}</div></div>
          <div class="fanLine"><span>本期人气<b>${a.popularity} / 100</b></span><span>新增粉丝<b>+${fmt(a.newFans)}</b></span><span>首轮支持票<b>+${fmt(r.support)}</b></span></div>
          <p class="demoHint">观众 ${fmt(a.audienceVotes)} 票 ＋ 新粉 ${fmt(a.newFans)} 票<br>与一公票数合计，第 35 天公布顺位。录制日餐补 +¥${r.fee}</p>`,
        options:[opt('去领主题曲任务',next,post),opt('重看正片',play,r.seconds+' 秒'),opt('回看方老师点评',critique),opt('初舞台回看',()=>CampEpisode.library(P,feedback),'同场节目与个人结局')]});
    }
    function play(){
      let index=-1,offset,timer,cut,leader=0;
      Venues.color(P.W.actor.mesh,'');
      CampEpisode.warm(['booth','closing','afterair']);
      P.mode='recut';ui.toggle('show');P.lastHit=-10;
      function roll(){
        cut=included[++index];
        if(!cut)return recap();
        const begin=CampAudio.part(master.idx,cut.i);
        const end=cut.i===2?master.sec:CampAudio.part(master.idx,cut.i+1);
        // 收尾取最后一句，主歌和副歌从第一句起，绝不跨进被剪去的段落。
        const first=master.lines.find(line=>line[0]>=begin)?.[0]??begin;
        offset=Math.max(begin,Math.min(end-cut.seconds,cut.i===2?master.lines.at(-1)[0]-.2:first-.18));
        timer=CampBeat.clock();audio.track(master.idx,.8,offset,false);
        html('broadcast',`<div class="corner"><img src="Web/mark.svg" alt="">第 ${dates.edit} 天　初舞台正片　·　${G.labels[cut.i]} ${cut.seconds} 秒<em>ON AIR</em></div>
          <div class="trackname"><b>${sq(chart.title)}</b><i>047</i>${Tide.byRole.lin.name}　${index+1} / ${included.length}</div>
          <div class="stageLyric"></div><button class="skip" data-click="skip">看反馈　<kbd>F</kbd></button>`);
      }
      function step(dt){
        if(index<0){leader+=dt;if(leader>=2.65)roll();return}
        const pos=audio.position;
        const elapsed=timer.next(dt,pos==null?null:Math.max(0,pos-offset));
        if(elapsed>=cut.seconds){roll();return}
        const time=offset+elapsed;P.beat=time*master.bpm/60;
        const row=master.lines.findLast(line=>line[0]<=time+.115&&line[0]>=offset-.25);
        const lyric=document.querySelector('#broadcast .stageLyric'),text=row&&time-row[0]<5.3?row[1]:'';
        if(lyric.textContent!==text)lyric.textContent=text;
      }
      P.recut={step,finish:recap};
      if(s.debutSeen)return roll();
      audio.track('rank',.17,0,true);audio.cue('snap');
      html('broadcast',`<div class="epShow epEdit"><div class="epScene">${CampEpisode.shot('booth3')}</div><div class="epShade"></div>
        <div class="epHero"><strong>第 ${dates.edit} 天　/　初舞台正片</strong><h1>节目开播</h1>
          <p>047　${Tide.byRole.lin.name}　·　《${sq(chart.title)}》</p></div></div>
        <button class="skip" data-click="skip">看反馈　<kbd>F</kbd></button>`);
    }
    if(s.debutSeen)feedback();
    else if(!reel.rated)CampEpisode.open(P,'stage',critique);
    else if(['dorm','message','last'].includes(reel.cue))recap();
    else critique();
  }
  return {open};
})();
