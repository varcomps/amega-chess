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
#connection-overlay.sun-rising{pointer-events:none}
#connection-overlay.sun-rising .menu-breach{opacity:0;pointer-events:none;transition:opacity .52s ease-out}
@media(max-width:640px){.mb-title{font-size:1.15rem;letter-spacing:2px}#room-code{font-size:1rem;letter-spacing:3px;text-indent:3px}#connection-overlay .mb-btn{font-size:.88rem;letter-spacing:1px}}`;

  const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
  const LE=(()=>{const a=new ArrayBuffer(4);new Uint32Array(a)[0]=0x11223344;return new Uint8Array(a)[0]===0x44})();
  const pack32=LE
    ?(r,g,b)=>((255<<24)|(b<<16)|(g<<8)|r)>>>0
    :(r,g,b)=>((r<<24)|(g<<16)|(b<<8)|255)>>>0;

  const parseHex=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255]};
  const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
  const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
  const h01=n=>{let x=((n|0)*374761393+668265263)|0;x=((x^(x>>>13))*1274126177)|0;return((x^(x>>>16))>>>0)/4294967296};
  const bayerThr=(x,y)=>(BAYER[y&3][x&3]+.5)/16;
  const dither=(r,v,x,y)=>{const m=r.length-1,s=clamp(v*m,0,m),lo=s|0;return r[s-lo>bayerThr(x,y)?Math.min(m,lo+1):lo]};

  // Палитра сумеречной сцены.
  const C={},RGB=[],P32=[];
  const def=(k,h)=>{const i=RGB.length,[r,g,b]=parseHex(h);C[k]=i;RGB.push([r,g,b]);P32.push(pack32(r,g,b));return i};
  const SKY_HEX=['#1a162b','#221d38','#2e264a','#3f315e','#563e70','#734f7d','#996485','#c47e88','#e3a48f','#f5cfa8','#faf0d4'];
  const SKY=SKY_HEX.map((h,i)=>def('S'+i,h));
  const CLD=['#3d2f57','#5a436e','#8a5d7e','#c9878b','#f0c29c','#faf0d4'].map((h,i)=>def('C'+i,h));
  const WAT=['#151529','#1e213d','#2c2b4f','#423963','#664d75','#966882','#c98e8b','#e8b996','#f7e4be'].map((h,i)=>def('W'+i,h));
  const IV=['#261e38','#4d4369','#7e7194','#baabb3','#e8d4c3','#faf0d4','#d69b65','#fae3be'].map((h,i)=>def('I'+i,h));
  const OB=['#161224','#231d36','#383054','#5c507d','#8575a3','#d9968d','#f5cfa8'].map((h,i)=>def('O'+i,h));
  Object.entries({
    MF0:'#5e4975',MF1:'#483963',MFR:'#8a6482',MM0:'#241e3b',MM1:'#30274a',MMR:'#634f7a',
    SH0:'#1c1830',SH1:'#272342',SHR:'#443e66',SO:'#181426',ST0:'#26203b',ST1:'#383052',
    ST2:'#52476e',ST3:'#75668c',ST4:'#a38da3',STR:'#d9ad9c',MO0:'#293e4a',MO1:'#3f5f66',
    MO2:'#698f82',F0:'#ad575c',F1:'#de8462',F2:'#f2be79',F3:'#faf0d4',MS:'#dfc0a8',
    SS:'#9c86b5',BC:'#33284d',WF0:'#6e6c96',WF1:'#a9a5c7',FM0:'#d9c5d4',FM1:'#f2e4da',
    BN0:'#7a3b58',BN1:'#b5586e',FL0:'#f2c6c2',SM0:'#4c3f66',BT0:'#211936',BT1:'#3c2e54'
  }).forEach(([k,h])=>def(k,h));

  // Стадии рассветного неба и солнечной шкалы.
  const SKY_STAGES=[
    SKY_HEX,
    ['#1b1d3d','#252a56','#353c72','#4d4a87','#75578f','#a6638d','#d17782','#eb9578','#f7ba86','#fce0a8','#fff3ce'],
    ['#29447a','#375b96','#4d74b0','#6f8fc4','#9ca9cf','#ccaec2','#edb39e','#f7c18c','#fcd79c','#ffecb8','#fff9de'],
    ['#4878b8','#5d90ce','#79a9de','#9ac0e8','#c0d5ed','#dfe3e8','#f6e1c4','#fce6b4','#fff0c6','#fff8dd','#fffef2'],
    ['#a2c7eb','#b7d6f2','#cfe3f6','#e5eef8','#f4f3f0','#fbf4e6','#fff5d8','#fff8e0','#fffaea','#fffdf4','#fffffa']
  ].map(a=>a.map(parseHex));
  const SOLAR_RAMP=['#e88b72','#f2ae7c','#f7cb8b','#fce1a4','#fff1c4','#fff9df','#fffff6'].map(parseHex);

  const PR=new Uint8Array(RGB.length),PG=new Uint8Array(RGB.length),PB=new Uint8Array(RGB.length);
  const WMAP=new Uint8Array(RGB.length),GMAP=new Uint8Array(RGB.length),FG_RIM=new Uint8Array(RGB.length);
  for(let i=0;i<RGB.length;i++){
    const [r,g,b]=RGB[i],l=(.299*r+.587*g+.114*b)/255;
    PR[i]=r;PG[i]=g;PB[i]=b;
    WMAP[i]=WAT[clamp((Math.pow(l,1.18)*8.9)|0,0,8)];
    GMAP[i]=l<.22?C.S5:l<.36?C.S6:l<.52?C.S7:l<.72?C.S8:C.S9;
  }
  WMAP[C.S10]=WMAP[C.C5]=WMAP[C.F3]=C.W8;WMAP[C.S9]=WMAP[C.F2]=C.W7;
  [C.STR,C.ST4,C.ST3,C.MO2,C.I4,C.I5,C.I7,C.O5,C.O6,C.FM1].forEach(i=>{FG_RIM[i]=1});

  const SPR={
    k:['.......000.......','......06760......','.....0677760.....','......06760......','.......060.......','....00.060.00....','...01606760670...','...01267776750...','...01233445550...','....012344550....','....006677600....','.....0123450.....','....012234550....','...01123345550...','....011234550....','.....0123450.....','.....0123450.....','.....0123440.....','....012234450....','....012234450....','....011234450....','...01122344550...','...01122344550...','...01122334450...','..0112233445550..','..0112666777550..','..0112233445550..','.011223334455550.','.011222334445550.','01112223334445550','01111222233344440','.000000000000000.'],
    n:['.....0000........','....012450.00....','....0123450450...','...01223445550...','..0112234455550..','..01122334405550.','.0112233444555550','.0112233444555550','.0112233445554450','.011223345540000.','.01122344550.....','.0112234450......','..011234450......','..0112344550.....','..0112334550.....','..01122344550....','..01122344550....','.0112233445550...','.0112233445550...','.0112233444550...','.0112666777550...','.0112233445550...','011223334455550..','011122334455550..','0111222334445550.','0111122233344440.','.00000000000000..'],
    q:['.......000.......','......06530......','.00....0530...00.','0650.0005300.0420','.065065332200320.','..0655433222320..','..0654332221120..','...06543322110...','...00655432200...','....065432210....','...06543322110...','....065432210....','.....0653220.....','....065432210....','....065332210....','....065332110....','....065322110....','...06543221110...','...06533221110...','...06533221110...','...06532221110...','..0654332211110..','..0653322211110..','..0655443322110..','..0653322211110..','.065433222111110.','.065332221111110.','06543322211111110','06533222111111110','05433221111111110','.000000000000000.'],
    r:['.000..000..000.','065300652004210','065300652004210','065433543223210','065433322221110','.0654332221110.','..06543221110..','..06533221110..','..06532002110..','..06532002110..','..06532221110..','..06532221110..','..06532221110..','..06532211110..','..06532211110..','.0654322111110.','.0653322111110.','.0653222111110.','.0655433221110.','.0653322111110.','065433221111110','065332221111110','065322211111110','054322111111110','.0000000000000.']
  };

  const curSkyR=new Float32Array(11),curSkyG=new Float32Array(11),curSkyB=new Float32Array(11);
  const curCloudR=new Float32Array(6),curCloudG=new Float32Array(6),curCloudB=new Float32Array(6);

  function updateStagePalettes(u){
    const sc=clamp(u,0,1)*(SKY_STAGES.length-1),i0=Math.min(SKY_STAGES.length-2,sc|0),f=sc-i0;
    const A=SKY_STAGES[i0],B=SKY_STAGES[i0+1];
    for(let k=0;k<11;k++){
      curSkyR[k]=A[k][0]+(B[k][0]-A[k][0])*f;
      curSkyG[k]=A[k][1]+(B[k][1]-A[k][1])*f;
      curSkyB[k]=A[k][2]+(B[k][2]-A[k][2])*f;
    }
    const dc=[[108,98,82],[118,104,72],[98,96,64],[50,78,56],[15,44,58],[5,14,36]];
    for(let k=0;k<6;k++){
      const ci=CLD[k];
      curCloudR[k]=PR[ci]+dc[k][0]*u;
      curCloudG[k]=PG[ci]+dc[k][1]*u;
      curCloudB[k]=PB[ci]+dc[k][2]*u;
    }
  }

  function blindDitherPack(r,g,b,wx,wy,sunX,sunY,maxD,glareU,whiteOut){
    if(glareU<=.001&&whiteOut<=.001)return pack32(clamp(r|0,0,255),clamp(g|0,0,255),clamp(b|0,0,255));
    const lum=(.299*r+.587*g+.114*b)/255;
    const rad=clamp(1-Math.hypot(wx-sunX,wy-sunY)/Math.max(1,maxD)*.92,0,1);
    const stepF=clamp(glareU*(rad*.78+lum*.52)+whiteOut*1.18,0,1)*4,sLo=Math.min(3,stepF|0);
    const q=(stepF-sLo>bayerThr(wx,wy)?sLo+1:sLo)/4,warm=Math.sin(q*Math.PI)*.32;
    return pack32(
      Math.min(255,(r+(255-r)*q)|0),
      Math.min(255,(g+(252-warm*18-g)*q)|0),
      Math.min(255,(b+(242-warm*58-b)*q)|0)
    );
  }

  // Единая квантизация облака (0..5) для 100% совпадения покоя и проблеска без скачка.
  const cloudStep=(lv,x,y,rim)=>{
    const s=clamp(lv,0,1)*5;
    if(rim)return Math.round(s);
    const lo=Math.min(4,s|0);
    return s-lo>bayerThr(x,y)?lo+1:lo;
  };

  // Единый конструктор пиксельного кучевого облака из поля плотности (для фона и цифр).
  function buildCloud(w,h,f){
    const n=w*h,d=new Int16Array(n).fill(-1),pal=new Int16Array(n).fill(-1);
    const nx=new Float32Array(n),ny=new Float32Array(n),baseL=new Float32Array(n),rim=new Uint8Array(n);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const idx=y*w+x,v=f[idx];if(v<.27)continue;
      const top=y===0||f[idx-w]<.27,nt=y<2||f[idx-w*2]<.27;
      const bot=y===h-1||f[idx+w]<.27,nb=y>=h-2||f[idx+w*2]<.27;
      let l=(1-y/Math.max(1,h-1))*.82+(v-.48)*.34+(top?.28:nt?.14:0)-(bot?.18:0);
      if(bot||nb)l=Math.max(l,.58-(bot?0:.14));
      baseL[idx]=clamp(l,0,1);
      rim[idx]=top||bot?1:0;
      const gx=(x+1<w?f[idx+1]:0)-(x>0?f[idx-1]:0),gy=(y+1<h?f[idx+w]:0)-(y>0?f[idx-w]:0);
      const gl=Math.hypot(gx,gy)||1;
      nx[idx]=-gx/gl;ny[idx]=-gy/gl;
      d[idx]=pal[idx]=CLD[cloudStep(baseL[idx],x,y,rim[idx])];
    }
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const ctx=cv.getContext('2d'),im=ctx.createImageData(w,h),u32=new Uint32Array(im.data.buffer);
    const idleU32=new Uint32Array(n);
    for(let i=0;i<n;i++)idleU32[i]=d[i]<0?0:P32[d[i]];
    u32.set(idleU32);ctx.putImageData(im,0,0);
    return{w,h,d,pal,f,nx,ny,baseL,rim,cv,ctx,im,u32,idleU32,isIdle:true};
  }

  function fillPuffs(w,h,ps,trimSeed){
    const f=new Float32Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      let v=0;
      for(let i=0;i<ps.length;i++){
        const dx=(x-ps[i][0])/ps[i][2],dy=(y-ps[i][1])/ps[i][3],dist=dx*dx+dy*dy;
        if(dist<1.22)v=Math.max(v,1.22-dist);
      }
      if(trimSeed!==null&&y>h-2-Math.round(Math.sin(x*.17+trimSeed)*.85))v=0;
      f[y*w+x]=v;
    }
    return f;
  }

  function bakeCloud(seed,w,h){
    const ps=[],n=5+((h01(seed*17+3)*4)|0);
    for(let i=0;i<n;i++){
      const u=(i+.5)/n,a=Math.sin(u*Math.PI);
      ps.push([
        w*(.14+u*.72)+(h01(seed*31+i*7)-.5)*w*.09,
        h*.74-a*h*.28-(h01(seed*19+i*5)-.5)*h*.08,
        w*(.13+a*.15+h01(seed*43+i*11)*.05),
        h*(.26+a*.44+h01(seed*53+i*13)*.1)
      ]);
    }
    return buildCloud(w,h,fillPuffs(w,h,ps,seed));
  }

  // Компактная геометрия цифр 0–9: l=отрезок, a=дуга.
  const PI=Math.PI,DIGITS=[
    [['a',.50,.50,.31,.39,0,PI*2,20]],
    [['l',.28,.28,.54,.11,5],['l',.54,.11,.54,.89,10],['l',.30,.89,.78,.89,6]],
    [['a',.50,.29,.29,.18,PI*1.06,PI*2.12,12],['l',.76,.37,.22,.89,10],['l',.22,.89,.80,.89,7]],
    [['a',.48,.28,.29,.18,PI*1.12,PI*2.52,12],['a',.49,.69,.31,.20,PI*1.48,PI*2.88,13]],
    [['l',.62,.11,.18,.62,9],['l',.18,.62,.83,.62,8],['l',.63,.11,.63,.89,10]],
    [['l',.77,.11,.25,.11,6],['l',.25,.11,.23,.45,5],['a',.49,.67,.31,.22,PI*1.32,PI*2.86,14]],
    [['a',.53,.50,.33,.39,PI*1.70,PI*.84,12],['a',.51,.68,.30,.21,0,PI*2,15]],
    [['l',.20,.11,.80,.11,7],['l',.80,.11,.41,.89,11]],
    [['a',.50,.29,.26,.18,0,PI*2,14],['a',.50,.69,.31,.20,0,PI*2,15]],
    [['a',.49,.32,.30,.21,0,PI*2,15],['a',.47,.50,.33,.39,-PI*.16,PI*.68,12]]
  ];

  function bakeDigitCloud(ch,dw,dh,seed){
    const padX=Math.max(4,Math.round(dw*.22)),padY=Math.max(3,Math.round(dh*.15));
    const cw=dw+padX*2,chH=dh+padY*2,pts=[],spec=DIGITS[ch.charCodeAt(0)-48]||DIGITS[0];
    for(const s of spec){
      const n=s[s.length-1];
      for(let i=0;i<=n;i++){
        const k=i/n;
        if(s[0]==='l')pts.push([s[1]+(s[3]-s[1])*k,s[2]+(s[4]-s[2])*k]);
        else{const a=s[5]+(s[6]-s[5])*k;pts.push([s[1]+Math.cos(a)*s[3],s[2]+Math.sin(a)*s[4]])}
      }
    }
    const rx0=Math.max(1.85,dw*.148),ry0=Math.max(1.55,dh*.094),ps=[];
    for(let i=0;i<pts.length;i++){
      const [u,v]=pts[i];
      const b=(.88+.20*Math.abs(Math.sin(i*1.25+seed))+(h01(seed*37+i*13)-.5)*.10)*(1+(1-v)*.08);
      ps.push([
        padX+u*dw+(h01(seed*53+i*17)-.5)*rx0*.22,
        padY+v*dh+(h01(seed*71+i*19)-.5)*ry0*.18,
        rx0*b,ry0*b
      ]);
    }
    return buildCloud(cw,chH,fillPuffs(cw,chH,ps,null));
  }

  // Единое освещение для фоновых облаков и облачных цифр (покой, мягкий проблеск, рассвет).
  function shadeCloud(sp,wx,wy,sunX,sunY,maxD,dawnU,sunAlt,glareU,whiteOut,glint=0,gPos=.5){
    if(dawnU<=.001&&glint<=.001){
      if(!sp.isIdle){sp.u32.set(sp.idleU32);sp.pal.set(sp.d);sp.ctx.putImageData(sp.im,0,0);sp.isIdle=true}
      return;
    }
    sp.isIdle=false;
    const {w,h,d,pal,f,nx,ny,baseL,rim,u32}=sp,ox=Math.round(wx),oy=Math.round(wy);
    const invW=1/Math.max(1,w-1),invH=1/Math.max(1,h-1);
    if(dawnU<=.001){
      for(let y=0;y<h;y++){
        const o=y*w,yb=y*invH;
        for(let x=0;x<w;x++){
          const idx=o+x;
          if(d[idx]<0){u32[idx]=0;pal[idx]=-1;continue}
          const edge=clamp(1-(f[idx]-.27)/.45,0,1),dx=x*invW-gPos;
          const beam=.36+.64*Math.exp(-dx*dx*5.5);
          const lift=glint*beam*(.16+edge*.22+(1-yb)*.14);
          const ci=CLD[cloudStep(baseL[idx]+lift,x,y,rim[idx])];
          pal[idx]=ci;u32[idx]=P32[ci];
        }
      }
      sp.ctx.putImageData(sp.im,0,0);
      return;
    }
    const toSx=sunX-(wx+w*.5),toSy=sunY-(wy+h*.5),dist=Math.hypot(toSx,toSy)||1;
    const lx=toSx/dist,ly=toSy/dist,prox=clamp(1-dist/(maxD*.75),0,1);
    for(let y=0;y<h;y++){
      const o=y*w,yb=y*invH,py=oy+y;
      for(let x=0;x<w;x++){
        const idx=o+x;
        if(d[idx]<0){u32[idx]=0;pal[idx]=-1;continue}
        const px=ox+x,edge=clamp(1-(f[idx]-.27)/.40,0,1),ndl=nx[idx]*lx+ny[idx]*ly;
        const silver=edge*edge*(.30+prox*.70)*clamp(ndl*.55+.60,0,1)*dawnU;
        const dx=x*invW-gPos,gLift=glint*(.36+.64*Math.exp(-dx*dx*5.5))*(.18+edge*.20);
        const lv=baseL[idx]+yb*(1-sunAlt*.75)*dawnU*.38+clamp(ndl*.5+.35,0,1)*dawnU*.26+silver*.55+gLift;
        const ci=cloudStep(lv,px,py,0);
        let r=curCloudR[ci],g=curCloudG[ci],b=curCloudB[ci];
        const sv=clamp(Math.max((silver-.28)*1.5,gLift*.85),0,1);
        if(sv>0){r+=(255-r)*sv;g+=(248-g)*sv;b+=(224-b)*sv}
        pal[idx]=CLD[ci];
        u32[idx]=blindDitherPack(r,g,b,px,py,sunX,sunY,maxD,glareU,whiteOut);
      }
    }
    sp.ctx.putImageData(sp.im,0,0);
  }

  function bakeWisp(w){
    const h=2,d=new Int16Array(w*h).fill(-1);
    for(let dx=0;dx<w;dx++){
      const e=Math.sin((dx/w)*PI);
      if(e>.35)d[(((dx*3/w)|0)===1?0:1)*w+dx]=e>.72?C.C3:C.C1;
    }
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const ctx=cv.getContext('2d'),im=ctx.createImageData(w,h),u32=new Uint32Array(im.data.buffer),idleU32=new Uint32Array(w*h);
    for(let i=0;i<w*h;i++)idleU32[i]=d[i]<0?0:P32[d[i]];
    u32.set(idleU32);ctx.putImageData(im,0,0);
    return{w,h,d,pal:d,cv,ctx,im,u32,idleU32,isIdle:true};
  }

  function shadeWisp(sp,wx,wy,sunX,sunY,maxD,dawnU,glareU,whiteOut){
    if(dawnU<=.001){
      if(!sp.isIdle){sp.u32.set(sp.idleU32);sp.ctx.putImageData(sp.im,0,0);sp.isIdle=true}
      return;
    }
    sp.isIdle=false;
    const {w,h,d,u32}=sp,ox=Math.round(wx),oy=Math.round(wy);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const idx=y*w+x,ci=d[idx];
      if(ci<0){u32[idx]=0;continue}
      const k=ci===C.C3?4:2;
      u32[idx]=blindDitherPack(curCloudR[k],curCloudG[k],curCloudB[k],ox+x,oy+y,sunX,sunY,maxD,glareU,whiteOut);
    }
    sp.ctx.putImageData(sp.im,0,0);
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
      if(py===y0||py===y1||px===0||px===w-1||cut(px-1,py)||cut(px+1,py)||cut(px,py-1)||cut(px,py+1)){f(px,py,p.o);continue}
      const lu=dir>0?px/(w-1):1-px/(w-1);
      if(py===y0+1)f(px,py,p.rm[Math.min(3,(lu*3.6)|0)]);
      else if(py===y1-1)f(px,py,p.sh);
      else if((dir>0&&px===w-2)||(dir<0&&px===1))f(px,py,p.sd);
      else if((dir>0&&px===1)||(dir<0&&px===w-2))f(px,py,p.sh);
      else f(px,py,py>midY+(px>w>>1?0:1)?p.b1:p.b0);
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
      if(py===h-1)f(px,py,rim[Math.min(3,(px/(w-1)*3.6)|0)]);
      else if(py===0||px===0||px===w-1||cut(px-1,py)||cut(px+1,py)||cut(px,py-1)||cut(px,py+1))f(px,py,px===w-1&&py>1?(foc?'#996485':'#383052'):'#181426');
      else if(py===1||px===1)f(px,py,'#181426');
      else f(px,py,py>(h>>1)?(foc?'#26203b':'#221d38'):'#1c1830');
    }
  }

  function paintMark(cv,w){
    if(!cv)return;
    const h=3,cx=w>>1;
    if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
    const x=cv.getContext('2d');if(!x)return;
    x.clearRect(0,0,w,h);
    const f=(px,py,c)=>{if(px>=0&&px<w&&py>=0&&py<h){x.fillStyle=c;x.fillRect(px,py,1,1)}};
    f(cx,0,'#d9ad9c');f(cx,2,'#734f7d');f(cx-1,1,'#f5cfa8');f(cx,1,'#faf0d4');f(cx+1,1,'#d9ad9c');
    for(let d=3;d<=cx-1;d++){
      if(d===cx-2)continue;
      const u=d/Math.max(1,cx-1),col=u<.35?'#d9ad9c':u<.65?'#a38da3':u<.85?'#75668c':'#52476e';
      f(cx-d,1,col);f(cx+d,1,col);
    }
  }

  const st={
    mounted:false,api:null,ov:null,cv:null,bl:null,br:null,inp:null,
    anim:null,onR:null,onMove:null,onLeave:null,onClick:null,t:0,ui:null,ux:0,uy:0,ow:21,
    cloudCode:'',cloudPulse:-1,cloudBox:null,syncCloud:null,hiding:false,startSunrise:null
  };

  function syncUi(){
    const u=st.ui;if(!u||!st.ux||!st.uy)return;
    paintSlab(u.c.cv,'c',u.c.p?2:u.c.h?1:0,st.ux,st.uy,1);
    paintSlab(u.j.cv,'j',u.j.p?2:u.j.h?1:0,st.ux,st.uy,-1);
    paintRecess(u.s.cv,u.s.f,st.ux,st.uy);
    paintMark(u.o,st.ow);
  }

  const copyCode=s=>{try{s&&navigator.clipboard?.writeText?.(s).catch(()=>{})}catch(_){}};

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
    if(st.cv&&st.onMove){st.cv.removeEventListener('pointermove',st.onMove);st.onMove=null}
    if(st.cv&&st.onLeave){st.cv.removeEventListener('pointerleave',st.onLeave);st.onLeave=null}
    if(st.cv&&st.onClick){st.cv.removeEventListener('click',st.onClick);st.onClick=null}
    if(st.cv)st.cv.style.cursor='';
    st.syncCloud=null;st.startSunrise=null;
  }

  function finishHide(){
    st.hiding=false;
    if(st.ov){st.ov.classList.remove('sun-rising');st.ov.style.opacity='';st.ov.classList.add('hidden')}
    st.cloudCode='';st.cloudBox=null;
    stopBg();
  }

  // Цвет пикселя диска луны (единая геометрия кратеров для покоя и рассвета).
  const moonDisk=(dx,dy,mr)=>{
    const rl=(dx*.62-dy*.58)/mr;
    const cr=Math.hypot(dx-mr*.25,dy+mr*.16)<mr*.25||Math.hypot(dx+mr*.28,dy-mr*.2)<mr*.19
      ||Math.hypot(dx-mr*.06,dy+mr*.44)<mr*.14||Math.hypot(dx+mr*.08,dy-mr*.45)<mr*.12;
    return cr?(rl>-.2?C.MS:C.S8):rl>-.12?C.S10:rl>-.52?C.S9:C.S8;
  };

  function startBg(){
    const cv=st.cv;if(!cv)return;
    stopBg();
    const ctx=cv.getContext('2d',{alpha:false});if(!ctx)return;
    const skyCv=document.createElement('canvas'),skyCtx=skyCv.getContext('2d',{alpha:false});
    const frontCv=document.createElement('canvas'),frontCtx=frontCv.getContext('2d');
    if(!skyCtx||!frontCtx)return;

    const clouds=[[11,62,16,.07,.13,.58],[23,74,18,.54,.10,.48],[37,50,13,.84,.21,.78],[53,80,19,.24,.27,.92],[71,66,17,.70,.30,.84],[89,48,12,.01,.34,1.04]].map(([s,w,h,x,y,sp],i)=>({s:bakeCloud(s,w,h),x,y,sp,ph:i*1.37}));
    const wisps=Array.from({length:7},(_,i)=>{const w=18+((h01(i*53+11)*26)|0);return{u:h01(i*29+7),v:.08+h01(i*41+3)*.22,w,sp:.26+h01(i*61+5)*.30,s:bakeWisp(w),ph:i*1.9}});
    const stars=Array.from({length:84},(_,i)=>({u:h01(i*19+5),v:h01(i*31+11)*.44,ph:h01(i*47+3)*6.283,sp:.8+h01(i*59+7)*1.4,cr:i%8===0}));
    const motes=Array.from({length:34},(_,i)=>({u:h01(i*23+13),v:.50+h01(i*41+19)*.46,ph:h01(i*67+29)*6.283,dx:(h01(i*73+1)-.5)*4.2,ry:1.6+h01(i*83+5)*3.0,g:i%3!==0}));
    const birds=Array.from({length:6},(_,i)=>({x:.10+i*.032,y:.33+(i%3)*.024+Math.sin(i*1.9)*.012,ph:i*1.25}));
    const embers=[],smokes=[],cloudDigits=[];
    const RAY_BINS=256,rayVis=new Float32Array(RAY_BINS),rayTmp=new Float32Array(RAY_BINS);

    let meteor=null,P=4,W=0,H=0,HZ=0,DW=0,DH=0;
    let buf=null,frontBuf=null,lakeDetBuf=null,sky=null,vista=null,vistaKind=null,fg=null;
    let reflR=null,reflG=null,reflB=null,skyImg=null,skyP32=null,frontImg=null,frontP32=null;
    let wf=null,wins=[],vFlags=[],chims=[],braz=null,rocks=[],fgFlags=[],reeds=[],lans=[],bGeo=null;
    let activeCloudCode='',cloudGen=0,sunStart=-1;

    const px=(b,x,y,c)=>{if(x>=0&&x<W&&y>=0&&y<H)b[y*W+x]=c};
    const px2=(x,y,c)=>{if(x>=0&&x<W&&y>=0&&y<H){const i=y*W+x;buf[i]=c;frontBuf[i]=c}};

    const stampCloudToRefl=(sp,cx,cy,useRgb,alpha)=>{
      const {w:sw,h:sh,pal,u32}=sp;
      for(let gy=0;gy<sh;gy++){
        const py=cy+gy;if(py<0||py>=HZ)continue;
        const o=py*W,so=gy*sw;
        for(let gx=0;gx<sw;gx++){
          const q=cx+gx;if(q<0||q>=W)continue;
          if(!useRgb){const ci=pal[so+gx];if(ci>=0)buf[o+q]=ci}
          else{
            const p=u32[so+gx],pa=LE?(p>>>24):(p&255);if(pa<128)continue;
            const cr=LE?(p&255):(p>>>24),cg=LE?((p>>>8)&255):((p>>>16)&255),cb=LE?((p>>>16)&255):((p>>>8)&255),di=o+q;
            if(alpha>=.98){reflR[di]=cr;reflG[di]=cg;reflB[di]=cb}
            else{reflR[di]+=((cr-reflR[di])*alpha)|0;reflG[di]+=((cg-reflG[di])*alpha)|0;reflB[di]+=((cb-reflB[di])*alpha)|0}
          }
        }
      }
    };

    const spr=(b,g,pal,l,t)=>{
      for(let y=0;y<g.length;y++){
        const py=t+y;if(py<0||py>=H)continue;
        const r=g[y],o=py*W;
        for(let x=0;x<r.length;x++){const c=r[x];if(c!=='.'){const q=l+x;if(q>=0&&q<W)b[o+q]=pal[c.charCodeAt(0)-48]}}
      }
    };

    const pine=(b,kb,cx,by,h,d,m,r,ld,sd,kb0,kb1)=>{
      const tiers=Math.max(3,(h/5)|0);
      for(let y=0;y<h;y++){
        const py=by-h+y;if(py<0||py>=H)continue;
        const p=y/Math.max(1,h-1),tr=((y*tiers)/Math.max(1,h))%1;
        const hw=Math.max(0,Math.round((Math.sin(p*2.45)*2.9+tr*1.15)*(h/17)+(h01(y*13+sd)-.5)*.6));
        for(let dx=-hw;dx<=hw;dx++){
          const q=cx+dx;if(q<0||q>=W)continue;
          const isRim=((ld>0&&dx===hw)||(ld<0&&dx===-hw))&&y<h*.84;
          b[py*W+q]=isRim?r:((tr<.34&&dx*ld>=0)||y<3?m:d);
          if(kb)kb[py*W+q]=isRim?kb1:kb0;
        }
      }
    };

    const drawFlag=(x,y,len,h,dir,t,sd,c0,c1,trim)=>{
      for(let i=0;i<=h+2;i++)px2(x,y+i,C.ST2);
      for(let dx=1;dx<=len;dx++){
        const wy=Math.round(Math.sin(t*4.4-dx*.75+sd)*(dx>len*.45?.9:.45)),fh=dx>len-2?Math.max(1,h-1):h;
        for(let dy=0;dy<fh;dy++)px2(x+dx*dir,y+dy+wy,dy===0?trim:Math.sin(t*4.4-dx*.75+sd+.8)>0?c1:c0);
      }
    };

    function cloudLayout(len){
      const maxSpan=W*(W<180?.82:.64),gap=Math.max(2,Math.round(W*.011));
      const dwByW=Math.floor((maxSpan-gap*Math.max(0,len-1))/Math.max(1,len));
      const dh=clamp(Math.min(Math.floor(HZ*.35),Math.round(dwByW*1.32)),18,34);
      const dw=clamp(Math.min(dwByW,Math.round(dh*.75)),13,25);
      const padX=Math.max(4,Math.round(dw*.22)),padY=Math.max(3,Math.round(dh*.15));
      const cw=dw+padX*2,ch=dh+padY*2,step=dw+gap+Math.round(padX*.5);
      const totalW=step*Math.max(0,len-1)+cw,x0=Math.round((W-totalW)*.5);
      const targetY=clamp(Math.round(HZ*.82-ch),6,Math.max(6,HZ-ch-8));
      return{dw,dh,cw,ch,step,x0,targetY,startY:HZ+4,totalW};
    }

    function setCloudDigits(code,instant){
      const clean=code?String(code).replace(/\D+/g,'').slice(0,6):'';
      if(instant){
        cloudDigits.length=0;activeCloudCode=clean;st.cloudBox=null;
        if(!clean)return;
      }else{
        if(clean&&clean===activeCloudCode&&cloudDigits.some(d=>d.fadeAt<0)){st.cloudPulse=st.t;return}
        for(const d of cloudDigits)if(d.fadeAt<0)d.fadeAt=st.t;
        activeCloudCode=clean;
        if(!clean){st.cloudBox=null;return}
      }
      if(!W||!H)return;
      cloudGen++;
      const lay=cloudLayout(clean.length);
      for(let i=0;i<clean.length;i++){
        const ch=clean[i],seed=cloudGen*131+i*47+ch.charCodeAt(0)*17;
        cloudDigits.push({
          ch,seed,i,len:clean.length,sp:bakeDigitCloud(ch,lay.dw,lay.dh,seed),
          x:lay.x0+i*lay.step,targetY:lay.targetY,startY:lay.startY,
          born:st.t,delay:i*.09,dur:2.1,fadeAt:-1
        });
      }
      st.cloudBox={x0:lay.x0-4,y0:lay.targetY-4,x1:lay.x0+lay.totalW+4,y1:lay.targetY+lay.ch+4};
    }

    function rebakeCloudDigits(){
      if(!cloudDigits.length){if(st.cloudCode)setCloudDigits(st.cloudCode,false);return}
      const cache=new Map();let activeLay=null;
      for(const d of cloudDigits){
        let lay=cache.get(d.len);if(!lay){lay=cloudLayout(d.len);cache.set(d.len,lay)}
        d.sp=bakeDigitCloud(d.ch,lay.dw,lay.dh,d.seed);
        d.x=lay.x0+d.i*lay.step;d.targetY=lay.targetY;d.startY=lay.startY;
        if(d.fadeAt<0)activeLay=lay;
      }
      st.cloudBox=activeLay?{x0:activeLay.x0-4,y0:activeLay.targetY-4,x1:activeLay.x0+activeLay.totalW+4,y1:activeLay.targetY+activeLay.ch+4}:null;
    }

    function computeRayTransmit(sunX,sunY){
      for(let b=0;b<RAY_BINS;b++){
        const ang=-PI+(b/RAY_BINS)*PI*2,dx=Math.cos(ang)*2.4,dy=Math.sin(ang)*2.4;
        let open=0,total=0;
        for(let s=2;s<=28;s++){
          const rx=Math.round(sunX+dx*s),ry=Math.round(sunY+dy*s);
          if(rx<0||rx>=W||ry<0)break;
          total++;if(ry<HZ&&vista[ry*W+rx]<0)open++;
        }
        rayVis[b]=total>0?open/total:1;
      }
      for(let p=0;p<2;p++){
        rayTmp.set(rayVis);
        for(let b=0;b<RAY_BINS;b++)rayVis[b]=rayTmp[(b-1+RAY_BINS)%RAY_BINS]*.25+rayTmp[b]*.5+rayTmp[(b+1)%RAY_BINS]*.25;
      }
    }

    function drawLiveMoonIdle(target){
      const mx=(W*(W<180?.78:.74))|0,my=(HZ*.32)|0,mr=clamp((Math.min(W,H)*.07)|0,7,15),hr=Math.round(mr*2.35);
      for(let dy=-hr;dy<=hr;dy++){
        const py=my+dy;if(py<0||py>=HZ)continue;
        for(let dx=-hr;dx<=hr;dx++){
          const q=mx+dx;if(q<0||q>=W)continue;
          const d=Math.hypot(dx,dy);
          if(d<=mr)target[py*W+q]=moonDisk(dx,dy,mr);
          else if(d<=hr){
            const fl=1-(d-mr)/(hr-mr);
            if(fl*.66>bayerThr(q,py)){const cur=target[py*W+q];if(cur<C.S8)target[py*W+q]=Math.min(C.S8,cur+(fl>.55?2:1))}
          }
        }
      }
    }

    function renderSunriseSky(t,sunX,sunY,sunR,sunAlt,dawnU,domeShift,glareU,whiteOut){
      updateStagePalettes(dawnU);
      computeRayTransmit(sunX,sunY);
      const maxD=Math.hypot(W*.65,H*.7),archLift=dawnU*.34,sunFlatY=1/(.93+.07*sunAlt),sunVis=smoothstep(.04,.28,dawnU);

      for(let y=0;y<HZ;y++){
        const vy=y/Math.max(1,HZ-1),vyM=clamp(vy+archLift*(1-vy),0,1),bv=Math.pow(vyM,1.45-dawnU*.35),o=y*W,dy=y-sunY;
        for(let x=0;x<W;x++){
          const idx=o+x,cx=(x/Math.max(1,W-1))*2-1,dx=x-sunX,d=Math.hypot(dx,dy),dRefr=Math.hypot(dx,dy*sunFlatY);
          const sg=Math.max(0,1-Math.abs(cx)*.88)*Math.pow(vyM,2.35-dawnU*.6)*(.26+dawnU*.18);
          const ray0=Math.pow(Math.max(0,Math.sin(Math.atan2(HZ-y,x-W*.5)*9+1.1)),4)*Math.pow(vy,1.6)*Math.max(0,1-Math.abs(cx)*1.15)*.085*(1-dawnU*.7);
          const skyVal=clamp(bv*.88+sg+ray0+Math.exp(-d/(sunR*(2.2+dawnU*3.8)))*dawnU*.42,0,1);
          const thr=bayerThr(x,y),skS=skyVal*10,skLo=Math.min(9,skS|0),skI=skS-skLo>thr?skLo+1:skLo;
          let r=curSkyR[skI],g=curSkyG[skI],b=curSkyB[skI],solarInt=Math.exp(-d/(sunR*(1.65+dawnU*1.5)))*smoothstep(.08,.55,dawnU)*.88;

          if(d>sunR*.78){
            const ang=Math.atan2(dy,dx),bf=(((ang+PI)/(PI*2))*RAY_BINS)%RAY_BINS,bn=bf<0?bf+RAY_BINS:bf,b0=bn|0;
            const vis=rayVis[b0]+(rayVis[(b0+1)%RAY_BINS]-rayVis[b0])*(bn-b0);
            solarInt+=vis*smoothstep(sunR*.78,sunR*1.45,d)*(.58+.42*Math.sin(ang*18+t*.22))*Math.exp(-d/(maxD*(.55+dawnU*.45)))*smoothstep(.12,.68,dawnU)*.52;
          }
          if(dRefr<=sunR*1.12){
            solarInt=Math.max(solarInt,(1-smoothstep(sunR*.82,sunR*1.10,dRefr))*(.72+(1-smoothstep(0,sunR*.85,dRefr))*.48)*sunVis*1.35);
          }
          if(solarInt>.03){
            const sC=clamp(solarInt,0,1.25),rp=clamp(sC/1.15,0,1)*6,rLo=Math.min(5,rp|0);
            const sr=SOLAR_RAMP[rp-rLo>thr?rLo+1:rLo],bl=clamp(sC*1.12,0,1)*4,bLo=Math.min(3,bl|0),qM=(bl-bLo>thr?bLo+1:bLo)/4;
            if(qM>0){r+=(sr[0]-r)*qM;g+=(sr[1]-g)*qM;b+=(sr[2]-b)*qM}
          }
          reflR[idx]=r>255?255:r|0;reflG[idx]=g>255?255:g|0;reflB[idx]=b>255?255:b|0;
        }
      }

      const mr=clamp((Math.min(W,H)*.07)|0,7,15),hr=Math.round(mr*2.35);
      const shiftY=domeShift*(HZ*.65+hr);

      for(const s of stars){
        const tw=.5+.5*Math.sin(t*s.sp+s.ph);if(tw<.34)continue;
        const sx=(s.u*W)|0,sy=Math.floor(s.v*HZ-shiftY);
        if(sy<0||sy>=HZ)continue;
        const idx=sy*W+sx,ci=tw>.78?C.S10:tw>.55?C.S9:C.SS;
        reflR[idx]=PR[ci];reflG[idx]=PG[ci];reflB[idx]=PB[ci];
        if(s.cr&&tw>.78){
          for(const ni of [sx>0?idx-1:-1,sx+1<W?idx+1:-1,sy>0?idx-W:-1,sy+1<HZ?idx+W:-1]){
            if(ni>=0){reflR[ni]=PR[C.SS];reflG[ni]=PG[C.SS];reflB[ni]=PB[C.SS]}
          }
        }
      }

      const mx=(W*(W<180?.78:.74))|0,my=Math.round((HZ*.32|0)-shiftY);
      if(my+hr>=0){
        for(let dy=-hr;dy<=hr;dy++){
          const py=my+dy;if(py<0||py>=HZ)continue;
          for(let dx=-hr;dx<=hr;dx++){
            const q=mx+dx;if(q<0||q>=W)continue;
            const d=Math.hypot(dx,dy),idx=py*W+q;
            if(d<=mr){
              const ci=moonDisk(dx,dy,mr);
              reflR[idx]=PR[ci];reflG[idx]=PG[ci];reflB[idx]=PB[ci];
            }else if(d<=hr&&(1-(d-mr)/(hr-mr))*.66>bayerThr(q,py)){
              reflR[idx]=Math.min(255,reflR[idx]+24);reflG[idx]=Math.min(255,reflG[idx]+20);reflB[idx]=Math.min(255,reflB[idx]+14);
            }
          }
        }
      }

      for(let y=0;y<HZ;y++){
        const o=y*W;
        for(let x=0;x<W;x++){const idx=o+x;skyP32[idx]=blindDitherPack(reflR[idx],reflG[idx],reflB[idx],x,y,sunX,sunY,maxD,glareU,whiteOut)}
      }
    }

    function drawClouds(t,sunX,sunY,maxD,dawnU,sunAlt,glareU,whiteOut){
      const useRgb=dawnU>.001;
      for(const wp of wisps){
        const span=W+wp.w+16,fx=((wp.u*W+t*wp.sp)%span+span)%span-wp.w-8,fy=wp.v*HZ+Math.sin(t*.26+wp.ph)*.25;
        shadeWisp(wp.s,fx,fy,sunX,sunY,maxD,dawnU,glareU,whiteOut);
        stampCloudToRefl(wp.s,Math.round(fx),Math.round(fy),useRgb,1);
        ctx.drawImage(wp.s.cv,Math.round(fx*P),Math.round(fy*P),wp.w*P,wp.s.h*P);
      }
      for(const cl of clouds){
        const sp=cl.s,span=W+sp.w+24,fx=((cl.x*W+t*cl.sp)%span+span)%span-sp.w-12,fy=cl.y*HZ+Math.sin(t*.22+cl.ph)*.45;
        shadeCloud(sp,fx,fy,sunX,sunY,maxD,dawnU,sunAlt,glareU,whiteOut);
        stampCloudToRefl(sp,Math.round(fx),Math.round(fy),useRgb,1);
        ctx.drawImage(sp.cv,Math.round(fx*P),Math.round(fy*P),sp.w*P,sp.h*P);
      }
      if(!cloudDigits.length)return;
      const windX=Math.sin(t*.19)*2.4,windY=Math.sin(t*.24)*.62;
      for(let i=cloudDigits.length-1;i>=0;i--){
        const d=cloudDigits[i],el=t-d.born-d.delay;if(el<0)continue;
        const u=Math.min(1,el/d.dur),ease=1-Math.pow(1-u,3.4),settle=smoothstep(.18,.95,u);
        let alpha=smoothstep(0,.26,u),lift=0;
        if(d.fadeAt>=0){
          const fu=(t-d.fadeAt)/.8;if(fu>=1){cloudDigits.splice(i,1);continue}
          alpha*=1-smoothstep(0,1,fu);lift-=fu*fu*12;
        }
        const fx=d.x+windX*settle+Math.cos(t*.28-d.i*.34)*.28*settle;
        const fy=d.startY+(d.targetY-d.startY)*ease+windY*settle+Math.sin(t*.34-d.i*.38)*.34*settle+lift;
        let glint=0,gPos=.5;
        if(st.cloudPulse>=0&&d.fadeAt<0){
          const pe=t-st.cloudPulse-d.i*.055,dur=.58;
          if(pe>0&&pe<dur){const pu=pe/dur;glint=Math.sin(pu*PI);gPos=pu*1.4-.2}
        }
        const sp=d.sp;
        shadeCloud(sp,fx,fy,sunX,sunY,maxD,dawnU,sunAlt,glareU,whiteOut,glint,gPos);
        if(alpha>.2)stampCloudToRefl(sp,Math.round(fx),Math.round(fy),useRgb,alpha);
        ctx.save();ctx.globalAlpha=alpha;
        ctx.drawImage(sp.cv,Math.round(fx*P),Math.round(fy*P),sp.w*P,sp.h*P);
        ctx.restore();
      }
    }

    st.syncCloud=setCloudDigits;
    st.startSunrise=()=>{if(sunStart<0)sunStart=st.t};

    const hitCloud=e=>{
      if(!st.cloudBox||!st.cloudCode||!W||!H)return false;
      const r=cv.getBoundingClientRect();if(!r.width||!r.height)return false;
      const gx=(e.clientX-r.left)*(W/r.width),gy=(e.clientY-r.top)*(H/r.height),b=st.cloudBox;
      return gx>=b.x0&&gx<=b.x1&&gy>=b.y0&&gy<=b.y1;
    };
    st.onMove=e=>{cv.style.cursor=hitCloud(e)?'pointer':''};
    st.onLeave=()=>{cv.style.cursor=''};
    st.onClick=e=>{if(hitCloud(e)){copyCode(st.cloudCode);st.cloudPulse=st.t}};
    cv.addEventListener('pointermove',st.onMove);
    cv.addEventListener('pointerleave',st.onLeave);
    cv.addEventListener('click',st.onClick);

    function bakeSky(){
      sky=new Uint8Array(W*H);
      for(let y=0;y<HZ;y++){
        const vy=y/Math.max(1,HZ-1),bv=Math.pow(vy,1.45),o=y*W;
        for(let x=0;x<W;x++){
          const cx=(x/Math.max(1,W-1))*2-1;
          const sg=Math.max(0,1-Math.abs(cx)*.88)*Math.pow(vy,2.35)*.26;
          const ray=Math.pow(Math.max(0,Math.sin(Math.atan2(HZ-y,x-W*.5)*9+1.1)),4)*Math.pow(vy,1.6)*Math.max(0,1-Math.abs(cx)*1.15)*.085;
          sky[o+x]=dither(SKY,clamp(bv*.88+sg+ray,0,1),x,y);
        }
      }
    }

    function bakeVista(){
      vista=new Int16Array(W*H).fill(-1);vistaKind=new Uint8Array(W*H);
      wins=[];vFlags=[];chims=[];rocks=[];wf=null;braz=null;
      const midTop=new Int16Array(W);
      const pv=(x,y,c,k)=>{if(x>=0&&x<W&&y>=0&&y<H){const i=y*W+x;vista[i]=c;vistaKind[i]=k}};

      for(let x=0;x<W;x++){
        const nx=x/Math.max(1,W-1),cd=Math.abs(nx*2-1);
        const h1=Math.sin(x*.019+.6)*12+Math.sin(x*.047-1.3)*6.5+Math.cos(x*.095+2.1)*2.5+Math.cos(x*.011)*8;
        const top=Math.max(8,HZ-Math.max(4,Math.round(11+h1*.56+cd*17)));
        for(let y=top;y<HZ;y++){
          const dp=(y-top)/Math.max(1,HZ-top),isRim=y===top||(y===top+1&&((x+y)&1)===0);
          let c=isRim?C.MFR:dp<.25&&Math.sin(x*.06+y*.08)>.25?C.MF0:C.MF1;
          if(dp>.64&&(dp-.64)*2.4>bayerThr(x,y))c=Math.abs(nx-.5)<.32?C.S7:C.MF0;
          pv(x,y,c,isRim?2:1);
        }
      }

      for(let x=0;x<W;x++){
        const nx=x/Math.max(1,W-1),sl=Math.pow(Math.abs(nx*2-1),1.32);
        const h2=Math.sin(x*.034+2.2)*6+Math.cos(x*.079-.5)*3.2+Math.sin(x*.16)*1.1;
        const top=Math.max(12,HZ-Math.max(2,Math.round(3+sl*21+h2*(.38+sl*.64))));
        midTop[x]=top;
        for(let y=top;y<HZ;y++){
          const dy=y-top,strata=(dy+(Math.sin(x*.09)*2)|0)%5===0,lit=(nx<.5&&(x%5)<2)||(nx>=.5&&(x%5)>2);
          pv(x,y,y>=HZ-2?C.SH0:dy===0?C.MMR:(dy<3&&lit)||(strata&&dy<12)?C.MM1:C.MM0,dy===0?4:3);
        }
      }

      for(let x=4;x<W-4;x+=5){
        const nx=x/Math.max(1,W-1),dist=Math.abs(nx-.5);if(dist<.16)continue;
        pine(vista,vistaKind,x,Math.min(HZ,midTop[x]+2+((h01(x*23+9)*4)|0)),Math.max(5,Math.round((5+dist*11)*(.7+h01(x*17+3)*.6))),C.SH0,C.MM0,C.MMR,nx<.5?1:-1,x,3,4);
      }

      if(W>=160){
        const wx=(W*.31)|0,wt=Math.min(HZ-7,midTop[wx]+2),ww=W>=260?4:3;
        if(HZ-wt>=6){wf={x:wx,top:wt,bot:HZ,w:ww};for(let y=wt-1;y<HZ;y++){pv(wx-1,y,C.SH0,3);pv(wx+ww,y,C.MM1,4)}}
      }

      if(W>=140){
        const cx=(W*.14)|0,cb=Math.min(HZ-5,midTop[clamp(cx,0,W-1)]+1);
        const keep=(kx,kw,kh,sp,win,fl)=>{
          const top=cb-kh;
          for(let y=top;y<HZ;y++)for(let dx=0;dx<kw;dx++)pv(kx+dx,y,dx===kw-1?C.MMR:dx>=kw-2?C.MM1:(y-top)%5===0&&dx>0?C.SH0:C.MM0,dx===kw-1?4:3);
          if(sp){
            const m=kx+(kw>>1);
            for(let s=0;s<sp;s++){
              const rw=Math.max(0,(kw*.52*(1-s/sp))|0),py=top-1-s;if(py<2)break;
              for(let dx=-rw;dx<=rw;dx++)pv(m+dx,py,dx===rw?C.MMR:dx===rw-1?C.MM1:C.MM0,dx===rw?4:3);
            }
            if(fl)vFlags.push({x:m,y:top-sp-4,len:4,h:2,dir:1,sd:m});
            else{pv(m,top-sp-2,C.S8,4);pv(m,top-sp-1,C.MMR,4)}
          }else for(let dx=0;dx<kw;dx+=2)pv(kx+dx,top-1,dx>=kw-2?C.MMR:C.MM1,dx>=kw-2?4:3);
          if(win)for(let wy=top+3;wy<cb-2;wy+=4)wins.push({x:kx+(kw>>1),y:wy});
        };
        for(let a=0;a<3;a++){
          const ax=cx+23+a*7,ay=cb-6+a;
          for(let dx=0;dx<7;dx++){pv(ax+dx,ay,C.MMR,4);pv(ax+dx,ay+1,C.MM1,3)}
          for(let y=ay+2;y<HZ;y++){pv(ax,y,C.MM1,3);pv(ax+1,y,C.MM0,3)}
          pv(ax+2,ay+2,C.MM0,3);pv(ax+5,ay+2,C.MM0,3);
        }
        keep(cx-19,7,14,0,1,0);keep(cx-12,11,19,7,1,1);keep(cx-1,11,26,11,1,1);keep(cx+10,9,17,6,1,0);keep(cx+19,6,11,0,0,0);
        chims.push({x:cx-16,y:cb-15});
      }

      if(W>=150){
        const tx=(W*.85)|0,tb=Math.min(HZ-5,midTop[clamp(tx,0,W-1)]+1),th=22;
        for(let y=tb-th;y<HZ;y++)for(let dx=0;dx<8;dx++){
          const cr=(y===tb-th+4&&dx===6)||(y===tb-th+9&&dx===5);
          pv(tx+dx,y,cr?C.SH0:dx===0?C.MMR:dx<=2?C.MM1:C.MM0,dx===0?4:3);
        }
        for(let y=tb-8;y<HZ;y++){pv(tx-1,y,C.MMR,4);pv(tx-2,y,C.MM1,3)}
        pv(tx,tb-th-1,C.MMR,4);pv(tx+3,tb-th-1,C.MM1,3);pv(tx+7,tb-th-1,C.MM0,3);
        pv(tx+2,tb-th-1,C.ST1,3);pv(tx+4,tb-th-1,C.ST1,3);
        wins.push({x:tx+3,y:tb-th+6},{x:tx+3,y:tb-th+12});
        braz={x:tx+3,y:tb-th-2};
        for(let a=0;a<4;a++){
          const ax=tx-9-a*8,ay=tb-8+a;
          for(let dx=0;dx<8;dx++){if(a===3&&dx<3)continue;pv(ax+dx,ay,dx<3?C.MMR:C.MM1,dx<3?4:3);pv(ax+dx,ay+1,C.MM0,3)}
          for(let y=ay+2;y<HZ;y++){pv(ax,y,C.MM1,3);pv(ax+1,y,C.MM0,3)}
          pv(ax+2,ay+2,C.MM0,3);pv(ax+6,ay+2,C.MM0,3);
          if((a&1)===0)for(let v=0;v<3;v++)pv(ax+4,ay+2+v,v===0?C.MO1:C.MO0,3);
        }
      }

      [.18,.24,.77,.83].forEach((p,i)=>rocks.push({x:(W*p)|0,y:HZ+4+((h01(i*37+5)*10)|0),w:3+((h01(i*19+2)*4)|0),h:2+((h01(i*29+1)*2)|0)}));
    }

    function animVista(t){
      for(const w of wins){const fl=Math.sin(t*2.4+w.x*.7+w.y*1.1);if(fl>-.72){px2(w.x,w.y,fl>.45?C.S10:C.S9);px2(w.x,w.y+1,C.S8)}}
      for(const f of vFlags)drawFlag(f.x,f.y,f.len,f.h,f.dir,t,f.sd,C.BN0,C.BN1,C.S9);
      if(wf){
        const {x,top,bot,w}=wf;
        for(let y=top;y<bot;y++){
          const ph=(y-top)-t*10;
          for(let dx=0;dx<w;dx++){
            const band=Math.sin(ph*.85+dx*1.7),edge=dx===0||dx===w-1;
            px2(x+dx,y,y<=top+1?C.FM1:edge?(band>.2?C.WF1:C.WF0):(band>.35?C.FM0:band>-.25?C.WF1:C.WF0));
          }
        }
        for(let dx=-2;dx<=w+1;dx++){
          const sp=Math.sin(t*6+dx*2.1);
          if(sp>-.2)px2(x+dx,bot-1,sp>.5?C.FM1:C.FM0);
          if(dx>=0&&dx<w&&sp>.15)px2(x+dx,bot-2,C.FM1);
        }
      }
      if(braz){
        const hi=Math.sin(t*5.2)>0,sw=Math.round(Math.sin(t*7.1)*.6);
        px2(braz.x,braz.y,hi?C.F3:C.F2);px2(braz.x-1,braz.y,C.F1);px2(braz.x+1,braz.y,C.F1);
        px2(braz.x+sw,braz.y-1,hi?C.F2:C.F1);px2(braz.x+sw,braz.y-2,C.F0);
        if(smokes.length<14&&Math.random()<.05)smokes.push({x:braz.x,y:braz.y-3,vx:.08+Math.random()*.06,vy:-(.09+Math.random()*.06),l:34+((Math.random()*18)|0)});
      }
      for(const ch of chims)if(smokes.length<14&&Math.random()<.028)smokes.push({x:ch.x,y:ch.y,vx:.07+Math.random()*.05,vy:-(.07+Math.random()*.05),l:36+((Math.random()*20)|0)});
      for(let i=smokes.length-1;i>=0;i--){
        const s=smokes[i];s.x+=s.vx+Math.sin(t*1.8+i)*.03;s.y+=s.vy;
        if(--s.l<=0){smokes.splice(i,1);continue}
        if(s.l>8||(s.l&1)===0)px2(Math.round(s.x),Math.round(s.y),s.l>24?C.SM0:C.S3);
      }
      const fs=(t*3.5)%(W+40);
      for(const b of birds){
        const bx=Math.floor((b.x*W+fs)%(W+30))-15,by=Math.floor(b.y*HZ+Math.sin(t*1.4+b.ph)*1.5);
        if(by>4&&by<HZ-12){const u=Math.sin(t*5.4+b.ph)>0?-1:1;px2(bx,by,C.BC);px2(bx-1,by+u,C.BC);px2(bx+1,by+u,C.BC)}
      }
    }

    function drawLakeDetails(t,tb){
      const lh=H-HZ;
      if(wf)for(let dy=0;dy<3;dy++)for(let dx=-2;dx<=wf.w+1;dx++)if(Math.sin(t*5.5+dx*2+dy)>-.1)px(tb,wf.x+dx,HZ+dy,dy===0?C.FM1:C.FM0);
      for(let i=0;i<rocks.length;i++){
        const rk=rocks[i];if(rk.y>=H-24)continue;
        for(let ry=0;ry<rk.h;ry++)for(let rx=-rk.w+ry;rx<=rk.w-ry;rx++)px(tb,rk.x+rx,rk.y-ry,ry===rk.h-1?C.MMR:rx<0?C.MM1:C.SH0);
        const rp=Math.round(Math.sin(t*2.2+i*1.7));
        for(let rx=-rk.w-1;rx<=rk.w+1;rx++)px(tb,rk.x+rx,rk.y+1,Math.abs(rx)===rk.w+1?C.W5:C.FM0);
        px(tb,rk.x-rk.w-2-rp,rk.y+2,C.W4);px(tb,rk.x+rk.w+2+rp,rk.y+2,C.W4);
      }
      if(lh>28&&W>=160){
        const bx=Math.round(W*.5+Math.sin(t*.055)*W*.21),by=HZ+Math.round(lh*.25+Math.sin(t*1.6)*.6),dir=Math.cos(t*.055)>=0?1:-1;
        for(let dx=-4;dx<=4;dx++)px(tb,bx+dx,by,Math.abs(dx)===4?C.BT1:C.BT0);
        for(let dx=-3;dx<=3;dx++)px(tb,bx+dx,by+1,C.BT0);
        px(tb,bx-dir,by-1,C.BT1);px(tb,bx-dir,by-2,C.BT0);px(tb,bx-dir*2,by-1,C.BT0);
        const lx=bx+dir*4,ly=by-1;
        px(tb,lx,ly,C.F3);px(tb,lx,ly-1,C.F2);px(tb,lx-dir,ly,C.F1);
        for(let k=1;k<5;k++)px(tb,bx-dir*(4+k),by+1+(k>>1),k<3?C.W5:C.W3);
        for(let ry=2;ry<10;ry++)if(Math.sin(t*4+ry*1.9)>-.45)px(tb,lx+Math.round(Math.sin(t*3.2+ry*1.1)*1.2),by+ry,ry<4?C.F2:ry<7?C.W7:C.W5);
      }
    }

    function drawLakeIdle(t){
      const lh=H-HZ;
      for(let y=HZ;y<H;y++){
        const dy=y-HZ,ny=dy/Math.max(1,lh-1),so=Math.max(0,HZ-1-((dy*.94)|0))*W,doff=y*W,amp=.5+ny*2.3;
        for(let x=0;x<W;x++){
          const wv=Math.round(Math.sin(dy*.62-t*2.0+x*.036)*amp+Math.sin(dy*.26+t*1.2-x*.06)*.65),sx=clamp(x+wv,0,W-1);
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
      drawLakeDetails(t,buf);
    }

    function bakeFg(){
      fg=new Int16Array(W*H).fill(-1);fgFlags=[];reeds=[];lans=[];
      const wide=W>=220,promTop=(H*.84)|0,bastTop=(H*(wide?.77:.72))|0;
      const bastW=wide?Math.min((W*.25)|0,94):Math.max(46,(W*.44)|0),F=Math.min(W,H)*.92;

      for(let y=Math.max(HZ,promTop);y<H;y++){
        const wz=(1.9*F)/Math.max(4,y-(promTop-16)+.5),row=Math.floor(wz),rf=wz-row,tp=F/Math.max(.4,wz),o=y*W;
        for(let x=0;x<W;x++){
          const wx=(x-W/2)/Math.max(2,tp),col=Math.floor(wx),cf=wx-col,lt=((row+col)&1)===0;
          const crk=h01(row*71+col*43)>.82&&Math.abs(rf-cf)<.06;
          fg[o+x]=y===promTop?(lt?C.STR:C.ST3):y===promTop+1?(lt?C.ST3:C.ST1):(rf<.055||cf<.05||crk)?C.SO
            :lt?(()=>{const w=h01(row*97+col*31+((x>>1)*7));return y<promTop+5&&w>.62?C.ST4:w>.18?C.ST3:C.ST2})()
            :(h01(row*53+col*67+((x>>1)*5))>.22?C.ST1:C.ST0);
        }
      }

      const rt=promTop-3,li=bastW,ri=W-bastW;
      for(let x=Math.max(0,li);x<Math.min(W,ri);x++){
        px(fg,x,rt,C.SO);px(fg,x,rt+1,C.STR);px(fg,x,rt+2,C.ST2);
        const m=x%8;
        if(m<2){px(fg,x,rt+3,m===0?C.ST2:C.ST1);px(fg,x,rt+4,C.ST0)}
        else if(m===4&&h01(x*31+5)>.72){px(fg,x,rt+2,C.MO1);px(fg,x,rt+3,C.MO0)}
      }
      for(let i=0;i<6;i++)reeds.push({x:i<3?li+4+i*5:ri-5-(i-3)*5,y:rt,h:5+((h01(i*23+7)*5)|0),ph:i*1.3});

      const padX=Math.max(4,(bastW*.09)|0),bw=Math.max(34,bastW-padX*2),bh=Math.max(24,H-bastTop-7),by0=bastTop+5,by1=by0+bh-1;
      const lx0=padX,rx0=W-bastW+padX;bGeo={lx0,rx0,by0,bw,bh};

      const drawBastion=(x0,x1,ls,bx0,bx1)=>{
        const sx0=Math.max(0,x0),sx1=Math.min(W,x1),sd=ls>0?11:53;
        const inHole=(x,y)=>{
          if(y<by0||y>by1||x<bx0-3||x>bx1+3)return false;
          const r=((y-bastTop-4)/5)|0,cb=(x/6)|0,tap=(y<=by0+1||y>=by1-1)?2:0;
          const jL=Math.round((h01(r*37+sd)-.5)*4)+tap,jR=Math.round((h01(r*43+sd+8)-.5)*4)-tap;
          return y>=by0+((h01(cb*29+sd)*2)|0)&&y<=by1-((h01(cb*31+sd+4)*2)|0)&&x>=bx0+jL&&x<=bx1+jR;
        };
        for(let y=Math.max(0,bastTop);y<H;y++){
          const by=y-bastTop,o=y*W;
          for(let x=sx0;x<sx1;x++){
            const iw=ls>0?x===x1-1:x===x0,ir=ls>0?x===x1-2:x===x0+1;
            if(by===0||by===3||iw)fg[o+x]=C.SO;
            else if(by===1)fg[o+x]=C.STR;
            else if(by===2)fg[o+x]=C.ST3;
            else if(ir)fg[o+x]=by<15?C.STR:C.ST3;
            else if(inHole(x,y)){
              const dt=y-by0,u=clamp(ls>0?(x-bx0)/bw:(bx1-x)/bw,0,1);
              if(dt<=1)fg[o+x]=C.SH0;
              else{const warm=u*.68+(1-dt/bh)*.22,tr=bayerThr(x,y);fg[o+x]=warm>.55&&warm-.24>tr?C.S2:warm>.28&&warm>tr?C.ST0:((y-by0)%6===0&&(x%9===0))?C.S1:C.SH0}
            }else if(inHole(x,y-1))fg[o+x]=((x+y)&1)?C.STR:C.ST3;
            else if(inHole(x,y+1))fg[o+x]=C.ST1;
            else if((ls>0&&inHole(x-1,y))||(ls<0&&inHole(x+1,y)))fg[o+x]=y<by0+16?C.STR:C.ST3;
            else if((ls>0&&inHole(x+1,y))||(ls<0&&inHole(x-1,y)))fg[o+x]=C.ST2;
            else{
              const br=((by-4)/6)|0,ry=(by-4)%6,bo=(br&1)*5,cx=(x+bo)%11,bid=br*41+(((x+bo)/11)|0)*19;
              fg[o+x]=(ry===0||cx===0)?C.ST0:ry===1?(h01(bid+3)>.3?C.ST2:C.ST3):(ry===5&&cx>1)?C.SO:(h01(bid)>.52?C.ST1:C.ST0);
            }
          }
        }
        for(let x=bx0+2;x<bx1-2;x+=4){
          const mh=(h01(x*29+sd)*5)|0;
          for(let my=0;my<mh;my++)px(fg,x,by0+my,my===0?C.MO2:my<mh-1?C.MO1:C.MO0);
          if(mh>=3&&h01(x*53+sd)>.62)px(fg,x+1,by0+1,C.FL0);
        }
        for(let k=0;k<5;k++){px(fg,bx0-1-k,by0-1-(k>>1),C.SO);px(fg,bx1+1+k,by1+1-(k>>1),C.SO);if(k<3)px(fg,bx1+1+k,by0-1-(k&1),C.ST0)}
        for(let x=sx0+3;x<sx1-4;x+=5){
          const mh=(h01(x*29+7)*6)|0;if(mh<2)continue;
          for(let my=0;my<mh;my++){px(fg,x,bastTop+2+my,my===0?C.MO2:my<mh-1?C.MO1:C.MO0);if(my<mh-2)px(fg,x+1,bastTop+2+my,C.MO0)}
          if(mh>=4&&h01(x*43+3)>.68)px(fg,x,bastTop+3,C.FL0);
        }
      };

      drawBastion(0,li,1,lx0,lx0+bw-1);drawBastion(ri,W,-1,rx0,rx0+bw-1);
      lans.push({x:li-6,y:bastTop,sd:1.2},{x:ri+5,y:bastTop,sd:4.7});
      if(wide)fgFlags.push({x:li-11,y:bastTop-15,len:7,h:4,dir:1,sd:1.1},{x:ri+10,y:bastTop-15,len:7,h:4,dir:-1,sd:3.4});

      const kx=li-(wide?30:25),qx=ri+(wide?13:9);
      const putPiece=(g,pal,sx)=>{for(let dx=1;dx<g[0].length-1;dx++)px(fg,sx+dx,bastTop,C.SO);spr(fg,g,pal,sx,bastTop-g.length+1)};
      putPiece(SPR.k,IV,kx);putPiece(SPR.q,OB,qx);
      if(wide){
        putPiece(SPR.n,IV,kx-24);putPiece(SPR.r,OB,qx+25);
        pine(fg,null,5,bastTop+2,29,C.SH0,C.SH1,C.SHR,1,1,0,0);pine(fg,null,15,bastTop+3,20,C.SH0,C.SH1,C.SHR,1,2,0,0);
        pine(fg,null,W-6,bastTop+2,28,C.SH0,C.SH1,C.SHR,-1,3,0,0);pine(fg,null,W-16,bastTop+3,19,C.SH0,C.SH1,C.SHR,-1,4,0,0);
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
      st.ux=clamp(bGeo.bw-10,22,48);
      st.uy=clamp(Math.min(Math.round(44/sy),Math.floor((bGeo.bh-10)/2.6)),8,11);
      st.ow=clamp(st.ux-8,11,23)|1;
      if(st.ui){
        const bwPx=Math.round(st.ux*sx)+'px',bhPx=Math.round(st.uy*sy)+'px';
        st.ui.c.el.style.width=st.ui.j.el.style.width=st.ui.s.el.style.width=bwPx;
        st.ui.c.el.style.height=st.ui.j.el.style.height=st.ui.s.el.style.height=bhPx;
        st.ui.o.style.width=Math.round(st.ow*sx)+'px';st.ui.o.style.height=Math.round(3*sy)+'px';
      }
      syncUi();
    }

    function animFg(t){
      for(const rd of reeds){
        const sw=Math.round(Math.sin(t*1.9+rd.ph)*.9);
        for(let gy=0;gy<rd.h;gy++)px(frontBuf,rd.x+(gy>=rd.h-2?sw:0),rd.y-1-gy,gy===rd.h-1?C.ST1:gy>=rd.h-3?C.MO1:C.MO0);
      }
      for(const f of fgFlags)drawFlag(f.x,f.y,f.len,f.h,f.dir,t,f.sd,C.BN0,C.BN1,C.S9);
      for(const ln of lans){
        const {x:lx,y:by,sd}=ln,fy=by-12,hr=18;
        for(let dy=-hr;dy<=hr;dy++){
          const py=fy+dy;if(py<0||py>=H)continue;
          for(let dx=-hr;dx<=hr;dx++){
            const q=lx+dx;if(q<0||q>=W)continue;
            const d=Math.hypot(dx,dy);if(d>hr)continue;
            if(Math.pow(1-d/hr,1.5)*.74*(.92+.08*Math.sin(t*5.4+sd))>bayerThr(q,py)){
              const idx=py*W+q;frontBuf[idx]=GMAP[frontBuf[idx]>=0?frontBuf[idx]:buf[idx]];
            }
          }
        }
        for(let y=by-9;y<by;y++){px(frontBuf,lx-2,y,C.SO);px(frontBuf,lx-1,y,C.ST2);px(frontBuf,lx,y,C.ST3);px(frontBuf,lx+1,y,C.ST1);px(frontBuf,lx+2,y,C.SO)}
        for(let dx=-3;dx<=3;dx++){px(frontBuf,lx+dx,by-10,Math.abs(dx)===3?C.SO:dx<1?C.STR:C.ST2);px(frontBuf,lx+dx,by-1,Math.abs(dx)===3?C.SO:C.ST1)}
        px(frontBuf,lx-2,by-11,C.SO);px(frontBuf,lx+2,by-11,C.SO);
        const sw=Math.round(Math.sin(t*7.6+sd)*.8);
        px(frontBuf,lx-1,fy+1,C.F1);px(frontBuf,lx,fy+1,C.F3);px(frontBuf,lx+1,fy+1,C.F1);
        px(frontBuf,lx-1,fy,C.F1);px(frontBuf,lx,fy,C.F3);px(frontBuf,lx+1,fy,C.F2);
        px(frontBuf,lx+sw,fy-1,C.F2);px(frontBuf,lx,fy-1,C.F2);px(frontBuf,lx+sw,fy-2,C.F1);
        if(Math.sin(t*9.5+sd*2)>0)px(frontBuf,lx+sw,fy-3,C.F0);
        if(embers.length<20&&Math.random()<.048)embers.push({x:lx+(Math.random()-.5)*2,y:fy-2,vx:(Math.random()-.5)*.14,vy:-(.14+Math.random()*.17),l:32+((Math.random()*28)|0)});
      }
      const sway=Math.round(Math.sin(t*1.4)*.8);
      for(let i=0;i<14;i++){
        const gx=i<7?2+i*5:W-3-(i-7)*5,gh=4+(i%3)*2,ts=Math.round(Math.sin(t*2.0+i*.85))+sway;
        for(let gy=0;gy<gh;gy++)px(frontBuf,gx+(gy>=gh-2?ts:0),H-1-gy,gy===gh-1?C.MO2:gy>=gh-3?C.MO1:C.SH0);
      }
      for(let i=embers.length-1;i>=0;i--){
        const e=embers[i];e.x+=e.vx+Math.sin(t*3.2+i)*.08;e.y+=e.vy;
        if(--e.l<=0){embers.splice(i,1);continue}
        px(frontBuf,Math.round(e.x),Math.round(e.y),e.l>18?C.F3:e.l>9?C.F2:C.F1);
      }
      for(const m of motes){
        const p=.5+.5*Math.sin(t*2.2+m.ph);if(p<.24)continue;
        const x=Math.floor((m.u*W+Math.sin(t*.52+m.ph)*m.dx+W)%W),y=Math.floor(H-((H*(1-m.v)+t*m.ry)%(H*.54)));
        px(frontBuf,x,y,m.g?(p>.78?C.F3:p>.5?C.S9:C.S8):(p>.72?C.S10:C.SS));
        if(m.g&&p>.9){px(frontBuf,x-1,y,C.S7);px(frontBuf,x+1,y,C.S7);px(frontBuf,x,y-1,C.S7);px(frontBuf,x,y+1,C.S7)}
      }
    }

    function renderFrontRelit(t,sunX,sunY,maxD,dawnU,sunAlt,glareU,whiteOut){
      const lh=H-HZ,u=dawnU,hR=curSkyR[8],hG=curSkyG[8],hB=curSkyB[8];
      for(let y=0;y<HZ;y++){
        const o=y*W,dy=y-sunY;
        for(let x=0;x<W;x++){
          const idx=o+x,ci=frontBuf[idx];if(ci<0){frontP32[idx]=0;continue}
          let r=PR[ci],g=PG[ci],b=PB[ci];
          const k=vistaKind[idx],prox=clamp(1-Math.hypot(x-sunX,dy)/(W*.60),0,1);
          if(k===1||k===2){
            const hz=u*(.28+prox*.48);r+=(hR-r)*hz;g+=(hG-g)*hz;b+=(hB-b)*hz;
            if(k===2){const rm=u*(.52+prox*.48);r+=(255-r)*rm;g+=(238-g)*rm;b+=(196-b)*rm}
          }else if(k===3||k===4){
            const vm=Math.pow(y/Math.max(1,HZ),2.3)*u*(.20+prox*.35);
            r=r*(1-u*.10)+(hR-r)*vm;g=g*(1-u*.10)+(hG-g)*vm;b=b*(1-u*.12)+(hB-b)*vm;
            if(k===4){const rm=u*(.48+prox*.50);r+=(255-r)*rm;g+=(226-g)*rm;b+=(176-b)*rm}
          }else if(ci===C.WF0||ci===C.WF1||ci===C.FM0||ci===C.FM1){
            const wl=u*.52;r+=(255-r)*wl;g+=(236-g)*wl;b+=(200-b)*wl;
          }
          reflR[idx]=r>255?255:r|0;reflG[idx]=g>255?255:g|0;reflB[idx]=b>255?255:b|0;
          frontP32[idx]=blindDitherPack(r,g,b,x,y,sunX,sunY,maxD,glareU,whiteOut);
        }
      }

      lakeDetBuf.fill(-1,HZ*W,W*H);
      drawLakeDetails(t,lakeDetBuf);

      for(let y=HZ;y<H;y++){
        const dy=y-HZ,ny=dy/Math.max(1,lh-1),so=Math.max(0,HZ-1-((dy*.94)|0))*W,doff=y*W,amp=.5+ny*2.3,fr=.60+ny*.24;
        for(let x=0;x<W;x++){
          const idx=doff+x;
          if(fg[idx]>=0||(frontBuf[idx]>=0&&frontBuf[idx]!==buf[idx]))continue;
          const det=lakeDetBuf[idx];let r,g,b;
          if(det>=0){
            const lit=u*.24;r=PR[det]+(255-PR[det])*lit;g=PG[det]+(224-PG[det])*lit;b=PB[det]+(180-PB[det])*lit;
          }else{
            const wv=Math.round(Math.sin(dy*.62-t*2.0+x*.036)*amp+Math.sin(dy*.26+t*1.2-x*.06)*.65),si=so+clamp(x+wv,0,W-1);
            const rd=Math.sin(dy*.88-t*1.7+Math.sin(x*.06)*2)>.70?.84:1,twC=WMAP[buf[si]],rm=clamp(u*1.18,0,1);
            r=PR[twC]+(reflR[si]*fr*rd-PR[twC])*rm;
            g=PG[twC]+(reflG[si]*fr*rd-PG[twC])*rm;
            b=PB[twC]+(reflB[si]*(fr*1.05)*rd-PB[twC])*rm;
            const dxS=Math.abs(x/Math.max(1,W-1)-sunX/Math.max(1,W-1)),sw=.08+ny*.12+sunAlt*.07;
            if(dxS<sw){
              const cr=1-dxS/sw,sp=Math.sin(x*.33+dy*1.35-t*2.9)*Math.cos(x*.18-dy*.68+t*1.8);
              const gl=smoothstep(.62-cr*.28-u*.36,.95,sp)*cr*(.32+u*.92);
              if(gl>bayerThr(x,y)*.85){const gc=SOLAR_RAMP[gl>.55?6:4];r=gc[0];g=gc[1];b=gc[2]}
            }
            if(dy<8&&(1-dy/8)*.36*(.65+.35*Math.sin(x*.05+t*.55))*u>bayerThr(x,y)){r+=(hR-r)*.65;g+=(hG-g)*.65;b+=(hB-b)*.65}
          }
          frontP32[idx]=blindDitherPack(r,g,b,x,y,sunX,sunY,maxD,glareU,whiteOut);
        }
      }

      for(let y=0;y<H;y++){
        const o=y*W;
        for(let x=0;x<W;x++){
          const idx=o+x,ci=frontBuf[idx];
          if(ci<0||!(fg[idx]>=0||(y>=HZ&&ci!==buf[idx])))continue;
          const cf=1-Math.abs((x/Math.max(1,W-1))*2-1),openTop=y>0&&fg[idx-W]<0,amb=u*.20;
          let r=PR[ci]+amb*(110+cf*38),g=PG[ci]+amb*(84+cf*28),b=PB[ci]+amb*(70+cf*20);
          if(FG_RIM[ci]||openTop){const rm=u*(openTop?.48:.34)*(.55+cf*.45);r+=(255-r)*rm;g+=(228-g)*rm;b+=(178-b)*rm}
          frontP32[idx]=blindDitherPack(r,g,b,x,y,sunX,sunY,maxD,glareU,whiteOut);
        }
      }
    }

    const onR=()=>{
      P=clamp(Math.round(Math.min(innerWidth,innerHeight)/205),3,5);
      W=Math.max(120,Math.ceil(innerWidth/P));H=Math.max(120,Math.ceil(innerHeight/P));HZ=(H*.54)|0;
      DW=cv.width=W*P;DH=cv.height=H*P;ctx.imageSmoothingEnabled=false;
      skyCv.width=W;skyCv.height=HZ;skyImg=skyCtx.createImageData(W,HZ);skyP32=new Uint32Array(skyImg.data.buffer);
      frontCv.width=W;frontCv.height=H;frontImg=frontCtx.createImageData(W,H);frontP32=new Uint32Array(frontImg.data.buffer);
      buf=new Uint8Array(W*H);frontBuf=new Int16Array(W*H);lakeDetBuf=new Int16Array(W*H);
      reflR=new Uint8Array(W*HZ);reflG=new Uint8Array(W*HZ);reflB=new Uint8Array(W*HZ);
      bakeSky();bakeVista();bakeFg();placeBreaches();rebakeCloudDigits();
    };
    st.onR=onR;addEventListener('resize',onR);onR();

    let last=performance.now();
    const frame=now=>{
      const dt=Math.min(.05,(now-last)*.001);last=now;st.t+=dt;const t=st.t;
      const sunR=clamp(Math.round(Math.min(W,H)*.07),8,14),maxD=Math.hypot(W*.65,H*.7);
      let sT=0,dawnU=0,sunAlt=0,domeShift=0,glareU=0,whiteOut=0,sunX=W*.50,sunY=HZ+sunR*1.18;

      if(sunStart>=0){
        sT=t-sunStart;dawnU=smoothstep(0,2.25,sT);domeShift=smoothstep(0,2.55,sT);sunAlt=smoothstep(.45,2.25,sT);
        sunX=W*(.50-sunAlt*.025);sunY=(HZ+sunR*1.12)+(HZ*.44-(HZ+sunR*1.12))*sunAlt;
        glareU=smoothstep(1.52,2.42,sT);whiteOut=smoothstep(2.08,2.58,sT);
      }

      buf.set(sky);
      const skyN=HZ*W;
      if(dawnU<=.001){
        drawLiveMoonIdle(buf);
        for(const s of stars){
          const tw=.5+.5*Math.sin(t*s.sp+s.ph);if(tw<.34)continue;
          const x=(s.u*W)|0,y=(s.v*HZ)|0;if(buf[y*W+x]>C.S5)continue;
          const hi=tw>.78;px(buf,x,y,hi?C.S10:tw>.55?C.S9:C.SS);
          if(s.cr&&hi){px(buf,x-1,y,C.SS);px(buf,x+1,y,C.SS);px(buf,x,y-1,C.SS);px(buf,x,y+1,C.SS)}
        }
        if(!meteor&&Math.random()<.0042)meteor={x:W*(.12+Math.random()*.52),y:HZ*(.07+Math.random()*.24),vx:1.5,vy:.55,l:24};
        if(meteor){
          const tl=Math.max(2,Math.round(7*(meteor.l/24)));
          for(let k=0;k<tl;k++){const my=Math.round(meteor.y-meteor.vy*k);if(my<HZ)px(buf,Math.round(meteor.x-meteor.vx*k),my,k===0?C.S10:k<3?C.S9:C.S7)}
          meteor.x+=meteor.vx;meteor.y+=meteor.vy;if(--meteor.l<=0)meteor=null;
        }
        for(let i=0;i<skyN;i++)skyP32[i]=P32[buf[i]];
      }else renderSunriseSky(t,sunX,sunY,sunR,sunAlt,dawnU,domeShift,glareU,whiteOut);

      skyCtx.putImageData(skyImg,0,0);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(skyCv,0,0,DW,HZ*P);

      ctx.save();ctx.beginPath();ctx.rect(0,0,DW,HZ*P);ctx.clip();
      drawClouds(t,sunX,sunY,maxD,dawnU,sunAlt,glareU,whiteOut);
      ctx.restore();

      frontBuf.fill(-1,0,W*H);
      for(let i=0;i<skyN;i++){const c=vista[i];if(c>=0){buf[i]=c;frontBuf[i]=c}}
      animVista(t);

      if(dawnU<=.001){
        drawLakeIdle(t);
        for(let i=skyN,n=W*H;i<n;i++)frontBuf[i]=buf[i];
        for(let i=0,n=fg.length;i<n;i++)if(fg[i]>=0)frontBuf[i]=fg[i];
        animFg(t);
        for(let i=0,n=frontBuf.length;i<n;i++){const c=frontBuf[i];frontP32[i]=c<0?0:P32[c]}
      }else{
        for(let i=0,n=fg.length;i<n;i++)if(fg[i]>=0)frontBuf[i]=fg[i];
        animFg(t);
        renderFrontRelit(t,sunX,sunY,maxD,dawnU,sunAlt,glareU,whiteOut);
      }

      frontCtx.putImageData(frontImg,0,0);
      ctx.drawImage(frontCv,0,0,DW,DH);

      if(sunStart>=0&&sT>2.58){
        const fu=Math.min(1,(sT-2.58)/.56);
        if(st.ov)st.ov.style.opacity=(1-smoothstep(0,1,fu)).toFixed(3);
        if(fu>=1){finishHide();return}
      }
      st.anim=requestAnimationFrame(frame);
    };
    st.anim=requestAnimationFrame(frame);
  }

  if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount,{once:true});

  window.StartMenu={
    init(api){
      st.api=api||{};mount();st.hiding=false;
      if(st.ov){st.ov.classList.remove('sun-rising');st.ov.style.opacity=''}
      if(st.inp)st.inp.value='';
      st.cloudCode='';st.cloudBox=null;st.syncCloud?.('',true);
      if(st.ov&&!st.ov.classList.contains('hidden'))startBg();
    },
    show(){
      mount();st.hiding=false;
      if(st.ov){st.ov.classList.remove('sun-rising','hidden');st.ov.style.opacity=''}
      startBg();
    },
    hide(immediate){
      if(!st.ov||st.ov.classList.contains('hidden')){finishHide();return}
      if(immediate||!st.startSunrise||!st.anim){finishHide();return}
      if(st.hiding)return;
      st.hiding=true;st.ov.classList.add('sun-rising');st.startSunrise();
    },
    getRoomCode(){return st.inp?st.inp.value:''},
    setRoomCode(c){const clean=c==null?'':String(c).replace(/\D+/g,'').slice(0,6);st.cloudCode=clean;st.syncCloud?.(clean,false)},
    isVisible(){return Boolean(st.ov&&!st.ov.classList.contains('hidden')&&!st.hiding)}
  };
})();