import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id), host=$('magScene');
let initialized=false, resize=()=>{}, reset=()=>{};
function init(){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b151e);
 const camera=new THREE.PerspectiveCamera(45,1,.1,100);camera.position.set(8,5,9);
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));host.appendChild(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=4;controls.maxDistance=25;
 scene.add(new THREE.AmbientLight(0xffffff,1.5));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(4,6,5);scene.add(light);
 const grid=new THREE.GridHelper(12,12,0x38505b,0x20333d);grid.position.y=-4;scene.add(grid);
 for(const [x,color,label] of [[.5,0xe55353,'N'],[-.5,0x3979df,'S']]){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,.65,.65),new THREE.MeshStandardMaterial({color}));mesh.position.x=x;scene.add(mesh);
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.font='bold 90px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,64,64);const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));sprite.position.set(x,.55,0);sprite.scale.set(.55,.55,1);scene.add(sprite);
 }
 const lines=new THREE.Group(),vectors=new THREE.Group();scene.add(lines,vectors);
 const field=p=>{const d=p.length(),u=p.clone().divideScalar(d);return u.multiplyScalar(3*u.x).sub(new THREE.Vector3(1,0,0)).divideScalar(d**3);};
 for(let j=0;j<8;j++){const phi=j*Math.PI/4;for(const L of [2,3.2,4.5]){
 const points=[];const a=Math.asin(Math.sqrt(.65/L));for(let i=0;i<=120;i++){const t=a+(Math.PI-2*a)*i/120,rr=L*Math.sin(t)**2;points.push(new THREE.Vector3(rr*Math.cos(t),rr*Math.sin(t)*Math.cos(phi),rr*Math.sin(t)*Math.sin(phi)));}
 lines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x48d9ca,transparent:true,opacity:.65})));
 const p=points[60];lines.add(new THREE.ArrowHelper(field(p).normalize(),p,.35,0x85fff0,.13,.09));
 }}
 const arrows=[];for(let x=-4;x<=4;x+=2)for(let y=-4;y<=4;y+=2)for(let z=-2;z<=2;z+=2){const p=new THREE.Vector3(x,y,z);if(p.length()<1.5)continue;const b=field(p),a=new THREE.ArrowHelper(b.clone().normalize(),p,.3,0xffc66b,.1,.07);vectors.add(a);arrows.push([a,b.length()]);}
 const probe=new THREE.Mesh(new THREE.SphereGeometry(.09,16,12),new THREE.MeshBasicMaterial({color:0xffdf55}));scene.add(probe);
 function update(){const m=+$('moment').value,r=+$('probe').value;$('momentOut').textContent=m.toFixed(1)+' А·м²';$('probeOut').textContent=r.toFixed(1)+' м';$('magB').textContent=(.2*m/r**3).toFixed(4)+' мкТл';probe.position.set(r,0,0);arrows.forEach(([a,b])=>{const len=Math.min(.85,4*m*b);a.setLength(len,Math.min(.12,len*.35),Math.min(.08,len*.25));});lines.visible=$('magLines').checked;vectors.visible=$('magVectors').checked;}
 resize=()=>{if(!host.clientWidth||!host.clientHeight)return;renderer.setSize(host.clientWidth,host.clientHeight);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();};window.addEventListener('resize',resize);new ResizeObserver(resize).observe(host);
 for(const id of ['moment','probe','magLines','magVectors'])$(id).addEventListener('input',update);
 $('magReset').onclick=()=>{$('moment').value=1;$('probe').value=2;$('magLines').checked=$('magVectors').checked=true;controls.reset();update();};update();resize();
 function frame(){requestAnimationFrame(frame);if(!$('magnetismView').hidden){controls.update();renderer.render(scene,camera);}}frame();
}
for(const btn of document.querySelectorAll('.nav-item[data-view]'))btn.addEventListener('click',()=>{const view=btn.dataset.view;for(const name of ['waves','interference','magnetism','em'])$(name+'View').hidden=name!==view;document.querySelectorAll('.nav-item[data-view]').forEach(b=>b.classList.toggle('active',b===btn));$('crumbTitle').textContent=({waves:'ВОЛНОВЫЕ ПРОЦЕССЫ',interference:'ИНТЕРФЕРЕНЦИЯ',magnetism:'МАГНИТНОЕ ПОЛЕ',em:'ЭЛЕКТРОМАГНИТНЫЕ ВОЛНЫ'})[view];$('sidebar').classList.remove('open');if(view==='magnetism'&&!initialized){try{init();initialized=true;}catch(e){host.textContent='Не удалось запустить WebGL: '+e.message;}}window.dispatchEvent(new Event('resize'));});
