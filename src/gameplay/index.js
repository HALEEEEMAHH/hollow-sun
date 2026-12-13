import {kit,people,traffic} from './streets.js'
import audio from './audio.js'

function seeds(g){
  const T=g.THREE, rand=g.rng('pollen')
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:36000},()=>rand()),3))
  const time={value:0}, dusk={value:0}
  const points=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{time,dusk},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float time,dusk;
      varying float heat;
      void main(){
        float f=fract(position.x+time*.006);
        float r=mix(2996.,135.,smoothstep(.0,.41,f)*dusk)-position.y*58.;
        float a=position.z*.34+sin(f*19.)*.31+time*.013;
        vec3 p=vec3(r*sin(a),-r*cos(a),11100.-f*(8400.+13300.*dusk));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(1250./gl_Position.w,1.,6.);
        heat=(.56+.44*sin(time*3.+position.y*74.))*(.24+dusk)*sin(f*3.14159);
      }`,
    fragmentShader:`
      varying float heat;
      void main(){
        gl_FragColor=vec4(2.,.91,.22,heat*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));
      }`
  }))
  points.frustumCulled=false
  g.scene.add(points)
  return ()=>{
    time.value=g.elapsed
    dusk.value=1-g.daylight
  }
}

function story(g){
  const goals=['Tune the festival bell','Follow the courier through Ribtown','Recover the memory below the Warrens','Wake TIDE at the spindle','Release the iris','First light • Explore Vael']
  const messages=['A courier stole the echo. Follow its amber light.','The song came from below. Find the recording.','TIDE • I remember you. Or your grandmother.','TIDE • I kept the dawn for you.','TIDE • Nine centuries. Look up.']
  const {place,draw,frame}=kit(g,80)
  function update(){
    const s=g.target=g.sites[g.mission]??null
    const p=g.player
    const near=s && Math.hypot(p.z-s.z,p.h-s.h,2*(3000-s.h)*Math.sin((p.theta-s.theta)/2))<(g.mission===3?32:9)
    g.objective=(near?'[F] ':'')+goals[g.mission]
    return near
  }
  g.use=()=>{
    if(!update())return false
    const msg=messages[g.mission++]
    g.resonance=g.mission
    update()
    g.toast(msg)
    return true
  }
  update()
  return frame((t,p)=>{
    update()
    function drone(a,z,h,color){
      place(a,z,h+.24*Math.sin(t*3),t)
      draw(0x385063,0,0,0,.88,.45,.88)
      draw(color,0,0,0,1.24,.29,1.24,0,0,true)
      for(const x of [-.52,.52])draw(0xebdfbb,x,0,0,.16,.72,.48,x)
    }
    const s=g.target
    if(s)drone(s.theta,s.z,s.h+2,0xffba35)
    if(g.mission===1)drone(0,Math.max(-644,Math.min(-38,p.z-22)),3,0xffae23)
    for(let i=1;i<g.resonance;i++){
      const a=t*.57+i*2.4
      drone(p.theta+Math.sin(a)*5/Math.max(10,3000-p.h),p.z+5*Math.cos(a),p.h+3+i*.45,0x50fff2)
    }
  })
}

export default function init(game){
  const ticks=[]
  for(const setup of [story,seeds,traffic,people,audio]){
    try{ticks.push(setup(game))}catch(error){console.error(setup.name,error)}
  }
  return dt=>{
    for(let i=ticks.length-1;i>=0;i--){
      try{ticks[i](dt)}catch(error){
        console.error(error)
        ticks.splice(i,1)
      }
    }
  }
}
