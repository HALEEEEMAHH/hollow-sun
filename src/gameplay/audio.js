export default function audio(g){
  let bus,wind,held=false,station=0,beat=-1,last=-1
  const names=['Radio off','Brass Orchard','Glass Sea','TIDE archives']
  const rand=g.rng('wind')
  const notes=[0,7,10,14,12,7,3,5,0,2,7,12]
  return ()=>{
    const key=g.keys.has('KeyR')
    if(key&&!held&&g.playing){
      station=(station+1)%4
      g.toast(names[station])
    }
    held=key
    const ctx=g.audioContext
    if(!ctx)return
    const now=ctx.currentTime
    function tone(f,level,duration,delay=0,type='sine'){
      const o=ctx.createOscillator(),amp=ctx.createGain()
      o.type=type
      o.frequency.value=f
      o.connect(amp).connect(bus)
      const t=now+delay
      amp.gain.setValueAtTime(0,t)
      amp.gain.linearRampToValueAtTime(level,t+.045)
      o.start(t)
      if(duration){
        amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
        o.stop(t+duration)
      }
    }
    if(bus?.context!==ctx){
      bus=ctx.createGain()
      bus.gain.value=0
      bus.connect(ctx.destination)
      tone(55,.082)
      tone(110.5,.046)
      const src=ctx.createBufferSource()
      src.buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
      src.buffer.getChannelData(0).set(Float32Array.from({length:src.buffer.length},()=>rand()-.5))
      wind=ctx.createBiquadFilter()
      src.loop=true
      src.connect(wind).connect(bus)
      src.start()
      last=g.resonance
    }
    const active=g.playing&&!g.muted
    bus.gain.setTargetAtTime(active ? .57 : 0,now,.045)
    if(!active)return
    const p=g.player
    wind.frequency.setTargetAtTime(180+g.weather*133+Math.min(1900,Math.abs(p.speed)*13)+p.h*.09,now,.2)
    const step=Math.floor(g.elapsed*3)
    if(last!==g.resonance || station===3&&beat!==step&&step%24===0){
      last=g.resonance
      // Layer harmonic peaks into a descending vowel call.
      for(const [i,f] of [147,165,110].entries()){
        for(const j of [1,2,4,7,11])tone(f*j,.085/j,.73,i*.31)
      }
    }
    if(beat===step)return
    beat=step
    const festival=Math.abs(p.z+30)<95&&Math.abs(p.h)<40&&Math.cos(p.theta)>.999
    if(station===1||station===2||(!station&&festival)){
      const sea=station===2
      const f=(sea?147:220)*2**(notes[(step*(sea?5:1))%12]/12)
      tone(f,.062,sea?2:.6,0,sea?'sine':'triangle')
      if(step%4===0)tone(f/2,.068,1.2)
    }
  }
}
