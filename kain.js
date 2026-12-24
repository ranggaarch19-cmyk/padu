// Dari foto baju (canvas persegi) ambil: warna, motif, potongan kain asli yang cahayanya udah diratain, dan logo.
// Kain.olah(canvas) -> {color, accent, pat, kain, kp, cap}. Kain.isi(ctx, item, w, h, ubin) ngecat bidang pakai kainnya.
window.Kain=(()=>{
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},ctx=c=>c.getContext('2d',{willReadFrequently:true});
const lum=(d,i)=>d[i]*.3+d[i+1]*.59+d[i+2]*.11,hex=q=>'#'+q.map(v=>Math.round(Math.min(255,Math.max(0,v))).toString(16).padStart(2,'0')).join('');
const gambar=s=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error('gambar'));i.src=s});
// Cahaya ditaksir dari versi yang sangat buram, terus dibagiin supaya bayangan tangan atau HP hilang.
function rata(src,x,y,s,n,tuju,sel=6){ // sel: seberapa halus taksiran cahayanya
 const c=mk(n,n),g=ctx(c);g.drawImage(src,x,y,s,s,0,0,n,n);const k=mk(sel,sel),q=ctx(k);q.imageSmoothingQuality='high';q.drawImage(c,0,0,sel,sel);
 const b=mk(n,n),h=ctx(b);h.imageSmoothingQuality='high';h.drawImage(k,0,0,n,n);
 const d=g.getImageData(0,0,n,n),a=d.data,l=h.getImageData(0,0,n,n).data,N=n*n;
 const awal=!tuju,mentah=awal&&a.slice();let terang=null;if(!tuju){ // warna di bagian yang kena cahaya, bukan yang ketutup bayangan
  const L=[];for(let i=0;i<l.length;i+=4)L.push(lum(l,i));const t=[...L].sort((p,q)=>p-q)[N*.55|0];tuju=[0,0,0];let m=0;terang=L.map(v=>v>=t);L.forEach((v,i)=>{if(v>=t){m++;for(let z=0;z<3;z++)tuju[z]+=l[i*4+z]}});tuju=tuju.map(v=>v/m)}
 const m=tuju[0]*.3+tuju[1]*.59+tuju[2]*.11;let bv=0,w=0;for(let i=0;i<l.length;i+=4)w+=lum(l,i)/N;for(let i=0;i<l.length;i+=4)bv+=(lum(l,i)-w)**2/N;
 for(let i=0;i<a.length;i+=4){const f=(w+8)/(lum(l,i)+8);for(let z=0;z<3;z++)a[i+z]*=Math.min(2.6,Math.max(.5,awal?f:(tuju[z]+5)/(l[i+z]+5)))}
 g.putImageData(d,0,0);return{c,a,m,w,bv,tuju,mentah,terang}}
// Pisahin baju dari latar: warna yang dominan di pinggir foto dianggap latar, sisanya yang nyambung ke tengah itu bajunya.
function cari(src){
 const n=72,c=mk(n,n),g=ctx(c);g.imageSmoothingQuality='high';g.drawImage(src,0,0,n,n);const a=g.getImageData(0,0,n,n).data,P=i=>[a[i*4],a[i*4+1],a[i*4+2]],D=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]),tepi=[];
 for(let i=0;i<n;i++)for(let j=0;j<4;j++)tepi.push(P(j*n+i),P((n-1-j)*n+i),P(i*n+j),P(i*n+n-1-j));
 let K=[0,.25,.5,.75,.99].map(f=>[...tepi].sort((p,q)=>p[0]+p[1]+p[2]-q[0]-q[1]-q[2])[f*(tepi.length-1)|0]),B=[];
 for(let t=0;t<8;t++){B=K.map(()=>[]);for(const p of tepi){let b=0;K.forEach((k,i)=>{if(D(p,k)<D(p,K[b]))b=i});B[b].push(p)}K=K.map((k,i)=>B[i].length?[0,1,2].map(z=>B[i].reduce((s,p)=>s+p[z],0)/B[i].length):k)}
 const latar=K.filter((_,i)=>B[i].length>tepi.length*.12),on=new Uint8Array(n*n),S=new Uint8Array(n*n);for(let i=0;i<n*n;i++)on[i]=latar.every(k=>D(P(i),k)>38);
 let best=null;for(let i=0;i<n*n;i++)if(on[i]&&!S[i]){const q=[i],b=[n,n,0,0];let m=0,t=0;S[i]=1;while(q.length){const j=q.pop(),x=j%n,y=j/n|0;m++;t+=Math.abs(x-n/2)<n*.25&&Math.abs(y-n/2)<n*.25;b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1],[2,0],[0,2],[-2,0],[0,-2]]){const X=x+u,Y=y+v,k=Y*n+X;if(X>=0&&Y>=0&&X<n&&Y<n&&on[k]&&!S[k]){S[k]=1;q.push(k)}}}if(!best||t>best.t)best={t,m,b}}
 if(!best||best.m<n*n*.08||best.t<n*n*.25*.45)return null;const[x0,y0,x1,y1]=best.b.map(v=>v/n);return{x:x0,y:y0,w:x1-x0+1/n,h:y1-y0+1/n}}
function potong(src){const b=cari(src);if(!b||b.w>.96&&b.h>.96)return{dalam:src,luar:src};const W=src.width,ambil=(s,n)=>{s=Math.min(1,s);const c=mk(n,n),x=Math.min(1-s,Math.max(0,b.x+b.w/2-s/2)),y=Math.min(1-s,Math.max(0,b.y+b.h/2-s/2));ctx(c).drawImage(src,x*W,y*W,s*W,s*W,0,0,n,n);return c};
 return{dalam:ambil(Math.min(b.w,b.h)*.98,640),luar:ambil(Math.max(b.w,b.h)*1.02,448)}}
function olah(asli){
 const src=potong(asli).dalam,W=src.width,N=96,M=.18,{a,tuju,mentah,terang}=rata(src,W*M,W*M,W*(1-2*M),N),P=[];for(let i=0;i<a.length;i+=4)P.push([a[i],a[i+1],a[i+2]]);
 const med=[0,1,2].map(z=>P.map(p=>p[z]).sort((x,y)=>x-y)[P.length>>1]),D=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
 // Warna kedua: rata-rata titik yang jauh dari warna utama
 const jauh=P.map(p=>D(p,med)>62),out=P.filter((_,i)=>jauh[i]),f=out.length/P.length,acc=out.length?[0,1,2].map(z=>out.map(p=>p[z]).sort((x,y)=>x-y)[out.length>>1]):med;
 const L=P.map(p=>p[0]*.3+p[1]*.59+p[2]*.11),vr=v=>{const m=v.reduce((x,y)=>x+y,0)/v.length;return v.reduce((x,y)=>x+(y-m)**2,0)/v.length},hp=v=>v.map((x,i)=>x-(v[Math.max(0,i-9)]+v[Math.min(v.length-1,i+9)])/2);
 const rv=vr(hp([...Array(N)].map((_,y)=>{let s=0;for(let x=0;x<N;x++)s+=L[y*N+x];return s/N}))),cv=vr(hp([...Array(N)].map((_,x)=>{let s=0;for(let y=0;y<N;y++)s+=L[y*N+x];return s/N}))),tv=vr(L)+1;
 let pat='polos',cap=null;
 if(f>.1&&Math.max(rv,cv)>.2*tv&&Math.max(rv,cv)>60)pat='garis';else if(f>.1&&Math.min(rv,cv)>18)pat='kotak';
 if(pat==='polos'){const M=.09,b=rata(src,W*M,W*M,W*(1-2*M),N).a,jauh=[];for(let i=0;i<b.length;i+=4)jauh.push(D([b[i],b[i+1],b[i+2]],med)>62); // gumpalan yang beda warna di tengah dianggap logo atau gambar
  const G=N/3|0,on=new Uint8Array(G*G),seen=new Uint8Array(G*G);for(let y=0;y<G;y++)for(let x=0;x<G;x++){let n=0;for(let j=0;j<3;j++)for(let i=0;i<3;i++)n+=jauh[(y*3+j)*N+x*3+i];on[y*G+x]=n>=2}
  let best=null;for(let i=0;i<G*G;i++)if(on[i]&&!seen[i]){const q=[i];seen[i]=1;let n=0,b=[G,G,0,0];while(q.length){const j=q.pop(),x=j%G,y=j/G|0;n++;b=[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)];for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){const X=x+u,Y=y+v,k=Y*G+X;if(X>=0&&Y>=0&&X<G&&Y<G&&on[k]&&!seen[k]){seen[k]=1;q.push(k)}}}const sah=(b[1]+b[3])/2/G>.2&&b[0]>0&&b[1]>0&&b[2]<G-1&&b[3]<G-1&&(b[2]-b[0])/G<.7&&(b[3]-b[1])/G<.7;if(sah&&(!best||n>best.n))best={n,b}}
  if(best&&best.n>=5){const[x0,y0,x1,y1]=best.b,w=(x1-x0+3)/G,h=(y1-y0+3)/G;
   if(w<.75&&h<.75&&x0>0&&y0>0&&x1<G-1&&y1<G-1){const S=W*(1-2*M),bx=W*M+(x0-1)/G*S,by=W*M+(y0-1)/G*S,bw=w*S,bh=h*S,k=Math.min(1,220/Math.max(bw,bh)),c=mk(Math.max(4,bw*k|0),Math.max(4,bh*k|0)),g=ctx(c);g.drawImage(src,bx,by,bw,bh,0,0,c.width,c.height);
    const d=g.getImageData(0,0,c.width,c.height),z=d.data,e=[[],[],[]];for(let i=0;i<c.width;i++)for(const row of[0,c.height-1])for(let t=0;t<3;t++)e[t].push(z[(row*c.width+i)*4+t]);const key=e.map(v=>v.sort((p,q)=>p-q)[v.length>>1]);
    for(let i=0;i<z.length;i+=4)z[i+3]=255*Math.min(1,Math.max(0,(D([z[i],z[i+1],z[i+2]],key)-38)/40));g.putImageData(d,0,0);
    pat='logo';cap={img:c.toDataURL(),ar:c.height/c.width,u:.5+((bx+bw/2)/W-.5)*.56,v:Math.min(.62,.1+(by+bh/2)/W*.48),s:Math.min(.6,bw/W*.55)}}}}
 const asli_=[];P.forEach((_,i)=>{if(terang[i]&&!jauh[i])asli_.push([mentah[i*4],mentah[i*4+1],mentah[i*4+2]])});const warna=asli_.length>40?[0,1,2].map(z=>asli_.map(p=>p[z]).sort((x,y)=>x-y)[asli_.length>>1]):med;
 const polos=pat==='polos'||pat==='logo',sasar=polos?warna:tuju,tl=tuju[0]*.3+tuju[1]*.59+tuju[2]*.11;
 // Potongan kain: yang polos cari bagian paling rata, yang bermotif ambil lebih lebar.
 const p=pat==='garis'||pat==='kotak'?.32:.16;let win=null;for(let j=0;j<7;j++)for(let i=0;i<7;i++){const x=W*(.08+(.84-p)*i/6),y=W*(.1+(.8-p)*j/6),r=rata(src,x,y,W*p,24,sasar,p>.3?2:3),v=[];for(let k=0;k<r.a.length;k+=4)v.push(lum(r.a,k));const q=D([0,1,2].map(z=>{let s=0;for(let k=z;k<r.a.length;k+=4)s+=r.a[k];return s/576}),sasar),s=(p>.3?0:vr(v))+q*4+Math.hypot(i-3,j-3)*2+Math.sqrt(r.bv)*(polos?9:14)+Math.max(0,tl-r.w)*3;if(!win||s<win.s)win={s,x,y}}
 const t=rata(src,win.x,win.y,W*p,120,sasar,p>.3?2:3);
 return{color:hex(warna),accent:hex(acc),pat,kain:t.c.toDataURL('image/jpeg',.86),kp:p*.56,cap}}
// Ubin dicerminin 2x2 supaya sambungannya nggak kelihatan.
function ubin(im,s){const c=mk(s*2,s*2),g=c.getContext('2d');g.imageSmoothingQuality='high';for(const[x,y]of[[0,0],[1,0],[0,1],[1,1]]){g.save();g.translate(x?s*2:0,y?s*2:0);g.scale(x?-1:1,y?-1:1);g.drawImage(im,0,0,s,s);g.restore()}return c}
function isi(g,x,w,h,lebar,im){
 g.fillStyle=x.color;g.fillRect(0,0,w,h);
 if(im){g.fillStyle=g.createPattern(ubin(im,Math.max(16,Math.round((x.kp||.14)*lebar))),'repeat');g.fillRect(0,0,w,h);return}
 const gap=lebar*(x.pat==='kotak'?.1:.15);g.fillStyle=x.accent;
 if(x.pat==='garis')for(let y=gap*.6;y<h;y+=gap)g.fillRect(0,y,w,gap*.23);
 if(x.pat==='kotak'){g.globalAlpha=.55;for(let y=0;y<h;y+=gap)g.fillRect(0,y,w,gap*.18);for(let i=0;i<w;i+=gap)g.fillRect(i,0,gap*.18,h);g.globalAlpha=1}
 // Tanpa foto tetap dikasih serat tipis biar nggak rata kayak plastik
 g.globalAlpha=.05;for(let y=0;y<h;y+=3){g.fillStyle=y%2?'#000':'#fff';g.fillRect(0,y,w,1)}g.globalAlpha=1}
return{olah,potong,isi,gambar,mk}})();
