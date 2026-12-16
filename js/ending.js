/* ending.js — 結局動畫：農夫和老鼠變成好朋友
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 結局：農夫和老鼠變成好朋友，一起面向玩家揮手 ===== */
let ending=0,endCk=0;
function drawEnding(){
 fit(cv);const n=now();
 renderWorld(cx,cv._w,cv._h,cv._d,{cover:false,ending:true,ck:endCk+(n-ending)*.35,tm:skyT,n,hud:false});
}
const happyEye=(c,x,y)=>{c.strokeStyle='#2a1a1f';c.lineWidth=2.2;c.lineCap='round';c.beginPath();c.arc(x,y,3.2,PI+.25,TAU-.25);c.stroke()};
function drawFarmerFront(c,t){
 const bob=-Math.abs(Math.sin(t*5))*4,skin=tn('#f6d3a4'),pants=tn('#2f3a5a'),shirt=tn('#3566cc'),w=Math.sin(t*9)*.5;
 // 立在身旁的捕蟲網
 limb(c,-27,-4,-27,-100,5,tn('#8a5a2c'));
 c.save();c.beginPath();c.arc(-27,-116,16,0,TAU);c.fillStyle='rgba(255,255,255,.35)';c.fill();c.clip();c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.2;for(let k=-3;k<=3;k++){c.beginPath();c.moveTo(-27+k*5,-132);c.lineTo(-27+k*5,-100);c.moveTo(-43,-116+k*5);c.lineTo(-11,-116+k*5);c.stroke()}c.restore();
 circ(c,-27,-116,16,null,tn('#e8473d'),4);
 limb(c,-7,-32+bob,-8,-6,11,pants);limb(c,7,-32+bob,8,-6,11,pants);ell(c,-10,-3,9,5,tn('#26262c'));ell(c,10,-3,9,5,tn('#26262c'));
 limb(c,-14,-61+bob,-26,-46+bob,8,shirt);circ(c,-27,-45+bob,5,skin);
 const a=-PI/3+w,sx=14,sy=-61+bob,ex=sx+Math.cos(-PI/5)*13,ey=sy+Math.sin(-PI/5)*13,hx=ex+Math.cos(a-.5)*17,hy=ey+Math.sin(a-.5)*17;
 limb(c,sx,sy,ex,ey,8,shirt);limb(c,ex,ey,hx,hy,8,shirt);circ(c,hx,hy,6,skin,tn('#d9a878'),1.2);
 c.fillStyle=tn('#3f70dc');c.beginPath();c.moveTo(-15,-66+bob);c.quadraticCurveTo(0,-72+bob,15,-66+bob);c.lineTo(18,-30+bob);c.quadraticCurveTo(0,-26+bob,-18,-30+bob);c.closePath();c.fill();
 c.fillStyle=tn('#6b4226');c.fillRect(-17,-48+bob,34,5);c.fillStyle=tn('#ffd23f');c.fillRect(-4,-49+bob,8,7);
 circ(c,0,-80+bob,15,skin,tn('#d9a878'),1.5);
 happyEye(c,-6,-80+bob);happyEye(c,6,-80+bob);circ(c,-10,-74+bob,3.4,'rgba(255,120,140,.5)');circ(c,10,-74+bob,3.4,'rgba(255,120,140,.5)');
 c.fillStyle='#a0322d';c.beginPath();c.arc(0,-75+bob,5,0,PI);c.closePath();c.fill();
 ell(c,0,-90+bob,28,6.5,tn('#e0b13a'));ell(c,0,-92+bob,27,6,tn('#f7d557'));ell(c,0,-98+bob,15,11,tn('#f7d557'),tn('#d9a52c'),1.5);c.fillStyle=tn('#d94b3a');c.fillRect(-14.5,-97+bob,29,5);ell(c,-5,-103+bob,6,3,tn('#fff0a8'));
}
function drawMoleFront(c,t){
 if(isRice())return drawDuckFront(c,t);
 const bob=-Math.abs(Math.sin(t*5+1.2))*5,B=tn('#a8744a'),D=tn('#7d5230'),w=Math.sin(t*9+.8)*.5;
 c.strokeStyle=tn('#f1a7b5');c.lineWidth=3.5;c.lineCap='round';c.beginPath();c.moveTo(-14,-8+bob);c.bezierCurveTo(-34,-4,-38,-22+Math.sin(t*5)*4,-48,-16+Math.sin(t*5+1)*4);c.stroke();
 ell(c,-9,-2,8,4.5,tn('#8a5c36'));ell(c,9,-2,8,4.5,tn('#8a5c36'));
 limb(c,15,-32+bob,21,-20+bob,7,tn('#8a5c36'));circ(c,21,-19+bob,4.5,tn('#8a5c36'));
 const a=-PI*2/3-w,hx=-15+Math.cos(a)*19,hy=-34+bob+Math.sin(a)*19;limb(c,-15,-34+bob,hx,hy,7,tn('#8a5c36'));circ(c,hx,hy,5,tn('#8a5c36'));
 ell(c,0,-24+bob,19,23,B,D,2);ell(c,0,-20+bob,12,15,tn('#e2c096'));
 for(const k of[-1,1]){circ(c,k*14,-67+bob,8,B,D,2);circ(c,k*14,-67+bob,4.5,tn('#f6a3b3'))}
 circ(c,0,-54+bob,17,B,D,2);ell(c,0,-48+bob,9.5,7,tn('#cf9d70'));circ(c,0,-52+bob,3.2,tn('#ff7f9a'));
 happyEye(c,-7,-58+bob);happyEye(c,7,-58+bob);circ(c,-11,-51+bob,3.4,'rgba(255,120,140,.5)');circ(c,11,-51+bob,3.4,'rgba(255,120,140,.5)');
 c.strokeStyle='#3d2437';c.lineWidth=1.8;c.beginPath();c.arc(0,-48+bob,4,.15,PI-.15);c.stroke();
 c.strokeStyle='rgba(60,36,55,.6)';c.lineWidth=1;for(const s of[-1,1])for(const k of[-2,2]){c.beginPath();c.moveTo(s*8,-48+bob);c.lineTo(s*19,-48+k+bob);c.stroke()}
}
function heartPath(c,x,y,r){c.beginPath();c.moveTo(x,y+r*.9);c.bezierCurveTo(x-r*1.6,y-r*.2,x-r*.7,y-r*1.3,x,y-r*.45);c.bezierCurveTo(x+r*.7,y-r*1.3,x+r*1.6,y-r*.2,x,y+r*.9);c.closePath()}
function drawFinale(c,g,W,n,el){
 const u=W/390*1.12,Rc=g.Rp*.97,on=dx=>{const a=Math.asin(dx/Rc);return{x:g.px+Rc*Math.sin(a),y:g.py-Rc*Math.cos(a),a}};
 const e=Math.min(1,el/.6),k=1-(1-e)*(1-e),sp=.075*W+(1-k)*.12*W,F=on(sp+.03*W),Mo=on(-sp);TINT=[255,255,255,TINT[3]*.35]; // 兩人從兩側靠近，站到中間
 for(const[p,w]of[[F,24],[Mo,22]]){c.save();c.translate(p.x,p.y);c.rotate(p.a);ell(c,0,1,w*u,5*u,'rgba(20,40,20,.28)');c.restore()}
 c.save();c.translate(Mo.x,Mo.y);c.rotate(Mo.a*.5);c.scale(u,u);drawMoleFront(c,n);c.restore();
 c.save();c.translate(F.x,F.y);c.rotate(F.a*.5);c.scale(u,u);drawFarmerFront(c,n);c.restore();
 // 飄起來的愛心與星星
 const cxm=g.px+.015*W,top=g.yt;
 for(let i=0;i<9;i++){const ph=(n*.33+i/9)%1,x=cxm+Math.sin(i*2.4)*.34*W+Math.sin(n*1.5+i)*8,y=top-20*u-ph*150*u,al=Math.min(1,ph*5)*(1-ph)*k;
  c.globalAlpha=al;if(i%3===0){heartPath(c,x,y,7*u);c.fillStyle='#ff6f91';c.fill()}else{starPath(c,x,y,7*u,3*u);c.fillStyle=i%3===1?'#ffe45c':'#fff3d6';c.fill()}}
 c.globalAlpha=1;
 bigText(c,'謝謝你一起玩！',g.px,Math.max(28,top-162*u)+Math.sin(n*2.5)*3,Math.min(34,W*.085),'#fff27a','#ff9a2e',k,1);
}
function drawCover(){
 fit(cvC);const n=now(),W=cvC._w,H=cvC._h;
 renderWorld(cxC,W,H,cvC._d,{cover:true,ck:n,tm:168,sunTh:-38,fdx:.2*W,gap:.42*W+Math.sin(n*.8)*.03*W,st:'dance',swp:0,hold:false,k:0,windup:false,j:0,n,ts:0,hud:false});
}
const shown=id=>!$(id).classList.contains('hide');
const idleScreen=()=>shown('startOv')||shown('tutOv')||shown('tutFlipOv')||shown('tutDoneOv')||shown('pauseOv'); // 封面、練習說明、練習完成、暫停：畫面幾乎不用動
function frame(){
 requestAnimationFrame(frame);const fps=idleScreen()?(shown('startOv')?Q().idle:Math.min(Q().idle,15)):Q().fps;
 if(!frameDue(mainSt,fps))return;const w0=performance.now();frameBody();perfSample(performance.now()-w0,fps)}
function frameBody(){
 if(!$('startOv').classList.contains('hide'))return drawCover();
 if(!playing&&!AC)return drawScene(0,0,0,0);
 const ts=playing?songTime():0;
 if(playing){
  if(!paused){const tc=ts-curOff()*rate;if(!fistPend)for(let i=0;i<chart.length;i++)if(!judged[i]&&tc>chart[i]+DIFF[diff].G*rate){judged[i]=true;missBeat(i)}
   const tp=ts-curOff('翻掌')*rate;for(let i=0;i<flips.length;i++)if(!fjudged[i]&&tp>flips[i]+DIFF[diff].G*rate){fjudged[i]=true;missBeat(i,'翻掌')}}
  metroTick(ts);const L=updateLights(ts);drawScene(ts,L.j,L.u,L.i);
  if(!rec&&ts>chart[chart.length-1]+(tut?1.5:2.5)){if(tut){if(tutPh===1)showFlipIntro();else finishTutorial()}else finish()}
 }else if(ending)drawEnding();else drawScene(0,0,0,0);
}

