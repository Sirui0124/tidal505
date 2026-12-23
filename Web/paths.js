/* All positions in this file use metres on the same X/Y plane as Blender.
   The 7 cm survey contains floor heights, horizontal free space, and sight lines. */
'use strict';
const IslandPaths=(()=>{
  const rad=.254;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function parse(buffer){
    const N=new Uint32Array(buffer,0,1)[0],[X,Y,s]=new Float32Array(buffer,4,3),inv=1/s;
    const z=new Int16Array(buffer,16,N*N),free=new Uint8Array(buffer,16+N*N*2,N*N);
    const ceiling=new Uint8Array(buffer,16+N*N*3,N*N*2);
    function offset(x,y){
      const a=Math.floor((x-X)*inv),b=Math.floor((y-Y)*inv);
      if(a<0||a>=N||b<0||b>=N)return -1;
      return b*N+a;
    }
    function sample(data,x,y,outside){
      let a=(x-X)*inv-.5,b=(y-Y)*inv-.5;
      if(a<0||a>=N-1||b<0||b>=N-1)return outside;
      const u=Math.floor(a),v=Math.floor(b),i=v*N+u;
      a-=u;b-=v;
      return (data[i]*(1-a)+data[i+1]*a)*(1-b)+(data[i+N]*(1-a)+data[i+N+1]*a)*b;
    }
    function height(x,y){return sample(z,x,y,-3000)*.001}
    function clearance(x,y){return sample(free,x,y,0)*.01}
    function open(x,y,r=rad){return clearance(x,y)>=r}
    function nearest(x,y,r=.33,max=8){
      if(open(x,y,r))return {x,y};
      for(let d=.083;d<=max;d+=.083){
        const n=8+Math.round(d*19);
        for(let i=0;i<n;i++){
          const u=x+Math.cos(i*6.283185/n)*d,v=y+Math.sin(i*6.283185/n)*d;
          if(open(u,v,r))return {x:u,y:v};
        }
      }
      return null;
    }
    function step(p,dx,dy){
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.062));
      dx/=n;dy/=n;
      const sx=p.x,sy=p.y;
      for(let i=0;i<n;i++){
        const x=p.x+dx,y=p.y+dy,space=clearance(x,y);
        if(space>=rad){p.x=x;p.y=y;continue}
        // Project onto the local tangent so angled walls, curves and posts
        // cannot lock the character in the place they first touched.
        const ex=clearance(x+.078,y)-clearance(x-.078,y);
        const ey=clearance(x,y+.078)-clearance(x,y-.078);
        const l=Math.hypot(ex,ey);
        if(l>.001){
          const edge=dx*ey/l-dy*ex/l;
          const ux=ey/l*edge,uy=-ex/l*edge,pen=rad-space;
          for(let i=0;i<=3;i++){
            const xx=p.x+ux+ex/l*pen*i*.395,yy=p.y+uy+ey/l*pen*i*.395;
            if(open(xx,yy)&&((xx-p.x)*dx+(yy-p.y)*dy)>0){p.x=xx;p.y=yy;break}
          }
        }else if(open(x,p.y))p.x=x;
        else if(open(p.x,y))p.y=y;
      }
      return Math.hypot(p.x-sx,p.y-sy);
    }
    function ray(origin,direction){
      let last=0;
      for(let t=.10;t<86;t+=.09+.005*t){
        let x=origin.x+direction.x*t,y=origin.y+direction.y*t;
        const g=height(x,y);
        if(g>-2&&origin.z+t*direction.z<=g){
          let a=last,b=t;
          for(let k=0;k<8;k++){
            const m=(a+b)*.5,z=origin.z+m*direction.z;
            if(z>height(origin.x+direction.x*m,origin.y+direction.y*m))a=m;else b=m;
          }
          return {x:origin.x+direction.x*b,y:origin.y+direction.y*b};
        }
        last=t;
      }
      return null;
    }
    function boom(from,to){
      let x=to.x-from.x,y=to.y-from.y,h=to.z-from.z;
      const length=Math.hypot(x,y,h),n=Math.ceil(length/.063);
      const D=[0,1,-1,N,-N,2,-2,N+N,-N-N];
      for(let i=1;i<=n;i++){
        const a=i/n,idx=offset(from.x+x*a,from.y+y*a),q=from.z+h*a;
        if(idx<0)continue;
        if(q<z[idx]*.001+.21)return Math.max(.16,length*a-.14);
        for(const off of D){
          const j=(idx+off)*2;
          if(q>=ceiling[j]/32-2.105&&q<=ceiling[j+1]/32-1.87)return Math.max(.16,length*a-.148);
        }
      }
      return length;
    }
    function line(a,b,r=rad+.021){
      const d=dist(a,b),n=Math.max(1,Math.ceil(d/.089));
      for(let i=1;i<=n;i++){
        const f=i/n;
        if(!open(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,r))return false;
      }
      return true;
    }
    // Route cells are four terrain samples apart. A fine sweep validates the
    // final route and prevents diagonals from cutting through a rounded corner.
    const skip=4,W=Math.floor(N/skip),L=W*W,cell=s*skip;
    const usable=new Uint8Array(L),cost=new Float32Array(L);
    const position=k=>({x:X+(k%W+.5)*cell,y:Y+(Math.floor(k/W)+.5)*cell});
    const index=(x,y)=>clamp(Math.floor((y-Y)/cell),0,W-1)*W+clamp(Math.floor((x-X)/cell),0,W-1);
    const dd=[1,-1,W,-W,W+1,W-1,1-W,-W-1],units=[1,1,1,1,Math.SQRT2,Math.SQRT2,Math.SQRT2,Math.SQRT2];
    for(let k=0;k<L;k++){
      let {x,y}=position(k);
      const g=height(x,y),gap=clearance(x,y);
      usable[k]=gap>=rad+.059;
      cost[k]=1+.68*Math.max(0.,.83-gap)+(g<-.003&&y>=-28?.72:0.);
    }
    // Temporary personal space for a conversation route. An actor already
    // inside a circle may step out, but may not cut through its centre.
    function clear(a,b,people,r=.625){
      const x=b.x-a.x,y=b.y-a.y,n=x*x+y*y;
      for(const p of people){
        const u=p.x-a.x,v=p.y-a.y;
        const t=n?clamp((u*x+v*y)/n,0,1):0;
        if(t>0&&(u-x*t)**2+(v-y*t)**2<r*r)return false;
      }
      return true;
    }
    function neighbor(p,people){
      const k=index(p.x,p.y);
      let best=-1,min=Infinity;
      for(let b=-4;b<=4;b++)for(let a=-4;a<=4;a++){
        const j=k+a+W*b;if(!usable[j])continue;
        const q=position(j),d=dist(q,p);
        if(d<min&&(!people||clear(p,q,people))&&line(p,q,rad-.001)){best=j;min=d}
      }
      return best;
    }
    function find(p,goal,people=null){
      if(!p||!goal)return [];
      const pos=nearest(goal.x,goal.y,.33,9.2);if(!pos)return [];
      const free=(a,b,r)=>(!people||clear(a,b,people))&&line(a,b,r);
      if(dist(p,pos)<6&&free(p,pos))return [pos];
      const start=neighbor(p,people),end=neighbor(pos,people);
      if(start<0||end<0||start===end)return free(p,pos,rad)?[pos]:[];
      const closed=new Uint8Array(L),g=new Float32Array(L),back=new Int32Array(L);
      const heap=[],score=[];
      function push(k,v){
        let i=heap.length;
        while(i){
          const pa=(i-1)>>1;if(score[pa]<=v)break;
          heap[i]=heap[pa];score[i]=score[pa];i=pa;
        }
        heap[i]=k;score[i]=v;
      }
      function pop(){
        const k=heap[0],tail=heap.pop(),v=score.pop();
        if(!heap.length)return k;
        let i=0;
        for(;;){
          let c=2*i+1;
          if(c>=heap.length)break;
          if(c+1<heap.length&&score[c+1]<score[c])c++;
          if(score[c]>=v)break;
          heap[i]=heap[c];score[i]=score[c];i=c;
        }
        heap[i]=tail;score[i]=v;return k;
      }
      const xx=end%W,yy=Math.floor(end/W);
      push(start,0);
      while(heap.length){
        const id=pop();
        if(closed[id])continue;
        closed[id]=1;
        if(id===end)break;
        for(let i=0;i<8;i++){
          const j=id+dd[i];
          if(!usable[j]||closed[j])continue;
          if(i>=4&&(!usable[id+(i%2===0?1:-1)]||!usable[id+(i<6?W:-W)]))continue;
          const score=g[id]+cost[j]*units[i];
          if(g[j]&&g[j]<=score)continue;
          if(people&&!clear(position(id),position(j),people))continue;
          if(Math.min(cost[j],cost[id])>1.26&&!line(position(id),position(j),rad+.019))continue;
          g[j]=score;back[j]=id;
          const dx=Math.abs(j%W-xx),dy=Math.abs(Math.floor(j/W)-yy);
          push(j,score+Math.max(dx,dy)+.41421356*Math.min(dx,dy));
        }
      }
      if(!closed[end])return [];
      const rev=[pos];let k=end;
      while(k!==start){rev.push(position(k));k=back[k]}
      rev.push(position(k));
      const result=[];
      let at=p;
      for(let i=rev.length-1;i>=0;){
        let j=0;
        for(;j<i;j++)if(free(at,rev[j],rad+.041))break;
        if(!free(at,rev[j],rad-.001))return [];
        at=rev[j];result.push(at);i=j-1;
      }
      return result;
    }
    return {height,clearance,nearest,open,step,ray,boom,line,find,clear,dist,rad};
  }
  async function load(){return parse(await LocalIsland.get('Footing'))}
  return {load,parse};
})();
