/* 初舞台全曲试听。播放器、计分与锁歌仍分别由 CampPlayer 和 CampRehearsal 持有。 */
'use strict';
const CampAudition=(()=>{
  const {dial,icon,symbol,wave,mountSleeve}=CampAuditionArt;
  const skins=new Map([['sea','海盐蓝'],['day','晴光白'],['gold','蓝调放送'],['dusk','晚霞留声']]);
  const pref='tide505.ui.skin.v1',fallback='gold';
  let selected=fallback;
  try{
    const saved=localStorage.getItem(pref);
    if(skins.has(saved))selected=saved;
  }catch{}
  const setSkin=key=>{document.documentElement.dataset.skin=key};
  const palette=`<button class="chooseSkin" type="button" aria-label="试听主题" title="试听主题" aria-haspopup="dialog">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.7 0 2.6-1.6 1.9-3.1-.7-1.6.1-3 1.9-3H18c2 0 3-1.4 3-3.1C21 7.1 17 3 12 3Z"/>
      <g stroke="none" fill="currentColor"><circle cx="7" cy="12" r="1.35"/><circle cx="10" cy="8" r="1.35"/><circle cx="15" cy="8" r="1.35"/></g></svg>
    </button>
    <dialog class="skinPicker" aria-labelledby="skinHeading">
      <h3 id="skinHeading">试听主题</h3>
      ${Array.from(skins,([key,label])=>`<button type="button" class="skinChoice" data-choice="${key}"><i></i>${label}${CampHUD.icon('tick')}</button>`).join('')}
      <div><button type="button" class="cancelSkin">取消</button><button type="button" class="applySkin">应用</button></div>
    </dialog>`;

  function themePicker(root,ui){
    const panel=root.querySelector('.skinPicker'),buttons=panel.querySelectorAll('.skinChoice');
    const trigger=root.querySelector('.chooseSkin');
    let preview=selected;
    function show(key){
      preview=key;setSkin(key);
      for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.choice===key));
    }
    function finish(apply,event){
      if(apply){
        selected=preview;
        try{localStorage.setItem(pref,selected)}catch{ui.note('主题仅本次有效')}
      }
      show(selected);
      panel.close();
      if(event.detail)trigger.blur();
      else trigger.focus({preventScroll:true});
    }
    show(selected);
    trigger.onclick=()=>{
      show(selected);
      panel.showModal();
      panel.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    };
    for(const b of buttons)b.onclick=()=>show(b.dataset.choice);
    panel.querySelector('.applySkin').onclick=e=>finish(true,e);
    panel.querySelector('.cancelSkin').onclick=e=>finish(false,e);
    panel.oncancel=e=>{e.preventDefault();finish(false,e)};
    panel.onclick=e=>{
      if(e.target!==panel)return;
      const r=panel.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)finish(false,e);
    };
    // 浏览主题时屏蔽游戏选项快捷键，避免误选歌曲。
    panel.onkeydown=e=>{
      e.stopPropagation();
      if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      const step=['ArrowUp','ArrowLeft'].includes(e.key)?-1:1;
      const next=buttons[([...skins.keys()].indexOf(preview)+step+buttons.length)%buttons.length];
      show(next.dataset.choice);next.focus({preventScroll:true});
    };
  }
  function panel({chart,bpm,start,grade,opening,basis,notes,parts,total}){
    return `<div class="details">
      <div id="scorePane" class="scorePane">
        <div class="songLead">
          <div class="songHead">
            <h2 class="heading">${chart.title}${wave}</h2>
            <div class="tagline" hidden>初舞台　/　全曲试听　·　${chart.style}　${bpm} BPM</div>
            <div class="trackMeta"><span>${icon('note')}${chart.style}</span><span>${icon('pulse')}${bpm} BPM</span></div>
          </div>
          <div class="say">${chart.line}</div>
        </div>
        ${opening}
        <div class="scoreSheet">
          <div class="debutTrial">${dial(total)}<b><span>试算得分 </span><strong>${total}</strong> 分</b><span>${basis}</span></div>
          <div class="debutBars">${parts.map((r,i)=>`<div>${symbol(i)}<span class="rubricName">${r.name}</span><strong>${r.value}</strong><i style="--v:${r.value}%"></i></div>`).join('')}</div>
        </div>
        ${notes}
      </div>
      <div class="scoreActions">
        <div class="stageBrief">${icon('start')}<b>${start}</b><b>${grade}</b></div>
        <button type="button" id="scoreMore" aria-controls="scorePane"></button>
      </div>
    </div>${palette}`;
  }
  function expand(root,on){
    root.classList.toggle('reading',on);
    for(const el of root.querySelectorAll('.demoHint,.tagline,.debutTrial>span,.gradeLine'))el.hidden=!on;
    for(const el of root.querySelectorAll('.say,.trackMeta,.stageBrief'))el.hidden=on;
    const btn=root.querySelector('#scoreMore');
    btn.setAttribute('aria-expanded',String(on));
    btn.innerHTML=on?icon('back')+'收起说明':icon('info')+'评分说明';
    root.querySelector('.scorePane').scrollTop=0;
  }
  function collapse(){
    const root=document.querySelector('#prompt.audition.reading:not([hidden])');
    if(!root)return false;
    expand(root,false);
    return true;
  }
  function mount(ui){
    const root=document.querySelector('#prompt.audition'),deck=root.querySelector('.recordDeck');
    mountSleeve(deck,deck.querySelector('.recordCover'));
    // 仍然使用通用的回复按钮与执行顺序。把同一份确认后果放到按钮上方。
    const primary=root.querySelector('.reply:not(.back)'),tip=primary.querySelector('small');
    primary.classList.add('primary');
    if(tip){
      tip.id='commitNote';tip.className='commitNote';
      const br=tip.querySelector('br');
      if(br){
        const cost=document.createElement('span');
        while(br.nextSibling)cost.append(br.nextSibling);
        br.replaceWith(cost);
      }
      tip.insertAdjacentHTML('afterbegin',icon('lock'));
      primary.setAttribute('aria-describedby',tip.id);
      primary.parentElement.prepend(tip);
    }
    root.querySelector('#scoreMore').onclick=e=>{
      expand(root,!root.classList.contains('reading'));
      // 鼠标点击后空格继续控制播放，键盘操作则保留焦点。
      if(e.detail)e.currentTarget.blur();
    };
    expand(root,false);
    themePicker(root,ui);
  }
  return {panel,mount,collapse};
})();
