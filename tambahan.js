/* JOY CORPORATION - tambahan (versi lengkap, pemeriksaan gambar berbasis hash) */
(function(){
const DEFSOP='Resolusi tinggi (minimal 4 MP), tajam, cahaya bersih, komposisi rapi. Tanpa wajah orang nyata, merek, logo, teks, tanda air, karakter berhak cipta, atau nama seniman. Setiap gambar dalam satu set harus berbeda (sudut, komposisi, warna). Gaya komersial yang siap dipakai bisnis dan kreator. Tandai bahwa konten dibuat dengan bantuan AI. Judul, deskripsi, dan 25 kata kunci dalam bahasa Inggris.';

/* Opsi panjang produk (dipakai Setelan dan SOP) */
const LEN_OPTS={
 short:{label:'Pendek (5 bab)',prodRule:'Tulis produk dalam 5 bab yang padat dan praktis.'},
 medium:{label:'Sedang (8 bab)',prodRule:'Tulis produk dalam 8 bab dengan contoh dan langkah praktis.'},
 long:{label:'Panjang (12 bab)',prodRule:'Tulis produk dalam 12 bab, lengkap dengan contoh, checklist, dan template.'},
 premium:{label:'Premium SOP (40+ hal.)',prodRule:'Tulis produk premium 40+ halaman: 10 modul, 6 worksheet, contoh, template, checklist, dan FAQ.'}
};
Object.keys(LEN_OPTS).forEach(k=>{LEN_OPTS[k]._d=LEN_OPTS[k].prodRule});

S.sopTxt=S.sopTxt||{};
S.work.kind=S.work.kind||'digital';
S.cache=S.cache||{};
S.badHash=S.badHash||[];
S.markets=S.markets||[
 {n:'Adobe Stock',u:'https://contributor.stock.adobe.com/',k:'foto'},
 {n:'Shutterstock',u:'https://submit.shutterstock.com/',k:'foto'},
 {n:'Dreamstime',u:'https://www.dreamstime.com/upload',k:'foto'},
 {n:'Redbubble',u:'https://www.redbubble.com/portfolio/images/new',k:'foto'},
 {n:'Etsy',u:'https://www.etsy.com/sell',k:'both'},
 {n:'Creative Market',u:'https://creativemarket.com/sell',k:'both'},
 {n:'Lemon Squeezy',u:'https://app.lemonsqueezy.com/',k:'digital'}];

const valid=u=>/^https?:\/\/[^\s"'<>]+$/i.test(u||'');
const linksOf=a=>[].concat(a.link?[{n:'Gumroad',u:a.link}]:[],a.links||[]).filter(x=>valid(x.u));
const fotoSop=()=>S.sopTxt.foto||DEFSOP;
const applySop=()=>{for(const k in LEN_OPTS){LEN_OPTS[k].prodRule=S.sopTxt[k]||LEN_OPTS[k]._d}};
applySop();

/* Dipanggil dari SYSP di index.html (lihat catatan) */
window.sopNote=function(){
 const k=(S.len&&S.len!=='auto_research')?S.len:'premium';
 const t=S.sopTxt[k];
 return t?'\n\nOWNER SOP (wajib dipatuhi):\n'+t:'';
};

/* ---- Request: pilihan jenis produk ---- */
const _req=request;
request=function(m){
 _req(m);
 const man=[].slice.call(m.children).find(x=>/Request manual/.test(x.textContent));
 const kc=el('div','card');
 kc.append(el('b',null,'Jenis produk'),el('div','mut','Pilihan ini dipakai oleh WORKING dan Request manual.'));
 const kr=el('div','row');kr.style.margin='8px 0';
 [['digital','Produk digital'],['foto','Produk foto/art']].forEach(([k,l])=>{
  const b=el('button','btn sm'+(S.work.kind===k?'':' alt'),l);
  b.disabled=wk.run||busy;
  b.onclick=()=>{S.work.kind=k;save();draw()};
  kr.append(b);
 });
 kc.append(kr);
 if(S.work.kind==='foto'){
  kc.append(el('div','mut','Jumlah gambar per set (1 sampai 12):'));
  const nf=el('input');nf.type='number';nf.inputMode='numeric';nf.min=1;nf.max=12;nf.value=S.work.nfoto||6;
  nf.onchange=()=>{S.work.nfoto=Math.max(1,Math.min(12,parseInt(nf.value)||6));nf.value=S.work.nfoto;save()};
  kc.append(nf);
 }
 if(man){
  m.insertBefore(kc,man);
  const ta=man.querySelector('textarea');
  if(ta&&S.work.kind==='foto')ta.placeholder='Tulis tema foto/art, mis. "cozy autumn coffee shop flat lay"';
 }else m.append(kc);
};

/* ---- Pemeriksaan gambar berbasis hash ---- */
const imgUrl=(p,i,rt)=>'https://image.pollinations.ai/prompt/'+encodeURIComponent(p+', ultra high resolution, professional quality, no text, no logo, no watermark')+'?width=2688&height=1792&nologo=true&seed='+((Date.now()%100000)+i*977+(rt||0)*7919);

function dimsOf(b){
 return new Promise((ok,no)=>{
  const url=URL.createObjectURL(b);const im=new Image();
  im.onload=()=>{ok({w:im.naturalWidth,h:im.naturalHeight});URL.revokeObjectURL(url)};
  im.onerror=()=>{URL.revokeObjectURL(url);no(new Error('bukan gambar'))};
  im.src=url;
 });
}
/* Ambil isi file gambar, hitung SHA-256 dan ukurannya. Gagal = err (belum bisa diperiksa). */
async function checkImg(u){
 try{
  const r=await fetch(u);
  if(!r.ok)return {u:u,err:'kode '+r.status};
  const b=await r.blob();
  const dg=await crypto.subtle.digest('SHA-256',await b.arrayBuffer());
  const hash=[...new Uint8Array(dg)].map(x=>x.toString(16).padStart(2,'0')).join('');
  const dim=await dimsOf(b);
  return {u:u,hash:hash,w:dim.w,h:dim.h,size:b.size};
 }catch(e){return {u:u,err:String(e.message||e)}}
}
/* Menilai satu set dari hasil checkImg */
function summarize(res){
 S.badHash=S.badHash||[];
 const cnt={};res.forEach(r=>{if(r.hash)cnt[r.hash]=(cnt[r.hash]||0)+1});
 let gagal=false;const why=[];
 res.forEach(r=>{
  if(r.err)return;
  if(r.hash&&(cnt[r.hash]>1||S.badHash.indexOf(r.hash)>=0)){r.bad=true;gagal=true}
  else if(r.w&&r.w<1024){r.bad=true;gagal=true;why.push('ukuran '+r.w+'x'+r.h+' terlalu kecil')}
 });
 const dup=res.filter(r=>r.hash&&cnt[r.hash]>1).length;
 if(dup)why.push(dup+' gambar identik dengan gambar lain (kemungkinan gambar peringatan kuota)');
 const old=res.filter(r=>r.hash&&r.bad&&cnt[r.hash]<=1).length;
 if(old)why.push(old+' gambar pernah ditandai gagal sebelumnya');
 const belum=res.filter(r=>r.err).length;
 if(belum)why.push(belum+' gambar belum bisa diperiksa isinya ('+res.find(r=>r.err).err+'). Periksa manual sebelum unggah');
 res.forEach(r=>{if(r.bad&&r.hash&&S.badHash.indexOf(r.hash)<0)S.badHash.push(r.hash)});
 if(S.badHash.length>300)S.badHash=S.badHash.slice(-300);
 return {gagal:gagal,pesan:why.join('. ')||'Semua gambar lolos pemeriksaan ukuran dan keunikan.',hashes:res.map(r=>r.hash||null)};
}
async function cekSet(urls){
 const res=[];
 for(let i=0;i<urls.length;i++){
  if(wk.stop)throw new Error('STOP');
  setMsg((wk.run?'WORKING | ':'')+'Memeriksa gambar '+(i+1)+'/'+urls.length+'...',92);
  res.push(await checkImg(urls[i]));
 }
 return summarize(res);
}
const RECHK={};
async function recheckSet(a){
 if(RECHK[a.id])return;RECHK[a.id]=1;
 try{
  const res=[];for(const u of a.imgs||[])res.push(await checkImg(u));
  const s=summarize(res);
  a.gagal=s.gagal;a.cekMsg=s.pesan;a.hashes=s.hashes;a.chk2=true;
  if(a.gagal&&a.ok)a.ok=false;
  save();
  logAdd('Sistem',(a.gagal?'Set bermasalah (gambar peringatan): ':'Set lolos pemeriksaan: ')+a.title);
 }catch(e){}
 finally{delete RECHK[a.id];if(tab==='aset')draw()}
}

async function produceFoto(r){
 const n=Math.max(1,Math.min(12,S.work.nfoto||6)),sop=fotoSop(),pf=wk.run?'WORKING | ':'',t=r.slice(0,45);
 logAdd('Sistem','Produk foto/art dimulai: '+r.slice(0,50)+' ('+n+' gambar)');
 if(wk.stop)throw new Error('STOP');
 setMsg(pf+t+' | Tahap 1/4: Riset pasar foto/art...',5);
 const riset=await aiR(SYS('riset'),[{role:'user',parts:[{text:'Request set foto/art untuk dijual di marketplace global: "'+r+'".\nAnalisis permintaan pasar AS/Eropa: pembeli, gaya yang laku, kompetitor, celah, dan harga set USD (perkiraan). Ringkas.'}]}]);
 logAdd(DIV.riset[0],'Selesai: riset foto/art');
 if(wk.stop)throw new Error('STOP');
 setMsg(pf+t+' | Tahap 2/4: Konsep dan prompt gambar...',30);
 const raw=await aiR(SYS('produk'),[{role:'user',parts:[{text:'Request: "'+r+'"\nRiset:\n'+riset.slice(0,2500)+'\n\nSOP foto/art dari owner (wajib dipatuhi):\n'+sop+'\n\nRancang set '+n+' gambar yang berbeda satu sama lain. Balas HANYA JSON valid tanpa teks lain: {"title":"max 7 words","sub":"max 12 words","price":9.99,"desc":"120-200 words English store description","keywords":["25 English keywords"],"prompts":["detailed English image prompt, one per image"]}'}]}]);
 let j={};try{j=JSON.parse((raw.match(/\{[\s\S]*\}/)||['{}'])[0])}catch(e){}
 const pr=(j.prompts||[]).map(String).slice(0,n);
 if(!pr.length)throw new Error('Rancangan prompt gambar kosong. Coba lagi.');
 logAdd(DIV.produk[0],'Selesai: konsep dan '+pr.length+' prompt gambar');
 if(wk.stop)throw new Error('STOP');
 const kw=(j.keywords||[]).map(String).slice(0,30),title=String(j.title||r).slice(0,70);
 const info='Title: '+title+'\nSubtitle: '+(j.sub||'')+'\nKeywords: '+kw.join(', ')+'\nDescription: '+(j.desc||'')+'\n\nPrompts:\n'+pr.map((x,i)=>(i+1)+'. '+x).join('\n');
 setMsg(pf+t+' | Tahap 3/4: Kontrol kualitas...',60);
 const qa=await aiR(SYS('qa'),[{role:'user',parts:[{text:'Kritik ketat set foto/art ini terhadap SOP owner dan kebijakan marketplace umum (tanpa wajah orang nyata, merek, logo, teks, karakter berhak cipta; gambar saling berbeda; metadata jelas; klaim berlebihan).\nSOP:\n'+sop+'\n\nSet:\n'+info+'\n\nMulai dengan baris "SKOR: x/10", lalu daftar masalah dalam Bahasa Indonesia, lalu RINGKASAN INDONESIA maksimal 8 baris (isi set, pembeli, cara menjual). Catatan: QA ini hanya membaca prompt, tidak melihat gambar.'}]}]);
 const sk=(qa.match(/SKOR:\s*([\d.]+)\/10/i)||[])[1]||'-',pc=parseFloat(j.price);
 setMsg(pf+t+' | Tahap 4/4: Membuat dan memeriksa gambar...',70);
 const urls=pr.map((x,i)=>imgUrl(x,i,0));
 const cek=await cekSet(urls);
 if(cek.gagal)logAdd(DIV.qa[0],'PERINGATAN gambar: '+cek.pesan);
 S.assets.unshift({id:Date.now(),kind:'foto',title:title,date:hari(),skor:sk,lengthMode:'Foto/Art, '+pr.length+' gambar',
  prompts:pr,imgs:urls,hashes:cek.hashes,gagal:cek.gagal,cekMsg:cek.pesan,chk2:true,riset:riset,produk:qa,final:info,
  gr:{title:title,sub:String(j.sub||''),bullets:[],price:pc>0?pc:9.99,desc:String(j.desc||'')},
  marketing:'Keywords:\n'+kw.join(', '),ringkas:qa,ok:false,link:''});
 save();
 logAdd(DIV.qa[0],'Skor QA '+sk+'/10 untuk set foto: '+title);
 logAdd('Sistem',(cek.gagal?'Set foto/art GAGAL pemeriksaan gambar: ':'Set foto/art masuk tab Aset: ')+title);
}

/* Membuat ulang gambar dari prompt yang sama, dengan seed baru */
async function regenFoto(a){
 const pr=a.prompts||[];if(!pr.length)throw new Error('Prompt set ini tidak tersimpan. Buat set baru.');
 const rt=(a.rt||0)+1;
 const urls=pr.map((x,i)=>imgUrl(x,i,rt));
 setMsg('Membuat ulang gambar: '+a.title.slice(0,40)+'...',80);
 const cek=await cekSet(urls);
 a.imgs=urls;a.rt=rt;a.hashes=cek.hashes;a.gagal=cek.gagal;a.cekMsg=cek.pesan;a.chk2=true;
 save();
 logAdd('Sistem',(cek.gagal?'Buat ulang masih bermasalah: ':'Buat ulang berhasil: ')+a.title+' ('+cek.pesan+')');
 setMsg('Selesai membuat ulang gambar.',100);
}

const _prod=produce;
produce=async function(r){return S.work.kind==='foto'?produceFoto(r):_prod(r)};

const _aiR=aiR;
aiR=function(sys,c){
 if(S.work.kind==='foto'&&c&&c[0]&&c[0].parts&&/pilih 1 ide produk digital baru/.test(c[0].parts[0].text)){
  c=[{role:'user',parts:[{text:c[0].parts[0].text.replace('pilih 1 ide produk digital baru','pilih 1 ide set foto atau art stok (tema visual untuk marketplace foto) baru')}]}];
 }
 return _aiR(sys,c);
};

/* ---- Aset: foto, market, link, status gambar ---- */
function fotoBtn(a){
 const b=el('button','btn sm','Foto (.jpg)');
 b.onclick=async()=>{
  b.disabled=true;let i=0;
  for(const u of a.imgs||[]){
   i++;b.textContent='Mengunduh '+i+'/'+a.imgs.length;
   try{dlb(slug(a.title)+'-'+i+'.jpg',await(await fetch(u)).blob())}catch(e){window.open(u,'_blank')}
   await sleep(500);
  }
  dlf(slug(a.title)+'-metadata.txt',a.final||'');
  b.disabled=false;b.textContent='Foto (.jpg)';
 };
 return b;
}
const MK={};
const _aset=aset;
aset=function(m){
 _aset(m);
 [].slice.call(m.children).filter(x=>x.classList.contains('card')).forEach((c,i)=>{
  const a=S.assets[i];if(!a)return;
  const bar=c.querySelector('.row');if(!bar)return;

  /* Set foto lama diperiksa ulang sekali */
  if(a.kind==='foto'&&!a.chk2&&a.imgs&&a.imgs.length)recheckSet(a);

  if(a.kind==='foto'&&a.gagal){
   const w=el('div');w.style.cssText='background:#fbe9e7;border:1px solid #c0392b;border-radius:8px;padding:8px;margin:6px 0';
   w.append(el('b',null,'GAMBAR GAGAL. Jangan dijual atau diunggah.'),el('div','mut',a.cekMsg||''));
   c.insertBefore(w,bar);
   c.querySelectorAll('button').forEach(b=>{
    if(['Setujui','Batal setuju','Foto (.jpg)','Market','Kirim semua ke Gumroad (otomatis)'].includes(b.textContent)){b.disabled=true;b.style.opacity='.4'}
   });
   const rg=el('button','btn sm','Buat ulang gambar');
   rg.onclick=async()=>{rg.disabled=true;rg.textContent='Membuat ulang...';
    try{await regenFoto(a)}catch(e){alert(e.message)}
    rg.disabled=false;draw()};
   bar.append(rg);
   if(a.ok){a.ok=false;save()}
  }
  if(a.kind==='foto'&&a.chk2&&!a.gagal&&a.cekMsg&&/belum bisa diperiksa/.test(a.cekMsg)){
   c.insertBefore(el('div','mut','Peringatan: '+a.cekMsg),bar);
  }

  const blok=a.kind==='foto'&&a.gagal;
  const mb=el('button','btn sm'+(MK[a.id]?'':' alt'),'Market');
  mb.onclick=()=>{MK[a.id]=!MK[a.id];draw()};
  if(!blok)bar.append(mb);
  if(MK[a.id]&&!blok){
   const pn=el('div');
   pn.append(el('div','mut','Langkah: 1) Unduh file di tombol Download. 2) Buka market di bawah dan unggah. 3) Kembali ke sini dan tekan Tambah link market lain.'));
   const kd=a.kind==='foto'?'foto':'digital';
   S.markets.filter(x=>x.k==='both'||x.k===kd).forEach(x=>{
    const b=el('a','btn sm','Buka '+x.n);b.href=x.u;b.target='_blank';b.rel='noopener';
    b.style.cssText='display:inline-block;text-decoration:none;margin:4px 6px 4px 0';pn.append(b);
   });
   if(a.kind==='foto')pn.append(el('div','mut','Foto buatan AI: tiap market stok punya aturan sendiri (mis. wajib label AI, atau tidak menerima). Baca aturan kontributornya sebelum unggah.'));
   bar.after(pn);
  }
  if(a.kind==='foto'){
   const im=c.querySelector('img');if(im&&a.imgs&&a.imgs[0])im.src=a.imgs[0];
   c.querySelectorAll('button').forEach(x=>{if(x.textContent==='Produk (PDF)')x.replaceWith(fotoBtn(a))});
   if(OPEN[a.id]==='view'){
    const gd=el('div');gd.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0';
    (a.imgs||[]).forEach(u=>{const g=el('img');g.src=u;g.loading='lazy';g.alt='';g.style.cssText='width:100%;border-radius:6px';gd.append(g)});
    (MK[a.id]?bar.nextElementSibling:bar).after(gd);
   }
  }
  (a.links||[]).forEach((x,j)=>{
   const d=el('div','mut','Dijual di '+x.n+': '+x.u+' ');
   const rm=el('button','btn alt sm','Hapus');
   rm.onclick=()=>{a.links.splice(j,1);save();draw()};
   d.append(rm);c.append(d);
  });
  const lk=el('button','btn alt sm','Tambah link market lain');
  lk.onclick=()=>{
   const n=prompt('Nama market (mis. Adobe Stock):');if(!n||!n.trim())return;
   const v=prompt('Tempel link produk di '+n.trim()+':');
   if(!v||!valid(v.trim()))return alert('Link harus diawali https://');
   (a.links=a.links||[]).push({n:n.trim(),u:v.trim()});
   logAdd('Pemasaran & Penjualan','Link '+n.trim()+' ditambahkan: '+a.title);save();draw();
  };
  if(!blok)c.append(lk);
 });
};

/* ---- Public: semua link market ---- */
publikTab=function(m){
 m.append(el('h3','stick','Public Products'));
 const L=S.assets.filter(a=>linksOf(a).length);
 if(!L.length){
  const c=el('div','card');c.append(el('div','mut','No public products yet. Add the store link in the "Aset" tab.'));
  m.append(c);return;
 }
 L.forEach(a=>{
  const g=gFor(a),c=el('div','card pub'),im=el('img');
  im.src=(a.kind==='foto'&&a.imgs&&a.imgs[0])||coverUrl(a);im.alt='Product cover';
  c.append(im,el('b',null,g.title));
  if(g.price)c.append(el('div',null,'Price: $'+g.price));
  linksOf(a).forEach(x=>{
   const l=el('a','btn sm','Buy on '+x.n);l.href=x.u;l.target='_blank';l.rel='noopener';
   l.style.cssText='display:inline-block;text-decoration:none;margin:8px 6px 0 0';c.append(l);
  });
  m.append(c);
 });
};

/* ---- Setelan: SOP dan market ---- */
let SEL='premium';
function sopCard(m){
 const c=el('div','card');
 c.append(el('b',null,'SOP produksi (bisa diubah)'),el('div','mut','Pilih jenis, ubah teks SOP, lalu Simpan. AI memakai SOP ini saat produksi. Reset mengembalikan teks bawaan.'));
 const sel=el('select');
 Object.keys(LEN_OPTS).forEach(k=>sel.append(new Option('Digital: '+LEN_OPTS[k].label,k)));
 sel.append(new Option('Foto/Art','foto'));
 sel.value=SEL;
 const ta=el('textarea');ta.style.minHeight='170px';
 const def=k=>k==='foto'?DEFSOP:LEN_OPTS[k]._d;
 const load=()=>{SEL=sel.value;ta.value=S.sopTxt[SEL]||def(SEL)};
 sel.onchange=load;load();
 const row=el('div','row'),sv=el('button','btn','Simpan SOP'),rs=el('button','btn alt','Reset bawaan');
 sv.onclick=()=>{
  const v=ta.value.trim();
  if(!v||v===def(SEL))delete S.sopTxt[SEL];else S.sopTxt[SEL]=v;
  applySop();save();alert('SOP disimpan.');
 };
 rs.onclick=()=>{delete S.sopTxt[SEL];applySop();save();load()};
 row.append(sv,rs);
 c.append(sel,ta,row);
 const lp=[].slice.call(m.children).find(x=>/^Panjang produk/.test(x.textContent));
 lp?lp.after(c):m.append(c);
}
function mkCard(m){
 const c=el('div','card');
 c.append(el('b',null,'Marketplace penjualan'),el('div','mut','Tempat menjual foto/art dan produk digital. Tampil sebagai tombol Market di tab Aset. Baca aturan konten AI tiap platform sebelum unggah.'));
 S.markets.forEach(x=>{
  const r=el('div','card');
  r.append(el('b',null,x.n+' | '+({foto:'Foto/Art',digital:'Digital',both:'Semua'}[x.k]||'Semua')),el('div','mut',x.u));
  const d=el('button','btn alt sm','Hapus');
  d.onclick=()=>{if(confirm('Hapus '+x.n+'?')){S.markets=S.markets.filter(y=>y!==x);save();draw()}};
  r.append(d);c.append(r);
 });
 const n=el('input');n.placeholder='Nama market';
 const u=el('input');u.type='url';u.placeholder='Alamat halaman unggah (https://...)';
 const k=el('select');
 [['foto','Foto/Art'],['digital','Produk digital'],['both','Semua']].forEach(([v,l])=>k.append(new Option(l,v)));
 const ad=el('button','btn','Tambah market');
 ad.onclick=()=>{
  if(!n.value.trim()||!valid(u.value.trim()))return alert('Isi nama dan alamat yang diawali https://');
  S.markets.push({n:n.value.trim(),u:u.value.trim(),k:k.value});save();draw();
 };
 c.append(n,u,k,ad);
 const g=[].slice.call(m.children).find(x=>/^Gumroad \(eksperimen/.test(x.textContent));
 g?g.before(c):m.append(c);
}
const _set=setelan;
setelan=function(m){_set(m);sopCard(m);mkCard(m)};

/* ---- Pembagian tugas ke beberapa penyedia (hemat kuota) ---- */
const ROUTE={
 riset:['groq','hf','gemini','claude'],
 produk:['gemini','groq','hf','claude'],
 qa:['hf','groq','gemini','claude'],
 marketing:['groq','gemini','hf','claude'],
 finance:['gemini','groq','hf','claude']
};
const ROLE_OF=s=>{
 s=String(s||'');
 if(/Riset & Analisis|Head of Research/.test(s))return 'riset';
 if(/Produk & Produksi|Lead Product|Product Creator/.test(s))return 'produk';
 if(/Kontrol Kualitas|Quality Assurance/.test(s))return 'qa';
 if(/Pemasaran & Penjualan|Chief Marketing/.test(s))return 'marketing';
 if(/Finance|Head of Finance/.test(s))return 'finance';
 return '';
};
const _ai0=ai0;
ai0=async function(system,contents){
 const role=ROLE_OF(system);
 const order=ROUTE[role];
 if(!order)return _ai0(system,contents);
 const ks=S.keys.slice().sort((a,b)=>{
  const ia=order.indexOf(a.pv),ib=order.indexOf(b.pv);
  return (ia<0?99:ia)-(ib<0?99:ib);
 });
 const prev=S.active;let last=null;
 try{
  for(let i=0;i<ks.length;i++){
   const k=ks[i];
   if(i>0)logAdd('Sistem','Pindah ke '+PV[k.pv].n+' untuk '+role+' (penyedia sebelumnya gagal)');
   S.active=k.id;
   try{return await _ai0(system,contents)}
   catch(e){last=e;if(e.message==='STOP')throw e}
  }
  throw last||new Error('Tidak ada kunci yang bisa dipakai.');
 }finally{S.active=prev}
};

/* ---- Lanjutkan tanpa mulai ulang: simpan jawaban AI yang sudah berhasil ---- */
const _ai1=ai;
const hashKey=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return 'c'+(h>>>0).toString(36)};
ai=async function(system,contents){
 const key=hashKey(system+'\u0001'+JSON.stringify(contents));
 if(S.cache[key]!==undefined){
  logAdd('Sistem','Memakai jawaban tersimpan, AI tidak dipanggil ulang.');
  return S.cache[key];
 }
 const out=await _ai1(system,contents);
 S.cache[key]=out;
 const ks=Object.keys(S.cache);
 if(ks.length>150)ks.slice(0,ks.length-150).forEach(k=>delete S.cache[k]);
 save();
 return out;
};

/* ---- Tab Mesin: status harian, token, dan persetujuan episode ---- */
TABS.push(['mesin','Mesin']);
const _draw2=draw;
draw=function(){
 if(tab!=='mesin')return _draw2();
 const m=$('#m');m.innerHTML='';mesinTab(m);
};
nav();
const REPO2='corporationyork-bit/joycorporation';
const TG2=["Prompt","Skrip","Audio","Editing","Animasi","Render","Caption","QC","Joy Finis"];
function titik2(t){
 let d=2,bad=-1;
 if(t.disetujui)d=9;else if(t.status=='perlu_perbaikan'){d=8;bad=7}
 else if(t.skor!=null)d=8;else if(t.status=='jadi')d=7;else if(t.status=='perlu_review'){d=1;bad=1}
 const wrap=el('div','row');wrap.style.margin='6px 0';
 for(let i=0;i<9;i++){
  const s=el('span');s.title=TG2[i];
  s.style.cssText='display:inline-block;width:11px;height:11px;border-radius:50%;border:1px solid #D5DEEA';
  if(i<d)s.style.background='#2f7d4f';
  if(i==bad)s.style.background='#c0392b';
  wrap.append(s);
 }
 return wrap;
}
function mesinTab(m){
 m.append(el('h3',null,'Mesin Harian'));
 const st=el('div','card','Memeriksa mesin...');m.append(st);
 let tk='';try{tk=localStorage.getItem('gh-token')||''}catch(e){}
 const H={Accept:'application/vnd.github+json'};if(tk)H.Authorization='Bearer '+tk;
 fetch('https://api.github.com/repos/'+REPO2+'/actions/workflows/harian.yml/runs?per_page=1',{headers:H})
 .then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{
  const run=(j.workflow_runs||[])[0];
  if(!run){st.textContent='Belum ada riwayat mesin.';return}
  if(run.status!='completed'){st.textContent='Mesin sedang berjalan...';return}
  const mnt=Math.round((Date.now()-new Date(run.updated_at))/60000);
  st.textContent='Terakhir '+(run.conclusion=='success'?'berhasil':'gagal')+', '+mnt+' menit lalu.';
 }).catch(()=>{st.textContent='Status mesin belum terbaca (batas akses GitHub).'});
 const tb=el('button','btn alt sm','Atur token GitHub');
 tb.onclick=()=>{
  const v=prompt('Token GitHub (izin Contents: Read and write):');
  if(v&&v.trim()){try{localStorage.setItem('gh-token',v.trim())}catch(e){}alert('Token tersimpan di HP ini.');draw()}
 };
 m.append(tb);
 fetch('status.json?t='+Date.now()).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
  const L=(d.topik_terpakai||[]).slice().reverse();
  if(!L.length){m.append(el('div','mut','Belum ada episode.'));return}
  L.forEach(t=>{
   const c=el('div','card');
   c.append(el('b',null,t.ep+' · '+(t.topik||'')));
   c.append(el('div','mut',(t.tanggal||'')+' · '+(t.disetujui?'Disetujui':(t.skor!=null?'Skor '+t.skor+'/10':(t.status||'')))));
   c.append(titik2(t));
   const row=el('div','row');
   if(t.skor!=null&&!t.disetujui){const b=el('button','btn sm','Setujui');b.onclick=()=>mesinSetujui(t.ep);row.append(b)}
   const nb=el('button','btn alt sm','Naskah');nb.onclick=()=>window.open('02_naskah/'+t.ep+'.md','_blank');
   const vb=el('button','btn alt sm','Video');vb.onclick=()=>window.open('05_video/final/'+t.ep+'.mp4','_blank');
   row.append(nb,vb);c.append(row);m.append(c);
  });
 }).catch(()=>m.append(el('div','mut','Data episode belum bisa dibaca.')));
}
async function mesinSetujui(ep){
 let tk='';try{tk=localStorage.getItem('gh-token')||''}catch(e){}
 if(!tk)return alert('Isi token GitHub dulu (tombol Atur token GitHub di tab Mesin).');
 if(!confirm('Setujui '+ep+'?'))return;
 const u='https://api.github.com/repos/'+REPO2+'/contents/status.json';
 const H={Authorization:'Bearer '+tk,Accept:'application/vnd.github+json'};
 try{
  const g=await fetch(u,{headers:H});if(!g.ok)throw new Error('baca status.json gagal ('+g.status+')');
  const j=await g.json();
  const d=JSON.parse(decodeURIComponent(escape(atob(j.content.replace(/\n/g,'')))));
  const hit=(d.topik_terpakai||[]).find(x=>x.ep==ep);if(!hit)throw new Error('episode tidak ditemukan');
  hit.disetujui=true;hit.tanggal_setujui=new Date().toISOString().slice(0,10);
  const p=await fetch(u,{method:'PUT',headers:Object.assign({'Content-Type':'application/json'},H),
   body:JSON.stringify({message:'setujui '+ep,content:btoa(unescape(encodeURIComponent(JSON.stringify(d,null,2)))),sha:j.sha})});
  if(!p.ok)throw new Error('simpan gagal ('+p.status+')');
  alert(ep+' disetujui.');draw();
 }catch(e){alert('Gagal: '+e.message)}
}

save();draw();
})();
