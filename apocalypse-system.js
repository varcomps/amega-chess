(function(){
  'use strict';

  const CSS=`#apoc-btn{position:relative;width:100%;height:44px;--p:4px;padding:0 10px;background:transparent;border:none;border-radius:0;box-shadow:none;cursor:pointer;display:flex;align-items:center;justify-content:center;font-family:var(--f-px);font-size:1.06rem;font-weight:800;letter-spacing:2px;transition:none;user-select:none;-webkit-user-select:none;flex-shrink:0}#apoc-btn:hover,#apoc-btn:active{filter:none;transform:none;box-shadow:none;background:transparent}#apoc-btn.hidden{display:none!important}#apoc-btn.locked{cursor:not-allowed}#apoc-btn .ap-bg{position:absolute;top:0;left:0;pointer-events:none;image-rendering:pixelated;image-rendering:crisp-edges;z-index:0}#apoc-btn .ap-lbl{position:relative;z-index:1;line-height:1;pointer-events:none;color:#faf0d4;text-shadow:0 var(--p) 0 #1c1830;transform:translateY(calc(var(--p) * -.45));padding:0;text-indent:2px}#apoc-btn:not(.locked):hover .ap-lbl{color:#fffdf4;text-shadow:0 var(--p) 0 #261d38}#apoc-btn.locked .ap-lbl{color:#8e86a8;text-shadow:0 var(--p) 0 #181426}#apoc-btn:not(.locked):active .ap-lbl{transform:translateY(calc(var(--p) * .45))}@media(max-width:768px){#apoc-btn{width:calc(100% - 16px);margin:4px 8px 4px;font-size:.96rem;letter-spacing:1.4px}}`;

  const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
  const LE=(()=>{const a=new ArrayBuffer(4);new Uint32Array(a)[0]=0x11223344;return new Uint8Array(a)[0]===0x44})();
  const packHex=h=>{const n=parseInt(h.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;return LE?((255<<24)|(b<<16)|(g<<8)|r)>>>0:((r<<24)|(g<<16)|(b<<8)|255)>>>0};

  const SLAB=[
    {ot:'#3f315e',os:'#26203b',ob:'#181426',d:'#181426',rm:['#685980','#927d99','#c99994','#f0c4a0'],hi:'#faf0d4',sr:'#75668c',sl:'#26203b',bt:'#26203b',btr:'#383052',fl:['#2e264a','#3f315e','#563e70','#734f7d']},
    {ot:'#563e70',os:'#2e264a',ob:'#1c1830',d:'#181426',rm:['#857299','#b596a3','#e3a48f','#faf0d4'],hi:'#fffdf4',sr:'#a38da3',sl:'#383052',bt:'#2e264a',btr:'#52476e',fl:['#3b2e59','#523a6b','#734f7d','#996485']},
    {ot:'#221d38',os:'#1c1830',ob:'#181426',d:0,rm:['#26203b','#383052','#52476e','#75668c'],hi:'#75668c',sr:'#52476e',sl:'#1c1830',bt:'#383052',btr:'#52476e',fl:['#221d38','#2b2345','#382c54','#4a3766']},
    {ot:'#26203b',os:'#1c1830',ob:'#181426',d:'#181426',rm:['#383052','#473d63','#52476e','#61547d'],hi:'#61547d',sr:'#473d63',sl:'#1c1830',bt:'#1c1830',btr:'#26203b',fl:['#1f1a33','#26203b','#2e264a']}
  ].map(s=>{const o={};for(const k in s)o[k]=typeof s[k]==='number'?s[k]:Array.isArray(s[k])?s[k].map(packHex):packHex(s[k]);return o});

  const FIRE32=['#fffdf4','#faf0d4','#f5cfa8','#f2be79','#de8462','#ad575c','#7a3b58','#563e70'].map(packHex);
  const SMOKE32=['#c4b1ba','#a38da3','#75668c','#52476e','#3f315e','#2e264a','#221d38','#181426'].map(packHex);
  const ROCK32=['#181426','#26203b','#383052','#52476e','#75668c','#a38da3'].map(packHex);
  const FOG32=['#a38da3','#75668c','#52476e','#383052','#26203b','#1c1830'].map(packHex);
  const OUT32=packHex('#181426'),SHADOW32=packHex('#161224'),VIGN32=packHex('#1a162b');

  const APOCALYPSES={
    meteor_shower:{id:'meteor_shower',name:'Падение метеора',shortName:'АПОКАЛИПСИС',desc:'Гигантский метеор раскалывает поле до 16 рядов и пробуждает туман войны.',run:()=>runMeteorApocalypse()}
  };

  const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>{const x=clamp(t,0,1);return x*x*(3-2*x)};
  const smoother=t=>{const x=clamp(t,0,1);return x*x*x*(x*(x*6-15)+10)};
  const easeOut3=t=>1-Math.pow(1-clamp(t,0,1),3);
  const easeOut4=t=>1-Math.pow(1-clamp(t,0,1),4);
  const easeOutQuint=t=>1-Math.pow(1-clamp(t,0,1),5);
  const h01=n=>{let x=((n|0)*374761393+668265263)|0;x=((x^(x>>>13))*1274126177)|0;return((x^(x>>>16))>>>0)/4294967296};
  const getP=()=>clamp(Math.round(Math.min(innerWidth,innerHeight)/205),3,5);
  const bayer=(x,y)=>(BAYER[y&3][x&3]+.5)/16;

  let A=null,mounted=false,btn=null,bgCv=null,bgCtx=null;
  let btnW=0,btnH=0,btnImg=null,btnU32=null;
  let hover=0,pressed=0,consumed=false,shakeT=0,shakeRaf=null,hoverRaf=null,hoverStart=0;
  let meteorAnim=null,activeFxCv=null,lastT=0;

  const isLocked=()=>{const S=A?.S?.();return Boolean(S&&((S.myColor&&S.playerColor!==S.myColor)||S.gameOver))};

  function measureBtn(){
    if(!btn||!bgCv||!bgCtx)return false;
    const P=getP(),bw=btn.clientWidth||198,th=innerWidth<=768?38:44;
    const h=clamp(Math.round(th/P),9,13),w=Math.max(24,Math.floor(bw/P)),pw=w*P,ph=h*P;
    btn.style.height=ph+'px';
    btn.style.setProperty('--p',P+'px');
    bgCv.style.width=pw+'px';
    bgCv.style.height=ph+'px';
    bgCv.style.left=((bw-pw)>>1)+'px';
    if(w!==btnW||h!==btnH||!btnImg){
      btnW=w;btnH=h;bgCv.width=w;bgCv.height=h;
      btnImg=bgCtx.createImageData(w,h);
      btnU32=new Uint32Array(btnImg.data.buffer);
    }
    return true;
  }

  function paintBtn(ph=0){
    if(!bgCv||!bgCtx||!btn||btn.classList.contains('hidden'))return;
    if((!btnW||!btnH||!btnU32)&&!measureBtn())return;
    const w=btnW,h=btnH,u32=btnU32;
    u32.fill(0);
    const st=isLocked()?3:pressed?2:hover?1:0,p=SLAB[st],prs=st===2;
    const y0=prs?1:0,y1=prs?h-1:h-2,f=(x,y,c)=>{if(x>=0&&x<w&&y>=0&&y<h)u32[y*w+x]=c};
    const cut=(x,y)=>(y===y0||y===y1)&&(x===0||x===w-1);
    const cyc=st===1?ph%1:0,hasG=st===1&&cyc<.5,gx=hasG?lerp(2,w-3,smooth(cyc/.5)):-99;

    if(!prs&&p.d)for(let x=1;x<w-1;x++)f(x,h-1,p.d);

    const iw=Math.max(1,w-5),ih=Math.max(1,(y1-2)-(y0+2)),m=p.fl.length-1;
    for(let y=y0;y<=y1;y++){
      for(let x=0;x<w;x++){
        if(cut(x,y))continue;
        if(y===y0){f(x,y,p.ot);continue}
        if(y===y1){f(x,y,p.ob);continue}
        if(x===0||x===w-1){f(x,y,y>y0+((y1-y0)>>1)?p.ob:p.os);continue}
        if(y===y0+1){
          let c=p.rm[Math.min(3,(x/(w-1)*3.65)|0)];
          if(hasG){const d=Math.abs(x-gx);if(d<.8)c=p.hi;else if(d<2.2)c=p.rm[3]}
          f(x,y,c);continue;
        }
        if(y===y1-1){f(x,y,x>(w*2/3|0)?p.btr:p.bt);continue}
        if(x===w-2){f(x,y,p.sr);continue}
        if(x===1){f(x,y,p.sl);continue}
        const u=(x-2)/iw,v=(y-(y0+2))/ih;
        let g=clamp(u*.58+(1-v)*.48-.06,0,1);
        if(hasG){const dx=(x-gx)/5;g=clamp(g+Math.exp(-dx*dx)*.16,0,1)}
        const s=g*m,lo=Math.min(m,s|0),bd=clamp((s-lo-.32)/.36,0,1);
        f(x,y,p.fl[lo<m&&bd>bayer(x,y)?lo+1:lo]);
      }
    }
    bgCtx.putImageData(btnImg,0,0);
  }

  function stopHoverAnim(){if(hoverRaf){cancelAnimationFrame(hoverRaf);hoverRaf=null}}
  function startHoverAnim(){
    if(hoverRaf||!hover||pressed||isLocked()||consumed||!btn||btn.classList.contains('hidden'))return;
    hoverStart=performance.now();
    const tick=now=>{
      if(!hover||pressed||isLocked()||consumed||!btn||btn.classList.contains('hidden')){hoverRaf=null;return}
      paintBtn((now-hoverStart)*.001/2.8);
      hoverRaf=requestAnimationFrame(tick);
    };
    hoverRaf=requestAnimationFrame(tick);
  }

  function startShake(){
    if(shakeRaf)return;
    lastT=performance.now();
    const tick=now=>{
      const dt=Math.min(.05,(now-lastT)*.001);lastT=now;
      if(!btn||btn.classList.contains('hidden')||consumed){shakeRaf=null;return}
      shakeT=Math.max(0,shakeT-dt);
      const sx=shakeT>0?Math.round(Math.sin(shakeT*52)*(shakeT/.28)*4):0;
      btn.style.transform=sx?`translateX(${sx}px)`:'';
      if(shakeT<=0){shakeRaf=null;return}
      shakeRaf=requestAnimationFrame(tick);
    };
    shakeRaf=requestAnimationFrame(tick);
  }
  function stopShake(){if(shakeRaf){cancelAnimationFrame(shakeRaf);shakeRaf=null}shakeT=0;if(btn)btn.style.transform=''}

  function bakeMeteorFrames(rad,ux,uy){
    const sz=rad*2+11,cx=sz>>1,cy=sz>>1,pxv=-uy,pyv=ux,frames=[];
    for(let fi=0;fi<6;fi++){
      const rot=fi/6*Math.PI*2,grid=new Uint32Array(sz*sz),mask=new Uint8Array(sz*sz);
      for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
        const dx=x-cx,dy=y-cy,a=Math.atan2(dx*pxv+dy*pyv,dx*ux+dy*uy)+rot*.35;
        if(Math.hypot(dx,dy)<=rad+.95*Math.sin(a*3+.4)+.72*Math.cos(a*5-1.2)+.38*Math.sin(a*7+2.1))mask[y*sz+x]=1;
      }
      for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
        const idx=y*sz+x,dx=x-cx,dy=y-cy,fwd=dx*ux+dy*uy,side=dx*pxv+dy*pyv,d=Math.hypot(dx,dy),front=fwd/Math.max(1,rad);
        if(mask[idx]){
          const edge=x===0||y===0||x===sz-1||y===sz-1||!mask[idx-1]||!mask[idx+1]||!mask[idx-sz]||!mask[idx+sz];
          const rx=dx*Math.cos(rot*.55)-dy*Math.sin(rot*.55),ry=dx*Math.sin(rot*.55)+dy*Math.cos(rot*.55);
          const inCr=Math.hypot(rx+rad*.28,ry-rad*.22)<rad*.26||Math.hypot(rx-rad*.18,ry+rad*.34)<rad*.20;
          const vein=Math.abs(Math.sin(rx*.58-ry*.46+Math.sin(ry*.42)*.95))<.15&&d<rad-1.1&&front>-.52;
          if(edge)grid[idx]=front>.36?FIRE32[0]:front>.06?FIRE32[3]:front>-.32?FIRE32[5]:ROCK32[0];
          else if(front>.58)grid[idx]=front>.78?FIRE32[0]:FIRE32[1];
          else if(front>.30)grid[idx]=vein?FIRE32[1]:(bayer(x,y)<(front-.30)/.28?FIRE32[2]:FIRE32[3]);
          else if(front>.05)grid[idx]=vein?FIRE32[2]:(bayer(x,y)<(front-.05)/.25?FIRE32[4]:FIRE32[5]);
          else if(vein)grid[idx]=front>-.25?FIRE32[3]:FIRE32[5];
          else{
            let sh=(front+1)*.48+(side<-.5?.14:-.08)-(inCr?.28:0);
            grid[idx]=ROCK32[clamp(Math.floor(sh*5.2+(bayer(x,y)>.68?1:0)),1,5)];
          }
        }else{
          const bowD=Math.hypot(fwd-rad*.22,side*.84);
          if(fwd>-rad*.25&&bowD>=rad*.88&&bowD<=rad+3.1){
            const heat=(1-(bowD-rad*.88)/Math.max(1,rad+3.1-rad*.88))*clamp((fwd+rad*.25)/(rad*1.25),0,1);
            if(heat>.58)grid[idx]=FIRE32[0];
            else if(heat>.38)grid[idx]=FIRE32[2];
            else if(heat>.22&&heat*1.6>bayer(x,y))grid[idx]=FIRE32[4];
            else if(heat>.11&&heat*2.0>bayer(x,y))grid[idx]=FIRE32[6];
          }
        }
      }
      frames.push(grid);
    }
    return{sz,cx,cy,frames};
  }

  function runMeteorApocalypse(){
    if(!A?.S)return;
    const S=A.S(),BS=A.BS;
    if(!S||S.isExpanded||!S.board||S.board.length<8)return;
    if(meteorAnim){cancelAnimationFrame(meteorAnim);meteorAnim=null}
    if(activeFxCv){activeFxCv.remove();activeFxCv=null}

    const b=A.getBoardEl();if(!b)return;
    const stage=b.parentElement||b;
    const cs=getComputedStyle(document.documentElement);
    const oldSq=parseFloat(cs.getPropertyValue('--sq-size'))||40;
    const oldSpr=parseFloat(cs.getPropertyValue('--spr-size'))||oldSq*.8;
    const tm=A.getMetrics?.(16),newSq=tm?tm.sq:oldSq*.5,newSpr=tm?tm.spr:oldSpr*.5,flip=S.myColor==='b'?-1:1;

    b.style.pointerEvents='none';
    const topCells=[],botCells=[],fogCells=[];
    const revealed=Array.from({length:16},()=>Array(8).fill(false));
    const revealStart=Array.from({length:16},()=>Array(8).fill(-1));
    const activeFogMask=Array.from({length:16},()=>Array(8).fill(false));
    let anyFog=false,lastSq=oldSq,lastSpr=oldSpr;

    function expandBoardOnImpact(){
      const nb=Array.from({length:16},()=>Array(8).fill(null));
      for(let r=0;r<8;r++)for(let c=0;c<8;c++){
        const p=S.board[r][c];if(!p)continue;
        const isB=BS&&BS.isBuilding(p.type);
        if(r<4)nb[p.color==='w'&&!isB?r+8:r][c]=p;else nb[p.color==='b'&&!isB?r:r+8][c]=p;
      }
      A.setFogMask(activeFogMask);
      S.board=nb;S.rows=16;S.isExpanded=true;
      A.saveLocalState();A.updateFogOfWar();A.render();A.updateUI();

      for(let i=0;i<b.children.length;i++){
        const sq=b.children[i],r=+sq.dataset.r,c=+sq.dataset.c,vr=S.myColor==='b'?15-r:r;
        const dxC=c-3.5,dyC=vr-7.5,it={sq,r,c,vr,dist:Math.hypot(dxC*.88,dyC*.82),ang:Math.atan2(dyC,dxC),cd:Math.abs(c-3.5)/3.5};
        if(r<4)topCells.push(it);
        else if(r>11)botCells.push(it);
        else{fogCells.push(it);sq.style.opacity='0';sq.style.transform='scale(.76)'}
      }
      const sp=4*oldSq*flip;
      for(const it of topCells)it.sq.style.transform=`translate3d(0,${sp.toFixed(2)}px,0)`;
      for(const it of botCells)it.sq.style.transform=`translate3d(0,${(-sp).toFixed(2)}px,0)`;
    }

    const stRc=stage.getBoundingClientRect(),cxScr=stRc.left+stRc.width*.5,cyScr=stRc.top+stRc.height*.5;
    const P=getP(),fxCv=document.createElement('canvas'),fx=fxCv.getContext('2d');
    fxCv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99999;image-rendering:pixelated;image-rendering:crisp-edges';
    const cw=fxCv.width=Math.ceil(innerWidth/P),ch=fxCv.height=Math.ceil(innerHeight/P);
    fx.imageSmoothingEnabled=false;document.body.appendChild(fxCv);activeFxCv=fxCv;

    const imgData=fx.createImageData(cw,ch),u32=new Uint32Array(imgData.data.buffer);
    const ix=Math.round(cxScr/P),iy=Math.round(cyScr/P),bRadPx=Math.max(26,Math.round(Math.hypot(4*newSq,8*newSq)/P));
    const sx0=Math.round(ix-Math.max(cw*.48,bRadPx*1.65)),sy0=Math.round(iy-Math.max(ch*.64,bRadPx*1.95));
    const dxF=ix-sx0,dyF=iy-sy0,fLen=Math.hypot(dxF,dyF)||1,ux=dxF/fLen,uy=dyF/fLen,pxv=-uy,pyv=ux;
    const mRad=clamp(Math.round(newSq*.44/P)+5,9,14),meteorSpr=bakeMeteorFrames(mRad,ux,uy);

    const fieldR=clamp(Math.round(bRadPx*1.45),52,118),fw=fieldR*2+1,fh=fieldR*2+1,fx0=ix-fieldR,fy0=iy-fieldR;
    const densF=new Float32Array(fw*fh),heatF=new Float32Array(fw*fh),holeF=new Float32Array(fw*fh);

    const cracks=[];
    for(let i=0;i<11;i++){
      const a=6.28318/11*i+(h01(i*17+3)-.5)*.38,len=Math.round(bRadPx*(.38+h01(i*29+5)*.46)),pts=[[0,0]];
      let x=0,y=0,ca=a;
      for(let s=1;s<=len;s+=2){ca+=(h01(i*71+s*13)-.5)*.48;x+=Math.cos(ca)*2;y+=Math.sin(ca)*2;pts.push([Math.round(x),Math.round(y)])}
      cracks.push({pts,w:i%3===0?2:1});
      if(pts.length>6){
        const bi=(pts.length*.45)|0,bPts=[pts[bi]];
        let bx=pts[bi][0],by=pts[bi][1],ba=ca+(i%2===0?.65:-.65);
        for(let s=1,bl=Math.round(len*.38);s<=bl;s+=2){ba+=(h01(i*113+s*19)-.5)*.45;bx+=Math.cos(ba)*2;by+=Math.sin(ba)*2;bPts.push([Math.round(bx),Math.round(by)])}
        cracks.push({pts:bPts,w:1});
      }
    }

    const blastPuffs=[],trailPuffs=[],sparks=[],debris=[],cinders=[],fogPuffs=[];
    const put32=(x,y,c)=>{const qx=x|0,qy=y|0;if(qx>=0&&qx<cw&&qy>=0&&qy<ch)u32[qy*cw+qx]=c};
    const putRect32=(x,y,rw,rh,c)=>{
      const x0=Math.max(0,x|0),y0=Math.max(0,y|0),x1=Math.min(cw,x0+rw),y1=Math.min(ch,y0+rh);
      for(let py=y0;py<y1;py++)for(let px=x0,o=py*cw;px<x1;px++)u32[o+px]=c;
    };
    const drawDiscDither=(cx,cy,r,col,dens)=>{
      if(r<=.4||dens<=.01)return;
      const ri=Math.ceil(r),yMin=Math.max(0,Math.floor(cy-ri)),yMax=Math.min(ch-1,Math.ceil(cy+ri)),xMin=Math.max(0,Math.floor(cx-ri)),xMax=Math.min(cw-1,Math.ceil(cx+ri));
      for(let py=yMin;py<=yMax;py++)for(let px=xMin,dy=py-cy,o=py*cw;px<=xMax;px++){
        const d=Math.hypot(px-cx,dy);if(d<=r&&(1-d/r)*dens>bayer(px,py))u32[o+px]=col;
      }
    };
    const drawShadedPuff=(cx,cy,r,pal,prog,isHot)=>{
      const ri=Math.ceil(r);if(ri<1)return;
      const yMin=Math.max(0,Math.floor(cy-ri)),yMax=Math.min(ch-1,Math.ceil(cy+ri)),xMin=Math.max(0,Math.floor(cx-ri)),xMax=Math.min(cw-1,Math.ceil(cx+ri));
      const fade=1-smooth(clamp((prog-.55)/.45,0,1));
      for(let py=yMin;py<=yMax;py++)for(let px=xMin,dy=py-cy,o=py*cw;px<=xMax;px++){
        const dx=px-cx,d=Math.hypot(dx,dy);if(d>r)continue;
        if(fade<.95&&fade*(1-d/r+.55)<bayer(px,py))continue;
        if(d>r-1.05&&!isHot){u32[o+px]=pal[pal.length-1];continue}
        const lit=(-dx*.55-dy*.65)/Math.max(1,r);
        u32[o+px]=pal[clamp(Math.floor((prog*.68+.28-lit*.32)*pal.length),0,pal.length-1)];
      }
    };

    const T_OMEN=.52,T_HIT=1.70,T_HITSTOP=.14,T_END=4.35;
    let stageHit=0,trailAcc=0,lastTs=performance.now();
    const t0=lastTs;

    function spawnBurstWave(w){
      if(w===1){
        for(let i=0;i<16;i++){const a=6.28318/16*i+(Math.random()-.5)*.28,sp=.55+Math.random()*1.65;blastPuffs.push({x:ix+Math.cos(a)*2,y:iy+Math.sin(a)*2,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-.12,r0:3.5+Math.random()*2.5,maxR:10.5+Math.random()*7.5,temp:1.45+Math.random()*.45,cool:.52+Math.random()*.18,drag:.925,lift:-.014,age:0,dur:1.35+Math.random()*.65})}
        for(let i=0;i<7;i++){const sp=(Math.random()-.5)*6;blastPuffs.push({x:ix+sp,y:iy-i*1.6,vx:sp*.04,vy:-(.65+i*.22+Math.random()*.35),r0:4+Math.random()*2,maxR:12+Math.random()*6,temp:1.55-i*.08,cool:.46+Math.random()*.14,drag:.94,lift:-.022,age:0,dur:1.65+Math.random()*.65})}
        for(let i=0;i<64;i++){const a=Math.random()*6.28318,sp=1.8+Math.pow(Math.random(),.7)*5.2;sparks.push({x:ix+(Math.random()-.5)*4,y:iy+(Math.random()-.5)*4,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-.35,age:0,dur:.38+Math.random()*.58,len:1.8+Math.random()*2.4})}
        for(let i=0;i<32;i++){const a=6.28318/32*i+(Math.random()-.5)*.26,sp=1.1+Math.random()*3.3;debris.push({x:ix+(Math.random()-.5)*4,y:iy+(Math.random()-.5)*4,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-1.35-Math.random()*.8,floorY:iy+Math.sin(a)*(bRadPx*(.35+Math.random()*.75))+8,bounced:false,sz:i%3===0?2:1,hot:i%4!==0,age:0,dur:1.15+Math.random()*.85})}
      }else if(w===2){
        for(let i=0;i<24;i++){const a=6.28318/24*i+(Math.random()-.5)*.2,sp=1.95+Math.random()*.95;blastPuffs.push({x:ix+Math.cos(a)*4,y:iy+Math.sin(a)*4,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,r0:3.2+Math.random()*2.2,maxR:9.5+Math.random()*6.2,temp:.92+Math.random()*.36,cool:.72+Math.random()*.22,drag:.942,lift:-.006,age:0,dur:1.15+Math.random()*.55})}
      }else if(w===3){
        for(let i=0;i<14;i++){const a=6.28318/14*i+(Math.random()-.5)*.3,sp=.55+Math.random()*1.15;blastPuffs.push({x:ix+Math.cos(a)*6,y:iy+Math.sin(a)*6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-.28,r0:4.5+Math.random()*2.5,maxR:14+Math.random()*7,temp:.42+Math.random()*.22,cool:.65,drag:.95,lift:-.018,age:0,dur:1.75+Math.random()*.75})}
        for(let i=0;i<36;i++){const a=Math.random()*6.28318,dist=Math.random()*bRadPx*.65;cinders.push({x:ix+Math.cos(a)*dist,y:iy+Math.sin(a)*dist,vx:(Math.random()-.5)*.22,vy:-(.18+Math.random()*.32),ph:Math.random()*6.283,age:0,dur:1.6+Math.random()*1.2})}
      }
    }

    function renderBlastField(dt){
      if(!blastPuffs.length)return;
      let minX=fw,minY=fh,maxX=-1,maxY=-1;
      const step60=dt*60;
      for(let i=blastPuffs.length-1;i>=0;i--){
        const p=blastPuffs[i];p.age+=dt;
        if(p.age>=p.dur){blastPuffs.splice(i,1);continue}
        const df=Math.pow(p.drag,step60);
        p.x+=p.vx*step60;p.y+=p.vy*step60;p.vx*=df;p.vy=p.vy*df+p.lift*step60;
        const r=lerp(p.r0,p.maxR,easeOut3(Math.min(1,p.age/p.dur*1.35))),ri=Math.ceil(r)+1,lx=p.x-fx0,ly=p.y-fy0;
        const x0=Math.max(1,Math.floor(lx-ri)),x1=Math.min(fw-2,Math.ceil(lx+ri)),y0=Math.max(1,Math.floor(ly-ri)),y1=Math.min(fh-2,Math.ceil(ly+ri));
        if(x0>x1||y0>y1)continue;
        if(x0<minX)minX=x0;if(x1>maxX)maxX=x1;if(y0<minY)minY=y0;if(y1>maxY)maxY=y1;
      }
      if(minX>maxX||minY>maxY)return;
      for(let y=minY-1;y<=maxY+1;y++)for(let x=minX-1,o=y*fw;x<=maxX+1;x++){const k=o+x;densF[k]=heatF[k]=holeF[k]=0}

      for(const p of blastPuffs){
        const u=p.age/p.dur,r=lerp(p.r0,p.maxR,easeOut3(Math.min(1,u*1.35))),invR2=1/Math.max(1,r*r);
        const ld=1-smooth(clamp((u-.62)/.38,0,1)),ct=Math.max(0,p.temp*Math.pow(1-u,p.cool*2.1)),es=smooth(clamp((u-.44)/.52,0,1))*1.15;
        const lx=p.x-fx0,ly=p.y-fy0,ri=Math.ceil(r),ex=lx+r*.12,ey=ly+r*.14,er=r*.68,er2=er*er;
        const x0=Math.max(minX,Math.floor(lx-ri)),x1=Math.min(maxX,Math.ceil(lx+ri)),y0=Math.max(minY,Math.floor(ly-ri)),y1=Math.min(maxY,Math.ceil(ly+ri));
        for(let y=y0;y<=y1;y++)for(let x=x0,dy=y-ly,dy2=dy*dy,o=y*fw;x<=x1;x++){
          const dx=x-lx,d2=dx*dx+dy2;if(d2>=r*r)continue;
          const w=1-d2*invR2,dv=w*w*1.35*ld,k=o+x;
          densF[k]+=dv;heatF[k]+=dv*ct;
          if(es>.02){const ed2=(x-ex)*(x-ex)+(y-ey)*(y-ey);if(ed2<er2){const ew=1-ed2/er2;holeF[k]+=ew*ew*es*.88}}
        }
      }

      const th=.26;
      for(let y=minY;y<=maxY;y++){
        const py=fy0+y;if(py<0||py>=ch)continue;
        for(let x=minX,o=y*fw,so=py*cw;x<=maxX;x++){
          const px=fx0+x;if(px<0||px>=cw)continue;
          const k=o+x,d=densF[k]-holeF[k];if(d<th)continue;
          const h=heatF[k]/Math.max(.22,densF[k]);
          if(densF[k-1]-holeF[k-1]<th||densF[k+1]-holeF[k+1]<th||densF[k-fw]-holeF[k-fw]<th||densF[k+fw]-holeF[k+fw]<th){
            u32[so+px]=h>.72?FIRE32[3]:h>.40?FIRE32[5]:h>.20?FIRE32[6]:OUT32;continue;
          }
          const thr=bayer(px,py),gx=densF[k+1]-densF[k-1],gy=densF[k+fw]-densF[k-fw];
          if(h>.28){
            const sc=(1-clamp((clamp(h+(-gx*.45-gy*.55)*.14,0,1.35)-.28)/1.02,0,1))*6.6,lo=Math.min(6,sc|0);
            u32[so+px]=FIRE32[sc-lo>thr?Math.min(6,lo+1):lo];
          }else{
            const gl=Math.hypot(gx,gy)||1,nx=-gx/gl,ny=-gy/gl,skyLit=-nx*.58-ny*.81;
            const toCx=ix-px,toCy=iy-py,cDist=Math.hypot(toCx,toCy)||1;
            const uf=clamp((nx*(toCx/cDist)+ny*(toCy/cDist))*1.1,0,1)*clamp(1-cDist/(bRadPx*.95),0,1)*(h*4.2);
            if(uf>.38&&uf>thr*.75)u32[so+px]=uf>.72?FIRE32[4]:FIRE32[5];
            else if(h>.17&&h*3.2>thr)u32[so+px]=FIRE32[6];
            else{const sc=clamp(.52-skyLit*.42-(d-.35)*.12,0,1)*6.2,lo=Math.min(6,sc|0);u32[so+px]=SMOKE32[sc-lo>thr?Math.min(6,lo+1):lo]}
          }
        }
      }
    }

    (function loop(now){
      const dt=Math.min(.045,(now-lastTs)*.001);lastTs=now;
      const el=(now-t0)*.001,step60=dt*60;
      u32.fill(0);

      const vig=el<T_HIT?smooth(el/.55)*.56:(1-smooth((el-T_HIT)/1.65))*.50;
      if(vig>.02){
        const vxE=Math.round(cw*.22),vyE=Math.round(ch*.22);
        for(let py=0;py<ch;py++){
          const dyE=py<vyE?1-py/vyE:py>ch-1-vyE?1-(ch-1-py)/vyE:0,o=py*cw;
          for(let px=0;px<cw;px++){
            const dxE=px<vxE?1-px/vxE:px>cw-1-vxE?1-(cw-1-px)/vxE:0,e=Math.max(dxE,dyE);
            if(e>0&&e*e*vig>bayer(px,py))u32[o+px]=VIGN32;
          }
        }
      }

      if(el<T_HIT){
        const omenU=smooth(el/T_OMEN);
        let shX=0,shY=0,fallE=0;
        if(el>=T_OMEN){
          const u=clamp((el-T_OMEN)/(T_HIT-T_OMEN),0,1);
          fallE=Math.pow(u,2.35)*.62+Math.pow(u,4.2)*.38;
          if(u>.52){const tr=Math.pow((u-.52)/.48,2.2);shX=Math.sin(el*38)*tr*2.2+Math.cos(el*23)*tr*1.1;shY=Math.cos(el*34)*tr*1.8}
        }
        stage.style.transform=(shX||shY)?`translate3d(${shX.toFixed(2)}px,${shY.toFixed(2)}px,0)`:'';
        const shR=lerp(2.5,mRad*1.42,omenU*.22+fallE*.78);
        drawDiscDither(ix,iy,shR,SHADOW32,lerp(.12,.82,omenU*.25+fallE*.75));
        if(fallE>.36){
          const hg=(fallE-.36)/.64;
          drawDiscDither(ix,iy,shR*.72,FIRE32[5],hg*.68);
          if(hg>.45)drawDiscDither(ix,iy,shR*.38,FIRE32[3],(hg-.45)*1.15);
        }
        if(el>T_OMEN*.45&&el<T_OMEN&&Math.random()<.45){
          const p0=Math.random()*.18;
          sparks.push({x:lerp(sx0,ix,p0)+(Math.random()-.5)*8,y:lerp(sy0,iy,p0)+(Math.random()-.5)*8,vx:ux*(1.8+Math.random()*1.4),vy:uy*(1.8+Math.random()*1.4),age:0,dur:.28+Math.random()*.22,len:2.2});
        }
        if(el>=T_OMEN){
          const u=clamp((el-T_OMEN)/(T_HIT-T_OMEN),0,1),mx=lerp(sx0,ix,fallE),my=lerp(sy0,iy,fallE);
          trailAcc+=dt*(42+u*68);
          while(trailAcc>=1){
            trailAcc-=1;
            const side=(Math.random()*2-1)*mRad*.68,back=mRad*.55+Math.random()*mRad*.75,hot=Math.abs(side)<mRad*.48&&Math.random()<.72;
            trailPuffs.push({x:mx-ux*back+pxv*side,y:my-uy*back+pyv*side,vx:-ux*(.35+Math.random()*.85)+pxv*side*.03,vy:-uy*(.35+Math.random()*.85)+pyv*side*.03-.04,r0:hot?1.8+Math.random()*1.8:2.2+Math.random()*2.2,maxR:hot?4+Math.random()*2.5:6.2+Math.random()*3.8,age:0,dur:hot?.24+Math.random()*.18:.55+Math.random()*.35,hot});
            if(Math.random()<.65)sparks.push({x:mx-ux*mRad*.3+pxv*(Math.random()*2-1)*mRad*.9,y:my-uy*mRad*.3+pyv*(Math.random()*2-1)*mRad*.9,vx:-ux*(.9+Math.random()*2.2)+pxv*(Math.random()-.5)*1.2,vy:-uy*(.9+Math.random()*2.2)+pyv*(Math.random()-.5)*1.2,age:0,dur:.22+Math.random()*.28,len:1.6+Math.random()*1.8});
          }
          for(let i=trailPuffs.length-1;i>=0;i--){
            const tp=trailPuffs[i];tp.age+=dt;if(tp.age>=tp.dur){trailPuffs.splice(i,1);continue}
            tp.x+=tp.vx*step60;tp.y+=tp.vy*step60;tp.vx*=Math.pow(.95,step60);tp.vy*=Math.pow(.95,step60);
            const pu=tp.age/tp.dur;drawShadedPuff(tp.x,tp.y,lerp(tp.r0,tp.maxR,easeOut3(pu)),tp.hot?FIRE32:SMOKE32,pu,tp.hot);
          }
          drawDiscDither(mx-ux*2,my-uy*2,mRad*2.15,FIRE32[6],.34+.18*u);
          drawDiscDither(mx+ux*1.5,my+uy*1.5,mRad*1.48,FIRE32[4],.46+.22*u);
          const sprGrid=meteorSpr.frames[((el*7.5)|0)%meteorSpr.frames.length],ox=Math.round(mx-meteorSpr.cx),oy=Math.round(my-meteorSpr.cy);
          for(let y=0;y<meteorSpr.sz;y++){
            const py=oy+y;if(py<0||py>=ch)continue;
            for(let x=0,o=py*cw,so=y*meteorSpr.sz;x<meteorSpr.sz;x++){const c=sprGrid[so+x];if(c){const px=ox+x;if(px>=0&&px<cw)u32[o+px]=c}}
          }
        }
      }else{
        const it=el-T_HIT;
        if(stageHit<1){stageHit=1;expandBoardOnImpact()}
        if(stageHit<2&&it>=T_HITSTOP*.42){stageHit=2;spawnBurstWave(1)}
        if(stageHit<3&&it>=T_HITSTOP+.04){stageHit=3;spawnBurstWave(2)}
        if(stageHit<4&&it>=T_HITSTOP+.16){stageHit=4;spawnBurstWave(3)}

        for(let i=trailPuffs.length-1;i>=0;i--){
          const tp=trailPuffs[i];tp.age+=dt;if(tp.age>=tp.dur){trailPuffs.splice(i,1);continue}
          tp.x+=tp.vx*step60;tp.y+=tp.vy*step60;tp.vx*=Math.pow(.94,step60);tp.vy*=Math.pow(.94,step60);
          const pu=tp.age/tp.dur;drawShadedPuff(tp.x,tp.y,lerp(tp.r0,tp.maxR,easeOut3(pu)),tp.hot?FIRE32:SMOKE32,pu,tp.hot);
        }

        let camX=0,camY=0;
        if(it<T_HITSTOP){
          const punch=1-smooth(it/T_HITSTOP);
          camX=ux*9*punch+Math.sin(it*135)*5*punch;camY=uy*9*punch+Math.cos(it*120)*5*punch;
        }else{
          const wt=it-T_HITSTOP,camP=clamp(wt/1.55,0,1),camE=1-Math.pow(1-camP,3.6);
          const curSq=camP>=1?newSq:lerp(oldSq,newSq,camE),curSpr=camP>=1?newSpr:lerp(oldSpr,newSpr,camE);
          let szCh=false;
          if(curSq!==lastSq||curSpr!==lastSpr){
            lastSq=curSq;lastSpr=curSpr;szCh=true;
            const rs=document.documentElement.style;
            rs.setProperty('--sq-size',(camP>=1?newSq:+curSq.toFixed(2))+'px');
            rs.setProperty('--spr-size',(camP>=1?newSpr:+curSpr.toFixed(2))+'px');
          }
          const bs=4*curSq*flip,env=Math.exp(-wt*2.85);
          camX=(Math.sin(wt*21)*9.5+Math.cos(wt*12.5)*5.2+ux*8.5*Math.exp(-wt*5.5))*env;
          camY=(Math.cos(wt*18.5)*10.5+Math.sin(wt*10.5)*4.5+uy*8.5*Math.exp(-wt*5.5))*env;

          const updateHalf=(list,sign)=>{
            for(const item of list){
              const su=clamp((wt-Math.pow(item.cd,1.35)*.22)/.92,0,1);
              const splitY=(1-(easeOutQuint(su)+Math.sin(su*Math.PI)*.035*(1-su)))*bs*sign;
              const ft=wt-item.dist/7.2;
              let ws=1,wx=0,wy=0;
              if(ft>-.15&&ft<1.15){
                const amp=(Math.exp(-Math.pow((ft-.14)/.22,2))-Math.exp(-Math.pow((ft-.50)/.28,2))*.22)*Math.max(.35,1-item.dist*.075);
                ws=1+amp*.105;wx=Math.cos(item.ang)*amp*curSq*.24;wy=Math.sin(item.ang)*amp*curSq*.24;
              }
              const ty=splitY+wy;
              if(Math.abs(wx)<.05&&Math.abs(ty)<.05&&Math.abs(ws-1)<=.002){if(item.sq.style.transform)item.sq.style.transform=''}
              else item.sq.style.transform=Math.abs(ws-1)>.002?`translate3d(${wx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${ws.toFixed(4)})`:`translate3d(${wx.toFixed(2)}px,${ty.toFixed(2)}px,0)`;
            }
          };
          updateHalf(topCells,1);updateHalf(botCells,-1);

          let needFog=false;
          for(const item of fogCells){
            const {r,c}=item;
            if(!revealed[r][c]&&wt>=.10+Math.pow(item.dist,1.15)*.115){
              revealed[r][c]=true;revealStart[r][c]=wt;activeFogMask[r][c]=true;anyFog=true;needFog=true;
              const fxP=(cxScr+camX+(c-3.5)*curSq)/P,fyP=(cyScr+camY+(item.vr-7.5)*curSq)/P;
              for(let k=0;k<3;k++){const a=Math.random()*6.28318,sp=.18+Math.random()*.42;fogPuffs.push({x:fxP+(Math.random()-.5)*4,y:fyP+(Math.random()-.5)*4,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-.1,r0:1.6+Math.random()*1.4,maxR:4.5+Math.random()*2.5,age:0,dur:.55+Math.random()*.35})}
            }
            if(revealed[r][c]){
              const ru=clamp((wt-revealStart[r][c])/.46,0,1);
              if(ru<1){
                item.sq.style.opacity=smoother(ru).toFixed(3);
                item.sq.style.transform=`translate3d(0,${((1-easeOut3(ru))*curSq*.18*Math.sign(item.vr-7.5||1)).toFixed(2)}px,0) scale(${(.76+.24*easeOut4(ru)+Math.sin(ru*Math.PI)*.045).toFixed(4)})`;
              }else if(item.sq.style.opacity!=='1'){item.sq.style.opacity='1';item.sq.style.transform=''}
            }
          }
          if(needFog||(szCh&&anyFog))A.rebuildFog();
        }
        stage.style.transform=(Math.abs(camX)>.05||Math.abs(camY)>.05)?`translate3d(${camX.toFixed(2)}px,${camY.toFixed(2)}px,0)`:'';

        if(it<2.15){
          const crkG=easeOut4(clamp(it/.26,0,1)),coolU=clamp((it-.12)/2.03,0,1),vis=1-smooth(clamp((coolU-.35)/.65,0,1));
          const cCol=FIRE32[clamp(Math.floor(coolU*6.5),0,6)],sCol=FIRE32[clamp(Math.floor(coolU*7.2),1,7)];
          drawDiscDither(ix,iy,mRad*1.32*Math.min(1,it*7+.35),OUT32,vis*.92);
          drawDiscDither(ix,iy,mRad*.78,cCol,vis*.95);
          for(const cr of cracks){
            const pts=cr.pts,lim=Math.min(pts.length,Math.ceil(pts.length*crkG));
            for(let j=1;j<lim;j++){
              const px0=ix+pts[j][0],py0=iy+pts[j][1];
              if(vis+.18>bayer(px0,py0)){putRect32(px0,py0,cr.w,cr.w,j<lim*.42?cCol:sCol);if(cr.w>1&&vis>.35)put32(px0+1,py0+1,OUT32)}
            }
          }
        }
        renderBlastField(dt);
        if(it<.26){
          if(it<.075){
            const coreR=lerp(mRad*1.2,bRadPx*.78,easeOut3(it/.075)),armL=Math.round(bRadPx*1.05*(1-it/.09));
            drawDiscDither(ix,iy,coreR,FIRE32[1],1.15);drawDiscDither(ix,iy,coreR*.62,FIRE32[0],1.4);
            for(let d=0;d<armL;d++){
              const wa=Math.max(1,Math.round((1-d/armL)*4)),col=d<armL*.55?FIRE32[0]:FIRE32[2];
              putRect32(ix-d,iy-(wa>>1),1,wa,col);putRect32(ix+d,iy-(wa>>1),1,wa,col);
              putRect32(ix-(wa>>1),iy-d,wa,1,col);putRect32(ix-(wa>>1),iy+d,wa,1,col);
            }
          }else{
            const su=(it-.075)/.185,flR=lerp(bRadPx*.74,mRad*1.3,smooth(su));
            drawDiscDither(ix,iy,flR,su<.45?FIRE32[2]:FIRE32[4],(1-su)*.85);
            if(su<.55)drawDiscDither(ix,iy,flR*.52,FIRE32[0],(1-su*1.7)*.95);
          }
        }
      }

      for(let i=fogPuffs.length-1;i>=0;i--){
        const fp=fogPuffs[i];fp.age+=dt;if(fp.age>=fp.dur){fogPuffs.splice(i,1);continue}
        fp.x+=fp.vx*step60;fp.y+=fp.vy*step60;fp.vx*=Math.pow(.94,step60);fp.vy*=Math.pow(.94,step60);
        const u=fp.age/fp.dur;drawShadedPuff(fp.x,fp.y,lerp(fp.r0,fp.maxR,easeOut3(u)),FOG32,u,false);
      }
      for(let i=debris.length-1;i>=0;i--){
        const d=debris[i];d.age+=dt;if(d.age>=d.dur){debris.splice(i,1);continue}
        d.x+=d.vx*step60;d.y+=d.vy*step60;d.vx*=Math.pow(.975,step60);d.vy+=.105*step60;
        if(!d.bounced&&d.y>=d.floorY&&d.vy>0){d.bounced=true;d.y=d.floorY;d.vy=-d.vy*.38;d.vx*=.62;trailPuffs.push({x:d.x,y:d.y,vx:0,vy:-.08,r0:1.2,maxR:2.8,age:0,dur:.28,hot:false})}
        const u=d.age/d.dur;
        if(d.hot&&u<.55&&Math.random()<.42)sparks.push({x:d.x,y:d.y,vx:-d.vx*.15,vy:-.12,age:0,dur:.16,len:1});
        putRect32(d.x,d.y,d.sz,d.sz,d.hot&&u<.35?FIRE32[3]:d.hot&&u<.65?FIRE32[5]:ROCK32[2]);
        if(d.sz>1)put32(d.x+1,d.y+1,ROCK32[0]);
      }
      for(let i=sparks.length-1;i>=0;i--){
        const sp=sparks[i];sp.age+=dt;if(sp.age>=sp.dur){sparks.splice(i,1);continue}
        const px0=sp.x,py0=sp.y;sp.x+=sp.vx*step60;sp.y+=sp.vy*step60;sp.vx*=Math.pow(.91,step60);sp.vy=sp.vy*Math.pow(.91,step60)+.03*step60;
        const u=sp.age/sp.dur;put32(sp.x,sp.y,FIRE32[clamp(Math.floor(u*7.2),0,7)]);
        if(u<.55&&sp.len>1.2)put32((sp.x+px0)*.5,(sp.y+py0)*.5,FIRE32[clamp(Math.floor(u*7.2)+2,1,7)]);
      }
      for(let i=cinders.length-1;i>=0;i--){
        const ci=cinders[i];ci.age+=dt;if(ci.age>=ci.dur){cinders.splice(i,1);continue}
        ci.x+=ci.vx*step60+Math.sin(el*3.2+ci.ph)*.09*step60;ci.y+=ci.vy*step60;
        const u=ci.age/ci.dur,fl=.5+.5*Math.sin(el*14+ci.ph);
        if(u>.72&&fl<.45)continue;
        put32(ci.x,ci.y,fl>.7&&u<.5?FIRE32[2]:u<.55?FIRE32[4]:FIRE32[6]);
      }

      fx.putImageData(imgData,0,0);
      if(el>=T_END&&!(blastPuffs.length||trailPuffs.length||sparks.length||debris.length||cinders.length||fogPuffs.length)){
        fxCv.remove();if(activeFxCv===fxCv)activeFxCv=null;
        stage.style.transform='';b.style.pointerEvents='';A.setFogMask(null);A.rebuildFog();
        for(const sq of b.children){sq.style.transform='';sq.style.opacity=''}
        meteorAnim=null;return;
      }
      meteorAnim=requestAnimationFrame(loop);
    })(t0);
  }

  function triggerLocal(){
    if(consumed)return;
    const S=A?.S?.();if(S&&(S.gameOver||S.isExpanded))return;
    if(isLocked()){shakeT=.28;startShake();A?.showToast?.('Апокалипсис можно вызвать только в свой ход');return}
    consumed=true;updateUI();A?.sendNet?.({type:'apogee_trigger',apocId:'meteor_shower'});runMeteorApocalypse();
  }

  function onRemoteTrigger(d){
    const S=A?.S?.();if(!S||S.isExpanded)return;
    consumed=true;updateUI();(APOCALYPSES[d?.apocId]||APOCALYPSES.meteor_shower).run();
  }

  function attachBtn(){
    if(!btn)return;
    const dock=document.getElementById('build-dock');
    if(dock&&btn.parentElement!==dock)dock.prepend(btn);
  }

  function updateUI(){
    attachBtn();if(!btn)return;
    const S=A?.S?.(),hide=consumed||Boolean(S&&S.isExpanded),locked=isLocked();
    btn.classList.toggle('hidden',hide);btn.classList.toggle('locked',locked);
    if(hide){stopShake();stopHoverAnim()}
    else{if(locked)stopHoverAnim();measureBtn();paintBtn();if(hover&&!pressed&&!locked)startHoverAnim()}
  }

  function reset(){
    if(meteorAnim){cancelAnimationFrame(meteorAnim);meteorAnim=null}
    if(activeFxCv){activeFxCv.remove();activeFxCv=null}
    stopShake();stopHoverAnim();
    const b=A?.getBoardEl?.();
    if(b){b.style.pointerEvents='';b.style.removeProperty('--spr-size');if(b.parentElement){b.parentElement.style.transform='';b.parentElement.style.transformOrigin=''}}
    consumed=false;hover=0;pressed=0;updateUI();
  }

  function syncFromState(){const S=A?.S?.();if(S&&S.isExpanded){consumed=true;updateUI()}else if(consumed)reset();else updateUI()}

  function mount(){
    if(mounted||!document.body)return;
    mounted=true;
    if(!document.getElementById('apocalypse-styles')){const s=document.createElement('style');s.id='apocalypse-styles';s.textContent=CSS;document.head.appendChild(s)}
    btn=document.createElement('button');btn.id='apoc-btn';btn.type='button';
    btn.innerHTML='<canvas class="ap-bg"></canvas><span class="ap-lbl">АПОКАЛИПСИС</span>';
    bgCv=btn.firstElementChild;bgCtx=bgCv.getContext('2d');bgCtx.imageSmoothingEnabled=false;
    btn.addEventListener('pointerenter',()=>{hover=1;paintBtn();startHoverAnim()});
    btn.addEventListener('pointerleave',()=>{hover=0;pressed=0;stopHoverAnim();paintBtn()});
    btn.addEventListener('pointerdown',()=>{if(!isLocked()){pressed=1;stopHoverAnim();paintBtn()}});
    btn.addEventListener('pointerup',()=>{pressed=0;paintBtn();startHoverAnim()});
    btn.addEventListener('pointercancel',()=>{pressed=0;hover=0;stopHoverAnim();paintBtn()});
    btn.addEventListener('blur',()=>{pressed=0;hover=0;stopHoverAnim();paintBtn()});
    btn.addEventListener('click',triggerLocal);
    addEventListener('resize',()=>{if(btn&&!btn.classList.contains('hidden')){measureBtn();paintBtn()}});
    attachBtn();updateUI();
    requestAnimationFrame(()=>{if(btn&&!btn.classList.contains('hidden')){measureBtn();paintBtn()}});
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();

  window.ApocalypseSystem={init(api){A=api;mount();attachBtn();updateUI()},isAnimating:()=>Boolean(meteorAnim),updateUI,reset,syncFromState,onRemoteTrigger,roll:triggerLocal,APOCALYPSES};
})();