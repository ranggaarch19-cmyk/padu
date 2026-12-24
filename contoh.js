// Lemari contoh buat nyoba Coba live. Kainnya digambar di sini, bukan foto siapa-siapa.
window.Contoh=(()=>{
const N=120,rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));let bibit=7;const acak=()=>(bibit=(bibit*16807)%2147483647)/2147483647;
function ubin(warna,f){const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),d=x.createImageData(N,N),b=rgb(warna);bibit=7;const kasar=[...Array(15*15)].map(acak);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=i/8,v=j/8,a=u|0,e=v|0,p=u-a,q=v-e,k=(m,n)=>kasar[(n%15)*15+m%15],awan=(k(a,e)*(1-p)+k(a+1,e)*p)*(1-q)+(k(a,e+1)*(1-p)+k(a+1,e+1)*p)*q-.5,r=f(i,j,awan,acak()-.5),z=(j*N+i)*4,w=r.w?rgb(r.w):b;for(let t=0;t<3;t++)d.data[z+t]=w[t]*(1+r.l)+(r.t||0);d.data[z+3]=255}
 x.putImageData(d,0,0);return c.toDataURL('image/png')}
const K={
 katun:c=>ubin(c,(i,j,a,n)=>({l:a*.05+n*.05+((i+j)%2?.012:-.012)})),
 pique:c=>ubin(c,(i,j,a,n)=>({l:a*.04+n*.03+((i%4<2)===(j%4<2)?.05:-.05)})),
 linen:c=>ubin(c,(i,j,a,n)=>({l:a*.07+n*.07+(Math.sin(i*2.1)+Math.sin(j*1.7))*.03})),
 rajut:c=>ubin(c,(i,j,a,n)=>{const p=i%10,y=(j+Math.abs(p-5)*1.1)%8;return{l:a*.05+n*.03-.16*(y<1.6)-.13*(p===0)+.05*(y>4)}}),
 denim:(c,pudar=1)=>ubin(c,(i,j,a,n)=>({l:((i+j)%4<2?.07:-.07)+a*.16*pudar+n*.2,t:(acak()>.86?22:0)*pudar})),
 misty:c=>ubin(c,(i,j,a,n)=>({l:n*.28+a*.05+(acak()>.9?-.16:0)})),
 twill:c=>ubin(c,(i,j,a,n)=>({l:((i+j)%3?.018:-.045)+a*.05+n*.05})),
 garis:(c,g)=>ubin(c,(i,j,a,n)=>({w:j%40<13?g:c,l:a*.05+n*.05})),
 flanel:(c,g,h)=>ubin(c,(i,j,a,n)=>{const A=i%60<26,B=j%60<26,t=i%60===43||i%60===44||j%60===43||j%60===44;return{w:t?h:A&&B?g:A||B?((i+j)%4<2?g:c):c,l:a*.06+n*.08}})};
const L=[ // id, jenis, nama, warna, kain, kp, tambahan
['c1','kaos','Kaos putih','#eceae4',K.katun('#eceae4'),.2],
['c2','kaos','Kaos garis navy','#ebe7dc',K.garis('#ebe7dc','#26304f'),.34,{pat:'garis',accent:'#26304f',neck:'#26304f'}],
['c3','polo','Polo hijau botol','#24483a',K.pique('#24483a'),.16],
['c4','kemeja','Kemeja linen biru','#a9bfd6',K.linen('#a9bfd6'),.22],
['c5','kemeja','Flanel merah','#8f2f2c',K.flanel('#8f2f2c','#2a2224','#d9c39a'),.4,{pat:'kotak',accent:'#2a2224'}],
['c6','kemejapd','Kemeja pendek terakota','#b9674a',K.linen('#b9674a'),.22],
['c7','sweater','Sweater rajut krem','#d8c8a8',K.rajut('#d8c8a8'),.3],
['c8','hoodie','Hoodie abu misty','#8f949a',K.misty('#8f949a'),.22],
['c9','halfzip','Half-zip hitam','#26272b',K.rajut('#26272b'),.2],
['c10','cardigan','Cardigan coklat','#7a5236',K.rajut('#7a5236'),.3],
['c11','denimjk','Jaket jeans','#4b6a92',K.denim('#4b6a92'),.2],
['c12','jaket','Jaket army','#575c3d',K.twill('#575c3d'),.16],
['c13','blazer','Blazer navy','#28314a',K.twill('#28314a'),.14],
['d1','jeans','Jeans biru','#46658f',K.denim('#46658f'),.2,{accent:'#d0a05a'}],
['d2','jeans','Jeans hitam','#2b2d33',K.denim('#2b2d33',.35),.2,{accent:'#55575e'}],
['d3','bahan','Chino krem','#c2aa80',K.twill('#c2aa80'),.16],
['d4','kargo','Kargo hijau','#5d6146',K.twill('#5d6146'),.16,{fit:'loose'}],
['d5','santai','Jogger abu','#84888e',K.misty('#84888e'),.22],
['d6','pendek','Celana pendek navy','#2a3350',K.twill('#2a3350'),.16]];
return()=>L.map(([id,kind,name,color,kain,kp,t])=>{const k=Rating.KIND[kind];return{id,kind,slot:k[1],name,color,accent:'#dddddd',neck:color,pat:k[4]||'polos',len:k[2],fit:'regular',formal:k[3],img:kain,kain,kp,cap:null,contoh:1,...t}})})();
