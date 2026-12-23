/* Small accessibility supplement for the unified season. Load once with
   a defer script. The view still owns game actions and the media clock. */
;(()=>{
  const install=()=>{
    const view=document.querySelector('#show.fb-season .fb-view')
    if(!view||view.dataset.reading)return
    view.dataset.reading='1'
    const css=document.createElement('style')
    css.textContent=[
      '.fb-season [data-reading-zone]:focus-visible{outline:3px solid #fff;outline-offset:-4px;box-shadow:inset 0 0 0 6px #116a8b}',
      '.fb-season .fb-performance .f-lower:has(.performer-list){max-width:min(47vw,38em)}',
      '.fb-season .fb-performance .f-lower span.performer-list{max-height:4.65em;line-height:1.48;word-break:keep-all;overflow-wrap:anywhere;letter-spacing:.035em}',
      '@media (forced-colors:active){.fb-season [data-reading-zone]:focus-visible{outline-color:Highlight}}'
    ].join('\n')
    document.head.append(css)
    const fields=[
      ['.ss-description','人物介绍'],['.ss-schedule','录制日程'],['.rank-list','本轮公布顺序'],
      ['.ss-memories','留在海窗边的话'],['.ss-endcast','成团名单'],['.ss-board .ss-story','成绩详情'],
      ['.f-dialogue .f-copy','对话'],['.ss-advice','录制提示'],['.f-lower>span','演唱者']
    ]
    const scan=()=>{
      const names=view.querySelector('.f-lower>span')
      if(names&&names.textContent.includes('\u3000'))names.classList.add('performer-list')
      const snapshot=[]
      for(const [selector,label] of fields){
        const el=view.querySelector(selector)
        if(!el||(!el.dataset.readingZone&&el.hasAttribute('tabindex')))continue
        const overflow=el.clientHeight>0&&el.scrollHeight>el.clientHeight+1
        snapshot.push([el,label,overflow])
      }
      for(const [el,label,overflow] of snapshot){
        if(overflow&&!el.dataset.readingZone){
          el.tabIndex=0
          el.dataset.readingZone='1'
          if(!el.hasAttribute('aria-label')){
            el.setAttribute('aria-label',label)
            el.dataset.readingZone='label'
            if(!el.hasAttribute('role')&&el.matches('div,span,p')){
              el.setAttribute('role','region')
              el.dataset.readingZone='region'
            }
          }
        }else if(!overflow&&el.dataset.readingZone){
          el.removeAttribute('tabindex')
          if(el.dataset.readingZone==='region')el.removeAttribute('role')
          if(el.dataset.readingZone!=='1')el.removeAttribute('aria-label')
          delete el.dataset.readingZone
        }
      }
    }
    new MutationObserver(scan).observe(view,{childList:true})
    new MutationObserver(scan).observe(view.parentElement,{attributes:true,attributeFilter:['class']})
    new ResizeObserver(scan).observe(view)
    document.fonts?.ready.then(scan)
    scan()
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true})
  else install()
})()
