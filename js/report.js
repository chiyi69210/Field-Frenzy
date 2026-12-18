/* report.js — 成績圖下載、治療師 Excel 報表
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 成績圖（給玩家下載） ===== */
const pad2=n=>String(n).padStart(2,'0');
const stamp=()=>{const d=(sess&&sess.date)||new Date();return `${d.getFullYear()}${pad2(d.getMonth()+1)}${pad2(d.getDate())}_${pad2(d.getHours())}${pad2(d.getMinutes())}`};
const fmtDate=d=>`${d.getFullYear()}/${pad2(d.getMonth()+1)}/${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000)}
function makeResultCanvas(){
 const S=stats(recs,extras),W=1080,H=1350,cv2=document.createElement('canvas');cv2.width=W;cv2.height=H;const c=cv2.getContext('2d'),keep=TINT;TINT=[255,255,255,0];
 const F=(w,sz)=>`${w} ${sz}px Fredoka,"Noto Sans TC",sans-serif`,txt=(t,x,y,sz,col,w=700,al='center')=>{c.font=F(w,sz);c.fillStyle=col;c.textAlign=al;c.textBaseline='middle';c.fillText(t,x,y)};
 const panel=(x,y,w,h)=>{c.fillStyle='rgba(110,78,52,.85)';rr(c,x,y+8,w,h,28);c.fill();c.fillStyle='#fbf6e9';rr(c,x,y,w,h,28);c.fill();c.lineWidth=5;c.strokeStyle='#6e4e34';c.stroke()};
 let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#9fc6d6');g.addColorStop(.5,'#f1ead2');g.addColorStop(1,'#f4e6c6');c.fillStyle=g;c.fillRect(0,0,W,H);drawHills(c,{W,yt:1175}); // 和遊戲畫面一樣的遠山
 c.fillStyle='#a7c66a';c.beginPath();c.ellipse(W/2,H+560,W*1.05,790,0,0,TAU);c.fill();c.fillStyle='#e6d6a8';c.beginPath();c.ellipse(W/2,H+560,W*1.05-60,740,0,0,TAU);c.fill();c.fillStyle='#93b85c';c.beginPath();c.ellipse(W/2,H+560,W*1.05-90,712,0,0,TAU);c.fill();
 bigText(c,'田園大追捕',W/2,92,88,'#fdf0c8','#d98a36',1,1);
 {const sn=(sess&&sess.song)||song.title;let t=`${fmtDate((sess&&sess.date)||new Date())}　${sn}`;c.font=F(700,32); // 歌名太長就截斷加「…」，不要超出畫面
  if(c.measureText(t).width>940){while(t.length>4&&c.measureText(t+'…').width>940)t=t.slice(0,-1);t+='…'}txt(t,W/2,165,32,'#4a3a2a')}
 panel(80,200,920,215);
 const dShow=(sess&&sess.diff)||diff,shown=shownScore(S.score,dShow),rk=rankOf(shown),rc={S:['#f6d77a','#e8a03a'],A:['#f0b0a0','#c8553d'],B:['#c6dce8','#6f96b8'],C:['#d6e6b0','#6fa84f']}[rk]; // 成績圖給玩家看：分數與評價都用加成後的分數
 if(phDraw(c,245,307,85)){ // 有大頭照：照片取代評價圓圈，評價改成貼在照片右下角的小徽章
  g=c.createLinearGradient(0,332,0,392);g.addColorStop(0,rc[0]);g.addColorStop(1,rc[1]);circ(c,318,362,30,g,'#6e4e34',5);bigText(c,rk,318,365,42,'#fff','#fff7d6',1,1)}
 else{g=c.createLinearGradient(0,222,0,392);g.addColorStop(0,rc[0]);g.addColorStop(1,rc[1]);circ(c,245,307,85,g,'#6e4e34',6);bigText(c,rk,245,314,118,'#fff','#fff7d6',1,1)}
 txt('節拍分',650,250,42,'#6e4e34',900);txt(String(shown),650,335,116,'#c8553d',900);txt('/ 100',830,372,32,'#9a7a5a');
 const st=starsOf(S.sd),tiles=[[adv()?'完成':'抓到',`${S.hit} / ${S.tg}`,'次'],['穩定度','★'.repeat(st)+'☆'.repeat(5-st),S.sd==null?'':`誤差約 ±${S.sd} 毫秒`],['整體節奏',tempoTxt(S.mean),S.mean==null||Math.abs(S.mean)<=40?'':`${Math.abs(S.mean)} 毫秒`]];
 tiles.forEach((t,i)=>{const x=80+i*313;panel(x,440,294,150);txt(t[0],x+147,475,34,'#6e4e34',900);txt(t[1],x+147,527,t[1].includes('★')?42:50,t[1].includes('★')?'#d9902a':'#c8553d',900);txt(t[2],x+147,567,24,'#7d6a52')});
 /* 手指彎曲度不放在成績圖：玩家看到百分比容易灰心，且鏡頭角度會影響數值；完整數據仍在治療師 Excel 報表。空出的位置讓握拳時間圖變高，點比較分得開 */
 panel(80,615,920,515);txt('每一次握拳的時間',W/2,652,34,'#6e4e34',900);
 const X0=190,X1=960,Y0=690,Y1=1040,YC=(Y0+Y1)/2,sc=(Y1-Y0)/2/400;
 c.fillStyle='rgba(111,168,79,.22)';c.fillRect(X0,YC-100*sc,X1-X0,200*sc);c.strokeStyle='rgba(122,74,34,.35)';c.lineWidth=2;c.beginPath();c.moveTo(X0,YC);c.lineTo(X1,YC);c.stroke();
 txt('晚',150,Y0+12,30,'#7d6a52',900);txt('剛好',145,YC,26,'#5f8f45',900);txt('早',150,Y1-12,30,'#7d6a52',900);
 S.R.forEach(r=>{const x=X0+(r.o-.5)/S.tg*(X1-X0);if(r.e==null){c.strokeStyle='#a89a8a';c.lineWidth=4;c.beginPath();c.moveTo(x-8,Y1+14);c.lineTo(x+8,Y1+30);c.moveTo(x+8,Y1+14);c.lineTo(x-8,Y1+30);c.stroke();return}
  const y=YC-Math.max(-400,Math.min(400,r.e*1000))*sc,col=r.k==='P'?'#f2c75a':r.k==='G'?'#6fa84f':'#c8553d';
  if(r.kind==='翻掌'){c.beginPath();c.moveTo(x,y-12);c.lineTo(x+11,y);c.lineTo(x,y+12);c.lineTo(x-11,y);c.closePath();c.fillStyle=col;c.fill();c.lineWidth=2.5;c.strokeStyle='#1f5f9f';c.stroke()}else circ(c,x,y,10,col,'#4a3420',2.5)});
 if(adv())txt('● 握拳　◆ 翻掌',X1,652,22,'#5a7a9a',700,'right');
 [['#f2c75a','完美'],['#6fa84f','不錯'],['#c8553d','加油'],[null,'沒偵測到']].forEach(([col,t],i)=>{const x=300+i*150;if(col)circ(c,x,1100,9,col,'#4a3420',2.5);else{c.strokeStyle='#a89a8a';c.lineWidth=4;c.beginPath();c.moveTo(x-7,1093);c.lineTo(x+7,1107);c.moveTo(x+7,1093);c.lineTo(x-7,1107);c.stroke()}txt(t,x+16,1101,24,'#7d6a52',700,'left')});
 c.save();c.translate(445,1300);c.scale(1.1,1.1);drawMoleFront(c,.3);c.restore();c.save();c.translate(635,1300);c.scale(1.1,1.1);drawFarmerFront(c,.3);c.restore();
 txt(`難度：${dShow==='easy'?'容易':'普通'}　速度：${SPD[String(rate)]}`,W/2,1333,24,'#2f5a2a');
 c.fillStyle=grainPattern(c);c.fillRect(0,0,W,H); // 紙張顆粒（不管畫質等級都加，成績圖是存下來的圖片）
 TINT=keep;return cv2;
}
/* ===== 治療師報表（Excel，三個工作表；載入失敗時改存 CSV） ===== */
const SRC={cam:'鏡頭手勢',btn:'按鈕',key:'空白鍵'},JN={P:'完美',G:'不錯',M:'加油（超出範圍）','漏':'漏拍'};
function reportRows(id){
 const S=stats(recs,extras),T=stats(tutRecs.filter(r=>r.ph==='練習'),[]),r3=v=>v==null?null:+v.toFixed(3),ms=v=>v==null?null:Math.round(v*1000);
 const srcs=S.R.filter(r=>r.src).map(r=>r.src),main=srcs.length?Object.entries(srcs.reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${SRC[k]} ${v} 次`).join('、'):'—';
 const se=sess||{date:new Date(),diff,rate,metro,sens,mode,song:song.title,bpm:60/BEAT_P};
 const sum=[['田園大追捕　節拍訓練報表','',''],['項目','數值','說明'],
  ['玩家編號',id||'（未填）',''],['遊戲時間',fmtDate(se.date),''],['歌曲',se.song||'—',''],
  ['玩法',se.mode==='adv'?'進階（第 4 拍翻掌＋第 8 拍握拳）':'基本（第 8 拍握拳）',''],
  ['難度',se.diff==='easy'?'容易':'普通','影響畫面上的完美／不錯／加油判定；容易模式另外把玩家畫面上的節拍分 ×1.5。報表的節拍分與下列數據皆為原始值'],
  ['速度倍率',se.rate,''],['節拍速度 (BPM)',Math.round((se.bpm||60/BEAT_P)*se.rate),'每分鐘拍數（已乘上速度倍率）'],['握拳間隔 (秒)',+(8*60/(se.bpm||60/BEAT_P)/se.rate).toFixed(2),'每 8 拍握拳一次'],
  ['節拍器',se.metro?'開':'關',''],['輸入方式',main,'鏡頭手勢有額外延遲與抖動，不同輸入方式的數據不宜直接比較'],
  ['手勢靈敏度',{low:'低',mid:'中',high:'高'}[se.sens],''],
  ['時間校正 (毫秒)',Math.round(calOff*1000),'練習關動作時間差的中位數，包含鏡頭、裝置、喇叭延遲與個人習慣；「校正後」數據已扣除此值'],
  ...(se.mode==='adv'?[['時間校正・翻掌 (毫秒)',calOffFlip==null?null:Math.round(calOffFlip*1000),'翻掌在手轉到一半時才偵測得到，所以另外校正']]:[]),
  [],['【練習關】（無音樂，只有節拍器）','',''],
  ['練習次數',T.tg,'不含前 2 組暖身'],['有偵測到動作',T.nResp,''],['平均時間差・原始 (毫秒)',T.raw,'負數 = 提早，正數 = 延遲'],['穩定度 SD (毫秒)',T.sd,'時間差的標準差'],
  [],['【正式關】（有音樂）','',''],
  ['節拍分・原始 (0–100)',S.score,'每拍依校正後誤差連續計分：誤差 0 毫秒 = 100 分，約 150 毫秒 = 50 分，沒有動作 = 0 分；取全部拍的平均。前後比較請用這個分數'],
  ['節拍分・加成後（玩家畫面顯示）',shownScore(S.score,se.diff),se.diff==='easy'?`容易模式：原始分數 × ${EASY_BONUS}，四捨五入，上限 100`:'普通模式沒有加成，與原始分數相同'],
  ['評價（依原始分數）',rankOf(S.score),'S ≥ 85、A ≥ 70、B ≥ 50、C < 50'],
  ['評價（玩家畫面顯示）',rankOf(shownScore(S.score,se.diff)),'依加成後的分數'],
  ['目標拍數',S.tg,''],['有反應次數',S.nResp,''],['抓到次數（完美＋不錯）',S.hit,'依所選難度的判定範圍'],
  ['漏拍次數',S.om,'該握拳的拍子沒有動作'],['多餘動作次數',S.ex,'離握拳拍超過 0.6 秒的動作，可反映抑制控制'],
  ['平均時間差・校正後 (毫秒)',S.mean,'負數 = 比練習時更早，正數 = 更晚'],['平均時間差・原始 (毫秒)',S.raw,'未扣除時間校正'],
  ['穩定度 SD (毫秒)',S.sd,'每次時間差的標準差，越小代表節奏越穩定'],['平均絕對誤差 (毫秒)',S.mae,''],
  ['前半段穩定度 SD (毫秒)',S.sd1,'前後半段比較，可觀察疲勞或學習'],['後半段穩定度 SD (毫秒)',S.sd2,''],
  ['平均握拳幅度 (%)',S.grip,'僅鏡頭手勢：手掌收縮比例，數值越大握得越緊（相對指標）'],
  ...(se.mode==='adv'?[['（正式關的目標包含握拳與翻掌，以下分開列出）','','']].concat(...['握拳','翻掌'].map(kd=>{const K=stats(S.R.filter(r=>(r.kind||'握拳')===kd),[]);return [[],[`【正式關・${kd}】`,'',''],['目標次數',K.tg,''],['有反應次數',K.nResp,''],['完成次數（完美＋不錯）',K.hit,''],['漏掉次數',K.om,''],['平均時間差・校正後 (毫秒)',K.mean,''],['穩定度 SD (毫秒)',K.sd,''],['平均得分',K.score,'']]})):[]),
  [],['【手指彎曲度】（僅鏡頭手勢，正式關）','',''],['有手指資料的握拳次數',S.nFlex,''],
  ['四指平均彎曲 (度)',S.flex4,'每次握拳時，食指～小指各自 MCP＋PIP＋DIP 三關節彎曲角度的總和，取握拳期間的最大值再平均；完整握拳約 260 度'],
  ['四指平均彎曲 (%)',S.flexPct,'相對於完整握拳 260 度'],
  ...FNAME.map((n,i)=>['　'+n+' (度)',S.flex[i],i===0?'MCP＋IP，完整彎曲約 130 度':'MCP＋PIP＋DIP，完整彎曲約 260 度']),
  ['張開時四指平均彎曲 (度)',S.flexOpen,'每次握拳前張開手時的最小彎曲，越接近 0 代表手指伸得越直'],
  ['練習關四指平均彎曲 (度)',T.flex4,'可與正式關比較'],
  ['手指角度說明','由鏡頭影像以 AI 估算 3D 手部關節位置後計算，會受手的角度、距離與光線影響，誤差可能達 10～20 度；適合同一人前後比較，不能取代量角器測量。手掌正對鏡頭時較容易低估，建議手掌斜向鏡頭。',''],
  [],['最大連擊',maxCombo,''],
  [],['注意','本遊戲不是經過驗證的臨床評估工具，數據僅供訓練追蹤參考。','']];
 const det=[['階段','動作','組別','目標時間 (秒)','動作時間 (秒)','原始誤差 (毫秒)','校正後誤差 (毫秒)','判定','得分','輸入方式','握拳幅度 (%)',...FNAME.map(n=>n+' (度)'),'四指平均 (度)','張開時四指平均 (度)']];
 tutRecs.slice().sort((a,b)=>a.n-b.n||a.target-b.target).concat(S.R).forEach(r=>det.push([r.ph,r.kind||'握拳',r.n,r3(r.target),r3(r.resp),ms(r.raw),ms(r.e),JN[r.k],r.pts,r.src?SRC[r.src]:'',r.grip,...(r.flex||[null,null,null,null,null]),r.flex?Math.round((r.flex[1]+r.flex[2]+r.flex[3]+r.flex[4])/4):null,r.flexOpen==null?null:r.flexOpen]));
 const ext=[['階段','動作','動作時間 (秒)','輸入方式','握拳幅度 (%)','四指平均 (度)']];tutExtras.concat(extras).forEach(x=>ext.push([x.ph,x.kind||'握拳',r3(x.t),SRC[x.src]||'',x.grip,x.flex?Math.round((x.flex[1]+x.flex[2]+x.flex[3]+x.flex[4])/4):null]));
 return {sum,det,ext};
}
function loadXLSX(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';sc.onload=ok;sc.onerror=no;document.head.appendChild(sc)})}
async function exportReport(){
 let id='';try{id=(prompt('玩家編號或姓名（選填，可留空）','')||'').trim()}catch(e){}
 const {sum,det,ext}=reportRows(id),base=`田園大追捕_報表_${stamp()}${id?'_'+id.replace(/[\\/:*?"<>|\s]/g,''):''}`;
 try{await loadXLSX();const wb=XLSX.utils.book_new(),add=(rows,name,cols)=>{const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=cols.map(w=>({wch:w}));XLSX.utils.book_append_sheet(wb,ws,name)};
  add(sum,'摘要',[30,22,70]);add(det,'逐拍資料',[8,6,6,14,14,16,18,16,6,10,13,10,10,10,11,10,14,20]);add(ext,'多餘動作',[8,6,14,10,13,14]);XLSX.writeFile(wb,base+'.xlsx');
 }catch(e){const q=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  dl(new Blob(['﻿'+[...sum,[],...det,[],...ext].map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),base+'.csv')}
}
/* 成績圖存檔：手機上「下載」會存到「檔案」，長輩不容易找到。網頁不能直接寫進「照片」，
   所以手機改用分享選單（iPhone 選「儲存影像」就進照片；Android 可選 Google 相簿）。
   iPhone 規定分享必須在點擊當下立刻呼叫，不能先等 toBlob，所以結算時就先把圖檔準備好（prepResultFile）。
   LINE 等內建瀏覽器不支援分享檔案：改成全螢幕顯示成績圖，請玩家長按圖片存到照片。電腦維持直接下載。 */
const isPhone=()=>matchMedia('(pointer:coarse)').matches;
const imgName=()=>`田園大追捕_成績_${stamp()}.png`;
let resultFile=null;
function prepResultFile(){resultFile=null;const cv=resultCv;if(cv)cv.toBlob(b=>{if(b&&cv===resultCv)resultFile=new File([b],imgName(),{type:'image/png'})},'image/png')}
const canShareImg=f=>{try{return !!(f&&navigator.canShare&&navigator.canShare({files:[f]}))}catch(e){return false}};
function showSaveOv(){$('saveImg').src=(resultCv||makeResultCanvas()).toDataURL('image/png');$('saveOv').classList.remove('hide')}
$('saveClose').onclick=()=>$('saveOv').classList.add('hide');
if(isPhone())$('imgBtn').textContent='存到照片';
$('imgBtn').onclick=()=>{
 if(!isPhone()){(resultCv||makeResultCanvas()).toBlob(b=>dl(b,imgName()),'image/png');return}
 if(canShareImg(resultFile))navigator.share({files:[resultFile]}).catch(e=>{if(e&&e.name!=='AbortError')showSaveOv()}); // 玩家自己按取消（AbortError）就不再跳出別的畫面
 else showSaveOv();
};$('xlsBtn').onclick=exportReport;
$('startBtn').onclick=openTutorial;
