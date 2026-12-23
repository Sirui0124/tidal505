/* The director reads immutable score markers and native playback seconds.
   No frame counters, transport control, storage or mutation of game state. */
(() => {
  'use strict'
  const src=document.currentScript.src
  const clamp=(x,a=0,b=1)=>Math.min(Math.max(x,a),b)
  const ease=u=>(u=clamp(u),u*u*(3-2*u))
  const mix=(a,b,t)=>a+(b-a)*t
  const rad=Math.PI/180
  let loading
  const load=()=>loading||=new Promise((resolve,reject)=>{
    if(window.FifthBeatStage){resolve(window.FifthBeatStage);return}
    const s=document.createElement('script')
    s.src=new URL('stage.bundle.js',src).href
    s.onload=()=>resolve(window.FifthBeatStage)
    s.onerror=()=>{loading=null;reject(new Error('摄影模块未能载入，请重新进入演播厅'))}
    document.head.append(s)
  })
  function timeline(track){
    const rows=track.sections||[]
    const duration=track.duration
    const beat=60/(track.bpm||100),phase=track.beatOffset||0
    const cuts=[{start:0,section:rows[0]?.[1]||'前奏',lens:'reference'}]
    const next=(t,section,lens)=>{
      const prev=cuts[cuts.length-1]
      if(t-prev.start<4.5||duration-t<4.0)return
      prev.end=t
      cuts.push({start:t,section,lens})
    }
    for(let i=0;i<rows.length;i++){
      const [start,section]=rows[i],end=rows[i+1]?.[0]||duration
      const set=({
        '前奏':['reference','medium'],'主歌':['threeQuarter','portrait'],
        '预副歌':['portrait','medium'],'副歌':['medium','portrait','counter'],
        '间奏':['wide','threeQuarter'],'尾奏':['portrait','medium'],
        '舞段':['wide','medium','counter'],'桥段':['counter','portrait']
      })[section]||['portrait','medium']
      if(i!==0)next(start,section,set[0])
      // Hold a phrase. A secondary cut is placed on the score's 4-beat grid.
      const block=beat*(beat<.5?24:16),bar=beat*4
      for(let j=1;j<=8;j++){
        const t=Math.round((start+j*block-phase)/bar)*bar+phase
        if(t>end-4.8)break
        next(t,section,set[j%set.length])
      }
    }
    // Adjacent equal lenses would snap back to a new start pose.
    const merged=[]
    for(const cut of cuts){
      if(merged[merged.length-1]?.lens===cut.lens)continue
      if(merged.length)merged[merged.length-1].end=cut.start
      merged.push(cut)
    }
    merged[merged.length-1].end=duration
    return merged
  }
  const lensBook={
    // visible vertical span (m), distance, yaw, end yaw, top margin, side shift
    portrait:    [.69,1.98, -5, -1, .140,  .028],
    threeQuarter:[.91,2.36, 16, 11, .124, -.087],
    counter:     [.80,2.12,-15,-10, .135,  .062],
    medium:      [1.26,2.85, 2,  5, .125, -.048],
    wide:        [2.48,4.52, 5, -1, .100,  .025]
  }
  // Inputs and outputs use the project's metres, +Y up, +Z facing the lens.
  function sample({time=0,cuts=[],anchor=[0,0,0],height=1.68,yaw=0,reference=null,reduced=false,aspect=16/9}){
    const cut=(reduced?cuts[0]:cuts.find(c=>time>=c.start&&time<c.end))||cuts[cuts.length-1]||{start:0,end:10,lens:'reference'}
    const k=reduced?0:ease((time-cut.start)/Math.max(.01,cut.end-cut.start))
    const {lens}=cut
    if(lens==='reference'&&reference){
      // The first frame is exactly the studio's calibrated shot, including 16:9 FOV.
      const target=reference.target.slice(),position=reference.position.slice()
      const t=.043*k
      for(let j=0;j<3;j++)position[j]=mix(position[j],target[j],t)
      return {position,target,fovY:reference.fovY,lens,cut:cut.start}
    }
    const [span,distance,from,to,air,xshift]=lensBook[lens]||lensBook.portrait
    const angle=yaw+mix(from,to,k)*rad,dx=Math.sin(angle),dz=Math.cos(angle)
    const h=span*(1-.049*k)*Math.max(1,1.36/Math.max(.5,aspect))
    const d=distance*(1-.027*k)
    const eye=height*.918
    const [x,y,z]=anchor
    const cy=height-(.5-air)*h
    const side=xshift*h*(.95+.05*k)
    const target=[x+dz*side,y+cy,z-dx*side]
    const camY=mix(eye,cy,lens==='wide'?.86:.22)
    return {position:[x+dx*d+dz*side,y+camY,z+dz*d-dx*side],target,
      fovY:2*Math.atan(.5*h/d)/rad,lens,cut:cut.start}
  }
  // Anticipate a section by half a beat, then finish the transfer of weight
  // after its downbeat. Scrubbing produces the same pose as uninterrupted play.
  function energy(track){
    const levels={'前奏':.2,'主歌':.25,'副歌':.59,'预副歌':.4,'桥段':.36,'间奏':.62,'舞段':.94,'尾奏':.24}
    const rows=track.sections.map(([at,name])=>[at,levels[name]??.2])
    const beat=60/(track.bpm||100)*(track.bpm>=150?2:1)
    return t=>{
      let value=rows[0]?.[1]??.2
      for(let i=1;i<rows.length;i++){
        const [at,level]=rows[i]
        if(at-.52*beat>=t)break
        if(t<at+.78*beat)return mix(value,level,ease((t-at+.52*beat)/(1.3*beat)))
        value=level
      }
      return value
    }
  }
  function vocal(track){
    const env=window.FifthVoiceData?.[track.id]
    if(!env||env.sha256!==track.sha256)return ()=>0
    const bytes=atob(env.data)
    return (time,lyric)=>{
      if(!lyric||!Number.isFinite(time)||time<0)return 0
      const i=time*env.fps,n=Math.floor(i)
      return mix(bytes.charCodeAt(n)||0,bytes.charCodeAt(n+1)||0,i-n)/255
    }
  }
  // Horizontal safety for the narrower 4:3 landscape preview.
  function interior(room,cameraId,aspect=16/9){
    const shot=room.shot
    const v=room.cameras?.find(c=>c.id===cameraId)||shot.view
    const squeeze=Math.max(1,1.57/aspect)
    return {...v,fovY:2*Math.atan(Math.tan(v.fovY*rad*.5)*squeeze)/rad}
  }
  // Reverse shot on the speaking guest. Stay on the established side of
  // the actor axis so a cut does not swap the apparent gaze direction.
  function reply(actors,reference,elapsed=0,aspect=16/9){
    const [listener,speaker]=actors
    const [lx,,lz]=listener.marker.position,[x,y,z]=speaker.marker.position
    const [cx,,cz]=reference.position
    const distance=Math.hypot(lx-x,lz-z)
    const ux=(lx-x)/distance,uz=(lz-z)/distance
    const side=Math.sign((cx-x)*uz-(cz-z)*ux)||1
    const angle=41*rad,k=ease(elapsed/4.3)
    const dx=ux*Math.cos(angle)+side*uz*Math.sin(angle)
    const dz=uz*Math.cos(angle)-side*ux*Math.sin(angle)
    // Preserve the 16:9 horizontal field on wide phones. A fixed vertical
    // angle would reveal a sliver of the listener on the left edge.
    const scale=clamp((16/9)/aspect,.72,1)
    const d=2.58-.055*k,span=.965*scale
    const lead=-.147*scale
    const h=speaker.height
    return {id:'reply',position:[x+d*dx+lead*dz,y+h*.914,z+d*dz-lead*dx],
      target:[x+lead*dz,y+h-.333*span,z-lead*dx],fovY:2*Math.atan(span/(2*2.58))/rad}
  }
  function rehearsal(anchor,aspect=16/9){
    const [x,y,z]=anchor
    const width=3.57*Math.max(aspect,16/9)
    // The student rehearses to the right of the lyrics, clear of the controls.
    return {id:'rehearsal',position:[x-1.07,y+1.25,z+4.34],
      target:[x-width*.185,y+.554,z],fovY:43.75}
  }
  window.FifthCamera={load,timeline,sample,energy,vocal,interior,rehearsal,reply}
})()
