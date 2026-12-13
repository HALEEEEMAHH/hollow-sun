export default function init(game) {
  if (!game?.THREE || !game.scene || !game.world || !game.rng) return
  const T = game.THREE
  const roll = game.rng('vael-land')
  const tau = Math.PI * 2
  const pick = list => list[Math.floor(roll() * list.length)]
  const group = new T.Group()
  group.name = 'Vael'
  const steel = ['#71828a','#b5b3a3','#405765','#397674','#8d6046']
  const crops = ['#7e963e','#d29a42','#557755','#40918a','#af7039','#cbb867']

  function atlas(size, paint, grain = 0) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const c = canvas.getContext('2d')
    const rect = (x,y,w,h,color) => {
      c.fillStyle = color
      c.fillRect(x,y,w,h)
    }
    paint(rect,c)
    if (grain) {
      const pixels = c.getImageData(0,0,size,size)
      for (let i=0; i<pixels.data.length; i+=4) {
        const delta = grain*(roll()-.5)
        for (let k=0; k<3; k++) pixels.data[i+k] += delta
      }
      c.putImageData(pixels,0,0)
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    return map
  }

  function panels(box) {
    box(0,0,1024,1024,'#283641')
    for (let x=0; x<1024; x+=64) {
      for (let y=0; y<1024;) {
        const h = pick([32,64,96,128])
        box(x+1,y+1,62,h-2,pick(['#748490','#87969a','#596874','#aaa89e']))
        box(x+2,y+2,59,1,'#ffffff80')
        box(x+4,y+4,2,2,'#27363c')
        box(x+58,y+4,2,2,'#27363c')
        if (roll()<.24) {
          for (let i=0;i<6;i++) box(x+9,y+7+i*3,26,2,'#263338')
          box(x+44,y+7,14,4,'#ffc469')
        }
        for (let i=0;i<12;i++) box(x+roll()*60,y+2,2,roll()*h,'#34211319')
        y += h
      }
    }
  }
  const hull = atlas(1024,panels,42)
  const avenue = atlas(1024,box=>{
    panels(box)
    box(305,0,414,1024,'#17293890')
    for (const x of [99,295,505,710,908]) {
      box(x,0,15,1024,'#1a3039')
      box(x+3,0,2,1024,'#dfdfcf')
      for (let y=0;y<1024;y+=64) box(x+7,y,6,42,'#ffb44d')
    }
    for (let i=0;i<14;i++) box(322+28*i,90,17,62,'#efdfbbad')
  },36)
  const windows = atlas(512,box=>{
    box(0,0,512,512,'black')
    for (let y=0;y<512;y+=16) {
      const busy = roll()
      for (let x=0;x<512;x+=16) {
        if (roll()<busy*.75) box(x+2,y+5,11,5,pick(['#ffd296','#ff943b','#98ecff','#be8756']))
      }
    }
  })
  const facade = atlas(512,box=>{
    box(0,0,512,512,'#adb6bc')
    for (let x=0;x<512;x+=64) {
      box(x,0,56,512,pick(['#86969b','#c7c6be','#60848b']))
      box(x+58,0,4,512,'#f3e7d6')
      for (let y=0;y<512;y+=16) {
        box(x,y+3,56,9,'#354857')
        box(x,y+12,56,1,'#e0efff')
        for(let i=0;i<4;i++) box(x+i*16,y+3,2,9,'#899495')
      }
    }
  },28)
  const fields = atlas(2048,(box,c)=>{
    box(0,0,2048,2048,'#284e52')
    for(let x=0;x<2048;x+=128) {
      for(let y=0;y<2048;) {
        const h = pick([64,128,256])
        box(x+3,y+3,122,h-6,pick(crops))
        for (let j=5;j<126;j+=5) box(x+j,y+3,2,h-6,'#27371748')
        box(x+2,y+1,125,2,'#ccc095')
        y += h
      }
    }
    for (let x=220;x<2048;x+=1024) {
      c.beginPath()
      c.moveTo(x,0)
      c.bezierCurveTo(x+690,740,x-690,1308,x,2048)
      c.lineWidth = 38
      c.strokeStyle = '#ccb577'
      c.stroke()
      c.lineWidth = 30
      c.strokeStyle = '#206876'
      c.stroke()
    }
  },35)
  const sea = atlas(512,box=>{
    box(0,0,512,512,'#247684')
    for(let j=0;j<7500;j++) box(roll()*512,roll()*512,roll()*26,1+roll()*2,
      pick(['#00345936','#64e7d936','#fff9cc26']))
  },16)
  const pbr = (map,options={}) => new T.MeshStandardMaterial({map, ...options})
  const water = pbr(sea,{roughness:.24,metalness:.24,side:T.DoubleSide})
  function belt(start,end,map,color,tiles,rows,width=tau,h=0) {
    const shape = new T.CylinderGeometry(3000-h,3000-h,end-start,
      width===tau ? 1024 : 48,1,true,-width/2,width)
    shape.rotateX(Math.PI/2)
    const uv = shape.attributes.uv
    for(let i=0;i<uv.count;i++) uv.setXY(i,tiles*uv.getX(i),rows*uv.getY(i))
    const mat = map===sea ? water : pbr(map,{side:T.BackSide,color,roughness:.79,bumpMap:map,bumpScale:.13})
    const mesh = new T.Mesh(shape,mat)
    mesh.position.z = (start+end)/2
    group.add(mesh)
  }
  belt(-16000,-9000,hull,0x987365,120,48)
  belt(-9000,-5500,hull,0x839995,180,35)
  belt(-5500,-2100,fields,0x357458,14,3)
  belt(-2100,2100,hull,0xbbced7,240,54)
  belt(2100,12000,fields,0xffffff,6,3)
  belt(12000,16000,sea,0xffffff,100,24)
  belt(-2100,2100,avenue,0xffffff,1,58,.024,.021)

  // Local Y points at the sun. All dimensions and offsets are metres.
  const batches = []
  const temp = new T.Object3D()
  function batch(shape,material) {
    const items = []
    batches.push({shape,material,items})
    return (theta,z,base,w,h,d,color,twist=0)=>{
      temp.position.copy(game.world.fromCyl(theta,z,3000-base-h/2))
      temp.rotation.set(0,twist,theta,'ZYX')
      temp.scale.set(w,h,d)
      temp.updateMatrix()
      items.push([temp.matrix.clone(),new T.Color(color)])
    }
  }
  const tube = (r,n,open=false)=>new T.CylinderGeometry(r,1,1,n,1,open)
  const alloy = pbr(null,{metalness:.38,roughness:.46})
  const beacon = new T.MeshBasicMaterial({color:0xffffff})
  const girder = batch(new T.BoxGeometry(),alloy)
  const strip = batch(new T.BoxGeometry(),beacon)
  const collar = batch(tube(1,12),alloy)
  const column = batch(tube(.68,12),pbr(hull,{metalness:.32,roughness:.52}))
  for(let i=0;i<6;i++) {
    const a = i*tau/6+.024
    column(a,0,-1,23,2940,23,'#adbfca')
    for(let j=0;j<24;j++) {
      const r = j%6===0 ? 37 : 28
      collar(a,0,j*122,r,10,r,'#49606a')
      collar(a,0,j*122+10,r,2,r,'#e6cca5')
    }
    for(const side of [-1,1]) {
      girder(a,side*23,0,11,2940,6,'#54606a')
      strip(a,side*26,0,4,2940,1,'#ffac52')
    }
  }
  for(const side of [-1,1]) {
    const canal = side*27/3000
    const stream = new T.Mesh(new T.PlaneGeometry(10,4200).rotateX(-Math.PI/2),water)
    stream.geometry.attributes.uv.array.forEach((v,i,uv)=>{if(i%2) uv[i]=v*250})
    stream.rotation.z = canal
    stream.position.copy(game.world.fromCyl(canal,0,2999.93))
    group.add(stream)
    for(const x of [17,19,22,32]) girder(side*x/3000,0,0,.32,.26,4200,'#adaba1')
    for(let z=-2040;z<=2040;z+=60) {
      girder(canal,z,0,12,.42,7,'#ad9278')
      for(const dz of [-3,3]) {
        girder(canal,z+dz,.42,12,.85,.18,'#46606a')
        strip(canal,z+dz,1.27,12,.08,.2,'#ffd890')
      }
      const a = side*14/3000
      girder(a,z,0,.22,7,.25,'#40515a')
      strip(a,z,5,.4,2,.41,'#ffba60')
    }
  }

  const lit = pbr(facade,{emissiveMap:windows,emissive:0xffffff,
    roughnessMap:facade,metalness:.28,bumpMap:facade,bumpScale:.18})
  lit.onBeforeCompile = shader=>{
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec2 courses = max(vec2(1.), floor(vec2(length(instanceMatrix[0].xyz)/20.,
        length(instanceMatrix[1].xyz)/90.)+.5));
      vMapUv *= courses;
      vEmissiveMapUv = vBumpMapUv = vRoughnessMapUv = vMapUv;
    `)
  }
  const towers = [batch(tube(.91,6),lit),batch(tube(.98,10),lit),batch(tube(.78,4),lit),batch(tube(1,5),lit)]
  const detail=game.rng('citadels')
  const cap = batch(tube(.76,6),alloy)
  const crown = batch(tube(1,6,true),beacon)
  function build(x,z,r,h,quiet=false) {
    const spokeDistance = Math.abs(Math.sin((x-72)/1000))*1000
    if(Math.abs(x)<r+39 || (Math.abs(z)<r+38 && spokeDistance<r+38)) return
    const a = x/3000
    const paint = quiet ? '#9ab5ab' : pick(steel)
    const twist = roll()*1.4
    const tower=towers[Math.floor(detail()*4)]
    if(h>90){
      const count=1+Math.floor(detail()*3)
      for(let i=0;i<count;i++){
        const b=twist+i*2.09, width=r*(.39+detail()*.38)
        const x2=a+Math.cos(b)*r*.83/3000,z2=z+Math.sin(b)*r*.83
        const top=h*(.3+detail()*.75)
        tower(x2,z2,0,width,top,width,paint,twist)
        girder(x2,z2,top,width,6,width,'#253847',twist)
        if(detail()<.5)strip(x2,z2,top+6,width*.08,5+detail()*24,width*.08,'#fc743b')
      }
    }
    tower(a,z,-1,r,h+1,r,paint,twist)
    cap(a,z,h-1,r*.84,4,r*.84,pick(steel),twist)
    crown(a,z,h-2,r*.87,1.2,r*.87,pick(['#ffb566','#ffe5a9','#77dbdf']),twist)
    let height = h+3
    if(roll()<.47) {
      const rise = h*(.2+roll()*.7)
      tower(a,z,height,r*.62,rise,r*.62,'#dde0d9',twist)
      height += rise
      girder(a,z,height,r*.55,9,r*.55,paint,twist)
      strip(a,z,height+9,1,14,1,'#ffd48d')
      height += 23
    }
    game.obstacles?.push({theta:a,z,radius:r,height})
  }
  for(let i=-75;i<75;i++) {
    for(let j=-15;j<15;j++) {
      if(roll()<.18) continue
      const wave = Math.sin(i*.31+j*.24)
      build(i*125+roll()*21,j*139+roll()*26,24+roll()*27,34+roll()**2*(285+190*wave))
    }
  }
  for(const side of [-1,1]) {
    for(let z=-2040;z<2100;z+=38) build(side*55,z,9+roll()*6,14+roll()*63)
  }
  for(let i=0;i<1250;i++) {
    const quiet = i<800
    build((roll()-.5)*18800,quiet ? -5500-roll()*3500 : -9100-roll()*5700,
      23+roll()*38,quiet ? 48+roll()*180 : 16+roll()*65,quiet)
  }

  const trunk = batch(tube(.48,3,true),alloy)
  const leaves = batch(new T.OctahedronGeometry(),pbr(null,{roughness:1}))
  for(let i=0;i<8200;i++) {
    const orchard = i>=6200
    const x = orchard ? (i%50-25)*16 : (roll()-.5)*(i<2000 ? 840 : 18800)
    if(Math.abs(x)<12) continue
    const z = orchard ? 3800+Math.floor((i-6200)/50)*20 : -2120-roll()*3350
    const h = orchard ? 6+roll()*3 : 18+roll()**2*97
    trunk(x/3000,z,0,h*.07,h,h*.07,'#83523c')
    leaves(x/3000,z,h*.74,h*.43,h*.5,h*.42,
      orchard ? pick(crops) : pick(['#377969','#2c5853','#779742','#be793d']),roll()*3)
  }
  for(const {shape,material,items} of batches) {
    const mesh = new T.InstancedMesh(shape,material,items.length)
    items.forEach(([matrix,color],i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,color)
    })
    group.add(mesh)
  }
  game.scene.add(group)
  return function tick() {
    if(!group.parent) return
    lit.emissiveIntensity = .34 + .9*(1-game.daylight)
    sea.offset.set(game.elapsed*.009, game.elapsed*.001)
  }
}
