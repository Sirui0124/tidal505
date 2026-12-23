/* 练习单一直跟着人走，只有走到排练点才能上课或消耗时间。 */
'use strict';
const CampRehearsal=(()=>{
  const S=IslandSeason,G=CampSongs,H=CampTheme,L=CampThemeLines,T=CampTime,{html,icon}=CampHUD;
  const D=CampDebut,Chat=CampSongTalk;
  const lessons={vocal:'换气',dance:'重心',camera:'找机位'};
  function ribbon(s){
    if(s.idx||s.night||s.phase!=='field'||S.day(s)===1&&s.arrival&&s.arrival!=='met')return html('setlist','');
    const chart=G.current(s);
    if(!chart)return html('setlist','<button class="score pickScore" data-click="song"><i>♪</i> 初舞台选歌 '+icon('right')+'</button>');
    const course=H.active(s),range=course?'教学 '+(s.date+1)+' / 7 天':'预估 '+G.estimate(s).range+' 级';
    html('setlist',`<button class="score showParts" data-click="song" aria-label="查看排练单"><strong><i>♪</i> ${chart.title}${icon('right')}</strong>
      <small>熟练度<em>${range}</em></small>${G.rows(s).map(q=>`<span>${q.name}<u><i style="width:${q.value}%"></i></u><b>${q.value}%</b></span>`).join('')}</button>
      <button class="scoreHelp" data-click="songhelp" aria-label="熟练度和评级说明" title="熟练度和评级说明">${icon('help')}</button>`);
  }
  function create(P,{ask,field,task,go,opt,back,chatMore}){
    const {audio,ui,dir}=P;
    const home=()=>{audio.track('home',.268,0,true);field()};
    function notebook(leave,page=0){
      const s=P.s,list=Chat.clues(s),count=Math.ceil(list.length/3),esc=CampHUD.sq;
      if(!count)return leave();
      const lines=list.slice(page*3,page*3+3).map(r=>`<div>
        <span><strong>${esc(r.title)}</strong><small>${r.id==='coach'?'方老师':esc(S.names(s,r.id))} · ${r.source}</small></span>
        <p>${esc(r.body)}</p>${r.fit?`<p class="noteFit">舞台适配　<b>${esc(r.fit[0])}</b>　/　${esc(r.fit[1])}</p>`:''}</div>`).join('');
      const chart=G.current(s),canStudy=chart&&S.describe(s,chart.fav,'coach').go;
      const tag=('047　/　'+Tide.byRole.lin.name+'　·　')+list.length+' 条线索'+(count>1?'　　'+(page+1)+' / '+count:'');
      ask({style:'panel musicPanel debutPanel clueBook',tag,title:'选曲笔记',
        extra:`<div class="noteRule">线索只供参考。收集和翻看都不影响分数和排名。</div>
          <div class="noteNow"><b>${chart?'排练进度':'试听建议'}</b>${esc(Chat.nextChoice(s,list,canStudy))}</div>
          <div class="songNotes">${lines}</div>`,
        options:[page+1<count&&opt('往后翻',()=>notebook(leave,page+1)),page>0&&opt('往前翻',()=>notebook(leave,page-1)),back(leave,'合上笔记')]});
    }
    function noteButton(leave){
      const n=Chat.clues(P.s).length;
      return n&&opt('翻选曲笔记',()=>notebook(leave),n+' 条线索 · 仅供参考');
    }
    function preview(s,chart,clip){
      const a=G.outcome(s,undefined,undefined,chart),p=D.plans[chart.id],e=G.estimate(s,chart);
      const start=a.style==='dance'?'卡点起跳':'先唱第一句',grade='导师预估　'+e.range+' 级';
      const opening=`<div class="demoHint"><b>${start}</b>　${p.why}</div>`;
      const basis='四项取平均　·　按上方开场，跳过六拍';
      const notes=`<div class="demoHint">${S.labels[chart.fav]} ${s.stats[chart.fav]} / 建议 ${p.target}　·　记忆点　${G.labels[p.focus]}「${p.moment}」</div>
        <div class="gradeLine"><b>${grade}</b>　随开场和六拍变化<br>${e.full?'三段已满，总分达到 '+D.top+' 分可拿 A':'三段都练到 100%，总分达到 '+D.top+' 分可拿 A'}</div>`;
      // 排练单和试听从同一次试算取数，外观与展开状态不参与计算。
      const parts=D.rubric.map(r=>({...r,value:a.values[r.key]}));
      if(clip)return CampAudition.panel({chart,bpm:Math.round(clip.bpm),start,grade,opening,basis,notes,parts,total:a.total});
      return `${opening}<div class="debutTrial"><b>试算得分 <strong>${a.total}</strong> 分</b><span>${basis}</span></div>
        <div class="debutBars">${parts.map(r=>`<div>${r.name}<strong>${r.value}</strong><i style="--v:${r.value}%"></i></div>`).join('')}</div>${notes}`;
    }
    function choose(next=home,mandatory=false,pending=''){
      const s=P.s;
      if(s.idx)return;
      if(G.current(s)){next();return}
      const notes=Chat.notes(s),preference=notes.find(r=>r.song);
      const first=preference||notes.find(r=>s.song?.asked?.[r.id]);
      function listen(song){
        const clip=CampAudio.album(song.track);
        const action=pending&&S.describe({...s,song:{...s.song,id:song.id}},pending);
        ask({style:'audition',extra:CampPlayer.empty+preview(s,song,clip),
          options:[opt('就唱这首',()=>{
            if(!G.pick(s,song.id))return;
            P.save();audio.cue('ping');next();
          },action?'确认后立即试排，不能换歌<br>'+S.hint(s,action):'确认后不能换歌'),back(()=>choose(next,mandatory,pending),'再听听别的')]});
        P.player.mount(song.track,true,delta=>listen(G.songs[(G.songs.indexOf(song)+delta+G.songs.length)%G.songs.length]));
        CampAudition.mount(ui);
      }
      ask({style:'panel musicPanel recordList',tag:'潮汐505　·　音乐组',title:'初舞台，你唱哪首？',
        text:first?CampHUD.sq(S.names(s,first.id))+'　“'+CampHUD.sq(first.text)+'”':'',
        caption:G.skills.map(k=>S.labels[k]+' '+s.stats[k]).join('　')+'<br>点歌名试听，不花时间。确认选歌后不能更换。',options:[
          ...G.songs.map(q=>({...opt(q.title,()=>listen(q),q.style+' · 偏'+S.labels[q.fav]+(q.id===preference?.song?' · 聊过':'')),
            cover:CampPlayer.cover(q.track),listen:CampPlayer.time(Math.round(CampAlbum[q.track].sec))})),
          noteButton(()=>choose(next,mandatory,pending)),
          !mandatory&&back(home,'等会儿再定')
        ]});
    }
    function help(){
      const s=P.s,chart=G.current(s);
      if(!chart||s.idx||s.phase!=='field')return;
      const course=H.active(s),e=G.estimate(s);
      const rows=G.rows(s),low=rows.slice().sort((a,b)=>a.value-b.value)[0];
      const hint=course?'':!e.full?'先补'+low.name+'，还差 '+(100-low.value)+' 点练满。':e.high==='A'?'三段都满了。上台前看准开场，接稳六拍。':'三段都满了。想冲 A，还要补'+S.labels[chart.fav]+'。';
      ask({style:'panel debutPanel musicPanel scoreGuide',tag:course?'主题曲教学　/　方老师':'初舞台　/　方老师',
        title:'熟练度怎么算？',
        text:course?'旋律和舞步各占四分之一，唱跳连排占一半。':'三条进度合成一项熟练度分。导师把舞台适配、记忆点、演绎能力和熟练度四项取平均，四舍五入后评级。',
        extra:course?'<div class="demoHint">三项都到 60%，考核至少 75 分，就能站前排。<br>跟老师上课补基本功，自己排更快练熟。<br>接住三拍多 1 点，全中多 2 点。</div>':
          `<div class="estimate"><strong>${e.range}</strong><div>现在上台 · 导师预估<br><b>${e.min}–${e.max} 分</b>　看开场和现场六拍</div></div>
          <div class="demoHint"><b>${D.band}</b><br>主歌、副歌、收尾都到 100%，才有机会拿 A。<br>${hint}</div>
          <div class="demoHint">自练 +${G.training.soloXp} 点，方老师上课 +${G.training.classXp} 点、基本功 +${G.training.classGain}。<br>跳过照拿基础值，接住三拍多 1 点，全中多 2 点。</div>`,
        options:[opt('看排练单',open,'对照每段进度'),back(()=>field(),'知道了')]});
    }
    function open(){
      const s=P.s;
      if(s.idx||s.phase!=='field')return;
      if(!G.current(s))return choose();
      const chart=G.current(s),course=H.active(s);
      if(!course){
        const p=D.plans[chart.id];
        ask({style:'panel musicPanel debutPanel',tag:'初舞台　·　第 '+S.ep(s).event+' 天录制',title:'《'+chart.title+'》',text:Chat.plan(s),
          extra:CampPlayer.empty+`<div class="takeSheet">${G.rows(s).map(r=>`<div>${r.name}<span>${r.part}${r.i===p.focus?' · 记忆点':''}</span><em>${r.value}%</em></div>`).join('')}</div>`+preview(s,chart),
          options:[
            opt('去声乐室',()=>{field();go('vocal','vocal')},'自练任一段　90 分钟 · 17 体力'),
            opt('去练习室',()=>{field();go('dance','dance')},'自练任一段　90 分钟 · 17 体力'),
            opt('找方老师',()=>{field();go('coach')},'补基本功　120 分钟 · 25 体力'),
            noteButton(open),back(()=>field(),'收好排练单')]});
        P.player.mount(chart.track);return;
      }
      const caption='主题曲教学　·　第 '+(s.date+1)+' / 7 天';
      const lead='跟方老师练基本功，自己排更容易练熟。第 14 天边唱边跳，连排占一半。';
      ask({style:'panel musicPanel',tag:caption,title:'《'+chart.title+'》',text:lead,
        extra:CampPlayer.empty+'<div class="takeSheet">'+G.rows(s).map(r=>`<div>${r.name}<span>${r.part}${r.i<2?' · '+S.labels[r.key]+' '+s.stats[r.key]:''}</span><em>${r.value}%</em></div>`).join('')+'</div>',
        options:[opt('去声乐室',()=>{field();go('vocal','vocal')},'声乐课 · 自己排'),
          opt('去练习室',()=>{field();go('dance','dance')},'舞蹈课 · 唱跳连排'),
          S.available(s,'chen')&&opt('去练直拍',()=>{field();go('dance','camera')},'镜头课 · 唱跳连排'),
          back(()=>field(),'收好排练单')]});
      P.player.mount(chart.track);
    }
    const guidance=(s,id)=>L.days[s.date]?.[id==='vocal'?'voice':id==='dance'?'dance':'combo'];
    function intro(){
      const s=P.s;
      if(!H.active(s)||s.theme.introduced)return;
      const begin=()=>{
        s.theme.introduced=true;P.save();
      };
      dir.teacher('vocal');audio.track(H.song.track,.37,0,true);
      ask({speaker:L.intro.speaker,tag:'第二幕　·　主题曲教学',text:L.intro.text,
        caption:'镜子前的 090 号叫罗沫。她想找个人，换位时接着唱下一句。',
        options:[opt(L.intro.reply,()=>{begin();audio.track(H.song.track,.445,CampAudio.part(H.song.track,1),true);station('vocal')},'从副歌听起'),
          opt('我先自己试试。',()=>{begin();parts('vocal')},'跟着原唱排'),
          back(()=>{begin();home()},'先去转转')]});
    }
    function coach(){
      const s=P.s,chart=G.current(s);
      if(!chart||s.idx||H.active(s))return;
      dir.teacher('dance');
      const lesson=a=>{
        const k=a.skill;
        return opt(k==='camera'?'跟方老师找机位':'跟方老师练'+lessons[k],()=>task(k,'coach'),S.hint(s,a),!a.go);
      };
      ask({speaker:'方老师',tag:'初舞台　·　《'+chart.title+'》',text:Chat.plan(s,true),
        caption:G.skills.map(k=>S.labels[k]+' '+s.stats[k]).join('　')+'<br>上课主练基本功，自练能更快练熟一段。',
        footer:T.stamp(s.clock.minute)+'　体力 '+s.energy,options:[
          ...S.coachLessons(s).map(lesson),opt('我自己排一段',()=>{dir.dismiss();parts('dance')},'90 分钟　体力 −17　熟练度 +'+G.training.soloXp+'%　单项 +1'),
          chatMore.offer('coach',['接着说排练',coach]),back(home,'我先想想')]});
    }
    function station(id){
      const s=P.s,lesson=lessons[id];if(!lesson)return;
      if(s.idx)return task(id);
      if(!H.active(s)){
        if(G.current(s))parts(id);else choose(()=>parts(id));
        return;
      }
      const a=S.describe(s,id,'coach');
      dir.teacher(id);
      if(audio.name!==H.song.track)audio.track(H.song.track,.29,CampAudio.part(H.song.track,id==='vocal'?1:id==='dance'?0:2),true);
      const topic=L.days[s.date].title;
      ask({speaker:'方老师',tag:a.title+'　·　'+topic,text:guidance(s,id),
        footer:'现在 '+T.stamp(s.clock.minute)+'　体力 '+s.energy,options:[
          opt('跟老师练'+lesson,()=>task(id,'coach'),S.hint(s,a),!a.go),
          opt('自己排《'+H.song.title+'》',()=>parts(id),'分开练，也能边唱边跳'),
          back(home,'我先想想')
        ]});
    }
    function parts(id){
      const s=P.s,rows=G.rows(s),course=H.active(s);
      const label=course?'主题曲自练':'分段排练';
      const tag=label+'　·　'+T.stamp(s.clock.minute)+'　体力 '+s.energy;
      const cost=S.describe(s,rows[0].id);
      ask({style:'panel musicPanel',tag,title:'《'+G.current(s).title+'》',
        text:course?'边跳边唱一遍，还是先把旋律和动作拆开练？':'挑一段。每练一遍，下一次就从另一句开始。',
        caption:course?'先把旋律和舞步练熟，连排会学得更快。':'跳过 +'+G.training.soloXp+' 点　·　接住三拍 +'+(G.training.soloXp+1)+' 点　·　全中 +'+(G.training.soloXp+2)+' 点<br>一段练到 '+D.cutFloor+'% 才有机会在正片里播够 4 秒。',
        options:[...rows.map(q=>{
          const a=S.describe(s,q.id);
          const inc=a.plus[q.key]?'　'+S.labels[q.key]+' +'+a.plus[q.key]:'';
          const price=course?'　'+a.minutes+' 分钟　−'+a.cost+' 体力':'';
          const clip=CampAudio.training(s,a);
          const words=clip?'<br>“'+CampHUD.sq(clip.song.lines[clip.line][1])+'”':'';
          const label=course?q.name+' · '+q.part:q.name+(q.i===D.plans[G.current(s).id].focus?' · 记忆点':'');
          const progress=(course?'':'熟练度 ')+q.value+'% → '+(q.value+a.practice.delta[q.i])+'%';
          return opt(label,()=>task(q.id),a.go?progress+inc+price+words:a.why,!a.go);
        }),course?back(()=>station(id),'回去找老师'):back(()=>field(),'等会儿再练')],
        footer:course?'唱跳连排占考核熟练度的一半':'每段 '+T.span(cost.minutes)+'　体力 −'+cost.cost});
    }
    const cue=id=>H.active(P.s)?guidance(P.s,id):({vocal:'肩膀放松，换口气，再把这句送出去。',dance:'膝盖别锁死，重心跟着鼓点走。',camera:'别追着红灯跑，眼神留在这里。'})[id];
    return {open,help,choose,station,parts,intro,coach,cue,noteButton};
  }
  return {create,ribbon};
})();
