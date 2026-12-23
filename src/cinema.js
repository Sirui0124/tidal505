/* The public screens are pure projections of the supplied 505 view.
 * Local review flow, storage policy and model loading live in other files.
 * A host can use individual methods without mounting the review application. */
(() => {
  'use strict'
  const {safe:e,icon:i,time}=window.FifthBeatGraphics
  const actions=(xs,cls='film-buttons')=>`<div class="${cls}">${xs.join('')}</div>`
  const cmd=(op,label,options={})=>{
    const {id='',ico='arrow',style='line',disabled=false,info=''}=options
    return `<button type="button" class="f-command ${e(style)}" data-op="${e(op)}" data-id="${e(id)}" ${disabled?'disabled':''}>
      <span>${e(label)}${info?`<small>${e(info)}</small>`:''}</span>${ico?i(ico):''}</button>`
  }
  const icon=(op,label,ico,extra='',id='')=>`<button type="button" data-op="${e(op)}" data-id="${e(id)}" class="f-icon ${e(extra)}" aria-label="${e(label)}" title="${e(label)}">${i(ico)}</button>`
  const mark=()=>`<span class="f-brand"><img alt="" src="assets/tide.svg">潮汐 <b>505</b></span>`
  const id=(p)=>({player:0,g001:1,g002:2})[p?.id]
  const gallery={"g003":["g003_g004.png",0],"g004":["g003_g004.png",1],"g005":["g005_g006.png",0],"g006":["g005_g006.png",1],"g007":["g007_g008.png",0],"g008":["g007_g008.png",1],"g009":["g009_g010.png",0],"g010":["g009_g010.png",1],"g011":["g011_g012.png",0],"g012":["g011_g012.png",1]}
  const image=(p,css='')=>{
    const panel=gallery[p?.id]
    if(panel){
      return `<span class="s5-studio" data-art="${e(p.id)}" aria-hidden="true"><img src="assets/portraits/${panel[0]}" data-side="${panel[1]}" alt="" draggable="false"></span>`
    }
    return id(p)===undefined?'':`<span class="f-portrait ${css}" data-frame="${id(p)}" aria-hidden="true"></span>`
  }
  function utilities(prefs,d){
    const off=prefs.muted||!prefs.volume
    return `<div class="f-utils">
      ${icon('mute',off?'打开声音':'静音',off?'mute':'volume','sound-state')}
      ${icon('settings','设置','settings')}
      ${d.fullscreen?icon('fullscreen',document.fullscreenElement?'退出全屏':'全屏','full'):''}
    </div>`
  }
  const head=(d,p,label,{back=true,extra='',brand=false}={})=>`<header class="f-head">
    ${back?icon('back','返回','back'):''}${brand?mark():''}
    <h1 tabindex="-1">${e(label)}</h1>${extra}${utilities(p,d)}</header>`
  function title(d,p){
    return `<div class="f-title-shot" aria-hidden="true"></div>
      <header class="f-head"><img class="f-emblem" src="assets/tide.svg" alt="潮汐505"><span class="f-season">第五季　·　女生季</span>${utilities(p,d)}</header>
      <section class="f-opening">
        <div class="f-beatword">TIDAL　/　SEASON 05</div>
        <h1 tabindex="-1" class="f-logotype"><span>潮汐</span> <b>505</b></h1>
        <p>潮声起了。<br>这一回，换我先唱。</p>
        <div class="f-enter"><button class="f-command gold" data-earphone type="button"><span>进入第五季<small>101 人入营　·　11 席成团</small></span>${i('arrow')}</button></div>
      </section>
      <div class="ear-entry">
        ${d.resume?cmd('reset','重开旧版',{style:'quiet',ico:'again'}):''}
        ${cmd(d.resume?'resume':'start',d.resume?'继续旧版试玩':'旧版试玩',{info:d.resume||'13 人　·　保留原进度'})}
      </div>
      <footer class="f-sign"><span><i></i>潮声台</span><b>SEASON 05</b></footer>`
  }
  function profile(d,p){
    const c=d.choices.find(x=>x.id===d.selected)||d.choices[0]
    const display=d.nickname||c.name
    return `<div class="f-studio" aria-hidden="true"></div>
      <div class="f-bigportrait">${image(c)}</div>
      <div class="f-filmshade"></div>
      ${head(d,p,'选择主角',{brand:true,extra:d.seasonInfo?`<span class="f-brief">${e(d.seasonInfo)}</span>`:''})}
      <div class="f-castpage">
        <article class="f-description" aria-live="polite" aria-atomic="true">
          <div class="f-label">${e(c.home||'潮声台')}<i></i>练习生</div>
          <div class="f-identity"><h2>${e(c.name)}</h2><span>${e(c.age)} 岁</span><i></i><b>${e(c.title)}</b></div>
          <p>${e(c.story||c.biography)}</p><q>${e(c.quote)}</q>
        </article>
        <div class="f-castfoot">
          <div class="f-picks" role="group" aria-label="选择角色">${d.choices.map(o=>`<button type="button" data-op="cast" data-id="${e(o.id)}" aria-pressed="${o.id===c.id}" class="f-pick">
            ${image(o)}<strong>${e(o.name)}</strong>${o.id===c.id?i('check'):''}
          </button>`).join('')}</div>
          <div class="f-apply">
            ${d.rename?`<label>录制证姓名<input type="text" name="nickname" value="${e(d.nickname||'')}" placeholder="${e(c.name)}" maxlength="10" autocomplete="off" enterkeyhint="go"></label>`:''}
            ${cmd('checkin',d.rename?'确认报到':'选择'+display+'，前去报到',{style:'gold'})}
          </div>
        </div>
      </div>`
  }
  function station(d,p){
    const date=String(d.day||1).padStart(2,'0')
    return `<header class="f-head f-headstage">
      <div class="f-day"><small>DAY</small><b>${e(date)}</b></div>
      <div class="f-time"><h1 tabindex="-1">${e(d.location||d.title)}</h1>
        <span>${e([d.clock,d.subtitle].filter(Boolean).join('　'))}</span></div>
      ${d.stats?.length?`<div class="f-status">${d.stats.map(v=>`<span>${e(v.label)} <b>${e(v.value)}</b></span>`).join('')}</div>`:''}
      ${utilities(p,d)}</header>`
  }
  function room(d){
    return `<div class="f-live" data-room="${e(d.roomId)}" data-shot="${e(d.cameraId)}">
      <canvas class="f-room-canvas" role="img" aria-label="${e(d.location||d.title)}"></canvas>
      <output class="f-loading" role="status">正在准备${e(d.location||d.title)}…</output></div>`
  }
  function hud(d,p){
    return `${room(d)}${station(d,p)}
      <section class="f-assignment"><small>${e(d.taskTitle)}</small>
        <b>${e(d.task)}</b>${cmd(d.action.op,d.action.label,{style:'gold compact',id:d.action.id})}
      </section>
      <footer class="f-low">${cmd('back','返回',{ico:'back',style:'quiet'})}
        ${d.actions?.map(x=>cmd(x.op,x.label,{ico:x.icon,style:'quiet',id:x.id})).join('')||''}</footer>`
  }
  function dialogue(d,p){
    const options=d.choices?.length?d.choices.map((c,n)=>cmd('reply',c.text,{style:n?'line':'gold',id:c.id})):[cmd('advance',d.next||'继续',{style:'gold'})]
    return `${room(d)}${station(d,p)}
      <section class="f-dialogue">
        <article class="f-copy" aria-live="polite" aria-atomic="true">
          <div class="f-speaker"><strong>${e(d.person.name)}</strong><span>${e(d.person.title)}</span></div>
          <p>${e(d.text)}</p>${d.echo?`<p class="f-echo">${e(d.echo)}</p>`:''}
        </article>
        ${actions(options)}
      </section>
      <footer class="f-low">${cmd('back','返回',{ico:'back',style:'quiet'})}</footer>`
  }
  function activity(d,p){
    return `${room(d)}${station(d,p)}
      <section class="f-dialogue">
        <article class="f-copy"><div class="f-speaker"><strong>${e(d.headline)}</strong>
          <span>${e(d.person?.name||'')}</span></div><p aria-live="polite">${e(d.text)}</p></article>
        ${actions(d.offers.map((o,n)=>cmd('take',o.label,{style:n?'line':'gold',id:o.id,disabled:o.enabled===false})))}
      </section>
      <footer class="f-low">${cmd('back',d.closeLabel||'返回',{ico:'back',style:'quiet'})}</footer>`
  }
  function deck(t){
    return `<div class="f-deck">
      ${icon('toggle','播放','play','play-button',t.id)}
      <div class="f-position">
        <label><input type="range" class="seek" aria-label="播放进度" min="0" max="${t.duration}" value="0" step=".1"></label>
        <div><span data-field="time">00:00</span><span data-field="section">${e(t.version)}</span><span data-field="duration">${time(t.duration)}</span></div>
      </div>
      <div class="play-error" role="alert" hidden><span data-field="error"></span>${cmd('retry','重试',{ico:'again'})}</div>
    </div>`
  }
  function record(d,p){
    const t=d.focus
    const pick=d.surface==='songs'
    return `${room(d)}${head(d,p,d.title,{extra:'<span class="f-brief">潮声台 · '+e(d.roomLabel)+'</span>'})}
      <section class="f-booth">
        <small>${e(t.style)}　·　${e(t.version)}　·　${Math.round(t.bpm)} BPM</small>
        <h2>${e(t.title)}</h2>
        <div class="f-lines">${pick?'':'<p data-field="previous"></p>'}<b data-field="lyric">${e(t.title)}</b>${pick?'':'<p data-field="next"></p>'}</div>
        ${deck(t)}
        ${pick?`<div class="song-list" role="group" aria-label="曲目单">
          ${d.tracks.map((x,n)=>`<div class="track ${x.id===t.id?'chosen':''}">
            <button type="button" data-op="focus" data-id="${e(x.id)}" aria-pressed="${x.id===t.id}">
              <em>0${n+1}</em><span>${e(x.title)}</span><small>${e(x.version)}</small>
            </button>${icon('listen','试听'+x.title+' · '+x.version,'play','mini-play',x.id)}
          </div>`).join('')}
        </div>`:`<p class="f-notice">${e(d.notice||t.note||'')}</p>`}
      </section>
      <div class="f-record-actions">
        ${(d.introduction||d.recordingNotes)?`<p class="ss-advice" data-field="performer-note" aria-live="polite">${e(d.introduction||'')}</p>`:''}
        ${pick?`<small role="status" data-field="status"></small>${d.library?cmd('back','返回',{style:'gold',ico:'back'}):cmd('choose','确认选曲',{style:'gold',id:t.id,disabled:!!t.disabled})}`:
          actions(d.actions.map(a=>cmd(a.op,a.label,{id:a.id,ico:a.icon,disabled:a.disabled,style:a.primary?'gold':'line'})))}
      </div>`
  }
  function performance(d,p){
    const t=d.focus
    return `<canvas class="f-camera show-canvas" role="img" aria-label="${e(d.title)} · ${e(d.performerNames.join('、'))}${d.bindings.some(b=>!b.artId)?'。待试装角色 '+e(d.bindings.filter(b=>!b.artId).map(b=>d.performerNames[b.index]).join('、')):''}"></canvas>
      <output class="stage-status" role="status">演播厅准备中…</output>
      ${head(d,p,d.title,{brand:true,extra:`<span class="f-livebadge"><i></i><span class="s5-stage-count">准备中</span></span>`})}
      <p class="f-stage-lyric" data-field="lyric"></p>
      <div class="f-lower">
        <strong>${e(t.title)}</strong>
        <span class="show-roster">${e(d.performerNames.join('　'))}</span>
      </div>
      <div class="f-controls">${deck(t)}
        ${d.nextLabel?cmd('results',d.nextLabel,{style:'gold compact'}):''}</div>`
  }
  function settings(p,d){
    return `<header><h2 id="fb-modal-title">设置</h2>${icon('dismiss','关闭设置','close')}</header>
      <section class="f-preferences">
        <label>音乐音量<input type="range" name="volume" aria-label="音乐音量" min="0" max="100" value="${Math.round(p.volume*100)}"><output>${Math.round(p.volume*100)}%</output></label>
        ${[['background','场景配乐'],['effects','操作音效'],['captions','舞台歌词'],['reduced','减少动态'],['large','放大文字']].map(([key,l])=>`<label>${l}<input type="checkbox" name="${key}" role="switch" ${p[key]?'checked':''}></label>`).join('')}
      </section>
      <p>${e(d.credits||'')}</p>
      <footer>${d.surface==='title'?'':cmd('home','回到首页',{style:'quiet',ico:'home'})}${cmd('dismiss','完成',{style:'gold compact',ico:'check'})}</footer>`
  }
  function confirm(spec){
    return `<header><h2 id="fb-modal-title">${e(spec.title)}</h2></header>
      <p>${e(spec.message)}</p><footer>${cmd('dismiss','取消',{ico:'',style:'line'})}${cmd('confirm',spec.confirmLabel||'确认',{style:'gold'})}</footer>`
  }
  const screens={title,profile,hud,dialogue,activity,songs:record,practice:record,performance,settings,confirm}
  window.FifthCinema={screens,portrait:image,button:cmd,head,station,mark,deck,room}
  // If this script is loaded before the controller on a blank review page,
  // expose just the review views. Installed games opt in explicitly.
  if(!window.FifthBeatScreens)window.FifthBeatScreens=screens
})()

