import * as T from 'three'
import leaf from './leaf.png?inline'
import {surface} from './latchkey'
export function understory(scene:T.Scene,center:(z:number)=>number,rand:()=>number){
 const geom=new T.PlaneGeometry(1,1,6,9),p=geom.attributes.position
 for(let i=0;i<p.count;i++){
 const s=p.getY(i)+.5,x=p.getX(i)
 p.setXYZ(i,x*.83,s*.66+.32*Math.sin(s*3.1)+.27*x*x,s)
 }
 geom.computeVertexNormals()
 const map=surface(leaf)
 const mat=new T.MeshStandardMaterial({map,alphaTest:.52,side:T.DoubleSide,roughness:.69,emissiveMap:map,emissive:0x386431,emissiveIntensity:.29})
 const clock={value:0}
 mat.onBeforeCompile=s=>{
 s.uniforms.clock=clock
 s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 transformed.x+=.035*sin(clock*1.25+instanceMatrix[3].x+position.z)*uv.y;
 transformed.y+=.045*sin(clock+instanceMatrix[3].z+position.z*2.)*uv.y;`)
 }
 const obj=new T.Object3D()
 const bands:T.InstancedMesh[]=[]
 for(let i=0;i<13;i++){
 const mesh=new T.InstancedMesh(geom,mat,14*7)
 for(let j=0;j<14;j++){
 const z=8-i*20-rand()*20,x=center(z)+(j%2?1:-1)*(2.6+rand()*4.8),scale=.6+rand()*1.7
 for(let k=0;k<7;k++){
 const h=scale*(.45+rand()*.88)
 obj.position.set(x,-.06,z);obj.rotation.set(.17+rand()*.5,k*.89+rand()*.5,rand()*.3,'YXZ')
 obj.scale.set(h,h,h);obj.updateMatrix()
 mesh.setMatrixAt(j*7+k,obj.matrix)
 mesh.setColorAt(j*7+k,new T.Color(k%2?0xa7cd86:0x72b586).multiplyScalar(.55+rand()*.85))
 }
 }
 mesh.castShadow=true;mesh.receiveShadow=true;bands.push(mesh);scene.add(mesh)
 }
 return (t:number,z:number)=>{clock.value=t;bands.forEach((m,i)=>m.visible=Math.abs(z+20*i)<58)}
}
