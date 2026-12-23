// Coba live: video tampil langsung, pelacak badan (MoveNet) jalan terpisah, baju digambar WebGL di lapisan atas.
// Live.open(atasan, id, fotoBadan, {dada, pinggang}) membuka dialog #live. Live.full(id) opsional: foto ukuran penuh.
window.Live=(()=>{
const $=i=>document.getElementById(i),mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const add=(p,q,k=1)=>({x:p.x+q.x*k,y:p.y+q.y*k}),sub=(p,q)=>({x:p.x-q.x,y:p.y-q.y}),mix=(p,q,t)=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t}),len=p=>Math.hypot(p.x,p.y),unit=p=>{const l=len(p)||1;return{x:p.x/l,y:p.y/l}};
const image=s=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error('gambar'));i.src=s});
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const script=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=()=>{e.remove();no(Error('mesin'))};document.head.append(e)});
let model,loading,stream=null,run=0,items=[],cur=null,tex=null,lum=.6,bodyImg='',shape={dada:1,pinggang:1};
const small=mk(192,192),sx=small.getContext('2d'),lit=mk(24,24),litx=lit.getContext('2d',{willReadFrequently:true});

function engine(){return loading??=(async()=>{
 if(!window.tf)await script('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.es2017.min.js');
 await tf.ready();
 model=await tf.loadGraphModel('movenet/model.json',{onProgress:p=>say(`Nyiapin pelacak badan ${Math.round(p*100)}%`)});
 say('Sebentar, lagi pemanasan...');await infer(); // kompilasi shader di awal, bukan pas lagi gerak
})().catch(e=>{loading=null;throw e})}
const say=t=>{$('lmsg').textContent=t};

// Potong logo dari foto, buang warna kain di sekelilingnya.
async function logo(g){
 const l=g.logo;if(!l)return null;
 const im=await image((await Live.full?.(g.id))||g.img),w=Math.max(4,l.w*im.width|0),h=Math.max(4,l.h*im.height|0),c=mk(w,h),x=c.getContext('2d',{willReadFrequently:true});
 x.drawImage(im,l.x*im.width,l.y*im.height,w,h,0,0,w,h);
 const d=x.getImageData(0,0,w,h),a=d.data,edge=[[],[],[]];
 for(let i=0;i<w;i++)for(let k=0;k<3;k++)edge[k].push(a[i*4+k]);
 const keys=[edge.map(e=>e.sort((p,q)=>p-q)[e.length>>1]),rgb(g.color)];if(g.pat==='garis'||g.pat==='kotak')keys.push(rgb(g.accent));
 for(let i=0;i<a.length;i+=4){const m=Math.min(...keys.map(k=>Math.hypot(a[i]-k[0],a[i+1]-k[1],a[i+2]-k[2])));a[i+3]=255*Math.min(1,Math.max(0,(m-45)/40))}
 x.putImageData(d,0,0);return c}

function cloth(g,w,h,scale){
 const c=mk(w,h),x=c.getContext('2d'),gap=(g.gap||.1)*h*scale;x.fillStyle=g.color;x.fillRect(0,0,w,h);x.fillStyle=g.accent;
 if(g.pat==='garis')for(let y=gap*.6;y<h;y+=gap)x.fillRect(0,y,w,gap*.23);
 if(g.pat==='kotak'){x.globalAlpha=.55;for(let y=0;y<h;y+=gap)x.fillRect(0,y,w,gap*.18);for(let i=0;i<w;i+=gap)x.fillRect(i,0,gap*.18,h);x.globalAlpha=1}
 return c}
function shade(c,torso){
 const x=c.getContext('2d'),w=c.width,h=c.height,s=x.createLinearGradient(0,0,w,0);
 for(let i=0;i<=12;i++){const u=i/12,d=Math.abs(u-.46)*2,v=.06-.36*d**2.4;s.addColorStop(u,v>0?`rgba(255,255,255,${v})`:`rgba(0,0,0,${-v})`)}
 x.fillStyle=s;x.fillRect(0,0,w,h);
 if(torso){ // lipatan halus: digambar kecil lalu dibesarin supaya buram alami
  const f=mk(24,30),y=f.getContext('2d');y.lineCap='round';
  for(const[a,b,e,g]of[[3,7,8,13],[21,7,16,13],[4,19,10,24],[20,18,14,24],[8,27,15,25]])for(const[o,col]of[[0,'rgba(0,0,0,.1)'],[1.6,'rgba(255,255,255,.055)']]){y.strokeStyle=col;y.lineWidth=1.5;y.beginPath();y.moveTo(a,b+o);y.quadraticCurveTo((a+e)/2,(b+g)/2+1.5+o,e,g+o);y.stroke()}
  x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(f,0,0,w,h)}
 x.fillStyle='rgba(0,0,0,.16)';x.fillRect(0,h*.965,w,h*.004);return c}
async function build(g){
 const W=540,H=660,t=cloth(g,W,H,1),plain=shade(cloth(g,W,H,1),true),l=await logo(g).catch(()=>null);
 if(l){const w=(g.logo.s||.16)*W,h=w*l.height/l.width;t.getContext('2d').drawImage(l,(g.logo.u??.5)*W-w/2,(g.logo.v??.35)*H-h/2,w,h)}
 return{front:shade(t,true),back:plain,sleeve:shade(cloth(g,200,320,2),false)}}
async function wear(id){cur=items.find(x=>x.id===id)||items[0];thumbs();const g=cur,t=await build(g);if(cur!==g)return;for(const k in t)t[k]=gpuTex(t[k]);if(tex)for(const k in tex)G?.gl.deleteTexture(tex[k]);tex=t}

// ---------- WebGL ----------
let G=null;
function gpu(){
 if(G)return G;
 const o={alpha:true,premultipliedAlpha:true,antialias:true},c=$('view'),gl=c.getContext('webgl2',o)||c.getContext('webgl',o);if(!gl)throw Error('webgl');
 const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);return s},p=gl.createProgram();
 gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec4 p;attribute vec2 q;uniform vec2 r;varying vec2 uv,sp;varying vec2 k;void main(){uv=p.zw;k=q;sp=p.xy/r;gl_Position=vec4(sp.x*2.-1.,1.-sp.y*2.,0.,1.);}'));
 gl.attachShader(p,sh(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 uv,sp;varying vec2 k;uniform sampler2D t,l;uniform vec4 c;uniform float m,d;void main(){vec3 b=mix(c.rgb,texture2D(t,uv).rgb,m);float g=.68+.64*texture2D(l,sp).r;float a=c.a*k.x;gl_FragColor=vec4(min(b*g*d*k.y,1.)*a,a);}'));
 gl.linkProgram(p);gl.useProgram(p);
 const u={};for(const n of['r','t','l','c','m','d'])u[n]=gl.getUniformLocation(p,n);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 const P=gl.getAttribLocation(p,'p'),Q=gl.getAttribLocation(p,'q');gl.enableVertexAttribArray(P);gl.enableVertexAttribArray(Q);gl.vertexAttribPointer(P,4,gl.FLOAT,false,24,0);gl.vertexAttribPointer(Q,2,gl.FLOAT,false,24,16);
 gl.uniform1i(u.t,0);gl.uniform1i(u.l,1);gl.enable(gl.BLEND);
 G={gl,u};litx.fillStyle='#808080';litx.fillRect(0,0,24,24);G.light=gpuTex(lit);return G}
function gpuTex(c,old){const{gl}=gpu(),t=old||gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
 for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
// Kisi titik: P(u,v) posisi, A(u,v) keburaman pinggir, S(u,v) gelap terang. fill: tekstur atau [r,g,b,a].
function grid(us,vs,P,A,S,fill,mode){
 const{gl,u}=G,n=us.length,m=vs.length,d=new Float32Array(n*m*6),ix=new Uint16Array((n-1)*(m-1)*6);let i=0,j=0;
 for(const v of vs)for(const q of us){const p=P(q,v);d[i++]=p.x;d[i++]=p.y;d[i++]=q;d[i++]=v;d[i++]=A?A(q,v):1;d[i++]=S?S(q,v):1}
 for(let y=0;y<m-1;y++)for(let x=0;x<n-1;x++){const a=y*n+x;ix[j++]=a;ix[j++]=a+1;ix[j++]=a+n;ix[j++]=a+1;ix[j++]=a+n+1;ix[j++]=a+n}
 const B={over:[gl.ONE,gl.ONE_MINUS_SRC_ALPHA],hole:[gl.ZERO,gl.ONE_MINUS_SRC_ALPHA],under:[gl.ONE_MINUS_DST_ALPHA,gl.ONE],atop:[gl.DST_ALPHA,gl.ONE_MINUS_SRC_ALPHA]}[mode];gl.blendFunc(B[0],B[1]);
 const col=Array.isArray(fill);gl.uniform1f(u.m,col?0:1);gl.uniform4fv(u.c,col?fill:[1,1,1,1]);if(!col){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fill)}
 gl.bufferData(gl.ARRAY_BUFFER,d,gl.STREAM_DRAW);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STREAM_DRAW);gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0)}
const steps=n=>Array.from({length:n+1},(_,i)=>i/n),ease=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const US=[0,.035,.1,.2,.32,.44,.56,.68,.8,.9,.965,1],fine=n=>[...steps(n).slice(0,-1),.99,1],VS=fine(18),RIB=[0,.22,.5,.78,1],soft=q=>q===0||q===1?0:1;
// Kurva mulus lewat titik-titik sendi
function spline(p){const n=p.length-1,g=i=>p[Math.min(n,Math.max(0,i))];return t=>{const f=Math.min(n-1e-4,Math.max(0,t*n)),i=f|0,u=f-i,a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),h=k=>.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u*u*u);return{x:h('x'),y:h('y')}}}
const side=(f,t)=>{const d=unit(sub(f(Math.min(1,t+.03)),f(Math.max(0,t-.03))));return{x:d.y,y:-d.x}};
const ribbon=(f,w,fill,mode,n=12)=>grid(RIB,steps(n),(q,t)=>add(f(t),side(f,t),(q-.5)*w),soft,null,fill,mode);
const K=[0,0,0,1];let hem=null;

function dress(k,W,H,dt){
 const{gl,u}=gpu(),cv=$('view'),r=Math.min(1,800/Math.max(W,H)),cw=Math.round(W*r),ch=Math.round(H*r);
 if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch}
 gl.viewport(0,0,cw,ch);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(!k||!tex)return;
 gl.uniform2f(u.r,W,H);gl.uniform1f(u.d,1-Math.min(.5,Math.max(0,.55-lum)*.9));gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,G.light);
 // Tampak depan: bahu kiri orang (5) ada di sisi kanan gambar, kecuali kamera di-mirror.
 const front=k.mirror?k[5].x<k[6].x:k[5].x>k[6].x,L=k[5].x<k[6].x?[5,7,9]:[6,8,10],R=L[0]===5?[6,8,10]:[5,7,9];
 const A=k[L[0]],B=k[R[0]],sm=mix(A,B,.5),sw=len(sub(B,A)),hipOk=k[11].s>.25&&k[12].s>.25;
 let across=unit(sub(B,A)),down={x:-across.y,y:across.x},hm=hipOk?mix(k[11],k[12],.5):add(sm,down,sw*1.45);
 if(len(sub(hm,sm))<sw*.6)hm=add(sm,down,sw*1.45);
 down=unit(sub(hm,sm));const tl=len(sub(hm,sm)),U=Math.max(sw,tl*.55),z=1.08*$('size').value,fit=({slim:.05,regular:.12,loose:.22}[cur.fit]??.12);
 // Ujung baju ikut badan lewat pegas, jadi kainnya berayun sedikit waktu gerak.
 if(!hem||!dt||len(sub(hem.p,hm))>U)hem={p:hm,v:{x:0,y:0}};
 else for(let i=0;i<2;i++){const h=Math.min(.05,dt)/2;hem.v=add(hem.v,add({x:(hm.x-hem.p.x)*190,y:(hm.y-hem.p.y)*190},hem.v,-17),h);hem.p=add(hem.p,hem.v,h)}
 let sway=sub(hem.p,hm);const sl=len(sway),mx=U*(.05+fit*.5);if(sl>mx)sway={x:sway.x*mx/sl,y:sway.y*mx/sl};
 const hw=Math.max(hipOk?len(sub(k[11],k[12])):0,sw*.62)/2,a0=sw/2+U*.12*z,b0=(sw/2+U*.05*z)*(1+(shape.dada-1)*.6),h0=(hw+U*(.13+fit)*z)*shape.pinggang,half=v=>v<.3?a0+(b0-a0)*ease(0,.3,v):b0+(h0-b0)*ease(.2,1,v);
 const top=add(sm,down,-U*.07),long=(tl*1.17+U*.07)*(.75+.25*z);
 const P=(q,v)=>{const s=2*q-1,t=Math.abs(s),rise=Math.pow(1-t,.75)*U*.2*Math.max(0,1-v*3.2)-U*.035*ease(.75,1,t)*Math.max(0,1-v*6),sag=v>.8?U*.03*(1-s*s)*(v-.8)*5:0;return add(add(add(top,down,v*long-rise+sag),across,s*half(v)),sway,v*v)};
 grid(US,VS,P,(q,v)=>soft(q)*(v===1?0:1),null,front?tex.front:tex.back,'over');
 // Lubang leher
 const nc=add(top,down,-U*.14),nr=Math.min(U*.23,sw*.32),nd=front?U*.2:U*.1,el=(a,f)=>add(add(nc,across,Math.cos(a)*nr*f),down,Math.sin(a)*nd*f);
 grid(steps(28),[0,.9,1],(q,v)=>el(q*Math.PI*2,v*1.04),(q,v)=>v===1?0:1,null,K,'hole');
 grid(RIB,[0,1],(q,v)=>add(add(nc,across,(2*q-1)*nr*1.02),down,-v*U*.45),soft,null,K,'hole');
 const nk=rgb(cur.neck||cur.color).map(v=>v/255),arc=f=>t=>el(.1+t*(Math.PI-.2),f);
 ribbon(arc(1.24),U*.07,[0,0,0,.28],'atop',20);ribbon(arc(1.1),U*.062,[...nk,1],'over',20);
 // Lengan: lengan asli di depan badan tetap kelihatan, lalu lengan baju digambar di atasnya.
 for(const[ids,sd]of[[L,-1],[R,1]]){
  const S=k[ids[0]],E=k[ids[1]].s>.2?k[ids[1]]:add(add(S,down,U*.75),across,sd*U*.12),okW=k[ids[2]].s>.2,Wr=okW?k[ids[2]]:add(E,sub(E,S),.85),lng=cur.len==='panjang';
  const end=lng?mix(E,Wr,.94):mix(S,E,.74),hand=add(Wr,sub(Wr,E),.35);
  if(!lng)ribbon(spline(okW?[end,E,hand]:[end,E]),U*.25,K,'hole');else if(okW)ribbon(spline([end,hand]),U*.25,K,'hole',4);
  const f=spline(lng?[S,mix(S,E,.5),E,mix(E,Wr,.5),end]:[S,mix(S,end,.5),end]),w1=U*(lng?.12+fit*.2:.2+fit*.3)*z*(1+(shape.dada-1)*.5);
  // Pangkal lengan nyambung ke ujung bahu dan ketiak, lalu pelan-pelan ngikutin lengan.
  const out=P(sd<0?.02:.98,.02),pit=P(sd<0?.07:.93,.32),n=side(f,.45),mid=f(.45),sg=len(sub(add(mid,n,w1),out))<len(sub(add(mid,n,-w1),out))?1:-1;
  const Q=(q,t)=>{const w=w1+(lng?U*.07*(1-t):0),e=add(f(t),side(f,t),sg*w*(1-2*q));return t<.45?mix(mix(out,pit,q),e,ease(0,.45,t)):e};
  // Lengan masuk ke belakang badan baju, kecuali siku atau tangannya lagi nyilang di depan dada.
  const inside=p=>{const r=sub(p,top);return Math.abs(r.x*across.x+r.y*across.y)<half(.5)*.75},cross=inside(E)||lng&&okW&&inside(Wr);
  grid(US,fine(lng?20:12),Q,(q,t)=>soft(q)*(t===1?0:cross?ease(0,.2,t):1),(q,t)=>.86+.14*ease(0,.35,t),tex.sleeve,cross?'over':'under');
  ribbon(t=>mix(mix(out,pit,t),add(mix(out,pit,.5),across,-sd*U*.03),4*t*(1-t)*.6),U*.07,[0,0,0,.17],'atop',8)}
 return true}

// ---------- Pelacak badan ----------
async function infer(){const o=tf.tidy(()=>model.execute(tf.browser.fromPixels(small).toInt().expandDims(0)));try{return await o.data()}finally{o.dispose()}}
async function pose(src,w,h,mirror){
 const s=192/Math.max(w,h),dw=w*s,dh=h*s,ox=(192-dw)/2,oy=(192-dh)/2;
 sx.fillStyle='#000';sx.fillRect(0,0,192,192);sx.drawImage(src,ox,oy,dw,dh);
 const d=await infer();return Array.from({length:17},(_,i)=>{const x=(d[i*3+1]*192-ox)/s;return{x:mirror?w-x:x,y:(d[i*3]*192-oy)/s,s:d[i*3+2]}})}
// Cahaya ruangan di badan, dibaca sesekali aja, supaya kainnya ikut gelap terang aslinya.
function light(src,k,W,H,mirror){
 litx.save();if(mirror){litx.translate(24,0);litx.scale(-1,1)}litx.drawImage(src,0,0,24,24);litx.restore();
 const d=litx.getImageData(0,0,24,24),a=d.data,y=i=>(a[i]*.3+a[i+1]*.59+a[i+2]*.11)/255,p=[5,6,11,12].map(i=>k[i]),x0=Math.min(...p.map(q=>q.x))/W*24|0,x1=Math.max(...p.map(q=>q.x))/W*24|0,y0=Math.min(p[0].y,p[1].y)/H*24|0,y1=Math.max(p[2].y,p[3].y)/H*24|0;
 let t=0,n=0,all=0;for(let j=0;j<24;j++)for(let i=0;i<24;i++){const v=y((j*24+i)*4);all+=v;if(i>=x0&&i<=x1&&j>=y0&&j<=y1){t+=v;n++}}
 lum+=(all/576-lum)*.4;const avg=Math.max(.08,n?t/n:all/576);
 for(let i=0;i<a.length;i+=4){const v=Math.min(1.5,Math.max(.5,y(i)/avg));a[i]=a[i+1]=a[i+2]=127.5*(1+(v-1)*.45);a[i+3]=255}
 litx.putImageData(d,0,0);const s=mk(24,24),q=s.getContext('2d');q.drawImage(lit,0,0,8,8);q.imageSmoothingQuality='high';litx.drawImage(s,0,0,8,8,0,0,24,24);gpu();G.light=gpuTex(lit,G.light)}

// Hasil pelacak datang lebih jarang dari gambar layar: simpan posisi + kecepatan, lalu perkirakan posisi sekarang.
let track=null;
function feed(raw,t){
 if(!track){track={t,p:raw.map(p=>({...p,vx:0,vy:0})),d:raw.map(p=>({...p}))};return}
 const dt=Math.max(.01,(t-track.t)/1000),u=Math.max(20,len(sub(raw[5],raw[6])));track.t=t;
 track.p=track.p.map((o,i)=>{const n=raw[i],m=len(sub(n,o))/u,k=Math.min(.95,.3+m*4),x=o.x+(n.x-o.x)*k,y=o.y+(n.y-o.y)*k,g=Math.min(1,m*12);return{x,y,s:o.s+(n.s-o.s)*.4,vx:o.vx*.5+(x-o.x)/dt*.5*g,vy:o.vy*.5+(y-o.y)/dt*.5*g}})}
function now(t,dt){const a=Math.min(.12,Math.max(0,(t-track.t)/1000))*.8,k=1-Math.exp(-dt/.03);track.d=track.d.map((o,i)=>{const p=track.p[i];return{x:o.x+(p.x+p.vx*a-o.x)*k,y:o.y+(p.y+p.vy*a-o.y)*k,s:p.s}});track.d.mirror=true;return track.d}
const seen=k=>k[5].s>.3&&k[6].s>.3,ready=v=>v.readyState>=2&&v.videoWidth&&!document.hidden,nap=ms=>new Promise(r=>setTimeout(r,ms));

async function look(my,v){let miss=0,n=0;
 while(my===run){
  if(!ready(v)){await nap(100);continue}
  const W=v.videoWidth,H=v.videoHeight,t=performance.now(),raw=await pose(v,W,H,true);if(my!==run)return;const ms=performance.now()-t;Live.ms=Math.round(ms);
  if(seen(raw)){miss=0;if(n++%8===0)light(v,raw,W,H,true);feed(raw,t);say('')}
  else if(++miss>6){track=null;say('Mundur dikit sampai kepala, bahu, dan pinggang lu kelihatan.')}
  await nap(Math.max(6,45-ms,ms*.3))}} // sisain waktu buat HP bernapas
function paint(my,v){
 const c=$('view');let last=performance.now(),fr=0,t0=last,show=0;
 const step=t=>{if(my!==run)return;const T=performance.now(),dt=Math.min(.1,(T-last)/1000);last=T;
  if(ready(v)){const k=track&&now(T,dt);show+=((k?1:0)-show)*Math.min(1,dt*9);c.style.opacity=show;if(k)dress(k,v.videoWidth,v.videoHeight,dt)}
  if(++fr===30){Live.fps=Math.round(30000/(T-t0));fr=0;t0=T;if(location.hash==='#fps')$('lname').textContent=`${Live.fps} fps, lacak ${Live.ms} ms`}
  requestAnimationFrame(step)};requestAnimationFrame(step)}
async function camera(){
 stop();const my=run;$('bfoto').hidden=true;$('bkam').hidden=true;$('pic').hidden=true;$('cam0').hidden=false;
 let s;
 try{if(!navigator.mediaDevices?.getUserMedia)throw{name:'NotAllowedError'};say('Izinin kamera dulu ya.');s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:960},height:{ideal:720},frameRate:{ideal:30}}})}
 catch(e){if(my!==run)return;say(e?.name==='NotFoundError'?'Kameranya nggak ketemu di perangkat ini.':e?.name==='NotReadableError'?'Kameranya lagi dipakai aplikasi lain. Tutup dulu, terus coba lagi.':'Kamera belum bisa dipakai. Izinin kameranya, atau buka link ini langsung di Safari atau Chrome.');$('bkam').hidden=false;$('bfoto').hidden=!bodyImg;return}
 if(my!==run){s.getTracks().forEach(t=>t.stop());return}
 stream=s;const v=$('cam0');v.srcObject=s;await v.play().catch(()=>{});
 try{await engine();gpu()}catch{if(my===run){stop();say('Mesin pelacak badan gagal dimuat. Cek internet, terus coba lagi.');$('bkam').hidden=false}return}
 if(my!==run)return;say('');paint(my,v);look(my,v).catch(()=>{if(my===run){stop();say('Mode live berhenti. Coba nyalain lagi.');$('bkam').hidden=false}})}
let still=null;
async function photo(){
 stop();const my=run;say('Lagi masang baju ke foto...');
 try{await engine();const im=await image(bodyImg);if(my!==run)return;$('pic').src=bodyImg;$('pic').hidden=false;$('cam0').hidden=true;
  const k=await pose(im,im.width,im.height,false);if(my!==run)return;
  $('bkam').hidden=false;$('bfoto').hidden=true;if(!seen(k)){say('Badannya belum kebaca di foto ini.');return}
  light(im,k,im.width,im.height,false);$('view').style.opacity=1;still=()=>{dress(k,im.width,im.height,0)};still();say('')}
 catch{if(my===run){say('Foto ini belum bisa dipakai.');$('bkam').hidden=false}}}
function stop(){run++;still=null;track=null;hem=null;stream?.getTracks().forEach(t=>t.stop());stream=null;$('cam0').srcObject=null;$('view').style.opacity=0}
function thumbs(){const b=$('rack');b.replaceChildren(...items.map(g=>{const e=document.createElement('button'),i=new Image;i.loading='lazy';i.src=g.img;i.alt=g.name;e.type='button';e.setAttribute('aria-pressed',g===cur);e.onclick=()=>wear(g.id).then(()=>still?.());e.append(i);return e}));$('lname').textContent=cur.name;b.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center'})}
async function open(list,id,body,sh){items=list;bodyImg=body;if(sh)shape=sh;$('live').showModal();try{gpu();wear(id)}catch{say('Browser ini belum bisa ngegambar baju live.');return}camera()}
addEventListener('DOMContentLoaded',()=>{$('lx').onclick=()=>$('live').close();$('live').onclose=stop;$('bkam').onclick=camera;$('bfoto').onclick=photo;$('size').oninput=()=>still?.();
 $('view').addEventListener('webglcontextlost',e=>{e.preventDefault();G=null;tex=null});$('view').addEventListener('webglcontextrestored',()=>{if(cur&&$('live').open)wear(cur.id).then(()=>still?.())})});
addEventListener('pagehide',()=>stream&&$('live').close());
return{open}})();
