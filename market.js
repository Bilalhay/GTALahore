// Frontages are aligned to building edges; exact source pins stay on the map.
function identity(name,k,i){
 let pairs=[['#6e2234','#ffdab0'],['#25443a','#ffedcc'],['#14635a','#fff2cc'],['#126f6b','#fcffdd'],['#60296c','#ffefe4'],['#007d70','#f9ea57'],['#2a3851','#fbc553'],['#653755','#ffe9e7'],['#302f38','#f8dfb0'],['#0b5575','#fffefe'],['#744931','#fff7d2'],['#3f444d','#f4dfac'],['#21252b','#d1f545'],['#614f46','#fff9e8']];
 let custom=[
 [/jalal\s*sons/i,'#242731','#ff3d41','Jalal Sons',1],
 [/broadway pizza/i,'#161519','#ffde27','BROADWAY PIZZA',2],
 [/gourmet restaurant|gourmet family/i,'#e95e31','#ffffff','Gourmet',3],
 [/^layers\b/i,'#242426','#dbb67c','FROM LAYERS',4],
 [/al[ -]?fatah\b/i,'#50505a','#f0cb77','AL-FATAH',5],
 [/^kfc\b/i,'#b81724','#fffbf1','KFC',6],
 [/^mcdonald/i,'#492e26','#f9c33e',"McDonald’s",0],
 [/meezan bank/i,'#5f2873','#fffcd2','Meezan Bank',0],
 [/^bank of punjab/i,'#f57828','#fcf8ef','Bank of Punjab',0],
 [/^hbl\b|habib bank limited/i,'#008879','#fffbe2','HBL',0],
 [/^yasir broast/i,'#ed5827','#ffffff','YASIR BROAST',0],
 [/^cakes & bakes/i,'#7d2044','#ffebb4','Cakes & Bakes',0],
 [/^pso\b|pakistan state oil/i,'#1165a6','#c0df63','PSO',0],
 [/^shell\b/i,'#ffda28','#cf2524','Shell',0]];
 for(let [re,bg,fg,title,v]of custom)if(re.test(name))return [bg,fg,title,v];
 let [bg,fg]=pairs[k];if(i%6===0)bg='#19324b';if(i%7===0)bg='#353335';
 return [bg,fg,name.slice(0,46),0]
}
function shopFace(g,s,idx){
 let [bg,fg,title,kind]=identity(s[0],s[3],idx),k=s[3];
 let rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 rect('#182127',0,0,512,256);
 let light=g.createLinearGradient(0,63,0,250);
 light.addColorStop(0,'#76583e');light.addColorStop(.19,'#fde7b2');light.addColorStop(.28,'#c1824b');light.addColorStop(.87,'#565252');light.addColorStop(1,'#2f3031');
 if(k===3||k===4||k===9||k===11)light='#bbc9cd';
 rect(light,10,68,492,188);
 for(let x=10;x<500;x+=36)rect('#fff5c8',x,88,22,4);
 for(let x=18;x<=355;x+=330){
  if(k===8||k===7){
   for(let i=0;i<3;i++){let u=x+i*46;rect('#353538',u+15,130,3,95);rect(['#794847','#cfb598','#425a74'][i],u,142,31,67);rect('#cdaa8b',u+8,124,16,19)}
  }else if(k===0||k===1){
   rect('#322823',x,117,141,36);
   for(let i=0;i<4;i++){rect('#f9bd62',x+6+i*34,121,24,10);rect('#ffe7aa',x+6+i*34,137,21,3);rect('#fff1da',x+6+i*34,144,16,2)}
   rect('#4f2c24',x,201,139,39);rect('#e7cf9c',x,197,139,7);
   for(let i=0;i<8;i++)rect(i%2?'#a68a58':'#f1c79c',x+9+i*16,177+rnd()*9,10,17);
  }else{
   rect('#413830',x,119,141,116);
   for(let j=0;j<5;j++){for(let i=0;i<14;i++){let h=rnd()*7+10;rect(['#c16845','#ffdeb2','#d7a645','#436083','#7ca494','#e5b29c'][Math.floor(rnd()*6)],x+4+i*9.55,140+21*j-h,8,h)}
    rect('#cbba9b',x,140+j*21,140,3)}
  }
 }
 rect('#15384e50',8,105,496,148);rect('#243644bd',182,104,146,146);
 for(let x of [8,93,179,253,328,415,498])rect('#262d33',x,77,6,179);
 for(let x of [238,267])rect('#dfd8cb',x,163,3,38);
 rect('#24282b',0,103,512,6);
 for(let x of [6,188,341]){g.fillStyle='#cfeeff24';g.beginPath();g.moveTo(x,105);g.lineTo(x+95,105);g.lineTo(x,207);g.fill()}
 rect(bg,0,0,512,66);rect(fg,0,62,512,3);
 if(kind===6){for(let i=0;i<3;i++)rect('#fff5dc',18+i*24,0,12,60)}
 g.font=(kind===1?'italic 900 ':kind===4?'bold ':'900 ')+(kind===4?'34px Georgia':'42px Arial');
 g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;g.shadowColor='#0009';g.shadowOffsetY=3;g.shadowBlur=5;
 let short=title.length<21,parts=[title];
 if(!short){let sp=title.indexOf(' ',Math.floor(title.length*.4));if(sp>0&&sp<title.length-2){parts=[title.slice(0,sp),title.slice(sp+1)];g.font='bold 23px Arial'}}
 parts.forEach((t,i)=>g.fillText(t,256,parts.length===2?18+25*i:33,476));
 g.shadowColor='transparent';
}
function frontages(group,b,indices,coll){
 if(!indices?.length)return;
 for(let base=0;base<indices.length;base+=32){
 let slice=indices.slice(base,base+32),dim=slice.length<=4?2:4,rows=Math.ceil(slice.length/dim),atlas=new Batch();
 let tex=canvasTex(dim*512,rows*256,(g)=>slice.forEach((id,j)=>{
  g.save();g.translate(j%dim*512,Math.floor(j/dim)*256);g.beginPath();g.rect(0,0,512,256);g.clip();shopFace(g,places[id],id);g.restore()
 }),false);
 let m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});m.userData.owned=true;
 slice.forEach((id,j)=>{
 let s=places[id],[mode,x,z,a,w]=s.slice(10),u=sin(a),v=cos(a);
 let [bg,fg,name,design]=identity(s[0],s[3],id),acc=parseInt(bg.slice(1),16),alt=parseInt(fg.slice(1),16);
 let pt=(r,h,d)=>[x+v*r+u*d,h,z-u*r+v*d];
 let block=(r,h,d,W,H,D,col,lit=false)=>b[lit?9:0].box(...pt(r,h,d),W,H,D,col,a);
 if(mode===2){
  block(0,2.16,-1.77,w,4.27,3.74,0xb8a991);
  let poly=[[-1,-3.55],[1,-3.55],[1,-.16],[-1,-.16]].flatMap(([r,d])=>{let p=pt(r*(w/2-.15),0,d);return [p[0],p[2]]});
  coll.push([Math.min(...poly.filter((_,i)=>!(i%2))),Math.min(...poly.filter((_,i)=>i%2)),Math.max(...poly.filter((_,i)=>!(i%2))),Math.max(...poly.filter((_,i)=>i%2)),poly,4.4])
 }
 let L=w*.49,side=design===3||design===5?0xe4e2dc:design===1?0x343338:0x474442;
 block(0,.18,.61,w,.265,1.49,0xc7bca7);
 let apron=Math.min(6.1,Math.max(1,hyp(x-s[7],z-s[8])-5.6));
 b[6].quad(pt(-w*.52,.065,0),pt(w*.52,.065,0),pt(w*.52,.065,apron),pt(-w*.52,.065,apron),0xd9dbdd,w/4,apron/4);block(0,.09,1.42,w+.1,.15,.43,0x958d80);
 block(0,3.8,.14,w+.08,1.12,.48,acc);
 for(let t of [-1,1])block(t*(w/2-.09),1.79,.21,.22,3.18,.32,side);
 block(0,3.21,.72,w+.25,.16,1.26,design===2?0x1e1f26:side);
 block(0,3.116,1.23,w-.12,.035,.065,0xffefc2,true);
 if(design){
  let H=design===3?11:8;
  block(0,4.38+H/2-2.2,-.24,w,H-4,.87,side);
  block(0,5.98,.245,w-.8,2.6,.13,design===5?0xaaa99f:0x334952);
  for(let k=-2;k<=2;k++)block(w*k/5.7,5.98,.34,.065,2.6,.12,side);
  block(0,7.51,.28,w+.3,.31,.91,design===6?0xd6ae70:side);
  if(design===3){block(0,10.6,.45,w,.83,.32,acc);block(0,9,.26,w-1,1.5,.16,0x505c61)}
  if(design===6)block(-w*.37,6,.41,1.43,4.2,.39,acc);
  for(let k of [-1,1]){let [a1,y1,z1]=pt(k*w*.36,.28,1.18);b[0].tube(a1,y1,z1,.25,.34,.57,0x493931);b[0].tube(a1,.84,z1,.41,.2,.95,0x517239)}
 }else if(id%3===1){
  for(let k=0;k<12;k++)block(-w/2+(k+.5)*w/12,2.99,1.3,w/12,.32,.065,k%2?acc:0xe1d5b8)
 }
 if(s[3]===5){for(let q of [-1,1])block(q*w*.4,2.21,2.7,.3,4.42,.32,0xd6d8d5);block(0,4.46,1.78,w+.5,.42,3.62,acc)}
 let p=pt(-L,.31,.42),q=pt(L,.31,.42),r=pt(L,4.31,.42),t=pt(-L,4.31,.42);
 let x0=(j%dim+.003)/dim,x1=(j%dim+.997)/dim,y1=1-(Math.floor(j/dim)+.007)/rows,y0=1-(Math.floor(j/dim)+.993)/rows;
 atlas.tri(p,q,r,0xffffff,[x0,y0,x1,y0,x1,y1]);atlas.tri(p,r,t,0xffffff,[x0,y0,x1,y1,x0,y1]);
 });
 atlas.bake(group,m,false);
 }}
let paged=[],searchRows=[],showPlaces=false,anchorShop=null;
function escText(v){let el=document.createElement('span');el.textContent=v;return el.innerHTML}
function showDirectory(){
 let val=$('search').value.toLowerCase().trim().replace(/[^a-z0-9\u0600-\u06ff ]/g,'').split(/\s+/),p=pos(),filter=Number($('category').value);
 showPlaces=$('directory').checked||val[0]!==''||filter!==-1;
 $('category').hidden=!showPlaces;
 $('list').replaceChildren();$('shopDetails').hidden=true;
 if(!showPlaces){
 $('total').textContent='14 destinations';
 tour.forEach(([name,id],i)=>{let b=document.createElement('button');b.innerHTML=name+'<small>'+fmt(hyp(p.x-N[id][0],p.z-N[id][1]))+'</small>';b.onclick=()=>select(i);$('list').append(b)});
 select(0,false);return
 }
 let match=[];
 for(let i=0;i<places.length;i++){
 let s=places[i];if(filter!==-1&&s[3]!==filter)continue;
 let info=(s[0]+' '+s[6]+' '+categories[s[3]]).toLowerCase().replace(/[^a-z0-9\u0600-\u06ff ]/g,'');
 if(!val.every(v=>info.includes(v)))continue;
 let d=hyp(p.x-s[1],p.z-s[2]),rank=d+(s[10]?0:110)+(s[9]<.5?240:0);
 match.push([rank,i,d])
 }
 match.sort((a,b)=>a[0]-b[0]);searchRows=match.map(q=>q[1]);
 $('total').textContent=match.length.toLocaleString()+' listings'+(match.length>45?' · scroll for more':'');
 paged=match;appendResults(0);
 $('list').scrollTop=0;shopChoice=-1;chosen=-2;
 if(match.length)choosePlace(match[0][1],!!val[0]);
 else{$('mapinfo').textContent='No results. Try another name or category.';drawMap()}
}
function appendResults(offset){
 for(let [,id,d] of paged.slice(offset,offset+45)){
 let s=places[id],b=document.createElement('button');b.dataset.place=id;
 b.innerHTML='<span>'+escText(s[0])+'<small>'+escText(categories[s[3]])+(s[10]?' · 3D':' · Pin')+'</small></span><small>'+fmt(d)+'</small>';b.onclick=()=>choosePlace(id,true);$('list').appendChild(b)
 }
}
function choosePlace(i,recenter){
 let s=places[i];if(!s)return;
 shopChoice=i;chosen=-2;custom=s[5];let p=pos();
 if(recenter){mapX=s[1];mapZ=s[2];scale=Math.max(scale,1.35)}
 $('shopDetails').hidden=false;
 $('shopName').textContent=s[0];
 $('shopInfo').textContent=categories[s[3]]+' · '+(s[4]?'Overture':'OpenStreetMap')+(s[10]?' · Illustrated front':' · Pin only');
 $('mapinfo').textContent=(s[6]?'Near '+s[6]+'  ·  ':'')+(31.4469-s[2]/110880).toFixed(5)+' N  '+(74.268+s[1]/95050).toFixed(5)+' E';
 let a=N[s[5]],walk=hyp(s[1]-a[0],s[2]-a[1]);if(walk>65)$('shopInfo').textContent+=' · Road stop '+fmt(walk)+' away';
 for(let b of $('list').children)b.classList.toggle('active',Number(b.dataset.place)===i);
 drawMap();
}
function shopLayer(g,px,pz,w,h,s){
 if(!showPlaces||$('panel').hidden)return;
 let used=[],maxlabels=0;
 for(let k of searchRows){
  let r=places[k],x=px(r[1]),y=pz(r[2]);if(x<-4||x>w+4||y<-4||y>h+4)continue;
  let sel=k===shopChoice;
  if(!sel&&s<.06&&maxlabels>120)continue;
  g.fillStyle=sel?'#ceff50':r[10]?'#ffac70':'#80cadd';g.beginPath();g.arc(x,y,sel?7:s>.5?4:2.6,0,2*PI);g.fill();
  maxlabels++;
  if((s>.72||sel)&&used.length<18&&!used.some(([a,b])=>Math.abs(a-x)<120&&Math.abs(b-y)<25)){
   g.textAlign='left';g.font=(sel?'bold ':'')+'12px Arial';g.lineWidth=3;g.strokeStyle='#0e202a';
   g.strokeText(r[0],x+7,y-5,154);g.fillText(r[0],x+7,y-5,154);used.push([x,y])
  }
 }
}
function shopAt(x,z){
 if(!showPlaces)return false;
 let nearest=12,id=-1;for(let j of searchRows){let r=places[j],d=hyp(x-r[1],z-r[2])*scale;if(d<nearest){nearest=d;id=j}}
 if(id>=0){choosePlace(id,false);return true}return false
}
function goShop(jump){
 if(shopChoice<0){$('mapinfo').textContent='Choose a listing or a point on the map first.';return}
 let s=places[shopChoice];free=true;activeShop=pickedShop=shopChoice;navName=s[0];navTarget=s[5];shopCam=0;
 if(jump){
  travel(s[5]);let road=nearRoad(s[7],s[8],car.y,6,32);
  if(road&&hyp(car.x-s[7],car.z-s[8])<60&&!collision(s[7],s[8],1.1,road.y))Object.assign(car,{x:s[7],z:s[8],y:road.y,a:road.a});
  carYaw=car.a;navTarget=-1;routeLine=[];
  toast(s[0]);if(s[10]&&hyp(s[11]-car.x,s[12]-car.z)<155){moving=false;shopCam=clock+6.5;}
 }else{plan();if(!routeLine.length)toast('No connected route · try fast travel')}
 closePanel()
}
function directoryBind(){
 $('list').onscroll=()=>{let l=$('list');if(showPlaces&&l.children.length<paged.length&&l.scrollTop+l.clientHeight>l.scrollHeight-70)appendResults(l.children.length)};
 $('directory').onchange=()=>{if(!$('directory').checked){$('search').value='';$('category').value=-1}showDirectory()};
 $('search').oninput=()=>{$('directory').checked=true;showDirectory()};
 $('category').onchange=showDirectory;
 categories.forEach((name,k)=>$('category').add(new Option(name,k)));
 $('shopsButton').onclick=()=>{openPanel(0);$('directory').checked=true;showDirectory();$('search').focus()};
 $('focusShop').onclick=()=>{if(shopChoice>=0)choosePlace(shopChoice,true)};
 $('spot').onclick=()=>{if(pickedShop>=0)shopCam=shopCam>clock?0:clock+6};
}
function nearestStore(p){
 let min=39,best=-1;
 around(p.x,p.z,65,t=>{for(let i of t.places||[]){
  let r=places[i],d=hyp(p.x-r[1],p.z-r[2]);if(d<min&&r[10]){best=i;min=d}
 }});
 if(shopCam<=clock){
  if(activeShop!==-1&&places[activeShop][10]&&hyp(p.x-places[activeShop][1],p.z-places[activeShop][2])<52)best=activeShop;
  pickedShop=best
 }
 $('spot').hidden=pickedShop<0||abs(car.v)>2.3&&driving;
 if(!$('spot').hidden)$('spot').textContent=shopCam>clock?'Back to player  ×':'View  •  '+places[pickedShop][0]
}
