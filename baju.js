// Gambar baju di gantungan, dari jenis, warna, motif, panjang, dan fit. Baju.svg(item, {gantung})
window.Baju=(()=>{
let n=0;const hex=(c,d)=>/^#[0-9a-f]{6}$/i.test(c)?c:d;
function fill(g,id){const c=hex(g.color,'#888888'),k=hex(g.accent,'#dddddd');
 if(g.pat==='garis')return`<pattern id="${id}" width="30" height="24" patternUnits="userSpaceOnUse"><rect width="30" height="24" fill="${c}"/><rect y="9" width="30" height="5" fill="${k}"/></pattern>`;
 if(g.pat==='kotak')return`<pattern id="${id}" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="${c}"/><path d="M4 0V16M0 4H16" stroke="${k}" stroke-width="2"/><path d="M11 0V16M0 11H16" stroke="#fff" stroke-opacity=".4"/></pattern>`;
 return`<linearGradient id="${id}"><stop stop-color="${c}"/></linearGradient>`}
const HOOK='<path d="M100 40V28Q112 22 106 14Q98 8 92 17" fill="none" stroke="#5f6c67" stroke-width="3.5"/>',WOOD='<path d="M50 56L100 36L150 56" fill="none" stroke="#a9713f" stroke-width="7" stroke-linecap="round"/>',CLIP='<path d="M100 32V26Q112 21 106 13Q98 7 92 16" fill="none" stroke="#5f6c67" stroke-width="3.5"/><path d="M56 32H144" stroke="#5f6c67" stroke-width="5"/>';
function atasan(g,u){
 const w={slim:-5,regular:0,loose:7}[g.fit]||0,l=57-w,r=143+w,warm=g.kind==='sweater'||g.kind==='jaket',b=g.kind==='jaket'?200:206;
 const d=g.len==='panjang'?`M76 40Q100 58 124 40L156 52L${186+w} 176L${161+w} 183L${r-1} 106V${b}Q100 ${b+6} ${l+1} ${b}V106L${39-w} 183L${14-w} 176L44 52Z`:`M76 40Q100 58 124 40L156 52L${190+w} 100L${163+w} 119L${r} 96V${b}Q100 ${b+6} ${l} ${b}V96L${37-w} 119L${10-w} 100L44 52Z`;
 let x=`<path d="M${l} 100Q${l+8} 150 ${l} ${b}Q${l+16} ${b+3} ${l+23} ${b+2}Q${l+14} 150 ${l} 100ZM${r} 100Q${r-10} 150 ${r} ${b}Q${r-14} ${b+3} ${r-20} ${b+2}Q${r-12} 150 ${r} 100Z" fill="#000" opacity=".13"/><path d="M76 40Q100 58 124 40Q121 66 100 67Q79 66 76 40Z" fill="#000" opacity=".28"/>`;
 const c=hex(g.color,'#888888'),collar=`<path d="M76 40L87 72L100 60L113 72L124 40" fill="${c}" stroke="#0004" stroke-width="1.5"/>`;
 if(g.kind==='kemeja')x+=`<path d="M100 62V${b+2}" stroke="#0003" stroke-width="2"/>${[84,112,140,168].map(y=>`<circle cx="104" cy="${y}" r="2" fill="#0005"/>`).join('')}${collar}`;
 if(g.kind==='polo')x+=`<path d="M96 62H105V96H96Z" fill="#0002"/><circle cx="100.5" cy="74" r="1.8" fill="#fff9"/><circle cx="100.5" cy="86" r="1.8" fill="#fff9"/>${collar}`;
 if(g.kind==='jaket')x+=`<path d="M100 56V${b+3}" stroke="#fff8" stroke-width="3" stroke-dasharray="3 2"/><path d="M${l+10} 150L${l+24} 172M${r-10} 150L${r-24} 172" stroke="#0004" stroke-width="2.5"/>${collar}`;
 if(warm)x+=`<path d="M${l+1} ${b-10}Q100 ${b-4} ${r-1} ${b-10}V${b}Q100 ${b+6} ${l+1} ${b}Z" fill="#000" opacity=".16"/>`;
 if(g.pat==='logo')x+=`<rect x="84" y="92" width="32" height="26" rx="5" fill="${hex(g.accent,'#dddddd')}"/>`;
 return[d,x,`0 ${u?0:32} 200 ${u?220:184}`]}
function bawahan(g,u){
 const w={slim:-6,regular:0,loose:8}[g.fit]||0,j=g.pat==='denim',s=j?hex(g.accent,'#c98f45'):'#0004',box=u?'0 0 200 250':'24 24 152 224';
 if(g.len==='rok'||g.kind==='rok')return[`M62 30H138L${164+w} 182Q100 196 ${36-w} 182Z`,`<path d="M62 30H138L140 42H60Z" fill="#000" opacity=".2"/><path d="M80 44L68 188M100 44V191M120 44L132 188" stroke="#0002" stroke-width="3"/>`,box];
 const e=g.len==='pendek'?140:242,t=(e-30)/212,o=(a,b)=>a+(b-a)*t,L=o(56,42-w),R=o(144,158+w),i=e===140?92:88+w/3,k=200-i;
 return[`M56 30H144L${R} ${e}H${k}L100 96L${i} ${e}H${L}Z`,`<path d="M56 30H144L145 44H55Z" fill="#000" opacity=".2"/><path d="M${L} ${e}L56 30L66 44Q${L+14} ${e*.6} ${L+14} ${e}ZM${R} ${e}L144 30L134 44Q${R-14} ${e*.6} ${R-14} ${e}Z" fill="#000" opacity=".12"/><path d="M100 44V94M58 62Q74 66 80 44M142 62Q126 66 120 44" fill="none" stroke="${s}" stroke-width="2"/>${g.kind==='santai'?'<path d="M96 40Q90 60 93 68M104 40Q110 58 107 70" fill="none" stroke="#fffb" stroke-width="2.5" stroke-linecap="round"/>':''}`,box]}
function svg(g,{gantung=true}={}){const id='kain'+n++,up=g.slot==='atas',[d,x,b]=up?atasan(g,gantung):bawahan(g,gantung);
 return`<svg viewBox="${b}" preserveAspectRatio="xMidY${gantung?'Min':'Mid'} meet" aria-hidden="true"><defs>${fill(g,id)}</defs>${gantung?up?HOOK+WOOD:CLIP:''}<path d="${d}" fill="url(#${id})"/>${x}</svg>`}
const kosong=up=>`<svg viewBox="0 0 200 ${up?220:250}" preserveAspectRatio="xMidYMin meet" aria-hidden="true">${up?HOOK+WOOD+'<path d="M50 56H150" stroke="#a9713f" stroke-width="5"/>':CLIP}</svg>`;
return{svg,kosong}})();
