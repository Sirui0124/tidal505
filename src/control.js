/* Binding for the presentation layer. To integrate, pass immutable snapshots
   and a dispatch function. Only the optional demo host holds a local save. */
(() => {
  'use strict'
  const views=window.FifthBeatScreens
  const {time,icon}=window.FifthBeatGraphics
  const here=document.currentScript.src
  let engine
  function ensureStage(){
    if(window.FifthCamera?.load)return window.FifthCamera.load()
    return engine||=new Promise((resolve,reject)=>{
      if(window.FifthBeatStage){resolve(window.FifthBeatStage);return}
      const tag=document.createElement('script')
      tag.src=new URL('stage.bundle.js',here).href
      tag.onload=()=>resolve(window.FifthBeatStage)
      tag.onerror=()=>{engine=null;reject(new Error('演播厅模块未能载入'))}
      document.head.append(tag)
    })
  }
  function mount(root,host){
    const aborter=new AbortController()
    const opts={signal:aborter.signal}
    const prefs={volume:.58,muted:false,background:true,effects:true,captions:true,large:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,...host.preferences}
    root.innerHTML='<div class="fb-view"></div><div class="fb-toast" role="status" hidden></div><dialog class="fb-modal" aria-labelledby="fb-modal-title"></dialog>'
    const screen=root.querySelector('.fb-view')
    const dialog=root.querySelector('dialog')
    const toast=root.querySelector('.fb-toast')
    let d,stage,queued,returnFocus,lastTime,dead=false,busy=false,epoch=0
    let autoResume=false,requestTimer=0,stageSeen=false
    let pendingShow=0,previewListener=null
    const media=new FifthBeatMedia.Transport(updateMedia,{...prefs,ambience:host.ambience})
    const $=s=>screen.querySelector(s)
    function say(text){
      clearTimeout(requestTimer)
      if(!text){toast.hidden=true;return}
      toast.textContent=text
      toast.hidden=false
      requestTimer=setTimeout(()=>{toast.hidden=true},3400)
    }
    function write(field,value){
      const el=$(`[data-field="${field}"]`)
      if(el&&el.textContent!==String(value))el.textContent=value
    }
    function configure(commit=true){
      root.classList.toggle('fb-large',!!prefs.large)
      root.classList.toggle('fb-still',!!prefs.reduced)
      root.classList.toggle('fb-no-lyrics',!prefs.captions)
      media.configure(prefs)
      stage?.update({reducedMotion:prefs.reduced})
      if(commit)host.savePreferences?.({...prefs})
    }
    function switchGlyph(el,key,title){
      if(!el)return
      if(el.dataset.glyph!==key){
        el.innerHTML=icon(key)
        el.dataset.glyph=key
      }
      el.setAttribute('aria-label',title)
      el.title=title
    }
    function updateMedia(s,evt){
      if(previewListener)return previewListener(s,evt)
      if(!d||dead)return
      const off=prefs.muted||prefs.volume===0
      switchGlyph($('.sound-state'),off?'mute':'volume',off?'打开声音':'静音')
      if(!['songs','practice','performance'].includes(d.surface))return
      const shown=d.focus
      if(!shown)return
      const current=shown.id===s.track?.id
      const t=current?s.time:0
      const dur=current?s.duration:shown.duration
      const playing=current&&s.playing
      screen.classList.toggle('is-playing',playing)
      screen.classList.toggle('is-ended',!!(current&&s.ended))
      write('time',time(t))
      write('duration',time(dur))
      write('section',current?(s.ended?'已播完':s.waiting?'缓冲中':s.section):shown.version)
      const status=shown.disabled?shown.reason||'暂不可选':s.playing?'正在试听 · '+s.track.title+' · '+s.track.version:s.ended?'已播完':'可完整试听'
      const brief=screen.querySelector('[data-field=status]')
      const compact=brief&&matchMedia('(max-width:740px), (max-height:390px)').matches
      write('status',compact&&playing?'正在试听':status)
      if(brief&&brief.title!==status){
        brief.title=status
        brief.setAttribute('aria-label',status)
      }
      if(d.recordingNotes){
        const notes=d.recordingNotes
        const guide=$('[data-field=performer-note]')
        const heard=shown.id===notes.id&&current
        const row=d.surface==='practice'?notes.rehearse:!heard?null:
          s.error?notes.failed:s.ended?notes.finished:playing||t>.03?notes.playing:null
        const line=row?.text||d.introduction||''
        if(guide&&(guide.dataset.eventId!==(row?.eventId||'')||guide.textContent!==line)){
          guide.dataset.eventId=row?.eventId||''
          guide.textContent=line
          guide.hidden=!line
          guide.scrollTop=0
        }
      }
      switchGlyph($('.play-button'),playing?'pause':s.ended&&current?'again':'play',playing?'暂停':s.ended&&current?'重新播放':'播放')
      for(const button of screen.querySelectorAll('.mini-play')){
        const obj=d.tracks.find(o=>o.id===button.dataset.id)
        const active=s.playing&&s.track.id===obj?.id
        switchGlyph(button,active?'pause':'play',(active?'暂停':'试听')+obj.title+' · '+obj.version)
        button.closest('.track').classList.toggle('listening',active)
      }
      const slider=$('.seek')
      if(slider){
        slider.disabled=!current||!s.ready
        slider.max=String(dur)
        slider.value=String(t)
        slider.setAttribute('aria-valuetext',time(t)+' / '+time(dur))
        slider.parentElement.style.setProperty('--progress',(dur?t/dur*100:0)+'%')
      }
      if($('.play-error'))$('.play-error').hidden=!s.error
      write('error',s.error)
      const lyric=current?s.lyric:''
      if(d.surface==='performance'){
        write('lyric',lyric)
      }else if(d.surface==='songs'){
        write('lyric',lyric||(current&&s.ended?'试听结束':playing?'♪  '+s.section:'试听整首'))
      }else {
        const rows=shown.lyrics
        const n=rows.findIndex(v=>v[0]>t)
        const idx=n===-1?rows.length-1:n-1
        write('lyric',lyric||(t===0?shown.title:s.ended?'练习播放结束':'♪  '+s.section))
        write('previous',rows[idx-(lyric?1:0)]?.[1]||'')
        write('next',rows[idx+1]?.[1]||'')
      }
      if(d.surface==='performance'){
        if(evt==='playing'||evt==='play')stage?.request()
        if(['pause','seek','seeked','ended','error','loadedmetadata'].includes(evt))stage?.update()
        if(evt==='ended'&&!stageSeen&&current){
          stageSeen=true
          host.onEnded?.({songId:shown.songId,trackId:shown.id,duration:dur,sceneId:d.sceneId})
        }
      }
    }
    async function attachStage(view,key){
      const status=text=>{
        if(epoch!==key||dead)return
        const badge=$('.stage-status')
        if(badge){badge.textContent=text||'';badge.hidden=!text}
      }
      try{
        const {Show}=await ensureStage()
        if(epoch!==key||dead)return
        stage=new Show({
          canvas:host.surface.take($('.show-canvas')),surface:host.surface,format:view.format,roundId:view.roundId,performers:view.artPerformers,booked:view.performers,bindings:view.bindings,models:host.models,
          track:view.focus,reducedMotion:prefs.reduced,clock:()=>media.state(),
          resolveModel:host.resolveModel?(k=>host.resolveModel(k,view.format)):null,
          onStatus:(state,message)=>{
            if(epoch!==key||dead)return
            status(state==='ready'?'':state==='error'?message:'准备演出…')
            if(state==='ready'){
              screen.classList.add('stage-ready')
              const canvas=$('.show-canvas'),label=$('.s5-stage-count')
              const count=(canvas?.dataset.actors||'').split(',').filter(Boolean).length
              if(label)label.textContent=count===view.performers.length?'现场':'试装 '+count+'/'+view.performers.length
            }else{
              const label=$('.s5-stage-count')
              if(label)label.textContent=state==='error'?'仅播放录音':'准备中'
            }
            if(state==='error')screen.classList.remove('stage-ready')
          }
        })
        await stage.ready
      }catch(error){status(error.message)}
    }
    // A track may begin less than a second after the downbeat. Wait until
    // frame zero is presented. An explicit seek, manual play, navigation or
    // a hidden document always wins over the pending automatic start.
    async function presentFirstFrame(view,key,start){
      const ready=attachStage(view,key)
      if(!start)return
      if(!host.waitForFirstFrame){media.play(view.focus,{restart:true});return}
      pendingShow=key
      const audio=media.select(view.focus)
      audio.preload='auto'
      audio.load()
      screen.classList.add('is-preparing')
      await ready
      if(key!==epoch||dead)return
      if(!document.hidden)await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      if(key!==epoch||dead)return
      screen.classList.remove('is-preparing')
      if(pendingShow!==key)return
      pendingShow=0
      if(document.hidden)return
      if(dialog.open){autoResume=true;return}
      if(!media.state().error)media.play(view.focus,{restart:true})
    }
    function draw(view,{focusOp='',id='',focus=true}={}){
      if(dead)return
      if(!view||typeof views[view.surface]!=='function')throw new TypeError('未知画面')
      const prev=d
      const before=screen.querySelector('.roster,.song-list')?.scrollTop||0
      const same=prev?.surface===view.surface
      const stamp=++epoch
      const enterPerformance=view.surface==='performance'&&!same
      const inAudio=['songs','practice','performance'].includes(view.surface)
      stage?.dispose()
      stage=null
      if(!inAudio||enterPerformance||(!same&&prev?.surface==='performance'))media.unload(true)
      if(enterPerformance)stageSeen=false
      d=view
      media.bed.to(d.sceneId,{forceSilence:d.quiet||d.cue==='count'||['performance','practice'].includes(d.surface),
        keepQuiet:d.surface==='songs'&&(same||prev?.surface==='practice')})
      const html=views[view.surface](view,prefs)
      screen.className='fb-view fb-'+d.surface
      screen.dataset.scene=d.sceneId||''
      screen.innerHTML=html
      screen.scrollTop=0
      if(inAudio){
        if(d.surface!=='songs'||!media.track||!d.tracks.some(x=>x.id===media.track.id)||d.focus.id!==media.track.id)media.select(d.focus)
        if(d.surface==='performance'){
          presentFirstFrame(d,stamp,enterPerformance||d.restartAudio)
        }
      }
      updateMedia(media.state(),'draw')
      const scroll=screen.querySelector('.roster,.song-list')
      if(scroll&&same)scroll.scrollTop=before
      if(focus){
        const wanted=Array.from(screen.querySelectorAll('[data-op]')).find(b=>b.dataset.op===focusOp&&(!id||b.dataset.id===id))
        const el=wanted||$('h1')
        el?.focus({preventScroll:true})
        if(wanted&&scroll?.contains(wanted))wanted.scrollIntoView({block:'nearest'})
        if(!same&&scroll)scroll.querySelector('.chosen')?.scrollIntoView({block:'nearest'})
      }
      say(view.toast||'')
    }
    function modal(key,payload){
      returnFocus=document.activeElement
      autoResume=!!media.state().playing
      media.pauseAll()
      dialog.innerHTML=views[key](key==='settings'?prefs:payload,d)
      if(key==='settings'&&!host.ambience&&!host.backgroundToggle)
        dialog.querySelector('[name="background"]')?.closest('label')?.remove()
      queued=key==='confirm'?payload:null
      dialog.showModal()
      dialog.querySelector('button')?.focus()
    }
    function dismiss({resume=true}={}){
      if(!dialog.open)return
      dialog.close()
      if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true})
      returnFocus=null
      queued=null
      if(resume&&!document.hidden){
        if(autoResume)media.play()
        else media.bed.resume()
      }
      autoResume=false
    }
    async function dispatch(op,id=''){
      if(busy||dead)return
      const viewKey=epoch
      const nickname=$('[name="nickname"]')?.value?.trim()
      const intent={op,id,sceneId:d.sceneId,trackId:d.focus?.id,songId:d.focus?.songId,nickname}
      if(host.confirm&&op!=='confirm'){
        const spec=host.confirm(intent)
        if(spec){modal('confirm',{...spec,intent});return}
      }
      busy=true
      screen.setAttribute('aria-busy','true')
      try{
        const result=await host.dispatch(intent)
        if(dead||epoch!==viewKey)return
        if(result?.error){say(result.error);return}
        if(result?.surface)draw(result,{focusOp:result.returnFocus||op,id:result.returnId||id})
        if(result?.cue)pictureCue(result.cue)
      }catch(error){
        say('操作没有完成，请重试。')
        host.onError?.(error)
      }finally{
        busy=false
        screen.removeAttribute('aria-busy')
      }
    }
    // The count-in belongs to the first visible two-shot. A late asset load,
    // leaving this room, or replying early must never play a stale click track.
    let pendingCue=0
    function pictureCue(name){
      if(!host.waitForFirstFrame||d.surface!=='dialogue'||!['count','call'].includes(name)){
        media.cue(name);return
      }
      const key=pendingCue=epoch
      const ready=()=>{
        if(dead||key!==epoch||key!==pendingCue||dialog.open||document.hidden)return
        const frame=$('.f-room-canvas')
        if(frame&&!['ready','error'].includes(frame.dataset.render)){
          requestAnimationFrame(ready);return
        }
        pendingCue=0
        media.cue(name)
      }
      requestAnimationFrame(ready)
    }
    async function activate(button){
      const {op,id=''}=button.dataset
      if(!op||button.disabled||busy||dead)return
      if(dialog.open&&!dialog.contains(button))return
      if(!dialog.open)media.bed.gesture()
      if(op==='toggle'||op==='retry')pendingShow=0
      switch(op){
        case 'settings':modal('settings');break
        case 'dismiss':dismiss();break
        case 'confirm':{
          const intent=queued?.intent
          dismiss({resume:false})
          if(intent)await dispatch('confirm',intent.op)
          break
        }
        case 'home':dismiss({resume:false});await dispatch('home');break
        case 'mute':
          if(prefs.volume===0){prefs.volume=.58;prefs.muted=false}
          else prefs.muted=!prefs.muted
          configure()
          break
        case 'toggle':media.toggle(d.focus);break
        case 'retry':media.play(d.focus);break
        case 'listen':
          if(d.focus.id!==id)await dispatch('focus',id)
          if(d.focus?.id===id)media.toggle(d.focus)
          break
        case 'focus':
          if(d.focus.id!==id)await dispatch(op,id)
          break
        default:await dispatch(op,id)
      }
    }
    root.addEventListener('click',ev=>{
      const el=ev.target.closest('[data-op]')
      if(el&&root.contains(el))activate(el)
    },opts)
    root.addEventListener('input',ev=>{
      const field=ev.target
      if(field.matches('.seek')){pendingShow=0;media.seek(field.valueAsNumber)}
      if(field.name==='nickname')write('printed-name',field.value.trim()||d.choices.find(x=>x.id===d.selected)?.name||'待签名')
      if(dialog.contains(field)&&Object.prototype.hasOwnProperty.call(prefs,field.name)){
        if(field.name==='volume'){
          prefs.volume=field.valueAsNumber/100
          prefs.muted=false
          dialog.querySelector('output').textContent=field.value+'%'
        }else prefs[field.name]=field.checked
        configure()
      }
    },opts)
    root.addEventListener('change',ev=>{
      if(ev.target.matches('.variant'))dispatch('variant',ev.target.value)
    },opts)
    dialog.addEventListener('cancel',evt=>{evt.preventDefault();dismiss()},opts)
    document.addEventListener('keydown',ev=>{
      if(ev.isComposing||ev.repeat||dead||dialog.open||ev.defaultPrevented)return
      if(ev.key==='Escape'&&d.surface!=='title'){ev.preventDefault();dispatch('back');return}
      if(ev.key==='Enter'&&ev.target.name==='nickname'){ev.preventDefault();dispatch('checkin');return}
      if(ev.code==='Space'&&!ev.target.closest('button,input,select,textarea,[contenteditable]')&&d.focus){
        ev.preventDefault();pendingShow=0;media.toggle(d.focus)
      }
    },opts)
    document.addEventListener('visibilitychange',()=>{if(document.hidden){pendingShow=0;pendingCue=0}},opts)
    configure(false)
    draw(host.view(),{focus:false})
    return {
      render:draw,
      startPreview(listener){
        if(d.surface!=='title'||dialog.open||previewListener)throw Error('请先回到首页。')
        media.pauseAll()
        previewListener=listener
        return {media,prefs,release(){
          media.unload(true)
          previewListener=null
          media.bed.to(d.sceneId,{forceSilence:d.quiet})
          if(!document.hidden)media.bed.resume()
        }}
      },
      dispose(){
        dead=true
        epoch++
        aborter.abort()
        clearTimeout(requestTimer)
        stage?.dispose()
        media.dispose()
        dismiss({resume:false})
        root.replaceChildren()
      },
      countClock:()=>{
        const a=media.sound
        return a&&!a.paused&&a.src.endsWith('/count.wav')?a.currentTime:null
      },
      playback:()=>media.state()
    }
  }
  window.FifthBeatUI={mount}
})()
