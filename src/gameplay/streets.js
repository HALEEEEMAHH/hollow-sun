const {sin,cos,PI,abs}=Math
const amber=0xffbf52, jade=0x45ffed, bone=0xdcd8bb, iron=0x314354

// Local +Y points up the spoke and +Z follows the lane.
export function kit(g,n){
  const T=g.THREE, root=new T.Object3D(), part=new T.Object3D()
  const solid=new T.InstancedMesh(new T.CylinderGeometry(.41,.51,1,6),
    new T.MeshStandardMaterial({roughness:.66,metalness:.22}),n)
  const glow=new T.InstancedMesh(new T.OctahedronGeometry(.6),
    new T.MeshBasicMaterial({color:new T.Color(3,3,3)}),n)
  const color=new T.Color()
  for(const mesh of [solid,glow]){
    mesh.frustumCulled=false
    g.scene.add(mesh)
  }
  function place(a,z,h,yaw=0,s=1){
    root.position.set((3000-h)*sin(a),(h-3000)*cos(a),z)
    root.rotation.set(0,yaw,a,'ZYX')
    root.scale.setScalar(s)
    root.updateMatrix()
  }
  function draw(c,x,y,z,w,h,d,roll=0,pitch=0,lit=false){
    const mesh=lit?glow:solid
    part.position.set(x,y,z)
    part.rotation.set(pitch,0,roll)
    part.scale.set(w,h,d)
    part.updateMatrix()
    mesh.setMatrixAt(mesh.count,part.matrix.premultiply(root.matrix))
    mesh.setColorAt(mesh.count++,color.set(c))
  }
  function frame(render){
    return ()=>{
      solid.count=glow.count=0
      render(g.elapsed,g.player)
      for(const m of [solid,glow]){
        m.instanceMatrix.needsUpdate=true
        if(m.instanceColor)m.instanceColor.needsUpdate=true
      }
    }
  }
  return {place,draw,frame}
}

export function people(g){
  const {place,draw,frame}=kit(g,1650)
  const rand=g.rng('lanterns')
  const walkers=Array.from({length:520},(_,i)=>({
    origin:i<96?-38:i<270?rand()*4000-2000:rand()*23000-11000,
    lane:(2.6+rand()*19)*(i%2?1:-1),
    size:.82+rand()*.36,phase:rand()*2*PI,
    coat:[0xc24b26,0x257475,bone,0xd89731,0x533947,iron][i%6]
  }))
  return frame((t,p)=>{
    let count=0
    walkers.forEach(({origin,lane,size,phase,coat},i)=>{
      if(abs(origin-p.z)>430 || abs(p.h)>400)return
      const angle=phase+t*.053*size
      const z=origin+26*sin(angle)
      const a=(lane+1.7*cos(angle))/3000
      if(abs(sin((a-p.theta)/2))*6000>400)return
      if(count++>=165)return
      const robot=i%6===5
      const stride=15000+z/(1.16*size)+phase
      const lift=.035*abs(sin(2*PI*stride))
      place(a,z,0,Math.atan2(-1.7*sin(angle),26*cos(angle)),size)
      draw(coat,0,1.13+lift,0,.49,.84,.35)
      draw(robot?iron:[0x683e34,0xc18460,0x996349][i%3],0,1.7+lift,.03,.245,.31,.26)
      draw(robot?jade:iron,0,1.74+lift,.14,.26,.085,.09,0,0,robot)
      draw(robot?bone:coat,0,1.84+lift,0,.31,.14,.32)
      for(const side of [-1,1]){
        const u=(stride+(side+1)*.25)%1
        const step=(.25-abs(abs(u)-.5))*1.16
        const foot=.11*Math.max(0,sin(2*PI*u))
        draw(iron,side*.115,.43+foot/2,step/2,.162,.87-foot,.19,0,-Math.atan2(step,.86))
        draw(coat,side*.266,1.2+lift,-step*.57,.135,.59,.16,side*.11,step)
      }
      if(i%13===0){
        const sway=sin(t+phase)
        draw(amber,1,5,-2,.014,8.5,.014,-.24,-.49,true)
        draw(i%2?jade:amber,2,8.6,-4,1.9,3,.24,.32*sway,-.36,true)
        for(let k=1;k<=5;k++)draw(coat,2+sway*k*.13,7.4-k*.34,-4-k*.22,.19,.38,.08,.3*sway,.5)
      }
    })
  })
}

export function traffic(g){
  const {place,draw,frame}=kit(g,2100)
  const rand=g.rng('couriers')
  const lanes=Array.from({length:268},()=>rand()*2*PI)
  return frame(t=>{
    lanes.forEach((phase,i)=>{
      const dir=i%2?1:-1
      const c=[bone,iron,0x228988,0xb55a31,0xc99138][i%5]
      const ship=i<44, pod=i>=44&&i<90, tug=i>=90&&i<125
      if(ship){
        place(phase+t*.004*dir,12170+i*60,.7,dir*PI/2,.85+phase*.14)
        draw(iron,0,0,0,6,3,24)
        draw(bone,0,10,0,.34,22,.34)
        for(const side of [-1,1]){
          draw(side===1?bone:c,side*3,11,0,7,18,.62,side*.31,-.14)
          draw(amber,side*3,1,-3,.48,.45,12,0,0,true)
        }
        return
      }
      if(pod){
        const z=((i-44)*680+t*dir*40+31200)%31200-15600
        for(let j=0;j<3;j++){
          place(.008*dir,z-j*dir*10,1.68,dir===1?0:PI)
          draw(iron,0,0,0,3,3,11)
          draw(c,0,.9,0,3.15,1.3,10)
          draw(amber,0,.26,0,3.55,.58,11,0,0,true)
        }
        return
      }
      const radius=tug?88+i%7*8:[200,600,1500,2700][i%4]
      const speed=tug?8:68
      const z=(tug?440:13800)*sin(phase*4+t*.009)
      const vz=(tug?440:13800)*.009*cos(phase*4+t*.009)
      place(phase+dir*t*speed/radius,z,3000-radius,Math.atan2(dir*speed,vz),tug ? .34 : .8+phase*.11)
      draw(c,0,0,0,3,3,17)
      draw(iron,0,1,2,2.4,2,8)
      for(const side of [-1,1]){
        draw(c,side*5,.35,-1,12,.62,tug?8:4,.09*side)
        draw(iron,side*6,0,-2,1.6,1.5,6)
        draw(side===1?amber:jade,side*6,0,-5,1.5,1.5,4,0,0,true)
      }
    })
  })
}
