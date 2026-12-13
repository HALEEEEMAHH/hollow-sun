const $=id=>document.getElementById(id)
export default function ui(g){
  const {player:p,keys,renderer,toast}=g, panel=$('panel'),section=panel.querySelector('section'),canvas=renderer.domElement
  let stored,drag=false
  try{stored=JSON.parse(localStorage.vael||'null')}catch{}
  const save=()=>{
    stored={player:{...p},mission:g.mission,hour:g.hour,weather:g.weather,iris:g.iris}
    try{localStorage.vael=JSON.stringify(stored)}catch{}
  }
  $('startLabel').textContent=stored?'Continue':'Begin journey'
  const vista=d=>{
    g.vista=(g.vista+d+3)%3
    $('place').textContent=['Ribtown','The Long Fields','Falls of Aft'][g.vista]
    $('dots').innerHTML=[0,1,2].map(i=>`<i class="${g.vista===i?'active':''}"></i>`).join('')
  }
  vista(0)
  $('prev').onclick=()=>vista(-1);$('forward').onclick=()=>vista(1)
  $('audio').onclick=()=>{
    g.muted=!g.muted;$('audio').setAttribute('aria-pressed',!g.muted)
  }
  $('fullscreen').onclick=async()=>{
    try{await (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}catch{toast('Fullscreen unavailable')}
  }
  function open(title,content,map=false){
    keys.clear()
    if(g.playing){
      g.paused=true;g.playing=false;document.exitPointerLock?.();g.audioContext?.suspend()
    }
    panel.querySelector('h2').textContent=title
    panel.classList.toggle('map',map)
    section.innerHTML=content
    if(!panel.open)panel.showModal()
  }
  function resume(){
    panel.close()
    if(g.paused){g.paused=false;g.playing=true;g.audioContext?.resume()}
  }
  $('close').onclick=resume
  panel.oncancel=e=>{e.preventDefault();resume()}
  const help=()=>open('Controls',[
    ['Walk / sprint / jump','WASD · Shift · Space'],['Look around','Mouse drag · Arrows'],
    ['Use / board / land','F'],['Climb at a wall','E + W'],['Glide: pitch / bank / boost','W S · A D · Space'],
    ['Drift: ascend / descend / hover','Space · Shift · H'],['Camera / photo mode','C · F2'],
    ['Map & travel / pause','M · Esc'],['Time / weather / radio','Shift + T / T · Y · R']
  ].map(([a,b])=>`<label>${a}<kbd>${b}</kbd></label>`).join('')+'<p>Press F away from an objective to launch. Use the central spoke at the festival for a lift, the rails beside the avenue for a pod, or Saltglass for a sail.</p>')
  $('controls').onclick=help
  function settings(){
    open('Settings',`<label>Quality<select id="quality">${['low','medium','high','ultra'].map(q=>`<option>${q}</option>`)}</select></label>
      <label>Look sensitivity<input id="sense" type="range" min=".2" max="2" step=".1" value="${g.look}"></label>
      <label>Sound<input type="checkbox" id="sound" ${g.muted?'':'checked'}></label>
      <label>Performance monitor<input type="checkbox" id="monitor" ${g.perf?'checked':''}></label>`)
    $('quality').value=g.quality;$('quality').onchange=e=>{g.quality=e.target.value;g.resize()}
    $('sense').oninput=e=>g.look=+e.target.value
    $('sound').onchange=$('audio').onclick
    $('monitor').onchange=e=>g.perf=e.target.checked
  }
  $('settings').onclick=settings
  $('start').onclick=()=>{
    $('menu').hidden=true;g.playing=true
    if(stored){
      g.arrive(stored.player);Object.assign(p,stored.player,{h:p.h})
      for(const key of ['mission','hour','weather','iris'])g[key]=stored[key]
      g.resonance=g.mission
    }
    if(window.AudioContext)g.audioContext??=new AudioContext()
    g.audioContext?.resume()
    toast('WASD to move  /  Drag to look  /  M for map')
  }
  function pause(){
    save()
    open('Paused','<button id="back">Resume</button><button id="help">Controls</button><button id="options">Settings</button><button id="exit">Save & return to title</button>')
    $('back').onclick=resume;$('help').onclick=help;$('options').onclick=settings
    $('exit').onclick=()=>{
      panel.close();g.paused=g.playing=g.photo=false;$('menu').hidden=false;$('startLabel').textContent='Continue'
      $('state').textContent=g.mission?'Awake':'Dormant'
    }
  }
  function map(){
    open('Vael  /  transit',`<canvas id="map" width="900" height="400"></canvas><div class="row"><button id="unroll">Flat</button><button id="spin">3D cylinder</button><button id="travel">Travel to objective</button></div><p id="tip"></p>`,true)
    const m=$('map'),c=m.getContext('2d')
    let rotate=false,angle=.3
    const angularScale=58
    const project=(a,z)=>rotate?[450+z*.021+56*Math.sin(a+angle),200+z*.003-126*Math.cos(a+angle)]:[450+z*.027,200+a*angularScale]
    const draw=()=>{
      c.fillStyle='#08131a';c.fillRect(0,0,900,400)
      c.strokeStyle='#36505f';c.lineWidth=1
      for(let i=-12;i<=12;i++){
        c.beginPath();c.moveTo(...project(i*Math.PI/12,-16000));c.lineTo(...project(i*Math.PI/12,16000));c.stroke()
      }
      const bounds=[-16000,-13000,-9000,-5500,-2100,2100,12000,15100,16000]
      bounds.forEach((z,i)=>{
        c.beginPath()
        for(let j=-40;j<=40;j++)c.lineTo(...project(j*Math.PI/40,z))
        c.stroke()
        if(!rotate&&i){
          c.save();c.translate(...project(0,(bounds[i-1]+z)/2));c.rotate(-Math.PI/2)
          c.fillStyle='#b0cacf';c.font='14px monospace';c.fillText(g.district(0,z-1,0).toUpperCase(),-150,4);c.restore()
        }
      })
      for(const [s,col] of [[p,'#6ce7ec'],[g.target,'#ffae56']]){
        if(!s)continue
        c.fillStyle=col;c.beginPath();c.arc(...project(s.theta,s.z),7,0,Math.PI*2);c.fill()
      }
      $('tip').textContent=rotate?'Drag to rotate  /  Blue: you  /  Amber: destination':'Click to travel  /  Blue: you  /  Amber: destination'
    }
    $('travel').disabled=!g.target
    $('travel').onclick=()=>{g.arrive({...g.target,z:g.target.z+5});resume()}
    $('spin').onclick=()=>{rotate=true;draw()};$('unroll').onclick=()=>{rotate=false;draw()}
    m.onpointermove=e=>{if(rotate&&e.buttons){angle+=e.movementX*.015;draw()}}
    m.onclick=e=>{
      if(rotate)return
      const theta=(e.offsetY/m.clientHeight-.5)*m.height/angularScale
      g.arrive({z:Math.max(-15400,Math.min(15400,(e.offsetX/m.clientWidth-.5)*900/.027)),theta:Math.max(-Math.PI,Math.min(Math.PI,theta))})
      resume()
    }
    draw()
  }
  onkeydown=e=>{
    if(e.repeat)return
    const code=e.code
    if(panel.open){if(code==='KeyM')resume();return}
    if(!g.playing)return
    if(code==='F2'||code==='Space')e.preventDefault()
    keys.add(code)
    if(code==='Escape'){e.preventDefault();pause()}
    else if(code==='KeyM')map()
    else if(code==='F2'){g.photo=!g.photo;$('toast').hidden=true}
    else if(code==='KeyT')g.hour=(g.hour+(e.shiftKey?25:1))%26
    else if(code==='KeyY'){g.weather=(g.weather+1)%4;toast(['Clear','Mist','Rain','Storm'][g.weather])}
    else if(!g.photo&&!(g.mission===5&&g.iris<1)){g.action(code);if(code==='KeyF')save()}
  }
  onkeyup=e=>keys.delete(e.code)
  onblur=()=>{keys.clear();drag=false}
  canvas.onpointerdown=e=>{drag=true;canvas.setPointerCapture(e.pointerId)}
  onpointerup=()=>drag=false
  onpointermove=e=>{
    if(!g.playing||!drag)return
    p.yaw+=e.movementX*.003*g.look
    p.pitch=Math.max(-1.55,Math.min(1.55,p.pitch-e.movementY*.003*g.look))
    if(g.photo){g.camera.rotateY(-e.movementX*.003);g.camera.rotateX(-e.movementY*.003)}
  }
  onpagehide=()=>{if(g.playing||g.paused)save()}
  let next=0
  return ()=>{
    $('hud').hidden=!g.playing||g.photo||g.mission===5&&g.iris<1
    if($('hud').hidden)return
    const t=g.target
    $('target').hidden=!t
    if(t){
      const v=g.world.fromCyl(t.theta,t.z,2998-t.h),dist=v.distanceTo(g.camera.position)
      v.project(g.camera)
      $('target').style.left=`${50+Math.min(39,Math.max(-39,v.x*50))}%`
      $('target').style.top=`${50-Math.min(30,Math.max(-30,v.y*50))+9}%`
      const below=t.h<0&&p.h>=0&&dist<25
      const behind=g.camera.worldToLocal(g.world.fromCyl(t.theta,t.z,2998-t.h)).z>0
      $('target').textContent=below?'F / Enter Warrens':g.objective?.startsWith('[F]')?'F / Use':`${behind?'Turn around / ':''}${t.label}  ·  ${Math.round(dist)} m`
    }
    if(g.elapsed<next)return
    next=g.elapsed+.15
    $('mission').innerHTML=`<strong>${g.district(p.theta,p.z,p.h)}  /  TIDE ${g.resonance}</strong><br>${g.objective||''}`
    $('stats').textContent=`${p.mode}   /   ${Math.round(p.h)} m   /   ${(1-p.h/3000).toFixed(2)} g   /   ${Math.floor(g.hour)}:${String(Math.floor(g.hour%1*60)).padStart(2,'0')}`
    $('keys').textContent='F Use   ·   M Map   ·   Esc Pause'
  }
}
