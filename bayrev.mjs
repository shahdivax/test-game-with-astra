import { chromium } from 'playwright'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']})
const p=await b.newPage({viewport:{width:1200,height:675}})
p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
await p.goto('http://localhost:5180')
await p.evaluate(async()=>{
 const source=await(await fetch('/src/main.ts')).text()
 const T=await import(source.match(/"([^"]*deps\/three.js[^"]*)"/)[1])
 const physics=await import(source.match(/"([^"]*rapier3d-compat.js[^"]*)"/)[1])
 await physics.default.init()
 const mod=await import('/src/film.ts')
 document.body.replaceChildren()
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(innerWidth,innerHeight);document.body.append(renderer.domElement)
 const f=mod.film()
 f.camera.aspect=innerWidth/innerHeight
 window.draw=t=>{f.frame(t);renderer.render(f.scene,f.camera)}
})
await p.waitForTimeout(1600)
for(const t of [16,19,21,24,26]){
 await p.evaluate(t=>window.draw(t),t)
 await p.screenshot({path:'/tmp/bayrev'+t+'.jpg'})
}
await b.close()
