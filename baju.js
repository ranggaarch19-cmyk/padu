// Baju di gantungan: bentuk per jenis, diisi kain asli dari foto, dikasih lipatan dan bayangan. Baju.img(item) -> tag <img>.
window.Baju=(()=>{
const hex=(c,d)=>/^#[0-9a-f]{6}$/i.test(c)?c:d,E=2,simpan=new Map,antre=[];let jalan=false;
const HOOK='<path d="M100 40V28Q112 22 106 14Q98 8 92 17" fill="none" stroke="#5f6c67" stroke-width="3.5"/>',CLIP='<path d="M100 32V26Q112 21 106 13Q98 7 92 16" fill="none" stroke="#5f6c67" stroke-width="3.5"/><path d="M56 32H144" stroke="#5f6c67" stroke-width="5"/>';
const kosong=up=>`<svg viewBox="0 0 200 ${up?220:250}" preserveAspectRatio="xMidYMin meet" aria-hidden="true">${up?HOOK+'<path d="M50 56L100 36L150 56H50" fill="none" stroke="#a9713f" stroke-width="6" stroke-linejoin="round"/>':CLIP}</svg>`;
const SATU={atas:'',bawah:''};
function bentukAtas(g){
 const w={slim:-5,regular:0,loose:8}[g.fit]||0,l=56-w,r=200-l,pjk=g.len==='panjang',luar=['jaket','denimjk','blazer'].includes(g.kind),b=luar?200:207;
 const leher='M75 41Q100 60 125 41';
 const badan=`${leher}Q142 46 154 54L${r-1} 104Q${r-4} 150 ${r+1} ${b}Q128 ${b+5} 100 ${b+3}Q72 ${b+5} ${l-1} ${b}Q${l+4} 150 ${l+1} 104L46 54Q58 46 75 41Z`;
 if(g.kind==='tanktop')return{badan:`M78 40L84 41Q86 74 100 75Q114 74 116 41L122 40Q124 78 ${r-1} 100Q${r-4} 150 ${r+1} ${b}Q128 ${b+5} 100 ${b+3}Q72 ${b+5} ${l-1} ${b}Q${l+4} 150 ${l+1} 100Q76 78 78 40Z`,lengan:[],l,r,b,pjk,w};
 const ln=(m)=>{const X=v=>m?200-v:v;return pjk?`M${X(47)} 53Q${X(37)} 60 ${X(33-w)} 82L${X(17-w)} 170Q${X(16-w)} 177 ${X(22-w)} 179L${X(36-w)} 183Q${X(42-w)} 183 ${X(43-w)} 177L${X(l+3)} 108L${X(66)} 60Z`:`M${X(47)} 53Q${X(36)} 58 ${X(29-w)} 72L${X(12-w)} 101Q${X(10-w)} 105 ${X(15-w)} 108L${X(36-w)} 120Q${X(40-w)} 121 ${X(43-w)} 117L${X(l+2)} 100L${X(66)} 60Z`};
 return{badan,lengan:[ln(0),ln(1)],l,r,b,pjk,w}}
function bentukBawah(g){const w={slim:-6,regular:0,loose:8}[g.fit]||0;
 if(g.len==='rok'||g.kind==='rok')return{badan:`M62 31Q100 35 138 31Q148 90 ${164+w} 180Q134 192 100 190Q66 192 ${36-w} 180Q52 90 62 31Z`,rok:1,b:186};
 const e=g.len==='pendek'?142:243,t=(e-30)/213,o=(a,b)=>a+(b-a)*t,L=o(56,43-w),R=200-L,i=e===142?93:89+w/3;
 return{badan:`M57 31Q100 35 143 31Q148 62 ${148+w/2} 92Q${R} ${e*.72} ${R} ${e}Q${(R+200-i)/2} ${e+4} ${200-i} ${e}Q${198-i} 150 100 98Q${i+2} 150 ${i} ${e}Q${(L+i)/2} ${e+4} ${L} ${e}Q${L} ${e*.72} ${52-w/2} 92Q52 62 57 31Z`,b:e,L,R,i}}
// Bidang kain: isi, lipatan buram, lalu gelap di pinggir supaya kelihatan menggembung
function bidang(x,d,g,im,lipatan,geser){
 const p=new Path2D(d),{mk,isi}=Kain;x.save();x.clip(p);
 const c=mk(200*E,250*E);isi(c.getContext('2d'),g,c.width,c.height,88*E,im);x.save();if(geser)x.transform(1,geser,0,1,0,0);x.drawImage(c,0,-40,200,330);x.restore();
 const f=mk(34,43),y=f.getContext('2d');y.scale(.17,.17);y.lineCap='round';for(const[a,b,e,h,u,v,k=1]of lipatan)for(const[o,col]of[[0,`rgba(0,0,0,${.24*k})`],[7,`rgba(255,255,255,${.08*k})`]]){y.strokeStyle=col;y.lineWidth=8;y.beginPath();y.moveTo(a,b+o);y.quadraticCurveTo(u,v+o,e,h+o);y.stroke()}
 x.imageSmoothingQuality='high';{const h=mk(100,126),q=h.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(f,0,0,100,126);x.drawImage(h,0,0,200,252)}
 x.shadowColor='rgba(0,0,0,.75)';x.shadowBlur=20*E;x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=3;x.stroke(p);x.shadowBlur=7*E;x.stroke(p);
 x.shadowColor='transparent';const s=x.createLinearGradient(0,30,200,230);s.addColorStop(0,'rgba(255,255,255,.16)');s.addColorStop(.45,'rgba(255,255,255,.03)');s.addColorStop(1,'rgba(0,0,0,.14)');x.fillStyle=s;x.fillRect(0,0,200,260);x.restore()}
const garis=(x,d,c,w=1.2,dash)=>{x.save();x.strokeStyle=c;x.lineWidth=w;x.lineCap='round';x.lineJoin='round';if(dash)x.setLineDash(dash);x.stroke(new Path2D(d));x.restore()},isiP=(x,d,c)=>{x.fillStyle=c;x.fill(new Path2D(d))},titik=(x,a,b,r,c)=>{x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,7);x.fill();x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=.6;x.stroke()};
function kerah(x,g,im,b){
 const c=hex(g.color,'#888888'),gelap=[1,3,5].reduce((s,i)=>s+parseInt(c.slice(i,i+2),16),0)<230,jh=gelap?'rgba(255,255,255,.3)':'rgba(0,0,0,.35)',k=g.kind;
 const zip=y=>{garis(x,`M100 54V${y}`,'rgba(0,0,0,.45)',6);garis(x,`M100 54V${y}`,'#a3a8ad',3,[1.6,1.4]);x.fillStyle='#d5d8db';x.fillRect(98,y-9,4,9)};
 if(k==='jaket'){zip(b.b+2);for(const m of[0,1])garis(x,m?'M150 150L138 176':'M50 150L62 176','rgba(0,0,0,.4)',2.4)}
 if(k==='halfzip')zip(112);
 if(k==='denimjk'){const j='#d9a354';garis(x,`M93 60V${b.b+2}M107 60V${b.b+2}`,j,1,[3,1.8]);garis(x,`M${b.l+3} 88H93M107 88H${b.r-3}`,j,1.1,[3,1.8]);for(const m of[0,1]){const X=v=>m?200-v:v;garis(x,`M${X(66)} 90L${X(76)} ${b.b-14}M${X(88)} 90L${X(84)} ${b.b-14}`,j,1,[3,1.8]);isiP(x,`M${X(65)} 90H${X(89)}V103L${X(77)} 109L${X(65)} 103Z`,'rgba(0,0,0,.2)');garis(x,`M${X(65)} 90H${X(89)}V103L${X(77)} 109L${X(65)} 103Z`,j,1);titik(x,X(77),104,1.9,'#cfa768')}garis(x,`M${b.l+1} ${b.b-13}H${b.r-1}`,j,1,[3,1.8]);for(let y=70;y<b.b;y+=23)titik(x,100,y,2.6,'#cfa768')}
 if(k==='kemeja'){garis(x,`M94 60V${b.b+3}M106 60V${b.b+3}`,jh,.8);for(let y=74;y<b.b;y+=24)titik(x,100,y,2,gelap?'#d8d8d8':'#fff');garis(x,'M116 88H138V112H116ZM116 93H138',jh,.9)}
 if(k==='polo'){isiP(x,'M94 58H106V98H94Z','rgba(0,0,0,.1)');garis(x,'M94 58V98H106V58',jh,.8);titik(x,100,72,1.8,'#f4f4f4');titik(x,100,86,1.8,'#f4f4f4')}
 if(k==='tanktop')return garis(x,'M84 41Q86 74 100 75Q114 74 116 41','rgba(0,0,0,.3)',1.4);
 // Bagian dalam leher
 isiP(x,'M75 41Q100 30 125 41Q100 60 75 41Z','rgba(0,0,0,.55)');
 if(['polo','kemeja','denimjk'].includes(k))for(const m of[0,1]){const X=v=>m?200-v:v,d=`M${X(76)} 40Q${X(82)} 34 ${X(90)} 35Q${X(86)} 46 ${X(100)} 58L${X(88)} 75Q${X(74)} 62 ${X(72)} 46Z`;x.save();x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=5*E;x.shadowOffsetY=2*E;isiP(x,d,c);x.restore();bidang(x,d,g,g.pat==='logo'||g.pat==='garis'?null:im,[]);garis(x,d,jh,.8)}
 else if(k==='hoodie'){garis(x,'M62 150H138L152 176V198H48V176Z','rgba(0,0,0,.35)',1.2);const d='M68 47Q66 14 100 13Q134 14 132 47Q118 64 100 66Q82 64 68 47Z';bidang(x,d,g,im,[[74,30,90,56,76,48],[126,30,110,56,124,48]]);isiP(x,'M80 43Q82 22 100 21Q118 22 120 43Q112 55 100 56Q88 55 80 43Z','rgba(0,0,0,.5)');for(const X of[90,110])garis(x,`M${X} 60Q${X+(X<100?-3:3)} 80 ${X} 94`,'#efeee8',2.2)}
 else if(k==='blazer'||k==='cardigan'){const y=k==='blazer'?118:104;isiP(x,`M80 40Q100 34 120 40L101 ${y}H99Z`,k==='blazer'?'#ecebe6':'rgba(0,0,0,.55)');garis(x,`M100 ${y}V${b.b+3}`,'rgba(0,0,0,.45)',1.3);
  if(k==='blazer'){for(const m of[0,1]){const X=v=>m?200-v:v;bidang(x,`M${X(75)} 41L${X(82)} 36L${X(100)} ${y}L${X(74)} 84L${X(80)} 78L${X(67)} 72Z`,{...g,kain:''},im,[]);garis(x,`M${X(75)} 41L${X(67)} 72L${X(80)} 78L${X(74)} 84L${X(100)} ${y}`,'rgba(0,0,0,.45)',1);garis(x,`M${X(62)} 158H${X(84)}`,'rgba(0,0,0,.45)',2)}for(const v of[126,146])titik(x,103,v,2.4,'#2a2a2a')}
  else{for(const m of[0,1]){const X=v=>m?200-v:v;garis(x,`M${X(78)} 41L${X(98)} ${y}V${b.b+2}`,hex(g.color,'#888888'),6);garis(x,`M${X(78)} 41L${X(98)} ${y}V${b.b+2}`,'rgba(0,0,0,.2)',6,[1,1.6])}for(let v=y+8;v<b.b;v+=20)titik(x,100,v,2.4,'#e8e2d4')}}
 else if(k==='jaket'||k==='halfzip'){const d='M75 42Q80 27 92 28Q100 34 108 28Q120 27 125 42Q112 56 100 59Q88 56 75 42Z';bidang(x,d,g,im,[]);garis(x,'M100 36V58','rgba(0,0,0,.5)',4);garis(x,'M100 36V58','#a3a8ad',2,[1.6,1.4])}
 else{garis(x,'M75 41Q100 60 125 41',hex(g.neck,c),k==='sweater'?8:6);garis(x,'M75 41Q100 60 125 41','rgba(0,0,0,.22)',k==='sweater'?8:6,k==='sweater'?[1,1.6]:null);garis(x,'M74 45Q100 65 126 45',jh,.7)}}
const RUPA={kaospj:'kaos',jersey:'kaos',kemejapd:'kemeja',jeanspd:'jeans'};
async function render(g){
 g={...g,asal:g.kind,kind:RUPA[g.kind]||g.kind};
 const up=g.slot==='atas',im=g.kain?await Kain.gambar(g.kain).catch(()=>null):null,H=up?220:250,c=Kain.mk(200*E,H*E),x=c.getContext('2d');x.scale(E,E);
 garis(x,up?'M100 40V28Q112 22 106 14Q98 8 92 17':'M100 32V26Q112 21 106 13Q98 7 92 16','#5f6c67',3.5);
 if(up){const b=bentukAtas(g);garis(x,'M54 55L100 35L146 55','#a9713f',7);
  for(const m of b.lengan.length?[0,1]:[]){const X=v=>m?200-v:v;bidang(x,b.lengan[m],{...g,cap:null},im,b.pjk?[[X(28),100,X(46),112,X(36),110],[X(24),130,X(44),140,X(32),140],[X(22),155,X(40),160,X(30),162],[X(50),70,X(38),92,X(42),78,.8]]:[[X(26),84,X(44),104,X(32),98],[X(48),66,X(34),84,X(40),72,.8]],m?-.25:.25);if(b.pjk&&g.kind!=='kaos')garis(x,`M${X(20-b.w)} 168L${X(42-b.w)} 173`,'rgba(0,0,0,.3)',1);else garis(x,b.pjk?`M${X(20-b.w)} 172L${X(41-b.w)} 177`:`M${X(16-b.w)} 101L${X(40-b.w)} 114`,'rgba(0,0,0,.28)',.9)}
  x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=7*E;isiP(x,b.badan,hex(g.color,'#888888'));x.restore();
  bidang(x,b.badan,g,im,[[60,108,88,132,70,126],[140,104,114,130,130,124],[64,150,92,186,74,176],[138,146,110,182,128,172],[84,196,122,190,104,204,.8],[76,72,92,96,82,88,.6],[124,72,110,94,118,86,.6]]);
  if(g.cap){const l=await Kain.gambar(g.cap.img).catch(()=>null);if(l){const W=88,w=g.cap.s*W;x.save();x.clip(new Path2D(b.badan));x.drawImage(l,56+g.cap.u*W-w/2,42+g.cap.v*165-w*g.cap.ar/2,w,w*g.cap.ar);x.restore()}}
  else if(g.pat==='logo'){x.fillStyle=hex(g.accent,'#dddddd');x.fillRect(118,84,14,11)}
  if(['sweater','hoodie','cardigan','jaket','halfzip','denimjk'].includes(g.kind)){isiP(x,`M${b.l} ${b.b-12}Q100 ${b.b-8} ${b.r} ${b.b-12}V${b.b}Q100 ${b.b+6} ${b.l} ${b.b}Z`,'rgba(0,0,0,.16)');if(['sweater','hoodie','cardigan'].includes(g.kind))for(let i=b.l+4;i<b.r-2;i+=4)garis(x,`M${i} ${b.b-9}V${b.b+1}`,'rgba(0,0,0,.16)',1)}else garis(x,`M${b.l+1} ${b.b-5}Q100 ${b.b-1} ${b.r-1} ${b.b-5}`,'rgba(0,0,0,.25)',.8,[2,1.5]);
  kerah(x,g,im,b)}
 else{const b=bentukBawah(g),j=g.pat==='denim'||g.kind==='jeans',s=j?hex(g.accent,'#d9a354'):'rgba(0,0,0,.4)';
  garis(x,'M56 32H144','#5f6c67',5);
  bidang(x,b.badan,g,im,b.rok?[[78,46,62,180,72,110],[100,46,100,186,97,120],[122,46,138,180,128,110]]:[[66,86,94,102,80,100],[134,86,106,102,120,100],...(b.b>200?[[56,150,82,160,68,162],[144,146,118,158,132,160],[54,196,80,204,66,208],[146,192,120,202,134,206],[50,226,84,230,68,238,.8],[150,226,116,230,132,238,.8]]:[[56,118,84,126,70,130],[144,116,116,126,130,128]])]);
  isiP(x,'M57 31Q100 35 143 31L144 44Q100 48 56 44Z','rgba(0,0,0,.16)');garis(x,'M56 45Q100 49 144 45',j?s:'rgba(0,0,0,.35)',.9,j?[3,1.8]:null);
  if(!b.rok){garis(x,'M100 47V96','rgba(0,0,0,.4)',1.1);garis(x,'M106 48V74Q105 82 101 86',s,.9,[3,1.8]);garis(x,j?'M57 60Q74 64 78 46M143 60Q126 64 122 46':'M60 74L70 47M140 74L130 47',s,1.1,j?[3,1.8]:null);
   garis(x,`M${b.L} ${b.b-5}H${b.i}M${200-b.i} ${b.b-5}H${b.R}`,s,.9,[3,1.8]);if(j)titik(x,100,39,2.8,'#cfa768');if(g.kind==='kargo')for(const m of[0,1]){const X=v=>m?200-v:v;x.fillStyle='rgba(0,0,0,.1)';x.fillRect(Math.min(X(48),X(72)),128,24,32);garis(x,`M${X(48)} 128H${X(72)}V160H${X(48)}ZM${X(48)} 137H${X(72)}`,'rgba(0,0,0,.45)',1.1)}if(g.kind==='santai'){garis(x,'M96 42Q90 62 93 70M104 42Q110 60 107 72','#f2f2f2',2.2)}else for(const X of[70,130])isiP(x,`M${X-2} 31H${X+2}V47H${X-2}Z`,'rgba(0,0,0,.28)')}}
 return new Promise(ok=>c.toBlob(b=>ok(URL.createObjectURL(b)),'image/png'))}
const kunci=g=>[g.kind,g.slot,g.color,g.accent,g.neck,g.pat,g.len,g.fit,g.kain?.slice(-24),g.cap?.img.slice(-24)].join();
async function kerja(){if(jalan)return;jalan=true;while(antre.length){const[k,g]=antre.shift();try{const u=await render(g);simpan.set(k,u);document.querySelectorAll(`[data-bj="${CSS.escape(k)}"]`).forEach(e=>{e.src=u})}catch(e){simpan.delete(k);console.error(e)}await new Promise(r=>setTimeout(r))}jalan=false}
const TITIK='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function img(g){const k=kunci(g),u=simpan.get(k);if(u===undefined){simpan.set(k,'');antre.push([k,{...g}]);kerja()}return`<img class="bj" alt="" data-bj="${k.replace(/"/g,'')}" src="${u||TITIK}">`}
const url=async g=>simpan.get(kunci(g))||render(g);
return{img,url,kosong}})();
