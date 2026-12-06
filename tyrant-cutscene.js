(function(){
  'use strict';
  const GO_L=['.........##.#','..........#.#','.########....','.#########...','........##...','........##...','........##...','........##...','.#########...','.#########...','..#######....'],
  GO_M=['.......#.#','........#.','.######...','.#######..','......##..','......##..','.#######..','.######...'],
  GO_S=['.....##','.####..','....#..','....#..','.####..'],
  CRACK16=['....H.DS...H....','.HH.M.DS..HMH...','HMMM..DS..MMMH..','.M.DD.DS.DD.M...','..SDDDDSDDDS.HH.','HHSDDGDDGDDDSMMH','M.SDDGGGGDDDS.M.','DDSDGGDDGGDDSDD.','SDDDGDDDDGDDDSDS','.MSDDGGGGDDDS..H','HMMSDDGDDGDDDSMM','..SDDDDHSDDDS..H','..SDD.DH.SDD.HM.','.HMM..DH..SMMMH.','..MH..DH...MMH..','......DH........'],
  FB_KING=['.......##.......','......#OO#......','.....######.....','......#OO#......','....###OO###....','...#OO#OO#OO#...','...#OOOOOOOO#...','....#OOOOOO#....','.....#OOOO#.....','.....#OOOO#.....','....#OOOOOO#....','....#OOOOOO#....','...#OOOOOOOO#...','..#OOOOOOOOOO#..','..############..','................'],
  PALS={light:{hi:'#efeae0',mid:'#b0a99d',sh:'#706a61',pit:'#120f1a'},dark:{hi:'#8b96a6',mid:'#4b535e',sh:'#2b303a',pit:'#0a0810'},fog_light:{hi:'#4b4569',mid:'#231f33',sh:'#151221',pit:'#07050c'},fog_dark:{hi:'#3a3454',mid:'#181526',sh:'#0e0c17',pit:'#05040a'}};

  let activeCleanup=null;
  const c01=v=>v<0?0:v>1?1:v,
  easeSnap=u=>u<=0?0:u>=1?1:1+2.15*Math.pow(u-1,3)+1.15*Math.pow(u-1,2),
  tilePal=sq=>!sq?PALS.dark:sq.classList.contains('fog')?(sq.classList.contains('light')?PALS.fog_light:PALS.fog_dark):(sq.classList.contains('light')?PALS.light:PALS.dark);

  function hslHex(h,s,l){
    s/=100;l/=100;
    const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1))),hx=x=>Math.round(x*255).toString(16).padStart(2,'0');
    return'#'+hx(f(0))+hx(f(8))+hx(f(4));
  }

  function findSq(b,r,c){
    if(!b)return null;
    for(let i=0;i<b.children.length;i++){const sq=b.children[i];if(+sq.dataset.r===r&&+sq.dataset.c===c)return sq}
    return null;
  }

  function mkFallback(){
    const c=document.createElement('canvas');c.width=16;c.height=16;const g=c.getContext('2d');
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const ch=FB_KING[y][x];
      if(ch==='#'){g.fillStyle='#000';g.fillRect(x,y,1,1)}
      else if(ch==='O'){g.fillStyle='#fff';g.fillRect(x,y,1,1)}
    }
    return c;
  }

  function tintSpr(src,fill,outCol,glint){
    const w=src.naturalWidth||src.width||16,h=src.naturalHeight||src.height||16,
    c1=document.createElement('canvas');c1.width=w;c1.height=h;
    const g1=c1.getContext('2d');g1.imageSmoothingEnabled=false;
    g1.drawImage(src,0,0,w,h);g1.globalCompositeOperation='multiply';g1.fillStyle=fill;g1.fillRect(0,0,w,h);
    g1.globalCompositeOperation='destination-in';g1.drawImage(src,0,0,w,h);
    const out=document.createElement('canvas');out.width=w;out.height=h;
    const go=out.getContext('2d');go.imageSmoothingEnabled=false;go.drawImage(c1,0,0);
    if(outCol&&outCol!=='#000000'){
      const c2=document.createElement('canvas');c2.width=w;c2.height=h;
      const g2=c2.getContext('2d');g2.imageSmoothingEnabled=false;
      g2.fillStyle='#fff';g2.fillRect(0,0,w,h);g2.globalCompositeOperation='difference';g2.drawImage(src,0,0,w,h);
      g2.globalCompositeOperation='multiply';g2.fillStyle=outCol;g2.fillRect(0,0,w,h);
      g2.globalCompositeOperation='destination-in';g2.drawImage(src,0,0,w,h);
      go.globalCompositeOperation='lighter';go.drawImage(c2,0,0);
      go.globalCompositeOperation='destination-in';go.drawImage(src,0,0,w,h);
    }
    if(typeof glint==='number'){
      const n=parseInt(fill.slice(1),16),mr=Math.round(((n>>16)&255)*.58+255*.42),mg=Math.round(((n>>8)&255)*.58+255*.42),mb=Math.round((n&255)*.58+255*.42);
      go.globalCompositeOperation='source-atop';go.fillStyle=`rgb(${mr},${mg},${mb})`;
      const band=Math.round(glint*(w+h+6))-h-2;
      for(let y=0;y<h;y++)go.fillRect(band+y,y,2,1);
      go.globalCompositeOperation='source-over';
    }
    return out;
  }

  function silSpr(src,col){
    const w=src.naturalWidth||src.width||16,h=src.naturalHeight||src.height||16,c=document.createElement('canvas');
    c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
    g.drawImage(src,0,0,w,h);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,w,h);
    return c;
  }

  function pxLine(ctx,x0,y0,x1,y1,col,sz){
    x0|=0;y0|=0;x1|=0;y1|=0;
    const dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;
    let err=dx-dy;ctx.fillStyle=col;
    for(let n=0;n<2000;n++){
      ctx.fillRect(x0,y0,sz,sz);if(x0===x1&&y0===y1)break;
      const e2=err<<1;if(e2>-dy){err-=dy;x0+=sx}if(e2<dx){err+=dx;y0+=sy}
    }
  }

  function drawWave(ctx,cx,cy,half,col,inner,thick,prog){
    cx|=0;cy|=0;half|=0;if(half<2)return;
    const x0=cx-half,y0=cy-half,len=half*2+1,gap=prog>.35?Math.max(2,Math.round(len*((prog-.35)*1.1))):0;
    const box=(bx,by,bl,t,c,g)=>{
      ctx.fillStyle=c;
      if(!g){ctx.fillRect(bx,by,bl,t);ctx.fillRect(bx,by+bl-t,bl,t);ctx.fillRect(bx,by,t,bl);ctx.fillRect(bx+bl-t,by,t,bl)}
      else{
        const s=Math.max(2,Math.floor((bl-g)/2));if(s<=0)return;
        ctx.fillRect(bx,by,s,t);ctx.fillRect(bx+bl-s,by,s,t);ctx.fillRect(bx,by+bl-t,s,t);ctx.fillRect(bx+bl-s,by+bl-t,s,t);
        ctx.fillRect(bx,by,t,s);ctx.fillRect(bx,by+bl-s,t,s);ctx.fillRect(bx+bl-t,by,t,s);ctx.fillRect(bx+bl-t,by+bl-s,t,s);
      }
    };
    box(x0,y0,len,thick,col,gap);
    if(inner&&half>4&&prog<.72)box(x0+thick,y0+thick,len-thick*2,1,inner,gap?Math.max(2,gap-2):0);
  }

  function drawBrackets(ctx,cx,cy,half,arm,col){
    cx|=0;cy|=0;half|=0;arm|=0;if(half<2||arm<1)return;
    const x0=cx-half,y0=cy-half,x1=cx+half,y1=cy+half;
    ctx.fillStyle=col;
    ctx.fillRect(x0,y0,arm,1);ctx.fillRect(x0,y0,1,arm);
    ctx.fillRect(x1-arm+1,y0,arm,1);ctx.fillRect(x1,y0,1,arm);
    ctx.fillRect(x0,y1,arm,1);ctx.fillRect(x0,y1-arm+1,1,arm);
    ctx.fillRect(x1-arm+1,y1,arm,1);ctx.fillRect(x1,y1-arm+1,1,arm);
  }

  function renderCenterCrack(cv,pal,heat,settle){
    const c=cv.getContext('2d');c.clearRect(0,0,16,16);if(settle>=1)return;
    const glow=heat>.72?'#fff6cc':heat>.44?'#f5c542':heat>.2?'#a855f7':pal.pit,maxR=Math.ceil((1-settle)*8);
    for(let r=0;r<16;r++)for(let col=0;col<16;col++){
      const ch=CRACK16[r][col];if(ch==='.')continue;
      if(settle>0&&Math.max(Math.abs(col-7.5),Math.abs(r-7.5))>maxR)continue;
      c.fillStyle=ch==='D'?pal.pit:ch==='S'?pal.sh:ch==='M'?pal.mid:ch==='H'?pal.hi:glow;
      c.fillRect(col,r,1,1);
    }
  }

  function renderSeamCrack(cv,pal,side,heat,settle){
    const c=cv.getContext('2d');c.clearRect(0,0,16,16);if(settle>=.65)return;
    const depth=settle>.25?2:4,tip=heat>.5?'#f5c542':pal.pit,
    put=(x,y,col)=>{if(x>=0&&x<16&&y>=0&&y<16){c.fillStyle=col;c.fillRect(x,y,1,1)}};
    if(side==='bottom'){for(let i=0;i<depth;i++){put(6,15-i,i===0?tip:pal.pit);put(7,15-i,pal.sh);if(i<depth-1)put(5,15-i,pal.hi)}if(depth>=3){put(5,14,pal.mid);put(8,15,pal.hi)}}
    else if(side==='top'){for(let i=0;i<depth;i++){put(6,i,i===0?tip:pal.pit);put(7,i,pal.hi);if(i<depth-1)put(5,i,pal.sh)}if(depth>=3){put(8,1,pal.mid);put(5,0,pal.sh)}}
    else if(side==='right'){for(let i=0;i<depth;i++){put(15-i,7,i===0?tip:pal.pit);put(15-i,8,pal.sh);if(i<depth-1)put(15-i,6,pal.hi)}if(depth>=3){put(14,9,pal.mid);put(15,6,pal.hi)}}
    else if(side==='left'){for(let i=0;i<depth;i++){put(i,7,i===0?tip:pal.pit);put(i,8,pal.hi);if(i<depth-1)put(i,6,pal.sh)}if(depth>=3){put(1,9,pal.mid);put(0,6,pal.sh)}}
  }

  function drawPuff(ctx,cx,cy,rad,pal){
    cx|=0;cy|=0;rad|=0;if(rad<=0)return;
    if(rad===1){ctx.fillStyle=pal.hi;ctx.fillRect(cx,cy,1,1);return}
    for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){
      if(Math.abs(dx)===rad&&Math.abs(dy)===rad)continue;
      ctx.fillStyle=dy===rad?pal.sh:(dy===-rad||dx===-rad)?pal.hi:pal.mid;
      ctx.fillRect(cx+dx,cy+dy,1,1);
    }
  }

  function drawGo(ctx,bmp,ox,oy){
    ox|=0;oy|=0;const h=bmp.length,w=bmp[0].length,on=(r,c)=>r>=0&&r<h&&c>=0&&c<w&&bmp[r][c]==='#';
    ctx.fillStyle='#090412';
    for(let r=-1;r<=h;r++)for(let c=-1;c<=w;c++)if(!on(r,c)&&(on(r-1,c)||on(r+1,c)||on(r,c-1)||on(r,c+1)))ctx.fillRect(ox+c,oy+r,1,1);
    for(let r=0;r<h;r++)for(let c=0;c<w;c++)if(on(r,c)){ctx.fillStyle=!on(r-1,c)?'#f8c8ff':!on(r+1,c)?'#86198f':'#e879f9';ctx.fillRect(ox+c,oy+r,1,1)}
  }

  function drawStar(ctx,cx,cy,rad,core,arm){
    cx|=0;cy|=0;rad|=0;if(rad<=0)return;
    ctx.fillStyle=arm;ctx.fillRect(cx-rad,cy,rad*2+1,1);ctx.fillRect(cx,cy-rad,1,rad*2+1);
    if(rad>=3){
      const d=Math.max(1,rad>>1);
      for(let i=1;i<=d;i++){ctx.fillRect(cx-i,cy-i,1,1);ctx.fillRect(cx+i,cy-i,1,1);ctx.fillRect(cx-i,cy+i,1,1);ctx.fillRect(cx+i,cy+i,1,1)}
      ctx.fillStyle=core;ctx.fillRect(cx-1,cy-1,3,3);
    }
  }

  function drawPanel(ctx,x,y,w,h,hi,sh,fn){
    x|=0;y|=0;w|=0;h|=0;if(w<10||h<10)return;
    ctx.fillStyle='#07050c';ctx.fillRect(x+3,y+3,w,h);ctx.fillRect(x-2,y-2,w+4,h+4);
    ctx.fillStyle=hi;ctx.fillRect(x-1,y-1,w+2,1);ctx.fillRect(x-1,y-1,1,h+2);
    ctx.fillStyle=sh;ctx.fillRect(x-1,y+h,w+2,1);ctx.fillRect(x+w,y-1,1,h+2);
    ctx.fillStyle='#07050c';ctx.fillRect(x,y,w,h);
    const ix=x+1,iy=y+1,iw=w-2,ih=h-2;
    ctx.save();ctx.beginPath();ctx.rect(ix,iy,iw,ih);ctx.clip();fn(ctx,ix,iy,iw,ih);ctx.restore();
  }

  function drawSpr(ctx,spr,shSpr,cx,cy,dw,dh,shOff){
    const x=Math.round(cx-dw/2),y=Math.round(cy-dh/2);
    if(shSpr&&shOff)ctx.drawImage(shSpr,x+shOff,y+shOff,Math.round(dw),Math.round(dh));
    ctx.drawImage(spr,x,y,Math.round(dw),Math.round(dh));
  }

  function play(fx,ctx){
    try{
      if(activeCleanup)activeCleanup();
      if(!fx||!ctx||!ctx.boardEl)return;
      const isB=fx.col==='b',tSq=findSq(ctx.boardEl,fx.r,fx.c)||ctx.getSquare?.(fx.r,fx.c),
      liveImg=tSq?.querySelector('img.gi'),tPal=tilePal(tSq),
      baseSrc=(liveImg&&liveImg.complete&&liveImg.naturalWidth>0)?liveImg:mkFallback(),
      P=Math.max(2,Math.round((parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--spr-size'))||32)/(baseSrc.naturalWidth||baseSrc.width||16)));

      const bake=src=>{
        const prism=[];
        for(let i=0;i<24;i++){
          const hue=(44+(i/24)*360)%360;
          prism.push(tintSpr(src,isB?hslHex(hue,48,28):hslHex(hue,56,78),isB?hslHex((hue+20)%360,72,74):'#09070e',(i%12)<8?(i%12)/7:null));
        }
        return{w:src.naturalWidth||src.width||16,h:src.naturalHeight||src.height||16,normal:tintSpr(src,isB?'#1e192e':'#f8fafc',isB?'#9a92b8':'#09070e',null),shadow:silSpr(src,'#07050c'),white:silSpr(src,'#fff'),gold:silSpr(src,'#f5c542'),prism};
      };
      let SPR=bake(baseSrc),rafId=null,stopped=false;
      if(baseSrc!==liveImg){
        const ld=new Image();
        ld.onload=()=>{if(!stopped&&ld.naturalWidth>0)SPR=bake(ld)};
        ld.src=liveImg?.getAttribute('src')||'Sprites/Boardgames_Chess_Piece_King_Big.png';
      }

      const cv=document.createElement('canvas');
      cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100050;image-rendering:pixelated;image-rendering:crisp-edges;';
      let vw=cv.width=Math.ceil(innerWidth/P),vh=cv.height=Math.ceil(innerHeight/P);
      const g=cv.getContext('2d');g.imageSmoothingEnabled=false;document.body.appendChild(cv);
      const decals=[],setKingVis=v=>{const u=findSq(ctx.boardEl,fx.r,fx.c)?.querySelector('.piece');if(u)u.style.opacity=v?'':'0'};
      setKingVis(false);

      const mountCrack=()=>{
        const mk=sq=>{const dc=document.createElement('canvas');dc.width=16;dc.height=16;dc.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;image-rendering:pixelated;image-rendering:crisp-edges;';sq.appendChild(dc);return dc};
        const cSq=findSq(ctx.boardEl,fx.r,fx.c);if(!cSq)return;
        decals.push({kind:'center',canvas:mk(cSq),pal:tilePal(cSq)});
        const cr=cSq.getBoundingClientRect();
        for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
          const nSq=findSq(ctx.boardEl,fx.r+dr,fx.c+dc);if(!nSq)continue;
          const nr=nSq.getBoundingClientRect(),dy=nr.top-cr.top,dx=nr.left-cr.left;
          decals.push({kind:'neighbor',side:Math.abs(dy)>Math.abs(dx)?(dy<0?'bottom':'top'):(dx<0?'right':'left'),canvas:mk(nSq),pal:tilePal(nSq)});
        }
      };

      const jojo=[{row:.56,off:0,spd:.44,ph:0,amp:2.2},{row:.26,off:.2,spd:.47,ph:1.5,amp:1.8},{row:.72,off:.4,spd:.42,ph:2.8,amp:2.4},{row:.4,off:.6,spd:.46,ph:4.1,amp:2},{row:.22,off:.8,spd:.43,ph:5.3,amp:2}],
      embers=Array.from({length:16},(_,i)=>({rx:((i*37)%100)/100-.5,ry:((i*53)%100)/100,spd:.35+(i%4)*.14,col:['#f5c542','#e879f9','#93c5fd','#fff'][i%4]})),
      FX={hit:false,done:false,tx:vw>>1,ty:vh>>1,sqV:SPR.w+4,chunks:[],waves:[],puffs:[],pts:[]},
      T={P1:140,P2:880,P3:1850,RIFT:2260,EM:2380,CR:3120,LN:3250,GONE:3500,LOCK:3450,FALL:3650,IMP:3840,HS:3940,HO:4260,END:5300},
      t0=performance.now();
      let last=t0;

      const cleanup=()=>{
        if(stopped)return;stopped=true;if(rafId)cancelAnimationFrame(rafId);cv.remove();
        for(let i=0;i<decals.length;i++)decals[i].canvas.remove();decals.length=0;
        setKingVis(true);if(activeCleanup===cleanup)activeCleanup=null;
      };
      activeCleanup=cleanup;

      const syncPos=()=>{
        const sq=findSq(ctx.boardEl,fx.r,fx.c);if(!sq)return;
        const r=sq.getBoundingClientRect();
        FX.tx=Math.round((r.left+r.width/2)/P);FX.ty=Math.round((r.top+r.height/2)/P);FX.sqV=Math.max(SPR.w,Math.round(r.width/P));
      };

      const burst=()=>{
        FX.hit=true;syncPos();mountCrack();
        const cx=FX.tx,cy=FX.ty,hs=FX.sqV>>1,fy=cy+(SPR.h>>1),cw=SPR.w/4,ch=SPR.h/4;
        for(let r=0;r<4;r++)for(let c=0;c<4;c++)FX.chunks.push({sx:c*cw,sy:r*ch,sw:cw,sh:ch,x:cx+(c-1.5)*cw,y:cy+(r-1.5)*ch,vx:((c-1.5)+(Math.random()-.5)*.55)*(34+Math.random()*28),vy:((r-1.7)+(Math.random()-.5)*.45)*(24+Math.random()*20)-46-Math.random()*34,fy:fy+Math.random()*4,age:0,max:.62+Math.random()*.24});
        FX.waves.push({half:hs,max:Math.round(FX.sqV*2.8),spd:130,col:'#fff6cc',inn:'#f5c542',th:2,del:0},{half:Math.round(hs*.8),max:Math.round(FX.sqV*3.6),spd:112,col:'#e879f9',inn:'#56c2ff',th:1,del:.045});
        const dirs=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]],sPal=[tPal.hi,tPal.mid,tPal.sh,tPal.pit],spPal=['#fff','#fff6cc','#f5c542','#e879f9','#7dd3fc'];
        for(let i=0;i<8;i++){const[dx,dy]=dirs[i],l=Math.hypot(dx,dy)||1,sp=24+(i%2)*14+Math.random()*10;FX.puffs.push({x:cx+dx*hs*.55,y:cy+dy*hs*.55,vx:(dx/l)*sp,vy:(dy/l)*sp-6,maxR:i%2?4:3,age:0,max:.36+Math.random()*.14})}
        for(let i=0;i<16;i++){const a=(6.283/16)*i+(Math.random()-.5)*.3,sp=28+Math.random()*52;FX.pts.push({x:cx+(Math.random()-.5)*FX.sqV*.7,y:cy+(Math.random()-.5)*FX.sqV*.5,vx:Math.cos(a)*sp,vy:-46-Math.random()*54,gr:265,dr:.96,sz:i%3?1:2,col:sPal[i%4],l:.5+Math.random()*.28,ml:.78,fy:cy+hs+Math.random()*6})}
        for(let i=0;i<16;i++){const[dx,dy]=dirs[i%8],l=Math.hypot(dx,dy)||1,sp=(i<8?82:52)+Math.random()*28;FX.pts.push({x:cx,y:cy,vx:(dx/l)*sp+(Math.random()-.5)*10,vy:(dy/l)*sp-12,gr:140,dr:.95,sz:i<8?2:1,col:spPal[i%5],l:.32+Math.random()*.22,ml:.54,fy:cy+hs+Math.random()*10})}
        ctx.boardEl.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,11px,0)',offset:.14},{transform:'translate3d(-3px,-5px,0)',offset:.34},{transform:'translate3d(2px,3px,0)',offset:.56},{transform:'translate3d(-1px,-2px,0)',offset:.76},{transform:'translate3d(0,0,0)'}],{duration:380,easing:'steps(6,end)'});
        for(let i=0;i<ctx.boardEl.children.length;i++){
          const cl=ctx.boardEl.children[i],rg=Math.max(Math.abs(+cl.dataset.r-fx.r),Math.abs(+cl.dataset.c-fx.c));
          if(!rg||rg>6)continue;
          cl.animate([{transform:'translate3d(0,0,0)'},{transform:`translate3d(0,${-Math.max(3,15-rg*2)}px,0)`,offset:.35},{transform:'translate3d(0,2px,0)',offset:.75},{transform:'translate3d(0,0,0)'}],{duration:420,delay:rg*58,easing:'steps(5,end)'});
        }
      };

      const frame=now=>{
        if(stopped)return;
        const dt=Math.min(.05,Math.max(.001,(now-last)/1000)),ms=now-t0,sec=ms/1000;last=now;
        if(ms>=T.END)return cleanup();
        const nw=Math.ceil(innerWidth/P),nh=Math.ceil(innerHeight/P);
        if(nw!==vw||nh!==vh){vw=cv.width=nw;vh=cv.height=nh;g.imageSmoothingEnabled=false}
        g.clearRect(0,0,vw,vh);syncPos();
        const pIdx=Math.floor(ms/133)%SPR.prism.length,pSpr=SPR.prism[pIdx],hs=FX.sqV>>1,fy=FX.ty+(SPR.h>>1);

        if(ms<T.HS){
          let jx=0,jy=0;
          if(ms>=3540&&ms<T.IMP){const tk=Math.floor(ms/38)&3;jx=tk===0?-1:tk===2?1:0;jy=tk===1?1:0}
          if(ms>=T.LOCK&&ms<T.IMP){
            const su=c01((ms-T.LOCK)/(T.IMP-T.LOCK)),sh=Math.max(2,Math.round(hs*.92*su));
            g.fillStyle='rgba(8,5,16,.58)';g.fillRect(FX.tx-sh,FX.ty-sh,sh*2+1,sh*2+1);
            drawBrackets(g,FX.tx,FX.ty,Math.round(hs*(1.45-.45*su)),Math.max(3,Math.round(hs*.45)),(Math.floor(ms/60)&1)?'#f5c542':'#e879f9');
          }
          drawSpr(g,SPR.normal,SPR.shadow,FX.tx+jx,FX.ty+jy,SPR.w,SPR.h,1);
        }

        let bA=0,bF=0;
        if(ms<T.LN){const u=c01(ms/180);bA=u*.78;bF=u}
        else if(ms<T.GONE){const u=1-c01((ms-T.LN)/(T.GONE-T.LN));bA=u*.78;bF=u}
        if(bA>.01){
          g.fillStyle=`rgba(9,7,16,${bA.toFixed(3)})`;g.fillRect(0,0,vw,vh);
          const bH=Math.round(vh*.055*bF);
          if(bH>0){g.fillStyle='#07050c';g.fillRect(0,0,vw,bH);g.fillRect(0,vh-bH,vw,bH);g.fillStyle='#352f4d';g.fillRect(0,bH,vw,1);g.fillRect(0,vh-bH-1,vw,1)}
        }

        if(ms>=T.P1&&ms<T.GONE){
          const ex=Math.pow(c01((ms-3290)/(T.GONE-3290)),3),
          p1W=Math.min(Math.round(vw*.48),SPR.w*10),p1H=Math.min(Math.round(vh*.22),Math.round(SPR.h*3.4)),
          p1X=Math.round(-p1W-8+(Math.round(vw*.05)+p1W+8)*easeSnap(c01((ms-T.P1)/160))-(vw*.68)*ex),p1Y=Math.round(vh*.09);
          drawPanel(g,p1X,p1Y,p1W,p1H,'#e8e3da','#6e685f',(c,ix,iy,iw,ih)=>{
            const cl=Math.max(8,SPR.w>>1),dr=Math.floor(sec*10)%(cl*2);
            for(let r=0;r*cl<ih+cl;r++)for(let col=-2;col*cl<iw+cl*2;col++){
              const ev=((r+col)&1)===0,rx=ix+col*cl+dr,ry=iy+r*cl;
              c.fillStyle=ev?'#1d192e':'#131020';c.fillRect(rx,ry,cl,cl);
              c.fillStyle=ev?'#141121':'#0f0c19';
              if(ry<iy+4)c.fillRect(rx,ry,cl,Math.min(cl,iy+4-ry));
              if(ry+cl>iy+ih-4){const tp=Math.max(ry,iy+ih-4);c.fillRect(rx,tp,cl,ry+cl-tp)}
            }
            const kSz=SPR.w*(ih>=SPR.h*2+8?2:1);drawSpr(c,SPR.normal,SPR.shadow,ix+(iw>>1),iy+(ih>>1),kSz,kSz,2);
          });
          if(ms>=T.P2){
            const p2W=Math.min(Math.round(vw*.66),SPR.w*13),p2H=Math.min(Math.round(vh*.24),Math.round(SPR.h*3.7)),
            p2X=Math.round(vw+8-(vw+8-(vw-p2W-Math.round(vw*.05)))*easeSnap(c01((ms-T.P2)/160))+(vw*.75)*ex),p2Y=Math.round(vh*.34);
            drawPanel(g,p2X,p2Y,p2W,p2H,'#f5a8ff','#701a75',(c,ix,iy,iw,ih)=>{
              c.fillStyle='#140622';c.fillRect(ix,iy,iw,ih);
              const kx=ix+Math.round(iw*.21),ky=iy+(ih>>1);
              c.fillStyle='#290a42';c.fillRect(ix,iy,Math.round(iw*.42),ih);
              c.fillStyle='#47126e';c.fillRect(kx-SPR.w,iy,SPR.w*2,ih);
              const rise=Math.floor(sec*42);
              for(let i=0;i<9;i++){const fl=6+(i%3)*4;c.fillStyle=i%3?'#c026d3':'#f8c8ff';c.fillRect(kx-SPR.w+2+((i*4)%(SPR.w*2-2)),iy+ih-((rise+i*19)%(ih+fl)),1,fl)}
              const kSz=SPR.w*(ih>=SPR.h*2+8?2:1);
              drawSpr(c,SPR.normal,SPR.shadow,kx,ky+((Math.floor(ms/420)&1)?-1:0),kSz,kSz,2);
              if(ms>=1180&&ms<1420){const gu=(ms-1180)/240;drawStar(c,kx+Math.round(kSz*.12),ky-Math.round(kSz*.34),gu<.5?Math.round(gu*10):Math.round((1-gu)*10),'#fff','#f5c542')}
              const lt=(ms-T.P2)/1000,sx=kx+Math.round(kSz*.62),tx=Math.max(44,iw-(sx-ix)-10),ty=-Math.round(ih*.2);
              for(let i=0;i<jojo.length;i++){
                const j=jojo[i],raw=lt*j.spd-j.off;if(raw<0)continue;
                const u=raw%1.04;if(u>1)continue;
                const bmp=(u<.12||u>.86)?GO_S:(u<.24||u>.72)?GO_M:GO_L;
                drawGo(c,bmp,Math.round(sx+tx*u),Math.round(iy+ih*j.row+ty*u+Math.round(Math.sin(sec*3.6+j.ph)*j.amp)-(bmp.length>>1)));
              }
            });
          }
          if(ms>=T.P3){
            const p3W=Math.min(Math.round(vw*.84),SPR.w*16),p3H=Math.min(Math.round(vh*.29),Math.round(SPR.h*4.7)),
            p3X=(vw-p3W)>>1,p3Y=Math.round(vh+10-(vh+10-(vh-p3H-Math.round(vh*.08)))*easeSnap(c01((ms-T.P3)/170))+(vh*.45)*ex);
            drawPanel(g,p3X,p3Y,p3W,p3H,'#ffe48a','#9c6e0e',(c,ix,iy,iw,ih)=>{
              c.fillStyle='#07040f';c.fillRect(ix,iy,iw,ih);
              const cy=iy+(ih>>1),sbX=ix+Math.round(iw*.6);
              if(ms>=T.RIFT){
                const hw=Math.max(2,Math.round(SPR.w*2.1*c01((ms-T.RIFT)/320)));
                c.fillStyle='#1b0b33';c.fillRect(sbX-hw,iy,hw*2,ih);
                if(hw>6){c.fillStyle='#331159';c.fillRect(sbX-(hw>>1),iy,hw,ih)}
                if(ms<T.EM+85){c.fillStyle='#f5c542';c.fillRect(sbX-1,iy,2,ih)}
                for(let i=0;i<embers.length;i++){const e=embers[i];c.fillStyle=e.col;c.fillRect(Math.round(sbX+e.rx*hw*1.7),Math.round(iy+ih-(((sec*e.spd+e.ry)%1)*ih)),1,2)}
              }
              if(ms>=T.EM){
                const eu=c01((ms-T.EM)/560),ee=1-Math.pow(1-eu,3),sSz=SPR.w*(ih>=SPR.h*3+6?3:2),
                cr=ms>=T.CR&&ms<T.LN,lu=c01((ms-T.LN)/110),
                sx=Math.round(ix+iw*(.48+.12*ee)),sy=Math.round(cy+4-5*ee)+(cr?3:0)+Math.round(-lu*lu*(ih+sSz));
                if(lu>0){const th=Math.min(ih,Math.round(sSz*1.5));c.fillStyle='#e879f9';c.fillRect(sx-5,sy,10,th);c.fillStyle='#fff';c.fillRect(sx-1,sy,3,th)}
                const sp=eu<.25?SPR.shadow:(eu<.36&&(Math.floor(ms/45)&1))?SPR.gold:pSpr;
                drawSpr(c,sp,eu>.3?SPR.shadow:null,sx,sy,Math.round(sSz*(lu>0?.8:cr?1.12:1)),Math.round(sSz*(lu>0?1.24:cr?.86:1)),2);
              }
              const fSz=SPR.w*(ih>=SPR.h*2+8?2:1);drawSpr(c,SPR.normal,SPR.shadow,ix+Math.round(iw*.34),cy+4,fSz,fSz,2);
            });
          }
        }

        if(ms>=T.FALL&&ms<T.IMP){
          const fu=c01((ms-T.FALL)/(T.IMP-T.FALL)),sY=-SPR.h*1.8,cY=Math.round(sY+(FX.ty-sY)*fu*fu*fu),bh=Math.max(2,Math.round(SPR.w*.25));
          g.fillStyle='#56c2ff';g.fillRect(FX.tx-bh-1,0,1,Math.max(0,cY));g.fillRect(FX.tx+bh+1,0,1,Math.max(0,cY));
          g.fillStyle='#c77dff';g.fillRect(FX.tx-bh,0,bh*2+1,Math.max(0,cY));
          g.fillStyle='#fff';g.fillRect(FX.tx-1,0,2,Math.max(0,cY));
          for(let k=3;k>=1;k--){
            const gu=c01(fu-k*.085);if(gu<=0)continue;
            g.globalAlpha=.22+(3-k)*.16;
            drawSpr(g,SPR.prism[(pIdx+k*4)%SPR.prism.length],null,FX.tx,Math.round(sY+(FX.ty-sY)*gu*gu*gu),SPR.w,Math.round(SPR.h*1.2),0);
          }
          g.globalAlpha=1;drawSpr(g,pSpr,SPR.shadow,FX.tx,cY,Math.round(SPR.w*.88),Math.round(SPR.h*1.25),1);
        }

        if(ms>=T.HS&&!FX.hit)burst();
        if(FX.hit&&decals.length){
          const age=(ms-T.HS)/(T.END-T.HS),heat=c01(1-age*1.65),settle=age>.74?c01((age-.74)/.26):0;
          for(let i=0;i<decals.length;i++){const d=decals[i];if(d.kind==='center')renderCenterCrack(d.canvas,d.pal,heat,settle);else renderSeamCrack(d.canvas,d.pal,d.side,heat,settle)}
        }

        for(let i=FX.waves.length-1;i>=0;i--){
          const wv=FX.waves[i];if(wv.del>0){wv.del-=dt;continue}
          wv.half+=wv.spd*dt;if(wv.half>=wv.max){FX.waves.splice(i,1);continue}
          const pr=wv.half/wv.max;drawWave(g,FX.tx,FX.ty,Math.round(wv.half),wv.col,wv.inn,pr>.55?1:wv.th,pr);
        }

        if(ms>=T.HS&&!FX.done){
          const lu=c01((ms-T.HS)/(T.HO-T.HS));
          let sx=1,sy=1;
          if(lu<.28){const k=lu/.28;sx=1.32-.38*k;sy=.72+.36*k}
          else if(lu<.65){const k=(lu-.28)/.37;sx=.94+.09*k;sy=1.08-.11*k}
          else{const k=(lu-.65)/.35;sx=1.03-.03*k;sy=.97+.03*k}
          const dw=Math.round(SPR.w*sx),dh=Math.round(SPR.h*sy);
          drawSpr(g,(ms-T.HS)<55?SPR.white:pSpr,SPR.shadow,FX.tx,fy-(dh>>1),dw,dh,1);
          if(ms>=T.HO){FX.done=true;setKingVis(true)}
        }

        for(let i=FX.puffs.length-1;i>=0;i--){
          const pf=FX.puffs[i];pf.age+=dt;if(pf.age>=pf.max){FX.puffs.splice(i,1);continue}
          pf.x+=pf.vx*dt;pf.y+=pf.vy*dt;pf.vx*=.89;pf.vy=pf.vy*.9-3*dt;
          const u=pf.age/pf.max;drawPuff(g,pf.x,pf.y,u<.22?Math.max(1,Math.round(pf.maxR*(u/.22))):Math.round(pf.maxR*(1-(u-.22)/.78)),tPal);
        }
        for(let i=FX.chunks.length-1;i>=0;i--){
          const ch=FX.chunks[i];ch.age+=dt;if(ch.age>=ch.max){FX.chunks.splice(i,1);continue}
          ch.x+=ch.vx*dt;ch.y+=ch.vy*dt;ch.vy+=265*dt;
          if(ch.y>ch.fy&&ch.vy>0){ch.y=ch.fy;ch.vy*=-.4;ch.vx*=.72}
          const rem=ch.max-ch.age,sc=rem<.16?Math.max(.4,rem/.16):1;
          g.drawImage(ch.age<.055?SPR.white:SPR.normal,ch.sx,ch.sy,ch.sw,ch.sh,Math.round(ch.x),Math.round(ch.y),Math.max(1,Math.round(ch.sw*sc)),Math.max(1,Math.round(ch.sh*sc)));
        }
        for(let i=FX.pts.length-1;i>=0;i--){
          const pt=FX.pts[i];pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.vy+=pt.gr*dt;pt.vx*=pt.dr;
          if(pt.y>pt.fy&&pt.vy>0){pt.y=pt.fy;pt.vy*=-.42;pt.vx*=.72}
          pt.l-=dt;if(pt.l<=0){FX.pts.splice(i,1);continue}
          g.fillStyle=pt.col;const sz=pt.l<pt.ml*.35?1:pt.sz;g.fillRect(Math.round(pt.x),Math.round(pt.y),sz,sz);
        }
        if(ms>=4120&&ms<4980&&Math.random()<.42){
          const cols=['#f5c542','#7dd3fc','#e879f9','#fff'];
          FX.pts.push({x:FX.tx+(Math.random()-.5)*SPR.w,y:fy-2,vx:(Math.random()-.5)*6,vy:-(20+Math.random()*24),gr:0,dr:.99,sz:1,col:cols[(Math.random()*4)|0],l:.34+Math.random()*.2,ml:.54,fy:99999});
        }

        if(ms>=T.IMP&&ms<T.HS){
          const pA=ms<T.IMP+50,rc=pA?'#fff':'#f5c542',mD=Math.hypot(vw,vh);
          g.fillStyle=pA?'#07050c':'#160d24';g.fillRect(0,0,vw,vh);
          for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
            const l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,off=Math.round(hs*(pA?1:1.25));
            pxLine(g,FX.tx+Math.round(ux*off),FX.ty+Math.round(uy*off),FX.tx+Math.round(ux*mD),FX.ty+Math.round(uy*mD),rc,(!dx||!dy)?2:1);
          }
          for(const[ox,oy]of(pA?[[1,0],[-1,0],[0,1],[0,-1]]:[[1,1],[-1,1],[1,-1],[-1,-1]]))
            drawWave(g,FX.tx+ox*FX.sqV,FX.ty+oy*FX.sqV,hs-1,pA?'#352f4d':'#581c87',null,1,0);
          drawWave(g,FX.tx,FX.ty,hs,rc,null,2,0);
          const dw=Math.round(SPR.w*1.3),dh=Math.round(SPR.h*.74);
          g.drawImage(pA?SPR.white:SPR.gold,Math.round(FX.tx-dw/2),Math.round(fy-dh),dw,dh);
        }

        rafId=requestAnimationFrame(frame);
      };
      rafId=requestAnimationFrame(frame);
    }catch(err){console.error('TyrantCutscene error:',err);if(activeCleanup)activeCleanup()}
  }

  window.TyrantCutscene={play};
})();