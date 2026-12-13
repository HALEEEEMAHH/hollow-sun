import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import tour from './tour.js'
const mode=process.argv[2]||'quick',bench=mode==='bench'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:bench?{width:1920,height:1080}:mode==='tour'?{width:1280,height:720}:{width:1360,height:768}})
const errors=[]
page.setDefaultTimeout(4500)
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
page.on('pageerror',e=>errors.push(e.message))
mkdirSync('captures',{recursive:true})
try{
  await page.goto((process.env.LIVE||pathToFileURL('dist/HollowSun.html').href)+(['shoot','tour'].includes(mode)?'?manual':''))
  await page.waitForFunction(()=>window.game?.ready,null,{timeout:10000})
  if(mode==='tour')await tour(page)
  const snap=name=>page.screenshot({path:`captures/${name}.jpg`,quality:92})
  if(mode==='quick'){
    await snap('title')
    await page.click('#start')
    await page.waitForTimeout(400)
    await snap('play')
    console.log(await page.evaluate(()=>[game.times,game.renderer.info.render]))
  }
  if(mode==='story'){
    await page.click('#start')
    await page.keyboard.press('m')
    const r=await page.locator('#map').boundingBox()
    await page.mouse.click(r.x+r.width/2,r.y+r.height*(.5+58*Math.PI/800))
    await page.keyboard.press('m')
    await page.reload()
    await page.click('#start')
    if(await page.evaluate(()=>Math.abs(game.player.theta-Math.PI/2)>.025))throw Error('Map travel or autosave')
    for(let i=0;i<5;i++){
      await page.keyboard.press('m')
      await page.click('#travel')
      await page.waitForFunction(()=>game.objective.startsWith('[F]'),null,{timeout:2500})
      await page.keyboard.press('f')
      if(await page.evaluate(()=>game.mission)!==i+1)throw Error('Mission '+i)
    }
    await page.evaluate(()=>{for(let i=0;i<18;i++)game.frame(1)})
    if(await page.evaluate(()=>game.iris)!==1)throw Error('Iris did not open')
    await page.keyboard.press('Escape')
    await page.click('#exit')
    await page.reload()
    await page.click('#start')
    if(await page.evaluate(()=>game.mission)!==5)throw Error('Save lost')
    console.log('Story and save passed')
  }
  if(mode==='shoot'){
    for(const name of await page.evaluate(()=>Object.keys(game.shots))){
      await page.evaluate(s=>{game.shot=s;game.frame(0)},name)
      await snap(name)
    }
  }
  if(bench){
    await page.click('#start')
    const results=await page.evaluate(async()=>{
      const rows=[]
      for(const mode of ['Foot','Glider']){
        game.arrive({z:0,h:mode==='Foot'?0:720})
        game.keys.add('KeyW')
        if(mode==='Glider')game.keys.delete('KeyW')
        const next=()=>new Promise(requestAnimationFrame)
        let times=[],last=await next(),cpu={}
        for(let i=0;i<160;i++){
          const now=await next()
          if(i>=20){
            times.push(now-last)
            for(const [name,v] of Object.entries(game.times))cpu[name]=(cpu[name]||0)+v/140
          }
          last=now
        }
        const fps=a=>+(1000*a.length/a.reduce((a,b)=>a+b)).toFixed(2)
        rows.push({mode,avg:fps(times),low:fps(times.sort((a,b)=>b-a).slice(0,Math.ceil(times.length*.01))),cpu,...game.renderer.info.render})
      }
      return rows
    })
    console.log(results);writeFileSync('captures/bench.json',JSON.stringify(results,null,2))
  }
}finally{
  await browser.close()
  if(errors.length){console.error(errors.slice(0,5));process.exitCode=1}
}
