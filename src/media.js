/* One transport shared across song selection, listening, rehearsal and show.
   Native currentTime/duration/ended remain the only playback clock. */
(() => {
  'use strict'
  const within = (value,min,max) => Math.min(max,Math.max(min,value))
  function latest(rows,time) {
    let left=0,right=(rows?.length||0)-1
    while(left<=right){
      const m=(left+right)>>>1
      if(rows[m][0]<=time)left=m+1
      else right=m-1
    }
    return rows?.[right]
  }
  // Background is an optional layer. It never opens the device, starts a
  // recording, or triggers a game action. Once a vocal starts, quiet remains
  // in force even while paused or seeking. Only leaving the music page resets it.
  class Ambience {
    constructor(catalog={}){
      this.catalog=catalog||{}
      this.allowed=false
      this.muted=false
      this.enabled=true
      this.silent=false
      this.level=.18
      this.fades=new Map()
      this.volumes=new Map()
      this.completed=false
      this.paused=false
    }
    gesture(){
      this.allowed=true
      if(!this.paused)this.resume()
    }
    stop(a){
      if(!a)return
      cancelAnimationFrame(this.fades.get(a))
      this.fades.delete(a)
      this.volumes.delete(a)
      a.pause()
      a.removeAttribute('src')
      a.load()
    }
    gain(a,factor){
      this.volumes.set(a,factor)
      a.muted=this.muted||this.level<=0||!this.enabled
      a.volume=within(this.level*factor,0,1)
    }
    fade(a,end,remove=false){
      cancelAnimationFrame(this.fades.get(a))
      const start=performance.now()
      const initial=this.volumes.get(a)||0
      const tick=now=>{
        const ratio=within((now-start)/350,0,1)
        this.gain(a,initial+(end-initial)*ratio)
        if(ratio<1)this.fades.set(a,requestAnimationFrame(tick))
        else {
          this.fades.delete(a)
          if(remove)this.stop(a)
        }
      }
      this.fades.set(a,requestAnimationFrame(tick))
    }
    clear(){
      for(const a of [...this.volumes.keys()])this.stop(a)
      this.audio=null
    }
    quiet(){
      this.silent=true
      this.clear()
    }
    to(sceneId,{forceSilence=false,keepQuiet=false}={}){
      const spec=this.catalog.scenes?.[sceneId]
      const old=this.id
      if(forceSilence||['listen','perform','silence'].includes(spec?.action)){
        this.id=null
        this.quiet()
        return
      }
      if(!keepQuiet)this.silent=false
      if(spec?.action!=='keep')this.id=spec?.bgm||null
      if(old!==this.id){
        this.completed=false
        if(this.audio){
          const oldAudio=this.audio
          this.audio=null
          if(oldAudio.paused||oldAudio.ended)this.stop(oldAudio)
          else this.fade(oldAudio,0,true)
        }
      }
      this.resume()
    }
    configure({volume,muted,background=true}){
      this.level=within(Number(volume)||0,0,1)*.32
      this.muted=!!muted
      this.enabled=!!background
      for(const [a,f] of this.volumes)this.gain(a,f)
      if(this.muted||this.level<=0||!this.enabled)this.pause(false)
      else if(!this.paused)this.resume()
    }
    pause(lock=true){
      if(lock)this.paused=true
      for(const a of [...this.volumes.keys()]){
        if(a!==this.audio)this.stop(a)
        else a.pause()
      }
    }
    resume(){
      this.paused=false
      const piece=this.catalog.tracks?.[this.id]
      if(!piece||!this.allowed||this.muted||!this.enabled||this.level<=0||
        this.completed||this.silent||document.hidden)return
      if(!this.audio){
        const a=this.audio=new Audio(piece.path)
        a.loop=!!piece.loop
        a.addEventListener('ended',()=>{
          if(this.audio===a&&!piece.loop)this.completed=true
        },{once:true})
        this.gain(a,0)
      }
      if(!this.audio.paused||this.audio.ended)return
      const a=this.audio
      a.play().then(()=>{
        if(this.audio===a&&!a.paused)this.fade(a,1)
      }).catch(()=>{
        if(this.audio!==a||!a.error)return
        this.stop(a)
        this.audio=null
      })
    }
    dispose(){
      this.allowed=false
      this.clear()
    }
  }
  class Transport {
    constructor(notify,{volume=.55,muted=false,effects=true,background=true,ambience}={}){
      this.notify=notify
      this.volume=volume
      this.muted=muted
      this.effects=effects
      this.bed=new Ambience(ambience)
      this.bed.configure({volume,muted,background})
      this.active=0
      this.sound=null
      this.onHide=()=>{if(document.hidden)this.pauseAll()}
      this.onExit=()=>this.pauseAll()
      document.addEventListener('visibilitychange',this.onHide)
      window.addEventListener('pagehide',this.onExit)
    }
    pauseAll(){
      this.audio?.pause()
      this.sound?.pause()
      this.bed.pause()
    }
    configure({volume=this.volume,muted=this.muted,effects=this.effects,background=this.bed.enabled}={}){
      this.volume=within(Number(volume)||0,0,1)
      this.muted=!!muted
      this.effects=!!effects
      this.bed.configure({volume,muted,background})
      if(this.audio){
        this.audio.muted=this.muted||this.volume===0
        this.audio.volume=this.volume
      }
      if(this.sound){
        this.sound.muted=this.muted||!this.effects||this.volume===0
        this.sound.volume=this.volume*.55
      }
      this.changed('settings')
    }
    cue(name){
      this.sound?.pause()
      if(!this.effects||this.muted||!this.volume||!name||!this.audio?.paused&&this.audio)return
      const s=new Audio('assets/sfx/'+name+'.wav')
      s.volume=this.volume*.55
      this.sound=s
      s.play().catch(()=>{})
    }
    state(){
      const a=this.audio
      const track=this.track
      const time=a?.currentTime||0
      const duration=Number.isFinite(a?.duration)&&a.duration>0?a.duration:track?.duration||0
      const current=latest(track?.lyrics,time)
      const section=latest(track?.sections,time)?.[1]||'前奏'
      return {track,time,duration,playing:!!a&&!a.paused&&!a.ended,ended:!!a?.ended,
        ready:!!a&&a.readyState>=1,waiting:!!this.waiting,error:this.error||'',
        lyric:current&&time<current[2]&&!a?.ended?current[1]:'',section,
        muted:this.muted||this.volume===0}
    }
    changed(event){
      this.notify?.(this.state(),event)
    }
    unload(quiet=false){
      ++this.active
      this.listeners?.abort()
      this.listeners=null
      if(this.audio){
        this.audio.pause()
        this.audio.removeAttribute('src')
        this.audio.load()
      }
      this.audio=null
      this.track=null
      this.waiting=false
      this.error=''
      if(!quiet)this.changed('clear')
    }
    select(track,{reload=false}={}){
      if(!track||!track.id||!track.songId||!track.path)throw new TypeError('录音信息不完整')
      if(!reload&&this.track?.id===track.id&&this.track?.path===track.path)return this.audio
      this.unload(true)
      this.track=track
      const a=this.audio=new Audio()
      const at=this.active
      this.listeners=new AbortController()
      a.preload='metadata'
      a.loop=false
      a.volume=this.volume
      a.muted=this.muted||this.volume===0
      for(const key of ['loadedmetadata','durationchange','canplay','playing','play','pause','seeking','seeked','timeupdate','waiting','ended','error']){
        a.addEventListener(key,()=>{
          if(at!==this.active||a!==this.audio)return
          if(key==='error')this.error='这份录音暂时无法播放。请重试，或返回曲目单。'
          if(key==='waiting'||key==='seeking')this.waiting=true
          if(['canplay','playing','pause','seeked','ended','error'].includes(key))this.waiting=false
          if(key==='playing')this.error=''
          this.changed(key)
        },{signal:this.listeners.signal})
      }
      a.src=track.path
      this.changed('select')
      return a
    }
    async play(track=this.track,{restart=false}={}){
      if(!track)return false
      this.sound?.pause()
      this.bed.quiet()
      const a=this.select(track,{reload:!!this.error})
      const at=this.active
      if(restart||a.ended)a.currentTime=0
      try {
        await a.play()
        return this.active===at&&!a.paused
      }catch(e){
        if(at!==this.active||e.name==='AbortError')return false
        this.error=e.name==='NotAllowedError'?'浏览器暂停了声音，请轻点重试。':'这份录音暂时无法播放。请重试，或返回曲目单。'
        this.waiting=false
        this.changed('error')
        return false
      }
    }
    toggle(track=this.track){
      if(track?.id===this.track?.id&&this.state().playing){ this.audio.pause();return }
      return this.play(track)
    }
    seek(time){
      if(!this.audio||!Number.isFinite(time)||this.audio.readyState<1)return false
      this.audio.currentTime=within(time,0,this.state().duration)
      this.changed('seek')
      return true
    }
    dispose(){
      this.pauseAll()
      this.unload(true)
      this.sound=null
      this.bed.dispose()
      this.notify=null
      document.removeEventListener('visibilitychange',this.onHide)
      window.removeEventListener('pagehide',this.onExit)
    }
  }
  window.FifthBeatMedia={Transport,Ambience}
})()
