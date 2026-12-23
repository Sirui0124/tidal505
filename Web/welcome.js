'use strict';
const StarWelcome=(()=>{
 const host=document.createElement('section');host.id='welcome';document.getElementById('app').append(host)
 const root=host.attachShadow({mode:'open'}),build=installStageBoard(root)
 let show
 return {cast(){},hide(){},saved(){},board(s,tryout){show??=build();show(CampTheme.active(s)?1:s.idx===0?0:s.idx+1,s,tryout)},
 photo:no=>Tide.portrait(Tide.ordered[+no-1]?.id),still:no=>Tide.portrait(Tide.ordered[+no-1]?.id),
 get reading(){return !!root.getElementById('notice')?.open}}
})()
