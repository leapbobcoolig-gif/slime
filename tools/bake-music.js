// Bakes every song's moods and menus into seamless MP3 loops in music/, using the game's own live engine (makeTrack)
// in an offline renderer. Run: NPM_G=$(npm root -g) node tools/bake-music.js [song[:context] ...]   (needs ffmpeg)
// Each file is laid out as  [last 0.5 s of the loop][the loop][first 0.5 s of the loop][4 s ring-out]
// so the game can loop it sample-accurately whatever delay the MP3 encoder adds (see BAKE in index.html).
const {chromium}=require(process.env.NPM_G+'/playwright'),http=require('http'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ROOT=path.join(__dirname,'..'),OUT=path.join(ROOT,'music'),TMP=fs.mkdtempSync(path.join(require('os').tmpdir(),'bake-'));
const CTXS=['content','thriving','night','sad','menu','settings','critters','gacha','goals'];
fs.mkdirSync(OUT,{recursive:true});
const srv=http.createServer((q,r)=>{
  if(q.method==='POST'){const name=path.basename(q.url);const parts=[];q.on('data',d=>parts.push(d));q.on('end',()=>{fs.writeFileSync(path.join(TMP,name),Buffer.concat(parts));r.end('ok');});return;}
  const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/,'')||'index.html');fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end();}r.end(d);});});
srv.listen(0,async()=>{const port=srv.address().port;const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(`http://localhost:${port}/index.html`);await p.waitForTimeout(500);
  const songs=await p.evaluate(()=>Object.keys(TRACKS));
  let jobs=[];for(const s of songs)for(const c of CTXS)jobs.push([s,c]);
  const want=process.argv.slice(2);if(want.length)jobs=jobs.filter(([s,c])=>want.some(w=>w===s||w===s+':'+c));
  for(const[s,c]of jobs){const t0=Date.now();
    const info=await p.evaluate(async([k,cn])=>{
      const T=TRACKS[k],sr=44100,s16=60/T.bpm/(T.sub||4),Lsteps=(T.spb||16)*(T.bars||16),L=Lsteps*s16,o=0.05,TAIL=4,PAD=0.5,F=0.06,dur=o+2*L+TAIL;
      const C=new OfflineAudioContext(2,Math.ceil(dur*sr),sr),nbuf=C.createBuffer(1,sr,sr),nd=nbuf.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
      const out=C.createGain();out.connect(C.destination);const m=makeTrack(C,out,nbuf,T);
      const CX={content:{day:1,mood:'content',happy:60},thriving:{day:1,mood:'thriving',happy:95},night:{day:0,mood:'content',happy:60},sad:{day:1,mood:'grumpy',happy:10},
        menu:{day:1,menu:'other'},settings:{day:1,menu:'settings'},critters:{day:1,menu:'critters'},gacha:{day:1,menu:'gacha'},goals:{day:1,menu:'goals'}};
      m.setContext(CX[cn]);m.restart(0);let fin=false;
      // schedule a second at a time (the engine looks 0.4 s ahead), finishing after two passes so the ring-out is real
      const chunk=tt=>{for(let u=tt;u<tt+1&&u<o+2*L;u+=0.1){m.tick(u);if(!fin&&m.step>Lsteps+4){m.finish();fin=true;}}};
      chunk(0);for(let tt=1;tt<dur-0.5;tt+=1)C.suspend(tt).then(()=>{chunk(tt);C.resume();});
      const buf=await C.startRendering(),Ls=Math.round(L*sr),i0=Math.round((o+L)*sr),f=Math.round(F*sr),P=Math.round(PAD*sr),Ts=Math.round(TAIL*sr);
      const n=P+Ls+P+Ts,ch=[0,1].map(c=>{const d=buf.getChannelData(c),loop=new Float32Array(Ls);for(let j=0;j<Ls;j++)loop[j]=d[i0+j];
        // the seam: the loop's last moments blend into what came just before its start, so it runs on into bar 1 cleanly
        for(let j=Ls-f;j<Ls;j++){const w=(j-(Ls-f))/f;loop[j]=d[i0+j]*(1-w)+d[i0+j-Ls]*w;}
        const o2=new Float32Array(n);o2.set(loop.subarray(Ls-P),0);o2.set(loop,P);o2.set(loop.subarray(0,P),P+Ls);o2.set(d.subarray(i0+Ls,i0+Ls+Ts),P+Ls+P);return o2;});
      let peak=0;for(const a of ch)for(let i=0;i<a.length;i++){const v=Math.abs(a[i]);if(v>peak)peak=v;}
      const wav=new DataView(new ArrayBuffer(44+n*4)),W=(o,s)=>{for(let i=0;i<s.length;i++)wav.setUint8(o+i,s.charCodeAt(i));};
      W(0,'RIFF');wav.setUint32(4,36+n*4,true);W(8,'WAVEfmt ');wav.setUint32(16,16,true);wav.setUint16(20,1,true);wav.setUint16(22,2,true);wav.setUint32(24,sr,true);wav.setUint32(28,sr*4,true);wav.setUint16(32,4,true);wav.setUint16(34,16,true);W(36,'data');wav.setUint32(40,n*4,true);
      for(let i=0;i<n;i++)for(let c=0;c<2;c++)wav.setInt16(44+i*4+c*2,Math.max(-32767,Math.min(32767,Math.round(ch[c][i]*32767))),true);
      await fetch('/save/'+k+'-'+cn+'.wav',{method:'POST',body:wav.buffer});return{L,peak};},[s,c]);
    execFileSync('ffmpeg',['-y','-loglevel','error','-i',path.join(TMP,`${s}-${c}.wav`),'-codec:a','libmp3lame','-b:a','80k',path.join(OUT,`${s}-${c}.mp3`)]);fs.unlinkSync(path.join(TMP,`${s}-${c}.wav`));
    console.log(`${s}-${c}  loop ${info.L.toFixed(2)}s  peak ${info.peak.toFixed(2)}  ${((Date.now()-t0)/1000).toFixed(1)}s  ${(fs.statSync(path.join(OUT,`${s}-${c}.mp3`)).size/1024).toFixed(0)}KB`);}
  if(errs.length)console.log('page errors',errs);await b.close();srv.close();fs.rmSync(TMP,{recursive:true,force:true});});
