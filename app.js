// Padu: rel gantungan (pilih outfit), lemari, profil. Semua data di IndexedDB HP pengguna.
// Kunci: 'state' (tanpa gambar), 'i:<id>' gambar kecil, 'f:<id>' gambar penuh.
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const{OCC,KIND,SHOE}=Rating,cap=s=>s[0].toUpperCase()+s.slice(1);
let S={occ:'Nongkrong',body:'',log:[],me:null,mix:{k:'putih'},resFor:'',items:[],res:[]};
let dbp,editing=null,last=null,tab='pilih',fk='semua',fc='',saran=0;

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
 if(d){S={...S,...d};delete S.wx;if(!OCC.includes(S.occ))S.occ=S.occ==='Ngampus'?'Kampus':OCC[0];if(!OCC.includes(S.resFor))S.res=[]; // pilihan lama yang udah dihapus
  S.items=S.items.filter(x=>!/^\w+\.jpg$/.test(x.img)); // baju contoh dari versi lama dibuang
  for(const x of S.items){
   if(!x.kind){x.kind=guess(x);if(x.ask)x.ask=x.ask.includes('slot')?['kind']:x.ask.filter(k=>k!=='slot')}
   if(x.name==='Baju baru'&&x.ask?.length)x.auto=1;
   if(!x.img)x.img=await tx('readonly',s=>s.get('i:'+x.id)).catch(()=>'')||''}}
 S.res=[]}
// Data versi lama nyimpen foto di dalam state: pindahin di belakang layar, sebelum save() pertama yang ngosongin img.
async function migrate(){for(const x of S.items.filter(mine)){if(await tx('readonly',s=>s.get('i:'+x.id)))continue;const full=x.img;await keep(x.id,full,full);resize(full,360).then(t=>{x.img=t;return keep(x.id,t)}).catch(()=>{})}}
const find=id=>S.items.find(x=>x.id===id),of=s=>S.items.filter(x=>x.slot===s);

// Ukuran badan jadi pengali lebar baju, 1 = rata-rata. Lingkar asli dipakai kalau diisi.
function shape(){const m=S.me,c=v=>Math.min(1.3,Math.max(.88,v));if(!m)return{dada:1,pinggang:1};const k=1+(m.w/(m.h/100)**2-22)*.018;
 return{dada:c(m.chest?1+(m.chest/m.h-.54)*1.5:k),pinggang:c(m.waist?1+(m.waist/m.h-.46)*1.5:k)}}
// ---------- Pertanyaan sekali ketuk ----------
const PAT=[['polos','Polos'],['garis','Garis'],['kotak','Kotak-kotak'],['logo','Logo / gambar']];
function question(){
 const l=S.items.filter(x=>x.ask?.length),x=l[0],q=$('ask');q.hidden=!x;if(!x)return;
 const k=x.ask[0],o=k==='kind'?Object.entries(KIND).map(([v,d])=>[v,d[0]]):k==='pat'?PAT:[['pendek','Pendek'],['panjang','Panjang']];
 q.innerHTML=`<img src="${esc(x.img)}" alt=""><div class="isi"><strong>${k==='kind'?'Ini jenisnya apa?':k==='pat'?'Polos atau bermotif?':'Potongannya pendek atau panjang?'}</strong><div class="row">${o.map(([v,t])=>`<button data-q="${esc(x.id)}" data-a="${v}">${t}</button>`).join('')}</div>${l.length>1?`<small>${l.length-1} baju lagi yang perlu dijawab</small>`:''}</div>`}
function setKind(x,k){const d=KIND[k];x.kind=k;x.slot=d[1];x.len=d[2];x.formal=d[3];if(d[4])x.pat=d[4];else if(x.pat==='denim')x.pat='polos'}
function autoname(x){const b=`${KIND[x.kind][0].split(' /')[0]} ${Rating.shade(x.color)}`;let n=b,i=2;while(S.items.some(y=>y!==x&&y.name===n))n=`${b} ${i++}`;x.name=n}
function answer(x,v){
 const k=x.ask.shift();
 if(k==='kind'){setKind(x,v);if(x.auto)autoname(x)}else x[k]=v;
 $('cmsg').textContent=x.ask.length?'':`Sip, ${x.name} udah dicatat.`;draw();save()}

// ---------- Tampilan ----------
const teks=(on,attr,t)=>`<button ${attr} aria-pressed="${on}">${t}</button>`;
const kode=g=>[g.id,g.name,g.kind,g.color,g.accent,g.pat,g.len,g.fit].join();
function draw(){
 document.querySelectorAll('[data-tab]').forEach(e=>{e.hidden=e.dataset.tab!==tab});
 document.querySelectorAll('#nav button').forEach(b=>b.dataset.go===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 ({pilih:drawPilih,lemari:drawCloset,profil:drawMe})[tab]()}
// Pasangan yang lagi di tengah rel. Sepatu ikut dipilihin, kecuali orangnya milih sendiri.
function combo(){const A=of('atas'),B=of('bawah'),m=S.mix;if(!A.some(x=>x.id===m.a))m.a=A[0]?.id;if(!B.some(x=>x.id===m.b))m.b=B[0]?.id;const a=find(m.a),b=find(m.b);if(a&&b&&!m.own)m.k=Rating.bestShoe(a,b,S.occ);return[a,b,m.k||'putih']}
const pas=e=>{const c=e.querySelector('.on');return c?c.offsetLeft-(e.clientWidth-c.offsetWidth)/2:0};
function rel(id,slot,cur,halus){
 const e=$(id),L=of(slot),k=L.map(kode).join('|');
 if(e.dataset.k!==k||!e.children.length){e.dataset.k=k;e.innerHTML=L.map(g=>`<button class="hang" data-g="${esc(g.id)}" aria-label="${esc(g.name)}">${Baju.svg(g)}</button>`).join('')||`<button class="hang on" data-foto="${slot}" aria-label="Foto ${slot==='atas'?'atasan':'bawahan'}">${Baju.kosong(slot==='atas')}</button>`;halus=false}
 if(cur)for(const h of e.children){const on=h.dataset.g===cur.id;h.classList.toggle('on',on);h.setAttribute('aria-pressed',on)}
 e.scrollTo({left:pas(e),behavior:halus?'smooth':'instant'});
 $(id+'n').textContent=cur?cur.name:`Belum ada ${slot==='atas'?'atasan':'bawahan'}`}
const nilai=()=>{const[a,b,k]=combo();return a&&b?Rating.rate(a,b,k,S.occ,S.items):null};
function drawPilih(halus){
 $('occ').innerHTML=OCC.map(v=>teks(S.occ===v,`data-occ="${v}"`,v)).join('');
 const[a,b]=combo();rel('ra','atas',a,halus);rel('rb','bawah',b,halus);drawTag()}
function drawTag(){
 const r=nilai(),x=saran?`Saran ${saran} dari ${S.res.length}. `:'';$('tag').disabled=!r;$('cari').hidden=$('mlive').hidden=!r;$('mulai').hidden=!!r;
 $('tag').innerHTML=r?`<b>${r.s}</b><span>${x}${r.verdict[0]}</span><em>Lihat nilai</em>`:'<span>Gantungannya masih kosong. Foto minimal satu atasan dan satu bawahan, dilipat juga boleh.</span>'}
function drawLabel(){
 const[a,b,k]=combo(),r=nilai();if(!r)return;
 const N={warna:'Warna',motif:'Motif',acara:`Buat ${S.occ.toLowerCase()}`,potongan:'Potongan',sepatu:'Sepatu'},v=S.log.filter(l=>l.a===a.id&&l.b===b.id&&l.occ===S.occ).at(-1)?.v;
 $('lisi').innerHTML=`<div class="atasnya"><b>${r.s}</b><div class="duo">${Baju.svg(a,{gantung:false})}${Baju.svg(b,{gantung:false})}</div></div><h2 id="lt">${r.verdict[0]}</h2><p>${esc(a.name)} + ${esc(b.name)}</p>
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
 const C=[...new Set(S.items.map(x=>Rating.shade(x.color)))].sort();if(!C.includes(fc))fc='';$('fc').innerHTML='<option value="">Semua warna</option>'+C.map(c=>`<option ${c===fc?'selected':''} value="${c}">${cap(c)}</option>`).join('');$('filters').hidden=!S.items.length;
 $('list').innerHTML=S.items.filter(x=>(fk==='semua'||x.slot===fk||x.kind===fk)&&(!fc||Rating.shade(x.color)===fc)).reverse().map(x=>`<button data-id="${esc(x.id)}">${Baju.svg(x)}<span>${esc(x.name)}</span></button>`).join('')||(S.items.length?'<p>Nggak ada yang cocok sama saringan ini.</p>':[1,0,1].map(u=>`<div>${Baju.kosong(u)}</div>`).join('')+'<p>Belum ada baju. Ketuk Ambil foto, pilih jenisnya, terus jepret satu-satu.</p>')}
function drawMe(){const m=S.me;
 $('mename').textContent=m?.name||'Profil';
 $('meinfo').innerHTML=m?[['Tinggi',m.h,'cm'],['Berat',m.w,'kg'],['Lingkar dada',m.chest,'cm'],['Lingkar pinggang',m.waist,'cm']].map(([t,v,u])=>`<div><dt>${t}</dt><dd>${v?`${v} ${u}`:'Belum diisi'}</dd></div>`).join(''):'<div><dt>Ukuran badan</dt><dd>Belum diisi</dd></div>';$('meedit').textContent=m?'Ubah ukuran':'Isi ukuran';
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
function drawSnap(){const e=$('sk'),x=e.scrollLeft;e.innerHTML=Object.entries(KIND).map(([v,d])=>teks(v===kind,`data-sk="${v}"`,d[0])).join('');e.scrollLeft=x;
 $('st').textContent=shots.length?`${shots.length} baju masuk`:'Foto baju';const l=shots.at(-1);$('sundo').hidden=!l;$('sprev').innerHTML=l?Baju.svg(l):Baju.kosong(KIND[kind][1]==='atas')}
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
 const A=of('atas').filter(x=>x.ask?.[0]!=='kind'),B=of('bawah').filter(x=>x.ask?.[0]!=='kind');if(!A.length||!B.length){$('tag').querySelector('span').textContent='Jenis bajunya belum jelas. Jawab dulu pertanyaannya di Lemari.';return}
 const kunci=S.occ+A.concat(B).map(kode).join()+S.log.length;
 if(saran&&S.kunci===kunci&&saran<S.res.length)saran++;
 else{
  const all=[];for(const a of A)for(const b of B){const k=Rating.bestShoe(a,b,S.occ),t=Rating.total(a,b,k,S.occ),l=S.log.filter(z=>z.a===a.id&&z.b===b.id).at(-1);all.push({a:a.id,b:b.id,q:t.s-(l?.v==='tolak'?40:l?.v==='pakai'?3:0)})}
  all.sort((x,y)=>y.q-x.q);const out=[],used={}; // biar tiga pilihannya nggak baju yang itu-itu aja
  for(const lim of[1,2,9])for(const o of all){if(out.length===3)break;if(out.includes(o)||(used[o.a]||0)>=lim||(used[o.b]||0)>=lim+1)continue;out.push(o);used[o.a]=(used[o.a]||0)+1;used[o.b]=(used[o.b]||0)+1}
  S.res=out.sort((x,y)=>y.q-x.q);S.kunci=kunci;saran=1}
 const o=S.res[saran-1];S.mix={a:o.a,b:o.b,k:'putih'};drawPilih(true);save()}
const live=()=>Live.open(of('atas'),S.mix.a,S.body,shape());
function show(t){tab=t;draw();scrollTo(0,0)}
// Diperiksa dari atas ke bawah dulu, baru label nilainya turun.
let scanT=0;function scan(){if(scanT)return;const h=$('rels'),diam=matchMedia('(prefers-reduced-motion:reduce)').matches;h.classList.add('scan');scanT=setTimeout(()=>{scanT=0;h.classList.remove('scan');drawLabel();$('label').showModal();$('label').scrollTop=0},diam?0:1000)}
// Rel digeser: baju yang paling tengah jadi pilihan.
for(const[id,s]of[['ra','a'],['rb','b']]){let t;$(id).addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{const e=$(id);if(tab!=='pilih'||!e.clientWidth)return;const m=e.scrollLeft+e.clientWidth/2,c=[...e.children].filter(h=>h.dataset.g).sort((x,y)=>Math.abs(x.offsetLeft+x.offsetWidth/2-m)-Math.abs(y.offsetLeft+y.offsetWidth/2-m))[0];
  if(!c||S.mix[s]===c.dataset.g)return;S.mix[s]=c.dataset.g;S.mix.own=0;saran=0;const g=find(c.dataset.g);for(const h of e.children){h.classList.toggle('on',h===c);h.setAttribute('aria-pressed',h===c)}$(id+'n').textContent=g.name;drawTag();save()},110)},{passive:true})}
addEventListener('resize',()=>{if(tab==='pilih')for(const i of['ra','rb'])$(i).scrollTo({left:pas($(i)),behavior:'instant'})});

// ---------- Profil ----------
const RF=['name','h','w','chest','waist'];
function openReg(){for(const k of RF)$('r-'+k).value=S.me?.[k]||'';$('regt').textContent=S.me?'Ukuran badan':'Kenalan dulu';$('reg').showModal()}
$('regf').onsubmit=e=>{e.preventDefault();const m={};for(const k of RF){const v=$('r-'+k).value.trim();m[k]=k==='name'?v:+v||0}S.me=m;$('reg').close();draw();save()};
$('rskip').onclick=()=>$('reg').close();$('reg').onclose=()=>{S.met=1;save()};$('meedit').onclick=openReg;

// ---------- Detail baju ----------
function edit(id){const x=find(id);if(!x)return;editing=id;$('efoto').src=x.img;$('e-kind').innerHTML=Object.entries(KIND).map(([v,d])=>`<option value="${v}">${d[0]}</option>`).join('');for(const k of['name','kind','len','pat','fit','color','accent','formal'])$('e-'+k).value=x[k];preview();$('dlg').showModal();$('dlg').scrollTop=0}
const isian=()=>{const g={slot:KIND[$('e-kind').value][1]};for(const k of['kind','len','pat','fit','color','accent'])g[k]=$('e-'+k).value;return g};
function preview(){$('egambar').innerHTML=Baju.svg(isian())}
$('e-kind').onchange=e=>{const d=KIND[e.target.value];$('e-len').value=d[2];$('e-formal').value=d[3];if(d[4])$('e-pat').value=d[4];else if($('e-pat').value==='denim')$('e-pat').value='polos'};
$('ed').addEventListener('input',preview);$('ed').addEventListener('change',preview);
$('ecancel').onclick=()=>$('dlg').close();
$('ed').onsubmit=e=>{e.preventDefault();const x=find(editing),n=$('e-name').value;if(n!==x.name)delete x.auto;Object.assign(x,isian(),{name:n,formal:+$('e-formal').value,ask:[]});$('dlg').close();draw();save()};
$('edel').onclick=()=>{if(last)drop(last[1].id);last=removeItem(editing);$('undo').hidden=false;$('cmsg').textContent=last[1].name+' dihapus.';$('dlg').close();show('lemari');save()};
$('undo').onclick=()=>{S.items.splice(last[0],0,last[1]);last=null;$('undo').hidden=true;$('cmsg').textContent='Dibalikin.';draw();save()};

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.go)show(d.go);
 else if(d.occ){S.occ=d.occ;saran=0;S.mix.own=0;drawPilih();$('occ').querySelector('[aria-pressed=true]').focus({preventScroll:true});save()}
 else if(d.g){if(b.classList.contains('on'))edit(d.g);else{const p=b.parentElement;p.scrollTo({left:b.offsetLeft-(p.clientWidth-b.offsetWidth)/2,behavior:'smooth'})}}
 else if(d.foto){kind=d.foto==='atas'?'kaos':'jeans';show('lemari');openSnap()}
 else if(d.id)edit(d.id);
 else if(d.q)answer(find(d.q),d.a);
 else if(d.fk){fk=d.fk;draw()}
 else if(d.sk){kind=d.sk;drawSnap()}
 else if(d.shoe){S.mix.k=d.shoe;S.mix.own=1;drawLabel();drawTag();save()}
 else if(d.swap){const w=JSON.parse(d.swap);for(const k of['a','b','k'])if(w[k])S.mix[k]=w[k];S.mix.own=1;saran=0;$('label').close();drawPilih(true);save()}
 else if(d.log){const[a,c]=combo(),i=S.log.map(l=>l.a===a.id&&l.b===c.id&&l.occ===S.occ).lastIndexOf(true),v=S.log[i]?.v;if(i>=0)S.log.splice(i,1);if(v!==d.log)S.log.push({a:a.id,b:c.id,an:a.name,bn:c.name,occ:S.occ,v:d.log,t:Date.now()});drawLabel();save()}});
$('cari').onclick=go;$('tag').onclick=scan;$('mlive').onclick=live;$('llive').onclick=()=>{$('label').close();live()};$('ltutup').onclick=()=>$('label').close();$('mulai').onclick=()=>{kind=of('atas').length?'jeans':'kaos';show('lemari');openSnap()};$('fc').onchange=e=>{fc=e.target.value;draw()};
$('gal').onchange=async e=>{const f=[...e.target.files];e.target.value='';if(!f.length)return;$('gal').disabled=true;try{await add(f)}finally{$('gal').disabled=false}};
for(const id of['bcam','bgal'])$(id).onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{S.body=await shrink(f,1100);draw();save()}catch{$('body').textContent='Foto ini nggak kebaca. Coba JPG atau PNG.'}};
$('bdel').onclick=()=>{S.body='';draw();save()};
$('wipe').onclick=()=>$('sure').showModal();$('wno').onclick=()=>$('sure').close();
$('wyes').onclick=()=>tx('readwrite',s=>s.clear()).then(()=>location.reload(),()=>{$('sure').close();$('wmsg').textContent='Gagal dihapus. Coba lagi ya.'});
load().then(()=>migrate().catch(()=>{})).then(()=>{draw();if(!S.me&&!S.met)openReg()});
}
