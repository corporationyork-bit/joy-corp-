// Mesin Video 9 Adegan untuk JOY CORPORATION
(()=>{
const IMG=[];let making=false,url='',ext='webm';
TABS.push(['video','Video']);
const oldDraw=draw;
draw=function(){if(tab==='video'){const m=$('#m');m.innerHTML='';videoTab(m)}else oldDraw()};

async function story(topic){
 const sys='You write short vertical drama videos. Reply with JSON only, no markdown.';
 const ask=`Topic or product: "${topic}". Write a dramatic story in exactly 9 scenes with 2 fictional adult characters. Scenes 1-2 problem, 3-6 conflict, 7-8 climax, 9 resolution and call to action. No income promises or unverifiable claims. JSON format: {"title":"","characters":[{"name":"","look":"face, hair, outfit"}],"scenes":[{"speaker":"character name","line":"English, max 14 words","indo":"Indonesian translation","visual":"English description of the picture"}]}`;
 const t=String(await ai(sys,[{role:'user',parts:[{text:ask}]}]));
 const d=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));
 if(!d.scenes||d.scenes.length<9||!d.characters||!d.characters.length)throw new Error('Cerita tidak lengkap, tekan lagi.');
 d.scenes=d.scenes.slice(0,9);return d;
}
const prompt=(d,s)=>'Vertical 9:16, cinematic drama, no text. Characters: '+d.characters.map(c=>c.name+' ('+c.look+')').join('; ')+'. Scene: '+s.visual;

function frame(x,d,i,p){
 const s=d.scenes[i],im=IMG[i],z=1+p*0.08;
 if(im){const k=Math.max(720/im.width,1280/im.height)*z,w=im.width*k,h=im.height*k;x.drawImage(im,(720-w)/2,(1280-h)/2,w,h)}
 else{
  x.fillStyle=['#1E3A5F','#3B2A4F','#4F2A2A','#1F4A45'][Math.floor(i/2.3)%4];x.fillRect(0,0,720,1280);
  d.characters.slice(0,2).forEach((c,n)=>{const on=c.name===s.speaker,cx=n?520:200,r=(on?95:75)*z,cy=600;
   x.globalAlpha=on?1:.45;x.fillStyle=n?'#4EC98C':'#F28C38';
   x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.beginPath();x.arc(cx,cy+r*2.6,r*1.5,Math.PI,0);x.fill();
   x.fillStyle='#132E4D';x.beginPath();x.arc(cx-r/3,cy-10,9,0,7);x.arc(cx+r/3,cy-10,9,0,7);x.fill();
   x.fillStyle='#fff';x.font='bold 34px system-ui';x.textAlign='center';x.fillText(c.name,cx,cy+r*2.6+45);x.globalAlpha=1});
 }
 x.font='bold 46px system-ui';x.textAlign='center';
 const L=wrapT(x,(s.speaker?s.speaker+': ':'')+s.line,620),top=1010;
 x.fillStyle='rgba(0,0,0,.65)';x.fillRect(30,top-65,660,L.length*58+50);
 x.fillStyle='#fff';L.forEach((l,n)=>x.fillText(l,360,top+n*58));
}

function record(d,cv,note){
 const type=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));
 if(!type||!cv.captureStream)return Promise.reject(new Error('Browser ini tidak bisa merekam video. Coba Chrome terbaru.'));
 ext=type.includes('mp4')?'mp4':'webm';
 const x=cv.getContext('2d');frame(x,d,0,0);
 const rec=new MediaRecorder(cv.captureStream(30),{mimeType:type,videoBitsPerSecond:4000000}),parts=[];
 rec.ondataavailable=e=>e.data.size&&parts.push(e.data);
 return new Promise(done=>{
  rec.onstop=()=>done(new Blob(parts,{type}));
  rec.start();const t0=performance.now();
  (function step(){const t=(performance.now()-t0)/4000,i=Math.floor(t);
   if(i>=9){rec.stop();return}
   frame(x,d,i,t-i);note.textContent='Merekam adegan '+(i+1)+'/9. Jangan tutup layar.';requestAnimationFrame(step)})();
 });
}

function videoTab(m){
 m.append(el('h3',null,'Mesin Video 9 Adegan'));
 const c=el('div','card'),ta=el('textarea'),b=el('button','btn','Buat cerita 9 adegan');
 ta.placeholder='Produk atau masalah, mis. planner untuk pekerja lepas';ta.value=S.vtopic||'';
 c.append(ta,b);m.append(c);
 b.onclick=async()=>{const t=ta.value.trim();if(!t||making)return;making=true;b.disabled=true;b.textContent='Menulis cerita...';
  try{S.video=await story(t);S.vtopic=t;IMG.length=0;url='';save()}catch(e){alert(e.message)}
  making=false;draw()};
 const d=S.video;if(!d)return;
 m.append(el('b',null,d.title));
 d.scenes.forEach((s,i)=>{const k=el('div','card');
  k.append(el('b',null,'Adegan '+(i+1)),el('div',null,s.speaker+': '+s.line),el('div','mut',s.indo));
  const cp=el('button','btn alt sm','Salin prompt gambar');cp.onclick=()=>copy(prompt(d,s));
  const f=el('input');f.type='file';f.accept='image/*';
  const st=el('div','mut',IMG[i]?'Foto terpasang':'Foto (boleh kosong):');
  f.onchange=()=>{if(!f.files[0])return;const im=new Image();im.onload=()=>{IMG[i]=im;st.textContent='Foto terpasang'};im.src=URL.createObjectURL(f.files[0])};
  k.append(cp,st,f);m.append(k)});
 const cv=el('canvas');cv.width=720;cv.height=1280;cv.style.cssText='width:60%;display:block;margin:0 auto 8px;border-radius:12px';
 frame(cv.getContext('2d'),d,0,0);
 const note=el('div','mut','Video 36 detik, tanpa suara.'),go=el('button','btn','Buat video');go.style.width='100%';
 m.append(cv,note,go);
 const show=()=>{const v=el('video');v.src=url;v.controls=true;v.style.width='100%';
  const a=el('a','btn','Unduh video');a.href=url;a.download='joy-drama.'+ext;m.append(v,a)};
 if(url)show();
 go.onclick=async()=>{if(making)return;making=true;go.disabled=true;
  try{url=URL.createObjectURL(await record(d,cv,note));making=false;draw()}
  catch(e){making=false;go.disabled=false;alert(e.message)}};
}
nav();
})();
