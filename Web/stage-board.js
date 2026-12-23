// 比赛公告板与选角页共用 ShadowRoot。赛程按存档读取，浏览海报不改变玩家的阶段。
'use strict';
function installStageBoard(root){
  const page=document.createElement('template');
  page.innerHTML=`<style>
*,*::before,*::after{box-sizing:border-box}
p,h2,h3,button{margin:0;padding:0}
button{font:inherit;color:inherit;background:transparent;border:none;cursor:pointer;appearance:none}
svg{display:block;stroke:currentColor;fill:none;stroke-width:2}
[hidden]{display:none!important}
#notice{
  --gold:#ffdf72;--ink:#061626;--soft:rgb(255 255 255/.82);
  --mx:4vw;--my:5dvh;--rim:clamp(9px,1.45dvh,22px);
  --leftPad:max(4.6vw,env(safe-area-inset-left,0px));--rightPad:max(4.6vw,env(safe-area-inset-right,0px));
  --cap:clamp(48px,10dvh,120px);--rail:clamp(72px,15dvh,184px);
  --size:clamp(15px,min(1.62vw,2.88dvh),36px);
  position:fixed;isolation:isolate;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;
  margin:0;padding:0;color:white;background:transparent;border:0;overflow:hidden;pointer-events:auto;
  font:400 var(--size)/1.5 var(--ui-type);text-align:left;animation:none;
  text-shadow:0 .08em .32em #00112575;font-variant-numeric:tabular-nums;
}
#notice::backdrop{background:rgb(2 12 21/.35);backdrop-filter:blur(3px)}
/* 支架、外框和玻璃内沿。屏幕大小独立于场景镜头。 */
#notice::before{
  content:"";position:absolute;inset:auto var(--mx) 0;height:calc(var(--my) + 2px);
  background:linear-gradient(90deg,transparent 15%,#080f17 15%,#434e56 15.3%,#242e35 15.8%,#151c23 18%,#060a10 18.6%,
    transparent 18.6% 81.4%,#080f17 81.4%,#434e56 81.7%,#242e35 82.2%,#151c23 84.4%,#060a10 85%,transparent 85%);
}
#notice .housing{
  position:absolute;inset:var(--my) var(--mx);border-radius:calc(var(--rim)*.83);
  background:linear-gradient(145deg,#3d4750 0%,#11171d 14%,#080e15 53%,#222931 90%,#11161d);
  box-shadow:inset 0 2px 1px #e4f4ff87,inset 0 -2px 1px #000,0 0 0 1px #080d13,0 1dvh 4dvh #0009;
}
#notice .housing::after{
  content:"";position:absolute;bottom:calc(var(--rim)*.56);right:3.5%;height:max(2px,.27dvh);aspect-ratio:3;
  border-radius:4px;background:#edf8ff;box-shadow:0 0 .5em #daeaff91;
}
#notice .screen{
  position:absolute;isolation:isolate;inset:var(--rim) var(--rim) calc(var(--rim)*1.55);
  padding:max(0px,env(safe-area-inset-top) - var(--my) - var(--rim)) var(--rightPad)
    max(0px,env(safe-area-inset-bottom) - var(--my) - var(--rim)*1.55) var(--leftPad);
  border-radius:2px;background:var(--ink);overflow:hidden;box-shadow:0 0 0 2px #03080e,0 1px 2px 2px #ffffff29;
  display:grid;grid-template-rows:var(--cap) minmax(0,1fr) var(--rail);grid-template-columns:58% 1fr;
}
#notice .screen::after{
  content:"";position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 1px 10px #0007;
  background:linear-gradient(118deg,#e2f4ff0d,transparent 24%,transparent 76%,#cee3ff0a 76.1%,transparent);
}
#notice :is(b,h2,h3){font-weight:700}
#notice :is(svg,button){flex:none}
#notice button{min-height:44px;touch-action:manipulation}
#notice button:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
#photos,#photos::after,.livePhoto{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#photos{z-index:-1;overflow:hidden}
#photos::after{
  content:"";background:
    linear-gradient(0deg,#03111f 0%,#031323f0 12%,#061322ad 27%,transparent 49%),
    linear-gradient(90deg,#0517289c 0%,#041322c9 30%,#041322aa 51%,transparent 66%);
}
.livePhoto{object-fit:cover;object-position:66% 28%;opacity:0}
.livePhoto.lit{opacity:1}
#notice .boardHeader{display:flex;align-items:center;grid-column:1/-1;gap:.55em;align-self:center}
#notice .showMark{width:1.65em;height:1.45em}
#notice-title{font-size:1.1em;letter-spacing:.04em}
#notice .rosterStat{display:flex;align-items:center;color:var(--soft);font-size:.88em;gap:.36em;line-height:1.25;
  border-left:1px solid #ffffff54;padding-left:1.18em;margin-left:.66em}
#notice .rosterStat svg{width:1.55em;margin:0 .28em}
#dismiss{display:grid;place-items:center;margin-left:auto;color:white;background:#03152970;backdrop-filter:blur(6px);
  border:1px solid #fffb;border-radius:50%;width:max(44px,2.25em);aspect-ratio:1}
#dismiss svg{width:1.15em;height:1.15em}
#dismiss:hover{background:#031529bd}
#notice .scroll{
  grid-column:1;grid-row:2;position:relative;min-height:0;align-self:stretch;
  display:flex;flex-direction:column;align-items:flex-start;justify-content:space-evenly;
  overflow:auto;scrollbar-width:thin;overscroll-behavior:contain;touch-action:pan-y;
}
#notice .scroll>*{flex:none}
#notice .bill{width:100%}
#notice .concertTitle{display:flex;gap:1.12em;align-items:center;margin:0 0 1.15em}
#notice .concertTitle h3{font-size:min(6.1vw,10.2dvh);letter-spacing:.025em;line-height:1.14}
#notice .category{display:grid;line-height:1.4;gap:.2em;border-left:1px solid #fff6;padding-left:1.12em}
#notice .regulations{width:97%;line-height:1.6;text-wrap:pretty}
#notice .regulations p:has(b){display:grid;grid-template-columns:4.95em 1fr;gap:.55em}
#notice .regulations span{min-width:0;text-wrap:balance}
#notice .regulations span+span{display:block}
#notice .regulations b{white-space:nowrap}
#result{margin-top:.5em}
#notice .sideShow{width:97%;border-top:1px solid #d3e9f34f;padding:.95em 0 .15em;min-height:4.8em}
#notice .sideTitle,#recruit,#notice .sideTitle small,#tryout{
  display:flex;align-items:center;gap:.52em
}
#notice .sideTitle h3{font-size:1em;letter-spacing:.045em}
#notice .sideTitle>svg{width:1.26em;height:1.26em}
#notice .sideTitle small{margin-left:auto;color:var(--soft);font-size:.88em;gap:.36em}
#notice .sideTitle small svg{width:1.1em;height:1.1em}
#recruit{gap:.55em;min-height:max(44px,2.48em);margin-top:.24em}
#recruit time{min-width:4.95em;font:inherit;color:inherit;font-weight:700;white-space:nowrap;margin:0}
#recruit strong{font-weight:inherit}
#submission,#tryout{margin-left:auto;white-space:nowrap;font-weight:700}
#submission:empty{display:none}
#tryout{gap:.3em;padding-inline:.85em;border:1px solid #fffd;border-radius:.21em;background:#08111d61}
#tryout:hover{background:#fff;color:var(--ink)}
#tryout svg{width:.67em;height:1em;stroke-width:2.8}
#schedule{grid-column:1/-1;grid-row:3;display:grid;grid-template-columns:repeat(6,1fr);position:relative;isolation:isolate;align-self:stretch}
#schedule::before{content:"";position:absolute;left:0;right:0;top:16%;height:1px;
  background:linear-gradient(90deg,transparent,#c4dfefa6 6% 94%,transparent);z-index:-1}
#schedule button{position:relative;text-align:center;color:white;display:flex;flex-direction:column;align-items:center;
  justify-content:flex-start;gap:.15em;padding-top:calc(var(--rail)*.16 + .85em);line-height:1.35}
#schedule b{letter-spacing:.04em}
#schedule span{font-size:.88em;color:var(--soft)}
#schedule i{position:absolute;top:16%;left:50%;width:.55em;height:.55em;
  transform:translate(-50%,-50%) rotate(45deg);background:#081b2b;border:1.5px solid #d0e0e9}
#schedule [aria-current] i{background:white;border-color:white}
#schedule [aria-pressed=true],#schedule [aria-pressed=true] span{color:var(--gold)}
#schedule [aria-pressed=true] i{width:1.35em;height:1.35em;background:var(--gold);border:0;transform:translate(-50%,-50%);
  clip-path:polygon(50% 0,61% 38%,100% 50%,61% 62%,50% 100%,39% 62%,0 50%,39% 38%)}
#schedule [aria-pressed=true]::before{content:"";position:absolute;inset:16% 0 0;
  background:radial-gradient(ellipse at 50% 0%,#ffdf721d,transparent 70%);border-top:2px solid var(--gold)}
#schedule button:focus-visible{outline:none}
#schedule button:focus-visible b{text-decoration:underline;text-underline-offset:.17em;text-decoration-color:currentColor;text-decoration-thickness:1px}
#schedule button:focus-visible[aria-pressed=true] b{text-decoration:none}
@media (hover:hover){#schedule button:hover b{color:#fff;filter:drop-shadow(0 0 .6em #ffe79896)}}
@media (prefers-reduced-motion:no-preference){
  .livePhoto{transition:opacity .3s ease-out}
}
@media (min-aspect-ratio:2/1){
  .livePhoto{object-position:65% 17%}
}
@media (max-aspect-ratio:3/2){
  .livePhoto{object-position:58% top}
}
@media (max-height:580px),(max-width:1000px){
  #notice{--mx:1.8vw;--my:2.5dvh;--rim:clamp(4px,1.42dvh,8px);
    --leftPad:max(3vw,env(safe-area-inset-left,0px));--rightPad:max(3vw,env(safe-area-inset-right,0px));
    --size:clamp(15px,min(2vw,4dvh),20px);--rail:clamp(59px,16dvh,85px);
    --cap:max(44px,11.4dvh)}
  #notice .screen{grid-template-columns:59% 1fr}
  #notice .regulations{line-height:1.43}
  #notice .regulations p:has(b){grid-template-columns:4.8em 1fr}
  #result{margin-top:.29em}
  #notice .concertTitle{gap:.85em;margin:0 0 .71em}
  #notice .category{padding-left:.85em;gap:0;line-height:1.3}
  #notice .concertTitle h3{font-size:min(6.3vw,10.5dvh)}
  #notice .sideShow{padding:.52em 0 0;min-height:4.15em}
  #recruit{margin-top:0;gap:.55em}
  #dismiss{border:0;background:transparent;backdrop-filter:none;position:relative;isolation:isolate}
  #dismiss::before{content:"";inset:4px;position:absolute;z-index:-1;background:#0014289c;border:1px solid #fffb;border-radius:50%}
  #schedule button{padding-top:calc(var(--rail)*.16 + .68em);gap:.06em}
}
@media(max-width:710px),(max-height:365px){
  #notice{--size:14px;--rail:55px;--mx:1.2vw;--my:1.9dvh;--rim:4px}
  #notice .screen{grid-template-columns:64% 1fr}
  #notice .regulations{font-size:1em;line-height:1.37;letter-spacing:0}
  #notice .regulations p:has(b){display:block}
  #notice .regulations span{display:inline;text-wrap:pretty}
  #notice .regulations span+span{display:inline}
  #notice .regulations p:has(span span){display:grid;grid-template-columns:4.75em 1fr;gap:.4em}
  #notice .regulations p:has(span span) b{margin-right:0}
  #notice .regulations span span+span{display:block}
  #notice .regulations b{margin-right:.52em}
  #notice .concertTitle h3{font-size:min(6.4vw,10.2dvh)}
  #notice .concertTitle{margin:0 0 .5em;gap:.7em}
  #notice .category{padding-left:.7em}
  #notice .sideShow{padding-top:.38em;min-height:3.2em}
  #recruit:not(:has(#tryout:not([hidden]))){min-height:2em}
  #tryout{padding-inline:.58em}
  #schedule button{line-height:1.28}
}
@media(orientation:portrait){#notice[open]{display:none}#notice::backdrop{background:transparent}}
</style>
<dialog id="notice" aria-labelledby="notice-title">
  <div class="housing"><div class="screen">
  <div id="photos" aria-hidden="true"></div>
  <div class="boardHeader">
    <svg class="showMark" viewBox="0 0 53 44" aria-hidden="true">
      <path fill="currentColor" stroke="none" d="M27 1Q27 19 44 18Q27 23 22 42Q22 25 5 25Q23 20 27 1M46 0Q46 7 53 7Q45 9 44 16Q44 9 37 9Q45 7 46 0"/>
      <path d="M13 19C-24 49 53 21 47 14" stroke-width="2.2"/>
    </svg>
    <h2 id="notice-title">比赛公告板</h2>
    <div class="rosterStat">101 位学员 <svg viewBox="0 0 34 12" aria-hidden="true"><path d="M1 6h30l-6-5M31 6l-6 5"/></svg> 11 个出道位</div>
    <button id="dismiss" type="button" aria-label="收起公告板" title="收起公告板（Esc）"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg></button>
  </div>
  <div class="scroll">
    <section class="bill" aria-live="polite" aria-atomic="true">
      <div class="concertTitle">
        <h3 id="showname"></h3>
        <div class="category">
          <span><span id="showday"></span> · <span id="kind"></span></span>
          <b id="noCut">本轮不淘汰</b>
        </div>
      </div>
      <div class="regulations"><p id="ruletext"></p><p id="result"></p></div>
    </section>
    <section class="sideShow">
      <div class="sideTitle">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h5L19 4v15L8 14H3zM8 10v4M6 14l2 7h3l-2-6M22 9v5"/></svg>
        <h3>小考和营内活动</h3>
        <small><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg><span id="locked"></span></small>
      </div>
      <div id="recruit"><time></time><strong></strong><span id="submission"></span><button id="tryout" type="button">去试音<svg viewBox="0 0 14 20" aria-hidden="true"><path d="M3 3l7 7-7 7"/></svg></button></div>
    </section>
  </div>
  <div id="schedule" role="group" aria-label="六场比赛"></div>
  </div></div>
</dialog>`;
  root.append(page.content);
  return makeBoard;
  function makeBoard(){
    const [debut,first,second,third,last]=IslandSeason.editions;
    const theme=CampTheme.edition;
    const select=id=>root.getElementById(id);
    const dialog=select('notice'),sheet=select('schedule');
    const rank=e=>'第 '+e.rank+' 天公布顺位，前 '+e.cut+' 名晋级。';
    const rows=[
      [debut,'初舞台','个人表演','第 1 天报到选曲，随后自行练习和彩排，直到第 4 天导师评级。',
        '第 5–6 天正片播出，看观众首次投票反馈，票数将累计到一公后的首轮淘汰。'],
      [theme,'主题曲','全营考核','第 7 至 13 天，全营学同一首《第五拍》。',
        '第 14 天交一条边唱边跳的考核视频。考核决定主题曲 MV 的前、中、后排站位。这里不淘汰，也不分班。'],
      [first,'一公','第一次公演','第 16 天首次组队，找两名队友。第 19、21 天合练，开拍前投票选中心位。',rank(first)],
      [second,'二公','第二次公演','第 38 天选表演方向和搭档。第 45、49 天排练，唱得更稳，还是跳得更齐？',rank(second)],
      [third,'三公','第三次公演','第 60 天采集岛上的声音。第 67、70 天排练，试着把浪声编进原创舞台。',rank(third)],
      [last,'决赛','成团之夜','第 82 天准备个人秀，第 85、88 天彩排，和留下来的学员完成最后一场演出。',
        '第 '+last.event+' 天公布成团名单，前 '+last.cut+' 名出道。']
    ];
    const panels=rows.map((_,i)=>{
      const photo=new Image();
      photo.alt='';photo.decoding='async';photo.className='livePhoto';
      const [src,n]=[[StagePhotos[0],null],['record',1],['onstage',1],['onstage',2],['onstage',3],['record',0]][i]
      if(n!==null){
        photo.style.width='200.3%';photo.style.height='200.3%';photo.style.left=-(n%2)*100.25+'%';photo.style.top=-Math.floor(n/2)*100.25+'%'
        photo.style.objectPosition=(n%2?'80%':'20%')+' '+(n>=2?'80%':'20%')
      }
      photo.src=n===null?src:'Web/Open/'+src+'.png';
      select('photos').append(photo);return photo;
    });
    const day=value=>'第 '+value+' 天';
    let round=0;
    function show(index){
      const [stage,label,title,text,note]=rows[index];
      for(const [i,btn] of [...sheet.children].entries()){
        btn.setAttribute('aria-pressed',String(i===index));
        if(i===round)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current');
        panels[i].classList.toggle('lit',i===index);
      }
      select('showday').textContent=day(stage.event);
      select('showname').textContent=label;
      select('kind').textContent=title;
      select('noCut').hidden=index!==0;
      function copy(id,value){
        const el=select(id);
        const date=value.match(/^第 [\d– 至]+ 天/);
        if(!date){el.textContent=value;return}
        const when=document.createElement('b'),body=document.createElement('span');
        when.textContent=date[0].replace(' 至 ','–');
        const detail=value.slice(date[0].length).replace(/^，/,'');
        if(index===0){
          // 按停顿分两行。短屏仍能自然连排。
          const cut=detail.lastIndexOf('，')+1;
          for(const phrase of [detail.slice(0,cut),detail.slice(cut)]){
            const line=document.createElement('span');line.textContent=phrase;body.append(line);
          }
        }else body.textContent=detail;
        el.replaceChildren(when,body);
      }
      copy('ruletext',text);copy('result',note);
      select('recruit').hidden=index>1;
      select('locked').textContent=index>1?'后续解锁':'更多活动后续解锁';
      dialog.querySelector('.scroll').scrollTop=0;
    }
    rows.forEach(([e,label],i)=>{
      const btn=document.createElement('button');
      btn.type='button';
      btn.innerHTML='<i aria-hidden="true"></i><b>'+label+'</b><span>'+day(e.event)+'</span>';
      btn.onclick=()=>show(i);
      btn.onkeydown=event=>{
        const deltas={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1};
        if(!deltas[event.key]&&!['Home','End'].includes(event.key))return;
        event.preventDefault();event.stopPropagation();
        const k=event.key==='Home'?0:event.key==='End'?rows.length-1:(i+deltas[event.key]+rows.length)%rows.length;
        show(k);sheet.children[k].focus({preventScroll:true});
      };
      sheet.append(btn);
    });
    // 看屏幕时隐藏场景提示，关闭后沿用对话或自由行走原来的显示状态。
    const scene=root.host.parentElement;
    dialog.addEventListener('close',()=>scene.classList.toggle('readingBoard',dialog.open));
    select('dismiss').onclick=()=>dialog.close();
    return (active,s,openAudition)=>{
      const card=select('recruit'),part=s.theme?.submission,open=CampTheme.canAudition(s);
      const closed=IslandSeason.day(s)>=theme.event&&!open;
      card.querySelector('time').textContent=CampTheme.auditionDates;
      card.querySelector('strong').textContent=part||closed?'主题曲片头试音':'招募主题曲片头试音';
      select('submission').textContent=part?'已交'+part:closed?'已截止':'';
      select('tryout').hidden=!open;
      round=active;show(active);
      select('tryout').onclick=()=>{dialog.close();openAudition()};
      dialog.showModal();scene.classList.add('readingBoard');
      sheet.children[active].focus({preventScroll:true});
    };
  }
}
