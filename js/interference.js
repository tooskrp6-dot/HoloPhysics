const $ = id => document.getElementById(id);
const canvas = $('interCanvas'), ctx = canvas.getContext('2d');
const w=canvas.width,h=canvas.height, frame=ctx.createImageData(w,h);
const inputs=['distance','interLambda','phase'];
let playing=true,t=0,last=0,dirty=true, visible=false;
const re=new Float32Array(w*h), im=new Float32Array(w*h);
function rebuild(){
 const d=+$('distance').value, lambda=+$('interLambda').value, phase=+$('phase').value*Math.PI/180,k=2*Math.PI/lambda;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 const x=(i/w-.5)*18,y=(j/h-.5)*12;
 const a=-k*Math.hypot(x+d/2,y),b=-k*Math.hypot(x-d/2,y)+phase,n=j*w+i;
 re[n]=Math.cos(a)+Math.cos(b); im[n]=Math.sin(a)+Math.sin(b);
 }
 inputs.forEach((id,i)=>$(id+'Out').textContent=Number($(id).value).toLocaleString('ru-RU')+(i===2?'°':' м'));
 $('source1').style.left=(50-d/36*100)+'%';$('source2').style.left=(50+d/36*100)+'%';
 $('phaseState').textContent=phase===0||+$('phase').value===360?'Источники синфазны':+$('phase').value===180?'Источники противофазны':'Источники имеют сдвиг фаз';dirty=true;
}
function draw(){const amp=$('interMode').value==='amplitude',s=Math.sin(2*Math.PI*t),c=Math.cos(2*Math.PI*t),data=frame.data;
 for(let n=0;n<re.length;n++){
 const v=amp?Math.hypot(re[n],im[n])/2:(s*re[n]+c*im[n])/2,a=Math.min(1,Math.abs(v)),p=n*4;
 data[p]=Math.round(8+a*(v<0?42:30));data[p+1]=Math.round(18+a*(v<0?60:220));data[p+2]=Math.round(30+a*(v<0?225:170));data[p+3]=255;
 }ctx.putImageData(frame,0,0);dirty=false;
}
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(visible){if(playing)t+=dt;if(dirty||(playing&&$('interMode').value==='wave'))draw();}requestAnimationFrame(loop);}
inputs.forEach(id=>$(id).addEventListener('input',rebuild));
$('interMode').addEventListener('change',()=>{dirty=true;$('interLegend').textContent=$('interMode').value==='amplitude'?'Бирюзовый — усиление · Тёмный — ослабление':'Синий — отрицательное смещение · Бирюзовый — положительное';});
function sync(){ $('interPause').textContent=playing?'Ⅱ':'▶';$('interPause').setAttribute('aria-label',playing?'Пауза':'Продолжить'); }
$('interPause').onclick=()=>{playing=!playing;sync();};
$('interReset').onclick=()=>{inputs.forEach((id,i)=>$(id).value=[5,2,0][i]);t=0;playing=true;sync();rebuild();};
document.querySelectorAll('.nav-item[data-view]').forEach(btn=>btn.addEventListener('click',()=>{visible=btn.dataset.view==='interference';dirty=true;}));
rebuild();requestAnimationFrame(loop);
