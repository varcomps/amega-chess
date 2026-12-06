(function(){
  'use strict';

  const CSS=`
#connection-overlay{position:fixed;inset:0;background:#1a162b;z-index:3000;overflow:hidden;--p:4px}
#connection-overlay.hidden{display:none!important;opacity:0;pointer-events:none}
#menu-canvas{position:absolute;inset:0;width:100%;height:100%;z-index:1;image-rendering:pixelated;image-rendering:crisp-edges}
.menu-breach{position:fixed;top:0;left:0;z-index:10;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:2px 4px;pointer-events:auto}
.breach-inner{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--p) * 1.6)}
.mb-head{display:flex;flex-direction:column;align-items:center;gap:var(--p)}
.mb-title{font-family:var(--f-px);font-size:clamp(1.25rem,2.4vw,2rem);font-weight:800;color:#faf0d4;letter-spacing:clamp(2px,.32vw,4px);margin:0;line-height:.88;text-align:center;text-shadow:0 var(--p) 0 #3f315e}
.mb-orn{display:block;image-rendering:pixelated;image-rendering:crisp-edges}
.px-ui{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;image-rendering:pixelated;image-rendering:crisp-edges;z-index:0}
.mb-slot{position:relative;display:flex;align-items:center;justify-content:center}
#room-code{position:relative;z-index:1;width:100%;height:100%;padding:0 10px;background:transparent;border:none;border-radius:0;box-shadow:none;color:#f5cfa8;font-family:var(--f-px);font-size:clamp(1.05rem,1.9vw,1.5rem);font-weight:800;text-align:center;outline:none;letter-spacing:clamp(4px,.55vw,7px);text-indent:clamp(4px,.55vw,7px);caret-color:#faf0d4}
#room-code::placeholder{color:#52476e}
#room-code:focus{color:#faf0d4}
#connection-overlay .mb-btn{position:relative;padding:0 8px;background:transparent;border:none;border-radius:0;box-shadow:none;cursor:pointer;display:flex;align-items:center;justify-content:center;font-family:var(--f-px);font-size:clamp(.95rem,1.4vw,1.2rem);font-weight:800;letter-spacing:1.6px;transition:none}
#connection-overlay .mb-btn:hover,#connection-overlay .mb-btn:active{filter:none;transform:none;box-shadow:none;background:transparent}
.mb-lbl{position:relative;z-index:1;line-height:1;pointer-events:none;transform:translateY(calc(var(--p) * -.45))}
#connection-overlay .mb-btn:active .mb-lbl{transform:translateY(calc(var(--p) * .45))}
.mb-create .mb-lbl{color:#faf0d4;text-shadow:0 var(--p) 0 #1c1830}
.mb-join .mb-lbl{color:#221d38;text-shadow:0 1px 0 #f5cfa8}
@media(max-width:640px){.mb-title{font-size:1.15rem;letter-spacing:2px}#room-code{font-size:1rem;letter-spacing:3px;text-indent:3px}#connection-overlay .mb-btn{font-size:.88rem;letter-spacing:1px}}`;

  const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
  const LE=(()=>{const a=new ArrayBuffer(4);new Uint32Array(a)[0]=0x11223344;return new Uint8Array(a)[0]===0x44})();
  const C={},RGB=[],P32=[];
  const def=(k,h)=>{
    const i=RGB.length,n=parseInt(h.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;
    C[k]=i;RGB.push([r,g,b]);
    P32.push((LE?(255<<24)|(b<<16)|(g<<8)|r:(r<<24)|(g<<16)|(b<<8)|255)>>>0);
    return i;
  };
  const SKY=['#1a162b','#221d38','#2e264a','#3f315e','#563e70','#734f7d','#996485','#c47e88','#e3a48f','#f5cfa8','#faf0d4'].map((h,i)=>def('S'+i,h));
  const CLD=['#3d2f57','#5a436e','#8a5d7e','#c9878b','#f0c29c','#faf0d4'].map((h,i)=>def('C'+i,h));
  def('MF0','#5e4975');def('MF1','#483963');def('MFR','#8a6482');
  def('MM0','#241e3b');def('MM1','#30274a');def('MMR','#634f7a');
  def('SH0','#1c1830');def('SH1','#272342');def('SHR','#443e66');
  const WAT=['#151529','#1e213d','#2c2b4f','#423963','#664d75','#966882','#c98e8b','#e8b996','#f7e4be'].map((h,i)=>def('W'+i,h));
  def('SO','#181426');def('ST0','#26203b');def('ST1','#383052');def('ST2','#52476e');def('ST3','#75668c');def('ST4','#a38da3');def('STR','#d9ad9c');
  def('MO0','#293e4a');def('MO1','#3f5f66');def('MO2','#698f82');
  const IV=['#261e38','#4d4369','#7e7194','#baabb3','#e8d4c3','#faf0d4','#d69b65','#fae3be'].map((h,i)=>def('I'+i,h));
  const OB=['#161224','#231d36','#383054','#5c507d','#8575a3','#d9968d','#f5cfa8'].map((h,i)=>def('O'+i,h));
  def('F0','#ad575c');def('F1','#de8462');def('F2','#f2be79');def('F3','#faf0d4');
  def('MS','#dfc0a8');def('SS','#9c86b5');def('BC','#33284d');
  def('WF0','#6e6c96');def('WF1','#a9a5c7');def('FM0','#d9c5d4');def('FM1','#f2e4da');
  def('BN0','#7a3b58');def('BN1','#b5586e');def('FL0','#f2c6c2');def('SM0','#4c3f66');
  def('BT0','#211936');def('BT1','#3c2e54');

  const WMAP=new Uint8Array(RGB.length),GMAP=new Uint8Array(RGB.length);
  for(let i=0;i<RGB.length;i++){
    const [r,g,b]=RGB[i],l=(.299*r+.587*g+.114*b)/255;
    WMAP[i]=WAT[Math.max(0,Math.min(8,Math.floor(Math.pow(l,1.18)*8.9)))];
    GMAP[i]=l<.22?C.S5:l<.36?C.S6:l<.52?C.S7:l<.72?C.S8:C.S9;
  }
  WMAP[C.S10]=WMAP[C.C5]=WMAP[C.F3]=C.W8;WMAP[C.S9]=WMAP[C.F2]=C.W7;

  const SPR={
    k:['.......000.......','......06760......','.....0677760.....','......06760......','.......060.......','....00.060.00....','...01606760670...','...01267776750...','...01233445550...','....012344550....','....006677600....','.....0123450.....','....012234550....','...01123345550...','....011234550....','.....0123450.....','.....0123450.....','.....0123440.....','....012234450....','....012234450....','....011234450....','...01122344550...','...01122344550...','...01122334450...','..0112233445550..','..0112666777550..','..0112233445550..','.011223334455550.','.011222334445550.','01112223334445550','01111222233344440','.000000000000000.'],
    n:['.....0000........','....012450.00....','....0123450450...','...01223445550...','..0112234455550..','..01122334405550.','.0112233444455550','.0112233444555550','.0112233445554450','.011223345540000.','.01122344550.....','.0112234450......','..011234450......','..0112344550.....','..0112334550.....','..01122344550....','..01122344550....','.0112233445550...','.0112233445550...','.0112233444550...','.0112666777550...','.0112233445550...','011223334455550..','011122334445550..','0111222334445550.','0111122233344440.','.00000000000000..'],
    q:['.......000.......','......06530......','.00....0530...00.','0650.0005300.0420','.065065332200320.','..0655433222320..','..0654332221120..','...06543322110...','...00655432200...','....065432210....','...06543322110...','....065432210....','.....0653220.....','....065432210....','....065332210....','....065332110....','....065322110....','...06543221110...','...06533221110...','...06533221110...','...06532221110...','..0654332211110..','..0653322211110..','..0655443322110..','..0653322211110..','.065433222111110.','.065332221111110.','06543322211111110','06533222111111110','05433221111111110','.000000000000000.'],
    r:['.000..000..000.','065300652004210','065300652004210','065433543223210','065433322221110','.0654332221110.','..06543221110..','..06533221110..','..06532002110..','..06532002110..','..06532221110..','..06532221110..','..06532221110..','..06532211110..','..06532211110..','.0654322111110.','.0653322111110.','.0653222111110.','.0655433221110.','.0653322111110.','065433221111110','065332221111110','065322211111110','054322111111110','.0000000000000.']
  };

  const h01=n=>{let x=((n|0)*374761393+668265263)|0;x=((x^(x>>>13))*1274126177)|0;return((x^(x>>>16))>>>0)/4294967296};
  const dither=(r,v,x,y)=>{const m=r.length-1,s=Math.max(0,Math.min(m,v*m)),lo=s|0;return r[s-lo>(BAYER[y&3][x&3]+.5)/16?Math.min(m,lo+1):lo]};

  function bakeCloud(seed,w,h){
    const g=new Int16Array(w*h).fill(-1),f=new Float32Array(w*h),ps=[],n=5+((h01(seed*17+3)*4)|0);
    for(let i=0;i<n;i++){
      const u=(i+.5)/n,a=Math.sin(u*Math.PI);
      ps.push([w*(.14+u*.72)+(h01(seed*31+i*7)-.5)*w*.09,h*.74-a*h*.28-(h01(seed*19+i*5)-.5)*h*.08,w*(.13+a*.15+h01(seed*43+i*11)*.05),h*(.26+a*.44+h01(seed*53+i*13)*.1)]);
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      let v=0;
      for(let i=0;i<ps.length;i++){const dx=(x-ps[i][0])/ps[i][2],dy=(y-ps[i][1])/ps[i][3],d=dx*dx+dy*dy;if(d<1.22)v=Math.max(v,1.22-d)}
      if(y>h-2-Math.round(Math.sin(x*.17+seed)*.85))v=0;
      f[y*w+x]=v;
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const idx=y*w+x,v=f[idx];if(v<.27)continue;
      const top=y===0||f[idx-w]<.27,nt=y<2||f[idx-w*2]<.27,bot=y===h-1||f[idx+w]<.27,nb=y>=h-2||f[idx+w*2]<.27;
      let l=(1-y/Math.max(1,h-1))*.82+(v-.48)*.34+(top?.28:nt?.14:0)-(bot?.18:0);
      if(bot||nb)l=Math.max(l,.58-(bot?0:.14));
      const lv=Math.max(0,Math.min(1,l));
      g[idx]=top||bot?CLD[Math.max(0,Math.min(5,Math.round(lv*5)))]:CLD[Math.max(0,Math.min(5,Math.floor(lv*5.4+(BAYER[y&3][x&3]>11?.22:0))))];
    }
    return{w,h,d:g};
  }

  const SLAB={
    c:[
      {o:'#181426',d:'#181426',sh:'#26203b',b0:'#383052',b1:'#2e264a',rm:['#52476e','#75668c','#a38da3','#d9ad9c'],sd:'#52476e'},
      {o:'#1c1830',d:'#181426',sh:'#2e264a',b0:'#52476e',b1:'#3f315e',rm:['#75668c','#a38da3','#d9ad9c','#f5cfa8'],sd:'#75668c'},
      {o:'#181426',d:'#181426',sh:'#1c1830',b0:'#26203b',b1:'#221d38',rm:['#26203b','#383052','#383052','#52476e'],sd:'#383052'}
    ],
    j:[
      {o:'#2e264a',d:'#221d38',sh:'#734f7d',b0:'#d9ad9c',b1:'#c47e88',rm:['#c47e88','#e3a48f','#f5cfa8','#faf0d4'],sd:'#e3a48f'},
      {o:'#3f315e',d:'#2e264a',sh:'#996485',b0:'#e3a48f',b1:'#d9ad9c',rm:['#e3a48f','#f5cfa8','#faf0d4','#faf0d4'],sd:'#f5cfa8'},
      {o:'#221d38',d:'#221d38',sh:'#563e70',b0:'#996485',b1:'#734f7d',rm:['#734f7d','#996485','#c47e88','#d9ad9c'],sd:'#c47e88'}
    ]
  };

  function paintSlab(cv,k,stt,w,h,dir){
    if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
    const x=cv.getContext('2d');if(!x)return;
    x.clearRect(0,0,w,h);
    const p=SLAB[k][stt],prs=stt===2,y0=prs?1:0,y1=prs?h-1:h-2,midY=y0+(((y1-y0)*5)>>3);
    const f=(px,py,c)=>{if(px>=0&&px<w&&py>=0&&py<h){x.fillStyle=c;x.fillRect(px,py,1,1)}};
    const chX=dir>0?w-7:6,nkX=dir>0?9:w-10;
    const cut=(px,py)=>((py===y0||py===y1)&&(px===0||px===w-1))||(py===y0&&px===chX);
    if(!prs)for(let i=1;i<w-1;i++)f(i,h-1,p.d);
    for(let py=y0;py<=y1;py++)for(let px=0;px<w;px++){
      if(cut(px,py))continue;
      const edge=py===y0||py===y1||px===0||px===w-1||cut(px-1,py)||cut(px+1,py)||cut(px,py-1)||cut(px,py+1);
      if(edge){f(px,py,p.o);continue}
      const lu=dir>0?px/(w-1):1-px/(w-1);
      if(py===y0+1){f(px,py,p.rm[Math.min(3,(lu*3.6)|0)]);continue}
      if(py===y1-1){f(px,py,p.sh);continue}
      if((dir>0&&px===w-2)||(dir<0&&px===1)){f(px,py,p.sd);continue}
      if((dir>0&&px===1)||(dir<0&&px===w-2)){f(px,py,p.sh);continue}
      const step=py>midY+(px>w>>1?0:1);
      f(px,py,step?p.b1:p.b0);
    }
    f(nkX,y0+2,p.sh);if(h>9)f(nkX,y0+3,p.sh);
    if(k==='c'){f(2,y0,'#698f82');f(3,y0,'#3f5f66');f(4,y0,'#293e4a');f(2,y0+1,'#3f5f66');f(3,y0+1,'#293e4a')}
    else{f(w-3,y1-1,'#3f5f66');f(w-4,y1-1,'#293e4a');f(w-3,y1,'#293e4a')}
  }

  function paintRecess(cv,foc,w,h){
    if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
    const x=cv.getContext('2d');if(!x)return;
    x.clearRect(0,0,w,h);
    const f=(px,py,c)=>{if(px>=0&&px<w&&py>=0&&py<h){x.fillStyle=c;x.fillRect(px,py,1,1)}};
    const cut=(px,py)=>(py===0||py===h-1)&&(px===0||px===w-1);
    const rim=foc?['#f5cfa8','#e3a48f','#c47e88','#996485']:['#d9ad9c','#a38da3','#75668c','#52476e'];
    for(let py=0;py<h;py++)for(let px=0;px<w;px++){
      if(cut(px,py))continue;
      const lu=1-px/(w-1);
      if(py===h-1){f(px,py,rim[Math.min(3,((1-lu)*3.6)|0)]);continue}
      if(py===0||px===0||px===w-1||cut(px-1,py)||cut(px+1,py)||cut(px,py-1)||cut(px,py+1)){f(px,py,px===w-1&&py>1?(foc?'#996485':'#383052'):'#181426');continue}
      if(py===1||px===1){f(px,py,'#181426');continue}
      f(px,py,py>(h>>1)?(foc?'#26203b':'#221d38'):'#1c1830');
    }
  }

  function paintMark(cv,w){
    if(!cv)return;
    const h=3,cx=w>>1;
    if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
    const x=cv.getContext('2d');if(!x)return;
    x.clearRect(0,0,w,h);
    const f=(px,py,c)=>{if(px>=0&&px<w&&py>=0&&py<h){x.fillStyle=c;x.fillRect(px,py,1,1)}};
    f(cx,0,'#d9ad9c');f(cx,2,'#734f7d');
    f(cx-1,1,'#f5cfa8');f(cx,1,'#faf0d4');f(cx+1,1,'#d9ad9c');
    for(let d=3;d<=cx-1;d++){
      if(d===cx-2)continue;
      const u=d/Math.max(1,cx-1),col=u<.35?'#d9ad9c':u<.65?'#a38da3':u<.85?'#75668c':'#52476e';
      f(cx-d,1,col);f(cx+d,1,col);
    }
  }

  const st={mounted:false,api:null,ov:null,cv:null,bl:null,br:null,inp:null,anim:null,onR:null,t:0,ui:null,ux:0,uy:0,ow:21};

  function syncUi(){
    const u=st.ui;if(!u||!st.ux||!st.uy)return;
    paintSlab(u.c.cv,'c',u.c.p?2:u.c.h?1:0,st.ux,st.uy,1);
    paintSlab(u.j.cv,'j',u.j.p?2:u.j.h?1:0,st.ux,st.uy,-1);
    paintRecess(u.s.cv,u.s.f,st.ux,st.uy);
    paintMark(u.o,st.ow);
  }

  function mount(){
    if(st.mounted||!document.body)return;
    st.mounted=true;
    if(!document.getElementById('start-menu-styles')){
      const s=document.createElement('style');s.id='start-menu-styles';s.textContent=CSS;document.head.appendChild(s);
    }
    const ov=document.createElement('div');
    ov.id='connection-overlay';
    ov.innerHTML='<canvas id="menu-canvas"></canvas><div id="menu-breach-l" class="menu-breach"><div class="breach-inner"><div class="mb-head"><h1 class="mb-title">ШАХМАТЫ</h1><canvas id="mb-orn" class="mb-orn"></canvas></div><button class="mb-btn mb-create" id="btn-menu-create" type="button"><canvas class="px-ui"></canvas><span class="mb-lbl">СОЗДАТЬ</span></button></div></div><div id="menu-breach-r" class="menu-breach"><div class="breach-inner"><div class="mb-slot"><canvas class="px-ui"></canvas><input type="text" inputmode="numeric" pattern="[0-9]*" id="room-code" placeholder="000000" maxlength="6" autocomplete="off"></div><button class="mb-btn mb-join" id="btn-menu-join" type="button"><canvas class="px-ui"></canvas><span class="mb-lbl">ВОЙТИ</span></button></div></div>';
    document.body.appendChild(ov);
    st.ov=ov;st.cv=document.getElementById('menu-canvas');
    st.bl=document.getElementById('menu-breach-l');st.br=document.getElementById('menu-breach-r');
    st.inp=document.getElementById('room-code');
    const bc=document.getElementById('btn-menu-create'),bj=document.getElementById('btn-menu-join');
    st.ui={
      c:{el:bc,cv:bc.firstElementChild,h:0,p:0},
      j:{el:bj,cv:bj.firstElementChild,h:0,p:0},
      s:{el:st.inp.parentElement,cv:st.inp.previousElementSibling,f:0},
      o:document.getElementById('mb-orn')
    };
    const bindBtn=(o,k,dir,cb)=>{
      const dr=()=>st.ux&&paintSlab(o.cv,k,o.p?2:o.h?1:0,st.ux,st.uy,dir);
      o.el.addEventListener('pointerenter',()=>{o.h=1;dr()});
      o.el.addEventListener('pointerleave',()=>{o.h=0;o.p=0;dr()});
      o.el.addEventListener('pointerdown',()=>{o.p=1;dr()});
      o.el.addEventListener('pointerup',()=>{o.p=0;dr()});
      o.el.addEventListener('pointercancel',()=>{o.p=0;o.h=0;dr()});
      o.el.addEventListener('blur',()=>{o.p=0;o.h=0;dr()});
      o.el.addEventListener('click',cb);
    };
    bindBtn(st.ui.c,'c',1,()=>st.api?.onCreate?.());
    bindBtn(st.ui.j,'j',-1,()=>st.api?.onJoin?.());
    st.inp.addEventListener('focus',()=>{st.ui.s.f=1;st.ux&&paintRecess(st.ui.s.cv,1,st.ux,st.uy)});
    st.inp.addEventListener('blur',()=>{st.ui.s.f=0;st.ux&&paintRecess(st.ui.s.cv,0,st.ux,st.uy)});
    st.inp.addEventListener('input',()=>{const v=st.inp.value.replace(/\D+/g,'').slice(0,6);if(st.inp.value!==v)st.inp.value=v});
    st.inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();st.api?.onJoin?.()}});
  }

  function stopBg(){
    if(st.anim){cancelAnimationFrame(st.anim);st.anim=null}
    if(st.onR){removeEventListener('resize',st.onR);st.onR=null}
  }

  function startBg(){
    const cv=st.cv;if(!cv)return;
    stopBg();
    const ctx=cv.getContext('2d',{alpha:false});if(!ctx)return;
    const clouds=[[11,62,16,.07,.13,.55],[23,74,18,.54,.10,.45],[37,50,13,.84,.21,.75],[53,80,19,.24,.27,.9],[71,66,17,.70,.30,.82],[89,48,12,.01,.34,1.05]].map(([s,w,h,x,y,sp])=>({s:bakeCloud(s,w,h),x,y,sp}));
    const wisps=Array.from({length:7},(_,i)=>({u:h01(i*29+7),v:.08+h01(i*41+3)*.22,w:18+((h01(i*53+11)*26)|0),sp:.22+h01(i*61+5)*.28}));
    const stars=Array.from({length:84},(_,i)=>({u:h01(i*19+5),v:h01(i*31+11)*.44,ph:h01(i*47+3)*6.283,sp:.8+h01(i*59+7)*1.4,cr:i%8===0}));
    const motes=Array.from({length:34},(_,i)=>({u:h01(i*23+13),v:.50+h01(i*41+19)*.46,ph:h01(i*67+29)*6.283,dx:(h01(i*73+1)-.5)*4.2,ry:1.6+h01(i*83+5)*3.0,g:i%3!==0}));
    const birds=Array.from({length:6},(_,i)=>({x:.10+i*.032,y:.33+(i%3)*.024+Math.sin(i*1.9)*.012,ph:i*1.25}));
    const embers=[],smokes=[];
    let meteor=null,W=0,H=0,HZ=0,img=null,p32=null,buf=null,sky=null,vista=null,fg=null;
    let wf=null,wins=[],vFlags=[],chims=[],braz=null,rocks=[],fgFlags=[],reeds=[],lans=[],bGeo=null;

    const px=(b,x,y,c)=>{if(x>=0&&x<W&&y>=0&&y<H)b[y*W+x]=c};
    const spr=(b,g,pal,l,t)=>{
      for(let y=0;y<g.length;y++){
        const py=t+y;if(py<0||py>=H)continue;
        const r=g[y],o=py*W;
        for(let x=0;x<r.length;x++){const c=r[x];if(c==='.')continue;const q=l+x;if(q>=0&&q<W)b[o+q]=pal[c.charCodeAt(0)-48]}
      }
    };
    const pine=(b,cx,by,h,d,m,r,ld,sd)=>{
      const tiers=Math.max(3,(h/5)|0);
      for(let y=0;y<h;y++){
        const py=by-h+y;if(py<0||py>=H)continue;
        const p=y/Math.max(1,h-1),tr=((y*tiers)/Math.max(1,h))%1;
        const hw=Math.max(0,Math.round((Math.sin(p*2.45)*2.9+tr*1.15)*(h/17)+(h01(y*13+sd)-.5)*.6));
        for(let dx=-hw;dx<=hw;dx++){
          const q=cx+dx;if(q<0||q>=W)continue;
          const rim=((ld>0&&dx===hw)||(ld<0&&dx===-hw))&&y<h*.84;
          const bough=tr<.34&&dx*ld>=0;
          b[py*W+q]=rim?r:(bough||y<3?m:d);
        }
      }
    };
    const drawFlag=(x,y,len,h,dir,t,sd,c0,c1,trim)=>{
      for(let i=0;i<=h+2;i++)px(buf,x,y+i,C.ST2);
      for(let dx=1;dx<=len;dx++){
        const wy=Math.round(Math.sin(t*4.4-dx*.75+sd)*(dx>len*.45?.9:.45));
        const fh=dx>len-2?Math.max(1,h-1):h;
        for(let dy=0;dy<fh;dy++){
          const c=dy===0?trim:Math.sin(t*4.4-dx*.75+sd+.8)>0?c1:c0;
          px(buf,x+dx*dir,y+dy+wy,c);
        }
      }
    };

    function bakeSky(){
      sky=new Uint8Array(W*H);
      for(let y=0;y<HZ;y++){
        const vy=y/Math.max(1,HZ-1),bv=Math.pow(vy,1.45),o=y*W;
        for(let x=0;x<W;x++){
          const cx=(x/Math.max(1,W-1))*2-1;
          const sg=Math.max(0,1-Math.abs(cx)*.88)*Math.pow(vy,2.35)*.26;
          const ang=Math.atan2(HZ-y,x-W*.5);
          const ray=Math.pow(Math.max(0,Math.sin(ang*9+1.1)),4)*Math.pow(vy,1.6)*Math.max(0,1-Math.abs(cx)*1.15)*.085;
          sky[o+x]=dither(SKY,Math.max(0,Math.min(1,bv*.88+sg+ray)),x,y);
        }
      }
      const mx=(W*(W<180?.78:.74))|0,my=(HZ*.32)|0,mr=Math.max(7,Math.min(15,(Math.min(W,H)*.07)|0)),hr=Math.round(mr*2.35);
      for(let dy=-hr;dy<=hr;dy++){
        const py=my+dy;if(py<0||py>=HZ)continue;
        for(let dx=-hr;dx<=hr;dx++){
          const q=mx+dx;if(q<0||q>=W)continue;
          const d=Math.hypot(dx,dy);
          if(d<=mr){
            const rl=(dx*.62-dy*.58)/mr;
            const cr=Math.hypot(dx-mr*.25,dy+mr*.16)<mr*.25||Math.hypot(dx+mr*.28,dy-mr*.2)<mr*.19||Math.hypot(dx-mr*.06,dy+mr*.44)<mr*.14||Math.hypot(dx+mr*.08,dy-mr*.45)<mr*.12;
            sky[py*W+q]=cr?(rl>-.2?C.MS:C.S8):rl>-.12?C.S10:rl>-.52?C.S9:C.S8;
          }else if(d<=hr){
            const fl=1-(d-mr)/(hr-mr);
            if(fl*.66>(BAYER[py&3][q&3]+.5)/16){const cur=sky[py*W+q];if(cur<C.S8)sky[py*W+q]=Math.min(C.S8,cur+(fl>.55?2:1))}
          }
        }
      }
    }

    function bakeVista(){
      vista=new Int16Array(W*H).fill(-1);
      wins=[];vFlags=[];chims=[];rocks=[];wf=null;braz=null;
      const farTop=new Int16Array(W),midTop=new Int16Array(W);

      for(let x=0;x<W;x++){
        const nx=x/Math.max(1,W-1),cd=Math.abs(nx*2-1);
        const h1=Math.sin(x*.019+.6)*12+Math.sin(x*.047-1.3)*6.5+Math.cos(x*.095+2.1)*2.5+Math.cos(x*.011)*8;
        const top=Math.max(8,HZ-Math.max(4,Math.round(11+h1*.56+cd*17)));
        farTop[x]=top;
        for(let y=top;y<HZ;y++){
          const dp=(y-top)/Math.max(1,HZ-top),ridge=Math.sin(x*.06+y*.08)>.25;
          let c=y===top||(y===top+1&&((x+y)&1)===0)?C.MFR:dp<.25&&ridge?C.MF0:C.MF1;
          if(dp>.64&&(dp-.64)*2.4>(BAYER[y&3][x&3]+.5)/16)c=Math.abs(nx-.5)<.32?C.S7:C.MF0;
          vista[y*W+x]=c;
        }
      }

      for(let x=0;x<W;x++){
        const nx=x/Math.max(1,W-1),sl=Math.pow(Math.abs(nx*2-1),1.32);
        const h2=Math.sin(x*.034+2.2)*6+Math.cos(x*.079-.5)*3.2+Math.sin(x*.16)*1.1;
        const top=Math.max(12,HZ-Math.max(2,Math.round(3+sl*21+h2*(.38+sl*.64))));
        midTop[x]=top;
        for(let y=top;y<HZ;y++){
          const dy=y-top,strata=(dy+(Math.sin(x*.09)*2)|0)%5===0;
          const litSide=(nx<.5&&(x%5)<2)||(nx>=.5&&(x%5)>2);
          let c=dy===0?C.MMR:dy<3&&litSide?C.MM1:strata&&dy<12?C.MM1:C.MM0;
          if(y>=HZ-2)c=C.SH0;
          vista[y*W+x]=c;
        }
      }

      for(let x=4;x<W-4;x+=5){
        const nx=x/Math.max(1,W-1),dist=Math.abs(nx-.5);
        if(dist<.16)continue;
        const th=Math.max(5,Math.round((5+dist*11)*(0.7+h01(x*17+3)*.6)));
        const by=Math.min(HZ,midTop[x]+2+((h01(x*23+9)*4)|0));
        pine(vista,x,by,th,C.SH0,C.MM0,C.MMR,nx<.5?1:-1,x);
      }

      if(W>=160){
        const wx=(W*.31)|0,wt=Math.min(HZ-7,midTop[wx]+2),ww=W>=260?4:3;
        if(HZ-wt>=6){
          wf={x:wx,top:wt,bot:HZ,w:ww};
          for(let y=wt-1;y<HZ;y++){
            px(vista,wx-1,y,C.SH0);
            px(vista,wx+ww,y,C.MM1);
          }
        }
      }

      if(W>=140){
        const cx=(W*.14)|0,cb=Math.min(HZ-5,midTop[Math.max(0,Math.min(W-1,cx))]+1);
        const keep=(kx,kw,kh,sp,win,fl)=>{
          const top=cb-kh;
          for(let y=top;y<HZ;y++)for(let dx=0;dx<kw;dx++){
            const c=dx===kw-1?C.MMR:dx>=kw-2?C.MM1:(y-top)%5===0&&dx>0?C.SH0:C.MM0;
            px(vista,kx+dx,y,c);
          }
          if(sp){
            const m=kx+(kw>>1);
            for(let s=0;s<sp;s++){
              const rw=Math.max(0,(kw*.52*(1-s/sp))|0),py=top-1-s;if(py<2)break;
              for(let dx=-rw;dx<=rw;dx++)px(vista,m+dx,py,dx===rw?C.MMR:dx===rw-1?C.MM1:C.MM0);
            }
            if(fl)vFlags.push({x:m,y:top-sp-4,len:4,h:2,dir:1,sd:m});
            else{px(vista,m,top-sp-2,C.S8);px(vista,m,top-sp-1,C.MMR)}
          }else for(let dx=0;dx<kw;dx+=2)px(vista,kx+dx,top-1,dx>=kw-2?C.MMR:C.MM1);
          if(win)for(let wy=top+3;wy<cb-2;wy+=4)wins.push({x:kx+(kw>>1),y:wy});
        };
        for(let a=0;a<3;a++){
          const ax=cx+23+a*7,ay=cb-6+a;
          for(let dx=0;dx<7;dx++){px(vista,ax+dx,ay,C.MMR);px(vista,ax+dx,ay+1,C.MM1)}
          for(let y=ay+2;y<HZ;y++){px(vista,ax,y,C.MM1);px(vista,ax+1,y,C.MM0)}
          px(vista,ax+2,ay+2,C.MM0);px(vista,ax+5,ay+2,C.MM0);
        }
        keep(cx-19,7,14,0,1,0);
        keep(cx-12,11,19,7,1,1);
        keep(cx-1,11,26,11,1,1);
        keep(cx+10,9,17,6,1,0);
        keep(cx+19,6,11,0,0,0);
        chims.push({x:cx-16,y:cb-15});
      }

      if(W>=150){
        const tx=(W*.85)|0,tb=Math.min(HZ-5,midTop[Math.max(0,Math.min(W-1,tx))]+1),th=22;
        for(let y=tb-th;y<HZ;y++)for(let dx=0;dx<8;dx++){
          const cr=(y===tb-th+4&&dx===6)||(y===tb-th+9&&dx===5);
          px(vista,tx+dx,y,cr?C.SH0:dx===0?C.MMR:dx<=2?C.MM1:C.MM0);
        }
        for(let y=tb-8;y<HZ;y++){px(vista,tx-1,y,C.MMR);px(vista,tx-2,y,C.MM1)}
        px(vista,tx,tb-th-1,C.MMR);px(vista,tx+3,tb-th-1,C.MM1);px(vista,tx+7,tb-th-1,C.MM0);
        px(vista,tx+2,tb-th-1,C.ST1);px(vista,tx+4,tb-th-1,C.ST1);
        wins.push({x:tx+3,y:tb-th+6});wins.push({x:tx+3,y:tb-th+12});
        braz={x:tx+3,y:tb-th-2};
        for(let a=0;a<4;a++){
          const ax=tx-9-a*8,ay=tb-8+a;
          for(let dx=0;dx<8;dx++){
            if(a===3&&dx<3)continue;
            px(vista,ax+dx,ay,dx<3?C.MMR:C.MM1);px(vista,ax+dx,ay+1,C.MM0);
          }
          for(let y=ay+2;y<HZ;y++){px(vista,ax,y,C.MM1);px(vista,ax+1,y,C.MM0)}
          px(vista,ax+2,ay+2,C.MM0);px(vista,ax+6,ay+2,C.MM0);
          if((a&1)===0)for(let v=0;v<3;v++)px(vista,ax+4,ay+2+v,v===0?C.MO1:C.MO0);
        }
      }

      const rockPos=[.18,.24,.77,.83];
      for(let i=0;i<rockPos.length;i++){
        const rx=(W*rockPos[i])|0,ry=HZ+4+((h01(i*37+5)*10)|0),rw=3+((h01(i*19+2)*4)|0),rh=2+((h01(i*29+1)*2)|0);
        rocks.push({x:rx,y:ry,w:rw,h:rh});
      }
    }

    function animVista(t){
      for(let i=0;i<wins.length;i++){
        const w=wins[i],fl=Math.sin(t*2.4+w.x*.7+w.y*1.1);
        if(fl>-.72){px(buf,w.x,w.y,fl>.45?C.S10:C.S9);px(buf,w.x,w.y+1,C.S8)}
      }
      for(let i=0;i<vFlags.length;i++){
        const f=vFlags[i];
        drawFlag(f.x,f.y,f.len,f.h,f.dir,t,f.sd,C.BN0,C.BN1,C.S9);
      }
      if(wf){
        const {x,top,bot,w}=wf;
        for(let y=top;y<bot;y++){
          const ph=(y-top)-t*10;
          for(let dx=0;dx<w;dx++){
            const band=Math.sin(ph*.85+dx*1.7),edge=dx===0||dx===w-1;
            const c=y<=top+1?C.FM1:edge?(band>.2?C.WF1:C.WF0):(band>.35?C.FM0:band>-.25?C.WF1:C.WF0);
            px(buf,x+dx,y,c);
          }
        }
        for(let dx=-2;dx<=w+1;dx++){
          const sp=Math.sin(t*6+dx*2.1);
          if(sp>-.2)px(buf,x+dx,bot-1,sp>.5?C.FM1:C.FM0);
          if(dx>=0&&dx<w&&sp>.15)px(buf,x+dx,bot-2,C.FM1);
        }
      }
      if(braz){
        const hi=Math.sin(t*5.2)>0,sw=Math.round(Math.sin(t*7.1)*.6);
        px(buf,braz.x,braz.y,hi?C.F3:C.F2);px(buf,braz.x-1,braz.y,C.F1);px(buf,braz.x+1,braz.y,C.F1);
        px(buf,braz.x+sw,braz.y-1,hi?C.F2:C.F1);px(buf,braz.x+sw,braz.y-2,C.F0);
        if(smokes.length<14&&Math.random()<.05)smokes.push({x:braz.x,y:braz.y-3,vx:.08+Math.random()*.06,vy:-(.09+Math.random()*.06),l:34+((Math.random()*18)|0)});
      }
      for(let i=0;i<chims.length;i++){
        if(smokes.length<14&&Math.random()<.028)smokes.push({x:chims[i].x,y:chims[i].y,vx:.07+Math.random()*.05,vy:-(.07+Math.random()*.05),l:36+((Math.random()*20)|0)});
      }
      for(let i=smokes.length-1;i>=0;i--){
        const s=smokes[i];s.x+=s.vx+Math.sin(t*1.8+i)*.03;s.y+=s.vy;
        if(--s.l<=0){smokes.splice(i,1);continue}
        if(s.l>8||(s.l&1)===0)px(buf,Math.round(s.x),Math.round(s.y),s.l>24?C.SM0:C.S3);
      }
      const fs=(t*3.5)%(W+40);
      for(let i=0;i<birds.length;i++){
        const b=birds[i],bx=Math.floor((b.x*W+fs)%(W+30))-15,by=Math.floor(b.y*HZ+Math.sin(t*1.4+b.ph)*1.5);
        if(by>4&&by<HZ-12){const u=Math.sin(t*5.4+b.ph)>0?-1:1;px(buf,bx,by,C.BC);px(buf,bx-1,by+u,C.BC);px(buf,bx+1,by+u,C.BC)}
      }
    }

    function drawLake(t){
      const lh=H-HZ;
      for(let y=HZ;y<H;y++){
        const dy=y-HZ,ny=dy/Math.max(1,lh-1),sy=Math.max(0,HZ-1-((dy*.94)|0)),so=sy*W,doff=y*W,amp=.5+ny*2.3;
        for(let x=0;x<W;x++){
          const wv=Math.round(Math.sin(dy*.62-t*2.0+x*.036)*amp+Math.sin(dy*.26+t*1.2-x*.06)*.65),sx=x+wv<0?0:x+wv>=W?W-1:x+wv;
          let c=WMAP[buf[so+sx]];
          if(Math.sin(dy*.88-t*1.7+Math.sin(x*.06)*2)>.70&&c>C.W0&&c<C.W7)c--;
          const cx=(x/Math.max(1,W-1))*2-1,sw=.14+ny*.23;
          if(Math.abs(cx)<sw){
            const cr=1-Math.abs(cx)/sw,sp=Math.sin(x*.33+dy*1.35-t*2.9)*Math.cos(x*.18-dy*.68+t*1.8);
            if(sp>.76-cr*.28)c=cr>.52&&sp>.72?C.W8:C.W7;
          }
          if(dy===0&&vista[(HZ-1)*W+x]>=0)c=((x+((t*2)|0))&3)===0?C.FM0:C.W5;
          else if(dy<8&&(1-dy/8)*.46*(.65+.35*Math.sin(x*.05+t*.55))>BAYER[y&3][x&3]/16)c=Math.abs(cx)<.45?C.S8:C.S6;
          buf[doff+x]=c;
        }
      }
      if(wf){
        for(let dy=0;dy<3;dy++)for(let dx=-2;dx<=wf.w+1;dx++){
          if(Math.sin(t*5.5+dx*2+dy)>-.1)px(buf,wf.x+dx,HZ+dy,dy===0?C.FM1:C.FM0);
        }
      }
      for(let i=0;i<rocks.length;i++){
        const rk=rocks[i];
        if(rk.y>=H-24)continue;
        for(let ry=0;ry<rk.h;ry++)for(let rx=-rk.w+ry;rx<=rk.w-ry;rx++){
          px(buf,rk.x+rx,rk.y-ry,ry===rk.h-1?C.MMR:rx<0?C.MM1:C.SH0);
        }
        const rp=Math.round(Math.sin(t*2.2+i*1.7));
        for(let rx=-rk.w-1;rx<=rk.w+1;rx++)px(buf,rk.x+rx,rk.y+1,Math.abs(rx)===rk.w+1?C.W5:C.FM0);
        px(buf,rk.x-rk.w-2-rp,rk.y+2,C.W4);px(buf,rk.x+rk.w+2+rp,rk.y+2,C.W4);
      }
      if(lh>28&&W>=160){
        const bx=Math.round(W*.5+Math.sin(t*.055)*W*.21),by=HZ+Math.round(lh*.25+Math.sin(t*1.6)*.6);
        const dir=Math.cos(t*.055)>=0?1:-1;
        for(let dx=-4;dx<=4;dx++)px(buf,bx+dx,by,Math.abs(dx)===4?C.BT1:C.BT0);
        for(let dx=-3;dx<=3;dx++)px(buf,bx+dx,by+1,C.BT0);
        px(buf,bx-dir,by-1,C.BT1);px(buf,bx-dir,by-2,C.BT0);px(buf,bx-dir*2,by-1,C.BT0);
        const lx=bx+dir*4,ly=by-1;
        px(buf,lx,ly,C.F3);px(buf,lx,ly-1,C.F2);px(buf,lx-dir,ly,C.F1);
        for(let k=1;k<5;k++)px(buf,bx-dir*(4+k),by+1+(k>>1),k<3?C.W5:C.W3);
        for(let ry=2;ry<10;ry++){
          const rx=lx+Math.round(Math.sin(t*3.2+ry*1.1)*1.2);
          if(Math.sin(t*4+ry*1.9)>-.45)px(buf,rx,by+ry,ry<4?C.F2:ry<7?C.W7:C.W5);
        }
      }
    }

    function bakeFg(){
      fg=new Int16Array(W*H).fill(-1);
      fgFlags=[];reeds=[];lans=[];
      const wide=W>=220,promTop=(H*.84)|0,bastTop=(H*(wide?.77:.72))|0;
      const bastW=wide?Math.min((W*.25)|0,94):Math.max(46,(W*.44)|0);
      const camH=1.9,F=Math.min(W,H)*.92;

      for(let y=Math.max(HZ,promTop);y<H;y++){
        const dy=y-(promTop-16)+.5,wz=(camH*F)/Math.max(4,dy),row=Math.floor(wz),rf=wz-row,tp=F/Math.max(.4,wz),o=y*W;
        for(let x=0;x<W;x++){
          const wx=(x-W/2)/Math.max(2,tp),col=Math.floor(wx),cf=wx-col,lt=((row+col)&1)===0;
          const crk=h01(row*71+col*43)>.82&&Math.abs(rf-cf)<.06;
          let c;
          if(y===promTop)c=lt?C.STR:C.ST3;
          else if(y===promTop+1)c=lt?C.ST3:C.ST1;
          else if(rf<.055||cf<.05||crk)c=C.SO;
          else if(lt){const w=h01(row*97+col*31+((x>>1)*7));c=y<promTop+5&&w>.62?C.ST4:w>.18?C.ST3:C.ST2}
          else c=h01(row*53+col*67+((x>>1)*5))>.22?C.ST1:C.ST0;
          fg[o+x]=c;
        }
      }

      const rt=promTop-3,li=bastW,ri=W-bastW;
      for(let x=Math.max(0,li);x<Math.min(W,ri);x++){
        px(fg,x,rt,C.SO);px(fg,x,rt+1,C.STR);px(fg,x,rt+2,C.ST2);
        const mod=x%8;
        if(mod<2){px(fg,x,rt+3,mod===0?C.ST2:C.ST1);px(fg,x,rt+4,C.ST0)}
        else if(mod===4&&h01(x*31+5)>.72){px(fg,x,rt+2,C.MO1);px(fg,x,rt+3,C.MO0)}
      }
      for(let i=0;i<6;i++){
        const rx=i<3?li+4+i*5:ri-5-(i-3)*5;
        reeds.push({x:rx,y:rt,h:5+((h01(i*23+7)*5)|0),ph:i*1.3});
      }

      const padX=Math.max(4,(bastW*.09)|0),bw=Math.max(34,bastW-padX*2),bh=Math.max(24,H-bastTop-7),by0=bastTop+5,by1=by0+bh-1;
      const lx0=padX,rx0=W-bastW+padX;
      bGeo={lx0,rx0,by0,bw,bh};

      const drawBastion=(x0,x1,ls,bx0,bx1)=>{
        const sx0=Math.max(0,x0),sx1=Math.min(W,x1),sd=ls>0?11:53;
        const inHole=(x,y)=>{
          if(y<by0||y>by1||x<bx0-3||x>bx1+3)return false;
          const r=((y-bastTop-4)/5)|0,cb=(x/6)|0;
          const tap=(y<=by0+1||y>=by1-1)?2:0;
          const jL=Math.round((h01(r*37+sd)-.5)*4)+tap,jR=Math.round((h01(r*43+sd+8)-.5)*4)-tap;
          const jT=(h01(cb*29+sd)*2)|0,jB=(h01(cb*31+sd+4)*2)|0;
          return y>=by0+jT&&y<=by1-jB&&x>=bx0+jL&&x<=bx1+jR;
        };
        for(let y=Math.max(0,bastTop);y<H;y++){
          const by=y-bastTop,o=y*W;
          for(let x=sx0;x<sx1;x++){
            const iw=ls>0?x===x1-1:x===x0,ir=ls>0?x===x1-2:x===x0+1;
            if(by===0)fg[o+x]=C.SO;
            else if(by===1)fg[o+x]=C.STR;
            else if(by===2)fg[o+x]=C.ST3;
            else if(by===3)fg[o+x]=C.SO;
            else if(iw)fg[o+x]=C.SO;
            else if(ir)fg[o+x]=by<15?C.STR:C.ST3;
            else if(inHole(x,y)){
              const dt=y-by0,u=Math.max(0,Math.min(1,ls>0?(x-bx0)/bw:(bx1-x)/bw));
              if(dt<=1)fg[o+x]=C.SH0;
              else{
                const warm=u*.68+(1-dt/bh)*.22,tr=(BAYER[y&3][x&3]+.5)/16;
                fg[o+x]=warm>.55&&warm-.24>tr?C.S2:warm>.28&&warm>tr?C.ST0:((y-by0)%6===0&&(x%9===0))?C.S1:C.SH0;
              }
            }else if(inHole(x,y-1)){
              fg[o+x]=((x+y)&1)?C.STR:C.ST3;
            }else if(inHole(x,y+1)){
              fg[o+x]=C.ST1;
            }else if((ls>0&&inHole(x-1,y))||(ls<0&&inHole(x+1,y))){
              fg[o+x]=y<by0+16?C.STR:C.ST3;
            }else if((ls>0&&inHole(x+1,y))||(ls<0&&inHole(x-1,y))){
              fg[o+x]=C.ST2;
            }else{
              const br=((by-4)/6)|0,ry=(by-4)%6,bo=(br&1)*5,cx=(x+bo)%11,bid=br*41+(((x+bo)/11)|0)*19;
              if(ry===0||cx===0)fg[o+x]=C.ST0;
              else if(ry===1)fg[o+x]=h01(bid+3)>.3?C.ST2:C.ST3;
              else if(ry===5&&cx>1)fg[o+x]=C.SO;
              else fg[o+x]=h01(bid)>.52?C.ST1:C.ST0;
            }
          }
        }
        for(let x=bx0+2;x<bx1-2;x+=4){
          const mh=(h01(x*29+sd)*5)|0;
          for(let my=0;my<mh;my++)px(fg,x,by0+my,my===0?C.MO2:my<mh-1?C.MO1:C.MO0);
          if(mh>=3&&h01(x*53+sd)>.62)px(fg,x+1,by0+1,C.FL0);
        }
        for(let k=0;k<5;k++){
          px(fg,bx0-1-k,by0-1-(k>>1),C.SO);
          px(fg,bx1+1+k,by1+1-(k>>1),C.SO);
          if(k<3)px(fg,bx1+1+k,by0-1-(k&1),C.ST0);
        }
        for(let x=sx0+3;x<sx1-4;x+=5){
          const mh=(h01(x*29+7)*6)|0;if(mh<2)continue;
          for(let my=0;my<mh;my++){
            const py=bastTop+2+my;
            px(fg,x,py,my===0?C.MO2:my<mh-1?C.MO1:C.MO0);
            if(my<mh-2)px(fg,x+1,py,C.MO0);
          }
          if(mh>=4&&h01(x*43+3)>.68)px(fg,x,bastTop+3,C.FL0);
        }
      };

      drawBastion(0,li,1,lx0,lx0+bw-1);
      drawBastion(ri,W,-1,rx0,rx0+bw-1);

      lans.push({x:li-6,y:bastTop,sd:1.2},{x:ri+5,y:bastTop,sd:4.7});
      if(wide){
        fgFlags.push({x:li-11,y:bastTop-15,len:7,h:4,dir:1,sd:1.1},{x:ri+10,y:bastTop-15,len:7,h:4,dir:-1,sd:3.4});
      }

      const kx=li-(wide?30:25),qx=ri+(wide?13:9);
      const shadow=(sx,sw)=>{for(let dx=1;dx<sw-1;dx++)px(fg,sx+dx,bastTop,C.SO)};
      shadow(kx,SPR.k[0].length);spr(fg,SPR.k,IV,kx,bastTop-SPR.k.length+1);
      if(wide){shadow(kx-24,SPR.n[0].length);spr(fg,SPR.n,IV,kx-24,bastTop-SPR.n.length+1)}
      shadow(qx,SPR.q[0].length);spr(fg,SPR.q,OB,qx,bastTop-SPR.q.length+1);
      if(wide){shadow(qx+25,SPR.r[0].length);spr(fg,SPR.r,OB,qx+25,bastTop-SPR.r.length+1)}

      if(wide){
        pine(fg,5,bastTop+2,29,C.SH0,C.SH1,C.SHR,1,1);
        pine(fg,15,bastTop+3,20,C.SH0,C.SH1,C.SHR,1,2);
        pine(fg,W-6,bastTop+2,28,C.SH0,C.SH1,C.SHR,-1,3);
        pine(fg,W-16,bastTop+3,19,C.SH0,C.SH1,C.SHR,-1,4);
      }
    }

    function placeBreaches(){
      if(!bGeo||!st.bl||!st.br)return;
      const sx=(cv.clientWidth||innerWidth)/W,sy=(cv.clientHeight||innerHeight)/H;
      st.bl.style.width=st.br.style.width=Math.round((bGeo.bw-4)*sx)+'px';
      st.bl.style.height=st.br.style.height=Math.round((bGeo.bh-2)*sy)+'px';
      const topPx=Math.round((bGeo.by0+1)*sy);
      st.bl.style.transform=`translate3d(${Math.round((bGeo.lx0+2)*sx)}px,${topPx}px,0)`;
      st.br.style.transform=`translate3d(${Math.round((bGeo.rx0+2)*sx)}px,${topPx}px,0)`;
      st.ov.style.setProperty('--p',Math.round(sy)+'px');
      st.ux=Math.max(22,Math.min(48,bGeo.bw-10));
      st.uy=Math.max(8,Math.min(11,Math.min(Math.round(44/sy),Math.floor((bGeo.bh-10)/2.6))));
      st.ow=Math.max(11,Math.min(23,st.ux-8))|1;
      if(st.ui){
        const bwPx=Math.round(st.ux*sx)+'px',bhPx=Math.round(st.uy*sy)+'px';
        st.ui.c.el.style.width=st.ui.j.el.style.width=st.ui.s.el.style.width=bwPx;
        st.ui.c.el.style.height=st.ui.j.el.style.height=st.ui.s.el.style.height=bhPx;
        st.ui.o.style.width=Math.round(st.ow*sx)+'px';
        st.ui.o.style.height=Math.round(3*sy)+'px';
      }
      syncUi();
    }

    function animFg(t){
      for(let i=0;i<reeds.length;i++){
        const rd=reeds[i],sw=Math.round(Math.sin(t*1.9+rd.ph)*.9);
        for(let gy=0;gy<rd.h;gy++){
          const rx=rd.x+(gy>=rd.h-2?sw:0),ry=rd.y-1-gy;
          px(buf,rx,ry,gy===rd.h-1?C.ST1:gy>=rd.h-3?C.MO1:C.MO0);
        }
      }
      for(let i=0;i<fgFlags.length;i++){
        const f=fgFlags[i];
        drawFlag(f.x,f.y,f.len,f.h,f.dir,t,f.sd,C.BN0,C.BN1,C.S9);
      }
      for(let i=0;i<lans.length;i++){
        const ln=lans[i],lx=ln.x,by=ln.y,sd=ln.sd,fy=by-12,hr=18;
        for(let dy=-hr;dy<=hr;dy++){
          const py=fy+dy;if(py<0||py>=H)continue;
          for(let dx=-hr;dx<=hr;dx++){
            const q=lx+dx;if(q<0||q>=W)continue;
            const d=Math.hypot(dx,dy);if(d>hr)continue;
            if(Math.pow(1-d/hr,1.5)*.74*(.92+.08*Math.sin(t*5.4+sd))>(BAYER[py&3][q&3]+.5)/16)buf[py*W+q]=GMAP[buf[py*W+q]];
          }
        }
        for(let y=by-9;y<by;y++){px(buf,lx-2,y,C.SO);px(buf,lx-1,y,C.ST2);px(buf,lx,y,C.ST3);px(buf,lx+1,y,C.ST1);px(buf,lx+2,y,C.SO)}
        for(let dx=-3;dx<=3;dx++){px(buf,lx+dx,by-10,Math.abs(dx)===3?C.SO:dx<1?C.STR:C.ST2);px(buf,lx+dx,by-1,Math.abs(dx)===3?C.SO:C.ST1)}
        px(buf,lx-2,by-11,C.SO);px(buf,lx+2,by-11,C.SO);
        const sw=Math.round(Math.sin(t*7.6+sd)*.8);
        px(buf,lx-1,fy+1,C.F1);px(buf,lx,fy+1,C.F3);px(buf,lx+1,fy+1,C.F1);
        px(buf,lx-1,fy,C.F1);px(buf,lx,fy,C.F3);px(buf,lx+1,fy,C.F2);
        px(buf,lx+sw,fy-1,C.F2);px(buf,lx,fy-1,C.F2);px(buf,lx+sw,fy-2,C.F1);
        if(Math.sin(t*9.5+sd*2)>0)px(buf,lx+sw,fy-3,C.F0);
        if(embers.length<20&&Math.random()<.048)embers.push({x:lx+(Math.random()-.5)*2,y:fy-2,vx:(Math.random()-.5)*.14,vy:-(.14+Math.random()*.17),l:32+((Math.random()*28)|0)});
      }
      const sway=Math.round(Math.sin(t*1.4)*.8);
      for(let i=0;i<14;i++){
        const gx=i<7?2+i*5:W-3-(i-7)*5,gh=4+(i%3)*2,ts=Math.round(Math.sin(t*2.0+i*.85)*1.0)+sway;
        for(let gy=0;gy<gh;gy++)px(buf,gx+(gy>=gh-2?ts:0),H-1-gy,gy===gh-1?C.MO2:gy>=gh-3?C.MO1:C.SH0);
      }
      for(let i=embers.length-1;i>=0;i--){
        const e=embers[i];e.x+=e.vx+Math.sin(t*3.2+i)*.08;e.y+=e.vy;
        if(--e.l<=0){embers.splice(i,1);continue}
        px(buf,Math.round(e.x),Math.round(e.y),e.l>18?C.F3:e.l>9?C.F2:C.F1);
      }
      for(let i=0;i<motes.length;i++){
        const m=motes[i],p=.5+.5*Math.sin(t*2.2+m.ph);if(p<.24)continue;
        const x=Math.floor((m.u*W+Math.sin(t*.52+m.ph)*m.dx+W)%W),y=Math.floor(H-((H*(1-m.v)+t*m.ry)%(H*.54)));
        px(buf,x,y,m.g?(p>.78?C.F3:p>.5?C.S9:C.S8):(p>.72?C.S10:C.SS));
        if(m.g&&p>.9){px(buf,x-1,y,C.S7);px(buf,x+1,y,C.S7);px(buf,x,y-1,C.S7);px(buf,x,y+1,C.S7)}
      }
    }

    const onR=()=>{
      const P=Math.max(3,Math.min(5,Math.round(Math.min(innerWidth,innerHeight)/205)));
      W=cv.width=Math.max(120,Math.ceil(innerWidth/P));
      H=cv.height=Math.max(120,Math.ceil(innerHeight/P));
      HZ=(H*.54)|0;
      ctx.imageSmoothingEnabled=false;
      img=ctx.createImageData(W,H);
      p32=new Uint32Array(img.data.buffer);
      buf=new Uint8Array(W*H);
      bakeSky();bakeVista();bakeFg();placeBreaches();
    };
    st.onR=onR;
    addEventListener('resize',onR);
    onR();

    let last=performance.now();
    const frame=now=>{
      const dt=Math.min(.05,(now-last)*.001);last=now;st.t+=dt;const t=st.t;
      buf.set(sky);

      for(let i=0;i<stars.length;i++){
        const s=stars[i],tw=.5+.5*Math.sin(t*s.sp+s.ph);if(tw<.34)continue;
        const x=(s.u*W)|0,y=(s.v*HZ)|0;if(buf[y*W+x]>C.S5)continue;
        const hi=tw>.78;
        px(buf,x,y,hi?C.S10:tw>.55?C.S9:C.SS);
        if(s.cr&&hi){px(buf,x-1,y,C.SS);px(buf,x+1,y,C.SS);px(buf,x,y-1,C.SS);px(buf,x,y+1,C.SS)}
      }
      if(!meteor&&Math.random()<.0042)meteor={x:W*(.12+Math.random()*.52),y:HZ*(.07+Math.random()*.24),vx:1.5,vy:.55,l:24};
      if(meteor){
        const tl=Math.max(2,Math.round(7*(meteor.l/24)));
        for(let k=0;k<tl;k++){const my=Math.round(meteor.y-meteor.vy*k);if(my<HZ)px(buf,Math.round(meteor.x-meteor.vx*k),my,k===0?C.S10:k<3?C.S9:C.S7)}
        meteor.x+=meteor.vx;meteor.y+=meteor.vy;if(--meteor.l<=0)meteor=null;
      }
      for(let i=0;i<wisps.length;i++){
        const wp=wisps[i],wx=Math.floor((wp.u*W+t*wp.sp)%(W+wp.w))-wp.w,wy=(wp.v*HZ)|0;
        for(let dx=0;dx<wp.w;dx++){
          const e=Math.sin((dx/wp.w)*Math.PI);
          if(e>.35)px(buf,wx+dx,wy+(((dx*3/wp.w)|0)===1?0:1),e>.72?C.C3:C.C1);
        }
      }
      for(let i=0;i<clouds.length;i++){
        const cl=clouds[i],sp=cl.s,span=W+sp.w+24,rx=(cl.x*W+t*cl.sp)%span,cx=Math.floor(rx<-sp.w?rx+span:rx)-12,cy=(cl.y*HZ)|0;
        for(let gy=0;gy<sp.h;gy++){
          const py=cy+gy;if(py<0||py>=HZ)continue;
          const o=py*W,so=gy*sp.w;
          for(let gx=0;gx<sp.w;gx++){const c=sp.d[so+gx];if(c<0)continue;const q=cx+gx;if(q>=0&&q<W)buf[o+q]=c}
        }
      }
      for(let i=0,n=vista.length;i<n;i++)if(vista[i]>=0)buf[i]=vista[i];
      animVista(t);
      drawLake(t);
      for(let i=0,n=fg.length;i<n;i++)if(fg[i]>=0)buf[i]=fg[i];
      animFg(t);

      for(let i=0,n=buf.length;i<n;i++)p32[i]=P32[buf[i]];
      ctx.putImageData(img,0,0);
      st.anim=requestAnimationFrame(frame);
    };
    st.anim=requestAnimationFrame(frame);
  }

  if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount,{once:true});

  window.StartMenu={
    init(api){st.api=api||{};mount();if(st.inp)st.inp.value='';if(st.ov&&!st.ov.classList.contains('hidden'))startBg()},
    show(){mount();if(st.ov)st.ov.classList.remove('hidden');startBg()},
    hide(){if(st.ov)st.ov.classList.add('hidden');stopBg()},
    getRoomCode(){return st.inp?st.inp.value:''},
    setRoomCode(c){if(st.inp)st.inp.value=c==null?'':String(c).replace(/\D+/g,'').slice(0,6)},
    isVisible(){return Boolean(st.ov&&!st.ov.classList.contains('hidden'))}
  };
})();