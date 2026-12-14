import {chromium} from 'playwright'
const b=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:640,height:480}})
p.on('pageerror',console.error)
p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.goto('http://localhost:5180/?telemetry')
await p.evaluate(async()=>{const {checkpoint}=await import('/src/save.ts');await checkpoint({stage:3,found:[],choice:"",den:false})})
await p.reload()
await p.getByText('Continue',{exact:true}).click()
await p.waitForSelector('#hud')
await p.evaluate(()=>{
 const keys=new Set()
 function step(){
 const pose=document.querySelector('canvas').dataset.pose
 if(pose){
 const [,x,z]=JSON.parse(pose)
 const dx=8*Math.sin(-40/24)-12-x,dz=-40-z
 const arrived=Math.hypot(dx,dz)<2.4
 for(const [code,on] of [['KeyA',dx<-.45],['KeyW',dz<-.45],['ShiftLeft',true]]){
 const active=!arrived&&on
 if(active===keys.has(code))continue
 window.dispatchEvent(new KeyboardEvent(active?'keydown':'keyup',{code}))
 if(active)keys.add(code);else keys.delete(code)
 }
 if(arrived){window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}));return}
 }
 requestAnimationFrame(step)
 }
 step()
})
await p.getByText('I’ll help',{exact:true}).click({timeout:120000})
await p.waitForSelector('text=Recover Ona',{timeout:25000})
await p.keyboard.press('j')
await p.waitForSelector('text=Coastal rescues')
console.log(await p.locator('#status').innerText())
}finally{await b.close()}
