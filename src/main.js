import * as THREE from 'three';
import { INGREDIENTS, LEVELS, initialCareer, evaluateDish, applyCareerDish } from './rules.js';
import './style.css';

const root=document.querySelector('#game');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9cc9d6);scene.fog=new THREE.Fog(0x9cc9d6,12,34);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,100);camera.position.set(0,1.65,5.5);
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=false;renderer.outputColorSpace=THREE.SRGBColorSpace;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe5f5ff,0x6b503b,2));const sun=new THREE.DirectionalLight(0xffe2b5,2.2);sun.position.set(-4,8,5);scene.add(sun);
const mat=(color,roughness=.85)=>new THREE.MeshStandardMaterial({color,roughness});
function box(name,x,y,z,w,h,d,color){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.name=name;m.position.set(x,y,z);scene.add(m);return m;}
// Dapur prototipe low-poly: seluruh objek dibuat secara prosedural, tanpa aset berbayar.
box('floor',0,-.12,0,16,.2,16,0xb9a58c);box('back wall',0,2,-4,16,4,.2,0xe8d8bd);box('left wall',-7,2,0,.2,4,8,0xd8c5a8);
box('counter',0,.8,-1.5,5,.25,1.2,0x80563a);box('counter front',0,.35,-1.5,5,.7,.12,0x5a3828);
box('board',-1.4,.96,-1.5,1.35,.08,.85,0xc58c52);box('stove',1.35,.96,-1.5,1.2,.12,.9,0x343b45);box('shelf',-4,1.5,-2.4,1.3,.12,.6,0x80563a);
for(let i=0;i<3;i++)box('shelf leg',-4.55+i*.55,1.05,-2.4,.07,.9,.07,0x60402d);
const objects=[];const ingredientMeshes=new Map();
function ingredientMesh(type,x,z){const data=INGREDIENTS[type];const geo=type.includes('chicken')?new THREE.DodecahedronGeometry(.27,1):new THREE.SphereGeometry(.17,8,6);const mesh=new THREE.Mesh(geo,mat(data.color));mesh.position.set(x,1.25,z);mesh.userData={type,ingredient:true};scene.add(mesh);objects.push(mesh);ingredientMeshes.set(type,mesh);return mesh;}
ingredientMesh('chicken',-4, -2.4);ingredientMesh('chili',-3.65,-2.4);ingredientMesh('salt',-3.3,-2.4);ingredientMesh('expiredChicken',-2.95,-2.4);
// Piring dan jendela penyajian.
const plate=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.08,24),mat(0xf3eee4));plate.position.set(3,.9,-1.5);scene.add(plate);plate.name='plate';objects.push(plate);
box('serving window',3.7,1.7,-3.7,1.4,1.5,.15,0x6b4938);
const pan=new THREE.Mesh(new THREE.CylinderGeometry(.5,.42,.16,20),mat(0x343b45));pan.position.set(1.35,1.12,-1.5);scene.add(pan);
let career=loadCareer();let selected='chicken',held=null,station='none',cutCount=0,stir=0,heat=0,items=[],cooking=false,doneness=0,lookPointer=null,move={x:0,y:0},yaw=0,pitch=0,lastToast=0;
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
const $=id=>document.getElementById(id);const toast=(s)=>{$('toast').textContent=s;$('toast').classList.add('show');lastToast=performance.now();};
function save(){try{localStorage.setItem('crazychef-career-v1',JSON.stringify(career));}catch{}}
function loadCareer(){try{return {...initialCareer(),...JSON.parse(localStorage.getItem('crazychef-career-v1')||'{}')};}catch{return initialCareer();}}
function refresh(){const l=LEVELS[career.level];$('levelLabel').textContent=`${l.name.toUpperCase()} • LEVEL ${career.level}`;$('rep').textContent=career.reputation;$('money').textContent=career.money.toLocaleString('id-ID');}
refresh();
function openStation(name,hint,actions=[]){station=name;$('interaction').classList.remove('hidden');$('stationTitle').textContent=name.toUpperCase();$('stationHint').textContent=hint;$('stationActions').innerHTML='';for(const a of actions){const b=document.createElement('button');b.textContent=a.label;b.onclick=a.fn;$('stationActions').appendChild(b);}}
function closeStation(){$('interaction').classList.add('hidden');station='none';}
function useTarget(obj){if(obj.userData.ingredient){selected=obj.userData.type;const data=INGREDIENTS[selected];openStation(data.name,`${data.grams} gram • seret/ketuk untuk menambahkan`,[{label:'AMBIL BAHAN',fn:()=>addIngredient(selected)}]);return;}
 if(obj.name==='board'){openStation('TALENAN','Potong bahan ayam dengan ketukan atau swipe ke bawah.',[{label:'POTONG',fn:chop},{label:'SELESAI',fn:closeStation}]);return;}
 if(obj.name==='stove'||obj===pan){openStation('KOMPOR','Atur api, aduk dengan gerakan melingkar, lalu balik.',[{label:'API +',fn:()=>{heat=Math.min(100,heat+15);toast(`Api ${heat}%`);}},{label:'ADUK',fn:()=>{stir++;toast(`Aduk ${stir} kali`);}},{label:'BALIK',fn:flip},{label:'SELESAI',fn:closeStation}]);return;}
 if(obj===plate){openStation('PIRING','Pindahkan masakan ke piring sebelum disajikan.',[{label:'PINDAHKAN',fn:()=>{if(items.length){toast('Masakan dipindahkan ke piring.');station='plate';}else toast('Belum ada masakan!');}},{label:'SELESAI',fn:closeStation}]);return;}
 if(obj.name==='serving window'){serve();}}
function addIngredient(type){const d=INGREDIENTS[type];if(type==='expiredChicken'){
  toast('BAHAN KEDALUWARSA! Tidak bisa digunakan.');
  return;
}items.push({type,grams:d.grams,doneness:0,cut:0});const mesh=ingredientMeshes.get(type);if(mesh){mesh.visible=false;}toast(`${d.name} ditambahkan ke pesanan.`);}
function chop(){const item=items.find(i=>i.type==='chicken'||i.type==='expiredChicken');if(!item){toast('Ambil ayam terlebih dahulu.');return;}cutCount++;item.cut=cutCount;toast(cutCount<3?`Iris ${cutCount}/3`:`Potongan dadu ${cutCount-2}/3`);if(cutCount>=6){toast('Ayam selesai dipotong!');cutCount=0;}}
function flip(){if(!items.some(i=>INGREDIENTS[i.type].cookable)){toast('Masukkan bahan ke wajan dahulu.');return;}for(const i of items)if(INGREDIENTS[i.type].cookable)i.doneness=Math.min(100,i.doneness+8);toast('Wajan dibalik!');}
function serve(){if(!items.length){toast('Belum ada bahan di piring!');return;}const result=evaluateDish(items,{umami:30,spicy:20,salty:25,sweet:10,doneness:55,tolerance:18,price:12000},LEVELS[career.level].strictness);const outcome=applyCareerDish(career,result);save();refresh();toast(`${result.reaction} • Skor ${result.score} • ${outcome}`);$('orderHint').textContent=`Hasil: ${result.reaction} (${result.score}/100). Pesanan berikutnya siap!`;items=[];stir=0;doneness=0;heat=0;}
$('interactBtn').addEventListener('click',()=>{if(station==='none'){const target=nearestTarget();if(target)useTarget(target);else toast('Dekati bahan atau stasiun memasak.');}else closeStation();});$('serveBtn').addEventListener('click',serve);
function nearestTarget(){let best=null,dist=4;for(const o of objects){if(!o.visible)continue;const d=o.position.distanceTo(camera.position);if(d<dist){dist=d;best=o;}}return best;}
function setLook(e){const dx=e.movementX??0,dy=e.movementY??0;yaw-=dx*.003;pitch=Math.max(-1.1,Math.min(1.1,pitch-dy*.003));camera.rotation.set(pitch,yaw,0,'YXZ');}
// Pointer controls: kiri joystick, kanan kamera/gesture. Tap objek memakai raycast.
let pointers=new Map(),dragStart=null,lastPos=null;
renderer.domElement.addEventListener('pointerdown',e=>{renderer.domElement.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,time:performance.now()});if(e.clientX>innerWidth*.45){lookPointer=e.pointerId;dragStart={x:e.clientX,y:e.clientY};lastPos={x:e.clientX,y:e.clientY};}});
renderer.domElement.addEventListener('pointermove',e=>{const p=pointers.get(e.pointerId);if(!p)return;if(e.clientX<innerWidth*.45){move.x=THREE.MathUtils.clamp((e.clientX-p.startX)/55,-1,1);move.y=THREE.MathUtils.clamp((e.clientY-p.startY)/55,-1,1);}else if(lookPointer===e.pointerId){const dx=e.clientX-lastPos.x,dy=e.clientY-lastPos.y;yaw-=dx*.004;pitch=Math.max(-1.1,Math.min(1.1,pitch-dy*.004));camera.rotation.set(pitch,yaw,0,'YXZ');lastPos={x:e.clientX,y:e.clientY};}});
renderer.domElement.addEventListener('pointerup',e=>{const p=pointers.get(e.pointerId);if(!p)return;const dx=e.clientX-p.startX,dy=e.clientY-p.startY,dist=Math.hypot(dx,dy);if(e.clientX>innerWidth*.45&&dist<18){pointer.x=(e.clientX/innerWidth)*2-1;pointer.y=-(e.clientY/innerHeight)*2+1;raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(objects,false)[0];if(hit)useTarget(hit.object);}else if(e.clientX>innerWidth*.45&&dy<-65){flip();}else if(e.clientX>innerWidth*.45&&dist>30&&station==='TALENAN'&&dy>45){chop();}else if(e.clientX>innerWidth*.45&&dist>30&&station==='KOMPOR'){stir++;toast(`Aduk ${stir} kali`);}pointers.delete(e.pointerId);if(lookPointer===e.pointerId){lookPointer=null;dragStart=null;lastPos=null;}if(e.clientX<innerWidth*.45)move={x:0,y:0};});
const joy=$('joystick'),stick=$('stick');joy.addEventListener('pointerdown',e=>{joy.setPointerCapture(e.pointerId);});joy.addEventListener('pointermove',e=>{if(!e.buttons)return;const r=joy.getBoundingClientRect();const x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2);move.x=THREE.MathUtils.clamp(x/35,-1,1);move.y=THREE.MathUtils.clamp(y/35,-1,1);stick.style.transform=`translate(${move.x*25}px,${move.y*25}px)`;});for(const ev of ['pointerup','pointercancel'])joy.addEventListener(ev,()=>{move={x:0,y:0};stick.style.transform='translate(0,0)';});
const clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));camera.position.addScaledVector(forward,-move.y*2.4*dt);camera.position.addScaledVector(right,move.x*2.4*dt);camera.position.x=THREE.MathUtils.clamp(camera.position.x,-5.8,5.8);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-3.3,5.8);
 if(heat>0&&items.length){for(const i of items){if(INGREDIENTS[i.type].cookable)i.doneness=Math.min(100,i.doneness+dt*heat/100*100/INGREDIENTS[i.type].seconds);} }
 renderer.render(scene,camera);if(performance.now()-lastToast>2600)$('toast').classList.remove('show');}
animate();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
