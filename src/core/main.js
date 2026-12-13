import * as T from '../../vendor/three.module.js'
import sky from '../env/index.js'
import land from '../world/city/index.js'
import life from '../gameplay/index.js'
import controls from './motion.js'
import ui from '../ui/index.js'
import courier from '../vehicles/courier.js'

const $=id=>document.getElementById(id), params=new URLSearchParams(location.search)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,innerWidth/innerHeight,.05,40000)
const gl=document.createElement('canvas').getContext('webgl2',{antialias:true,powerPreference:'high-performance'})
const reverse=!!gl.getExtension('EXT_clip_control')
const renderer=new T.WebGLRenderer({canvas:gl.canvas,context:gl,reversedDepthBuffer:reverse,logarithmicDepthBuffer:!reverse})
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.05
$('view').append(renderer.domElement)
function rng(name){
  let x=4812
  for(const c of name)x=Math.imul(x^c.charCodeAt(0),16777619)
  return ()=>((x=Math.imul(1664525,x)+1013904223>>>0)/4294967296)
}
const world={
  fromCyl:(a,z,r=3000)=>new T.Vector3(Math.sin(a)*r,-Math.cos(a)*r,z),
  toCyl:p=>({theta:Math.atan2(p.x,-p.y),r:Math.hypot(p.x,p.y),z:p.z}),
  up:a=>new T.Vector3(-Math.sin(a),Math.cos(a),0),
  gravityAt:p=>new T.Vector3(p.x,p.y,0).multiplyScalar(9.81/3000)
}
function district(theta,z,h){
  if(h<0)return 'The Warrens'
  if(h>2770)return 'The Spindle'
  if(h>5&&Math.abs(z)<45&&Math.abs(Math.sin((theta-.024)*3))<.07)return 'The Spokes'
  return z<-13000?'Iris Station':z<-9000?'Old Hull':z<-5500?'The Quiet':z<-2100?'Canopy':z<2100?'Ribtown':z<12000?'The Long Fields':z<15100?'Saltglass Sea':'The Falls of Aft'
}
let timeout
function toast(text){
  $('toast').textContent=text;$('toast').hidden=false
  clearTimeout(timeout);timeout=setTimeout(()=>$('toast').hidden=true,3500)
}
const sites=[['Festival',-30,0],['Courier',-650,0],['Archive',900,-12],['Spindle',0,2900],['Iris',-14900,0]].map(([label,z,h])=>({label,z,h,theta:0}))
const player={theta:0,z:0,h:0,yaw:0,pitch:.06,speed:0,mode:'Foot'}
const shot=params.get('shot'),manual=params.has('manual')
const g=window.game={scene,camera,renderer,THREE:T,world,rng,keys:new Set(),sites,player,district,toast,obstacles:[],
  playing:false,mission:0,resonance:0,iris:0,elapsed:0,hour:18,daylight:1,weather:0,quality:params.get('quality')||'high',
  vista:0,muted:false,look:1,photo:false,perf:params.has('perf'),shot}
g.resize=()=>{
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(({ultra:Math.min(2,devicePixelRatio),high:1,medium:.78,low:.55})[g.quality]||1)
  renderer.setSize(innerWidth,innerHeight)
}
onresize=g.resize;g.resize()
function view(a,z,h,yaw,pitch,bank=0){
  camera.position.copy(world.fromCyl(a,z,3000-h))
  camera.rotation.set(pitch,-yaw,a,'ZYX')
  camera.rotateZ(bank)
}
const shots=g.shots={
  ribtown_dusk_lookup:[0,-190,5,.74,1.04,18],
  long_fields_overhead:[.3,8400,680,1.27,-.14,12],
  spoke_ride_halfway:[0,145,1500,.97,-.75,15],
  falls_of_aft_mist:[-.33,14400,365,2.35,.51,13],
  spindle_zero_g:[.45,1490,2840,.73,.12,18],
  quiet_lights_on:[0,-6300,260,-.73,-.12,20],
  iris_opening:[.15,-12800,2080,.13,.18,14]
}
const vistas=[[.2,1880,535,-.39,.115,.085],[.23,9810,730,1.19,-.15,.12],[-.42,14340,515,2.33,.51,0]]
const ticks=[],times=g.times={}
for(const [name,init] of Object.entries({land,sky,life,controls,courier,ui})){
  try{const fn=init(g);if(fn)ticks.push({name,fn})}catch(err){console.error(name,err)}
}
function frame(dt){
  g.elapsed+=dt
  if(shot||manual){
    const [a,z,h,y,p,hour]=shots[g.shot]||[...vistas[0].slice(0,5),18]
    const f=g.travel??0
    if(g.route)view(...g.route)
    else view(a,z-f*270,h+f*40,y+f*.28,p-f*.08)
    g.hour=hour??16;g.iris=g.shot==='iris_opening'?(g.travel==null?1:f):0
  }else if(!g.playing&&!g.paused){
    const [a,z,h,y,p,b]=vistas[g.vista]
    view(a,z,h+Math.sin(g.elapsed*.13)*4,y+Math.sin(g.elapsed*.08)*.012,p,b)
  }else if(g.playing&&!g.photo){
    g.hour=(g.hour+dt/110)%26
    if(g.mission===5&&g.iris<1){
      g.iris=Math.min(1,g.iris+dt/17)
      const s=T.MathUtils.smoothstep(g.iris,0,1)
      view(0,-14900+s*21000,150+s*2510,0,.98*(1-s))
      if(g.iris===1){player.pitch=1.05;player.yaw=0;toast('First light  /  Vael remembers')}
    }else{
      g.move(dt)
      view(player.theta,player.z,player.h+1.72,player.yaw,player.pitch,g.bank)
      if(g.distance){camera.translateZ(g.distance);camera.translateY(1)}
    }
  }
  g.daylight=.04+.96*T.MathUtils.smoothstep(Math.cos((g.hour-13)*Math.PI/13),-.22,.45)
  if(g.playing&&g.resonance===5&&g.iris===1)g.daylight*=.52
  camera.updateMatrixWorld()
  for(const tick of ticks){
    const start=performance.now()
    try{tick.fn(dt)}catch(err){console.error(tick.name,err);tick.fn=()=>{}}
    times[tick.name]=performance.now()-start
  }
  renderer.render(scene,camera)
}
g.frame=frame
let last=performance.now(),stamp=last,n=0
function loop(t){
  const dt=Math.min(.1,Math.max(0,(t-last)*.001));last=t
  if(!g.paused)frame(dt)
  $('perf').hidden=!g.perf
  if(++n&&t-stamp>=500){
    const info=renderer.info.render
    $('perf').textContent=`${Math.round(1000*n/(t-stamp))} fps / ${info.calls} calls / ${info.triangles} tris`
    stamp=t;n=0
  }
  requestAnimationFrame(loop)
}
if(shot||manual)$('menu').hidden=true
frame(0)
g.ready=true;$('start').disabled=false
if(!manual)requestAnimationFrame(loop)
