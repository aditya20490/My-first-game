import*as T from'three';
import{mergeGeometries as MG}from'three/examples/jsm/utils/BufferGeometryUtils.js';
const QS={low:{px:1,sh:1024,tr:260,sg:128},med:{px:1.3,sh:2048,tr:480,sg:200},high:{px:1.8,sh:4096,tr:700,sg:256}},qn=localStorage.q||'med',Q=QS[qn],$=i=>document.getElementById(i),cv=$('c');
const R=new T.WebGLRenderer({canvas:cv,antialias:qn!='low'});R.setPixelRatio(Math.min(devicePixelRatio,Q.px));R.setSize(innerWidth,innerHeight);
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const S=new T.Scene(),cam=new T.PerspectiveCamera(60,innerWidth/innerHeight,.3,1200);S.fog=new T.FogExp2(0xffffff,.004);
addEventListener('resize',()=>{R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()});
// noise + terrain function
const hs=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return hs(i,j)*(1-a)*(1-b)+hs(i+1,j)*a*(1-b)+hs(i,j+1)*(1-a)*b+hs(i+1,j+1)*a*b};
const fb=(x,y)=>{let s=0,a=.5;for(let o=0;o<5;o++){s+=a*vn(x,y);x=x*2.03+7;y=y*2.03+3;a*=.5}return s};
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const rx=z=>34+Math.sin(z*.05)*7,bx0=rx(10);
const H=(x,z)=>{const r=Math.hypot(x*.9,z);return(fb(x*.02,z*.02)-.4)*6*sm(60,95,r)+sm(85,170,r)*(30+fb(x*.012+9,z*.012)*110)-3.2*Math.exp(-(((x-rx(z))/5)**2))};
const ctex=(w,h,f,rep=[1,1])=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.repeat.set(...rep);t.anisotropy=4;return t};
const noise=ctex(256,256,(g,w,h)=>{for(let i=0;i<w*h;i++){const v=225+Math.random()*30|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(i%w,i/w|0,1,1)}});
const nz=(a,b)=>{const t=noise.clone();t.needsUpdate=true;t.repeat.set(a,b);return t};
const wood=()=>ctex(128,128,g=>{for(let i=0;i<4;i++){const v=205+Math.random()*40|0;g.fillStyle=`rgb(${v},${v-8},${v-16})`;g.fillRect(0,i*32,128,32);g.fillStyle='#0006';g.fillRect(0,i*32+29,128,3)}});
// sky + light presets
const U={top:{value:new T.Color()},hor:{value:new T.Color()},sd:{value:new T.Vector3()},sc:{value:new T.Color()}};
S.add(new T.Mesh(new T.SphereGeometry(1000,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:U,
vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:'varying vec3 v;uniform vec3 top,hor,sd,sc;void main(){vec3 d=normalize(v);vec3 c=mix(hor,top,pow(max(d.y,0.),.45));float s=max(dot(d,sd),0.);c+=sc*(pow(s,900.)*3.+pow(s,6.)*.3);vec2 q=d.xz/(d.y+.3)*2.;float n=sin(q.x*2.+sin(q.y*3.))*sin(q.y*2.+cos(q.x*2.))*.5+.5;c=mix(c,mix(hor,vec3(1.),.6)+sc*.2,smoothstep(.55,.9,n)*smoothstep(0.,.3,d.y)*.6);gl_FragColor=vec4(c,1.);#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})));
const sun=new T.DirectionalLight(0xffffff,3),hemi=new T.HemisphereLight(0xffffff,0x5a4430,.7);S.add(sun,sun.target,hemi);
sun.castShadow=true;sun.shadow.mapSize.set(Q.sh,Q.sh);Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,near:1,far:260});sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;
const PR=[{d:[.7,.3,.5],sc:0xffcf9a,i:2.4,top:0x5b8fd0,hor:0xf0cfa8,fg:.0042},{d:[.3,.8,.35],sc:0xfff0d8,i:3.2,top:0x3f84dd,hor:0xbcd8ee,fg:.0034},{d:[-.55,.17,-.4],sc:0xff9040,i:3,top:0x5a5a9c,hor:0xf2a070,fg:.0048}];
let ti=+localStorage.t||1;const sd=U.sd.value;
function setT(){const P=PR[ti];sun.color.set(P.sc);sun.intensity=P.i;sd.set(...P.d).normalize();hemi.color.set(P.top);U.top.value.set(P.top);U.hor.value.set(P.hor);U.sc.value.set(P.sc);S.fog.color.set(P.hor);S.fog.density=P.fg}setT();
// terrain
const tg=new T.PlaneGeometry(420,420,Q.sg,Q.sg).rotateX(-Math.PI/2),p=tg.attributes.position,cl=new Float32Array(p.count*3);
const gr=new T.Color(.09,.17,.04),di=new T.Color(.2,.14,.08),ro=new T.Color(.2,.18,.17),sn=new T.Color(.8,.82,.9),c=new T.Color();
for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=H(x,z);p.setY(i,h);const sl=Math.abs(H(x+2,z)-h)+Math.abs(H(x,z+2)-h);
c.copy(gr).lerp(di,sm(.2,1.5,sl)*.5+fb(x*.1,z*.1)*.3).lerp(ro,sm(1.5,4,sl));if(h>55)c.lerp(sn,sm(55,80,h-sl*4));cl.set([c.r,c.g,c.b],i*3)}
tg.setAttribute('color',new T.BufferAttribute(cl,3));tg.computeVertexNormals();
const ter=new T.Mesh(tg,new T.MeshStandardMaterial({vertexColors:true,map:nz(140,140),roughness:1}));ter.receiveShadow=true;S.add(ter);
const wm=new T.MeshStandardMaterial({color:0x2f6f78,roughness:.05,metalness:.1,transparent:true,opacity:.88,bumpMap:nz(80,80),bumpScale:2});
const water=new T.Mesh(new T.PlaneGeometry(440,440).rotateX(-Math.PI/2),wm);water.position.y=-1;S.add(water);
// instanced vegetation + rocks
const cg=(g,k,[x,y,z]=[0,0,0])=>{g=g.index?g.toNonIndexed():g;g.translate(x,y,z);const n=g.attributes.position.count,a=new Float32Array(n*3),q=new T.Color(k);for(let i=0;i<n;i++)a.set([q.r,q.g,q.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
const pine=MG([cg(new T.CylinderGeometry(.2,.38,5,6),0x3b2a1c,[0,2.5,0]),...[0,1,2,3,4].map(i=>cg(new T.ConeGeometry(3.2-i*.6,4,9),i%2?0x2a5428:0x1f4420,[0,3.4+i*2.1,0]))]);
const aspen=MG([cg(new T.CylinderGeometry(.14,.2,7,6),0xd8d2c0,[0,3.5,0]),...[[0,8,0],[1,6.5,.4],[-1,7,-.5],[.2,9.4,0]].map(o=>cg(new T.IcosahedronGeometry(1.7,1),0x9cb43c,o))]);
const rock=cg(new T.DodecahedronGeometry(1,1),0x77716a,[0,.3,0]);
const M=new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),CL=[];
function put(geo,pts,rad,hue){const m=new T.InstancedMesh(geo,M,pts.length),o=new T.Object3D(),k=new T.Color();pts.forEach((q,i)=>{o.position.set(q[0],H(q[0],q[1])-.2,q[1]);o.rotation.y=Math.random()*6.3;o.scale.setScalar(q[2]);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,k.setHSL(hue,.15,.75+Math.random()*.4));CL.push([q[0],q[1],rad*q[2]])});m.castShadow=m.receiveShadow=true;S.add(m)}
const pp=[];for(let i=0;i<Q.tr*8&&pp.length<Q.tr;i++){const x=(Math.random()-.5)*400,z=(Math.random()-.5)*400,h=H(x,z);if((Math.abs(x)<46&&Math.abs(z)<62)||h<-.3||h>62||Math.hypot(x,z)>200)continue;pp.push([x,z,.8+Math.random()*.9])}
put(pine,pp,.5,.3);
const ap=[];for(let z=-40;z<=40;z+=16)ap.push([-6.2,z,1],[6.2,z,1]);for(let i=0;i<50;i++){const z=(Math.random()-.5)*110;ap.push([rx(z)+(Math.random()<.5?-1:1)*(7+Math.random()*8),z,.8+Math.random()*.5])}
put(aspen,ap,.3,.2);
const rk=[];for(let i=0;i<150;i++){const z=(Math.random()-.5)*120,x=i%3?rx(z)+(Math.random()-.5)*20:(Math.random()-.5)*300;if(Math.abs(x)<10&&Math.abs(z)<60)continue;rk.push([x,i%3?z:(Math.random()-.5)*300,.8+Math.random()*2])}
put(rock,rk,.8,.08);
// town
const BX=[],FP=[],box=(x,y,z,sx,sy,sz,m,col=1)=>{const o=new T.Mesh(new T.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;S.add(o);if(col)BX.push([x-sx/2,x+sx/2,z-sz/2,z+sz/2]);return o};
const flat=(w,h,x,z,m)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h).rotateX(-Math.PI/2),m);o.position.set(x,.04,z);o.receiveShadow=true;S.add(o)};
const mat=(k,map,r=.9)=>new T.MeshStandardMaterial({color:k,roughness:r,map});
flat(10,112,0,0,mat(0x8a6a58,nz(3,30)));const sw=mat(0x7a5a3c,wood());sw.map.repeat.set(2,30);flat(4.2,112,-7.1,0,sw);flat(4.2,112,7.1,0,sw);
const pm=mat(0x8a6a58,nz(8,1));flat(bx0-8-5,3.4,(5+bx0-8)/2,10,pm);
const glass=new T.MeshStandardMaterial({color:0x1c2b36,roughness:.08,metalness:.7,emissive:0x2a1a0a,emissiveIntensity:.3}),roofM=mat(0x4a3a30,wood()),inM=mat(0xb89870,wood());
const sign=t=>new T.MeshStandardMaterial({roughness:.8,map:ctex(512,96,g=>{g.fillStyle='#2a1c14';g.fillRect(0,0,512,96);g.font='bold 40px serif';const k=Math.min(1,480/g.measureText(t).width);g.font=`bold ${40*k}px serif`;g.fillStyle='#e8c98a';g.textAlign='center';g.fillText(t,256,62)})});
function bld(s,cz,w,d,h,hex,name,open){const m=mat(hex,wood(),.85);m.map.repeat.set(3,h/1.4);const xf=s*9.2,cx=s*(9.2+w/2),th=.3,a=d/2-1.1;
box(cx+s*w/2,h/2,cz,th,h,d,m);box(cx,h/2,cz-d/2,w,h,th,m);box(cx,h/2,cz+d/2,w,h,th,m);
if(open){box(xf,h/2,cz-1.1-a/2,th,h,a,m);box(xf,h/2,cz+1.1+a/2,th,h,a,m);box(xf,2.5+(h-2.5)/2,cz,th,h-2.5,2.2,m);FP.push([cx-w/2,cx+w/2,cz-d/2,cz+d/2]);
box(cx,.05,cz,w,.1,d,inM,0);box(cx,.5,cz+d/4,2.2,1,1,inM);const L=new T.PointLight(0xffc477,25,14);L.position.set(cx,h-1.8,cz);S.add(L)}else box(xf,h/2,cz,th,h,d,m);
box(cx,h,cz,w,.15,d,inM,0);const rh=2.2,an=Math.atan(rh/(w/2)),L=Math.hypot(w/2,rh)+.5;
for(const k of[-1,1])box(cx+k*w/4,h+rh/2+.1,cz,L,.25,d+1.2,roofM,0).rotation.z=-k*an;
const sg=new T.Mesh(new T.PlaneGeometry(3.6,.9),sign(name));sg.position.set(s*9.14,3.1,cz);sg.rotation.y=-s*Math.PI/2;S.add(sg);
for(const k of[-.36,-.2,.2,.36])for(const y of h>=6?[1.7,5]:[1.7]){if(open&&Math.abs(k*d)<1.9&&y<3)continue;const g=new T.Mesh(new T.PlaneGeometry(1.2,1.5),glass);g.position.set(s*9.14,y,cz+k*d);g.rotation.y=-s*Math.PI/2;S.add(g)}}
[[-1,-38,10,12,6.5,0xb5543a,'THE BLACK LANTERN',1],[-1,-21,9,10,5,0x8a6a4a,'HAVEN HARDWARE'],[-1,2,11,12,7,0xc58a5a,'GENERAL STORE',1],[-1,21,8,10,4.5,0xb8b0a0,'PINE HOLLOW INN'],[-1,38,9,10,4.5,0xa84a38,'LOG CABIN CAFE',1],
[1,-34,10,12,7,0x7b5a48,'WOOD & STONE'],[1,-17,9,11,5.5,0xd0a050,'ROCKY MOUNTAIN RECORDS',1],[1,-3,9,12,6,0x6e7a8a,'THE APOTHECARY'],[1,22,9,12,5,0x9a6a4a,'BROWN BEAR',1],[1,38,9,10,4.5,0x8a5a3a,'BOOKS & TEA']].forEach(b=>bld(...b));
// bridge
const bm=mat(0x6b4a30,wood());box(bx0,.15,10,17,.3,3.4,bm,0);
for(const z of[8.3,11.7]){box(bx0,1.1,z,17,.12,.15,bm,0);for(let i=-3;i<=3;i++)box(bx0+i*2.8,.65,z,.15,.9,.15,bm,0);BX.push([bx0-8.5,bx0+8.5,z-.2,z+.2])}
for(const x of[-5,5])for(const z of[9,11]){const o=new T.Mesh(new T.CylinderGeometry(.25,.25,3.4,6),bm);o.position.set(bx0+x,-1.5,z);S.add(o)}
// lamps
const lm=new T.MeshStandardMaterial({color:0xffe0a0,emissive:0xffb050,emissiveIntensity:2}),pole=mat(0x2a2a2a);
for(let z=-48;z<=48;z+=16)for(const x of[-5.4,5.4]){const o=new T.Mesh(new T.CylinderGeometry(.07,.09,4,6),pole);o.position.set(x,2,z);o.castShadow=true;S.add(o);const l=new T.Mesh(new T.SphereGeometry(.22,8,6),lm);l.position.set(x,4.1,z);S.add(l);CL.push([x,z,.15])}
// player
const pl=new T.Group(),bd=new T.Mesh(new T.CapsuleGeometry(.28,.8,4,8),mat(0x2a2a30)),hd=new T.Mesh(new T.SphereGeometry(.2,12,8),mat(0xd0a080)),pk=new T.Mesh(new T.BoxGeometry(.35,.5,.2),mat(0xaa4433));
bd.position.y=.85;hd.position.y=1.62;pk.position.set(0,1.05,.27);bd.castShadow=pk.castShadow=true;pl.add(bd,hd,pk);pl.position.set(0,0,46);S.add(pl);
// input
const keys={};addEventListener('keydown',e=>keys[e.code]=1);addEventListener('keyup',e=>keys[e.code]=0);
let mv={x:0,y:0},run=false,jid=null,lid=null,jo,lp,yaw=0,pitch=.35;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);if(e.clientX<innerWidth*.45&&jid==null){jid=e.pointerId;jo={x:e.clientX,y:e.clientY};for(const i of['jb','jk']){$(i).style.cssText=`display:block;left:${jo.x}px;top:${jo.y}px`}}else if(lid==null){lid=e.pointerId;lp={x:e.clientX,y:e.clientY}}});
cv.addEventListener('pointermove',e=>{if(e.pointerId==jid){let dx=(e.clientX-jo.x)/55,dy=(e.clientY-jo.y)/55;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}mv={x:dx,y:dy};$('jk').style.left=jo.x+dx*55+'px';$('jk').style.top=jo.y+dy*55+'px'}else if(e.pointerId==lid){yaw-=(e.clientX-lp.x)*.005;pitch=Math.max(-.15,Math.min(1.2,pitch+(e.clientY-lp.y)*.005));lp={x:e.clientX,y:e.clientY}}});
const up=e=>{if(e.pointerId==jid){jid=null;mv={x:0,y:0};$('jb').style.display=$('jk').style.display='none'}if(e.pointerId==lid)lid=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
$('r').onclick=()=>{run=!run;$('r').style.background=run?'#c8782888':'#0006'};$('t').onclick=()=>{ti=(ti+1)%3;localStorage.t=ti;setT()};$('q').onclick=()=>{localStorage.q={low:'med',med:'high',high:'low'}[qn];location.reload()};
// physics
const G=(x,z)=>{if(Math.abs(z-10)<1.7&&Math.abs(x-bx0)<8.5)return .3;for(const f of FP)if(x>f[0]&&x<f[1]&&z>f[2]&&z<f[3])return .1;return H(x,z)};
const push=(p,x0,x1,z0,z1,r)=>{const dx=p.x-Math.max(x0,Math.min(p.x,x1)),dz=p.z-Math.max(z0,Math.min(p.z,z1)),d=Math.hypot(dx,dz);if(d<r&&d>1e-4){p.x+=dx/d*(r-d);p.z+=dz/d*(r-d)}};
let last=performance.now();
(function loop(){requestAnimationFrame(loop);const now=performance.now(),dt=Math.min(.05,(now-last)/1e3);last=now;
let ix=mv.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),iy=mv.y+(keys.KeyS?1:0)-(keys.KeyW?1:0);const l=Math.hypot(ix,iy);
if(l>.08){if(l>1){ix/=l;iy/=l}const sp=(run||keys.ShiftLeft?6:3.3)*Math.min(1,l),fx=-Math.sin(yaw),fz=-Math.cos(yaw),dx=(fx*-iy+Math.cos(yaw)*ix)*sp*dt,dz=(fz*-iy-Math.sin(yaw)*ix)*sp*dt,n={x:pl.position.x+dx,z:pl.position.z+dz};
for(const b of BX)push(n,b[0],b[1],b[2],b[3],.35);for(const k of CL)push(n,k[0],k[0],k[1],k[1],k[2]+.35);
if(G(n.x,n.z)>-1.8){pl.position.x=n.x;pl.position.z=n.z}pl.rotation.y=Math.atan2(-dx,-dz)}
pl.position.y+=(G(pl.position.x,pl.position.z)-pl.position.y)*Math.min(1,dt*12);
const t=pl.position,cp=Math.cos(pitch),cx=t.x+Math.sin(yaw)*cp*5.2,cz=t.z+Math.cos(yaw)*cp*5.2;
cam.position.set(cx,Math.max(t.y+1.6+Math.sin(pitch)*5.2,G(cx,cz)+.6),cz);cam.lookAt(t.x,t.y+1.5,t.z);
sun.position.set(t.x+sd.x*100,t.y+sd.y*100,t.z+sd.z*100);sun.target.position.copy(t);wm.bumpMap.offset.x+=dt*.01;
R.render(S,cam)})();
