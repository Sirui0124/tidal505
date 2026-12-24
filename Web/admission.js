/* Lightweight first paint. No dependency on WebGL, the level or character rig. */
'use strict';
const Admission=(()=>{
  const {bio,luggage}=CampProfiles,hero=bio.lin,story=LinLines.arrival;
  const start=CampTime.stamp(CampTime.START),finish=CampTime.stamp(CampTime.END);
  const el=id=>document.getElementById(id),home=el('opening'),papers=el('papers');
  const mark='<img src="Web/mark.svg" alt="">';
  const seal=`<svg viewBox="0 0 120 120" class="inkSeal" aria-label="已录取" role="img">
    <defs>
      <filter id="dry" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".54" numOctaves="2" result="n" seed="11"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.1"/></filter>
      <path id="arc" d="M16 63 A44 44 0 1 1 104 63"/>
    </defs>
    <g filter="url(#dry)" fill="currentColor" font-weight="800" text-anchor="middle">
      <g stroke="currentColor" fill="none"><circle cx="60" cy="60" r="55" stroke-width="3"/><circle cx="60" cy="60" r="50.5" stroke-width=".9"/></g>
      <text font-size="11.3" letter-spacing="2"><textPath href="#arc" startOffset="50%">${story.series}</textPath></text>
      <path d="m60 30 2.5 6 6.4.5-5 4.4 1.5 6-5.4-3.4-5.5 3.4 1.4-6-4.8-4.4 6.3-.5z"/>
      <text x="60" y="72" font-size="22" letter-spacing="2">已录取</text>
      <path d="M30 79H90" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <text x="61" y="94" font-size="10" letter-spacing="2">选管组</text>
    </g></svg>`;
  // Name signed with a fountain pen. The paper, ticket and lanyard use CSS geometry.
  const signature=`<svg class="signed" viewBox="0 0 170 60" aria-label="${hero.name}"><text x="80" y="47" transform="rotate(-8 60 40)" text-anchor="middle" fill="#172c54" font-style="italic" font-family="Kaiti SC, STKaiti, serif" font-size="45">${hero.name}</text></svg>`;
  papers.innerHTML=`<div class="fileSet">
    <div class="folio" aria-hidden="true"></div>
    <article class="paper" aria-label="${story.formTitle}">
      <div class="letterhead">${mark}${story.series}<span>学员联　/　${story.file}</span></div>
      <section id="report">
        <h1 tabindex="-1">${story.formTitle}</h1>
        <div class="statement">${story.statement.map(text=>`<p>${text}</p>`).join('')}</div>
        <div class="autograph"><span>学员签名</span><i>${signature}</i>
          <button type="button" data-click="papers" class="signBtn"><svg viewBox="0 0 24 24"><path d="M3 21l1-6L16 3q1.5-1.5 3 0l2 2q1.5 1.5 0 3L9 20ZM14 5l5 5"/></svg><span>${story.signLabel}</span></button>
        </div>
        ${seal}
      </section>
      <section id="schedule" hidden>
        <h1 tabindex="-1">${story.planTitle}</h1>
        <dl class="planLines">
          <div><dt>报到时间</dt><dd>第 1 天　${start}<span>许愿池广场</span></dd></div>
          <div><dt>住宿安排</dt><dd>${hero.room} 寝室<span>${finish} 熄灯查寝</span></dd></div>
          <div><dt>演出安排</dt><dd>第 ${story.event} 天<span>${story.days.at(-1)}</span></dd></div>
        </dl>
        <div class="autograph"><button type="button" id="planBack"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>报到单</button>
          <button type="button" id="goPack" data-click="packCase" class="signBtn">收拾行李<svg viewBox="0 0 24 24"><path d="M3 12h18m-7-7 7 7-7 7"/></svg></button>
        </div>
      </section>
    </article>
    <aside class="pass">
      <div class="lanyard" aria-hidden="true"></div>
      <div class="sleeve">
        <div class="badgeTop">${mark}　登岛证<span>TRAINEE</span></div>
        <div class="idFace"><img src="${hero.image}" alt="${Tide.byRole.lin.name}的入营照片" fetchpriority="high"><b>${hero.no}</b></div>
        <div class="idName"><strong>${hero.name}</strong><span>${hero.age} 岁　${hero.occupation}</span></div>
        <div class="codebars"></div><small>SEA SALT · 505 · ${hero.room} · ${hero.no}</small>
      </div>
      <i class="buckle" aria-hidden="true"></i>
    </aside>
  </div>`;
  const pack=CasePacking,depart=el('depart'),slot=el('return');
  const sheet=el('callSheet'),clock=home.querySelector('.timestamp b');
  const past=el('prologue'),images=[...past.querySelectorAll('.reel img')],copy=past.querySelector('.memory');
  const nav=past.querySelector('.reelNav'),next=el('pastNext');
  let traveling=false,queued='',reply='',frame=0,moments=null,postTimer,inkTimer;
  function leave(){
    if(traveling||home.dataset.page!=='case'||!pack.packed)return;
    if(window.IslandGame?.click)window.IslandGame.click('depart');
    else{
      queued=pack.choice;
      ticket({bag:queued,idx:0},false);
    }
  }
  // The prologue is independent of the simulation and works before WebGL loads.
  // Align the first character of a spoken line with the narration. Keep the
  // closing quote close to full-width punctuation without changing the script.
  const storyLine=text=>text.replace(/^“/,'<span class="leadQuote">“</span>')
    .replace(/([。！？])”/g,'<span class="pairedMark">$1</span>”');
  function page(i){
    if(traveling||i<0)return;
    clearTimeout(postTimer);
    moments?.close();moments=null;
    const scene=story.prologue[i];
    slot.hidden=i!==0;
    if(!scene){
      past.hidden=true;
      nav.append(next);copy.replaceChildren();
      showPaper(false);
      return;
    }
    reply='';frame=i;home.dataset.page='story';past.dataset.shot=String(frame);
    papers.hidden=el('replayStory').hidden=true;past.hidden=false;
    images.forEach((img,j)=>img.classList.toggle('current',j===i));
    if(!scene.reply&&next.parentNode!==nav)nav.append(next);
    if(scene.rival)moments=openMoments(copy,scene,bio,next);
    else{
      copy.innerHTML=`<div class="beatText"><div class="when"><b>${scene.when}</b><i></i>${scene.where}</div>
        <p class="narration">${scene.lines.map(storyLine).join('<br>')}</p>
        <div class="exchange"><p class="voice">${storyLine(scene.quote)}</p></div></div>`;
      if(scene.reply)copy.querySelector('.exchange').append(next);
    }
    el('pastBack').disabled=!i;
    el('pastCount').innerHTML=images.map((_,j)=>'<i class="'+(i===j?'lit':i>j?'seen':'')+'"></i>').join('');
    el('pastCount').setAttribute('aria-label','第 '+(i+1)+' 幕，共 '+images.length+' 幕');
    next.firstElementChild.textContent=scene.reply||(i?'下一幕':'翻开船票');
  }
  function step(delta,rival=false){
    if(past.hidden||home.hidden||traveling||frame+delta<0||(reply&&delta>0))return;
    const sound=window.IslandGame?.audio;
    if(sound){
      if(!sound.enabled&&!sound.name)sound.start();
      sound.cue(delta>0?['ping','tap','phone','ping','tap'][frame]:'tap',.64);
    }
    if(delta>0&&moments){
      const scene=story.prologue[frame];
      reply=rival?'rival':'seat';
      moments.publish(rival?scene.rival:scene.reply);
      // Keep the posted line in its thread long enough to read. No confirmation step.
      postTimer=setTimeout(()=>page(frame+1),1300);
      return;
    }
    page(frame+delta);
  }
  past.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn)moments?.dismiss();
    if(!btn&&e.target.closest('.reelNav'))return;
    if(moments&&(!btn||!['pastNext','pastRival','pastBack','pastSkip'].includes(btn.id)))return;
    btn?.blur();
    if(btn===el('pastSkip'))page(images.length);
    else step(btn===el('pastBack')?-1:1,btn?.id==='pastRival');
  });
  el('replayStory').addEventListener('click',()=>{
    home.classList.remove('accepted');page(0);
  });
  addEventListener('keydown',e=>{
    if(home.hidden||e.altKey||e.ctrlKey||e.metaKey)return;
    const k=e.code;
    if(moments?.key(k)){e.stopImmediatePropagation();return}
    if(past.hidden){
      if(home.dataset.page==='plan'&&['Escape','ArrowLeft'].includes(k)){
        e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)showPaper(false);return;
      }
      const confirm=k==='Enter'||k==='Space';
      if(confirm&&e.target.tagName==='BUTTON')return;
      const browsing=el('bags').dataset.zoom&&(k==='ArrowLeft'||k==='ArrowRight');
      if(!browsing&&!confirm&&k!=='Escape'&&!/^(Digit|Numpad)[1-4]$/.test(k))return;
      e.stopImmediatePropagation();e.preventDefault();
      if(e.repeat)return;
      if(home.dataset.page==='form'&&confirm)sign();
      else if(home.dataset.page==='plan'&&confirm)openCase();
      else if(home.dataset.page==='case')pack.key(k);
      else if(confirm&&traveling&&!el('arrive').hidden)el('arrive').click();
      return;
    }
    if(moments&&/^(Digit|Numpad)[12]$/.test(k)){
      e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)step(1,k.endsWith('2'));return;
    }
    if(!['Space','Enter','ArrowLeft','ArrowRight','Escape'].includes(k))return;
    e.stopImmediatePropagation();
    if(e.target.tagName==='BUTTON'&&(k==='Enter'||k==='Space'))return;
    e.preventDefault();if(e.repeat)return;
    if(k==='Escape')page(images.length);
    else step(k==='ArrowLeft'?-1:1);
  });
  const first=el('report'),agenda=el('schedule'),signBtn=first.querySelector('[data-click="papers"]');
  function showPaper(isPlan){
    const signed=home.classList.contains('accepted');
    papers.hidden=false;
    home.dataset.page=isPlan?'plan':'form';
    first.hidden=isPlan;agenda.hidden=!isPlan;
    papers.querySelector('.paper').setAttribute('aria-label',isPlan?story.planTitle:story.formTitle);
    signBtn.querySelector('span').textContent=signed?'查看安排':story.signLabel;
    signBtn.disabled=false;
    // Moving focus now also prevents a quick Enter from reaching the hidden sheet.
    (isPlan?agenda:first).querySelector('h1').focus({preventScroll:true});
    el('replayStory').hidden=isPlan;
  }
  function reset(){
    clearTimeout(inkTimer);
    traveling=false;queued='';sheet.hidden=true;clock.textContent='23:48';home.classList.remove('accepted');
    pack.clear();el('travel').hidden=el('arrive').hidden=true;
    page(0);
    StarWelcome.cast();
  }
  function sign(){
    if(home.dataset.page!=='form'||traveling)return;
    if(home.classList.contains('accepted')){showPaper(true);return}
    el('replayStory').hidden=true;
    const audio=window.IslandGame?.audio;
    if(audio&&!audio.enabled&&!audio.name)audio.start();
    signBtn.disabled=true;
    home.classList.add('accepted');home.dataset.page='signed';
    inkTimer=setTimeout(()=>{
      if(home.dataset.page!=='signed'||traveling)return;
      showPaper(true);
      audio?.cue('turn',.56);
    },matchMedia('(prefers-reduced-motion: reduce)').matches?0:580);
  }
  function openCase(){
    if(home.dataset.page!=='plan'||traveling)return;
    if(papers.contains(document.activeElement))document.activeElement.blur();
    papers.hidden=true;home.dataset.page='case';pack.open();
  }
  function ticket(s,resume){
    if(traveling)return 0;
    traveling=true;home.dataset.page='ticket';pack.seal(resume);
    el('arrive').hidden=resume||!window.IslandGame?.ready;
    past.hidden=el('replayStory').hidden=papers.hidden=el('intro').hidden=el('bags').hidden=el('return').hidden=true;
    const q=story[s.bag];
    clock.textContent=resume?'23:48':'23:49';
    sheet.hidden=resume;
    if(!resume){
      const first=typeof IslandSeason==='undefined'?null:IslandSeason.ep(s);
      const dates=first?[...first.days,first.event]:[1,2,3,4];
      sheet.innerHTML=`<header>${mark} 海盐505 录制通告<i>初舞台　/　学员联</i></header>
        <div class="shootList">${story.days.map((hint,i)=>`<div><time>第 ${dates[i]} 天</time><b>${hint}</b><span>${['许愿池广场','声乐室 / 练习室','练习室','演播厅'][i]}</span></div>`).join('')}</div>
        <footer><span>${start} 集合　　 ${finish} 熄灯</span><strong>${hero.no}　${hero.name}</strong></footer>`;
    }
    el('travel').hidden=false;
    el('travel').innerHTML=resume?
      `<b>047，欢迎回来。</b>第 ${IslandSeason.day(s)} 天 · ${IslandSeason.ep(s).title}`:
      `<small>潮汐岛　·　入营通知</small><b>明早 ${start}，许愿池广场报到。</b><div>第一阶段　·　准备初舞台</div>`;
    return resume?.28:matchMedia('(prefers-reduced-motion: reduce)').matches?.55:2.4;
  }
  signBtn.addEventListener('click',e=>{e.stopPropagation();sign()});
  el('planBack').addEventListener('click',()=>showPaper(false));
  el('goPack').addEventListener('click',e=>{e.stopPropagation();openCase()});
  depart.addEventListener('click',event=>{event.stopPropagation();depart.blur();leave()});
  reset();
  // The buttons only become actionable once the opening can respond to them.
  el('pastSkip').hidden=nav.hidden=false;
  return {reset,sign,openCase,choose:pack.choose,wear:pack.dress,ticket,get reply(){return reply},
    get look(){return pack.look},get choice(){return pack.choice},get packed(){return pack.packed},
    get queued(){return queued},get page(){return home.dataset.page}};
})();
