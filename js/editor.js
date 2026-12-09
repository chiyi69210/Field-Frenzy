/* editor.js — 譜面編輯器
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 譜面編輯器 ===== */
const ed={on:0,marks:[],sel:-1,view:0,pps:80,pos:0,play:false,src:null,epT:0,peaks:null,snap:true,drag:-1,pan:null,dirty:false,clicks:[]};
const ec=$('edCv'),ex=ec.getContext('2d');
const edPos=()=>ed.play?AC.currentTime-ed.epT:ed.pos;
const edMsg=s=>$('edMsg').textContent=s;
function snapT(t){return chartKind==='embed'&&ed.snap?Math.max(0,Math.round((t-BEAT_O)/BEAT_P)*BEAT_P+BEAT_O):Math.max(0,t)}
async function openEditor(){
 if(!document.body.classList.contains('dev'))return;
 $('status').textContent='載入音樂中…';ensureAC();await AC.resume();await loadAudio();
 if(!buf){$('status').textContent='沒有可用的音樂檔，無法編輯譜面';return}
 $('status').textContent='';
 const d=buf.getChannelData(0),bin=Math.floor(buf.sampleRate/100),n=Math.floor(d.length/bin),p=new Float32Array(n);
 for(let i=0;i<n;i++){let m=0;for(let k=i*bin;k<(i+1)*bin;k+=4){const v=Math.abs(d[k]);if(v>m)m=v}p[i]=m}
 ed.peaks=p;ed.marks=getChart().slice();ed.sel=0;ed.pos=0;ed.view=-1;ed.dirty=false;ed.play=false;ed.on=1;
 $('edOv').style.display='flex';$('edSnapBtn').style.display=chartKind==='embed'?'':'none';edMsg('');edLoop();
}
function edClose(){if(ed.dirty&&!confirm('還有修改尚未儲存，確定要離開嗎？'))return;edStop();ed.on=0;$('edOv').style.display='none';
 $('status').textContent=savedChart()?'✔ 將使用你儲存的自訂譜面':''}
function edStop(){if(ed.src){try{ed.src.onended=null;ed.src.stop()}catch(e){}ed.src=null}ed.clicks.forEach(o=>{try{o.stop()}catch(e){}});ed.clicks=[];if(ed.play)ed.pos=AC.currentTime-ed.epT;ed.play=false;$('edPlayBtn').textContent='▶ 播放'}
function edPlay(from){
 edStop();ed.pos=Math.max(0,Math.min(from,buf.duration-.2));
 const s=AC.createBufferSource();s.buffer=buf;s.connect(AC.destination);s.start(0,ed.pos);ed.src=s;ed.epT=AC.currentTime-ed.pos;ed.play=true;$('edPlayBtn').textContent='⏸ 暫停';
 for(const m of ed.marks)if(m>ed.pos){const t=AC.currentTime+(m-ed.pos),o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.value=1200;g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.1);ed.clicks.push(o)}
}
const edToggle=()=>ed.play?edStop():edPlay(ed.pos);
const edRefresh=()=>{if(ed.play)edPlay(edPos())};
const edDirty=()=>{ed.dirty=true;edMsg('有未儲存的修改')};
function edSort(v){ed.marks.sort((a,b)=>a-b);ed.sel=v==null?ed.sel:ed.marks.indexOf(v)}
function edAdd(){let t=edPos();t=snapT(t);const k=ed.marks.findIndex(m=>Math.abs(m-t)<.05);
 if(k>=0)ed.sel=k;else{ed.marks.push(t);edSort(t);edDirty()}edRefresh()}
function edDel(){if(ed.sel<0)return;ed.marks.splice(ed.sel,1);ed.sel=Math.min(ed.sel,ed.marks.length-1);edDirty();edRefresh()}
function edNudge(ms){if(ed.sel<0)return;const v=Math.max(0,ed.marks[ed.sel]+ms/1000);ed.marks[ed.sel]=v;edSort(v);edDirty();edRefresh()}
function edShift(ms){ed.marks=ed.marks.map(m=>Math.max(0,m+ms/1000));edDirty();edRefresh()}
function edJump(d){if(!ed.marks.length)return;ed.sel=Math.max(0,Math.min(ed.marks.length-1,(ed.sel<0?0:ed.sel)+d));const t=Math.max(0,ed.marks[ed.sel]-2);
 if(ed.play)edPlay(t);else{ed.pos=t;ed.view=ed.marks[ed.sel]-ec.clientWidth/2/ed.pps}}
function edZoom(f){const w=ec.clientWidth,o=ed.pps;ed.pps=Math.max(20,Math.min(500,o*f));ed.view+=w/2*(1/o-1/ed.pps)}
function edTap(){ed.tapAdd=!ed.tapAdd;$('edTapBtn').textContent='點波形新增：'+(ed.tapAdd?'開':'關');$('edTapBtn').classList.toggle('on',ed.tapAdd)}
function edSnap(){ed.snap=!ed.snap;$('edSnapBtn').textContent='吸附拍點：'+(ed.snap?'開':'關');$('edSnapBtn').classList.toggle('on',ed.snap)}
function edSave(){try{localStorage.setItem('molechart:'+chartKey(),JSON.stringify(ed.marks.map(m=>+m.toFixed(3))));ed.dirty=false;edMsg('✔ 已儲存！按「返回」後開始遊戲即可使用')}catch(e){edMsg('此瀏覽器無法儲存，請用「複製」自行保存')}}
function edReset(){if(!confirm('要還原成自動偵測的預設譜面嗎？（會清除你儲存的版本）'))return;try{localStorage.removeItem('molechart:'+chartKey())}catch(e){}ed.marks=defChart();ed.sel=0;ed.dirty=false;edMsg('已還原預設');edRefresh()}
function edCopy(){const s='['+ed.marks.map(m=>m.toFixed(2)).join(', ')+']',x=$('edTxt');x.style.display='block';x.value=s;x.select();try{navigator.clipboard.writeText(s);edMsg('已複製到剪貼簿')}catch(e){edMsg('請手動複製文字框內容')}}
function edImport(){const x=$('edTxt');if(x.style.display!=='block'){x.style.display='block';edMsg('請在文字框貼上時間陣列，再按一次「匯入」');return}
 const a=(x.value.match(/\d+(\.\d+)?/g)||[]).map(Number).sort((p,q)=>p-q);if(!a.length){edMsg('找不到數字');return}ed.marks=a;ed.sel=0;edDirty();edRefresh();edMsg('已匯入 '+a.length+' 個標記')}
function edInfoTxt(pos){
 let s=`⏱ ${pos.toFixed(2)} 秒　共 ${ed.marks.length} 個標記`;
 if(ed.sel>=0){const m=ed.marks[ed.sel],pv=ed.sel>0?ed.marks[ed.sel-1]:null;s+=`<br>🔴 選取 #${ed.sel+1}：${m.toFixed(3)} 秒`+(pv!=null?`　距上一個 ${(m-pv).toFixed(2)} 秒`+(chartKind==='embed'?`（約 ${(Math.round((m-pv)/BEAT_P*10)/10)} 拍）`:''):'')}
 $('edInfo').innerHTML=s}
function edDraw(){
 const dpr=devicePixelRatio||1,w=ec.clientWidth,h=ec.clientHeight;if(ec.width!==Math.round(w*dpr)){ec.width=Math.round(w*dpr);ec.height=Math.round(h*dpr)}
 ex.setTransform(dpr,0,0,dpr,0,0);ex.fillStyle='#0d1a0d';ex.fillRect(0,0,w,h);
 const pos=edPos();if(ed.play&&pos>=buf.duration-.2){edStop();ed.pos=0}
 if(ed.play)ed.view=pos-w/2/ed.pps;const v=ed.view,pps=ed.pps,X=t=>(t-v)*pps;
 if(chartKind==='embed'&&BEAT_P*pps>9){ex.strokeStyle='#27402c';ex.lineWidth=1;ex.beginPath();for(let t=BEAT_O+Math.ceil((v-BEAT_O)/BEAT_P)*BEAT_P;t<v+w/pps;t+=BEAT_P){ex.moveTo(Math.round(X(t))+.5,0);ex.lineTo(Math.round(X(t))+.5,h)}ex.stroke()}
 ex.fillStyle='#6fcf97';const mid=h/2,P=ed.peaks;
 for(let x=0;x<w;x++){const t=v+x/pps;if(t<0)continue;const a=Math.floor(t*100),b=Math.max(a,Math.floor((t+1/pps)*100));let m=0;for(let i=a;i<=b&&i<P.length;i++)if(P[i]>m)m=P[i];const hh=Math.min(1,m*1.6)*mid*.85;ex.fillRect(x,mid-hh,1,Math.max(1,hh*2))}
 ex.fillStyle='#9ab';ex.font='10px sans-serif';const step=pps>=40?1:5;for(let t=Math.ceil(v/step)*step;t<v+w/pps;t+=step){ex.fillText(t+'s',X(t)+2,10);ex.fillRect(X(t),0,1,5)}
 ed.marks.forEach((m,i)=>{const x=X(m);if(x<-20||x>w+20)return;const s=i===ed.sel;ex.fillStyle=s?'#ffe000':'#ff4040';ex.fillRect(x-(s?1.5:1),0,s?3:2,h);ex.beginPath();ex.moveTo(x-7,h);ex.lineTo(x+7,h);ex.lineTo(x,h-11);ex.fill();ex.font='bold 11px sans-serif';ex.fillText(i+1,x+4,24)});
 ex.fillStyle='#fff';ex.fillRect(X(pos)-1,0,2,h);edInfoTxt(pos);
}
const edSt={};function edLoop(){if(!ed.on)return;if(frameDue(edSt,60))edDraw();requestAnimationFrame(edLoop)}
ec.addEventListener('pointerdown',e=>{const x=(e.clientX-ec.getBoundingClientRect().left)/UI_S;ec.setPointerCapture(e.pointerId);let bi=-1,bd=18;
 ed.marks.forEach((m,i)=>{const d=Math.abs((m-ed.view)*ed.pps-x);if(d<bd){bd=d;bi=i}});
 if(bi>=0){ed.sel=bi;ed.drag=bi}else ed.pan={x,v:ed.view,moved:false}});
ec.addEventListener('pointermove',e=>{const x=(e.clientX-ec.getBoundingClientRect().left)/UI_S;
 if(ed.drag>=0)ed.marks[ed.drag]=snapT(ed.view+x/ed.pps);else if(ed.pan){if(Math.abs(x-ed.pan.x)>4)ed.pan.moved=true;if(!ed.play)ed.view=ed.pan.v-(x-ed.pan.x)/ed.pps}});
ec.addEventListener('pointerup',e=>{const x=(e.clientX-ec.getBoundingClientRect().left)/UI_S;
 if(ed.drag>=0){const v=ed.marks[ed.drag];ed.drag=-1;edSort(v);edDirty();edRefresh()}
 else if(ed.pan&&!ed.pan.moved){const t=Math.max(0,ed.view+x/ed.pps);
  if(ed.tapAdd){const s=snapT(t);ed.marks.push(s);edSort(s);edDirty();edRefresh()}else if(ed.play)edPlay(t);else ed.pos=t}ed.pan=null});
addEventListener('keydown',e=>{if(!ed.on)return;const k=e.code;
 if(k==='Space'){e.preventDefault();edToggle()}else if(k==='KeyM')edAdd();else if(k==='Delete'||k==='Backspace')edDel();
 else if(k==='ArrowLeft'){e.preventDefault();edNudge(e.shiftKey?-50:-10)}else if(k==='ArrowRight'){e.preventDefault();edNudge(e.shiftKey?50:10)}
 else if(k==='ArrowUp'){e.preventDefault();edJump(-1)}else if(k==='ArrowDown'){e.preventDefault();edJump(1)}});
$('edBtn').onclick=()=>{bgmStop();openEditor()};
