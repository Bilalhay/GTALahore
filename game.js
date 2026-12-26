'use strict';
const $=id=>document.getElementById(id), T=THREE, PI=Math.PI, sin=Math.sin,cos=Math.cos,abs=Math.abs,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),hyp=Math.hypot,mix=(a,b,t)=>a+(b-a)*t,ang=a=>Math.atan2(sin(a),cos(a)),sleep=()=>new Promise(r=>setTimeout(r,18)),mod=(v,n)=>((v%n)+n)%n;
let seed=142;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const key=(a,b)=>(a+512)*1500+b, tile=(x,z)=>key(Math.floor(x/256),Math.floor(z/256));
let N,R,B,G,blocks,head,to,next,way,edges=0,trace,dist,closed,graphSize=0;
const tiles=new Map(),active=new Map(),major=[],allBuildings=[],startPoint={x:27,z:-3,y:0,a:-1.62},player={...startPoint},car={x:27,z:-8,y:0,a:1.25,v:0};
function cell(k){if(!tiles.has(k))tiles.set(k,{roads:[],build:[],land:[]});return tiles.get(k)}
function around(x,z,r,fn){
 for(let a=Math.floor((x-r)/256);a<=Math.floor((x+r)/256);a++)for(let b=Math.floor((z-r)/256);b<=Math.floor((z+r)/256);b++){let v=tiles.get(key(a,b));if(v)fn(v,a,b)}
}
async function unpack(str){let s=atob(str),a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i);return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip')))}
async function indexCity(){
 [N,R,B,G]=await(await unpack(packedCity)).json();
 $('status').textContent='Connecting roads and flyovers…';await sleep();
 let len=N.length;head=new Int32Array(len);to=new Int32Array(2e6);next=new Int32Array(2e6);way=new Int32Array(2e6);trace=new Int32Array(len);dist=new Float64Array(len);closed=new Uint8Array(len);
 for(let i=0;i<len;i++){let p=N[i];N[i]=[p[0]/10,p[1]/10,p[2]/10]}
 function add(a,b,j){to[++edges]=b;next[edges]=head[a];head[a]=edges;way[edges]=j}
 for(let i=0;i<R.length;i++){
  let r=R[i],ids=r[4];r[0]/=10;
  if(r[1]<4)major.push(i);
  for(let j=1;j<ids.length;j++){
   let a=ids[j-1],b=ids[j],A=N[a],D=N[b];
   if(r[1]<7){add(a,b,i);add(b,a,i)}
   cell(tile((A[0]+D[0])/2,(A[1]+D[1])/2)).roads.push(i,a,b);
  }
 }
 for(let i=0;i<B.length;i++){let p=B[i][3];cell(tile(p[0]/10,p[1]/10)).build.push(i)}
 for(let i=0;i<G.length;i++){let p=G[i][1];if(G[i][0]<3)cell(tile(p[0]/10,p[1]/10)).land.push(i);else for(let j=2;j<p.length;j+=2){let a=p[j-2],b=p[j-1],x=p[j],z=p[j+1];let l=Math.ceil(hyp(x-a,z-b)/1800);for(let q=0;q<l;q++){let f=q/l,g=(q+1)/l;cell(tile(mix(a,x,f)/10,mix(b,z,f)/10)).land.push([G[i][0],[mix(a,x,f)/10,mix(b,z,f)/10,mix(a,x,g)/10,mix(b,z,g)/10]])}}}
 $('status').textContent='Loading building outlines…';await sleep();
 blocks=new DataView(await(await unpack(packedBlocks)).arrayBuffer());
 for(let j=0;j<blocks.byteLength;){let a=blocks.getInt16(j,true),b=blocks.getInt16(j+2,true),sz=blocks.getUint32(j+4,true);cell(key(a,b)).sat=[j+8,j+8+sz];j+=8+sz}
}
function nearRoad(x,z,y=0,cap=6,range=65){
 let best=Infinity,o=null;
 around(x,z,range+28,c=>{let r=c.roads;
 for(let i=0;i<r.length;i+=3){
  let ri=r[i],road=R[ri];if(road[1]>cap)continue;
  let a=r[i+1],b=r[i+2],A=N[a],D=N[b],dx=D[0]-A[0],dz=D[1]-A[1],f=clamp(((x-A[0])*dx+(z-A[1])*dz)/(dx*dx+dz*dz),0,1),u=A[0]+dx*f,v=A[1]+dz*f,h=mix(A[2],D[2],f),d=(x-u)**2+(z-v)**2,s=d+(y===null?0:2.4*(h-y)**2);
  if(s<best&&d<=range*range){best=s;o={x:u,z:v,y:h,a:Math.atan2(dx,dz),road,ri,ia:a,ib:b,id:f<.5?a:b,d:Math.sqrt(d)}}
 }});return o
}
function route(a,b){
 if(a===b)return [b];
 dist.fill(Infinity);closed.fill(0);let heap=[],end=N[b];dist[a]=0;trace[a]=-1;
 function push(i,val){let j=heap.length;while(j>0){let k=(j-1)>>1;if(heap[k][0]<=val)break;heap[j]=heap[k];j=k}heap[j]=[val,i]}
 function pop(){let o=heap[0],v=heap.pop();if(heap.length){let j=0;while(2*j+1<heap.length){let k=2*j+1;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[k][0]>=v[0])break;heap[j]=heap[k];j=k}heap[j]=v}return o[1]}
 push(a,0);
 while(heap.length){
  let i=pop();if(closed[i])continue;closed[i]=1;
  if(i===b){let path=[];for(let j=b;j!==-1;j=trace[j])path.push(j);return path.reverse()}
  let p=N[i];
  for(let e=head[i];e;e=next[e]){
   let j=to[e];if(closed[j])continue;
   let q=N[j],r=R[way[e]],l=dist[i]+Math.sqrt((p[0]-q[0])**2+(p[1]-q[1])**2)*(1+r[1]*.07);
   if(l<dist[j]){dist[j]=l;trace[j]=i;push(j,l+1.08*Math.sqrt((q[0]-end[0])**2+(q[1]-end[1])**2))}
  }
 }return []
}
let floor,renderer,scene,camera,sky,sun,hemi,materials=[],white,vehicle,avatar,goalMesh,marker,jet,headlight;
let eco=innerWidth<720,lightMode=0,camMode=0,moving=false,driving=false,playing=false,paused=false,free=false,cash=0,task=0,clock=0;
let routeLine=[],navTarget=-1,navName='',lastPlan=-50,routeDist=0,curRoad=null,carYaw=0,look=0,tilt=0,orbit=false,lastDrag=-10,walkTime=0;
const keys={},colors=new Map();
function color(n){if(!colors.has(n))colors.set(n,new T.Color(n));return colors.get(n)}
function canvasTex(w,h,draw,rep=true){
 let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d');draw(g,w,h);
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
function facade(style){
 return canvasTex(256,256,(g,w,h)=>{
 let brick=style===1,shop=style===2;
 g.fillStyle=brick?'#b85c42':shop?'#a7c6cf':'#f2eee5';g.fillRect(0,0,w,h);
 if(brick){g.drawImage(pictures.red_brick_03,0,0,256,256);g.fillStyle='#c44a2762';g.fillRect(0,0,256,256)}
 else for(let i=0;i<3000;i++){g.fillStyle='rgba(62,46,32,.04)';g.fillRect(rnd()*256,rnd()*256,2,2)}
 let x=shop?4:brick?53:40,y=shop?5:brick?48:44,a=256-2*x,b=shop?235:brick?124:136;
 g.fillStyle='#0004';g.fillRect(x-5,y-5,a+10,b+12);
 let gr=g.createLinearGradient(0,y,0,y+b);gr.addColorStop(0,brick?'#276372':'#304153');gr.addColorStop(.65,shop?'#76afc1':brick?'#67a6a2':'#8dabb5');gr.addColorStop(.68,'#4b707b');gr.addColorStop(1,'#304650');
 g.fillStyle=gr;g.fillRect(x,y,a,b);
 g.fillStyle='#10202977';g.fillRect(x,y,a,12);g.fillStyle=brick?'#452e28':'#283943';g.fillRect(126,y,5,b);g.fillRect(x,y+b*.28,a,4);
 g.fillStyle='#ffffff66';g.fillRect(x-6,y+b+4,a+12,5);
 g.fillStyle='#0003';g.fillRect(0,244,256,12);g.fillStyle='#fff5';g.fillRect(0,241,256,3);
 })
}
function mat(tex=null){return new T.MeshLambertMaterial({map:tex,vertexColors:true,side:T.DoubleSide})}
class Batch{
 constructor(){this.v=[];this.cl=[];this.uv=[]}
 tri(a,b,c,col,uv=[0,0,0,1,1,1]){let k=color(col);this.v.push(...a,...b,...c);this.cl.push(k.r,k.g,k.b,k.r,k.g,k.b,k.r,k.g,k.b);this.uv.push(...uv)}
 quad(a,b,c,d,col,u=1,v=1){this.tri(a,b,c,col,[0,0,u,0,u,v]);this.tri(a,c,d,col,[0,0,u,v,0,v])}
 bake(parent,material,shadow=true){
 if(!this.v.length)return;let geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(this.v,3));geo.setAttribute('color',new T.Float32BufferAttribute(this.cl,3));geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));geo.computeVertexNormals();geo.computeBoundingSphere();
 let mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;mesh.castShadow=shadow;parent.add(mesh);return mesh}
 box(x,y,z,w,h,d,col,a=0){
 let q=[],r=[];for(let [u,v]of [[-1,-1],[1,-1],[1,1],[-1,1]]){
 let X=x+u*w*.5*cos(a)+v*d*.5*sin(a),Z=z-u*w*.5*sin(a)+v*d*.5*cos(a);q.push([X,y-h*.5,Z]);r.push([X,y+h*.5,Z])}
 for(let i=0;i<4;i++){let j=(i+1)%4;this.quad(q[i],q[j],r[j],r[i],col)}
 this.quad(...r,col);this.quad(...q,col)}
 tube(x,y,z,r1,r2,h,col,n=10){
 for(let i=0;i<n;i++){let a=2*PI*i/n,b=2*PI*(i+1)/n,A=[x+r1*cos(a),y,z+r1*sin(a)],B=[x+r1*cos(b),y,z+r1*sin(b)],C=[x+r2*cos(b),y+h,z+r2*sin(b)],D=[x+r2*cos(a),y+h,z+r2*sin(a)];this.quad(A,B,C,D,col);this.tri(C,D,[x,y+h,z],col)}
 }
}
function strip(batch,x,z,X,Z,w,y,Y,col,off=0,extend=.015){
 let d=hyp(X-x,Z-z);if(d<.01)return;
 let u=(X-x)/d,v=(Z-z)/d,a=off-w/2,b=off+w/2;
 batch.quad([x+a*v-u*extend,y,z-a*u-v*extend],[x+b*v-u*extend,y,z-b*u-v*extend],[X+b*v+u*extend,Y,Z-b*u+v*extend],[X+a*v+u*extend,Y,Z-a*u+v*extend],col,w/5,d/5)
}
function flat(b,p,y,col){
 if(p.length<6)return;let vs=[];for(let i=0;i<p.length;i+=2)vs.push(new T.Vector2(p[i],p[i+1]));
 let f=T.ShapeUtils.triangulateShape(vs,[]);for(let q of f)b.tri(...q.map(i=>[p[2*i],y,p[2*i+1]]),col)
}
const paint=[0xdab895,0xf0debc,0xe0d1bb,0xc59d82,0xe5c89d,0xb4ada1,0xffebcc,0xebd8ce,0xc08b6a,0xc2cbc1];
function structure(b,p,h,id,n,coll){
 let campus=id>=1434464829&&id<=1434464845,mall=id===620739083||id===778472693,style=campus?2:mall||h>19?3:1;
 let col=campus||style===3?0xffffff:paint[Math.floor(rnd()*paint.length)];
 let x1=Infinity,z1=Infinity,x2=-Infinity,z2=-Infinity;
 let gate=style===1&&h>=3.55,idx=Math.floor(abs(p[0]*11+p[1]*3))%4;
 for(let i=0;i<p.length;i+=2){
 let j=(i+2)%p.length,x=p[i],z=p[i+1],X=p[j],Z=p[j+1],l=hyp(x-X,z-Z);
 x1=Math.min(x1,x);x2=Math.max(x2,x);z1=Math.min(z1,z);z2=Math.max(z2,z);
 if(l<.15)continue;
 let gy=gate?Math.min(h-.1,3.44):0;
 if(gate)b[12+idx].quad([x,0,z],[X,0,Z],[X,gy,Z],[x,gy,z],0xffffff,Math.max(1,Math.round(l/10.2)),1);
 b[id===620739083?11:style].quad([x,gy,z],[X,gy,Z],[X,h,Z],[x,h,z],col,Math.max(1,Math.round(l/(id===620739083?19:campus?3.6:3.25))),Math.max(1,Math.round((h-gy)/(id===620739083?19:campus?3.85:3.4))));
 if(campus||mall){
  for(let yy of [h-.4,h+.18,3.55])b[0].box((x+X)/2,yy,(z+Z)/2,l+.2,.23,.55,campus?0x803e2e:0xf6e7c9,Math.atan2(z-Z,X-x))
 }
 }
 if(gate)homeLevel(b,p,h,idx);flat(b[0],p,h,campus?0x9c513c:0xc5bdac);
 if(x2-x1>2&&z2-z1>2)coll.push([x1,z1,x2,z2,p,h]);
 if(!campus&&x2-x1>7&&z2-z1>8&&rnd()<.48){
 let x=(x1+x2)*.5,z=(z1+z2)*.5;if(inside(x,z,p))b[0].box(x,h+.95,z,3.2,1.9,3.6,0xb5aa96)
 }
}
function inside(x,z,p){let hit=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!=(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])hit=!hit;return hit}
function tree(...a){branchTree(...a)}
function pole(...a){lamp(...a)}
function street(b,A,D,r){
 let [w,c,n,one]=r,[x,z,h]=A,[X,Z,H]=D,l=hyp(x-X,z-Z);if(l<.05)return;
 let dx=(X-x)/l,dz=(Z-z)/l,ang=Math.atan2(dx,dz),y=.084+(7-c)*.009,road=c===7?0xfff8ea:c<3?0xc0c6d2:c<5?0xd7dbe1:0xe9e5de;
 let u=h+y,v=H+y;
 curbs(b,A,D,r);if(h+H<.1)strip(b[6],x,z,X,Z,w+(c<5?3.15:1.45),.054,.054,0xbeb59e,0,.27);
 strip(b[4],x,z,X,Z,w,u,v,road,0,.26);
 if(c===0&&h+H<.01){
 let edge=w*.5+1.28;
 for(let side of [-1,1]){
 let off=edge*side;
 strip(b[0],x,z,X,Z,.31,.72,.72,0xbcbeb8,off);
 b[0].quad([x+dz*off,.39,z-dx*off],[X+dz*off,.39,Z-dx*off],[X+dz*off,.72,Z-dx*off],[x+dz*off,.72,z-dx*off],0x999d9b);
 for(let i=0;i<l;i+=6.5)b[0].box(x+dx*i+dz*off,.35,z+dz*i-dx*off,.13,.71,.15,0x777e7f,ang)
 }}
 if(c<5){
 for(let s of [-1,1])strip(b[0],x,z,X,Z,.135,u+.018,v+.018,s===-1?0xffd46d:0xf7f2db,s*(w/2-.29));
 let lanes=Math.max(2,Math.round(w/3.7));
 for(let i=1;i<lanes;i++)for(let j=.4;j<l-.5;j+=8){
 let k=Math.min(j+3,l);strip(b[0],x+dx*j,z+dz*j,x+dx*k,z+dz*k,.14,u+(H-h)*j/l+.021,u+(H-h)*k/l+.021,0xfff6da,(i/lanes-.5)*w)}
 if(l>14&&h+H<.01){let off=(w/2+1.05)*(one?1:rnd()<.5?1:-1);
 let px=(x+X)*.5+dz*off,pz=(z+Z)*.5-dx*off;
 if(rnd()<.52)pole(b[0],px,pz,ang-(off>0?1:-1)*PI/2);else tree(b[0],px,pz,5+rnd()*3)}
 }else if(c===5&&l>25&&rnd()<.5)tree(b[0],(x+X)*.5+dz*(w/2+.9),(z+Z)*.5-dx*(w/2+.9),4+rnd()*3);
 if(h+H>.2){
 for(let s of [-1,1]){
 let a=x+dz*w*s/2,d=z-dx*w*s/2,f=X+dz*w*s/2,g=Z-dx*w*s/2;
 b[0].quad([a,u-1.05,d],[f,v-1.05,g],[f,v+.49,g],[a,u+.49,d],0xb4ae9c);
 strip(b[0],a,d,f,g,.27,u+.51,v+.51,0xe9e3d2)}
 strip(b[0],x,z,X,Z,w,u-1,v-1,0x8f897d);
 if(h>2&&l>9){b[0].tube(x,0,z,1.04,.92,h-.9,0xb6b3a8);b[0].box(x,h-1.3,z,w*.84,.95,2.45,0xada99c,ang)}
 }}
function buildTile(a,d){
 let k=key(a,d),c=tiles.get(k);if(!c||active.has(k))return;
 seed=(k*10939)>>>0;let b=materials.map(()=>new Batch()),group=new T.Group(),coll=[];treeBatch=b[5];lightBatch=b[9];
 for(let i=0;i<c.roads.length;i+=3){let r=c.roads;street(b,N[r[i+1]],N[r[i+2]],R[r[i]])}
 for(let i of c.build){let [h,id,n,p]=B[i];structure(b,p.map(x=>x/10),h,id,n,coll)}
 if(c.sat){let [i,end]=c.sat,read=()=>{let n=blocks.getInt16(i,true);i+=2;return n};
 while(i<end){let x=a*256+read()/2,z=d*256+read()/2,n=blocks.getUint8(i++),h=blocks.getUint8(i++),p=[x,z];
 for(let j=1;j<n;j++)p.push(x+read()/2,z+read()/2);
 if(n>=3)structure(b,p,h||[3.6,6.8,7.5,7.8,8,10,11,13][Math.floor(rnd()*8)],0,'',coll)
 }}
 for(let i of c.land){
 if(Array.isArray(i)){
 let [t,[x,z,X,Z]]=i;
 if(t===6){for(let off of [-.8,.8])strip(b[0],x,z,X,Z,.12,.069,.069,0x54473d,off)}
 else strip(b[0],x,z,X,Z,t===3?110:t===4?16:5,.046,.046,0x4d938e)
 }else{
 let [t,p]=G[i];p=p.map(x=>x/10);flat(b[0],p,t===2?.021:.039,[0x81a052,0x579598,0xd4bea2][t]);
 }}
 roadProps(b,c.features);frontages(group,b,c.front,coll);
 for(let j=0;j<b.length;j++)b[j].bake(group,materials[j],![4,6,7,8,9,10].includes(j));
 scene.add(group);active.set(k,{a,d,group,coll})
}
function remove(group){scene.remove(group);group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material?.userData?.owned){o.material.map.dispose();o.material.dispose()}})}
function stream(p,instant=false){
 let ix=Math.floor(p.x/256),iz=Math.floor(p.z/256),r=eco?1:2;
 for(let [k,v] of active)if(abs(v.a-ix)>r+1||abs(v.d-iz)>r+1||hyp(p.x-v.a*256-128,p.z-v.d*256-128)>(eco?615:860)){remove(v.group);active.delete(k)}
 let todo=[];around(p.x,p.z,256*r+75,(v,a,d)=>{if(hyp(p.x-a*256-128,p.z-d*256-128)<(eco?525:765)&&!active.has(key(a,d)))todo.push([hyp(p.x-a*256-128,p.z-d*256-128),a,d])});
 todo.sort((a,b)=>a[0]-b[0]);for(let [i,item]of todo.entries()){if((!instant&&i>0&&item[0]>190)||(instant&&item[0]>420))break;buildTile(item[1],item[2])}
}
function collision(x,z,r,y=0){
 for(let v of active.values()){
 if(abs(v.a*256+128-x)>512||abs(v.d*256+128-z)>512)continue;
 for(let [a,b,c,d,p,h]of v.coll){
 if(x<a-r||x>c+r||z<b-r||z>d+r||y>h)continue;
 if(inside(x,z,p))return true;
 for(let i=0;i<p.length;i+=2){let j=(i+2)%p.length,u=p[j]-p[i],w=p[j+1]-p[i+1],f=clamp(((x-p[i])*u+(z-p[i+1])*w)/(u*u+w*w||1),0,1);
 if((x-p[i]-u*f)**2+(z-p[i+1]-w*f)**2<r*r)return true}
 }}
 return hyp(x-6,z+6)<3.2+r||hyp(x+8,z+6)<4+r
}
function sign(parent,x,y,z,w,h,a,draw,res=512){
 let map=canvasTex(res,Math.max(64,Math.round(res*h/w)),draw,false);
 let obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,alphaTest:.1}));obj.position.set(x,y,z);obj.rotation.y=a;parent.add(obj);return obj
}
function label(par,x,y,z,w,h,a,str,bg='#112b48',fg='#ffe09d'){
 return sign(par,x,y,z,w,h,a,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='bold '+Math.min(h*.63,w*1.65/str.length)+'px Arial';g.fillText(str,w/2,h*.52,w*.96)},1024)
}
let campusGroup,monument,entrance;
function landmarks(){
 treeBatch=new Batch();lightBatch=new Batch();let g=campusGroup=new T.Group();scene.add(g);let b=new Batch(),brick=0x9e4730,cream=0xe6cda2,glass=0x28616c,trim=0x703423;
 const box=(...a)=>b.box(...a),rect=(x,y,z,w,h,d,col)=>box(x,y,z,w,h,d,col);
 // clock and glazed central bay on the east face of A Block
 rect(-10,12,-6,7,24,10.2,brick);
 for(let y of [4,13,19,23.9])rect(-9.8,y,-6,7.4,.4,10.8,trim);
 for(let s of [-1,1]){
 rect(-6.5,10,-6+4.6,.65,20,.72,brick);
 rect(-6.5,10,-6+s*4.65,.8,20,.85,0xb75b3d);
 for(let k=0;k<4;k++){rect(-6.36,6.2+k*3.7,-6+s*3.52,.32,2.1,1.25,glass);rect(-6.18,5+k*3.7,-6+s*3.52,.4,.17,1.5,cream)}
 }
 rect(-6.4,10.7,-6,.45,11.3,4.9,glass);
 for(let j=-2;j<=2;j++)rect(-6.13,10.7,-6+j*.95,.12,11.5,.072,0x173950);
 for(let j=0;j<6;j++)rect(-6.12,5+j*1.94,-6,.13,.09,4.9,0x183741);
 rect(-6.26,2,-6,.65,4.1,6.2,0x253944);rect(-5.2,4.1,-6,3.7,.37,8.3,cream);
 for(let s of [-1,1])rect(-3.9,2,-6+s*3.68,.45,4,.45,cream);
 label(g,-3.3,4.25,-6,8.35,.72,PI/2,'UNIVERSITY OF CENTRAL PUNJAB','#633224');
 label(g,-6.01,11,-6,3.8,2.5,PI/2,'UCP','#163655','#fcce75');
 rect(-10,23.9,-6,5.6,9.8,5.8,brick);
 for(let j=0;j<2;j++)for(let k=-1;k<2;k++)rect(-7.13,21+j*3.3,-6+k*1.5,.18,2.2,1.07,glass);
 for(let j=0;j<3;j++)rect(-10,26.1+j*.3,-6,6+j*.5,.34,6+j*.5,cream);
 rect(-10,28.8,-6,6.35,4.32,6.35,brick);
 for(let j=0;j<4;j++){
 let a=j*PI/2;
 sign(g,-10+3.22*sin(a),28.76,-6+3.22*cos(a),3.73,3.73,a,(g,w,h)=>{
 g.translate(w/2,h/2);g.fillStyle='#fff3c4';g.beginPath();g.arc(0,0,228,0,2*PI);g.fill();g.strokeStyle='#42291b';g.lineWidth=18;g.stroke();
 for(let i=0;i<12;i++){g.fillStyle='#402112';g.fillRect(-7,-210,14,40);g.rotate(PI/6)}
 g.lineCap='round';g.beginPath();g.moveTo(-95,-69);g.lineTo(0,0);g.lineTo(125,-98);g.stroke()})
 }
 rect(-10,31.1,-6,7.3,.52,7.3,cream);
 for(let i=0;i<5;i++)rect(-10,31.55+i*.42,-6,6.9-i*1.25,.47,6.9-i*1.25,0x695644);
 b.tube(-10,33.2,-6,.19,.03,1.7,0xeabe65);
 // Entrance court, auditorium, fountain and campus landscaping
 for(let k=0;k<3;k++)b.tube(6,.13+.17*k,-6,3.65-k*.29,3.65-k*.29,.18,0xdcc9a7,36);
 b.tube(6,.63,-6,2.86,2.86,.06,0x42a6ad,36);b.tube(6,.67,-6,.7,.37,1,cream);
 b.tube(6,1.6,-6,.46,1.29,.4,0xe7d9bb,24);b.tube(6,2,-6,1.25,1.25,.07,0x51b9c8,24);
 for(let j=0;j<12;j++){
 let a=j*PI/6;for(let i=0;i<14;i++){let t=i/13,r=.15+2.33*t;rect(6+r*sin(a),2.04+3.65*t-4.91*t*t,-6+r*cos(a),.084,.14,.084,0x95d9e9)}
 }
 for(let [x,z,w,d]of [[18,5,18,4.8],[17,-20,22,7],[56,-6,16,3],[50,-37,5,21]]){
 rect(x,.15,z,w,.22,d,0xd6bb90);rect(x,.28,z,w-.55,.08,d-.55,0x759939);
 for(let j=-1;j<=1;j++){tree(b,x+j*w*.35,z,6.55+rnd()*2);b.tube(x+j*w*.35,.32,z,1.25,.95,.82,0x628235)}
 }
 for(let [x,z]of [[-1,-18],[32,-17],[49,-11],[63,-23],[63,-42],[38,11],[47,19],[68,23],[73,-36],[38,-33],[7,-32],[30,31]])tree(b,x,z,7+rnd()*4);
 for(let i=0;i<8;i++){
 let x=12+i*4,z=-24;
 b.tube(x,0,z,.071,.053,8,0xb0b5ae,6);
 sign(g,x+1.3,7.1,z,2.6,1.6,0,(g,w,h)=>{
 g.fillStyle=['#15523b','#265b91','#a94237','#16345a'][i%4];g.fillRect(0,0,w,h);
 if(i%4===0){g.fillStyle='white';g.fillRect(0,0,110,h);g.beginPath();g.arc(300,160,90,0,PI*2);g.fill();g.fillStyle='#15523b';g.beginPath();g.arc(328,138,80,0,PI*2);g.fill();g.fillStyle='white';g.font='70px serif';g.fillText('★',312,152)}
 else{g.fillStyle='white';g.font='bold 100px Georgia';g.fillText('UCP',140,196)}
 },512)
 }
 let a=-1.04;
 label(g,17.8,8.2,11.7,13.5,2.1,PI-.43,'AUDITORIUM','#843e2a','#fce29b');
 label(g,24,17.6,-42,29,4.3,-.425,'UNIVERSITY OF CENTRAL PUNJAB','#823d2e','#ffe3a7');
 rect(81,4.9,13.8,1,1.4,18,0x78342d);
 for(let z of [5,22])rect(81,2.45,z,1.3,4.9,1.5,brick);
 label(g,81.54,4.9,13.8,17.7,1.25,PI/2,'UNIVERSITY OF CENTRAL PUNJAB','#78342d');
 label(g,80.45,4.9,13.8,16,1.15,-PI/2,'UCP    •    JOHAR TOWN    →','#17473f','#ffffff');
 for(let j=0;j<5;j++)pole(b,40+j*8,-9+2.7*j,2.9);
 for(let i=0;i<6;i++)rect(85+i*.58,.168,13,.34,.025,6,0xece7cd);
 b.bake(g,materials[0]);treeBatch.bake(g,materials[5]);lightBatch.bake(g,materials[9],false);
 monument=new T.Group();scene.add(monument);b=new Batch();
 let x=3943,z=-16145;
 for(let i=0;i<5;i++)b.tube(x,i*.6,z,28-i*2,27-i*2,.6,0xe8dcca,32);
 b.tube(x,3,z,12,3.5,50,0xd8d5c8,18);
 for(let i=0;i<10;i++){let t=PI*i/5;for(let j=0;j<20;j++){let r=4.7+10*(1-j/20)**2;box(x+r*sin(t),4.3+j*2.45,z+r*cos(t),1.6,2.9,1.2,0xf4e9cf,t)}}
 b.tube(x,52,z,5.4,4.9,3.7,0x718989,20);b.tube(x,55.7,z,5.5,2.4,5,0xf4ecd6,20);b.tube(x,60,z,2.7,.1,10,0xc8cac0);
 b.bake(monument,materials[0]);
 entrance=new T.Group();scene.add(entrance);
 
}
function modelCar(col,kind=0){
 let root=new T.Group(),b=new Batch(),box=(...v)=>b.box(...v),black=0x172029,glass=0x234153;
 if(kind===1){
 box(0,.69,-.3,1.49,.92,2.12,0x16805b);box(0,1.58,-.51,1.53,1.1,1.71,0xecbc51);box(0,1.64,.64,1.35,.81,.19,glass);box(0,2.12,-.2,1.6,.13,2.18,0xf0c16a);box(0,.75,.95,.54,.63,.79,0xeeb749);
 for(let s of [-1,1])box(s*.71,.38,-.83,.23,.61,.64,black);box(0,.37,1.06,.22,.61,.61,black)
 }else{
 let cross=[[.82,.27,-2.22],[.97,.55,-2.18],[.94,.9,-2.04],[.82,1.01,-1.56],[.72,1.53,-.94],[.67,1.57,.41],[.85,.99,1.21],[.91,.91,2.06],[.96,.56,2.2],[.87,.27,2.16]];
 function p(i,s){let [x,y,z]=cross[i];return [x*s,y,z]}
 for(let i=0;i<cross.length-1;i++)b.quad(p(i,-1),p(i,1),p(i+1,1),p(i+1,-1),i===3||i===5?glass:col);
 for(let s of [-1,1]){
 b.quad(p(0,s),p(1,s),p(8,s),p(9,s),col);b.quad(p(1,s),p(2,s),p(7,s),p(8,s),col);
 b.quad(p(2,s),p(3,s),p(6,s),p(7,s),col);b.quad(p(3,s),p(4,s),p(5,s),p(6,s),glass);
 box(s*.77,1.25,-.26,.12,.61,.13,black);box(s*.97,.99,.76,.26,.15,.25,col);
 box(s*.64,.79,-2.14,.5,.165,.13,0xff3637);box(s*.64,.79,2.12,.53,.16,.14,0xfffbd5);
 box(s*.92,.35,0,.11,.12,2.14,black);box(s*.925,.85,-.74,.065,.05,.24,0xc5cfdb);
 for(let j of [-1,1]){
 let t=new T.Mesh(new T.CylinderGeometry(.369,.369,.26,16),new T.MeshLambertMaterial({color:0x131822}));t.position.set(s*.881,.392,1.404*j);t.rotation.z=PI/2;t.castShadow=true;root.add(t);
 let rim=new T.Mesh(new T.CylinderGeometry(.222,.222,.28,12),new T.MeshLambertMaterial({color:0xb9c4cb}));rim.position.copy(t.position);rim.rotation.z=PI/2;root.add(rim);
 box(s*1.027,.39,j*1.404,.03,.19,.19,0x424a53)
 }}
 box(0,.505,2.199,1.23,.22,.04,black);box(0,.34,-2.217,1.7,.13,.08,black);
 box(0,.65,-2.22,.58,.19,.027,0xfff3c2);
 if(kind===0){label(root,0,.646,-2.244,.569,.176,PI,'LEA  112','#f4efdc','#0a2922');
 box(0,1.005,-1.94,1.85,.083,.31,col);box(0,.92,-2.11,.6,.06,.09,0xd6272b)}
 }
 b.bake(root,materials[0]);scene.add(root);return root
}
function person(shirt,jeans,hero=false){
 let root=new T.Group(),body=new Batch(),skin=0xb97753,hair=0x211a1c;
 body.box(0,1.17,0,.465,.62,.297,shirt);body.box(0,1.52,.01,.18,.18,.17,skin);
 body.box(0,1.704,0,.288,.321,.285,skin);body.box(0,1.853,-.02,.321,.157,.32,hair);body.box(0,1.735,-.12,.31,.165,.08,hair);
 if(hero){body.box(0,1.2,-.216,.402,.47,.193,0x142b37);body.box(0,1.13,-.324,.33,.214,.04,0x31505e);body.box(0,1.23,-.35,.3,.022,.02,0xe1c08c);body.box(0,1.47,-.036,.46,.14,.38,shirt)}
 let limbs=[];
 for(let s of [-1,1]){
  let leg=new T.Group(),arm=new T.Group(),b=new Batch();
  leg.position.set(s*.123,.92,0);b.box(0,-.398,0,.211,.803,.236,jeans);b.box(0,-.807,.037,.225,.167,.356,0xf0ede0);b.bake(leg,materials[0]);root.add(leg);
  b=new Batch();arm.position.set(s*.315,1.41,0);b.box(0,-.256,0,.149,.607,.227,shirt);b.box(0,-.615,0,.145,.17,.152,skin);b.bake(arm,materials[0]);root.add(arm);limbs.push(leg,arm)
 }
 root.userData.limbs=limbs;body.bake(root,materials[0]);scene.add(root);return root
}
function stride(root,f,amt){root.userData.limbs.forEach((part,i)=>part.rotation.x=sin(f)*(i===0||i===3?1:-1)*amt)}
let people=[],traffic=[],pathMesh;
function actors(){
 vehicle=modelCar(0x197aca);avatar=person(0xd3822e,0x222f47,true);
 for(let i=0;i<10;i++)people.push(person([0x2d5277,0xbdbeb7,0x78465d,0x398071,0xf5f1de][i%5],0x3c424c));
 for(let i=0;i<30;i++)traffic.push({mesh:i%4===2?moto(i):modelCar([0xc4cbc8,0xf8ede1,0x495664,0x972a28,0x363f49,0xccccba][i%6],i%5===1?1:2),v:6+rnd()*8});
 let mesh=new T.Mesh(new T.RingGeometry(6.8,7.25,50),new T.MeshBasicMaterial({color:0xd4ff58,side:T.DoubleSide}));mesh.rotation.x=-PI/2;goalMesh=new T.Group();goalMesh.visible=false;goalMesh.add(mesh);
 marker=new T.Mesh(new T.OctahedronGeometry(1.2),new T.MeshBasicMaterial({color:0xd4ff58}));marker.scale.y=1.5;goalMesh.add(marker);scene.add(goalMesh);
 let beam=new T.Mesh(new T.CylinderGeometry(3.8,7,6,32,1,true),new T.MeshBasicMaterial({color:0xc8ff4c,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}));beam.position.y=3;goalMesh.add(beam);
 pathMesh=new T.InstancedMesh(new T.BoxGeometry(.245,.045,1.55),new T.MeshBasicMaterial({color:0xc1f94b}),100);pathMesh.frustumCulled=false;pathMesh.count=0;scene.add(pathMesh);
 headlight=new T.SpotLight(0xffe4ad,520,55,.62,.68,1.3);headlight.position.set(0,1.15,2.36);headlight.target.position.set(0,0,19);vehicle.add(headlight,headlight.target)
}
function nextCar(t){
 let choices=[];
 for(let i=head[t.b];i;i=next[i]){
 let r=R[way[i]];if(to[i]===t.a||r[1]>5)continue;
 if(r[3]&&r[4].indexOf(t.b)>r[4].indexOf(to[i]))continue;
 choices.push([to[i],way[i]])
 }
 if(!choices.length){t.b=undefined;return}
 let [dest,w]=choices.find(q=>q[1]===t.w)||choices[Math.floor(rnd()*choices.length)];t.a=t.b;t.b=dest;t.w=w
}
function ambient(p,dt){
 let campus=hyp(p.x,p.z)<115;
 people.forEach((o,i)=>{
 if(!campus){pedestrian(o,i,p);return}o.userData.walk=null;
 o.visible=true;let v=clock*(.09+i*.003)+i*3.9;
 o.position.set(18+cos(v)*10,.17,-13-i*.42+sin(v)*1.63);o.rotation.y=Math.atan2(-10*sin(v),1.63*cos(v));stride(o,clock*6+i,.38)
 });
 traffic.forEach((t,i)=>{
 let o=t.mesh;
 if(t.b===undefined||hyp(p.x-o.position.x,p.z-o.position.z)>265){
 o.visible=false;let a=rnd()*PI*2,r=38+rnd()*143;
 let n=nearRoad(p.x+sin(a)*r,p.z+cos(a)*r,null,i%2?5:4,70);if(!n||hyp(n.x-p.x,n.z-p.z)<28)return;
 t.a=n.ia;t.b=n.ib;t.w=n.ri;t.s=0
 }
 let A=N[t.a],B=N[t.b],d=hyp(B[0]-A[0],B[1]-A[1]);let a=Math.atan2(B[0]-A[0],B[1]-A[1]);
 if(!o.visible||hyp(p.x-o.position.x,p.z-o.position.z)>5)t.s+=dt*t.v*(R[t.w][1]===0?2.1:1);
 let f=clamp(t.s/d,0,1),off=Math.min(1.65,R[t.w][0]*.23);
 o.position.set(mix(A[0],B[0],f)+cos(a)*off,mix(A[2],B[2],f)+.15,mix(A[1],B[1],f)-sin(a)*off);o.rotation.y=a;o.visible=true;
 if(t.s>d){t.s-=d;nextCar(t)}
 })
}
// The walled city: simplified exterior outlines from mapped courtyards.
const heritage=[];
function district(x,z){
 let group=new T.Group();group.position.set(x,0,z);scene.add(group);heritage.push(group);return group
}
function extras(){
 let historic=district(4005,-15659),b=new Batch(),red=0xac5943,stone=0xf7e3c9;
 historic.rotation.y=.198;
 const box=(...p)=>b.box(...p);
 function dome(x,z,y,r){
 let last=.78*r;
 for(let i=1;i<=9;i++){
 let k=i/9,rad=r*Math.sqrt(Math.max(0,1-(k*1.64-.64)**2));b.tube(x,y+(i-1)*r*.152,z,last,rad,r*.153,stone,20);last=rad
 }
 b.tube(x,y+1.34*r,z,.46,.05,3.2,0xc69547)
 }
 function tower(x,z,h,w){
 b.tube(x,0,z,w,w*.62,h,red,8);
 for(let q of [.38,.66,.95])b.tube(x,q*h,z,w*1.04,w*1.05,1.4,stone,8);
 b.tube(x,h,z,w*.76,w*.78,3.4,stone,10);dome(x,z,h+3.4,w*.85)
 }
 box(0,.066,0,178,.055,176,0xdcb59a);
 for(let s of [-1,1]){
  box(s*85,5,0,8,10,176,red);box(0,5,s*84,176,10,8,red);
  box(s*85,10,0,8.7,1,176,stone);box(0,10,s*84,176,1,8.7,stone);
  for(let j=-9;j<=9;j++){box(j*8,4.2,s*88.1,4.3,8.4,.3,0x793e33);box(s*89,4.2,j*8,.4,8.4,4.5,0x793e33)}
  for(let t of [-1,1])tower(84*s,84*t,46,4.5)
 }
 box(-74,9,0,28,18,88,red);box(-74,18,0,29,.85,89,stone);
 for(let j=-1;j<2;j++){let r=j===0?12.6:9.8;dome(-74,j*29,18.4,r)}
 for(let j=-5;j<=5;j++){box(-59.9,6,j*7.8,.5,12,5.4,0x68302b);box(-59.7,12.7,j*7.8,.6,1,6.3,stone)}
 for(let s of [-1,1])for(let t of [-1,1])tower(-74+12*s,42*t,25,2.5);
 box(91,10,0,17,20,23,red);box(99.65,6,0,.5,12,9,0x572b27);
 box(0,.29,0,22,.42,22,stone);box(0,.52,0,20,.12,20,0x619c98);
 b.bake(historic,materials[0]);
 let fort=district(4440,-15680);b=new Batch();
 let outer=[[4616,-15431],[4709,-15744],[4710,-15798],[4552,-15836],[4554,-15883],[4524,-15895],[4497,-15870],[4499,-15852],[4293,-15913],[4241,-15877],[4185,-15886],[4179,-15867],[4217,-15791],[4235,-15725],[4220,-15723],[4228,-15678],[4243,-15681],[4252,-15635],[4187,-15607],[4214,-15492],[4510,-15434],[4601,-15423],[4616,-15431]];
 for(let i=1;i<outer.length;i++){
 let [a,d]=outer[i-1],[c,f]=outer[i],l=hyp(c-a,f-d),ang=Math.atan2(d-f,c-a),x=(a+c)/2-4440,z=(d+f)/2+15680;
 box(x,6,z,l+2,12,3.8,0xa16b50,ang);box(x,11.9,z,l+2,.7,4.3,0xc2916c,ang);
 for(let j=0;j<l;j+=5)box(mix(a,c,j/l)-4440,12.8,mix(d,f,j/l)+15680,2.8,1.7,3,0xa77750,ang);
 if(l>55)b.tube(a-4440,0,d+15680,7.7,6.1,15,0xb67c57,12)
 }
 for(let s of [-1,1]){let x=-214+s*3,z=-22+s*16;
 b.tube(x,0,z,10,8.5,23,red,16);b.tube(x,22,z,9.6,9.6,1.5,stone,16);b.tube(x,23,z,4,4,4,red,12);dome(x,z,27,4.2)}
 b.bake(fort,materials[0]);
 let mall=district(-193,-2331);
 b=new Batch();
 for(let j=-4;j<=4;j++){
  let x=j*3.7;
  box(x,12,-6-.16*x,3.55,24,.6,j%3?0x557888:0x967256,.158);
  box(x+1.8,12,-6.4-.16*x,.13,24,.4,0x302d31,.158)
 }
 for(let y=1;y<25;y+=3)box(0,y,-6.52,34,.126,.35,0xd3bd9b,.158);
 box(0,25,-7,38,1.4,12,0x292b2e,.158);
 label(mall,27,18,-11,29,5.5,PI+.157,'EMPORIUM','#333039','#ffdf85');
 b.bake(mall,materials[0]);
 let hosp=district(282,-205);b=new Batch();
 for(let i=0;i<6;i++){
  box(0,2.45+i*4.25,0,25,4.23,68,0xd5b598,.28);
  box(-12.2,2.8+i*4.25,3.55,1,2.07,64,0x386076,.28);
 }
 label(hosp,-13.6,22,3.75,49,4,-PI/2+.28,'SHAUKAT KHANUM','#234d47','#fffef8');
 b.bake(hosp,materials[0]);
 // Direction signs at mapped destinations. Facing aligns with the sampled road.
 for(let j of [11,12,13]){
  let [n,id]=tour[j],p=N[id],e=head[id],q=N[to[e]],a=Math.atan2(q[0]-p[0],q[1]-p[1]),r=R[way[e]];
  if(r[3]&&r[4].indexOf(id)>r[4].indexOf(to[e]))a+=PI;
  let xx=p[0]+sin(a)*47,zz=p[1]+cos(a)*47,road=nearRoad(xx,zz,p[2],0,70);
  if(!road)continue;
  let signGroup=district(road.x,road.z);signGroup.position.y=road.y;signGroup.rotation.y=a;b=new Batch();
  let w=r[0]/2+1;
  for(let s of [-1,1])box(s*w,4.6,0,.34,9.2,.34,0x939e9c);
  box(0,8.2,0,2*w,.56,.5,0x838f8c);
  label(signGroup,0,8.3,-.43,13.8,3.35,PI,j===11?'↑  LAHORE RING ROAD   L-20':'↑   '+n+'   MOTORWAY','#13604c','#ffffff');
  b.bake(signGroup,materials[0])
 }
}

function initScene(){
 renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 scene=new T.Scene();scene.fog=new T.FogExp2(0xd4e3e7,.0038);camera=new T.PerspectiveCamera(64,1,.1,1200);
 sky=new T.Mesh(new T.SphereGeometry(950,40,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color()},low:{value:new T.Color()}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;uniform vec3 top,low;void main(){vec3 n=normalize(v);float h=max(n.y,0.);float d=distance(n,normalize(vec3(0.65,.36,.44)));vec3 c=mix(low,top,min(1.,pow(h,.58)*1.45));c+=vec3(1.,.75,.43)*(pow(max(0.,1.-d),7.)*.64+smoothstep(.044,.039,d)*1.8)*low.r;gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));
 scene.add(sky);hemi=new T.HemisphereLight(0xfffaff,0xd0b5a3,1.72);scene.add(hemi);
 sun=new T.DirectionalLight(0xffebc5,2.08);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:235});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.032;sun.shadow.bias=-.00022;scene.add(sun,sun.target);
 streetsMaterials();
 floor=new T.Mesh(new T.PlaneGeometry(1800,1800,48,48),new T.MeshLambertMaterial({color:0xe9e1c8,map:photo("concrete_floor_02")}));floor.material.map.repeat.set(180,180);floor.rotation.x=-PI/2;floor.receiveShadow=true;scene.add(floor);
 landmarks();extras();actors();carFinish(vehicle);lighting();resize()
}
function lighting(){
 let m=lightMode;streetLightMode(m);
 let c=[0xd2dcda,0xf7c29e,0x293957][m];scene.fog.color.set(c);scene.fog.density=eco?.0058:.0039;
 sky.material.uniforms.low.value.set(c);sky.material.uniforms.top.value.set([0x559dda,0x6b719f,0x071228][m]);
 hemi.intensity=[1.69,1.15,.71][m];hemi.color.set([0xfffaff,0xffdddb,0x9ab5f3][m]);sun.intensity=[2.24,1.87,.35][m];sun.color.set([0xffedcf,0xffab69,0x91bcff][m]);
 sun.castShadow=!eco;headlight.visible=m===2;
 $('time').textContent=['Daylight','Sunset','Night'][m];$('quality').textContent=eco?'Eco':'High'
}
function resize(){if(!renderer)return;renderer.setPixelRatio(Math.min(devicePixelRatio,eco?1:1.5));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();if(paused)drawMap()}
const jobs=[0,1,3,2,4,5,6,8,7,10,11,9,12,13,0],pay=[250,500,900,400,750,1200,1350,800,450,2200,2300,1600,1900,1750,2200];
function pos(){return driving?car:player}
function fmt(l){return l>999?(l/1000).toFixed(1)+' km':Math.ceil(l)+' m'}
let toastEnd=0,taskWait=0;
function toast(s){$('message').textContent=s;$('message').hidden=false;toastEnd=clock+3.2}
function plan(){
 let p=pos();lastPlan=clock;
 if(navTarget===-1){routeLine=[];return}
 if(navTarget===tour[0][1]&&p.x>20&&p.x<80&&p.z>-14&&p.z<15){routeLine=[navTarget];return}
 let n=nearRoad(p.x,p.z,p.y,6,175);routeLine=n?route(n.id,navTarget):[];
 if(routeLine.length>1&&hyp(N[routeLine[1]][0]-p.x,N[routeLine[1]][1]-p.z)<hyp(N[routeLine[0]][0]-p.x,N[routeLine[0]][1]-p.z))routeLine.shift();
}
function setGoal(i){[navName,navTarget]=tour[i];if(i===0)navName='UCP gate';plan()}
function startShift(){
 free=false;activeShop=-1;shopCam=0;if(task>=jobs.length)task=0;setGoal(jobs[task]);taskWait=clock+.4
}
let stepObj=new T.Object3D();
function gps(){
 let p=pos();goalMesh.visible=navTarget>=0;pathMesh.count=0;
 if(navTarget<0)return;
 let target=N[navTarget],d=hyp(target[0]-p.x,target[1]-p.z);
 goalMesh.position.set(target[0],target[2]+.23,target[1]);marker.position.y=5+sin(clock*3)*.55;marker.rotation.y=clock;
 if(clock>lastPlan+1.35&&(moving||driving||!routeLine.length))plan();
 while(routeLine.length>=2){
 let a=N[routeLine[0]],b=N[routeLine[1]],dx=b[0]-a[0],dz=b[1]-a[1];
 if(hyp(a[0]-p.x,a[1]-p.z)<4||(p.x-a[0])*dx+(p.z-a[1])*dz>dx*dx+dz*dz)routeLine.shift();else break
 }
 let prev=[p.x,p.z,p.y],total=0,count=0;
 for(let id of routeLine){
 let q=N[id],dx=q[0]-prev[0],dz=q[1]-prev[1],l=hyp(dx,dz);
 if(total<285&&l>1){
 for(let t=2;t<l&&count<100;t+=4.2){
 if(total+t<3)continue;
 stepObj.position.set(prev[0]+dx*t/l,mix(prev[2],q[2],t/l)+.233,prev[1]+dz*t/l);stepObj.rotation.set(-Math.atan2(q[2]-prev[2],l),Math.atan2(dx,dz),0,'YXZ');stepObj.updateMatrix();pathMesh.setMatrixAt(count++,stepObj.matrix)
 }}
 total+=l;prev=q
 }
 pathMesh.count=count;pathMesh.instanceMatrix.needsUpdate=true;routeDist=total||d;
 if(clock>taskWait&&d<(navTarget===tour[0][1]?8:12)&&abs(p.y-target[2])<3.8&&(!driving||abs(car.v)<8.33)){
 if(free){toast('Arrived · '+navName);navTarget=-1;routeLine=[]}
 else{
 let reward=pay[task++];cash+=reward;toast('Delivered   + Rs '+reward.toLocaleString());
 if(task===jobs.length){free=true;navTarget=-1;routeLine=[];toast('Shift complete  •  Rs '+cash.toLocaleString())}
 else{setGoal(jobs[task]);taskWait=clock+1.5}
 }}
}
function enter(){shopCam=0;
 if(driving){
 if(abs(car.v)>2.8){toast('Brake before getting out');return}
 for(let off of [-1.95,1.95,-2.8,2.8]){
 let x=car.x+cos(car.a)*off,z=car.z-sin(car.a)*off;
 if(!collision(x,z,.32,car.y)){Object.assign(player,{x,z,y:car.y,a:car.a});driving=false;car.v=0;look=0;return}
 }toast('Move away from the wall')
 }else{
 if(hyp(car.x-player.x,car.z-player.z)>7||abs(car.y-player.y)>3){toast('Move closer to your car');return}
 driving=true;carYaw=car.a;look=0;plan()
 }}
function travel(id){
 let a=N[id],e=head[id];if(!e)return;
 let b=N[to[e]],angl=Math.atan2(b[0]-a[0],b[1]-a[1]),r=R[way[e]];
 if(r[3]&&r[4].indexOf(id)>r[4].indexOf(to[e]))angl+=PI;
 Object.assign(car,{x:a[0],z:a[1],y:a[2],a:angl,v:0});
 driving=true;look=0;carYaw=car.a;stream(car,true);curRoad=nearRoad(car.x,car.z,car.y);
 for(let t of traffic)t.b=undefined;
}
function recover(){shopCam=0;activeShop=-1;
 let p=pos(),n=nearRoad(p.x,p.z,p.y,6,120)||nearRoad(p.x,p.z,null,6,1500);
 if(!n){travel(tour[0][1])}else{
 let a=n.a;if(navTarget>=0){plan();if(routeLine.length>1){let q=N[routeLine[1]];a=Math.atan2(q[0]-n.x,q[1]-n.z)}}
 else if(!n.road[3]&&cos(a-p.a)<0)a+=PI;
 Object.assign(car,{x:n.x,z:n.z,y:n.y,a,v:0});driving=true;look=0;carYaw=a
 }
 plan();toast('Car recovered')
}
function move(dt){
 if(keys.KeyA||keys.KeyD||keys.KeyW||keys.KeyS)shopCam=0;
 let p=pos(),f=(keys.KeyW?1:0)-(keys.KeyS?1:0),s=(keys.KeyA?1:0)-(keys.KeyD?1:0),v;
 let n=nearRoad(p.x,p.z,p.y,7,30);curRoad=n;
 let on=n&&n.d<n.road[0]/2+1.65;
 if(driving){
  if(f===1)car.v+=dt*(car.v<0?17:8.8);
  if(f===-1)car.v-=dt*(car.v>0?18:6.5);
  let drag=dt*((f?0:2.6)+.0027*car.v*car.v+(keys.Space?32:0)+(on?0:abs(car.v)>10?13:1.45));
  car.v=Math.sign(car.v)*Math.max(0,abs(car.v)-drag);
  car.v=clamp(car.v,-11,53);
  car.a+=dt*s*clamp(car.v/3,-1,1)*(2.12/(1+abs(car.v)*.041))*(keys.Space?1.35:1);
  v=car.v;carYaw+=ang(car.a-carYaw)*Math.min(1,dt*7.2)
 }else{
  p.a+=dt*s*2.38;v=f*(keys.ShiftLeft||keys.ShiftRight?7.3:3.9);walkTime+=dt*abs(v)*2.2
 }
 moving=abs(v)>.05;
 let x=p.x+sin(p.a)*v*dt,z=p.z+cos(p.a)*v*dt,r=driving?1.16:.31;
 if(x<-17810||x>26650||z<-23530||z>18410){if(driving)car.v=0;toast('Map edge · Turn back or open M');return}
 if(moving){
 if(!collision(x,z,r,p.y)){p.x=x;p.z=z}
 else if(!driving){if(!collision(x,p.z,r))p.x=x;else if(!collision(p.x,z,r))p.z=z}
 else{car.v*=-.17;toast('Press R to recover if stuck')}
 }
 if(on&&abs(n.y-p.y)<2.1)p.y=mix(p.y,n.y,Math.min(1,dt*17));else p.y=Math.max(0,p.y-dt*7.8);
 if(!orbit&&clock-lastDrag>1.35&&driving){look*=Math.exp(-dt*4);tilt*=Math.exp(-dt*3)}
}
function view(p,dt){
 let x=p.x,z=p.z;
 if(!playing){
 let a=clock*.12;
 camera.position.set(38+sin(a)*2.3,5.3,-6+cos(a)*1.7);
 camera.lookAt(-8,9.5,innerWidth>700?7:-3)
 }else{
 let a=(driving?carYaw:player.a)+look,dist=driving?[8.8,14.2,5.7][camMode]:[4.9,8.5,2.5][camMode],height=driving?[3.55,7,2.1][camMode]:[2.38,4.5,1.9][camMode];
 let h=height+tilt*dist,xx=x-sin(a)*dist,zz=z-cos(a)*dist;
 if(collision(xx,zz,.1,p.y+height)){
 for(let i=1;i<10;i++)if(collision(mix(x,xx,i/10),mix(z,zz,i/10),.1,p.y+h)){xx=mix(x,xx,(i-1)/10);zz=mix(z,zz,(i-1)/10);break}
 }
 camera.position.set(xx,Math.max(p.y+1.12,p.y+h),zz);
 camera.lookAt(x+sin(a)*(driving?6:2.3),p.y+(driving?1:1.32)-tilt*3,z+cos(a)*(driving?6:2.3))
 }
 floor.position.set(Math.round(x/100)*100,-.025,Math.round(z/100)*100);sky.position.copy(camera.position);skyline(p);sun.position.set(x+71,lightMode===1?34:90,z+48);sun.target.position.set(x,0,z);
 for(let h of heritage)h.visible=hyp(h.position.x-x,h.position.z-z)<750;
 campusGroup.visible=hyp(x,z)<580;monument.visible=hyp(x-3943,z+16145)<650;entrance.visible=hyp(x+200,z+2329)<600;
 vehicle.position.set(car.x,car.y+.149,car.z);vehicle.rotation.y=car.a;avatar.visible=!driving;avatar.rotation.y=player.a;
 avatar.position.set(player.x,player.y+.163+(moving?.04*abs(sin(walkTime)):0),player.z);stride(avatar,walkTime,moving?.54:0)
}
let audioCtx,engine,gain,sound=true;
function soundInit(){
 if(audioCtx){audioCtx.resume();return}
 try{audioCtx=new (window.AudioContext||window.webkitAudioContext)();engine=audioCtx.createOscillator();gain=audioCtx.createGain();engine.type='triangle';gain.gain.value=0;engine.connect(gain).connect(audioCtx.destination);engine.start()}catch(e){sound=false}
}
function horn(){
 if(!sound||!audioCtx||!driving)return;let o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;o.type='sawtooth';o.frequency.value=320;g.gain.value=.054;g.gain.exponentialRampToValueAtTime(.001,t+.29);o.connect(g).connect(audioCtx.destination);o.start();o.stop(t+.32)
}
function engineSound(){
 if(!gain)return;
 let t=audioCtx.currentTime;gain.gain.setTargetAtTime(playing&&!paused&&sound&&driving?.047:0,t,.056);
 engine.frequency.setTargetAtTime(42+abs(car.v)*2.4,t,.1)
}
function hud(){
 let p=pos(),d=hyp(car.x-p.x,car.z-p.z),n=curRoad;
 $('phase').textContent=free?'Free roam':'Delivery '+String(task+1).padStart(2,'0')+' / '+jobs.length;
 $('goal').textContent=navTarget>=0?navName+'  ·  '+fmt(routeDist):'Explore Lahore';
 $('hint').textContent=navTarget<0?'Open the map to choose a destination.':routeLine.length===0?'Off network · head toward the marker':routeDist<24&&driving?'Slow below 30 km/h to deliver.':free?'Follow the lime route.':'Follow the lime route  •  Rs '+pay[task].toLocaleString();
 $('money').textContent='Rs '+cash.toLocaleString();
 $('road').textContent=n&&n.d<17?(n.road[2]||['Motorway','Expressway','Main road','Main road','Link road','Local street','Service road','Walkway'][n.road[1]]):'Lahore';
 $('meter').innerHTML=driving?'<b>'+Math.round(abs(car.v)*3.6)+'</b> <span>KM/H</span><br><span>'+(car.v<-.05?'REVERSE':car.v>.05?'DRIVE':'IDLE')+'</span>':'<span>ON FOOT</span><br><small style="color:white">Car · '+fmt(d)+'</small>';
 $('action').hidden=shopCam>clock||(driving?abs(car.v)>1.2:d>7);
 $('action').innerHTML=driving?'<kbd>W</kbd> Drive &nbsp; <kbd>E</kbd> Exit':'<kbd>E</kbd> Enter blue car';
 $('use').textContent=driving?'Exit':'Enter';
 if(clock>toastEnd||shopCam>clock)$('message').hidden=true;
 nearestStore(p);miniMap()
}
let mapX=0,mapZ=0,scale=.13,chosen=0,custom=-1;
const map=$('map'),mini=$('mini');
function roads2d(g,x,z,rad,s,big){
 let paths=Array.from({length:8},()=>new Path2D());
 if(rad>4700){
 for(let i of major){let r=R[i];if(s<.03&&r[1]>2)continue;
 let a=paths[r[1]],p=N[r[4][0]];a.moveTo(p[0],p[1]);for(let id of r[4]){let n=N[id];a.lineTo(n[0],n[1])}}
 }else{
 around(x,z,rad+34,c=>{
 for(let i of c.land){if(Array.isArray(i)){let [t,[u,v,U,V]]=i;if(t===6)continue;g.beginPath();g.moveTo(u,v);g.lineTo(U,V);g.lineWidth=t===3?90:15;g.strokeStyle='#276477';g.stroke()}else{let [t,p]=G[i];g.beginPath();for(let j=0;j<p.length;j+=2)g.lineTo(p[j]/10,p[j+1]/10);g.fillStyle=['#2b5543','#235a77','#44484b'][t];g.fill()}}
 let a=c.roads;for(let i=0;i<a.length;i+=3){
 let path=paths[R[a[i]][1]],u=N[a[i+1]],v=N[a[i+2]];
 path.moveTo(u[0],u[1]);path.lineTo(v[0],v[1])}
 });
 if(s>.45)for(let v of active.values())for(let [x1,z1,x2,z2,p]of v.coll){if(Math.abs(x1-x)>rad||Math.abs(z1-z)>rad)continue;g.beginPath();for(let j=0;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);g.fillStyle='#465963';g.fill()}
 }
 g.lineCap='round';g.lineJoin='round';
 for(let j=7;j>=0;j--){
 g.lineWidth=Math.max([13,11,10,8,7,5,4,1][j],(big?1:2.4)*(j<=2?2:1)/s);
 g.strokeStyle=['#e2aa59','#c5b18b','#9ca89e','#829a9a','#667e82','#526974','#43585e','#648895'][j];g.stroke(paths[j])}
 if(navTarget>=0){
 let p=pos();g.beginPath();g.moveTo(p.x,p.z);for(let i of routeLine)g.lineTo(N[i][0],N[i][1]);
 g.strokeStyle='#ccff59';g.lineWidth=(big?4:9)/s;g.stroke()
 }}
function dot(g,x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill();g.strokeStyle='#0a1929';g.lineWidth=2;g.stroke()}
function arrow(g,x,y,a,size){
 g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,-size);g.lineTo(size*.79,size*.8);g.lineTo(0,size*.51);g.lineTo(-size*.79,size*.8);g.closePath();g.fillStyle='white';g.fill();g.strokeStyle='#0b1c25';g.lineWidth=3;g.stroke();g.restore()
}
function miniMap(){
 let g=mini.getContext('2d'),p=pos(),s=driving?1.25:2.25,a=p.a;
 g.fillStyle='#172b35';g.fillRect(0,0,460,460);g.save();g.translate(230,230);g.rotate(a-PI);g.scale(s,s);g.translate(-p.x,-p.z);roads2d(g,p.x,p.z,235/s,s,false);g.restore();
 function mark(x,z,c,r){let u=x-p.x,v=z-p.z,d=Math.min(s,201/(hyp(u,v)||1));dot(g,230+(-cos(a)*u+sin(a)*v)*d,230+(-sin(a)*u-cos(a)*v)*d,r,c)}
 if(!driving)mark(car.x,car.z,'#45caff',14);
 if(navTarget>=0)mark(N[navTarget][0],N[navTarget][1],'#d2ff56',14);
 arrow(g,230,230,0,24);let u=230-sin(a)*201,v=230+cos(a)*201;g.font='bold 23px Arial';g.textAlign='center';g.fillStyle='white';g.fillText('N',u,v+8)
}
function drawMap(){
 if($('mapView').hidden||!paused)return;
 let w=map.width=map.clientWidth,h=map.height=map.clientHeight,g=map.getContext('2d');if(!w||!h)return;
 let s=scale,px=x=>w/2+(x-mapX)*s,pz=z=>h/2+(z-mapZ)*s;
 g.save();g.translate(w/2,h/2);g.scale(s,s);g.translate(-mapX,-mapZ);roads2d(g,mapX,mapZ,Math.hypot(w,h)/2/s,s,true);g.restore();
 if(s>.075){
 let used=[],labels=new Set();g.font='11px Arial';g.textAlign='center';
 around(mapX,mapZ,Math.min(3800,Math.hypot(w,h)/2/s),c=>{
 for(let i=0;i<c.roads.length;i+=3){
  let r=R[c.roads[i]],p=N[c.roads[i+1]],x=px(p[0]),y=pz(p[1]);
  if(r[1]>4||!r[2]||labels.has(r[2])||x<54||x>w-54||y<25||y>h-25||used.some(q=>Math.abs(q[0]-x)<124&&Math.abs(q[1]-y)<31)||tour.some(t=>Math.abs(px(N[t[1]][0])-x)<100&&Math.abs(pz(N[t[1]][1])-y)<23))continue;
  g.fillStyle='#bcd2dc';g.lineWidth=3;g.strokeStyle='#132631';g.strokeText(r[2],x,y,135);g.fillText(r[2],x,y,135);used.push([x,y]);labels.add(r[2])
 }})}
 let points=tour.map((t,i)=>[t[0],N[t[1]],i]);if(custom>=0&&chosen===-1&&!showPlaces)points.push(['Custom pin',N[custom],-1]);
 points.sort((a,b)=>(a[2]===chosen)-(b[2]===chosen));
 g.font='bold 12px Arial';g.textAlign='left';
 for(let [n,p,i]of points){
  let x=px(p[0]),y=pz(p[1]),sel=i===chosen;
  dot(g,x,y,sel?8:5,sel?'#d1ff57':'#fff3c3');
  if(sel||s>.07||i===0||i===11||i===7||i===10){
   g.lineWidth=4;g.strokeStyle='#101e27';g.strokeText(n,x+10,y-6);g.fillStyle=sel?'#d1ff57':'#fff';g.fillText(n,x+10,y-6)}
 }
 shopLayer(g,px,pz,w,h,s);dot(g,px(car.x),pz(car.z),5,'#5db8ff');let p=pos();arrow(g,px(p.x),pz(p.z),PI-p.a,12)
}
function selectedId(){return chosen<0?custom:tour[chosen][1]}
function select(i,center=true){
 shopChoice=-1;$('shopDetails').hidden=true;
 chosen=i;let id=selectedId(),p=N[id];if(center){mapX=p[0];mapZ=p[1];scale=Math.max(.085,scale)}
 $('mapinfo').textContent=(chosen===-1?'Custom pin':tour[chosen][0])+'  ·  '+fmt(hyp(p[0]-pos().x,p[1]-pos().z))+' direct';
 Array.from($('list').children).forEach((b,j)=>b.classList.toggle('active',j===i));drawMap()
}
function openPanel(tab){
 shopCam=0;
 paused=true;$('panel').hidden=false;for(let k in keys)keys[k]=false;
 $('mapView').hidden=tab!==0;$('help').hidden=tab!==1;$('credits').hidden=tab!==2;
 ['mTab','hTab','cTab'].forEach((k,i)=>$(k).classList.toggle('sel',tab===i));
 $('close').textContent=playing?'Resume ✕':'Back ✕';$('mTab').hidden=!playing;
 engineSound();
 if(tab===0){
 showPlaces=false;$('directory').checked=false;$('search').value='';$('category').value=-1;$('category').hidden=true;$('total').textContent='14 destinations';let p=pos();mapX=p.x;mapZ=p.z;scale=.23;
 $('list').replaceChildren();tour.forEach(([name,id],i)=>{let b=document.createElement('button');b.innerHTML=name+'<small>'+fmt(hyp(p.x-N[id][0],p.z-N[id][1]))+'</small>';b.onclick=()=>select(i);$('list').append(b)});
 let idx=tour.findIndex(t=>t[1]===navTarget);select(idx<0&&custom<0?0:idx,false)
 }}
function closePanel(){paused=false;$('panel').hidden=true}
function navigate(jump){
 if(chosen===-2){goShop(jump);return}activeShop=-1;shopCam=0;
 let id=selectedId();if(id<0)return;
 free=true;navTarget=id;navName=chosen<0?'Map pin':tour[chosen][0];
 if(jump){travel(id);navTarget=-1;routeLine=[];toast('Free roam  •  '+navName)}
 else{plan();if(!routeLine.length)toast('No connected route · direct marker only')}
 closePanel()
}
function play(freeMode=false){
 shopCam=0;activeShop=pickedShop=-1;
 lastHud=-1;
 soundInit();playing=true;driving=false;look=tilt=0;cash=task=0;clock=0;
 Object.assign(player,startPoint);Object.assign(car,{x:27,z:-8,y:0,a:1.25,v:0});
 $('start').hidden=true;$('hud').hidden=false;closePanel();$('message').hidden=true;stream(player,true);
 if(freeMode){free=true;routeLine=[];navTarget=-1}else startShift()
}
function toggleTime(){lightMode=(lightMode+1)%3;lighting()}
function changeCamera(){camMode=(camMode+1)%3;toast(['Chase view','High view','Close view'][camMode])}
function bind(){
 directoryBind();
 $('play').onclick=()=>play();$('free').onclick=()=>play(true);
 $('menu').onclick=$('how').onclick=$('hTab').onclick=()=>openPanel(1);
 $('atlas').onclick=$('mini').onclick=$('mTab').onclick=()=>openPanel(0);
 $('about').onclick=$('cTab').onclick=()=>openPanel(2);
 $('close').onclick=closePanel;$('gps').onclick=()=>navigate(false);$('jump').onclick=()=>navigate(true);
 $('work').onclick=()=>{startShift();closePanel()};$('use').onclick=enter;
 $('resetCar').onclick=()=>{if(playing)recover();closePanel()};
 $('cam').onclick=()=>{changeCamera();closePanel()};$('time').onclick=toggleTime;
 $('quality').onclick=()=>{eco=!eco;lighting();resize()};$('home').onclick=()=>play();
 $('audio').textContent='Sound on';$('audio').onclick=()=>{sound=!sound;$('audio').textContent=sound?'Sound on':'Sound off'};
 $('notices').textContent=notes+extraLicense+sourceNotice;
 $('export').onclick=async()=>{for(let [s,n]of [[packedCity,'city.json'],[packedBlocks,'blocks.bin'],[packedShops,'shops.json']]){
 let a=document.createElement('a');a.href=URL.createObjectURL(await(await unpack(s)).blob());a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}};
 function zoom(f){scale=clamp(scale*f,.009,3);drawMap()}
 $('plus').onclick=()=>zoom(1.8);$('minus').onclick=()=>zoom(1/1.8);
 $('center').onclick=()=>{mapX=pos().x;mapZ=pos().z;scale=.25;drawMap()};
 map.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.8:1.25)};
 let drag=null;
 map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,mapX,mapZ]};
 map.onpointermove=e=>{if(drag){mapX=drag[2]-(e.clientX-drag[0])/scale;mapZ=drag[3]-(e.clientY-drag[1])/scale;drawMap()}};
 map.onpointerup=e=>{
 if(!drag)return;let d=hyp(e.clientX-drag[0],e.clientY-drag[1]);drag=null;if(d>5)return;
 let x=mapX+(e.offsetX-map.width/2)/scale,z=mapZ+(e.offsetY-map.height/2)/scale;
 if(shopAt(x,z))return;let i=tour.findIndex(t=>hyp(N[t[1]][0]-x,N[t[1]][1]-z)*scale<12);if(i>=0){select(i,false);return}
 let n=nearRoad(x,z,null,6,500);if(n){custom=n.id;select(-1,false)}else $('mapinfo').textContent='No road nearby. Try a point closer to the city.'
 };
 map.onpointercancel=()=>drag=null;
 let viewDrag;
 $('world').onpointerdown=e=>{if(!playing)return;orbit=true;viewDrag=[e.clientX,e.clientY,look,tilt,player.a];$('world').setPointerCapture(e.pointerId)};
 $('world').onpointermove=e=>{if(!orbit)return;let v=(e.clientX-viewDrag[0])*.007;if(driving)look=viewDrag[2]-v;else player.a=viewDrag[4]-v;tilt=clamp(viewDrag[3]+(e.clientY-viewDrag[1])*.003,-.27,.8)};
 $('world').onpointerup=$('world').onpointercancel=()=>{orbit=false;lastDrag=clock};
 for(let b of document.querySelectorAll('[data-code]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.code]=true};b.onpointerup=b.onpointercancel=()=>keys[b.dataset.code]=false}
 let codes={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'};
 window.onkeydown=e=>{
 if(e.target.id==='search'||e.target.id==='category'){if(e.code==='Escape'){e.target.blur();closePanel()}return}
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 let k=codes[e.code]||e.code;
 if(['Space','KeyW','KeyA','KeyS','KeyD'].includes(k))e.preventDefault();if(e.repeat)return;
 if(k==='Escape'){if(paused)closePanel();else if(playing)openPanel(1);return}
 if(k==='KeyM'&&playing){if(paused)closePanel();else openPanel(0);return}
 if(paused)return;if(!playing){if(k==='Enter')play();return}
 keys[k]=true;if(k==='KeyE')enter();if(k==='KeyR')recover();if(k==='KeyC')changeCamera();if(k==='KeyT')toggleTime();if(k==='KeyH')horn()
 };
 window.onkeyup=e=>keys[codes[e.code]||e.code]=false;
 window.onblur=()=>{for(let k in keys)keys[k]=false;orbit=false;if(playing&&!paused)openPanel(1)};
 window.onresize=resize
}
let last=0,lastHud=-1;
function loop(ms){
 let dt=Math.min(.075,(ms-last)/1000);last=ms;
 if(!paused){
 clock+=dt;
 if(playing){
  for(let j=0;j<3;j++)move(dt/3);gps();if(clock-lastHud>.091){hud();engineSound();lastHud=clock}
 }
 let p=pos();stream(p);view(p,dt);ambient(p,dt);
 renderer.render(scene,camera)
 }
 requestAnimationFrame(loop)
}
(async()=>{try{
 await Promise.all([indexCity(),loadDistrict()]);$('status').textContent='Building UCP and Johar Town…';await sleep();
 initScene();bind();$('status').textContent='Preparing shop signs and street textures…';await sleep();stream(player,true);view(player,0);renderer.render(scene,camera);
 $('load').hidden=true;$('start').hidden=false;requestAnimationFrame(loop)
}catch(e){console.error(e);$('status').textContent='Open the full game in a current Chrome or Safari browser with WebGL enabled. '+e.message}})();
