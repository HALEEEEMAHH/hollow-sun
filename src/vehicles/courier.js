export default function courier(g){
  const {THREE:T,camera,scene}=g
  const ship=new T.Group()
  const metal=color=>new T.MeshStandardMaterial({color,roughness:.38,metalness:.44})
  const hull=metal(0xbdc6c0),carbon=metal(0x172b38),glass=metal(0x243f4e),paint=metal(0xe16d27)
  const lamp=new T.MeshBasicMaterial({color:new T.Color(6,1.7,.22)})
  const white=new T.MeshBasicMaterial({color:0xfff2cf})
  function part(geo,mat,x,y,z,w,h,d,roll=0){
    const m=new T.Mesh(geo,mat)
    m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=roll
    ship.add(m);return m
  }
  const box=new T.BoxGeometry(),shell=new T.SphereGeometry(1,16,10)
  part(shell,carbon,0,0,0,1.5,1,6)
  part(shell,hull,0,.31,-.8,1.48,.84,5.6)
  part(shell,glass,0,.94,-1.54,.91,.65,2.83)
  part(box,carbon,0,.4,2.8,2.25,.84,3.7)
  for(let i=0;i<6;i++)part(box,hull,0,.85,1.6+i*.43,1.45,.12,.18)
  for(const s of [-1,1]){
    for(const [mat,y,width,offset] of [[hull,0,2.85,0],[carbon,.02,.62,1.3],[paint,.19,.44,-1.04]]){
      const m=part(box,mat,s*6,y+.5,.7+offset,11,.28,width,s*.09)
      m.geometry=box.clone()
      m.geometry.applyMatrix4(new T.Matrix4().makeShear(0,s*4.7/width,0,0,0,0))
    }
    part(box,carbon,s*11.4,1.12,3,1,.6,2.66,s*.2)
    part(box,lamp,s*11.4,1.19,4.4,.72,.18,.1)
    part(box,carbon,s*3.6,1.34,2, .31,3.5,1.7,-s*.4).rotation.x=.51
    part(box,paint,s*4.2,2.56,2.75,.36,.54,1.7,-s*.4).rotation.x=.51
    part(shell,hull,s*3,0,.4,1.14,.94,4.55)
    for(let i=0;i<5;i++){
      const m=part(new T.CylinderGeometry(1,1,.56,12),i===4?lamp:i===1?paint:carbon,s*3,0,2.9+i*.45,1-i*.09,1,.93-i*.09)
      m.rotation.x=Math.PI/2
    }
    part(shell,white,s*3,0,5,.5,.42,.32)
    const c=document.createElement('canvas');c.width=c.height=128
    const ctx=c.getContext('2d'),f=ctx.createRadialGradient(64,64,0,64,64,64)
    f.addColorStop(0,'#fff5c3');f.addColorStop(.22,'#ff8636a8');f.addColorStop(1,'#f8470800')
    ctx.fillStyle=f;ctx.fillRect(0,0,128,128)
    const fire=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,depthWrite:false}))
    fire.position.set(s*3,0,5.56);fire.scale.set(5.4,3.1,1);ship.add(fire)
  }
  scene.add(ship)
  return ()=>{
    const t=g.elapsed
    ship.visible=!g.playing&&!g.paused&&(!g.shot||g.shot==='ribtown')
    if(!ship.visible)return
    const d=Math.max(38,34/camera.aspect*1.62)
    ship.position.set(.27*d*camera.aspect,-.095*d+Math.sin(t*.76)*.47,-d).applyQuaternion(camera.quaternion).add(camera.position)
    ship.quaternion.copy(camera.quaternion)
    ship.rotateY(.42);ship.rotateX(.67);ship.rotateZ(-.31+.06*Math.sin(t*.57))
  }
}
