export default function init(g){
  const {THREE:T,scene,world,camera}=g, rand=g.rng('atmosphere')
  scene.background=new T.Color(0x070f21)
  scene.fog=new T.FogExp2(0x92b5c8,.00022)
  // Integrate density at the endpoints and midpoint of the chord through Vael.
  T.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 ray;\n#endif'
  T.ShaderChunk.fog_vertex='#ifdef USE_FOG\nray=mvPosition.xyz * mat3(viewMatrix);\n#endif'
  T.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor; uniform float fogDensity; varying vec3 ray;\n#endif'
  T.ShaderChunk.fog_fragment=`#ifdef USE_FOG
    vec2 a=cameraPosition.xy, b=ray.xy;
    float chord=length(ray);
    float meanR=(length(a)+4.*length(a+.5*b)+length(a+b))/18000.;
    float haze=1.-exp(-chord*fogDensity*(.32+meanR*meanR));
    float t=clamp(-dot(a,b)/max(dot(b,b),.01),0.,1.);
    float d=length(a+t*b);
    float sun=exp(-d*.0012)*smoothstep(0.,1500.,chord)*smoothstep(0.,1600.,length(a));
    vec3 air=mix(fogColor,vec3(1.56,.82,.39)*fogColor.b,sun);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,air,haze)+vec3(.62,.26,.09)*sun*sun*fogColor.b;
  #endif`
  const ambient=new T.AmbientLight(0xabc7e4,1.4), key=new T.DirectionalLight(0xffd6a2,2.5)
  scene.add(ambient,key,key.target)
  const tide=new T.PointLight(0x6ae8ec,0,22)
  scene.add(tide)
  function add(geometry,material,parent=scene){
    const m=new T.Mesh(geometry,material);parent.add(m);return m
  }
  const basic=(color,opts)=>new T.MeshBasicMaterial({color,...opts})
  const core=add(new T.CylinderGeometry(13,13,30000,24),basic(0xffeeb3))
  core.rotation.x=Math.PI/2
  const halo=add(new T.PlaneGeometry(2000,30000),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{power:{value:1}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float power;void main(){float x=abs(v.x-.5);float l=exp(-x*70.)+exp(-x*10.)*.38;gl_FragColor=vec4(vec3(1.,.55,.2)*l*power,1.);}`
  }))
  halo.rotation.order='ZXY';halo.rotation.x=Math.PI/2
  function texture(n,fn){
    const c=document.createElement('canvas');c.width=c.height=n
    fn(c.getContext('2d'),n)
    return new T.CanvasTexture(c)
  }
  const glow=texture(256,(ctx,n)=>{
    const grad=ctx.createRadialGradient(128,128,0,128,128,128)
    ;['#fff','#ffdb9bda','#ffa04b65','#ff9a4122','#ff824100'].forEach((c,i)=>grad.addColorStop([0,.06,.18,.48,1][i],c))
    ctx.fillStyle=grad;ctx.fillRect(0,0,n,n)
  })
  const flare=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}))
  flare.scale.setScalar(4100);scene.add(flare)
  const mist=texture(256,(ctx,n)=>{
    for(let i=0;i<380;i++){
      const x=(rand()+rand()+rand()-1.5)*69,y=(rand()+rand()-1)*72,r=5+rand()*25
      const f=ctx.createRadialGradient(x+128,y+128,0,x+128,y+128,r)
      f.addColorStop(0,'#ffffff36');f.addColorStop(1,'#ffffff00')
      ctx.fillStyle=f;ctx.fillRect(x+128-r,y+128-r,2*r,2*r)
    }
  })
  const clouds=new T.InstancedMesh(new T.PlaneGeometry(1,1),basic(0xffe4cd,{map:mist,transparent:true,depthWrite:false,side:T.DoubleSide}),240)
  scene.add(clouds)
  const obj=new T.Object3D()
  for(let i=0;i<clouds.count;i++){
    let a=rand()*6.283
    obj.position.copy(world.fromCyl(a,rand()*30000-15000,1200+rand()*1380))
    obj.rotation.set(0,rand()*Math.PI,a,'ZYX')
    obj.scale.set(1700+rand()*2200,300+rand()*980,1)
    obj.updateMatrix();clouds.setMatrixAt(i,obj.matrix)
  }
  const rotor=new T.Group();scene.add(rotor);rotor.position.z=-15990
  const steel=new T.MeshStandardMaterial({color:0x526371,roughness:.64,metalness:.4,side:T.DoubleSide})
  const blades=[]
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    const blade=add(new T.CircleGeometry(2370,12,a-.01,.416),i%2?steel:new T.MeshStandardMaterial({color:0x394957,side:T.DoubleSide}),rotor)
    blade.position.z=i*1.2;blades.push(blade)
  }
  add(new T.CircleGeometry(3050,128),steel).position.z=16000
  for(let sign of [-1,1]){
    add(new T.RingGeometry(2300,3070,128),steel).position.z=sign*15950
    for(let r=2300;r<=3000;r+=100){
      const rim=add(new T.TorusGeometry(r,27,6,128),steel)
      rim.position.z=sign*(15920-(r-2300)*.5)
      const strip=add(new T.TorusGeometry(r,4,4,128),basic(0xffb458))
      strip.position.z=rim.position.z-sign*27
    }
  }
  const bands=texture(512,(ctx,n)=>{
    for(let y=0;y<n;y++){
      let v=55+rand()*20+Math.sin(y*.08)*20+Math.sin(y*.19)*10
      ctx.fillStyle=`hsl(${17+rand()*20},60%,${v}%)`;ctx.fillRect(0,y,n,1)
    }
  })
  bands.colorSpace=T.SRGBColorSpace
  const planet=add(new T.SphereGeometry(4200,80,64),new T.MeshStandardMaterial({map:bands,fog:false}))
  planet.position.set(1800,950,-21100);planet.rotation.z=-.32
  const stars=new T.BufferGeometry(),points=[]
  for(let i=0;i<5000;i++)points.push(rand()*20000-10000,rand()*20000-10000,-24700)
  stars.setAttribute('position',new T.Float32BufferAttribute(points,3))
  scene.add(new T.Points(stars,new T.PointsMaterial({color:0xfff6dc,size:14,fog:false})))
  const foam=basic(0xbbe7f7,{transparent:true,opacity:.55,depthWrite:false})
  for(let i=0;i<9;i++){
    const path=[]
    for(let j=0;j<=36;j++){
      let t=j/36
      path.push(world.fromCyl(.014*(i-4)-.14*t*t*t,15700-570*t,1000+2000*t*t))
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(path),36,18+rand()*15,6,false),foam)
  }
  const spray=new T.Sprite(new T.SpriteMaterial({map:mist,transparent:true,opacity:.68,depthWrite:false}))
  spray.position.copy(world.fromCyl(-.12,15100,2800));spray.scale.set(2000,1100,1);scene.add(spray)
  const rainGeo=new T.BufferGeometry(),drops=[]
  for(let i=0;i<1800;i++){
    const x=rand()*90-45,y=rand()*80-40,z=rand()*90-45
    drops.push(x,y,z,x+.06,y-.8,z)
  }
  rainGeo.setAttribute('position',new T.Float32BufferAttribute(drops,3))
  const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xc4d4e6,transparent:true,opacity:.38}))
  scene.add(rain)
  const night=new T.Color(.052,.113,.169),day=new T.Color(.31,.55,.70),ember=new T.Color(.55,.08,.024),hot=new T.Color(9,6,3)
  let fall=0
  return dt=>{
    const {elapsed:e,daylight:l,weather:w,iris}=g
    const p=camera.position,{theta,r}=world.toCyl(p)
    tide.position.copy(p).addScaledVector(world.up(theta),1)
    tide.intensity=g.resonance&&g.playing?45+20*Math.sin(e*2):0
    const power=l*(1-iris*.86)*(1-.35*(w===3))*(1-.55*Math.pow(Math.max(0,Math.sin(e*.41)),140)*Math.abs(Math.sin(e*26)))
    ambient.intensity=.22+1.13*l
    key.intensity=.12+2.6*l+iris*2
    key.position.set(0,0,p.z-2100);key.target.position.copy(p)
    scene.fog.color.copy(night).lerp(day,l)
    scene.fog.density=[.00033,.00056,.00039,.00064][w]
    halo.rotation.z=theta
    halo.material.uniforms.power.value=.05+power
    core.material.color.copy(ember).lerp(hot,power)
    clouds.rotation.z=e*.002
    clouds.material.opacity=.27+w*.08
    clouds.material.color.setScalar(.035+.82*l)
    flare.position.set(Math.sin(theta)*22,-Math.cos(theta)*22,Math.max(-14980,p.z-6100))
    flare.material.opacity=power*Math.min(1,r/1500)
    for(let i=0;i<16;i++){
      const a=(i+.5)*Math.PI/8, s=T.MathUtils.smoothstep(iris, .022*i,.65+.022*i)*2600
      blades[i].position.set(s*Math.cos(a),s*Math.sin(a),i*1.2)
    }
    rotor.rotation.z=iris*.65
    rain.visible=w>=2
    if(rain.visible){
      fall=(fall+dt*25*Math.sqrt(world.gravityAt(p).length()/9.81))%80
      rain.position.copy(p);rain.rotation.z=theta
      const attr=rainGeo.attributes.position
      for(let i=0;i<attr.count;i+=2){
        const y=(drops[i*3+1]-fall+120)%80-40
        attr.setY(i,y);attr.setY(i+1,y-.8)
      }
      attr.needsUpdate=true
    }
  }
}
