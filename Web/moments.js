/* One offline post. The phone reuses the opening artwork, with no network requests to social apps. */
'use strict';
function openMoments(root,scene,bio,next){
  const me=bio.lin.name,friend=bio.zhou.name;
  const likes=scene.likes.map(name=>`<b>${name}、</b>`).join('');
  const comments=scene.comments.map(([name,text])=>`<p><b>${name}</b>：${text}</p>`).join('');
  const heart='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21C8 17.6 2 13.8 2 8.1 2 2.7 8.9 1.3 12 6c3.1-4.7 10-3.3 10 2.1 0 5.7-6 9.5-10 12.9Z"/></svg>';
  const photoNames=['下播后的麦克风','潮汐505 的入营信','刚打开的行李箱'];
  const image=i=>`<span class="snap snap${i}" role="img" aria-label="${photoNames[i]}"></span>`;
  root.innerHTML=`<div class="momentStack">
    <article class="momentPost" aria-label="朋友圈">
      <header class="momentTop">
        <time>${scene.when}</time><strong>朋友圈</strong>
        <svg aria-hidden="true" viewBox="0 0 64 16">
          <path fill="currentColor" stroke="none" d="M1 11h2v4H1zm4-3h2v7H5zm4-3h2v10H9zm4-3h2v13h-2z"/>
          <path d="M20 5q7.5-6.5 15 0m-12 3.5q4.5-4.2 9 0m-6 3.3q1.5-1.2 3 0"/>
          <rect x="41" y="2.2" width="19" height="11.5" rx="2" stroke-width="1.4"/>
          <rect x="43" y="4.2" width="13" height="7.5" rx="1" fill="currentColor" stroke="none"/><path d="M63 6.5v3"/>
        </svg>
      </header>
      <div class="momentBody">
        <div class="portraitLin" aria-hidden="true"></div>
        <div class="momentText">
          <strong>${me}</strong>
          <p class="narration">${scene.lines[0]}</p>
          <div class="snapshots">${photoNames.map((name,i)=>`<button type="button" aria-label="查看照片，${name}" data-snap="${i}">${image(i)}</button>`).join('')}</div>
          <div class="postMeta">
            <span>刚刚</span>
            <button type="button" class="postMore" aria-label="点赞或评论" aria-expanded="false" aria-controls="momentTools"><i></i></button>
            <div class="momentTools" id="momentTools" hidden>
              <button type="button" data-social="like" aria-pressed="false">${heart}<span>赞</span></button>
              <button type="button" data-social="reply"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v13H10l-5 4v-4H3z"/></svg>评论</button>
            </div>
          </div>
        </div>
        <div class="comments">
          <div class="likes" role="group" aria-label="点赞名单">
            ${heart}<div>${likes}<b aria-label="${scene.where}">${friend}</b><b class="selfLike" hidden>、${me}</b></div>
          </div>
          <div class="messages">${comments}</div>
          <p class="voice"><b>${friend}</b>：${scene.quote}</p>
          <p class="sentComment" hidden><b>${me}</b><i>回复</i><b>${friend}</b>：<span></span></p>
        </div>
      </div>
    </article>
    <div class="exchange" role="group" aria-label="回复${friend}">
      <div><small id="seatGain">${scene.seatHint}</small></div>
      <div><button type="button" id="pastRival" aria-describedby="rivalGain">${scene.rival}</button><small id="rivalGain">${scene.rivalHint}</small></div>
    </div>
  </div>
  <aside class="oldFriend">
    <div class="when"><b>${friend}</b><i></i>${scene.relation}</div>
    <p>${scene.lines[1].replace(scene.agency,agency=>`<span>${agency}</span>`)}</p>
  </aside>
  <dialog class="momentZoom" aria-label="查看朋友圈照片">
    <button type="button" aria-label="上一张" data-shift="-1"><svg viewBox="0 0 24 24"><path d="m16 4-8 8 8 8"/></svg></button>
    <button type="button" aria-label="关闭照片" class="closePhoto">${image(0)}<i aria-hidden="true">×</i></button>
    <button type="button" aria-label="下一张" data-shift="1"><svg viewBox="0 0 24 24"><path d="m8 4 8 8-8 8"/></svg></button>
  </dialog>`;
  const find=s=>root.querySelector(s),stack=find('.momentStack'),zoom=find('.momentZoom');
  const choices=find('.exchange'),more=find('.postMore'),tools=find('.momentTools');
  const sent=find('.sentComment');
  choices.firstElementChild.prepend(next);
  next.setAttribute('aria-describedby','seatGain');
  const preview=find('.closePhoto');
  let at=0,touch=null;
  function photo(i){
    at=(i+photoNames.length)%photoNames.length;
    window.IslandGame?.audio?.cue('tap',.37);
    // Keep the original pointer target alive until the browser delivers touchend.
    const slide=preview.firstElementChild;
    slide.className='snap snap'+at;slide.setAttribute('aria-label',photoNames[at]);
  }
  function menu(show){
    tools.hidden=!show;more.setAttribute('aria-expanded',String(show));
  }
  stack.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(btn===more){menu(tools.hidden);return}
    menu(false);
    if(!btn||!sent.hidden)return;
    if(btn.hasAttribute('data-snap')){
      photo(+btn.dataset.snap);zoom.showModal();
    }else if(btn.dataset.social==='like'){
      const self=find('.selfLike');
      self.hidden=!self.hidden;
      btn.lastElementChild.textContent=self.hidden?'赞':'取消';
      btn.setAttribute('aria-pressed',String(!self.hidden));
      find('.likes').classList.toggle('liked',!self.hidden);
      more.focus({preventScroll:true});
    }else if(btn.dataset.social==='reply'){
      next.focus({preventScroll:true});
      choices.classList.remove('highlight');void choices.offsetWidth;
      choices.classList.add('highlight');
    }
  });
  // Mobile browsers can suppress the click immediately following a swipe.
  // Handle both taps and swipes on finger release, and cancel the synthetic click.
  function activate(target){
    const shift=target.closest('[data-shift]');
    if(shift)photo(at+Number(shift.dataset.shift));
    else zoom.close();
  }
  zoom.addEventListener('touchstart',e=>{
    touch=e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  zoom.addEventListener('touchcancel',()=>{touch=null});
  zoom.addEventListener('touchend',e=>{
    if(!touch||e.changedTouches[0].identifier!==touch.identifier)return;
    if(e.cancelable)e.preventDefault();
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
    touch=null;
    if(Math.abs(dx)>=Math.max(32,preview.clientWidth*.12)&&Math.abs(dx)>Math.abs(dy)){
      photo(at+(dx<0?1:-1));
    }else if(Math.hypot(dx,dy)<16)activate(e.target);
  },{passive:false});
  zoom.addEventListener('click',e=>activate(e.target));
  return {
    dismiss(){menu(false)},
    key(k){
      if(zoom.open){
        if(k==='ArrowLeft'||k==='ArrowRight')photo(at+(k==='ArrowLeft'?-1:1));
        return true;
      }
      if(!tools.hidden&&k==='Escape'){menu(false);more.focus({preventScroll:true});return true}
      return false;
    },
    publish(text){
      menu(false);
      sent.querySelector('span').textContent=text;
      sent.hidden=false;
      stack.classList.add('sent');
      stack.querySelectorAll('button').forEach(b=>b.disabled=true);
    },
    close(){
      if(zoom.open)zoom.close();
      next.disabled=false;next.removeAttribute('aria-describedby');
    }
  };
}
