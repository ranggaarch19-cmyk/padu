// Padu: rel gantungan (pilih outfit), lemari, profil. Semua data di IndexedDB HP pengguna.
// Kunci: 'state' (tanpa gambar), 'i:<id>' gambar kecil, 'f:<id>' gambar penuh, 'k:<id>' kain dan logo.
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const{OCC,KIND,SHOE}=Rating,cap=s=>s[0].toUpperCase()+s.slice(1);
const NILAI=false; // tampilin nilai outfit? Mesinnya tetap dipakai buat Cariin outfit.
let S={occ:'Nongkrong',body:'',log:[],me:null,mix:{k:'putih'},resFor:'',items:[],res:[]};
let dbp,editing=null,last=null,tab='pilih',fk='semua',fc='',saran=0;

// ---------- Penyimpanan ----------
const db=()=>dbp??=new Promise((ok,no)=>{const r=indexedDB.open('padu',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function tx(mode,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction('kv',mode),r=fn(t.objectStore('kv'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})}
const gone=()=>{$('cmsg').textContent='HP ini nggak bisa nyimpen, mungkin memorinya penuh atau lagi mode privat. Perubahan hilang kalau halaman ditutup.'};
const mine=x=>!x.contoh&&x.img?.startsWith('data:');
const save=()=>tx('readwrite',s=>s.put({...S,items:S.items.filter(x=>!x.contoh).map(x=>({...x,img:mine(x)?'':x.img,kain:'',cap:null}))},'state')).catch(gone);
const keep=(id,img,full)=>tx('readwrite',s=>{s.put(img,'i:'+id);if(full)s.put(full,'f:'+id)}).catch(gone);
const simpanKain=x=>tx('readwrite',s=>s.put({kain:x.kain||'',cap:x.cap||null},'k:'+x.id)).catch(gone);
const drop=id=>tx('readwrite',s=>{s.delete('i:'+id);s.delete('f:'+id);s.delete('k:'+id)}).catch(()=>{});
const penuh=id=>tx('readonly',s=>s.get('f:'+id)).catch(()=>null);
const guess=x=>x.slot==='atas'?(x.len==='panjang'?(x.formal>3?'kemeja':'sweater'):x.formal>2?'polo':'kaos'):x.len==='rok'?'rok':x.len==='pendek'?'pendek':x.pat==='denim'?'jeans':x.formal>2?'bahan':'santai';
async function load(){
 let d=null;try{d=await tx('readonly',s=>s.get('state'))}catch{}
 if(d){S={...S,...d};delete S.wx;if(!OCC.includes(S.occ))S.occ=S.occ==='Ngampus'?'Kampus':OCC[0];if(!OCC.includes(S.resFor))S.res=[]; // pilihan lama yang udah dihapus
  S.items=S.items.filter(x=>!/^\w+\.jpg$/.test(x.img)); // baju contoh dari versi lama dibuang
  for(const x of S.items){
   if(!x.kind){x.kind=guess(x);if(x.ask?.includes('slot'))x.ask=['kind']}
   if(x.name==='Baju baru'&&x.ask?.length)x.auto=1;
   if(x.ask){if(x.ask.includes('kind'))x.baca=1;delete x.ask} // pertanyaan versi lama
   const k=await tx('readonly',s=>s.get('k:'+x.id)).catch(()=>null);if(k)Object.assign(x,k);else x.olah=1;
   if(!x.img)x.img=await tx('readonly',s=>s.get('i:'+x.id)).catch(()=>'')||''}}
 S.res=[];pasangContoh()}
function pasangContoh(){S.items=S.items.filter(x=>!x.contoh);if(S.contoh!==0)S.items.unshift(...Contoh())}
// Data versi lama nyimpen foto di dalam state: pindahin di belakang layar, sebelum save() pertama yang ngosongin img.
async function migrate(){for(const x of S.items.filter(mine)){if(await tx('readonly',s=>s.get('i:'+x.id)))continue;const full=x.img;await keep(x.id,full,full);resize(full,360).then(t=>{x.img=t;return keep(x.id,t)}).catch(()=>{})}}
const find=id=>S.items.find(x=>x.id===id),of=s=>S.items.filter(x=>x.slot===s);

// Ukuran badan jadi pengali lebar baju, 1 = rata-rata. Lingkar asli dipakai kalau diisi.
function shape(){const m=S.me,c=v=>Math.min(1.3,Math.max(.88,v));if(!m)return{dada:1,pinggang:1};const k=1+(m.w/(m.h/100)**2-22)*.018;
 return{dada:c(m.chest?1+(m.chest/m.h-.54)*1.5:k),pinggang:c(m.waist?1+(m.waist/m.h-.46)*1.5:k)}}
// ---------- Cek hasil tebakan ----------
let buka=null; // baju yang daftar lengkapnya lagi dibuka
const JENIS=()=>['atas','bawah'].map(s=>`<optgroup label="${s==='atas'?'Atasan':'Bawahan'}">${Object.entries(KIND).filter(([,d])=>d[1]===s).map(([v,d])=>`<option value="${v}">${d[0]}</option>`).join('')}</optgroup>`).join('');
const tombol=(x,L,p)=>L.map(k=>`<button data-cek="${esc(x.id)}" data-jenis="${k}" aria-pressed="${k===p}">${KIND[k][0]}</button>`).join('');
function question(){
 const l=S.items.filter(x=>x.baca||x.cek),q=$('ask');q.hidden=!l.length;if(!l.length)return;
 const siap=l.filter(x=>x.cek?.length),lagi=l.filter(x=>x.baca).length,semua=s=>Object.keys(KIND).filter(k=>KIND[k][1]===s);
 q.innerHTML=`<h2>Bener nggak?</h2><p>${lagi?`Lagi baca ${lagi} foto...`:'Ketuk jenis yang bener.'}</p>${l.slice().reverse().map(x=>{const lengkap=buka===x.id||x.cek&&!x.cek.length;return`<div class="cek"><img src="${esc(x.img)}" alt="Foto baju"><div>${x.baca?'<p>Lagi dibaca...</p>':lengkap?`<h3>Atasan</h3><div class="pilih">${tombol(x,semua('atas'),x.cek[0])}</div><h3>Bawahan</h3><div class="pilih">${tombol(x,semua('bawah'),x.cek[0])}</div>`:`<div class="pilih">${tombol(x,x.cek,x.cek[0])}</div><button class="tipis" data-buka="${esc(x.id)}">Bukan semuanya</button>`}</div></div>`}).join('')}${siap.length>1&&!lagi?`<button class="kunci" id="semua">${siap.length} tebakan udah bener</button>`:''}`}
function setKind(x,k){const d=KIND[k];x.kind=k;x.slot=d[1];x.len=d[2];x.formal=d[3];if(d[4])x.pat=d[4];else if(x.pat==='denim'||x.pat==='logo'&&x.slot==='bawah')x.pat='polos'}
function autoname(x){const b=`${KIND[x.kind][0].split(' /')[0]} ${Rating.shade(x.color)}`;let n=b,i=2;while(S.items.some(y=>y!==x&&y.name===n))n=`${b} ${i++}`;x.name=n}
function pasti(x,k){if(k!==x.kind){setKind(x,k);if(x.auto)autoname(x)}delete x.cek;delete x.baca}
// Foto dibaca satu-satu di belakang layar.
let baca=Promise.resolve();
function antre(x){baca=baca.then(async()=>{if(!x.baca||!find(x.id))return;let t=[];try{t=await Tebak.jenis(await kotak((await penuh(x.id))||x.img))}catch(e){console.warn(e)}
 if(!x.baca)return;delete x.baca;if(x.pat==='kotak'||x.pat==='garis')t=[...t.filter(k=>!/jeans|denim/.test(k)),...t.filter(k=>/jeans|denim/.test(k))]; // jeans nggak bermotif
 if(t[0]){setKind(x,t[0]);if(x.auto)autoname(x)}x.cek=t.slice(0,3);save();if($('snap').open)drawSnap();else if(tab!=='pilih')draw();else drawPilih()})}

// ---------- Tampilan ----------
const teks=(on,attr,t)=>`<button ${attr} aria-pressed="${on}">${t}</button>`;
const kode=g=>[g.id,g.name,g.kind,g.color,g.accent,g.pat,g.len,g.fit,g.kain?.length].join();
function draw(){
 document.querySelectorAll('[data-tab]').forEach(e=>{e.hidden=e.dataset.tab!==tab});
 document.querySelectorAll('#nav button').forEach(b=>b.dataset.go===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 ({pilih:drawPilih,lemari:drawCloset,profil:drawMe})[tab]()}
// Pasangan yang lagi di tengah rel. Sepatu ikut dipilihin, kecuali orangnya milih sendiri.
function combo(){const A=of('atas'),B=of('bawah'),m=S.mix;if(!A.some(x=>x.id===m.a))m.a=A[0]?.id;if(!B.some(x=>x.id===m.b))m.b=B[0]?.id;const a=find(m.a),b=find(m.b);if(a&&b&&!m.own)m.k=Rating.bestShoe(a,b,S.occ);return[a,b,m.k||'putih']}
const pas=e=>{const c=e.querySelector('.on');return c?c.offsetLeft-(e.clientWidth-c.offsetWidth)/2:0};
function rel(id,slot,cur,halus){
 const e=$(id),L=of(slot),k=L.map(kode).join('|');
 if(e.dataset.k!==k||!e.children.length){e.dataset.k=k;e.innerHTML=L.map(g=>`<button class="hang" data-g="${esc(g.id)}" aria-label="${esc(g.name)}">${Baju.img(g)}</button>`).join('')||`<button class="hang on" data-foto="${slot}" aria-label="Foto ${slot==='atas'?'atasan':'bawahan'}">${Baju.kosong(slot==='atas')}</button>`;halus=false}
 if(cur)for(const h of e.children){const on=h.dataset.g===cur.id;h.classList.toggle('on',on);h.setAttribute('aria-pressed',on)}
 e.scrollTo({left:pas(e),behavior:halus?'smooth':'instant'});
 $(id+'n').textContent=cur?cur.name:`Belum ada ${slot==='atas'?'atasan':'bawahan'}`}
const nilai=()=>{const[a,b,k]=combo();return a&&b?Rating.rate(a,b,k,S.occ,S.items):null};
function drawPilih(halus){
 $('occ').innerHTML=OCC.map(v=>teks(S.occ===v,`data-occ="${v}"`,v)).join('');
 const[a,b]=combo();rel('ra','atas',a,halus);rel('rb','bawah',b,halus);drawTag()}
function drawTag(){
 const r=nilai(),x=saran?`Saran ${saran} dari ${S.res.length}. `:'';$('tag').disabled=!r;$('tag').hidden=!NILAI&&!!r;$('saran').hidden=NILAI||!r;$('saran').textContent=kerja?'Foto realistisnya lagi dibikin, 1 sampai 3 menit.':x.trim();$('cari').hidden=$('mlive').hidden=!r;$('basli').hidden=!r;$('mulai').hidden=!!r;
 $('tag').innerHTML=r?`<b>${r.s}</b><span>${x}${r.verdict[0]}</span><em>Lihat nilai</em>`:'<span>Gantungannya masih kosong. Foto minimal satu atasan dan satu bawahan, dilipat juga boleh.</span>'}
function drawLabel(){
 const[a,b,k]=combo(),r=nilai();if(!r)return;
 const N={warna:'Warna',motif:'Motif',acara:`Buat ${S.occ.toLowerCase()}`,potongan:'Potongan',sepatu:'Sepatu'},v=S.log.filter(l=>l.a===a.id&&l.b===b.id&&l.occ===S.occ).at(-1)?.v;
 $('lisi').innerHTML=`<div class="atasnya"><b>${r.s}</b><div class="duo">${Baju.img(a)}${Baju.img(b)}</div></div><h2 id="lt">${r.verdict[0]}</h2><p>${esc(a.name)} + ${esc(b.name)}</p>
 <dl>${Object.entries(N).map(([n,t])=>`<div><dt>${t}</dt><dd>${r.rows[n][0]}</dd><p>${esc(r.rows[n][1])}</p></div>`).join('')}</dl>
 ${r.swap?`<button class="swap" data-swap="${esc(JSON.stringify(r.swap))}"><strong>${esc(r.swap.txt)}</strong> Nilainya jadi ${r.swap.s}</button>`:''}
 <h3>Cocok ke mana?</h3><div class="ke">${r.fit.map(([n,s])=>`<div><strong>${s}</strong>${n}</div>`).join('')}</div>
 <h3>Sepatunya</h3><div class="pilih">${Object.entries(SHOE).map(([n,d])=>teks(n===k,`data-shoe="${n}"`,`<i style="background:${d[1]}"></i>${d[0]}`)).join('')}</div>
 <h3>Jadi dipakai?</h3><div class="pilih">${teks(v==='pakai','data-log="pakai"','Gua pakai')}${teks(v==='tolak','data-log="tolak"','Nggak suka')}</div>
 <p class="kecil">Nilainya dari aturan warna, motif, dan tingkat rapi, bukan AI. Selera lu tetap yang nentuin.</p>`}
function drawCloset(){
 question();$('cnt').textContent=S.items.length;
 const has=Object.keys(KIND).filter(k=>S.items.some(x=>x.kind===k));if(!['semua','atas','bawah',...has].includes(fk))fk='semua';
 const e=$('fk'),sx=e.scrollLeft;e.innerHTML=[['semua','Semua'],['atas','Atasan'],['bawah','Bawahan'],...has.map(k=>[k,KIND[k][0]])].map(([v,t])=>teks(fk===v,`data-fk="${v}"`,t)).join('');e.scrollLeft=sx;
 const C=[...new Set(S.items.map(x=>Rating.shade(x.color)))].sort();if(!C.includes(fc))fc='';$('fc').innerHTML='<option value="">Semua warna</option>'+C.map(c=>`<option ${c===fc?'selected':''} value="${c}">${cap(c)}</option>`).join('');$('filters').hidden=!S.items.length;$('contoh').textContent=S.contoh===0?'Munculin baju contoh':'Sembunyiin baju contoh';
 $('list').innerHTML=S.items.filter(x=>(fk==='semua'||x.slot===fk||x.kind===fk)&&(!fc||Rating.shade(x.color)===fc)).reverse().map(x=>`<button data-id="${esc(x.id)}">${Baju.img(x)}<span>${esc(x.name)}</span></button>`).join('')||(S.items.length?'<p>Nggak ada yang cocok sama saringan ini.</p>':[1,0,1].map(u=>`<div>${Baju.kosong(u)}</div>`).join('')+'<p>Belum ada baju. Ketuk Ambil foto, terus jepret satu-satu. Jenisnya ditebak otomatis.</p>')}
function drawMe(){const m=S.me;
 $('mename').textContent=m?.name||'Profil';
 $('meinfo').innerHTML=m?[['Tinggi',m.h,'cm'],['Berat',m.w,'kg'],['Lingkar dada',m.chest,'cm'],['Lingkar pinggang',m.waist,'cm']].map(([t,v,u])=>`<div><dt>${t}</dt><dd>${v?`${v} ${u}`:'Belum diisi'}</dd></div>`).join(''):'<div><dt>Ukuran badan</dt><dd>Belum diisi</dd></div>';$('meedit').textContent=m?'Ubah ukuran':'Isi ukuran';
 $('body').innerHTML=S.body?`<img src="${esc(S.body)}" alt="Foto badan">`:'';$('bdel').hidden=!S.body}

// ---------- Foto masuk lemari ----------
const pic=src=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error('foto'));i.src=src});
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
async function resize(src,m){const i=await pic(src);const k=Math.min(1,m/Math.max(i.width,i.height)),c=canvas(i.width*k|0,i.height*k|0);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.82)}
async function shrink(f,m){const u=URL.createObjectURL(f);try{return await resize(u,m)}finally{URL.revokeObjectURL(u)}}
const kotak=async src=>{const i=await pic(src),s=Math.min(i.width,i.height),n=Math.min(720,s),c=canvas(n,n);c.getContext('2d').drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,n,n);return c};
async function put(full){
 const img=await resize(full,360),t=Kain.olah(await kotak(full)),x={id:'g'+Date.now()+Math.random().toString(36).slice(2,6),kind:'kaos',slot:'atas',name:'',neck:t.color,len:'pendek',fit:'regular',formal:2,img,det:1,auto:1,baca:1,...t};
 autoname(x);S.items.push(x);await keep(x.id,img,full);await simpanKain(x);await save();navigator.storage?.persist?.().catch(()=>{});antre(x);return x}
// Baju dari versi sebelumnya: kainnya diambil dari foto yang udah kesimpen.
async function lengkapi(){for(const x of S.items.filter(x=>x.olah)){delete x.olah;try{const t=Kain.olah(await kotak((await penuh(x.id))||x.img));x.kain=t.kain;x.kp=t.kp;x.cap=t.cap;if(t.cap&&x.pat==='polos')x.pat='logo';await simpanKain(x);await new Promise(r=>setTimeout(r,30))}catch{}}save();draw()}
async function add(files){let ok=0,bad=0;for(const f of files){$('cmsg').textContent=`Lagi masukin foto ${ok+bad+1} dari ${files.length}...`;try{await put(await shrink(f,800));ok++}catch{bad++}}
 draw();$('cmsg').textContent=`${ok} baju masuk lemari.${bad?` ${bad} foto nggak kebaca.`:''}`}
function removeItem(id){const i=S.items.findIndex(x=>x.id===id);return[i,S.items.splice(i,1)[0]]}

// Kamera jepret beruntun: tinggal jepret, jenisnya ditebak di belakang layar.
let cam=null,camRun=0,shots=[],busy=Promise.resolve();
function drawSnap(){
 $('st').textContent=shots.length?`${shots.length} baju masuk`:'Foto baju';const l=shots.at(-1);if(l)$('smsg').textContent=l.baca?'Masuk. Lanjut jepret, jenisnya lagi ditebak.':`Kayaknya ${KIND[l.kind][0].toLowerCase()}. Nanti dicek lagi.`;$('sundo').hidden=!l;$('sprev').innerHTML=l?Baju.img(l):Baju.kosong(true)}
async function openSnap(){
 const my=++camRun;shots=[];$('shut').disabled=true;$('smsg').textContent='Izinin kamera dulu ya.';drawSnap();$('snap').showModal();Tebak.siap();
 try{const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}}});
  if(my!==camRun){s.getTracks().forEach(t=>t.stop());return}
  cam=s;$('sv').srcObject=s;await $('sv').play().catch(()=>{});$('shut').disabled=false;$('smsg').textContent='Pasin baju sampai menuhin kotak, terus jepret.'}
 catch{if(my===camRun)$('smsg').textContent='Kameranya belum bisa dipakai. Izinin di pengaturan browser, atau tutup ini dan pilih dari galeri.'}}
function shut(){
 const v=$('sv');if(!v.videoWidth)return;const b=v.getBoundingClientRect(),f=$('frame').getBoundingClientRect(),k=Math.max(b.width/v.videoWidth,b.height/v.videoHeight),s=f.width/k; // isi kotak panduan aja
 const c=canvas(720,720);c.getContext('2d').drawImage(v,v.videoWidth/2+(f.left+f.width/2-b.left-b.width/2)/k-s/2,v.videoHeight/2+(f.top+f.height/2-b.top-b.height/2)/k-s/2,s,s,0,0,720,720);
 const full=c.toDataURL('image/jpeg',.82);v.classList.remove('flash');void v.offsetWidth;v.classList.add('flash');
 busy=busy.then(()=>put(full)).then(x=>{shots.push(x);drawSnap()}).catch(()=>{$('smsg').textContent='Yang tadi gagal disimpan. Jepret lagi ya.'})}
$('shot').onclick=openSnap;$('shut').onclick=shut;$('sx').onclick=()=>$('snap').close();
$('sundo').onclick=()=>{const x=shots.pop();if(!x)return;removeItem(x.id);drop(x.id);save();$('smsg').textContent=`${x.name} dihapus.`;drawSnap()};
$('snap').onclose=()=>{camRun++;cam?.getTracks().forEach(t=>t.stop());cam=null;$('sv').srcObject=null;busy.then(()=>{fk='semua';fc='';draw();$('cmsg').textContent=shots.length?`${shots.length} baju masuk lemari.`:''})};
addEventListener('pagehide',()=>cam&&$('snap').close());

// ---------- Cari outfit ----------
function go(){
 const A=of('atas').filter(x=>!x.baca),B=of('bawah').filter(x=>!x.baca);if(!A.length||!B.length){$('saran').textContent='Fotonya masih dibaca. Tunggu sebentar.';return}
 const kunci=S.occ+A.concat(B).map(kode).join()+S.log.length;
 if(saran&&S.kunci===kunci&&saran<S.res.length)saran++;
 else{
  const all=[];for(const a of A)for(const b of B){const k=Rating.bestShoe(a,b,S.occ),t=Rating.total(a,b,k,S.occ),l=S.log.filter(z=>z.a===a.id&&z.b===b.id).at(-1);all.push({a:a.id,b:b.id,q:t.s-(l?.v==='tolak'?40:l?.v==='pakai'?3:0)})}
  all.sort((x,y)=>y.q-x.q);const out=[],used={}; // biar tiga pilihannya nggak baju yang itu-itu aja
  for(const lim of[1,2,9])for(const o of all){if(out.length===3)break;if(out.includes(o)||(used[o.a]||0)>=lim||(used[o.b]||0)>=lim+1)continue;out.push(o);used[o.a]=(used[o.a]||0)+1;used[o.b]=(used[o.b]||0)+1}
  S.res=out.sort((x,y)=>y.q-x.q);S.kunci=kunci;saran=1}
 const o=S.res[saran-1];S.mix={a:o.a,b:o.b,k:'putih'};drawPilih(true);save()}
const live=()=>Live.open({atas:of('atas'),bawah:of('bawah'),a:S.mix.a,b:S.mix.b},S.body,shape());
function show(t){tab=t;draw();scrollTo(0,0)}
// Diperiksa dari atas ke bawah dulu, baru label nilainya turun.
let scanT=0;function scan(){if(scanT)return;const h=$('rels'),diam=matchMedia('(prefers-reduced-motion:reduce)').matches;h.classList.add('scan');scanT=setTimeout(()=>{scanT=0;h.classList.remove('scan');drawLabel();$('label').showModal();$('label').scrollTop=0},diam?0:1000)}
// Rel digeser: baju yang paling tengah jadi pilihan.
for(const[id,s]of[['ra','a'],['rb','b']]){let t;$(id).addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{const e=$(id);if(tab!=='pilih'||!e.clientWidth)return;const m=e.scrollLeft+e.clientWidth/2,c=[...e.children].filter(h=>h.dataset.g).sort((x,y)=>Math.abs(x.offsetLeft+x.offsetWidth/2-m)-Math.abs(y.offsetLeft+y.offsetWidth/2-m))[0];
  if(!c||S.mix[s]===c.dataset.g)return;S.mix[s]=c.dataset.g;S.mix.own=0;saran=0;const g=find(c.dataset.g);for(const h of e.children){h.classList.toggle('on',h===c);h.setAttribute('aria-pressed',h===c)}$(id+'n').textContent=g.name;drawTag();save()},110)},{passive:true})}
addEventListener('resize',()=>{if(tab==='pilih')for(const i of['ra','rb'])$(i).scrollTo({left:pas($(i)),behavior:'instant'})});

// ---------- Lihat aslinya ----------
// Foto realistis dari AI. Gratis: Padu nyiapin foto dan perintah, orangnya nerusin ke ChatGPT atau Gemini, hasilnya dimasukin balik.
// Otomatis: lewat server/server.py, cuma kalau servernya nyala dan kuncinya diisi.
let AI=null,kerja=null;const jejak=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)};
const lokal=['localhost','127.0.0.1'].includes(location.hostname);
const cekAI=async()=>{if(lokal)try{const r=await fetch('api/siap');AI=r.ok?await r.json():null}catch{AI=null}return AI};
const kunciAsli=(a,b)=>'a:'+jejak([S.body.length,S.body.slice(-400),a.id,kode(a),b.id,kode(b)].join('|'));
const jpg=(im,W,H,bg)=>{const c=canvas(W,H),x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,W,H);const k=Math.min(W/im.width,H/im.height);x.drawImage(im,(W-im.width*k)/2,(H-im.height*k)/2,im.width*k,im.height*k);return c.toDataURL('image/jpeg',.9)};
async function fotoBaju(g){if(!g.contoh){const f=await penuh(g.id);if(f)return f}return jpg(await pic(await Baju.url(g)),800,1000,'#ffffff')}
function layar(isi,tombol){$('aisi').innerHTML=isi;$('atombol').innerHTML=tombol+'<button class="biasa" data-asli="tutup">Tutup</button>';if(!$('asli').open)$('asli').showModal()}
async function asli(ulang){
 const[a,b]=combo();if(!a||!b)return;
 if(kerja)return layar('<h2>Masih dibikin</h2><p>Biasanya 1 sampai 3 menit. Tutup aja, nanti muncul sendiri.</p>','');
 if(!S.body)return layar('<h2>Butuh foto badan</h2><p>Pakai foto dari kepala sampai kaki, di tempat terang.</p>','<button class="kunci" data-asli="badan">Tambah foto</button>');
 const ada=await tx('readonly',s=>s.get(kunciAsli(a,b))).catch(()=>null);if(ada&&ulang!==true)return hasilAsli(ada,a,b);
 await cekAI();
 if(!AI?.layanan)return gratis(a,b);
 layar(`<h2>Bikin foto realistis?</h2><p>${esc(a.name)} + ${esc(b.name)}</p><p>Foto badan lu dan gambar dua baju ini dikirim ke <strong>${esc(AI.layanan)}</strong>, dan bisa kena biaya di akun lu. Sisa jatah hari ini ${+AI.sisa} gambar.</p>`,'<button class="kunci" data-asli="kirim">Kirim dan bikin</button>')}
const PERINTAH=(a,b)=>`Foto 1 adalah saya. Gambar 2 adalah atasan saya (${a.name}) dan gambar 3 adalah bawahan saya (${b.name}). ${a.contoh||b.contoh?'Gambar baju bisa berupa ilustrasi: buat jadi kain asli dengan warna, motif, dan potongan yang sama.':'Bajunya difoto dalam keadaan dilipat.'}

Buat satu foto realistis saya memakai atasan dan bawahan itu.

- Jangan ubah wajah, rambut, warna kulit, bentuk badan, pose, dan latar dari foto 1.
- Bajunya harus sama persis dengan gambar 2 dan 3: warna, motif, jarak garis, bentuk kerah, logo, dan letak logonya.
- Perhatikan warna tiap bagian secara terpisah. Warna kerah bisa beda dari warna garis atau badan baju.
- Bayangan gelap di foto baju adalah bayangan HP, bukan motif. Abaikan.
- Panjang bawahan: ${{pendek:'pendek, di atas lutut',rok:'rok'}[b.len]||'panjang sampai mata kaki'}. Kalau kaki di foto 1 tidak kelihatan sampai bawah, tampilkan sampai batas foto saja.
- Kain jatuh alami di badan: ada lipatan, ketebalan, dan bayangan yang cocok dengan cahaya di foto 1.
- Jangan tambah aksesori, tulisan, atau pakaian lain.`;
let paket=null;
async function gratis(a,b){
 paket=null;const bagi=!!navigator.canShare?.({files:[new File(['x'],'x.jpg',{type:'image/jpeg'})]});
 layar(`<h2>Bikin foto realistis, gratis</h2><p>${esc(a.name)} + ${esc(b.name)}</p><ol class="langkah"><li><button class="biasa" data-asli="salin">Salin perintah</button></li><li><button class="biasa" data-asli="bagi" disabled>${bagi?'Kirim 3 foto':'Simpan 3 foto'}</button><p>${bagi?'Pilih ChatGPT atau Gemini. Kalau nggak ada di daftar, simpan fotonya dulu.':'Upload ketiganya ke ChatGPT atau Gemini.'} Tempel perintahnya di sana, terus kirim.</p></li><li><label class="btn kunci">Masukin hasilnya<input id="ahasil" type="file" accept="image/*"></label><p>Simpan gambar jadinya ke galeri, terus pilih di sini.</p></li></ol><p class="kecil">Foto badan lu bakal masuk ke layanan yang lu pilih. Padu sendiri nggak nyimpen di luar HP ini.</p><p id="apesan" role="status"></p>`,'');
 const k=kunciAsli(a,b);$('ahasil').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const g=await shrink(f,1500);await tx('readwrite',s=>s.put(g,k)).catch(()=>{});hasilAsli(g,a,b)}catch{$('apesan').textContent='Fotonya nggak kebaca. Coba simpan ulang sebagai JPG atau PNG.'}};
 try{const L=[['1-badan',jpg(...await pic(S.body).then(i=>[i,i.width,i.height,'#ffffff']))],['2-atasan',await fotoBaju(a)],['3-bawahan',await fotoBaju(b)]];
  const files=await Promise.all(L.map(async([n,d])=>{const m=d.slice(5,d.indexOf(';'));return new File([Uint8Array.from(atob(d.split(',')[1]),c=>c.charCodeAt(0))],n+(m==='image/png'?'.png':'.jpg'),{type:m})}));
  paket={files,bagi,teks:PERINTAH(a,b)};const t=document.querySelector('[data-asli=bagi]');if(t)t.disabled=false}
 catch{$('apesan').textContent='Foto bajunya nggak kebaca. Coba foto ulang bajunya.'}}
async function salin(){const t=paket?.teks||PERINTAH(...combo());try{await navigator.clipboard.writeText(t);$('apesan').textContent='Perintahnya udah disalin.'}catch{const e=document.createElement('textarea');e.value=t;e.rows=6;e.readOnly=true;e.style.width='100%';$('apesan').replaceChildren('Salin manual teks ini:',e);e.select()}}
async function bagikan(){if(!paket)return;if(paket.bagi)try{await navigator.share({files:paket.files});$('apesan').textContent='Udah dikirim. Jangan lupa tempel perintahnya.';return}catch(e){if(e.name==='AbortError')return}
 for(const f of paket.files){const u=URL.createObjectURL(f),l=document.createElement('a');l.href=u;l.download=f.name;l.click();setTimeout(()=>URL.revokeObjectURL(u),9000);await new Promise(r=>setTimeout(r,350))}$('apesan').textContent='Tiga fotonya udah disimpan.'}
function hasilAsli(f,a,b){layar(`<img src="${esc(f)}" alt="Lu pakai ${esc(a.name)} dan ${esc(b.name)}"><p>${esc(a.name)} + ${esc(b.name)}. Dibikin AI, jadi warna dan detailnya bisa meleset dikit.</p>`,`<a class="kunci" download="padu.jpg" href="${esc(f)}">Simpan foto</a><button class="tipis" data-asli="ulang">Bikin ulang</button>`)}
async function kirimAsli(){
 const[a,b]=combo();if(kerja||!a||!b||!S.body)return;$('asli').close();const k=kunciAsli(a,b);kerja=k;drawPilih();
 try{const isi={badan:jpg(...await pic(S.body).then(i=>[i,i.width,i.height,'#ffffff'])),atasan:await fotoBaju(a),bawahan:await fotoBaju(b),namaAtasan:a.name,namaBawahan:b.name,panjang:b.len,ilustrasi:!!(a.contoh||b.contoh)};
  const r=await fetch('api/asli',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(isi)}),d=await r.json();if(!d.foto)throw Error(d.pesan||'Gagal. Coba lagi.');
  await tx('readwrite',s=>s.put(d.foto,k)).catch(()=>{});kerja=null;if($('live').open||$('snap').open)$('saran').textContent='Foto realistisnya udah jadi.';else hasilAsli(d.foto,a,b)}
 catch(e){kerja=null;layar(`<h2>Belum jadi</h2><p>${esc(e instanceof TypeError?'Servernya nggak nyaut. Pastiin masih nyala.':e.message)}</p>`,'')}
 if(tab==='pilih')drawPilih()}
$('basli').onclick=asli;

// ---------- Profil ----------
const RF=['name','h','w','chest','waist'];
function openReg(){for(const k of RF)$('r-'+k).value=S.me?.[k]||'';$('regt').textContent=S.me?'Ukuran badan':'Kenalan dulu';$('reg').showModal()}
$('regf').onsubmit=e=>{e.preventDefault();const m={};for(const k of RF){const v=$('r-'+k).value.trim();m[k]=k==='name'?v:+v||0}S.me=m;$('reg').close();draw();save()};
$('rskip').onclick=()=>$('reg').close();$('reg').onclose=()=>{S.met=1;save()};$('meedit').onclick=openReg;

// ---------- Detail baju ----------
function edit(id){const x=find(id);if(!x)return;editing=id;$('efoto').src=x.img;$('edel').hidden=!!x.contoh;$('e-kind').innerHTML=JENIS();for(const k of['name','kind','len','pat','fit','color','accent','formal'])$('e-'+k).value=x[k];preview();$('dlg').showModal();$('dlg').scrollTop=0}
const isian=()=>{const x=find(editing);const g={slot:KIND[$('e-kind').value][1]};for(const k of['kind','len','pat','fit','color','accent'])g[k]=$('e-'+k).value;const sama=g.color===x.color&&(g.pat===x.pat||g.pat==='logo'||x.pat==='logo');return{...g,neck:g.color===x.color?x.neck:g.color,kain:sama?x.kain:'',kp:x.kp,cap:g.pat==='logo'||g.pat===x.pat?x.cap:null}};
function preview(){$('egambar').innerHTML=Baju.img(isian())}
$('e-kind').onchange=e=>{const d=KIND[e.target.value];$('e-len').value=d[2];$('e-formal').value=d[3];if(d[4])$('e-pat').value=d[4];else if($('e-pat').value==='denim')$('e-pat').value='polos'};
$('ed').addEventListener('input',preview);$('ed').addEventListener('change',preview);
$('ecancel').onclick=()=>$('dlg').close();
$('ed').onsubmit=e=>{e.preventDefault();const x=find(editing),n=$('e-name').value;if(n!==x.name)delete x.auto;Object.assign(x,isian(),{name:n,formal:+$('e-formal').value});delete x.cek;delete x.baca;simpanKain(x);$('dlg').close();draw();save()};
$('edel').onclick=()=>{if(last)drop(last[1].id);last=removeItem(editing);$('undo').hidden=false;$('cmsg').textContent=last[1].name+' dihapus.';$('dlg').close();show('lemari');save()};
$('undo').onclick=()=>{S.items.splice(last[0],0,last[1]);last=null;$('undo').hidden=true;$('cmsg').textContent='Dibalikin.';draw();save()};

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.go)show(d.go);
 else if(d.occ){S.occ=d.occ;saran=0;S.mix.own=0;drawPilih();$('occ').querySelector('[aria-pressed=true]').focus({preventScroll:true});save()}
 else if(d.g){if(b.classList.contains('on'))edit(d.g);else{const p=b.parentElement;p.scrollTo({left:b.offsetLeft-(p.clientWidth-b.offsetWidth)/2,behavior:'smooth'})}}
 else if(d.foto){show('lemari');openSnap()}
 else if(d.asli==='tutup')$('asli').close();
 else if(d.asli==='badan'){$('asli').close();show('profil');$('body').scrollIntoView({block:'center'})}
 else if(d.asli==='ulang')asli(true);
 else if(d.asli==='salin')salin();
 else if(d.asli==='bagi')bagikan();
 else if(d.asli==='kirim')kirimAsli();
 else if(d.id)edit(d.id);
 else if(d.buka){buka=d.buka;question()}
 else if(d.cek){buka=null;pasti(find(d.cek),d.jenis);draw();save()}
 else if(b.id==='semua'){for(const x of S.items)if(x.cek?.length)pasti(x,x.cek[0]);$('cmsg').textContent='Sip, semua dicatat.';draw();save()}
 else if(d.fk){fk=d.fk;draw()}
 else if(d.shoe){S.mix.k=d.shoe;S.mix.own=1;drawLabel();drawTag();save()}
 else if(d.swap){const w=JSON.parse(d.swap);for(const k of['a','b','k'])if(w[k])S.mix[k]=w[k];S.mix.own=1;saran=0;$('label').close();drawPilih(true);save()}
 else if(d.log){const[a,c]=combo(),i=S.log.map(l=>l.a===a.id&&l.b===c.id&&l.occ===S.occ).lastIndexOf(true),v=S.log[i]?.v;if(i>=0)S.log.splice(i,1);if(v!==d.log)S.log.push({a:a.id,b:c.id,an:a.name,bn:c.name,occ:S.occ,v:d.log,t:Date.now()});drawLabel();save()}});
$('contoh').onclick=()=>{S.contoh=S.contoh===0?1:0;pasangContoh();draw();save()};$('cari').onclick=go;$('tag').onclick=scan;$('mlive').onclick=live;$('llive').onclick=()=>{$('label').close();live()};$('ltutup').onclick=()=>$('label').close();$('mulai').onclick=()=>{show('lemari');openSnap()};$('fc').onchange=e=>{fc=e.target.value;draw()};
$('gal').onchange=async e=>{const f=[...e.target.files];e.target.value='';if(!f.length)return;$('gal').disabled=true;try{await add(f)}finally{$('gal').disabled=false}};
for(const id of['bcam','bgal'])$(id).onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{S.body=await shrink(f,1100);draw();save()}catch{$('body').textContent='Foto ini nggak kebaca. Coba JPG atau PNG.'}};
$('bdel').onclick=()=>{S.body='';draw();save()};
$('wipe').onclick=()=>$('sure').showModal();$('wno').onclick=()=>$('sure').close();
$('wyes').onclick=()=>tx('readwrite',s=>s.clear()).then(()=>location.reload(),()=>{$('sure').close();$('wmsg').textContent='Gagal dihapus. Coba lagi ya.'});
load().then(()=>migrate().catch(()=>{})).then(()=>{draw();if(!S.me&&!S.met)openReg();S.items.filter(x=>x.baca).forEach(antre);if(S.items.some(x=>x.olah))lengkapi()});
}
