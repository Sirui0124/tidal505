/* file:// resource streaming. No data leaves the computer. */
'use strict';
const LocalIsland=(()=>{
  const root=new URL(document.currentScript.dataset.path||'Stream/',document.currentScript.src);
  const photos=document.currentScript.dataset.photo?new URL(document.currentScript.dataset.photo,document.currentScript.src):null;
  const active=new Map(), info=new Map();
  const indexed=document.currentScript.hasAttribute('data-index');
  let catalogue=null;
  window.IslandCatalog=table=>{for(const v of Object.values(table))info.set(v.name,v)};
  window.IslandInfo=(v)=>info.set(v.name,v);
  window.IslandDrop=(name,k,x)=>{
    const job=active.get(name);
    if(!job||!job.buffer) return;
    const at=k*job.spec.block, out=job.buffer;
    if(out.setFromBase64) out.subarray(at).setFromBase64(x);
    else {
      const bytes=atob(x);
      for(let i=0;i<bytes.length;i++) out[i+at]=bytes.charCodeAt(i);
    }
    job.count++;
    job.update(job.count/job.spec.count);
  };
  let queue=[],running=0;
  function dispatch() {
    while(queue.length&&running<10){
      running++;
      const [file,ok,no]=queue.shift(),s=document.createElement('script');
      const timer=setTimeout(()=>{done();no(new Error('场景读取超时，请检查网络。'))},30000);
      const done=()=>{clearTimeout(timer);s.onload=s.onerror=null;s.remove();running--;dispatch()};
      s.async=true;s.onload=()=>{done();ok()};s.onerror=()=>{done();no(new Error('无法读取文件 '+file))};
      s.src=new URL(file,photos&&file.startsWith('Photo_')?photos:root).href;document.head.appendChild(s);
    }
  }
  function script(file){return new Promise((yes,no)=>{queue.push([file,yes,no]);dispatch()})}
  async function inflate(bytes){
    if(typeof DecompressionStream==='undefined'){
      if(!window.SaltInflate)await script('../inflate.js');
      return window.SaltInflate(new Uint8Array(bytes)).slice().buffer;
    }
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  }
  async function open(name,job) {
    if(window.IslandLAN){
      const mobile=!job.original&&window.IslandPhone&&window.IslandMobileAssets?.includes(name);
      const url=new URL((mobile?'/mobile/':'/data/')+encodeURIComponent(name),root);
      const response=await fetch(url,{credentials:'omit'});
      if(!response.ok)throw Error('读取 '+name+' 时连接中断，请检查 Wi-Fi');
      const data=await response.arrayBuffer();
      job.update(1);
      return data;
    }
    if(!info.has(name)){
      if(indexed&&!(photos&&name.startsWith('Photo_')))await (catalogue??=script('index.js'));
      else await script(name+'/info.js');
    }
    const spec=info.get(name);
    if(!spec) throw new Error('缺少 '+name+' 的说明文件');
    job.spec=spec;job.buffer=new Uint8Array(spec.bytes);job.count=0;
    await Promise.all(Array.from({length:spec.count},(_,i)=>script(name+'/'+i+'.js')));
    if(job.count!==spec.count) throw new Error(name+' 数据中断');
    let data=job.buffer.buffer;
    if(spec.codec==='deflate') {
      job.buffer=null;data=await inflate(data);
    }
    if(data.byteLength!==spec.size) throw new Error(name+' 大小不正确');
    job.buffer=null;
    return data;
  }
  const early=new Map();
  function get(name,update=()=>{}) {
    if(early.has(name)){
      const fetch=early.get(name);early.delete(name);
      return fetch.then(data=>{update(1);return data});
    }
    if(active.has(name))return active.get(name).promise;
    const job={update};active.set(name,job);
    job.promise=open(name,job).finally(()=>active.delete(name));
    return job.promise;
  }
  async function model(name,onProgress){
    const file=await get(name,onProgress);
    const loader=new HH.GLTFLoader();
    if(typeof IslandPack!=='undefined')loader.setDRACOLoader(IslandPack.decoder);
    return loader.parseAsync(file,'');
  }
  async function texture(name,colorspace='',repeat=true,original=false){
    const blob=new Blob([await (original?open(name,{original,update:()=>{}}):get(name))]);
    const opt={imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none'};
    if(window.IslandPhone&&!original&&!window.IslandMobileAssets?.includes(name)&&/^[DN]_/.test(name)&&!/^D_(turf|terrazzo)$/.test(name))Object.assign(opt,{resizeWidth:1024,resizeHeight:1024,resizeQuality:'high'});
    const pixels=await createImageBitmap(blob,opt);
    const t=new HH.Texture(pixels);
    t.colorSpace=colorspace;t.flipY=false;t.anisotropy=window.IslandPhone?(name.startsWith('D_')?4:2):6;
    if(repeat)t.wrapS=t.wrapT=HH.RepeatWrapping;
    t.needsUpdate=true;t.name=name;
    return t;
  }
  function report(f,el=document.querySelector('#loading')){
    console.error(f);
    if(el){el.hidden=false;el.innerText='暂时无法显示画面\n'+String(f.message||f)+'\n请用电脑版 Edge 或 Chrome 打开，保留同目录的 Web 文件夹。';}
  }
  // Start the fixed first-view files after rendering the admission papers.
  // The rehearsal rooms, coach close-ups and other skies stay demand-loaded.
  if(document.currentScript.hasAttribute('data-arrival')){
    for(const name of ['Reader','Wasm','Leaves','G_Palms','G_Coast','G_Skyline']){
      const first=get(name);
      early.set(name,first);first.catch(()=>early.delete(name));
    }
  }
  return {get,model,texture,report,script,inflate};
})();
