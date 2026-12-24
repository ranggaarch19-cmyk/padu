// Coba live: pose (MoveNet) + bentuk baju dan kulit (MediaPipe) + WebGL.
// Video ditampilin sedikit telat, pas dengan momen yang udah selesai dibaca, jadi baju dan badan selalu barengan.
// Live.open({atas, bawah, a, b}, fotoBadan, {dada, pinggang}) membuka dialog #live. a dan b: id yang dipakai.
window.Live=(()=>{
const $=i=>document.getElementById(i),mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const add=(p,q,k=1)=>({x:p.x+q.x*k,y:p.y+q.y*k}),sub=(p,q)=>({x:p.x-q.x,y:p.y-q.y}),mix=(p,q,t)=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t}),len=p=>Math.hypot(p.x,p.y),unit=p=>{const l=len(p)||1;return{x:p.x/l,y:p.y/l}};
const image=s=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error('gambar'));i.src=s});
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const script=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=()=>{e.remove();no(Error('mesin'))};document.head.append(e)});
const MP='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21',SEG='https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite';
let model,seg=null,loading,stream=null,run=0,items={atas:[],bawah:[]},cur=null,cel=null,tex=null,texC=null,rak='atas',bodyImg='',shape={dada:1,pinggang:1};
const say=t=>{if($('lmsg').textContent!==t)$('lmsg').textContent=t};
const small=mk(192,192),sx=small.getContext('2d'),mid=mk(256,256),mx=mid.getContext('2d'),tiny=mk(32,32),tx=tiny.getContext('2d',{willReadFrequently:true});

// Peta bentuk punya beberapa cara jalan. Kalau hasilnya kosong (kejadian di sebagian iPhone), pindah ke cara berikutnya.
const CARA=['GPU','GPU-2','CPU',''];let cara=-1,kosongKe=0,MPM=null;
const buat=async(m,fs,delegate,conf,canvas)=>m.ImageSegmenter.createFromOptions(fs,{baseOptions:{modelAssetPath:SEG,delegate},runningMode:'VIDEO',outputCategoryMask:!conf,outputConfidenceMasks:conf,...(canvas?{canvas}:{})});
const KODE=`let s;onmessage=async({data:d})=>{try{if(d.mulai){const m=await import('${MP}/vision_bundle.mjs'),f=await m.FilesetResolver.forVisionTasks('${MP}/wasm');s=await m.ImageSegmenter.createFromOptions(f,{baseOptions:{modelAssetPath:'${SEG}',delegate:'CPU'},runningMode:'VIDEO',outputCategoryMask:true,outputConfidenceMasks:false,canvas:new OffscreenCanvas(256,256)});postMessage({siap:1});return}
let a;s.segmentForVideo(d.b,d.t,r=>{a=new Uint8Array(r.categoryMask.getAsUint8Array())});d.b.close();postMessage({id:d.id,a},[a.buffer])}catch(e){postMessage({e:String(e)})}}`;
let pekerja=null,sibuk=false;
async function naik(){
 seg?.close?.();seg=null;pekerja?.terminate();pekerja=null;sibuk=false;kosongKe=0;
 while(++cara<CARA.length-1){const c=CARA[cara];try{
  if(c==='CPU'){const w=new Worker(URL.createObjectURL(new Blob([KODE],{type:'text/javascript'})));await new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('lama')),40000);w.onmessage=({data})=>{clearTimeout(t);data.siap?ok():no(Error(data.e))};w.onerror=e=>{clearTimeout(t);no(Error(e.message))};w.postMessage({mulai:1})}).catch(e=>{w.terminate();throw e});pekerja=w}
  else{MPM??=await import(MP+'/vision_bundle.mjs');const fs=await MPM.FilesetResolver.forVisionTasks(MP+'/wasm');seg=await buat(MPM,fs,'GPU',c==='GPU-2');mx.fillStyle='#777';mx.fillRect(0,0,256,256);kelas(performance.now())}
  Live.seg=c;return}catch(e){console.warn('peta',c,e);seg=null}}
 cara=CARA.length-1;Live.seg='tanpa peta'}
function engine(){return loading??=(async()=>{
 say('Nyiapin pelacak badan. Pertama kali agak lama, sekitar 25 MB.');
 const pm=(async()=>{if(!window.tf)await script('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.es2017.min.js');await tf.ready();model=await tf.loadGraphModel('movenet/model.json')})();
 const ps=naik();
 await Promise.all([pm,ps]);say('Sebentar, lagi pemanasan...');await infer();
})().catch(e=>{loading=null;throw e})}

// ---------- Tekstur baju ----------
const polosan=(g,w,h,im)=>{const c=mk(w,h);Kain.isi(c.getContext('2d'),g,w,h,540,im);return c}; // 540 = lebar badan, jadi motifnya seukuran di semua bagian
function lipat(c,kuat){const x=c.getContext('2d'),w=c.width,h=c.height,f=mk(24,30),y=f.getContext('2d');y.lineCap='round';
 for(const[a,b,e,g]of[[3,7,8,13],[21,7,16,13],[4,19,9,23],[20,18,15,23]])for(const[o,col]of[[0,`rgba(0,0,0,${.12*kuat})`],[1.6,`rgba(255,255,255,${.07*kuat})`]]){y.strokeStyle=col;y.lineWidth=1.5;y.beginPath();y.moveTo(a,b+o);y.quadraticCurveTo((a+e)/2,(b+g)/2+1.5+o,e,g+o);y.stroke()}
 x.imageSmoothingQuality='high';x.drawImage(f,0,0,w,h);x.fillStyle='rgba(0,0,0,.16)';x.fillRect(0,h*.965,w,h*.004);return c}
function jahitan(c,g){const x=c.getContext('2d'),w=c.width,h=c.height,L=p=>{x.beginPath();p.forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](a*w,b*h));x.stroke()};
 if(g.kind==='denimjk'){x.setLineDash([7,4]);x.lineWidth=2.5;x.strokeStyle='#d39a4a';for(const m of[0,1]){const X=v=>m?1-v:v;L([[X(0),.3],[X(.46),.3]]);L([[X(.14),.31],[X(.24),1]]);L([[X(.4),.31],[X(.34),1]])}x.setLineDash([]);
  for(const m of[0,1]){const X=m?.6:.16;x.fillStyle='rgba(0,0,0,.12)';x.fillRect(X*w,.31*h,.24*w,.17*h);x.strokeStyle='#d39a4a';x.lineWidth=2;x.strokeRect(X*w,.31*h,.24*w,.17*h);x.beginPath();x.moveTo(X*w,.31*h);x.lineTo((X+.12)*w,.375*h);x.lineTo((X+.24)*w,.31*h);x.stroke();x.fillStyle='#c9a26a';x.beginPath();x.arc((X+.12)*w,.362*h,5,0,7);x.fill()}}
 if(g.kind==='hoodie'){x.lineWidth=3;x.strokeStyle='rgba(0,0,0,.35)';x.fillStyle='rgba(0,0,0,.08)';x.beginPath();x.moveTo(.33*w,.66*h);x.lineTo(.67*w,.66*h);x.lineTo(.78*w,.8*h);x.lineTo(.78*w,.92*h);x.lineTo(.22*w,.92*h);x.lineTo(.22*w,.8*h);x.closePath();x.fill();x.stroke()}
 if(g.kind==='blazer'){x.lineWidth=3;x.strokeStyle='rgba(0,0,0,.45)';L([[.5,.42],[.5,1]]);L([[.14,.68],[.34,.68]]);L([[.66,.68],[.86,.68]]);L([[.62,.34],[.8,.33]]);x.fillStyle='rgba(0,0,0,.6)';for(const v of[.52,.66]){x.beginPath();x.arc(.53*w,v*h,8,0,7);x.fill()}}
 if(g.kind==='jaket'){x.lineWidth=4;x.strokeStyle='rgba(0,0,0,.35)';L([[.14,.66],[.27,.84]]);L([[.86,.66],[.73,.84]])}
 if(['sweater','hoodie','cardigan','jaket','halfzip','denimjk'].includes(g.kind)){x.fillStyle='rgba(0,0,0,.17)';x.fillRect(0,h*.93,w,h*.07);if(['sweater','hoodie','cardigan'].includes(g.kind)){x.fillStyle='rgba(255,255,255,.06)';for(let i=0;i<w;i+=8)x.fillRect(i,h*.93,3,h*.07)}}return c}
// Jalur tengah: resleting, kancing, atau belahan kerah polo
function jalur(g){const k={polo:'polo',kemeja:'kancing',kemejapd:'kancing',cardigan:'kancing',denimjk:'logam',jaket:'zip',halfzip:'zip'}[g.kind];if(!k)return null;
 const w=48,h=k==='polo'?120:480,c=mk(w,h),x=c.getContext('2d');x.fillStyle=g.color;x.fillRect(0,0,w,h);const gelap=rgb(g.color).reduce((a,b)=>a+b)<200;
 if(k==='zip'){x.fillStyle='rgba(0,0,0,.35)';x.fillRect(12,0,24,h);x.fillStyle=gelap?'#8d9196':'#5e6368';for(let y=0;y<h;y+=7)x.fillRect(y%14?19:23,y,7,4);x.fillStyle='#b9bdc2';x.fillRect(18,g.kind==='halfzip'?h-40:8,12,30)}
 else{x.fillStyle=gelap?'rgba(255,255,255,.07)':'rgba(0,0,0,.05)';x.fillRect(0,0,w,h);x.strokeStyle=k==='logam'?'#d39a4a':gelap?'rgba(255,255,255,.25)':'rgba(0,0,0,.28)';x.lineWidth=2;x.strokeRect(3,-4,w-6,h+(k==='polo'?0:8));const n=k==='polo'?2:6;for(let i=0;i<n;i++){const y=h*(i+.5)/n;x.fillStyle=k==='logam'?'#c9a26a':gelap?'#d8d8d8':'#fff';x.beginPath();x.arc(w/2,y,k==='logam'?9:6,0,7);x.fill();x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=1.5;x.stroke()}}
 return c}
async function build(g){
 const W=540,H=660,im=g.kain?await Kain.gambar(g.kain).catch(()=>null):null,t=jahitan(polosan(g,W,H,im),g),plain=lipat(polosan(g,W,H,im),1);
 if(g.cap){const l=await Kain.gambar(g.cap.img).catch(()=>null);if(l){const w=g.cap.s*W,h=w*g.cap.ar;t.getContext('2d').drawImage(l,g.cap.u*W-w/2,g.cap.v*H-h/2,w,h)}}
 const sh=g.len==='panjang'?580:220,s=polosan(g,210,sh,im);{const x=s.getContext('2d');x.fillStyle='rgba(0,0,0,.18)';x.fillRect(0,sh-(g.len==='panjang'&&g.kind!=='kaos'?34:13),210,2.5)}
 const o={front:lipat(t,1),back:plain,sleeve:s,jalur:jalur(g)};return o}
// Panel celana: separuh badan, dari pinggang (atas) ke ujung kaki. q=0 sisi luar, q=1 tengah badan.
async function buildC(g){
 const rok=g.len==='rok',W=rok?520:250,H=g.len==='pendek'?430:rok?520:860,im=g.kain?await Kain.gambar(g.kain).catch(()=>null):null,j=g.pat==='denim',s=j?g.accent:'rgba(0,0,0,.45)';
 const panel=kanan=>{const c=polosan(g,W,H,im),x=c.getContext('2d'),L=(p,w=2,d)=>{x.lineWidth=w;x.setLineDash(d||[]);x.beginPath();p.forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](a,b));x.stroke()};
  if(j){const q=x.createRadialGradient(W*.5,250,10,W*.5,250,170);q.addColorStop(0,'rgba(255,255,255,.2)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,40,W,H)}
  x.fillStyle='rgba(0,0,0,.14)';x.fillRect(0,0,W,34);x.strokeStyle=s;L([[0,36],[W,36]],2,j?[7,4]:null);
  if(rok){x.strokeStyle='rgba(0,0,0,.16)';for(const u of[.2,.4,.6,.8])L([[W*u,40],[W*u,H]],7)}
  else{x.fillStyle='rgba(0,0,0,.28)';if(g.kind!=='santai')for(const u of[.3,.78])x.fillRect(W*u,2,9,36);x.strokeStyle=s;
   if(j){x.setLineDash([7,4]);x.lineWidth=2.4;x.beginPath();x.moveTo(W*.02,92);x.quadraticCurveTo(W*.42,98,W*.5,38);x.stroke()}else L([[W*.04,120],[W*.3,38]],2.6);
   x.strokeStyle='rgba(0,0,0,.4)';L([[W-2,36],[W-2,H>500?190:170]],4);if(kanan){x.strokeStyle=s;x.setLineDash([7,4]);x.lineWidth=2;x.beginPath();x.moveTo(W-26,38);x.lineTo(W-26,120);x.quadraticCurveTo(W-24,150,W-4,160);x.stroke()}
   if(g.kind==='bahan'){x.strokeStyle='rgba(255,255,255,.13)';L([[W*.52,60],[W*.52,H]],4);x.strokeStyle='rgba(0,0,0,.14)';L([[W*.54,60],[W*.54,H]],3)}
   if(g.kind==='kargo'){x.fillStyle='rgba(0,0,0,.1)';x.fillRect(6,380,120,150);x.strokeStyle='rgba(0,0,0,.45)';x.setLineDash([]);x.lineWidth=2.6;x.strokeRect(6,380,120,150);L([[6,418],[126,418]],2.6)}
   if(g.kind==='santai'){x.strokeStyle='#eceae4';if(kanan)L([[W-14,30],[W-22,128]],6);else L([[W-12,30],[W-16,112]],6);x.fillStyle='rgba(0,0,0,.15)';x.fillRect(0,H-44,W,44)}
   const f=mk(20,60),y=f.getContext('2d');y.lineCap='round';const lp=H>500?[[2,12,16,15],[3,29,17,31],[4,32,16,34],[2,50,17,53],[3,54,16,57]]:[[2,20,16,26],[3,44,17,50]];for(const[a,b,e,z]of lp)for(const[o,col]of[[0,'rgba(0,0,0,.13)'],[1.6,'rgba(255,255,255,.08)']]){y.strokeStyle=col;y.lineWidth=1.6;y.beginPath();y.moveTo(a,b+o);y.quadraticCurveTo((a+e)/2,(b+z)/2+1.8+o,e,z+o);y.stroke()}x.imageSmoothingQuality='high';x.drawImage(f,0,0,W,H)}
  x.strokeStyle=s;L([[0,H-14],[W,H-14]],2,j?[7,4]:null);return c};
 return{kiri:panel(false),kanan:panel(true)}}
const buang=t=>{if(t)for(const k in t)if(t[k])G?.gl.deleteTexture(t[k])};
async function wear(slot,id){const g=items[slot].find(x=>x.id===id)||null,atas=slot==='atas';if(atas)cur=g;else cel=g;thumbs();
 const t=g?await(atas?build:buildC)(g):null;if((atas?cur:cel)!==g)return;if(t)for(const k in t)t[k]=t[k]&&gpuTex(t[k]);if(atas){buang(tex);tex=t}else{buang(texC);texC=t}}

// ---------- WebGL ----------
let G=null;
const VS='attribute vec4 p;attribute vec2 q;uniform vec2 r;varying vec2 uv,sp,k;void main(){uv=p.zw;k=q;sp=p.xy/r;gl_Position=vec4(sp.x*2.-1.,1.-sp.y*2.,0.,1.);}';
const FS=`precision highp float;varying vec2 uv,sp,k;uniform sampler2D t,f,m;uniform vec4 c,mp;uniform vec3 tone;uniform vec2 px;uniform float mode,tx,mir,avg,kuat,bare;
vec2 cam(vec2 s){return vec2(mir>.5?1.-s.x:s.x,s.y);}
vec4 kls(vec2 s,float r){vec2 a=cam(mp.xy+(s-mp.zw)*px.y),o=vec2(r/256.,0.);return(texture2D(m,a)*2.+texture2D(m,a+o)+texture2D(m,a-o)+texture2D(m,a+o.yx)+texture2D(m,a-o.yx))/6.;}
float lm(vec2 s){return dot(texture2D(f,cam(s)).rgb,vec3(.3,.59,.11));}
void main(){
 if(mode<.5){gl_FragColor=vec4(texture2D(f,cam(sp)).rgb,1.);return;}
 vec4 a=kls(sp,1.3);float cl=smoothstep(.32,.68,a.r),hf=smoothstep(.35,.7,a.b),al;
 vec4 w=kls(sp,4.);float org=smoothstep(.12,.45,w.r+w.g);
 if(mode<1.5)al=cl*k.x;                                   // badan dilebarin, dipotong pas bentuk baju asli
 else if(mode<2.5)al=max(cl*(1.-bare),max(k.x,0.)*max(org,bare));  // lengan: nutup lengan asli, plus sampai ujung lengan baju baru
 else if(mode<3.5)al=k.x*mix(cl,1.,bare);                 // badan inti
 else if(mode>6.5)al=max(cl*(1.-bare),max(k.x,0.));         // celana: nutup celana asli, plus bentuk celana baru
 else if(mode<4.5)al=k.x*(1.-hf)*max(mix(1.,org,.8),bare);
 else{al=k.x*(mode>5.5?1.:org);gl_FragColor=vec4(texture2D(f,cam(sp)).rgb*al,al);return;} // tangan asli di depan baju
                       // kerah, kancing, resleting
 vec3 b=mix(c.rgb,texture2D(t,uv).rgb,tx);
 // Lipatan asli: terang gelap baju yang lagi dipakai, dibanding rata-ratanya
 float o=.011;float l=(lm(sp)*2.+lm(sp+vec2(o,0.))+lm(sp-vec2(o,0.))+lm(sp+vec2(0.,o))+lm(sp-vec2(0.,o)))/6.;
 float e=l/avg-1.;e=e/(1.+2.5*e*e);  // sablon yang kontras diredam, lipatan halus tetap ikut
 float g=1.+clamp(e,-.4,.16)*kuat*cl;
 al*=c.a;gl_FragColor=vec4(min(b*tone*g*k.y,1.)*al,al);}`;
function gpu(){
 if(G)return G;
 const o={alpha:false,antialias:true,powerPreference:'high-performance'},c=$('view'),gl=c.getContext('webgl2',o)||c.getContext('webgl',o);if(!gl)throw Error('webgl');
 const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s},p=gl.createProgram();
 gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);gl.useProgram(p);
 const u={};for(const n of['r','t','f','m','c','mp','tone','px','mode','tx','mir','avg','kuat','bare'])u[n]=gl.getUniformLocation(p,n);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 const P=gl.getAttribLocation(p,'p'),Q=gl.getAttribLocation(p,'q');gl.enableVertexAttribArray(P);gl.enableVertexAttribArray(Q);gl.vertexAttribPointer(P,4,gl.FLOAT,false,24,0);gl.vertexAttribPointer(Q,2,gl.FLOAT,false,24,16);
 gl.uniform1i(u.t,0);gl.uniform1i(u.f,1);gl.uniform1i(u.m,2);G={gl,u};G.kosong=gpuTex(new Uint8Array([0,255,0,255]),null,1,1);return G}
function gpuTex(c,old,w,h){const{gl}=G||gpu(),t=old||gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);
 if(w)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,c);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
 if(!old)for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
// Kisi titik: P posisi, A bobot inti, S gelap terang, V koordinat tekstur (bawaan u,v).
function grid(us,vs,P,A,S,fill,mode,V){
 const{gl,u}=G,n=us.length,m=vs.length,d=new Float32Array(n*m*6),ix=new Uint16Array((n-1)*(m-1)*6);let i=0,j=0;
 for(const v of vs)for(const q of us){const p=P(q,v),z=V?V(q,v):[q,v];d[i++]=p.x;d[i++]=p.y;d[i++]=z[0];d[i++]=z[1];d[i++]=A?A(q,v):1;d[i++]=S?S(q,v):1}
 for(let y=0;y<m-1;y++)for(let x=0;x<n-1;x++){const a=y*n+x;ix[j++]=a;ix[j++]=a+1;ix[j++]=a+n;ix[j++]=a+1;ix[j++]=a+n+1;ix[j++]=a+n}
 const col=Array.isArray(fill);gl.uniform1f(u.mode,mode);gl.uniform1f(u.tx,col?0:1);gl.uniform4fv(u.c,col?fill:[1,1,1,1]);if(!col){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fill)}
 gl.bufferData(gl.ARRAY_BUFFER,d,gl.STREAM_DRAW);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STREAM_DRAW);gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0)}
const steps=n=>Array.from({length:n+1},(_,i)=>i/n),ease=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const fine=n=>[...steps(n).slice(0,-1),.99,1],VSS=fine(16),RIB=[0,.2,.5,.8,1],soft=q=>q<=0||q>=1?0:1;
const INTI=[0,.035,.1,.2,.32,.44,.56,.68,.8,.9,.965,1],LEBAR=[-.55,-.3,-.12,...INTI.slice(1,-1),1.12,1.3,1.55];
function spline(p){const n=p.length-1,g=i=>p[Math.min(n,Math.max(0,i))];return t=>{const f=Math.min(n-1e-4,Math.max(0,t*n)),i=f|0,u=f-i,a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),h=k=>.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u*u*u);return{x:h('x'),y:h('y')}}}
const side=(f,t)=>{const d=unit(sub(f(Math.min(1,t+.03)),f(Math.max(0,t-.03))));return{x:d.y,y:-d.x}};
const ribbon=(f,w,fill,n=12,A)=>grid(RIB,steps(n),(q,t)=>add(f(t),side(f,t),(q-.5)*(typeof w==='function'?w(t):w)),A||soft,null,fill,4);
let hem=null;

// Kerangka badan dari titik sendi
function badan(k){
 const front=k.mirror?k[5].x<k[6].x:k[5].x>k[6].x,L=k[5].x<k[6].x?[5,7,9]:[6,8,10],R=L[0]===5?[6,8,10]:[5,7,9],A=k[L[0]],B=k[R[0]],sm=mix(A,B,.5),sw=len(sub(B,A)),hipOk=k[11].s>.25&&k[12].s>.25;
 let across=unit(sub(B,A)),down={x:-across.y,y:across.x},hm=hipOk?mix(k[11],k[12],.5):add(sm,down,sw*1.45);if(len(sub(hm,sm))<sw*.6)hm=add(sm,down,sw*1.45);
 down=unit(sub(hm,sm));const tl=len(sub(hm,sm));return{front,L,R,sm,sw,across,down,hm,tl,U:Math.max(sw,tl*.55),hip:hipOk?len(sub(k[11],k[12])):0,c:mix(sm,hm,.4)}}

// fr: {tex,w,h} gambar kamera; ms: {tex,b,neck,bare,avg,lum,tint} hasil baca bentuk
function dress(fr,k,ms,mir,dt){
 const{gl,u}=gpu(),cv=$('view'),W=fr.w,H=fr.h,r=Math.min(1,960/Math.max(W,H)),cw=Math.round(W*r),ch=Math.round(H*r);
 if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch}
 gl.viewport(0,0,cw,ch);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,fr.tex);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,ms?.tex||G.kosong);
 gl.uniform2f(u.r,W,H);gl.uniform1f(u.mir,mir?1:0);gl.disable(gl.BLEND);grid([0,1],[0,1],(q,v)=>({x:q*W,y:v*H}),null,null,[1,1,1,1],0);
 if(!k||!tex&&!texC)return;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const b=badan(k),{sm,sw,across,down,hm,tl,U,front,L,R}=b,z=1.04*$('size').value,bare=ms?.bare??1;
 // Peta bentuk digeser ngikutin badan kalau umurnya beda dari gambar yang ditampilin
 const mb=ms?.b||b,sk=Math.min(1.25,Math.max(.8,mb.U/U));gl.uniform4f(u.mp,mb.c.x/W,mb.c.y/H,b.c.x/W,b.c.y/H);gl.uniform2f(u.px,0,sk);
 const lu=ms?.lum??.5,ti=ms?.tint||[1,1,1],d=Math.min(.94,.18+lu*1.35);gl.uniform3f(u.tone,d*ti[0],d*ti[1],d*ti[2]);const av=ms?.avg??.4;gl.uniform1f(u.avg,Math.max(.03,av));gl.uniform1f(u.kuat,bare?0:.8*ease(.03,.16,av));gl.uniform1f(u.bare,bare);
 if(texC){const p=ms?0:1;gl.uniform1f(u.bare,p);celana(k,b,z,front,p,W,H);gl.uniform1f(u.bare,bare)}if(!tex)return;
 const fit=({slim:.05,regular:.1,loose:.18}[cur.fit]??.1),long_=cur.len==='panjang';
 if(!hem||!dt||len(sub(hem.p,hm))>U)hem={p:hm,v:{x:0,y:0}};
 else for(let i=0;i<2;i++){const h=Math.min(.05,dt)/2;hem.v=add(hem.v,add({x:(hm.x-hem.p.x)*190,y:(hm.y-hem.p.y)*190},hem.v,-17),h);hem.p=add(hem.p,hem.v,h)}
 let sway=sub(hem.p,hm);const sl=len(sway),mx=U*.07;if(sl>mx)sway={x:sway.x*mx/sl,y:sway.y*mx/sl};
 const hw=Math.max(b.hip,sw*.62)/2,a0=sw/2+U*(bare?.09:.12)*z,b0=(sw/2+U*.05*z)*(1+(shape.dada-1)*.6),h0=(hw+U*(.13+fit)*z)*shape.pinggang,half=v=>v<.3?a0+(b0-a0)*ease(0,.3,v):b0+(h0-b0)*ease(.2,1,v);
 const top=add(sm,down,-U*.07),long=(tl*(['jaket','denimjk'].includes(cur.kind)?1.12:1.17)+U*.07)*(.75+.25*z);
 const P=(q,v)=>{const s=2*q-1,t=Math.min(1,Math.abs(s)),rise=Math.pow(1-t,.75)*U*.2*Math.max(0,1-v*3.2)-U*.035*ease(.75,1,t)*Math.max(0,1-v*6),sag=v>.8?U*.03*(1-t*t)*(v-.8)*5:0;return add(add(add(top,down,v*long-rise+sag),across,s*half(v)),sway,v*v)};
 const face=front?tex.front:tex.back,cl=v=>Math.min(1,Math.max(0,v));
 // 1. Seluruh area baju asli di badan dan bahu
 if(!bare)grid(LEBAR,[-.22,-.1,...VSS],(q,v)=>v<0?add(P(q,0),down,v*long):P(q,v),(q,v)=>v===1||Math.abs(q-.5)>1?0:1,null,face,1,(q,v)=>[cl(q<0?-q*.5:q>1?1-(q-1)*.5:q),cl(v)]);
 // 2. Lengan
 const lengan=[];
 for(const[ids,sd]of[[L,-1],[R,1]]){
  if(cur.len==='buntung')break;
  const S=k[ids[0]],E=k[ids[1]].s>.2?k[ids[1]]:add(add(S,down,U*.75),across,sd*U*.12),okW=k[ids[2]].s>.2,Wr=okW?k[ids[2]]:add(E,sub(E,S),.85),end=long_?mix(E,Wr,.96):mix(S,E,1.05),uj=long_?1:.69; // uj: ujung lengan baju; lewat dari situ cuma nutup lengan asli yang kepanjangan
  const f=spline(long_?[S,mix(S,E,.5),E,mix(E,Wr,.5),end]:[S,mix(S,end,.5),end]),w1=U*(long_?.115+fit*.2:.18+fit*.3)*z*(1+(shape.dada-1)*.5);
  const out=P(sd<0?.02:.98,.02),pit=P(sd<0?.07:.93,.32),n=side(f,.45),m0=f(.45),sg=len(sub(add(m0,n,w1),out))<len(sub(add(m0,n,-w1),out))?1:-1;
  const Q=(q,t)=>{const w=w1+(long_?U*.06*(1-t):0),e=add(f(t),side(f,t),sg*w*(1-2*q)),i=Math.min(1,Math.max(0,q));return t<.45?mix(add(mix(out,pit,i),side(f,0),sg*w1*(q<0?-2*q:q>1?2-2*q:0)),e,ease(0,.45,t)):e};
  const inside=p=>{const r=sub(p,top);return Math.abs(r.x*across.x+r.y*across.y)<half(.5)*.75},cross=inside(E)||long_&&okW&&inside(Wr),jari=add(Wr,sub(Wr,E),.4),tangan=!okW||!(inside(Wr)||inside(E))?null:spline(long_?[end,jari]:[mix(S,E,.72),E,Wr,jari]);
  lengan.push({cross,tangan,gambar:()=>{grid([-.45,-.2,...INTI,1.2,1.45],fine(long_?20:12),Q,(q,t)=>q<-.01||q>1.01||t>=uj?-.001:q===0||q===1?0:cross?ease(0,.2,t):1,(q,t)=>(.88+.12*ease(0,.35,t))*(1-.2*Math.pow(Math.abs(2*cl(q)-1),3)),tex.sleeve,2,(q,t)=>[cl(q),Math.min(1,t/uj)]);
  }})}
 for(const l of lengan)if(!l.cross)l.gambar();
 // 3. Badan inti di atas pangkal lengan
 grid(INTI,VSS,P,(q,v)=>q===0||q===1||v===1?0:1,(q)=>1-.16*Math.pow(Math.abs(2*q-1),4),face,3);
 for(const sd of[-1,1]){const o=P(sd<0?.03:.97,.03),p=P(sd<0?.07:.93,.3);ribbon(t=>mix(o,p,t),U*.06,[0,0,0,.13],8)}
 if(bare){ // lubang leher: kulit asli dari video
  const nd=cur.kind==='tanktop'?.24:.1,nr=cur.kind==='tanktop'?.25:.2,naik=nd+.13,y0=-naik-.4;
  grid([0,.05,.25,.5,.75,.95,1],[0,.05,...steps(14).slice(1,-1),.985,1],(q,v)=>{const y=y0*(1-v),w=y<-naik?nr:nr*Math.sqrt(Math.max(0,1-((y+naik)/naik)**2));return add(add(add(sm,down,U*(nd+y)),across,(2*q-1)*w*U),down,0)},(q,v)=>q===0||q===1||v===0||v===1?0:1,null,[1,1,1,1],6)}
 if(front)kerah(P,down,across,U,sm,long,top,ms);
 for(const l of lengan)if(l.cross)l.gambar();
 // Tanpa kaos, tangan dan badan sama-sama kulit: tangan yang nyilang digambar ulang dari video
 if(bare)for(const l of lengan)if(l.tangan)grid(RIB,steps(10),(q,t)=>add(l.tangan(t),side(l.tangan,t),(q-.5)*U*.2),soft,null,[1,1,1,1],5)}

// Celana: tiap kaki satu panel dari pinggang, pinggul, lutut, sampai mata kaki.
function celana(k,b,z,front,bare,W,H){
 if(!b.hip)return;const{hm,across,down,tl,U,L,R}=b,g=cel,fit=({slim:-.012,regular:.012,loose:.05}[g.fit]??.012)*U,z2=.35+.65*z/1.04,pd=g.len==='pendek',rok=g.len==='rok';
 const hj=b.hip/2,HW=(hj+U*.15)*z2*shape.pinggang,WW=HW*.88,pg=add(hm,down,-tl*.2),kaki=[];
 for(const[ids,sd]of[[L,-1],[R,1]]){
  const h=k[ids[0]===5?11:12],kn=k[ids[0]===5?13:14],an=k[ids[0]===5?15:16],K_=kn.s>.2?kn:add(add(h,down,tl*.82),across,sd*U*.03),A=an.s>.2?an:add(K_,sub(K_,h),.95),pj=len(sub(K_,h))||1;
  const C=[add(pg,across,sd*WW/2),add(hm,across,sd*HW/2),mix(add(h,across,sd*U*.02),K_,.32),pd?mix(h,K_,.8):K_],B=[WW/2,HW/2,U*.168+fit,pd?U*.17+fit*1.3:U*.137+fit];if(!pd){C.push(mix(K_,A,.5),mix(K_,A,.97));B.push(U*.122+fit*1.2,U*(g.kind==='santai'?.075:.112)+fit*1.3)}
  const f=spline(C),n=B.length-1,w=t=>{const p=Math.min(n-1e-4,t*n),i=p|0,u=ease(0,1,p-i);return(B[i]+(B[i+1]-B[i])*u)*(i>1?z2:1)};
  const arah=t=>{const s=side(f,t);return s.x*across.x+s.y*across.y>0?s:{x:-s.x,y:-s.y}};
  // Di atas selangkangan sisi dalam selalu ketemu di garis tengah badan
  const Q=(q,t)=>{const a=t*n<1.05?across:arah(t),p=add(f(t),t*n<2?(m=>{const e=ease(1,2,t*n);return unit(mix(across,m,e))})(arah(t)):a,sd*w(t)*(1-2*q));return p};
  kaki.push({Q,sd,n})}
 const ts=[...steps(26)].slice(0,-1).concat(.99,1);
 if(rok){const[a,c]=kaki,u=(q,t)=>{const v=t*.62,l=a.Q(0,v),r=c.Q(0,v);return add(mix(l,r,q),across,(2*q-1)*U*.12*t)};grid([-.2,...INTI,1.2],ts,u,(q,t)=>q<0||q>1?-.001:q===0||q===1||t===1?0:1,q=>1-.22*Math.pow(Math.abs(2*Math.min(1,Math.max(0,q))-1),3),texC.kiri,7,(q,t)=>[Math.min(1,Math.max(0,q)),t]);return}
 const jp=q=>Math.min(1,Math.max(0,q)),pan=sd=>(sd<0)===front?texC.kiri:texC.kanan;
 if(!bare)for(const{Q,sd}of kaki)grid([-.7,-.35,-.1,.1,.5,.9,1.3,1.8],ts,Q,(q,t)=>t===1?0:-.001,q=>1-.25*Math.pow(1-jp(q),3),pan(sd),7,(q,t)=>[jp(q),t]); // nutup celana asli
 for(const{Q,sd,n}of kaki){
  grid([0,.04,.12,.3,.5,.7,.88,.97,1],ts,Q,(q,t)=>q===0||t===1?0:q===1&&t*n>1.9?0:1,(q,t)=>{const c=Math.min(1,Math.max(0,q)),m=t*n;return(1-.3*Math.pow(1-c,3))*(m>1.6?1-.3*Math.pow(c,3)*ease(1.6,2.3,m):1)},pan(sd),7)}
 // Tangan di depan paha tetap di atas celana
 for(const ids of[L,R]){const E=k[ids[1]],Wr=k[ids[2]];if(Wr.s<.25||E.s<.2)continue;const d=sub(Wr,hm);if(Math.abs(d.x*across.x+d.y*across.y)>HW*1.7||d.x*down.x+d.y*down.y<-tl*.35)continue;const u=spline([mix(E,Wr,.45),Wr,add(Wr,sub(Wr,E),.42)]);grid(RIB,steps(10),(q,t)=>add(u(t),side(u,t),(q-.5)*U*(.15+.13*ease(.45,.7,t))),soft,null,[1,1,1,1],5)}}

function kerah(P,down,across,U,sm,long,top,ms){
 const jenis=cur.kind==='kemejapd'?'kemeja':cur.kind,c=rgb(cur.neck||cur.color).map(v=>v/255),gelap=c.map(v=>v*.8),nd=!ms||ms.bare?(cur.kind==='tanktop'?.24:.1):Math.min(.42,Math.max(.02,ms.neck)),bawah=add(sm,down,U*nd),nr=U*(cur.kind==='tanktop'?.25:.2),naik=U*(nd+.13),el=(a,f)=>add(add(add(bawah,down,-naik),across,Math.cos(a)*nr*f),down,Math.sin(a)*naik*f+(f-1)*U*.0),arc=f=>t=>el(.02+t*(Math.PI-.04),f);
 // Titik tengah dada di v berapa, supaya jalur mulai persis di bawah leher
 let v0=.02;for(let i=0;i<24;i++){const p=P(.5,v0),q=sub(p,bawah);if(q.x*down.x+q.y*down.y>=0)break;v0+=.02}
 if(tex.jalur){const v1=jenis==='polo'?v0+.2:jenis==='halfzip'?v0+.34:.985,w=U*(jenis==='polo'||jenis==='kemeja'||jenis==='cardigan'?.085:jenis==='denimjk'?.1:.07);grid([0,.12,.88,1],steps(10),(q,t)=>add(P(.5,(jenis==='cardigan'?Math.max(v0,.36):v0)+(v1-(jenis==='cardigan'?Math.max(v0,.36):v0))*t),across,(q-.5)*w),soft,null,tex.jalur,4)}
const di=(x,y)=>add(add(bawah,across,x*U),down,y*U);
 if(['polo','kemeja','denimjk'].includes(jenis))for(const m of[-1,1]){ // dua daun kerah, dari samping leher ke ujung lancip
  const dlm=t=>di(m*(.205*Math.cos(t*Math.PI/2)+.008),-(nd+.12)*(1-Math.sin(t*Math.PI/2))),luar=t=>di(m*(.285-.125*t+.03*Math.sin(t*Math.PI)),-(nd+.06)+(nd+.19)*t);
  ribbon(t=>add(luar(t),down,U*.012),U*.05,[0,0,0,.22],10);
  grid([0,.06,.5,.94,1],[0,.03,...steps(10).slice(1,-1),.97,1],(q,t)=>mix(dlm(t),luar(t),q),(q,t)=>q===1||t===0||t===1?0:1,(q,t)=>.84+.16*q,[...c,1],4);
  ribbon(luar,U*.014,[0,0,0,.3],10);ribbon(t=>mix(dlm(1),luar(1),t),U*.014,[0,0,0,.35],6)}
 else if(jenis==='blazer'||jenis==='cardigan')for(const m of[-1,1]){ // bukaan V, blazer pakai kerah lebar
  const dl=t=>di(m*(.21*(1-t)+.004),-(nd+.12)+(nd+.12+.42)*t),lb=jenis==='blazer'?.12:.035,lu=t=>di(m*(.21*(1-t)+.004+lb*Math.sin(Math.min(1,t*1.15+.12)*Math.PI)**.6),-(nd+.12)+(nd+.12+.42)*t);
  if(m<0)grid([0,.5,1],steps(8),(q,t)=>mix(di(-.21*(1-t),-(nd+.12)+(nd+.54)*t),di(.21*(1-t),-(nd+.12)+(nd+.54)*t),q),(q,t)=>t===1?0:1,null,[.93,.93,.92,1],4);
  grid([0,.06,.5,.94,1],steps(12),(q,t)=>mix(dl(t),lu(t),q),(q,t)=>q===1||t===1?0:1,(q)=>.8+.14*q,[...c,1],4);ribbon(lu,U*.014,[0,0,0,.35],12)}
 else if(jenis==='hoodie'){ribbon(arc(1.12),t=>U*(.17+.04*Math.sin(t*Math.PI)),[...c.map(v=>v*.9),1],20);ribbon(arc(1.5),U*.022,[0,0,0,.3],20);for(const m of[-1,1])ribbon(t=>di(m*(.07+.015*t),.05+.28*t),U*.018,[.93,.93,.9,1],6)}
 else if(jenis==='jaket'||jenis==='halfzip'){ribbon(arc(1.0),t=>U*(.12+.03*Math.sin(t*Math.PI)),[...c.map(v=>v*.86+.03),1],20);ribbon(arc(1.3),U*.02,[0,0,0,.3],20);ribbon(arc(.72),U*.02,[0,0,0,.25],20)}
 else{const w=jenis==='sweater'?.075:jenis==='tanktop'?.03:.05;ribbon(arc(1.08),U*w,[...(cur.neck?c:gelap),1],20);ribbon(arc(1.08+w*3.2),U*.018,[0,0,0,.22],20)}}

// ---------- Baca badan ----------
async function infer(){const o=tf.tidy(()=>model.execute(tf.browser.fromPixels(small).toInt().expandDims(0)));try{return await o.data()}finally{o.dispose()}}
async function pose(w,h,mirror){const s=192/Math.max(w,h),ox=(192-w*s)/2,oy=(192-h*s)/2,d=await infer(),k=Array.from({length:17},(_,i)=>{const x=(d[i*3+1]*192-ox)/s;return{x:mirror?w-x:x,y:(d[i*3]*192-oy)/s,s:d[i*3+2]}});k.mirror=mirror;return k}
function ambil(src,w,h){const s=192/Math.max(w,h);sx.fillStyle='#000';sx.fillRect(0,0,192,192);sx.drawImage(src,(192-w*s)/2,(192-h*s)/2,w*s,h*s);if(seg||pekerja)mx.drawImage(src,0,0,256,256)}
const kat=new Uint8Array(65536),peta=new Uint8Array(262144);
// 0 latar, 1 rambut, 2 kulit badan, 3 kulit muka, 4 baju, 5 lainnya
function kelas(t){let ok=false;seg.segmentForVideo(mid,t,r=>{
  if(r.categoryMask){const a=r.categoryMask.getAsUint8Array();if(a.length===65536){kat.set(a);ok=true}}
  else if(r.confidenceMasks?.length===6){const M=r.confidenceMasks.map(m=>m.getAsFloat32Array());if(M[0].length===65536){for(let i=0;i<65536;i++){let b=0;for(let j=1;j<6;j++)if(M[j][i]>M[b][i])b=j;kat[i]=b}ok=true}}});
 if(Live.rusak&&!pekerja)kat.fill(0);if(!ok)throw Error('peta')}
// Peta masuk akal kalau di tengah badan memang kebaca orang, bukan latar semua.
function wajar(k,W,H,mir){const b=badan(k);let n=0,o=0;for(let i=1;i<8;i++)for(let j=-1;j<=1;j++){const p=add(add(b.sm,b.down,b.tl*i*.1),b.across,j*b.sw*.2),x=(mir?1-p.x/W:p.x/W)*256|0,y=p.y/H*256|0;if(x>=0&&y>=0&&x<256&&y<256){n++;o+=kat[y*256+x]>0}}return!n||o/n>.4}
let sinar={avg:.4,lum:.5,tint:[1,1,1],neck:.1,bare:0};
function bentuk(k,W,H,mir,ke,lama){
 for(let i=0,j=0;i<65536;i++,j+=4){const c=kat[i];peta[j]=c===4||c===5?255:0;peta[j+1]=c===2?255:0;peta[j+2]=c===1||c===3?255:0;peta[j+3]=255}
 const b=badan(k),at=p=>{const x=(mir?1-p.x/W:p.x/W)*256|0,y=p.y/H*256|0;return x<0||y<0||x>255||y>255?-1:kat[y*256+x]};
 // Batas leher baju asli: turun dari bahu tengah sampai ketemu kain
 let nk=null;for(let i=-20;i<45;i++){const d=i/60;if(at(add(b.sm,b.down,b.U*d))===4&&at(add(b.sm,b.down,b.U*(d+.04)))===4){nk=d;break}}
 let n=0,c=0;for(let i=1;i<8;i++)for(let j=-3;j<=3;j++){const q=at(add(add(b.sm,b.down,b.tl*(.12+i*.1)),b.across,j*b.sw*.13));if(q>=0){n++;c+=q===4}}
 const s=sinar,isi=n?c/n:0;s.bare=s.bare?(isi>.5?0:1):(isi<.28?1:0);if(nk!==null&&!s.bare)s.neck+=(nk-s.neck)*(ke?.25:1);
 if(ke%6===0){tx.drawImage(mid,0,0,32,32);const a=tx.getImageData(0,0,32,32).data;let R=0,Gg=0,Bb=0,cs=0,cn=0;for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4,l=(a[i]*.3+a[i+1]*.59+a[i+2]*.11)/255;R+=a[i];Gg+=a[i+1];Bb+=a[i+2];if(kat[(y*8+4)*256+x*8+4]===4&&y/32<b.hm.y/H){cs+=l;cn++}}
  const m=(R+Gg+Bb)/3||1,e=ke?.35:1,q=v=>1+(v/m-1)*.45;s.lum+=(m/1024/255-s.lum)*e;if(cn>6)s.avg+=(cs/cn-s.avg)*e;s.tint=[q(R),q(Gg),q(Bb)]}
 return{tex:gpuTex(peta,lama,256,256),b,...s}}

// ---------- Antrean hasil dan gambar ----------
let hasil=[],bingkai=[],telat=120,bekas=[],minta=null;
const foto1=()=>new Promise(ok=>{minta=ok}); // minta satu gambar yang persis sama dengan yang masuk ke layar
function halus(n){const o=hasil.at(-1)?.k;if(!o)return n;const u=Math.max(20,len(sub(n[5],n[6]))),k=n.map((p,i)=>{const m=len(sub(p,o[i]))/u,e=Math.min(1,.35+m*7);return{x:o[i].x+(p.x-o[i].x)*e,y:o[i].y+(p.y-o[i].y)*e,s:o[i].s+(p.s-o[i].s)*.5}});k.mirror=n.mirror;return k}
function saat(t){ // posisi badan tepat di waktu t
 const i=hasil.findIndex(h=>h.t>=t);if(i<=0){const h=i===0?hasil[0]:hasil.at(-1);return h&&{k:h.k,m:h.m}}
 const a=hasil[i-1],b=hasil[i],f=(t-a.t)/(b.t-a.t||1),k=a.k.map((p,j)=>({x:p.x+(b.k[j].x-p.x)*f,y:p.y+(b.k[j].y-p.y)*f,s:Math.min(p.s,b.k[j].s)}));k.mirror=a.k.mirror;return{k,m:f<.5?a.m:b.m}}
const seen=k=>k[5].s>.3&&k[6].s>.3,ready=v=>v.readyState>=2&&v.videoWidth&&!document.hidden,nap=ms=>new Promise(r=>setTimeout(r,ms));
async function look(my,v){let miss=0,ke=0,lalu=0,peta0=null,tunda=0;
 const simpanPeta=(k,W,H)=>{if(!wajar(k,W,H,true)){if(++kosongKe>=4){peta0=null;return naik()}return}kosongKe=0;if(peta0)bekas.push(peta0.tex);peta0=bentuk(k,W,H,true,ke++,bekas.length>7?bekas.shift():null)};
 while(my===run){
  const t=await Promise.race([foto1(),nap(500)]);if(my!==run)return;if(!t)continue;
  const W=v.videoWidth,H=v.videoHeight,t0=performance.now();let ok=false;
  if(seg&&tunda--<=0)try{kelas(t0);ok=true}catch(e){console.warn(e);await naik()}
  const t1=performance.now();if(ok&&t1-t0>45)tunda=Math.min(4,(t1-t0)/40|0); // peta berat: jangan tiap gambar
  const kirim=pekerja&&!sibuk?await createImageBitmap(mid).catch(()=>null):null,raw=await pose(W,H,true);if(my!==run)return;const t2=performance.now();
  if(seen(raw)){miss=0;const k=halus(raw);if(ok)simpanPeta(k,W,H);
   if(kirim&&pekerja){sibuk=true;const w=pekerja;w.onmessage=({data})=>{sibuk=false;if(w!==pekerja||my!==run)return;Live.msPeta=Math.round(performance.now()-t0);if(data.a?.length===65536){kat.set(data.a);simpanPeta(k,W,H)}else naik()};w.postMessage({b:kirim,t:t0},[kirim])}
   hasil.push({t,k,m:peta0});while(hasil.length>6)hasil.shift();say('')}
  else{kirim?.close();if(++miss>6){hasil=[];say('Mundur dikit sampai kepala, bahu, dan pinggang lu kelihatan.')}}
  Live.ms=[Math.round(t1-t0),Math.round(t2-t1)];const now=performance.now(),mau=(now-t)+(lalu?now-lalu:60);lalu=now;telat+=(Math.min(280,Math.max(70,mau+12))-telat)*.12;
  }}
function paint(my,v){
 const c=$('view');let last=performance.now(),fr=0,t0=last,vt=-1;
 const step=()=>{if(my!==run)return;const T=performance.now(),dt=Math.min(.1,(T-last)/1000);last=T;
  if(ready(v)){
   if(v.currentTime!==vt){vt=v.currentTime;const b=bingkai.length>=12?bingkai.shift():{};b.tex=gpuTex(v,b.tex);b.t=T;b.w=v.videoWidth;b.h=v.videoHeight;bingkai.push(b);if(minta){ambil(v,b.w,b.h);const f=minta;minta=null;f(T)}}
   const td=T-(hasil.length?telat:0);let f=bingkai[0];for(const b of bingkai)if(b.t<=td)f=b;
   const s=hasil.length?saat(f.t):null;dress(f,s?.k,s?.m,true,dt);c.style.opacity=1}
  if(++fr===30){Live.fps=Math.round(30000/(T-t0));fr=0;t0=T;$('info').textContent=`${Live.fps} fps, ${Live.ms} ms, peta ${Live.seg||'?'}${Live.seg==='CPU'?' '+(Live.msPeta||0)+' ms':''}, telat ${telat|0}`}
  requestAnimationFrame(step)};requestAnimationFrame(step)}
async function camera(){
 stop();const my=run;$('bfoto').hidden=true;$('bkam').hidden=true;$('cam0').hidden=false;
 let s;
 try{if(!navigator.mediaDevices?.getUserMedia)throw{name:'NotAllowedError'};say('Izinin kamera dulu ya.');s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:960},height:{ideal:720},frameRate:{ideal:30}}})}
 catch(e){if(my!==run)return;say(e?.name==='NotFoundError'?'Kameranya nggak ketemu di perangkat ini.':e?.name==='NotReadableError'?'Kameranya lagi dipakai aplikasi lain. Tutup dulu, terus coba lagi.':'Kamera belum bisa dipakai. Izinin kameranya, atau buka link ini langsung di Safari atau Chrome.');$('bkam').hidden=false;$('bfoto').hidden=!bodyImg;return}
 if(my!==run){s.getTracks().forEach(t=>t.stop());return}
 stream=s;const v=$('cam0');v.srcObject=s;await v.play().catch(()=>{});
 try{await engine();gpu()}catch{if(my===run){stop();say('Mesin pelacak badan gagal dimuat. Cek internet, terus coba lagi.');$('bkam').hidden=false}return}
 if(my!==run)return;say('');paint(my,v);look(my,v).catch(e=>{console.error(e);if(my===run){stop();say('Mode live berhenti. Coba nyalain lagi.');$('bkam').hidden=false}})}
let still=null;
async function photo(){
 stop();const my=run;say('Lagi masang baju ke foto...');
 try{await engine();const im=await image(bodyImg);if(my!==run)return;$('cam0').hidden=true;const W=im.width,H=im.height;ambil(im,W,H);
  if(seg)try{kelas(performance.now())}catch{seg=null}const k=await pose(W,H,false);if(my!==run)return;
  $('bkam').hidden=false;$('bfoto').hidden=true;const f={tex:gpuTex(im),w:W,h:H},ok=seen(k),m=ok&&seg&&wajar(k,W,H,false)?bentuk(k,W,H,false,0):null;
  still=()=>dress(f,ok?k:null,m,false,0);still();$('view').style.opacity=1;say(ok?'':'Badannya belum kebaca di foto ini.')}
 catch(e){console.error(e);if(my===run){say('Foto ini belum bisa dipakai.');$('bkam').hidden=false}}}
function stop(){run++;minta=null;still=null;hasil=[];hem=null;for(const b of bingkai)G?.gl.deleteTexture(b.tex);bingkai=[];stream?.getTracks().forEach(t=>t.stop());stream=null;$('cam0').srcObject=null;$('view').style.opacity=0}
function thumbs(){const b=$('rack'),p=rak==='atas'?cur:cel,buatT=(g,isi)=>{const e=document.createElement('button');e.innerHTML=isi;e.type='button';e.setAttribute('aria-label',g?g.name:'Baju asli');e.setAttribute('aria-pressed',g===p);e.onclick=()=>wear(rak,g?.id).then(()=>still?.());return e};
 b.replaceChildren(buatT(null,'<span class="asli">Baju asli</span>'),...items[rak].map(g=>buatT(g,Baju.img(g))));document.querySelectorAll('[data-rs]').forEach(e=>{e.setAttribute('aria-pressed',e.dataset.rs===rak);e.onclick=()=>{rak=e.dataset.rs;thumbs()}});
 $('lname').textContent=[cur,cel].filter(Boolean).map(g=>g.name).join(' + ')||'Baju asli';b.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center'})}
async function open(L,body,sh){items={atas:L.atas,bawah:L.bawah};bodyImg=body;if(sh)shape=sh;rak='atas';$('live').showModal();try{gpu();wear('atas',L.a);wear('bawah',L.b)}catch{say('Browser ini belum bisa ngegambar baju live.');return}camera()}
addEventListener('DOMContentLoaded',()=>{$('lx').onclick=()=>$('live').close();$('live').onclose=stop;$('bkam').onclick=camera;$('bfoto').onclick=photo;$('size').oninput=()=>still?.();
 $('view').addEventListener('webglcontextlost',e=>{e.preventDefault();G=null;tex=texC=null;bingkai=[];hasil=[];bekas=[]});$('view').addEventListener('webglcontextrestored',()=>{if($('live').open)Promise.all([wear('atas',cur?.id),wear('bawah',cel?.id)]).then(()=>still?.())})});
addEventListener('pagehide',()=>stream&&$('live').close());
return{open}})();
