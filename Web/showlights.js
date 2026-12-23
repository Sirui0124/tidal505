/* 翻潮. The LED wall, floor reflections, moving heads and follow lamps
   all run from the same musical clock. All colours are linear here. */
'use strict';
const Showlights=(()=>{
  const T=HH,pi=Math.PI,V=T.Vector3,sat=x=>Math.min(1,Math.max(0,x));
  const sets=[
    [0xc8cdda,0xe7a0bd,0xfff3f2,0x68465c],
    [0xd0e2ec,0xd9a5bd,0xf6f2f0,0x645877],
    [0xe8b9cd,0x9fbccd,0xf6f2f0,0x454968],
    [0xb8c9e4,0xc782a6,0xf6f2f0,0x613954],
    [0xe7c7d8,0xc689ab,0xfff6f3,0x4f455e]
  ];
  const led=`
    varying vec2 screen;
    uniform float beat,amp,seq,motif;
    uniform vec3 shade0,shade1,pearl,marine;
    float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float mist(vec2 p){
      vec2 i=floor(p),s=fract(p);s=s*s*(3.-2.*s);
      return mix(mix(hash(i),hash(i+vec2(1,0)),s.x),mix(hash(i+vec2(0,1)),hash(i+1.),s.x),s.y);
    }
    float ink(float d,float w){return 1.-smoothstep(w*.57,w+max(fwidth(d),.002),abs(d));}
    void main(){
      vec2 q=(screen-.5)*vec2(17.39,7.86);
      q.y+=1.086;
      float t=beat*.373;
      float horizon=q.y+.343;
      vec2 p=q;
      p.y-=.356+.122*sin(t*.734);
      float r=length(p),a=atan(p.y,p.x);
      float speed=beat*.205;
      float sun=1.438+.39*seq+.025*amp;
      float misty=.53*mist(p*1.2+vec2(t*.28,.362))+.37*mist(p*.48-.033*t)+.1*mist(p*3.+t*.82);
      vec3 sea=mix(marine*vec3(.22,.39,.68),shade0*.56,pow(clamp(1.-abs(horizon)*.264,0.,1.),1.82));
      vec3 tone=sea*(.48+.56*misty);
      float glow=exp(-abs(horizon)*.81-abs(p.x)*.18);
      tone+=shade1*glow*.775;
      tone+=pearl*pow(glow,2.2)*.5;
      float wave=.1*sin(3.*a+t)+.04*sin(8.*a+1.4*t);
      float disk=1.-smoothstep(sun-.016,sun+.009,r);
      float lines=mix(.58,1.,smoothstep(.12,.29,fract(12.*p.y-.5*speed)))*.32+.68;
      vec3 sky=mix(shade1,pearl,smoothstep(-1.5,1.43,p.y));
      tone=mix(tone,sky*(.945+.36*misty)*lines,disk);
      tone+=pearl*.162*exp(-abs(r-sun)*2.77)+pearl*ink(r-sun,.008)*1.06;
      for(int k=0;k<4;k++){
        float b=float(k);
        float d=r-(1.735+.67*seq+.17*b+(.13+.07*b)*sin(a*3.+t+b*.31)+.116*cos(a*6.-t*.77));
        tone+=mix(shade0,pearl,b*.26)*(.54+.19*b)*ink(d,.004+.013*mod(b,2.))*(.51+.35*sin(a*7.+speed*1.3+b));
      }
      float spokes=smoothstep(.93,.999,cos(a*78.+speed*1.05))*ink(r-sun-.217,.045);
      tone+=pearl*spokes*.57;
      float grit=mist(vec2(p.x*.72+t*.52,horizon*11.82+t*.57));
      float y=horizon+.14*sin(p.x*1.45+t*.7)+.084*sin(p.x*.816-t*.83);
      vec3 water=mix(marine*.18,shade0*.33,smoothstep(-1.63,.0,y));
      water+=mix(shade1,pearl,.52)*pow(1.-smoothstep(.0,2.05,abs(p.x+.32*sin(24.*y+t))),1.5)*(.1+1.7*smoothstep(.45,.92,grit));
      tone=mix(tone,water,1.-smoothstep(-.02,.02,y));
      for(int k=0;k<9;k++){
        float b=float(k);
        float u=y+b*.18-.42*sin(.87*p.x+t*.87+.35*b)*(.35+.65*seq)-.04*cos(2.59*p.x-.73*t+.73*b);
        tone+=mix(shade0,pearl,.73-.068*b)*ink(u,.008+.011*grit)*(.32+.63*grit+.26*amp);
      }
      float tide=abs(p.x)*.43+.72*sin(.816*p.x+speed);
      tone+=shade0*(.39+.53*seq)*exp(-abs(horizon-tide)*1.74)*smoothstep(1.06,6.,abs(p.x));
      vec2 specks=vec2(p.x*.93+.18*sin(t+.72*p.y),p.y-.32*t)*6.12;
      float star=hash(floor(specks));
      float blip=smoothstep(.947,.979,star)*(1.-smoothstep(.012,.076,length(fract(specks)-.5)));
      tone+=pearl*blip*(.81+.76*sin(beat*.8+star*95.));
      tone*=.985+.015*cos(screen.y*1782.75);
      tone*=.51+.28*seq+.19*amp;
      gl_FragColor=vec4(tone,1.);
    }`;
  const v=`varying vec2 screen;void main(){screen=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  function create(W,origin,U){
    const {group,lamp}=origin;
    const {bulbs,sun,sky,bounce}=lamp;
    const obj=x=>({value:x}),c=x=>new T.Color(x);
    const env={beat:obj(0),amp:U.bars,seq:obj(0),motif:obj(0),shade0:U.shade0,shade1:U.shade1,pearl:obj(c(0xffdab3)),marine:obj(c(0x1b589b))};
    const screen=new T.Mesh(new T.PlaneGeometry(17.39,7.86),new T.ShaderMaterial({uniforms:env,vertexShader:v,fragmentShader:led,toneMapped:false}));
    screen.rotation.x=pi/2;screen.position.set(0,5.12,3.925);group.add(screen);
    const rays=[];
    const beamText=`
      varying vec2 screen;
      uniform vec3 ink;
      uniform float strength;
      void main(){
        float z=screen.y;
        float edge=pow(abs(sin(screen.x*3.1415926*2.)),.68);
        float intensity=pow(z,2.08)*(.72+.28*edge)+.034;
        gl_FragColor=vec4(ink,clamp(strength*intensity,0.,.9));
      }`;
    const beamGeo=new T.CylinderGeometry(.084,.663,1,25,1,true);
    function beam(x,y,z,side,k,kind=0){
      const u={ink:obj(c(0xffffea)),strength:obj(.24)};
      const m=new T.ShaderMaterial({uniforms:u,vertexShader:v,fragmentShader:beamText,transparent:true,side:T.BackSide,
        depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
      const body=new T.Mesh(beamGeo,m);body.renderOrder=2;body.frustumCulled=false;group.add(body);
      rays.push({o:new V(x,y,z),u,body,side,k,kind});
    }
    for(const s of [-1,1]){
      for(let k=0;k<4;k++)beam(s*(k+1.5)*1.24,2.58,6.445,s,k,0);
      for(let k=0;k<5;k++)beam(s*5.39,3.75,.97+k*.903,s,k,1);
      for(let k=0;k<4;k++)beam(s*(k+1)*.70875,3.07,.844,s,k,2);
    }
    const beamAxis=new V(0,1,0),end=new V(),dir=new V();
    const count=390,pts=new Float32Array(3*count),data=new Float32Array(3*count);
    let seed=117;
    const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let i=0;i<count;i++){
      pts.set([(rng()-.5)*16,rng()*8-3,rng()*7.01],3*i);
      data.set([rng(),rng(),rng()],i*3);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pts,3));
    geo.setAttribute('a',new T.BufferAttribute(data,3));
    const glitter=new T.Points(geo,new T.ShaderMaterial({uniforms:env,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:`attribute vec3 a;uniform float beat,seq,amp;varying vec3 o;varying float alpha;
      void main(){
        vec3 q=position;
        q.x+=.61*sin(.72*beat*a.y+a.x*49.)+.42*sin(.5*beat+a.z*87.);
        q.z=mod(q.z-beat*(.031+.085*a.z)+24.,7.)-.57;
        vec4 p=modelViewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp((33.*a.x+8.)/max(.53,-p.z),1.9,18.);
        alpha=smoothstep(.7,3.,-p.z)*(.47+.36*sin(beat*2.14+69.*a.y))*(.58+.58*seq+.16*amp);
        o=a;
      }`,fragmentShader:`uniform vec3 pearl,shade0;varying vec3 o;varying float alpha;
        void main(){vec2 xy=gl_PointCoord-.5;
          float r=length(xy);gl_FragColor=vec4(mix(shade0,pearl,o.y)*3.,alpha*(1.-smoothstep(.03,.49,r)));}
      `}));
    glitter.frustumCulled=false;group.add(glitter);
    let current=-1;
    const paint=new T.Color(),sunBase=new T.Color(0xfff1e3);
    function set(index,beat,lock=0){
      const pulse=Math.pow(.5+.5*Math.cos(beat*2*pi),3.);
      const quarter=.5-.5*Math.cos(pi*beat/2.);
      const chorus=sat((beat-14.)/2)*(1.-sat((beat-43)/4));
      env.beat.value=beat;env.amp.value=pulse;env.seq.value=chorus;env.motif.value=index;
      if(index!==current){
        current=index;
        ['shade0','shade1','pearl','marine'].forEach((id,i)=>env[id].value.setHex(sets[index][i]));
      }
      const pale=env.pearl.value,a=env.shade0.value,b=env.shade1.value;
      sky.intensity=.78+.06*quarter;
      sun.intensity=2.49+.32*pulse;sun.color.copy(sunBase).lerp(pale,.13);
      bounce.position.set(-3.5,4.91,4.9);bounce.color.copy(a);bounce.intensity=2.6+.36*quarter;
      bulbs[0].color.copy(a);bulbs[1].color.copy(b);bulbs[2].color.copy(sunBase);
      bulbs[0].intensity=17.73+6*quarter+3.5*pulse+4.*chorus;
      bulbs[1].intensity=15.74+3*(1.-quarter)+4*pulse+7*chorus;
      bulbs[2].position.set(.97*Math.sin(beat*.468),-2.63,1.54);
      bulbs[2].intensity=4.62+.31*quarter+.82*pulse;
      for(const {o,u,body,k,side:s,kind}of rays){
        const theta=beat*.554+k*.48+kind*.52;
        const sw=Math.sin(theta);
        const hit=Math.cos(.726*beat+k*.23);
        if(kind===0)end.set(s*(1.24+k*1.04+2.52*sw),-2.63+1.85*hit,-.7);
        if(kind===1)end.set(s*(1.4-k*1.27+2.71*sw),-2.4,4.91+3.43*hit+.61*k);
        if(kind===2)end.set(s*(1.46+.97*k+1.77*sw),.5+2.59*hit,7.94);
        dir.subVectors(o,end);const len=dir.length();
        body.position.copy(end).addScaledVector(dir,.5);body.scale.set(kind===2?.69:1,len,kind===2?.69:1);
        body.quaternion.setFromUnitVectors(beamAxis,dir.normalize());
        paint.copy((k+kind)%2===0?a:b).lerp(pale,.16+.15*sw);
        u.ink.value.copy(paint).multiplyScalar(1.44);
        u.strength.value=(kind===1?.063:kind===2?.095:.046)*(.93+.84*chorus+.71*pulse+.45*lock)*(.78+.22*Math.cos(k+beat));
      }
    }
    set(0,0);
    return {set,env};
  }
  return {create};
})();
