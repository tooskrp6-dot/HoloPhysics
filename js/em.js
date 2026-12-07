import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id),host=$('emScene');let ready=false;
function init(){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b151e);
 const camera=new THREE.PerspectiveCamera(45,1,.1,100);camera.position.set(10,7,12);
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));host.appendChild(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;
 const grid=new THREE.GridHelper(14,14,0x38505b,0x20333d);grid.position.y=-2.5;scene.add(grid);
 scene.add(new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(-6,0,0),12.5,0xb0bec5,.3,.15));
 const N=241, colors=[0x48d9ca,0xffae55], lines=[], arrows=[];
 for(const color of colors){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const l=new THREE.Line(g,new THREE.LineBasicMaterial({color}));l.frustumCulled=false;scene.add(l);lines.push(l);const group=new THREE.Group();for(let i=0;i<=24;i++){const a=new THREE.ArrowHelper(new THREE.Vector3(0,1,0),new THREE.Vector3(-6+i*.5,0,0),1,color,.15,.09);group.add(a);}scene.add(group);arrows.push(group);}
 let t=0,playing=true,last=performance.now();const c=299792458;
 function update(){const f=+$('emFreq').value*1e6,A=+$('emAmp').value;$('emFreqOut').textContent=f/1e6+' МГц';$('emAmpOut').textContent=A+' В/м';$('emLambda').textContent=(c/f).toFixed(2)+' м';$('emPeriod').textContent=(1e9/f).toFixed(2)+' нс';$('emB').textContent=(A/c*1e9).toFixed(1)+' нТл';const k=2*Math.PI*f/c,amp=A/50,circ=$('emPol').value==='circular';
 function v(x,j){const phase=k*x-t, y=amp*Math.sin(phase),z=circ?amp*Math.cos(phase):0;return j===0?new THREE.Vector3(0,y,z):new THREE.Vector3(0,-z,y);}
 lines.forEach((l,j)=>{const a=l.geometry.attributes.position;for(let i=0;i<N;i++){const x=-6+12*i/(N-1),p=v(x,j);a.setXYZ(i,x,p.y,p.z);}a.needsUpdate=true;arrows[j].visible=$('emVectors').checked;arrows[j].children.forEach((a,i)=>{const p=v(-6+i*.5,j),len=p.length();a.visible=len>.025;if(a.visible){a.setDirection(p.normalize());a.setLength(len,Math.min(.15,len*.3),Math.min(.09,len*.2));}});});}
 function resize(){if(!host.clientWidth||!host.clientHeight)return;renderer.setSize(host.clientWidth,host.clientHeight);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(host);window.addEventListener('resize',resize);
 for(const id of ['emFreq','emAmp','emPol','emVectors'])$(id).addEventListener('input',update);
 $('emPause').onclick=()=>{playing=!playing;$('emPause').textContent=playing?'Ⅱ':'▶';};$('emReset').onclick=()=>{$('emFreq').value=75;$('emAmp').value=50;$('emPol').value='linear';$('emVectors').checked=true;t=0;playing=true;$('emPause').textContent='Ⅱ';controls.reset();update();};
 function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;if($('emView').hidden)return;if(playing){t+=dt*2*Math.PI*(+$('emFreq').value/75)*.35;update();}controls.update();renderer.render(scene,camera);}resize();update();requestAnimationFrame(frame);
}
document.querySelector('[data-view="em"]').addEventListener('click',()=>{if(!ready){ready=true;try{init();}catch(e){host.textContent='Ошибка WebGL: '+e.message;}}});
