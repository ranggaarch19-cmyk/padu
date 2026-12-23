// Padu: profil, lemari, racik outfit. Semua data di IndexedDB HP pengguna.
// Kunci: 'state' (tanpa gambar), 'i:<id>' gambar kecil, 'f:<id>' gambar penuh.
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const{OCC,WX,KIND,SHOE}=Rating,cap=s=>s[0].toUpperCase()+s.slice(1);
let S={occ:'Nongkrong',wx:'Panas',body:'',log:[],me:null,mix:{k:'putih'},resFor:'',items:[],res:[]};
let dbp,editing=null,last=null,tab='outfit',fk='semua',fc='',verdict=null;

// ---------- Penyimpanan ----------
const db=()=>dbp??=new Promise((ok,no)=>{const r=indexedDB.open('padu',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function tx(mode,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction('kv',mode),r=fn(t.objectStore('kv'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})}
const gone=()=>{$('cmsg').textContent='HP ini nggak bisa nyimpen, mungkin memorinya penuh atau lagi mode privat. Perubahan hilang kalau halaman ditutup.'};
const mine=x=>x.img?.startsWith('data:');
const save=()=>tx('readwrite',s=>s.put({...S,items:S.items.map(x=>mine(x)?{...x,img:''}:x)},'state')).catch(gone);
const keep=(id,img,full)=>tx('readwrite',s=>{s.put(img,'i:'+id);if(full)s.put(full,'f:'+id)}).catch(gone);
const drop=id=>tx('readwrite',s=>{s.delete('i:'+id);s.delete('f:'+id)}).catch(()=>{});
Live.full=id=>tx('readonly',s=>s.get('f:'+id)).catch(()=>null);
const guess=x=>x.slot==='atas'?(x.len==='panjang'?(x.formal>3?'kemeja':'sweater'):x.formal>2?'polo':'kaos'):x.len==='rok'?'rok':x.len==='pendek'?'pendek':x.pat==='denim'?'jeans':x.formal>2?'bahan':'santai';
async function load(){
 let d=null;try{d=await tx('readonly',s=>s.get('state'))}catch{}
 if(d){S={...S,...d};S.items=S.items.filter(x=>!/^\w+\.jpg$/.test(x.img)); // baju contoh dari versi lama dibuang
  for(const x of S.items){
   if(!x.kind){x.kind=guess(x);if(x.ask)x.ask=x.ask.includes('slot')?['kind']:x.ask.filter(k=>k!=='slot')}
   if(x.name==='Baju baru'&&x.ask?.length)x.auto=1;
   if(!x.img)x.img=await tx('readonly',s=>s.get('i:'+x.id)).catch(()=>'')||''}}
 S.res=S.res.filter(r=>r.k)}
// Data versi lama nyimpen foto di dalam state: pindahin di belakang layar, sebelum save() pertama yang ngosongin img.
async function migrate(){for(const x of S.items.filter(mine)){if(await tx('readonly',s=>s.get('i:'+x.id)))continue;const full=x.img;await keep(x.id,full,full);resize(full,360).then(t=>{x.img=t;return keep(x.id,t)}).catch(()=>{})}}
const find=id=>S.items.find(x=>x.id===id),of=s=>S.items.filter(x=>x.slot===s);
const hex=(c,d)=>/^#[0-9a-f]{6}$/i.test(c)?c:d;

// Ukuran badan jadi pengali lebar baju, 1 = rata-rata. Lingkar asli dipakai kalau diisi.
function shape(){const m=S.me,c=v=>Math.min(1.3,Math.max(.88,v));if(!m)return{dada:1,pinggang:1};const k=1+(m.w/(m.h/100)**2-22)*.018;
 return{dada:c(m.chest?1+(m.chest/m.h-.54)*1.5:k),pinggang:c(m.waist?1+(m.waist/m.h-.46)*1.5:k)}}
function figure(a,b,sc,n){
 const bw=S.me?(shape().dada+shape().pinggang)/2:1;
 const w={slim:-3,regular:3,loose:10},fa=w[a.fit]??3,fb=w[b.fit]??3,sk='#d8ab86';
 const pat=(g,id)=>{const c=hex(g.color,'#888888'),k=hex(g.accent,'#dddddd');
  if(g.pat==='garis')return`<pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="${c}"/><rect y="10" width="26" height="6" fill="${k}"/></pattern>`;
  if(g.pat==='kotak')return`<pattern id="${id}" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="${c}"/><path d="M5 0V18M0 5H18" stroke="${k}" stroke-width="2"/><path d="M12 0V18M0 12H18" stroke="#fff" stroke-opacity=".5"/></pattern>`;
  if(g.pat==='denim')return`<linearGradient id="${id}" x1="0" x2="1"><stop stop-color="${c}"/><stop offset=".25" stop-color="#fff"/><stop offset=".25" stop-color="${c}" stop-opacity=".72"/><stop offset=".5" stop-color="${c}"/><stop offset=".75" stop-color="${c}" stop-opacity=".72"/><stop offset="1" stop-color="${c}"/></linearGradient>`.replace('<stop offset=".25" stop-color="#fff"/>','');
  return`<linearGradient id="${id}"><stop stop-color="${c}"/></linearGradient>`};
 const top=a.len==='panjang'?`M82 84Q100 98 118 84L146 95L${178+fa} 216L${160-fa/2} 222L139 140L${138+fa} 214H${62-fa}L61 140L${40+fa/2} 222L${22-fa} 216L54 95Z`:`M82 84Q100 98 118 84L146 95L${166+fa} 148L${146} 158L138 136L${138+fa} 214H${62-fa}L62 136L54 158L${34-fa} 148L54 95Z`;
 const bot=b.len==='rok'?`M68 200H132L${152+fb} 320H${48-fb}Z`:b.len==='pendek'?`M66 200H134L${140+fb} 288H105L100 240L95 288H${60-fb}Z`:`M66 200H134L${132+fb} 388H105L100 244L95 388H${68-fb}Z`;
 return`<svg viewBox="0 0 200 420" role="img" aria-label="Manekin pakai ${esc(a.name)} dan ${esc(b.name)}"><defs>${pat(a,'a'+n)}${pat(b,'b'+n)}</defs>
 <ellipse cx="100" cy="407" rx="66" ry="7" fill="#0a1a3d" opacity=".25"/>
 <g transform="translate(${100-100*bw}) scale(${bw} 1)"><g stroke="${sk}" stroke-width="15" stroke-linecap="round"><path d="M47 134L34 222M153 134L166 222"/><path d="M82 230V392M118 230V392" stroke-width="20"/></g>
 </g><rect x="90" y="64" width="20" height="30" fill="#c4956f"/><ellipse cx="100" cy="46" rx="19" ry="25" fill="${sk}"/><path d="M79 45Q76 15 102 16Q126 17 121 46Q114 32 101 31Q86 31 79 45Z" fill="#221c1c"/>
 <g transform="translate(${100-100*bw}) scale(${bw} 1)"><path d="${bot}" fill="${hex(b.color,'#888888')}"/><path d="${b.pat==='denim'?bot:''}" fill="#fff" opacity=".35"/><path d="${bot}" fill="url(#b${n})"/>${b.pat==='denim'?`<path d="M100 214V240M70 218Q78 230 88 214M130 218Q122 230 112 214" fill="none" stroke="${hex(b.accent,'#c98f45')}" stroke-width="1.5"/>`:''}
 <path d="M60 390H95V404H50Q50 394 60 390ZM140 390H105V404H150Q150 394 140 390Z" fill="${hex(sc,'#f7f7f4')}" stroke="#0a1a3d" stroke-opacity=".3"/>
 <path d="${top}" fill="url(#a${n})"/><path d="M118 90L146 95L138 136L${138+fa} 214H116Z" fill="#000" opacity=".12"/><path d="M82 84Q100 98 118 84" fill="none" stroke="${hex(a.accent,'#dddddd')}" stroke-width="${a.pat==='garis'?5:0}"/>${a.pat==='logo'?`<rect x="114" y="122" width="13" height="13" rx="3" fill="${hex(a.accent,'#dddddd')}"/>`:''}</g></svg>`}

// ---------- Pertanyaan sekali ketuk ----------
const PAT=[['polos','Polos'],['garis','Garis'],['kotak','Kotak-kotak'],['logo','Logo / gambar']];
function question(){
 const l=S.items.filter(x=>x.ask?.length),x=l[0],q=$('ask');q.hidden=!x;if(!x)return;
 const k=x.ask[0],o=k==='kind'?Object.entries(KIND).map(([v,d])=>[v,d[0]]):k==='pat'?PAT:[['pendek','Pendek'],['panjang','Panjang']];
 q.innerHTML=`<img src="${esc(x.img)}" alt=""><div style="display:grid;gap:8px"><strong>${k==='kind'?'Ini jenisnya apa?':k==='pat'?'Polos atau bermotif?':'Potongannya pendek atau panjang?'}</strong><div class="row">${o.map(([v,t])=>`<button data-q="${esc(x.id)}" data-a="${v}">${t}</button>`).join('')}</div>${l.length>1?`<small>${l.length-1} baju lagi yang perlu dijawab</small>`:''}</div>`}
function setKind(x,k){const d=KIND[k];x.kind=k;x.slot=d[1];x.len=d[2];x.formal=d[3];if(d[4])x.pat=d[4];else if(x.pat==='denim')x.pat='polos'}
function autoname(x){const b=`${KIND[x.kind][0].split(' /')[0]} ${Rating.shade(x.color)}`;let n=b,i=2;while(S.items.some(y=>y!==x&&y.name===n))n=`${b} ${i++}`;x.name=n}
function answer(x,v){
 const k=x.ask.shift();
 if(k==='kind'){setKind(x,v);if(x.auto)autoname(x)}else x[k]=v;
 $('cmsg').textContent=x.ask.length?'':`Sip, ${x.name} udah dicatat.`;draw();save()}

// ---------- Tampilan ----------
const chip=(on,attr,t)=>`<button class="pill" ${attr} aria-pressed="${on}">${t}</button>`;
function combo(){const A=of('atas'),B=of('bawah'),m=S.mix;if(!A.some(x=>x.id===m.a))m.a=A[0]?.id;if(!B.some(x=>x.id===m.b))m.b=B[0]?.id;return[find(m.a),find(m.b),m.k]}
function draw(){
 for(const[k,l]of[['occ',OCC],['wx',WX]])document.querySelectorAll(`[data-chips=${k}]`).forEach(e=>{const x=e.scrollLeft;e.innerHTML=l.map(v=>chip(S[k]===v,`data-k="${k}" data-v="${v}"`,v)).join('');e.scrollLeft=x});
 document.querySelectorAll('[data-tab]').forEach(e=>{e.hidden=e.dataset.tab!==tab});
 document.querySelectorAll('#nav button').forEach(b=>b.dataset.go===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 ({outfit:drawFits,mix:drawMix,lemari:drawCloset,profil:drawMe})[tab]()}
const full=()=>of('atas').length&&of('bawah').length;
const EMPTY='<div class="tip"><h3>Isi lemari lu dulu</h3><p>Foto minimal satu atasan dan satu bawahan. Dilipat juga boleh.</p><button class="main" data-go="lemari">Buka lemari</button></div>';
function drawFits(){$('go').disabled=!full();
 $('hi').textContent=S.me?.name?`${S.me.name}, mau ke mana hari ini?`:'Mau ke mana hari ini?';
 const R=S.res.filter(r=>find(r.a)?.slot==='atas'&&find(r.b)?.slot==='bawah');
 $('rt').textContent=R.length?`${R.length} outfit buat ${S.resFor.toLowerCase()}`:full()?'Belum ada outfit':'Lemarinya masih kosong';
 $('fits').innerHTML=R.map((r,i)=>{const a=find(r.a),b=find(r.b),k=`${esc(r.a)}|${esc(r.b)}`;return`<article class="fit"><div class="look">${figure(a,b,SHOE[r.k][1],i)}<div><img src="${esc(a.img)}" alt="${esc(a.name)}"><img src="${esc(b.img)}" alt="${esc(b.name)}"></div></div><h3>${r.s}/100, ${esc(r.t)}</h3><p><strong>${esc(a.name)} + ${esc(b.name)}.</strong> ${esc(r.why)}</p><p>Sepatu: ${esc(SHOE[r.k][0])}</p><div class="row"><button class="main" data-live="${esc(a.id)}">Coba live</button><button data-mix="${k}|${r.k}">Lihat nilainya</button><button data-r="${k}" data-y="pakai" class="${r.v==='pakai'?'on':''}" aria-pressed="${r.v==='pakai'}">Gua pakai</button><button data-r="${k}" data-y="tolak" class="${r.v==='tolak'?'on':''}" aria-pressed="${r.v==='tolak'}">Nggak suka</button></div></article>`}).join('')||(full()?'<p>Pilih acara, lalu ketuk Cariin 3 outfit.</p>':EMPTY);
 const n=v=>S.log.filter(l=>l.v===v).length;$('log').textContent=S.log.length?`Catatan: ${n('pakai')} dipakai, ${n('tolak')} ditolak.`:''}
function drawMix(){
 const[a,b,k]=combo();
 for(const[id,s,cur]of[['ma','atas',a],['mb','bawah',b]]){const e=$(id),x=e.scrollLeft;e.innerHTML=of(s).map(g=>`<button data-pick="${s}" data-g="${esc(g.id)}" aria-pressed="${g===cur}"><img loading="lazy" src="${esc(g.img)}" alt=""><span>${esc(g.name)}</span></button>`).join('')||'<p>Belum ada.</p>';e.scrollLeft=x}
 const e=$('mk'),x=e.scrollLeft;e.innerHTML=Object.entries(SHOE).map(([v,d])=>chip(v===k,`data-shoe="${v}"`,d[0])).join('');e.scrollLeft=x;
 $('stand').innerHTML=a&&b?figure(a,b,SHOE[k][1],'m'):EMPTY;$('rate').disabled=$('mlive').disabled=!(a&&b);
 if(!verdict||!a||!b){$('verdict').innerHTML='';return}
 const r=Rating.rate(a,b,k,S.occ,S.wx,S.items),N={warna:'Warna',motif:'Motif',acara:`Cocok buat ${S.occ.toLowerCase()}`,cuaca:`Cuaca ${S.wx.toLowerCase()}`,potongan:'Potongan',sepatu:'Sepatu'};
 $('verdict').innerHTML=`<div class="score"><b>${r.s}</b><div><h2>${r.verdict[0]}</h2><p>${r.verdict[1]}</p></div></div>
 <dl class="rows">${Object.entries(N).map(([n,t])=>`<div><dt>${t}</dt><dd>${r.rows[n][0]}</dd><meter min="0" max="100" value="${r.rows[n][0]}">${r.rows[n][0]}</meter><p>${esc(r.rows[n][1])}</p></div>`).join('')}</dl>
 ${r.swap?`<div class="tip"><strong>${esc(r.swap.txt)}, nilainya jadi ${r.swap.s}.</strong><button data-swap="${esc(JSON.stringify(r.swap))}">Ganti</button></div>`:''}
 <h3>Outfit ini cocok ke mana?</h3><dl class="rows">${r.fit.map(([n,s])=>`<div><dt>${n}</dt><dd>${s}</dd><meter min="0" max="100" value="${s}">${s}</meter></div>`).join('')}</dl>
 <p class="note">Nilainya dari aturan warna, motif, dan tingkat rapi, bukan AI. Selera lu tetap yang nentuin.</p>`}
function drawCloset(){
 question();$('cnt').textContent=S.items.length;
 const has=Object.keys(KIND).filter(k=>S.items.some(x=>x.kind===k)),n=f=>S.items.filter(f).length;
 if(fk!=='semua'&&fk!=='atas'&&fk!=='bawah'&&!has.includes(fk))fk='semua';
 const e=$('fk'),sx=e.scrollLeft;e.innerHTML=[['semua','Semua',S.items.length],['atas','Atasan',of('atas').length],['bawah','Bawahan',of('bawah').length],...has.map(k=>[k,KIND[k][0],n(x=>x.kind===k)])].map(([v,t,c])=>chip(fk===v,`data-fk="${v}"`,`${t} ${c}`)).join('');e.scrollLeft=sx;
 const C=[...new Set(S.items.map(x=>Rating.shade(x.color)))].sort();if(!C.includes(fc))fc='';$('fc').innerHTML='<option value="">Semua warna</option>'+C.map(c=>`<option ${c===fc?'selected':''} value="${c}">${cap(c)}</option>`).join('');
 $('list').innerHTML=S.items.filter(x=>(fk==='semua'||x.slot===fk||x.kind===fk)&&(!fc||Rating.shade(x.color)===fc)).reverse().map(x=>`<button class="item" data-id="${esc(x.id)}"><img loading="lazy" src="${esc(x.img)}" alt=""><span>${esc(x.name)}<small>${esc(KIND[x.kind][0])}, ${esc(x.pat)}</small></span></button>`).join('')||(S.items.length?'<p>Nggak ada yang cocok sama saringan ini.</p>':'<p>Belum ada baju. Ketuk Ambil foto, pilih jenisnya, terus jepret satu-satu.</p>');$('filters').hidden=!S.items.length}
function drawMe(){const m=S.me;
 $('meinfo').textContent=m?`${m.name?m.name+', t':'T'}inggi ${m.h} cm, berat ${m.w} kg${m.chest?`, dada ${m.chest} cm`:''}${m.waist?`, pinggang ${m.waist} cm`:''}.`:'Ukuran badan belum diisi.';$('meedit').textContent=m?'Ubah ukuran badan':'Isi ukuran badan';
 $('body').innerHTML=S.body?`<img src="${esc(S.body)}" alt="Foto badan">`:'';$('bdel').hidden=!S.body}

// ---------- Foto masuk lemari ----------
const pic=src=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error('foto'));i.src=src});
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
async function resize(src,m){const i=await pic(src);const k=Math.min(1,m/Math.max(i.width,i.height)),c=canvas(i.width*k|0,i.height*k|0);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.82)}
async function shrink(f,m){const u=URL.createObjectURL(f);try{return await resize(u,m)}finally{URL.revokeObjectURL(u)}}
// Dua kelompok warna dari tengah foto: yang terbanyak jadi warna baju, yang kedua petunjuk ada motif.
async function dye(src){
 const i=await pic(src);const n=28,x=canvas(n,n).getContext('2d',{willReadFrequently:true});x.drawImage(i,i.width*.25,i.height*.25,i.width*.5,i.height*.5,0,0,n,n);
 const d=x.getImageData(0,0,n,n).data,p=[];for(let j=0;j<d.length;j+=4)p.push([d[j],d[j+1],d[j+2]]);
 const L=c=>c[0]*.3+c[1]*.59+c[2]*.11,D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),s=[...p].sort((a,b)=>L(a)-L(b));let c=[s[s.length*.05|0],s[s.length*.95|0]],g;
 for(let t=0;t<8;t++){g=[[],[]];for(const q of p)g[D(q,c[0])<=D(q,c[1])?0:1].push(q);c=c.map((o,k)=>g[k].length?[0,1,2].map(z=>g[k].reduce((a,q)=>a+q[z],0)/g[k].length):o)}
 const H=q=>'#'+q.map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''),b=g[0].length>=g[1].length?0:1,med=[0,1,2].map(z=>p.map(q=>q[z]).sort((a,b)=>a-b)[p.length>>1]),two=D(c[0],c[1])>85&&g[1-b].length/p.length>.12;
 return{color:H(two?c[b]:med),accent:H(c[1-b]),two}}
async function put(full,kind){
 const img=await resize(full,360),t=await dye(img),x={id:'g'+Date.now()+Math.random().toString(36).slice(2,6),kind:'kaos',slot:'atas',name:'',color:t.color,accent:t.accent,neck:t.color,pat:'polos',len:'pendek',fit:'regular',formal:2,gap:.1,logo:null,img,det:1,auto:1,ask:[]};
 if(kind)setKind(x,kind);else x.ask.push('kind');
 if(t.two&&kind!=='jeans')x.ask.push('pat');
 autoname(x);S.items.push(x);await keep(x.id,img,full);await save();navigator.storage?.persist?.().catch(()=>{});return x}
async function add(files){let ok=0,bad=0;for(const f of files){$('cmsg').textContent=`Lagi masukin foto ${ok+bad+1} dari ${files.length}...`;try{await put(await shrink(f,800));ok++}catch{bad++}}
 draw();$('cmsg').textContent=`${ok} baju masuk lemari.${bad?` ${bad} foto nggak kebaca.`:''}`}
function removeItem(id){const i=S.items.findIndex(x=>x.id===id);return[i,S.items.splice(i,1)[0]]}

// Kamera jepret beruntun: jenis dipilih sekali, terus tinggal jepret.
let cam=null,camRun=0,kind='kaos',shots=[],busy=Promise.resolve();
function drawSnap(){const e=$('sk'),x=e.scrollLeft;e.innerHTML=Object.entries(KIND).map(([v,d])=>chip(v===kind,`data-sk="${v}"`,d[0])).join('');e.scrollLeft=x;
 $('st').textContent=shots.length?`${shots.length} baju masuk`:'Foto baju';const l=shots.at(-1);$('sprev').hidden=$('sundo').hidden=!l;if(l)$('sprev').src=l.img}
async function openSnap(){
 const my=++camRun;shots=[];$('shut').disabled=true;$('smsg').textContent='Izinin kamera dulu ya.';drawSnap();$('snap').showModal();
 try{const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}}});
  if(my!==camRun){s.getTracks().forEach(t=>t.stop());return}
  cam=s;$('sv').srcObject=s;await $('sv').play().catch(()=>{});$('shut').disabled=false;$('smsg').textContent='Pilih jenisnya, pasin baju di kotak, jepret.'}
 catch{if(my===camRun)$('smsg').textContent='Kameranya belum bisa dipakai. Izinin di pengaturan browser, atau tutup ini dan pilih dari galeri.'}}
function shut(){
 const v=$('sv');if(!v.videoWidth)return;const b=v.getBoundingClientRect(),f=$('frame').getBoundingClientRect(),k=Math.max(b.width/v.videoWidth,b.height/v.videoHeight),s=f.width/k; // isi kotak panduan aja
 const c=canvas(720,720);c.getContext('2d').drawImage(v,v.videoWidth/2+(f.left+f.width/2-b.left-b.width/2)/k-s/2,v.videoHeight/2+(f.top+f.height/2-b.top-b.height/2)/k-s/2,s,s,0,0,720,720);
 const full=c.toDataURL('image/jpeg',.82),kd=kind;v.classList.remove('flash');void v.offsetWidth;v.classList.add('flash');
 busy=busy.then(()=>put(full,kd)).then(x=>{shots.push(x);$('smsg').textContent=`${x.name} masuk lemari.`;drawSnap()}).catch(()=>{$('smsg').textContent='Yang tadi gagal disimpan. Jepret lagi ya.'})}
$('shot').onclick=openSnap;$('shut').onclick=shut;$('sx').onclick=()=>$('snap').close();
$('sundo').onclick=()=>{const x=shots.pop();if(!x)return;removeItem(x.id);drop(x.id);save();$('smsg').textContent=`${x.name} dihapus.`;drawSnap()};
$('snap').onclose=()=>{camRun++;cam?.getTracks().forEach(t=>t.stop());cam=null;$('sv').srcObject=null;busy.then(()=>{fk='semua';fc='';draw();const n=S.items.filter(x=>x.ask?.length).length;$('cmsg').textContent=shots.length?`${shots.length} baju masuk lemari.${n?' Jawab yang di bawah ini ya, biar nilainya bener.':''}`:''})};
addEventListener('pagehide',()=>cam&&$('snap').close());

// ---------- Cari outfit ----------
function go(){
 const A=of('atas').filter(x=>x.ask?.[0]!=='kind'),B=of('bawah').filter(x=>x.ask?.[0]!=='kind');if(!A.length||!B.length){$('msg').textContent='Butuh minimal satu atasan dan satu bawahan yang jenisnya udah jelas di Lemari.';return}
 const all=[];for(const a of A)for(const b of B){const k=Rating.bestShoe(a,b,S.occ),t=Rating.total(a,b,k,S.occ,S.wx),l=S.log.filter(z=>z.a===a.id&&z.b===b.id).at(-1);all.push({a:a.id,b:b.id,k,s:t.s,t:Rating.rate(a,b,k,S.occ,S.wx).verdict[0],why:t.r.warna[1]+' '+t.r.acara[1],q:t.s-(l?.v==='tolak'?40:l?.v==='pakai'?3:0)})}
 all.sort((x,y)=>y.q-x.q);const out=[],used={}; // biar tiga pilihannya nggak baju yang itu-itu aja
 for(const lim of[1,2,9])for(const o of all){if(out.length===3)break;if(out.includes(o)||(used[o.a]||0)>=lim||(used[o.b]||0)>=lim+1)continue;out.push(o);used[o.a]=(used[o.a]||0)+1;used[o.b]=(used[o.b]||0)+1}
 out.sort((x,y)=>y.q-x.q);S.res=out;S.resFor=S.occ;$('msg').textContent=out[0].s<72?`Jujur, isi lemari lu belum pas buat ${S.occ.toLowerCase()}. Ini yang paling mendekati.`:'';draw();save();$('rt').scrollIntoView({block:'start'})}
const live=id=>Live.open(of('atas'),id,S.body,shape());
function show(t){tab=t;draw();scrollTo(0,0)}
function scan(){verdict=null;drawMix();const s=$('stand');s.classList.remove('scan');void s.offsetWidth;s.classList.add('scan');s.scrollIntoView({block:'center'});$('rate').disabled=true;$('verdict').innerHTML='<p>Lagi dicek dari atas sampai bawah...</p>';
 setTimeout(()=>{s.classList.remove('scan');verdict=1;if(tab==='mix'){drawMix();$('verdict').scrollIntoView({block:'start',behavior:'smooth'})}},matchMedia('(prefers-reduced-motion:reduce)').matches?0:1500)}

// ---------- Profil ----------
const RF=['name','h','w','chest','waist'];
function openReg(){for(const k of RF)$('r-'+k).value=S.me?.[k]||'';$('regt').textContent=S.me?'Ukuran badan':'Kenalan dulu';$('reg').showModal()}
$('regf').onsubmit=e=>{e.preventDefault();const m={};for(const k of RF){const v=$('r-'+k).value.trim();m[k]=k==='name'?v:+v||0}S.me=m;$('reg').close();draw();save()};
$('rskip').onclick=()=>$('reg').close();$('reg').onclose=()=>{S.met=1;save()};$('meedit').onclick=openReg;

function edit(id){const x=find(id);if(!x)return;editing=id;$('e-kind').innerHTML=Object.entries(KIND).map(([v,d])=>`<option value="${v}">${d[0]}</option>`).join('');for(const k of['name','kind','len','pat','fit','color','accent','formal'])$('e-'+k).value=x[k];$('dlg').showModal()}
$('e-kind').onchange=e=>{const d=KIND[e.target.value];$('e-len').value=d[2];$('e-formal').value=d[3];if(d[4])$('e-pat').value=d[4]};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.go)show(d.go);
 else if(d.k){S[d.k]=d.v;draw();[...document.querySelectorAll(`[data-v="${d.v}"]`)].find(x=>x.offsetParent)?.focus({preventScroll:true});save()}
 else if(d.id)edit(d.id);
 else if(d.q)answer(find(d.q),d.a);
 else if(d.live)live(d.live);
 else if(d.fk){fk=d.fk;draw()}
 else if(d.sk){kind=d.sk;drawSnap()}
 else if(d.pick){S.mix[d.pick==='atas'?'a':'b']=d.g;verdict=null;draw();save()}
 else if(d.shoe){S.mix.k=d.shoe;draw();save()}
 else if(d.swap){const w=JSON.parse(d.swap);for(const k of['a','b','k'])if(w[k])S.mix[k]=w[k];save();scan()}
 else if(d.mix){const[a,c,k]=d.mix.split('|');S.mix={a,b:c,k};S.occ=S.resFor;save();show('mix');scan()}
 else if(d.r){const[a,c]=d.r.split('|'),r=S.res.find(x=>x.a===a&&x.b===c),v=d.y;
  if(r.v)S.log=S.log.filter(l=>l.t!==r.lt);
  if(r.v===v){delete r.v;delete r.lt}else{r.v=v;r.lt=Date.now();S.log.push({a,b:c,an:find(a).name,bn:find(c).name,occ:S.resFor,v,t:r.lt})}
  draw();save()}});
$('go').onclick=go;$('rate').onclick=scan;$('mlive').onclick=()=>live(S.mix.a);$('fc').onchange=e=>{fc=e.target.value;draw()};
$('gal').onchange=async e=>{const f=[...e.target.files];e.target.value='';if(!f.length)return;$('gal').disabled=true;try{await add(f)}finally{$('gal').disabled=false}};
for(const id of['bcam','bgal'])$(id).onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{S.body=await shrink(f,1100);draw();save()}catch{$('body').textContent='Foto ini nggak kebaca. Coba JPG atau PNG.'}};
$('bdel').onclick=()=>{S.body='';draw();save()};
$('ecancel').onclick=()=>$('dlg').close();
$('ed').onsubmit=e=>{e.preventDefault();const x=find(editing),n=$('e-name').value;if(n!==x.name)delete x.auto;for(const k of['name','kind','len','pat','fit','color','accent'])x[k]=$('e-'+k).value;x.slot=KIND[x.kind][1];x.formal=+$('e-formal').value;x.ask=[];$('dlg').close();draw();save()};
$('edel').onclick=()=>{if(last)drop(last[1].id);last=removeItem(editing);$('undo').hidden=false;$('cmsg').textContent=last[1].name+' dihapus.';$('dlg').close();draw();save()};
$('undo').onclick=()=>{S.items.splice(last[0],0,last[1]);last=null;$('undo').hidden=true;$('cmsg').textContent='Dibalikin.';draw();save()};
$('wipe').onclick=()=>$('sure').showModal();$('wno').onclick=()=>$('sure').close();
$('wyes').onclick=()=>tx('readwrite',s=>s.clear()).then(()=>location.reload(),()=>{$('sure').close();$('wmsg').textContent='Gagal dihapus. Coba lagi ya.'});
load().then(()=>migrate().catch(()=>{})).then(()=>{if(!S.res.length&&full())go();else draw();scrollTo(0,0);if(!S.me&&!S.met)openReg()});
}
