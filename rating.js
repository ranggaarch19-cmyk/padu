// Penilaian outfit: aturan gaya terbuka (bukan AI), 0-100, dibaca dari atas ke bawah.
window.Rating=(()=>{
const OCC=['Nongkrong','Ngampus','Kerja','Kondangan','Kencan','Olahraga'],WX=['Panas','Adem','Hujan'];
const KIND={ // [label, bagian, panjang, tingkat formal, motif bawaan]
 kaos:['Kaos','atas','pendek',2],polo:['Polo','atas','pendek',3],kemeja:['Kemeja','atas','panjang',4],sweater:['Sweater / hoodie','atas','panjang',2],jaket:['Jaket','atas','panjang',3],
 jeans:['Jeans','bawah','panjang',2,'denim'],bahan:['Celana bahan','bawah','panjang',4],santai:['Celana santai','bawah','panjang',1],pendek:['Celana pendek','bawah','pendek',1],rok:['Rok','bawah','rok',3]};
const SHOE={putih:['Sneakers putih','#f7f7f4',2],gelap:['Sneakers gelap','#26262a',2],pantofel:['Pantofel / loafers','#3a2419',4.5],lari:['Sepatu lari','#c9f04b',1],sandal:['Sandal','#8a6a4c',1]};
const RANGE={Nongkrong:[1.5,3],Ngampus:[2,3.5],Kerja:[3,5],Kondangan:[4,5],Kencan:[2,4],Olahraga:[1,1]};
const clamp=v=>Math.round(Math.min(100,Math.max(10,v)));
function hsl(h){const[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2;
 return{h:!d?0:60*(M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4),s:d?d/(1-Math.abs(2*l-1)):0,l,c:d}}
const neutral=c=>c.c<.13||(c.l<.32&&c.s<.4)||c.l<.13||c.l>.92;
function shade(hex){const c=hsl(hex);if(c.l<.17)return'hitam';if(c.l>.86&&c.c<.14)return'putih';if(c.h>195&&c.h<265&&c.c>.07)return c.l<.3?'navy':'biru';if(c.c<.1)return'abu';if(c.h>=265&&c.h<290&&c.l<.32)return'navy';
 if(c.h<18||c.h>=345)return'merah';if(c.h<48)return c.l<.42?'coklat':c.s<.5?'krem':'oranye';if(c.h<70)return'kuning';if(c.h<=195)return'hijau';return c.h<300?'ungu':'pink'}
const busy=g=>g.pat==='garis'||g.pat==='kotak';

function color(a,b){
 const x=hsl(a.color),y=hsl(b.color),nx=neutral(x),ny=neutral(y)||b.pat==='denim'||b.kind==='jeans',dl=Math.abs(x.l-y.l),na=shade(a.color),nb=shade(b.color);let s,t;
 if(nx&&ny){if(dl>=.2){s=90;t=`${na} dan ${nb} sama-sama kalem, gelap terangnya kebaca jelas.`}else if(x.l<.25&&y.l<.25){s=82;t='Serba gelap, rapi dan aman. Sepatu terang bikin nggak datar.'}else{s=70;t=`${na} dan ${nb} hampir sama terangnya, jadi agak nyatu.`}}
 else if(nx||ny){s=dl<.08?80:91;t=`Satu warna yang ngomong, satunya netral. Kombinasi ${na} dan ${nb} gampang masuk.`}
 else{const d=Math.min(Math.abs(x.h-y.h),360-Math.abs(x.h-y.h));if(d<28){s=dl>.12?85:74;t=`${na} dan ${nb} senada${dl>.12?', beda terangnya bikin berlapis.':', tapi terlalu mirip.'}`}else if(d>145){s=76;t=`${na} lawan ${nb} kontras berani. Jaga sisanya polos.`}else{s=54;t=`${na} dan ${nb} agak rebutan perhatian.`}}
 const acc=[a,b].map(g=>g.pat==='polos'?null:hsl(g.accent)),h=(p,q)=>p&&q&&p.c>.15&&q.c>.15&&Math.min(Math.abs(p.h-q.h),360-Math.abs(p.h-q.h))<18;
 if(h(acc[0],acc[1])){s+=5;t+=' Warna aksennya nyambung atas bawah.'}
 return[clamp(s),t[0].toUpperCase()+t.slice(1)]}
function pattern(a,b){
 if(busy(a)&&busy(b))return[42,'Atas bawah sama-sama rame. Salah satu mending polos.'];
 if(busy(a)||busy(b))return a.pat==='logo'?[76,'Celananya bermotif dan atasannya ada gambar. Masih bisa kalau gambarnya kecil.']:[92,`Motif cukup di ${busy(a)?'atasan':'bawahan'}, sisanya tenang.`];
 return a.pat==='logo'?[88,'Gambar di atasan jadi pusat perhatian, bawahannya nggak ganggu.']:[84,'Polos semua: bersih dan aman.']}
const away=(f,[lo,hi])=>f<lo?lo-f:f>hi?f-hi:0;
function event(a,b,o,name){
 const r=RANGE[o],da=away(a.formal,r),db=away(b.formal,r),gap=Math.abs(a.formal-b.formal);let s=96-24*da-24*db-Math.max(0,gap-1)*9;
 if(o==='Olahraga'&&(b.kind==='jeans'||b.kind==='bahan'||b.kind==='rok'))s-=25;
 const w=da>=db?[a,da]:[b,db],low=w[0].formal<r[0];
 return[clamp(s),w[1]>=.5?`${w[0].name} ${low?'terlalu santai':'terlalu rapi'} buat ${o.toLowerCase()}.`:gap>1?`Masuk buat ${o.toLowerCase()}, tapi atasan dan bawahannya beda tingkat rapi.`:`Tingkat rapinya pas buat ${o.toLowerCase()}.`]}
function weather(a,b,w){let s=92,t='Nyaman buat cuacanya.';
 if(w==='Panas'){if(a.len==='panjang'){s-=a.kind==='kemeja'?12:32;t=a.kind==='kemeja'?'Lengan panjang agak gerah. Gulung aja lengannya.':'Atasannya bakal gerah kalau panas.'}else if(b.len!=='panjang')s+=4}
 if(w==='Adem'){if(a.len==='pendek'){s-=16;t='Lengan pendek bisa kurang anget. Bawa luaran.'}if(b.len==='pendek'){s-=14;t='Celana pendek kurang anget buat cuaca adem.'}}
 if(w==='Hujan'){if(hsl(b.color).l>.6){s-=20;t='Bawahan terang gampang kelihatan kena cipratan.'}else if(b.kind==='jeans'){s-=10;t='Jeans lama keringnya kalau basah.'}}
 return[clamp(s),t]}
function cut(a,b){const f=[a.fit,b.fit].join();
 if(f==='loose,loose')return[74,'Longgar atas bawah. Masukin sedikit ujung baju biar badannya kebentuk.'];
 if(f==='slim,slim')return[78,'Ngepas atas bawah. Rapi, tapi kurang santai.'];
 if(f.includes('loose'))return[93,'Satu longgar satu lebih ngepas, jadi seimbang.'];
 return[87,'Potongannya aman dan gampang dipakai.']}
function shoes(k,a,b,o){const sh=SHOE[k]||SHOE.putih,d=away(sh[2],RANGE[o]),gap=Math.abs(sh[2]-(a.formal+b.formal)/2);let s=95-25*d-Math.max(0,gap-1)*8;if(o==='Olahraga'&&k!=='lari')s-=30;
 return[clamp(s),s>=80?`${sh[0]} nyambung sama outfit ini.`:`${sh[0]} kurang pas buat ${o.toLowerCase()}.`]}

const total=(a,b,k,o,w)=>{const r={warna:color(a,b),motif:pattern(a,b),acara:event(a,b,o),cuaca:weather(a,b,w),potongan:cut(a,b),sepatu:shoes(k,a,b,o)},W={warna:.25,motif:.15,acara:.32,cuaca:.08,potongan:.1,sepatu:.1};
 let s=0;for(const n in W)s+=W[n]*r[n][0];
 // Satu masalah besar nggak boleh ketutup rata-rata.
 const worst=Math.min(r.warna[0],r.motif[0],r.acara[0]);return{s:clamp(Math.min(s,worst+28)),r}};
const bestShoe=(a,b,o)=>Object.keys(SHOE).map(k=>[k,shoes(k,a,b,o)[0]]).sort((x,y)=>y[1]-x[1])[0][0];
const verdict=s=>s>=85?['Pede aja, ini jadi','Nggak ada yang perlu diganti.']:s>=72?['Udah oke','Tinggal poles sedikit kalau mau.']:s>=58?['Bisa, tapi ada yang ganjel','Cek bagian yang nilainya paling kecil.']:['Kurang nyambung','Coba ganti satu bagian dulu.'];
function rate(a,b,k,o,w,items=[]){
 const t=total(a,b,k,o,w),fit=OCC.map(n=>[n,total(a,b,k,n,w).s]).sort((x,y)=>y[1]-x[1]);let swap=null;
 const test=(x,s,txt)=>{if(s>=t.s+6&&(!swap||s>swap.s))swap={...x,s,txt}};
 for(const g of items){if(g.ask?.length)continue;
  if(g.slot==='atas'&&g.id!==a.id)test({a:g.id},total(g,b,k,o,w).s,`Ganti atasan ke ${g.name}`);
  if(g.slot==='bawah'&&g.id!==b.id)test({b:g.id},total(a,g,k,o,w).s,`Ganti bawahan ke ${g.name}`)}
 for(const n in SHOE)if(n!==k)test({k:n},total(a,b,n,o,w).s,`Ganti sepatu ke ${SHOE[n][0].toLowerCase()}`);
 return{s:t.s,verdict:verdict(t.s),rows:t.r,fit,swap}}
return{OCC,WX,KIND,SHOE,shade,rate,total,bestShoe,hsl}})();
