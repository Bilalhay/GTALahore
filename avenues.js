// Local texture loading and city detail. All sources are embedded.
const pictures={},categories=['Food','Cafés & bakeries','Groceries','Pharmacies','Banks','Fuel','Motors','Beauty','Fashion','Tech & print','Books','Malls','Fitness','Shops'];
let places=[],features=[],nightGlow=[],dayMap,duskMap,treeBatch,nightWindows,litFacade,activeShop=-1,shopChoice=-1,pickedShop=-1,shopCam=0;
async function loadDistrict(){
 [places,features]=await(await unpack(packedShops)).json();
 await Promise.all(Object.entries(textureFiles).map(async ([name,src])=>{let im=new Image();im.src=src;await im.decode();pictures[name]=im}));
 places.forEach((p,i)=>{
  let k=cell(tile(p[1],p[2]));(k.places??=[]).push(i);
  if(p[10]){let v=cell(tile(p[11],p[12]));(v.front??=[]).push(i)}
 });
 for(let p of features)(cell(tile(p[0],p[1])).features??=[]).push(p);
}
function photo(n,wrap=true){
 let t=new THREE.Texture(pictures[n]);t.colorSpace=T.SRGBColorSpace;if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true;return t
}
function canopy(){
 return canvasTex(512,512,(g)=>{
  let clusters=[];
  for(let i=0;i<85;i++){
   let a=rnd()*6.28,r=Math.sqrt(rnd()),x=256+178*r*cos(a),y=247+149*r*sin(a)+.16*abs(x-256);
   clusters.push([x,y,rnd()*34+35])
  }
  for(let [x,y,r] of clusters){g.lineCap='round';g.strokeStyle='#513b27';g.lineWidth=2+rnd()*4;g.beginPath();g.moveTo(254,469);g.quadraticCurveTo(256+(x-256)*.29,290,x,y);g.stroke()}
  clusters.sort((a,b)=>b[1]-a[1]);
  for(let [x,y,r] of clusters){
   let shade=.6+rnd()*.38;for(let j=0;j<335;j++){
    let a=rnd()*6.28,t=Math.sqrt(rnd())*r,u=x+cos(a)*t,v=y+sin(a)*t;
    let s=(.95-(v-y)/r*.45+rnd()*.53)*shade;
    g.fillStyle='rgb('+Math.floor(68*s)+','+Math.floor(105*s)+','+Math.floor(34*s)+')';
    g.beginPath();g.ellipse(u,v,2.6+rnd()*4.2,1.2+rnd()*3,a+rnd(),0,PI*2);g.fill()
   }
  }
 },false)
}
function streetsMaterials(){
 dayMap=photo('kloofendal_48d_partly_cloudy_puresky',false);duskMap=photo('qwantani_dusk_2_puresky',false);
 dayMap.mapping=duskMap.mapping=T.EquirectangularReflectionMapping;
 let leaves=new T.MeshLambertMaterial({map:canopy(),vertexColors:true,side:T.DoubleSide,alphaTest:.43});
 let stripe=canvasTex(256,64,(g,w,h)=>{g.fillStyle='#e5aa34';g.fillRect(0,0,256,64);g.fillStyle='#292c30';g.fillRect(0,0,128,64);for(let i=0;i<2000;i++){g.fillStyle=rnd()<.5?'#ffffff26':'#0003';g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*3)}g.fillStyle='#fff4';g.fillRect(0,0,w,6)});
 let shadow=canvasTex(128,128,(g)=>{let t=g.createRadialGradient(64,64,0,64,64,64);t.addColorStop(0,'#121623ba');t.addColorStop(.62,'#16152051');t.addColorStop(1,'#15152500');g.fillStyle=t;g.fillRect(0,0,128,128)},false);
 let paving=canvasTex(512,512,(g)=>{
 g.drawImage(pictures.concrete_floor_02,0,0,512,512);g.fillStyle='#edebe0af';g.fillRect(0,0,512,512);
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.strokeStyle='#45413b59';g.lineWidth=1;g.strokeRect(64*x,64*y,64,64);g.fillStyle=rnd()>.5?'#00000008':'#ffffff08';g.fillRect(64*x,64*y,64,64)}});
 let mall=canvasTex(512,512,(g)=>{
  g.fillStyle='#675f5c';g.fillRect(0,0,512,512);
  for(let x=0;x<14;x++)for(let y=0;y<8;y++){let a=x*37,d=y*64;
  g.fillStyle=rnd()<.22?['#1f2936','#d9ab6d','#162435'][Math.floor(rnd()*3)]:'hsl(220 6% '+(rnd()*10+34)+'%)';g.fillRect(a,d,35,63)}
 });
 nightWindows=canvasTex(256,256,(g)=>{g.fillStyle='#000';g.fillRect(0,0,256,256);g.fillStyle='#e7ab62';g.fillRect(48,52,160,110);g.fillStyle='#000';g.fillRect(124,48,7,132);g.fillRect(48,86,164,5)});
 materials=[mat(),mat(facade(0)),mat(facade(1)),mat(facade(2)),mat(photo('asphalt_02')),leaves,mat(paving),mat(photo('concrete_floor_02')),mat(stripe),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),new T.MeshBasicMaterial({map:shadow,side:T.DoubleSide,transparent:true,depthWrite:false}),mat(mall),...Array.from({length:4},(_,i)=>mat(townGate(i)))];
 for(let i of [1,2,3]){let m=materials[i];m.emissiveMap=nightWindows;m.emissive.set(0xffffff);m.emissiveIntensity=0}
}
function streetLightMode(m){
 scene.background=m===2?null:m===1?duskMap:dayMap;sky.visible=m===2;
 for(let i of [1,2,3])materials[i].emissiveIntensity=[0,.055,.21][m];
 materials[9].color.set([0xcfc7b7,0xffebd4,0xffddad][m]);
 for(let s of nightGlow)s.visible=m!==0;
 if(vehicle&&vehicle.userData.paint)vehicle.userData.paint.envMapIntensity=[.43,.25,.085][m]
}
function softShade(b,x,z,w,d,y=.171,a=0){
 let P=(u,v)=>[x+u*w*cos(a)+v*d*sin(a),y,z-u*w*sin(a)+v*d*cos(a)];
 b.quad(P(-.5,-.5),P(.5,-.5),P(.5,.5),P(-.5,.5),0xffffff)
}
function clearView(x,z,r=0){
 let blocked=false;
 around(x,z,19,t=>{for(let id of t.front||[]){
  let s=places[id],u=x-s[11],v=z-s[12],d=u*sin(s[13])+v*cos(s[13]),side=u*cos(s[13])-v*sin(s[13]);
  if(d>-.3&&d<15&&abs(side)<s[14]*.415+r)blocked=true
 }});return blocked
}
function branchTree(b,x,z,h=7,y=0){
 if(clearView(x,z,1.85))return;
 b.tube(x,y,z,h*.033,.09,h*.64,0x62503b,7);
 let shade=[0xd8e0b4,0xbeca96,0xffffff,0xddefeb][Math.floor(rnd()*4)];
 for(let i=0;i<3;i++){
 let a=PI*i/3+sin(x+z)*1.2,r=h*(.44+.07*rnd()),u=cos(a)*r,v=sin(a)*r;
 treeBatch.quad([x-u,y+h*.21,z-v],[x+u,y+h*.21,z+v],[x+u,y+h*1.09,z+v],[x-u,y+h*1.09,z-v],shade)
 }}
function lamp(b,x,z,a,y=0,twin=false){
 if(clearView(x,z))return;
 b.tube(x,y,z,.105,.061,8.8,0x5f676b,7);b.tube(x,y,z,.2,.16,.78,0x646764,6);
 for(let v of (twin?[-1,1]:[1])){
 let A=x+sin(a)*v*1.25,B=z+cos(a)*v*1.25;
 b.box(A,y+8.76,B,.115,.093,2.55,0x636a70,a);
 b.box(A+sin(a)*v*1.13,y+8.74,B+cos(a)*v*1.13,.48,.148,1.06,0x303c47,a);
 if(lightBatch)lightBatch.box(A+sin(a)*v*1.13,y+8.63,B+cos(a)*v*1.13,.385,.073,.92,0xffedc5,a)
 }}
let lightBatch;
function curbs(b,A,D,r){
 let [w,c,n,one]=r,[x,z,h]=A,[X,Z,H]=D,l=hyp(x-X,z-Z);
 if(l<3||c>4||h+H>.05)return;
 let dx=(X-x)/l,dz=(Z-z)/l,ang=Math.atan2(dx,dz);
 for(let side of [-1,1]){
  let off=side*(w/2+.12),u=x+dz*off,v=z-dx*off,a=X+dz*off,d=Z-dx*off;
  if(c<=3||one){
   b[8].quad([u,.067,v],[a,.067,d],[a,.309,d],[u,.309,v],0xffffff,l/2,1);
   b[8].quad([u,.31,v],[a,.31,d],[a+dz*side*.29,.31,d-dx*side*.29],[u+dz*side*.29,.31,v-dx*side*.29],0xffffff,l/2,1)
  }
  if(one&&side===-1&&c<4){
   strip(b[0],x,z,X,Z,1.36,.215,.215,0x738442,off-.93);
   if(l>12&&c>0)for(let t=3;t<l;t+=7){
    let a=u+t*dx-dz*.83,d=v+t*dz+dx*.83;
    b[0].tube(a,.2,d,.48,.42,.67,0x547032,6);
    if(t===3&&rnd()<.7)branchTree(b[0],a,d,5+rnd()*2)
   }
  }
 }
 if(c>0&&c<5&&l>24&&hyp(x,z)>200){
  let off=w/2+1.4;
  for(let s of [.18,.78]){let a=x+dx*l*s+dz*off,d=z+dz*l*s-dx*off;
   if(rnd()<.69)branchTree(b[0],a,d,6+rnd()*4);else lamp(b[0],a,d,ang-PI/2)}
 }
}
function roadProps(b,features){
 for(let [x,z,k]of features||[]){
 let n=nearRoad(x,z,0,5,20);if(!n)continue;
 let dx=sin(n.a),dz=cos(n.a),w=n.road[0];
 if(k===0){
  for(let j=-w/2+.55;j<w/2-.3;j+=.79)b[0].box(n.x+j*dz,n.y+.182,n.z-j*dx,.428,.012,3.45,0xe3e1d3,n.a)
 }else if(k===1){
  for(let s of [-1,1]){
   let X=n.x+dz*s*(w/2+.5),Z=n.z-dx*s*(w/2+.5);
   b[0].tube(X,0,Z,.105,.066,5.3,0x454957,6);
   b[0].box(X,4.7,Z,.62,1.65,.38,0x22252b,n.a);
   for(let j=0;j<3;j++)b[9].box(X+dx*.21*s,5.21-j*.505,Z+dz*.21*s,.34,.35,.06,[0x761819,0x755419,0x43fa8b][j],n.a)
  }
 }else{
  b[0].box(x,2.61,z,4.2,.14,1.77,0x284662,n.a);b[0].box(x,.52,z,3.3,.12,.57,0x434641,n.a);
  for(let s of [-1,1])b[0].box(x+1.71*dz*s,1.31,z-1.71*dx*s,.14,2.62,.21,0x51616b,n.a)
 }
 }}
function carFinish(root){
 let env=canvasTex(256,128,(g)=>g.drawImage(pictures.kloofendal_48d_partly_cloudy_puresky,0,0,256,128),false);env.mapping=T.EquirectangularReflectionMapping;
 let coat=new T.MeshStandardMaterial({color:0x1468b2,metalness:.47,roughness:.25,envMap:env,envMapIntensity:.45});
 root.userData.paint=coat;
 let base=root.children.find(q=>q.isMesh&&q.geometry.attributes.color&&q.geometry.attributes.position.count>140);
 if(base){
 let g=base.geometry,c=g.attributes.color,gs=new T.MeshStandardMaterial({color:0x233543,roughness:.17,metalness:.51,envMap:env,envMapIntensity:.36});
 let arr=[base.material,coat,gs],prev=-1;
 let col=color(0x197aca),gl=color(0x234153);
 for(let j=0;j<c.count;j+=3){
  let m=Math.abs(c.getX(j)-col.r)<.0001&&Math.abs(c.getZ(j)-col.b)<.0001?1:Math.abs(c.getX(j)-gl.r)<.0001&&Math.abs(c.getZ(j)-gl.b)<.0001?2:0;
  if(m!==prev)g.addGroup(j,3,m);else g.groups[g.groups.length-1].count+=3;prev=m
 }
 coat.side=gs.side=T.DoubleSide;base.material=arr;
 }
 let b=new Batch();softShade(b,0,0,3.35,6.28,.065);b.bake(root,materials[10],false);
 let stop=new T.MeshBasicMaterial({color:0xff262e});root.userData.stop=stop;
 for(let s of [-1,1]){
  for(let j=0;j<2;j++){
   let lamp=new T.Mesh(new T.BoxGeometry(.515,.036,.07),stop);lamp.position.set(s*.65,.732+j*.079,-2.213);root.add(lamp)
  }
  let pipe=new T.Mesh(new T.CylinderGeometry(.078,.078,.23,16),new T.MeshStandardMaterial({color:0x989f9f,metalness:.56,roughness:.32,envMap:env}));
  pipe.rotation.x=PI/2;pipe.position.set(.71*s,.305,-2.23);root.add(pipe);
  let cap=new T.Mesh(new T.CircleGeometry(.056,16),new T.MeshBasicMaterial({color:0x131517,side:T.DoubleSide}));cap.position.set(.71*s,.305,-2.35);root.add(cap)
 }
 label(root,0,.855,-2.164,.42,.072,PI,'L A H O R E','#154377','#dce9f0')
}
function skyline(p){
 vehicle.visible=true;
 vehicle.userData.stop.color.set(keys.KeyS||keys.Space?0xff7777:lightMode===2?0xff2525:0xb60f1a);
 if(shopCam>clock&&pickedShop>=0){
 let s=places[pickedShop];if(!s[10]||moving||orbit){shopCam=0;return}
 vehicle.visible=false;avatar.visible=false;let x=s[11],z=s[12],a=s[13],d=Math.max(7.5,s[14]*1.12);
 let dist=d;
 for(let j=3;j<d;j+=1.25)if(collision(x+sin(a)*j,z+cos(a)*j,.04,2.35)){dist=Math.max(3,j-.98);break}
 camera.position.set(x+sin(a)*dist,2.72,z+cos(a)*dist);camera.lookAt(x,dist>6?3.43:2.52,z)
 }
}
function townGate(seed){
 return canvasTex(512,192,(g)=>{
 let wall=['#b1a695','#c8ba9e','#cdb8a2','#968577'][seed];
 g.fillStyle=wall;g.fillRect(0,0,512,192);
 for(let j=0;j<14000;j++){g.fillStyle='rgba(48,42,31,'+rnd()*.15+')';g.fillRect(rnd()*512,rnd()*192,2,2)}
 for(let j=0;j<10;j++){g.fillStyle='#73624d44';g.fillRect(0,j*20,512,1);g.fillStyle='#ffffff65';g.fillRect(0,j*20+1,512,1)}
 g.fillStyle='#594c40';g.fillRect(0,2,512,10);g.fillRect(0,174,512,18);
 for(let j of [20,294,464]){g.fillStyle='#736251';g.fillRect(j,10,21,182);g.fillStyle='#dbcead';g.fillRect(j+4,18,12,175)}
 let metal=['#363a3a','#493023','#2f383a','#4c413f'][seed];
 g.fillStyle='#202525';g.fillRect(37,27,259,165);
 for(let i=0;i<9;i++){g.fillStyle=metal;g.fillRect(44,35+i*17,246,15);g.fillStyle='#ffffff18';g.fillRect(44,35+i*17,246,2)}
 for(let i of [44,63,164,181,263,285]){g.fillStyle='#171d22';g.fillRect(i,30,4,162)}
 g.fillStyle='#171e20';g.fillRect(327,48,127,86);g.fillStyle='#516269';g.fillRect(333,54,115,74);
 for(let i=0;i<10;i++){g.fillStyle=metal;g.fillRect(336+i*12,51,3,85)}
 for(let y of [58,92,123])g.fillRect(331,y,120,3);
 g.fillStyle='#bfa36b';g.fillRect(171,104,6,21);
 g.fillStyle='#181e24';g.fillRect(304,72,18,26);g.fillStyle='#fff0cb';g.fillRect(307,76,12,16)
 },true)
}
function homeLevel(b,p,h,index){
 let best=0,j=0;
 for(let i=0;i<p.length;i+=2){let k=(i+2)%p.length,d=hyp(p[i]-p[k],p[i+1]-p[k+1]);if(d>best){best=d;j=i}}
 if(best<6||best>64)return;
 let k=(j+2)%p.length,dx=(p[k]-p[j])/best,dz=(p[k+1]-p[j+1])/best,x=(p[k]+p[j])/2,z=(p[k+1]+p[j+1])/2;
 let flip=inside(x+dz*.09,z-dx*.09,p)?-1:1,ang=Math.atan2(-dz,dx);
 b[0].box(x,h-.14,z,best+.17,.29,.49,0xcdc5b4,ang);
 if(h>5.8&&index%3!==0){
  let w=Math.min(5,best*.54),u=x+flip*dz*.52,v=z-flip*dx*.52;
  b[0].box(u,3.51,v,w,.28,1.2,0xbab0a1,ang);
  for(let i of [3.8,4.35])b[0].box(x+flip*dz*1.08,i,z-flip*dx*1.08,w,.09,.08,0x393f44,ang);
  for(let i of [-1,0,1])b[0].box(x+flip*dz*1.08+i*dx*w*.48,3.98,z-flip*dx*1.08+i*dz*w*.48,.09,.8,.09,0x504b46,ang)
 }
}
function moto(i){
 let root=new T.Group(),b=new Batch(),steel=0x363c45,body=0xb32827,shirt=[0x344959,0x9b8764,0xe3d8bb,0x495243][i%4];
 for(let d of [-.71,.71]){
 let wheel=new T.Mesh(new T.TorusGeometry(.28,.063,6,16),new T.MeshLambertMaterial({color:0x16191e}));wheel.rotation.y=PI/2;wheel.position.set(0,.34,d);root.add(wheel);
 b.box(0,.43,d*.84,.115,.49,.11,steel);
 b.box(0,.66,d,.17,.08,.39,body)
 }
 b.box(0,.49,0,.36,.38,.6,0x74787b);b.box(0,.74,-.24,.36,.136,.87,0x1d2022);b.box(0,.74,.35,.29,.28,.42,body);
 b.box(0,.97,.66,.63,.071,.09,steel);b.box(0,1,.74,.2,.2,.15,0xffe5ba);b.box(0,.74,-.8,.18,.13,.09,0xe04228);
 b.box(0,1.1,-.12,.43,.63,.33,shirt);b.box(0,1.55,-.06,.32,.33,.34,0x2e3236);b.box(0,1.55,.1,.3,.14,.09,0x798187);
 for(let s of [-1,1]){
  b.box(s*.27,.51,.16,.15,.51,.18,0x202839);
  b.box(s*.23,.78,.018,.23,.21,.52,0x27303c);
  b.box(s*.25,1.14,.16,.14,.18,.54,shirt);b.box(s*.26,1.047,.48,.122,.142,.33,0xa26c46)
 }
 b.bake(root,materials[0]);scene.add(root);return root
}
function pedestrian(o,i,p){
 let v=o.userData.walk;
 if(!v||hyp(p.x-o.position.x,p.z-o.position.z)>122){
  let a=rnd()*PI*2,u=p.x+sin(a)*(25+rnd()*70),z=p.z+cos(a)*(25+rnd()*70),r=nearRoad(u,z,0,5,62);
  o.visible=false;if(!r||r.road[1]<2||r.y>.3)return;
  let A=N[r.ia],D=N[r.ib],l=hyp(A[0]-D[0],A[1]-D[1]);if(l<7)return;
  let f=(r.road[0]/2+1.04)*(r.road[3]?1:i%2===0?1:-1);
  v=o.userData.walk={x:A[0]+cos(r.a)*f,z:A[1]-sin(r.a)*f,a:r.a,l}
 }
 let t=clock*1.04+i*13,dist=abs(mod(t,v.l*2)-v.l);
 o.position.set(v.x+sin(v.a)*dist,.14,v.z+cos(v.a)*dist);o.rotation.y=v.a+(mod(t,v.l*2)<v.l?PI:0);o.visible=true;stride(o,clock*5+i,.34)
}
function plantStreet(b,x,z,a){
 for(let i=0;i<2;i++){let x1=x+cos(a)*i*3,z1=z-sin(a)*i*3;branchTree(b,x1,z1,5.4+rnd()*3)}
}
