import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
const fps=24
const shots=[
  ['ribtown',[.2,1890,560,-.39,.11,.085],[.23,1050,690,-.25,.25,.15]],
  ['street',[0,70,2,0,.06,0],[0,-250,15,.1,.27,0]],
  ['ribtown_dusk_lookup',[0,-320,25,.32,.48,0],[0,-840,310,1.3,1.3,.5]],
  ['long_fields_overhead',[.2,8700,410,1.1,-.09,0],[.51,7410,1140,1.52,-.22,.25]],
  ['falls_of_aft_mist',[-.48,14050,420,2.55,.21,.06],[-.2,14900,795,2.55,.66,-.09]],
  ['quiet_lights_on',[0,-5680,390,-.3,-.16,0],[.07,-7430,270,-1,-.07,.12]],
  ['spoke_ride_halfway',[0,140,420,1.34,-.18,0],[0,145,2550,.56,-1.12,.21]],
  ['spindle_zero_g',[.4,1830,2780,.48,.16,0],[.2,460,2880,-.21,.32,-.6]],
  ['iris_opening',[.15,-11200,2280,.13,.15,0],[.15,-14100,2650,-.05,.14,-.13]]
]
export default async function tour(page){
  const out='captures/Tour.mp4'
  const sound='aevalsrc=0.09*sin(345.575*t)+0.075*sin(347*t)+0.05*sin(518.36*t)+0.05*sin(691.15*t)*pow(sin(0.6283*t)\\,2)+0.04*sin(1382.3*t)*pow(sin(2.513*t)\\,8):d=90'
  const enc=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-f','lavfi','-i',sound,'-af','afade=in:d=2,afade=out:st=86:d=4','-vcodec','libx264','-crf','19','-preset','veryfast','-pix_fmt','yuv420p','-movflags','faststart',out],{stdio:['pipe','ignore','inherit']})
  const end=once(enc,'exit')
  for(const [name,a,b] of shots){
    console.log(name)
    for(let i=0;i<10*fps;i++){
      const f=i/(10*fps-1)
      const jpg=await page.evaluate(([s,route,f,dt])=>{
        game.shot=s;game.travel=f;game.route=route;game.frame(dt)
        return game.renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]
      },[name,a.map((x,k)=>x*(1-f)+b[k]*f),f,1/fps])
      if(!enc.stdin.write(Buffer.from(jpg,'base64')))await once(enc.stdin,'drain')
    }
  }
  enc.stdin.end()
  if((await end)[0])throw Error('Tour encoding failed')
  execFileSync('ffmpeg',['-loglevel','error','-y','-i',out,'-vf',`select='lt(mod(t,10),6.25)*lt(t,80)+gte(t,80)',setpts=N/(${fps}*TB),fade=out:st=58:d=2`,'-af','atrim=end=60,afade=out:st=57:d=3','-vcodec','libx264','-preset','veryfast','-movflags','faststart','captures/Trailer.mp4'])
}
