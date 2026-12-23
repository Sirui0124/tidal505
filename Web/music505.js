// Keep the first-stage edit, the full audition and lyric practice on one female master.
const TidalAudio=(()=>{
 const slots=TideProgram.slots
 const ids=slots.map(q=>q.master)
 const pick=id=>Tide.tracks.find(t=>t.id===id)
 const src=ids.map(pick),urls={home:Tide.ambience.bgm_title.path,rank:Tide.ambience.bgm_rank.path}
 const masters=[],tracks=[]
 src.forEach((t,i)=>{
   const slot={...TideProgram.defaults,...slots[i]}
   if(!t||!t.path||t.lyrics.length<7||!(t.bpm>0))throw Error('舞台录音或歌词缺失 '+slot.key)
   const lines=t.lyrics.map(([time,text])=>[time,text])
   const cols=[[],[],[]]
   const hook=t.sections.find(q=>q[1]==='副歌')?.[0]||t.duration*.31
   const last=t.sections.filter(q=>q[1]==='副歌').at(-1)?.[0]||t.duration*.72
   for(let n=0;n<lines.length;n++){
    const cue=lines[n][0],start=Math.max(0,cue-.65)
    if(t.duration-start<4)continue
    const stop=Math.min(t.duration,Math.max(start+6,Math.min(start+11.5,t.lyrics[Math.min(n+1,lines.length-1)][2]+.21)))
    cols[cue<hook?0:cue<Math.max(hook+8,last)?1:2].push([start,stop-start,n])
   }
   cols.forEach((c,k)=>{if(!c.length)c.push([Math.max(0,lines[k][0]-.65),8,k])})
   const mid=lines.findIndex(([time])=>time>=hook-.2)
   const k=Math.max(0,Math.min(lines.length-7,slot.cueLine??(mid-slot.beforeHook)))
   const start=Math.max(0,lines[k][0]-.52),end=Math.min(t.duration,Math.max(start+19,t.lyrics[k+6][2]+.3))
   const edit=lines.slice(k,k+7).map(([time,v])=>[time-start,v])
   urls[i]=urls[i+10]=t.path
   masters.push({idx:i+10,sec:t.duration,bpm:t.bpm,lines,cuts:cols})
   const group=slot.ensemble?slots.findIndex(q=>q.key===slot.ensemble):undefined
   const hits=slot.hitLines.map(k=>edit[k]?.[0])
   const parts=slot.partLines.map((line,i)=>i?edit[line]?.[0]:0)
   const valid=a=>a.every((v,j)=>Number.isFinite(v)&&v>=0&&v<end-start&&(!j||v>a[j-1]))
   if(group===-1||!valid(parts)||!valid(hits)||hits.length!==6||parts.length!==3||slot.parts.length!==3)throw Error('舞台分段无效 '+slot.key)
   tracks.push({idx:i,title:t.title,master:t.id,offset:start,bpm:t.bpm,beats:Math.round((end-start)*t.bpm/60),sec:end-start,mood:edit[2][1],lines:edit,parts,partNames:slot.parts,hits,scene:slot.scene,slot:slot.key,group})
 })
 const guests=TideProgram.guests.map(pick)
 guests.forEach((t,i)=>urls[19+i]=t.path)
 function adapt(acts){
  acts.forEach((a,i)=>{
   const q=guests[i],ratio=q.duration/a.sec
   a.title=q.title;a.sec=q.duration;a.notes=q.lyrics.map(([t,text])=>[t,text])
   for(const k of ['start','end','tail'])if(Number.isFinite(a[k]))a[k]*=ratio
   a.images?.forEach(v=>v[0]*=ratio)
  })
 }
 return {tracks,masters,urls,adapt}
})()
const CampAlbum=TidalAudio.masters
const IslandMusic={tracks:TidalAudio.tracks,home:{bpm:90,sec:Tide.ambience.bgm_title.duration},rank:{bpm:80,sec:Tide.ambience.bgm_rank.duration}}
