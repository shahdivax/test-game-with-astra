import { chromium } from 'playwright'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']})
const p=await b.newPage({viewport:{width:1200,height:675}})
p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
await p.goto('http://localhost:5180')
await p.evaluate(async()=>{
 const T=await import('/node_modules/.vite/deps/three.js?v=c31883b8')
 const physics=await import('/node_modules/.vite/deps/@dimforge_rapier3d-compat.js?v=c31883b8')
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
for(const t of [3,13,14.1,14.55,15.1,18]){
 await p.evaluate(t=>window.draw(t),t)
 await p.screenshot({path:'/tmp/shot'+t+'.jpg'})
}
await b.close()
