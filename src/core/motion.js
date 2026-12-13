export default function controls(g){
  const {world,player:p,keys:k,THREE:T,scene,toast}=g, clamp=T.MathUtils.clamp
  const tunnels=new T.Group()
  scene.add(tunnels)
  const box=(x,y,z,w,h,d,color,lit=false)=>{
    const mat=lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.52,metalness:.38})
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
    m.position.set(x,y-3012,z);tunnels.add(m)
  }
  box(0,-.2,900,16,.4,300,0x455765)
  for(const x of [-8,8])box(x,5,900,.5,10,300,0x324350)
  for(let z=750;z<1052;z+=10){
    box(0,8,z,16,1,1,0x6a8292)
    for(const x of [-7,7]){
      box(x,4,z,1,8,1,0x516375)
      box(x*.92,3,z,.12,4,.2,0xffac59,true)
    }
  }
  const craft=new T.Group()
  scene.add(craft)
  for(const side of [-1,1]){
    const wing=new T.Mesh(new T.BoxGeometry(3,.11,.9),new T.MeshStandardMaterial({color:0xf1a157}))
    wing.position.x=side*1.4;wing.rotation.y=-side*.44;wing.rotation.z=side*.18;craft.add(wing)
  }
  const body=new T.Mesh(new T.SphereGeometry(1),new T.MeshStandardMaterial({color:0x394957,metalness:.7,roughness:.33}))
  body.scale.set(.55,.42,2);craft.add(body)
  let vertical=0,drift=0,hover=false,underground=false
  const key=code=>Number(k.has(code)), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const near=(a,z,r)=>Math.hypot(wrap(a-p.theta)*3000,z-p.z)<r
  g.arrive=({theta=0,z,h=0})=>{
    underground=h<0
    Object.assign(p,{theta,z,h,speed:0,yaw:0,pitch:.06,mode:h>2700?'Drift':h>0?'Glider':'Foot'})
    if(!underground)for(const b of g.obstacles){
      if(near(b.theta,b.z,b.radius+1))p.h=Math.max(p.h,b.height)
    }
    vertical=drift=g.bank=0;hover=false
  }
  g.action=code=>{
    if(code==='Space'&&p.mode==='Foot'&&Math.abs(vertical)<.01)vertical=6.3
    if(code==='KeyH'&&p.h>1400){hover=!hover;toast(hover?'Hover':'Thrust restored')}
    if(code==='KeyC')g.distance=g.distance?0:7
    if(code!=='KeyF'||g.use?.())return
    if(p.h<0)g.arrive({z:890})
    else if(near(0,900,25)&&p.h<5)g.arrive({z:935,h:-12})
    else if(p.mode==='Lift'){p.mode=p.h>2700?'Drift':'Glider'}
    else if((p.mode==='Foot'||(p.mode==='Drift'&&Math.abs(p.h-2900)<5))&&Math.abs(p.z)<45&&Math.abs(Math.sin((p.theta-.024)*3))<.08){
      const spoke=Math.round((p.theta-.024)*3/Math.PI)
      p.mode='Lift';p.theta=wrap(spoke*Math.PI/3+.009);p.z=0;p.pitch=-.78
      p.speed=p.h>1500?-145:145
    }else if(p.mode==='Glider'||p.mode==='Drift'){
      g.arrive({z:p.z,theta:p.theta});toast('Landed')
    }else if(p.mode!=='Foot')p.mode='Foot'
    else if(p.z>12000)p.mode='Sail'
    else if(Math.abs(p.z)<2100&&Math.abs(wrap(p.theta)*3000)>12&&Math.abs(wrap(p.theta)*3000)<24)p.mode='Rail'
    else{p.mode='Glider';p.h+=4;p.pitch=.25}
    if(p.mode!=='Lift')p.speed=0
    vertical=drift=0;hover=false
  }
  g.move=dt=>{
    const f=key('KeyW')-key('KeyS'),s=key('KeyD')-key('KeyA'),boost=key('Space')
    p.yaw+=(key('ArrowRight')-key('ArrowLeft'))*dt*1.5
    p.pitch=clamp(p.pitch+(key('ArrowUp')-key('ArrowDown'))*dt,-1.55,1.55)
    const r=3000-p.h,gravity=world.gravityAt(world.fromCyl(p.theta,p.z,r)).length()
    let dx=0,dz=0
    g.bank=0
    if(p.mode==='Lift'){
      p.h=clamp(p.h+(p.speed||145)*dt,0,2900)
      if(p.h===2900||p.h===0){p.mode=p.h?'Drift':'Foot';p.pitch=.05}
    }else if(p.mode==='Glider'){
      p.yaw+=s*dt*1.18;g.bank=-s*.42
      p.pitch=clamp(p.pitch+f*dt,-1.4,1.4)
      p.speed=T.MathUtils.damp(p.speed,hover?0:boost?340:104,2,dt)
      dx=p.speed*Math.sin(p.yaw)*Math.cos(p.pitch)
      dz=-p.speed*Math.cos(p.yaw)*Math.cos(p.pitch)
      vertical=p.speed*Math.sin(p.pitch)+(hover?0:(1-gravity/9.81)*8)
      p.h+=vertical*dt
      if(p.h>=2830)p.mode='Drift'
      if(p.h<=0){p.h=vertical=0;p.mode='Foot'}
    }else{
      const speed=p.mode==='Rail'?132:p.mode==='Sail'?48:p.mode==='Drift'?65:key('ShiftLeft')?14:5.6
      p.speed=speed*Math.min(1,Math.hypot(f,s))
      dx=(Math.sin(p.yaw)*f+Math.cos(p.yaw)*s)*speed
      dz=(-Math.cos(p.yaw)*f+Math.sin(p.yaw)*s)*speed
      if(p.mode==='Rail'){dx=0;dz=-f*speed;if(Math.abs(p.z)>2100)p.mode='Foot'}
      if(p.mode==='Sail'&&p.z<12000)p.mode='Foot'
      if(p.mode==='Drift'){
        vertical=hover?0:65*(boost-key('ShiftLeft')+Math.sin(p.pitch)*f)
        if(p.h<2600)p.mode='Glider'
      }else vertical-=gravity*dt
      p.h+=vertical*dt
    }
    if(p.mode==='Foot'&&Math.abs(vertical)>0)drift+=2*Math.sqrt(9.81/3000)*vertical*dt
    const below=underground
    const old=p.theta,oldZ=p.z
    p.theta=wrap(old+(dx+drift)*dt/Math.max(30,r))
    p.z=clamp(oldZ+dz*dt,-15400,15400)
    let floor=below?-12:0
    if(below){p.theta=clamp(p.theta,-.002,.002);p.z=clamp(p.z,755,1045)}
    else if(p.h<920)for(const b of g.obstacles){
      if(Math.abs(b.z-p.z)>b.radius+1||!near(b.theta,b.z,b.radius+1))continue
      if(p.h>=b.height-1)floor=Math.max(floor,b.height)
      else if(p.mode==='Glider')floor=b.height+2
      else{
        p.theta=old;p.z=oldZ
        if(k.has('KeyE')){vertical=10;p.h+=dt*10}
      }
    }
    if(p.h<=floor){p.h=floor;vertical=drift=0}
    p.h=Math.min(2982,p.h)
  }
  return ()=>{
    tunnels.visible=p.h<0
    craft.visible=g.playing&&g.distance&&p.mode==='Glider'
    if(craft.visible){
      craft.position.copy(world.fromCyl(p.theta,p.z,2999-p.h))
      craft.rotation.set(p.pitch,-p.yaw,p.theta,'ZYX')
      craft.rotateZ(g.bank)
    }
  }
}
