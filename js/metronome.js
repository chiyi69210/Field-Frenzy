/* metronome.js — 節拍器與指示燈
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 節拍器：跟著拍點發聲，1~3、5~7 拍「滴」，第 4 拍與第 8 拍（握拳拍）強音「噠」 ===== */
let metro=true,clicks=[],clickIdx=0,clickSrc=[];
try{const v=localStorage.getItem('moleMetro');if(v!==null)metro=v==='1'}catch(e){}
function setMetro(on){metro=!!on;try{localStorage.setItem('moleMetro',metro?'1':'0')}catch(e){}
 $('metBtn').classList.toggle('off',!metro);document.querySelectorAll('.mtb').forEach(b=>b.classList.toggle('on',(b.dataset.m==='1')===metro));
 if(!metro&&AC){const t=AC.currentTime;clickSrc.forEach(o=>{if(o.at>t)try{o.n.stop()}catch(e){}});clickSrc=[]}}
$('metBtn').onclick=()=>setMetro(!metro);document.querySelectorAll('.mtb').forEach(b=>b.onclick=()=>setMetro(b.dataset.m==='1'));setMetro(metro);
function buildClicks(){ // 由拍點往回推出每一拍的時間（歌曲時間軸），每組 8 拍
 clicks=[];clickIdx=0;clickSrc=[];if(!chart.length)return;
 const uOf=i=>tut||chartKind==='embed'?BEAT_P:(chart.length>1?(i>0?chart[i]-chart[i-1]:chart[1]-chart[0]):4.2)/8;
 if(chartKind==='embed'){const u=BEAT_P;for(let g=Math.floor((chart[0]-7*u)/(8*u));g>=1;g--)for(let c=1;c<=8;c++){const t=chart[0]-(8-c)*u-8*u*g;if(t>=BEAT_FIRST-.01)clicks.push({t,c})}}
 if(tut){const u=BEAT_P,s=chart[0]-7*u;for(let k=0;s+k*u<=chart[chart.length-1]+.01;k++)clicks.push({t:s+k*u,c:k%8+1});return} // 練習關：中間空出來的那組也照常數拍，節奏不中斷
 chart.forEach((T,i)=>{const u=uOf(i),last=clicks.length?clicks[clicks.length-1].t:-9;for(let c=1;c<=8;c++){const t=T-(8-c)*u;if(t>=0&&t>last+u*.5)clicks.push({t,c})}});
}
function metroTick(ts){ // 預先排程 0.15 秒內的拍子，用 AudioContext 時間精準發聲
 if(!playing||paused||rec)return;
 while(clickIdx<clicks.length&&clicks[clickIdx].t<=ts+.15*rate){const k=clicks[clickIdx++];if(!metro&&!tut)continue;
  const at=t0+k.t/rate;if(at<AC.currentTime-.01)continue;
  const strong=k.c===4||k.c===8,o=AC.createOscillator(),g=GAIN('metro');o.type=strong?'square':'sine';o.frequency.setValueAtTime(strong?880:1760,at);
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(strong?.32:.22,at+.002);g.gain.exponentialRampToValueAtTime(.001,at+(strong?.12:.05));
  o.connect(g);o.start(at);o.stop(at+.13);clickSrc.push({n:o,at});if(clickSrc.length>16)clickSrc.shift()}
}

/* ===== 指示燈 ===== */
const lights=[...Array(8)].map((_,i)=>{const d=document.createElement('div');d.className='lt'+(i===7?' b7':'');d.textContent=i+1;$('lights').appendChild(d);return d});
let lastJ=0;
let beatPh=1,inIntro=false; // 目前這一拍已經過的比例（0→1），給圈圈的節奏脈衝用
function updateLights(ts){
 let i=chart.findIndex(t=>t+.19>ts);if(i<0)i=chart.length-1;
 const gap=chart.length>1?(i>0?chart[i]-chart[i-1]:chart[1]-chart[0]):4.2,u=(tut||chartKind==='embed')?BEAT_P:gap/8; // 內建音樂以真實拍距倒數，燈號 1~7
 const bp=(ts-chart[i])/u+.02;inIntro=!tut&&chartKind==='embed'&&ts>=0&&ts<BEAT_FIRST-.05; // 前奏不數拍
 let j=ts<0||inIntro?0:((Math.floor(bp)%8)+8)%8||8;beatPh=ts<0||inIntro?1:bp-Math.floor(bp);
 if(j!==lastJ){lastJ=j;lights.forEach((l,k)=>l.classList.toggle('on',k+1===j))}
 return {j,u,i};
}

