/* ============================================================================
 * DISINFORMATION SYSTEM MODULE (disinfo-system.js)
 * Frameless large schematic newspaper + pure jagged pixel-art stability/panic
 * line scale. Mounted and controlled via window.DisinfoSystem.
 * ============================================================================ */
(function(){
  'use strict';

  const DISINFO_LIMIT = 10;

  /* Thematic dictionary dedicated to sabotage, subversion, psyops & covert disruption */
  const DISINFO_WORDS = [
    'диверсия','саботаж','подрыв','поджог','взлом','закладка','пробой','обрыв',
    'поломка','перебой','простой','дефект','утечка','подмена','подлог','подделка',
    'фальшивка','фальшь','вброс','клевета','оговор','навет','поклеп','донос',
    'компромат','провокация','агитация','вербовка','подкуп','шантаж','сговор','заговор',
    'измена','предатель','перебежчик','дезертир','лазутчик','диверсант','резидент','агент',
    'связной','шпион','доносчик','мятежник','бунтовщик','смутьян','агитатор','паникер',
    'раскол','разлад','разброд','ропот','брожение','волнение','смута','мятеж',
    'бунт','стачка','бойкот','блокада','дефицит','разруха','коллапс','паралич',
    'истерия','психоз','сумятица','смятение','переполох','недоверие','сомнение','домысел',
    'сплетня','анонимка','листовка','шифровка','тайник','явка','пароль','прикрытие',
    'маскировка','двойник','ловушка','засада','обманка','муляж','приманка','вылазка',
    'налет','подкоп','брешь','отвод','перехват','глушение','помехи','радиошум',
    'демарш','ультиматум','бегство','отступ','крах','упадок','истощение','разгром',
    'трещина','прокол','срыв','обман','интрига','угроза','тревога','паника'
  ];

  /* QWERTY -> ЙЦУКЕН fallback map so typing still works when EN layout is active */
  const EN_TO_RU = {
    q:'й',w:'ц',e:'у',r:'к',t:'е',y:'н',u:'г',i:'ш',o:'щ',p:'з','[':'х',']':'ъ',
    a:'ф',s:'ы',d:'в',f:'а',g:'п',h:'р',j:'о',k:'л',l:'д',';':'ж',"'":'э',
    z:'я',x:'ч',c:'с',v:'м',b:'и',n:'т',m:'ь',',':'б','.':'ю','`':'е'
  };

  /* 4x4 Bayer ordered dithering matrix for strict pixel-art newsprint halftones */
  const BAYER4 = [
    [0,8,2,10],
    [12,4,14,6],
    [3,11,1,9],
    [15,7,13,5]
  ];

  const NEWS_TONES = ['#dbd3bf','#bfb59d','#8a8070','#4a4252','#1c1726'];

  /* Self-contained styles for the frameless disinformation system */
  const DISINFO_CSS = `
#disinfo-system{
  position:fixed;right:18px;top:50%;transform:translateY(-50%);z-index:150;
  display:flex;flex-direction:column;align-items:flex-start;gap:8px;
  pointer-events:none;
}
.disinfo-title{
  font-family:var(--f-px);font-size:1.18em;font-weight:800;letter-spacing:1.8px;
  color:var(--accent);text-shadow:2px 2px 0 #09070e;line-height:1;
  padding-left:2px;pointer-events:none;
}
.disinfo-body{
  display:flex;align-items:center;gap:10px;
}
#disinfo-line-canvas{
  width:56px;height:384px;display:block;flex-shrink:0;
  image-rendering:pixelated;image-rendering:crisp-edges;
  pointer-events:none;
}
.disinfo-paper-stage{
  position:relative;width:276px;height:384px;flex-shrink:0;
  pointer-events:auto;
}
.disinfo-paper-stack-bg{
  position:absolute;inset:7px -5px -5px 6px;
  background:#8f8672;
  box-shadow:0 0 0 2px #09070e;
  pointer-events:none;
}
.disinfo-paper{
  position:relative;width:100%;height:100%;
  background:#d6ceb9;color:#1a1523;
  padding:11px 12px 12px;
  display:flex;flex-direction:column;gap:7px;overflow:hidden;
  box-shadow:inset 2px 2px 0 #eee7d6,inset -2px -2px 0 #9f9580,0 0 0 2px #09070e,6px 6px 0 rgba(0,0,0,.55);
  transition:filter .18s,opacity .18s;
}
#disinfo-system.locked .disinfo-paper{
  filter:brightness(.76) saturate(.75);opacity:.82;
}
.disinfo-paper.np-spawn{animation:npSpawn .2s steps(5,end)}
.disinfo-paper.np-err{animation:npErr .24s steps(4,end)}
.np-masthead{
  display:flex;flex-direction:column;gap:4px;
  padding-bottom:6px;border-bottom:2px solid #282233;flex-shrink:0;
}
.np-masthead.double{border-bottom:4px double #282233}
.np-mast-row{display:flex;align-items:center;gap:5px}
.np-rule{height:2px;background:#2a2436;width:100%;flex-shrink:0}
.np-rule.thin{height:1px;background:#6b6270}
.np-cols{display:flex;gap:8px;flex:1;min-height:0;width:100%}
.np-col{display:flex;flex-direction:column;gap:5px;min-width:0;flex:1}
.np-block{display:flex;flex-direction:column;gap:4px;width:100%;min-width:0}
.np-art-wrap{
  width:100%;background:#c2b8a0;border:2px solid #262033;
  box-shadow:inset 1px 1px 0 #9c927a,inset -1px -1px 0 #e2dac8;
  overflow:hidden;flex-shrink:0;
}
.np-art-canvas{
  width:100%;height:100%;display:block;
  image-rendering:pixelated;image-rendering:crisp-edges;
}
/* overflow:visible ensures diacritics like "й" breve are never clipped */
.np-line{
  display:flex;align-items:center;gap:4px;width:100%;height:15px;
  overflow:visible;flex-shrink:0;position:relative;
}
.np-line.has-word{
  height:17px;
}
.np-gib{
  height:12px;display:block;flex-shrink:0;
  image-rendering:pixelated;image-rendering:crisp-edges;
}
.np-word{
  display:inline-flex;align-items:baseline;flex-shrink:0;
  font-family:var(--f-px);font-size:16px;font-weight:700;letter-spacing:.7px;
  line-height:1.25;text-transform:lowercase;
}
.np-ch{
  display:inline-block;
  color:rgba(24,20,34,.27);
  transition:color .06s;
}
#disinfo-system.locked .np-ch{color:rgba(24,20,34,.18)}
.np-ch.typed{color:#171321}
.np-fly-clone{
  position:fixed;z-index:9998;pointer-events:none;margin:0;
  transform-origin:center center;
}
#disinfo-mobile-input{
  position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;
}
@keyframes npSpawn{
  0%{transform:translateY(14px) scale(.95);opacity:.25}
  100%{transform:translateY(0) scale(1);opacity:1}
}
@keyframes npErr{
  0%,100%{transform:translateX(0)}
  25%{transform:translateX(-5px)}
  50%{transform:translateX(5px)}
  75%{transform:translateX(-3px)}
}
@media(max-width:1200px) and (min-width:769px){
  #disinfo-system{right:10px}
  #disinfo-line-canvas{width:42px;height:316px}
  .disinfo-paper-stage{width:224px;height:316px}
  .disinfo-paper{padding:9px;gap:5px}
  .np-word{font-size:14.5px}
  .np-line{height:13px}
  .np-line.has-word{height:15px}
}
@media(max-width:768px){
  #disinfo-system{right:6px;top:auto;bottom:52px;transform:none;gap:4px}
  .build-mode #disinfo-system{bottom:194px}
  .disinfo-title{font-size:.92em}
  .disinfo-body{gap:6px}
  #disinfo-line-canvas{width:32px;height:212px}
  .disinfo-paper-stage{width:166px;height:212px}
  .disinfo-paper{padding:7px;gap:4px}
  .np-line{height:12px}
  .np-line.has-word{height:14px}
  .np-word{font-size:13px}
}
`;

  const state = {
    api: null,
    mounted: false,
    rootEl: null,
    lineCanvas: null,
    paperEl: null,
    mobileInput: null,
    word: '',
    idx: 0,
    seed: 1337,
    patternIdx: 0,
    wordEl: null,
    lineAnim: null,
    displayVal: 0,
    lineT: 0,
    topPts: [],
    botPts: [],
    lastBp: null
  };

  function getGameState(){
    return state.api ? state.api.getState() : null;
  }

  function seededRng(seed){
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /* Strict Bresenham pixel line helper (zero anti-aliasing) */
  function plotPixelLine(ctx, x0, y0, x1, y1, thick = 1, color = '#fff'){
    ctx.fillStyle = color;
    let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    while(true){
      ctx.fillRect(x0, y0, thick, thick);
      if(x0 === x1 && y0 === y1) break;
      const e2 = err * 2;
      if(e2 > -dy){ err -= dy; x0 += sx; }
      if(e2 < dx){ err += dx; y0 += sy; }
    }
  }

  /* Procedural pixel-art abstract newsprint illustrations with Bayer 4x4 dithering */
  function drawAbstractNewsArt(cv, seed){
    const w = cv.width, h = cv.height, ctx = cv.getContext('2d'), rng = seededRng(seed);
    const mode = (rng() * 8) | 0;
    const field = new Float32Array(w * h);
    const p1 = rng() * 6.28, p2 = rng() * 6.28, f1 = .09 + rng() * .09, f2 = .08 + rng() * .1;

    for(let y = 0; y < h; y++){
      for(let x = 0; x < w; x++){
        let v = .18 + .22 * (y / h);
        if(mode === 0){
          const wv = Math.sin(x * f1 + p1) * Math.cos(y * f2 + p2);
          v += wv * .32 + (y > h * .62 ? .35 : 0);
        }else if(mode === 1){
          const diag = ((x * 1.1 + y * .7 + p1 * 10) % 18) < 7 ? .36 : 0;
          const slab = (x > w * .2 && x < w * .78 && y > h * .22 && y < h * .88) ? .28 : 0;
          v += diag + slab * .8;
        }else if(mode === 2){
          const band = Math.sin(y * .45 + p1) * .35 + Math.sin((x + Math.sin(y * .35) * 6) * .22 + p2) * .3;
          v += band;
        }else if(mode === 3){
          const sx = Math.abs(x - w / 2) / (w / 2), sy = (y - h / 2) / (h / 2), r = Math.hypot(sx * 1.15, sy * 1.05);
          const blob = Math.sin(sx * 5 + p1) * Math.cos(sy * 4 + p2) * .28;
          v += (1 - r) * .78 + blob;
        }else if(mode === 4){
          const hor = h * .62 + Math.sin(x * .15 + p1) * 3;
          v = y > hor ? .76 + Math.sin(x * .35) * .12 : .16 + Math.max(0, Math.sin(x * .11 + p1) + Math.cos(y * .16 + p2)) * .26;
        }else if(mode === 5){
          const d = Math.hypot((x - w * .45) * .9, y - h * .5);
          v += Math.sin(d * .55 + p1) * .34 + Math.cos((x - y) * .14 + p2) * .22;
        }else if(mode === 6){
          const dx = (x - w * .5) / (w * .34);
          const head = Math.hypot(dx * 1.4, (y - h * .3) / (h * .26)) < 1 ? .58 : 0;
          const shoulders = (Math.abs(dx) < 1.15 && y > h * .48) ? .52 : 0;
          v += Math.max(head, shoulders) + Math.sin(x * .2 + y * .15 + p1) * .18;
        }else{
          const d1 = Math.hypot(x - w * .35, y - h * .55), d2 = Math.hypot(x - w * .7, y - h * .42);
          const ring = (Math.abs(d1 - 10) < 2.2 || Math.abs(d2 - 8) < 2) ? .55 : 0;
          v += ring + Math.sin(x * .13 - y * .19 + p1) * .25;
        }
        v += (rng() - .5) * .22;
        field[y * w + x] = Math.max(0, Math.min(1, v));
      }
    }

    const shapes = 2 + ((rng() * 3) | 0);
    for(let s = 0; s < shapes; s++){
      const sx = (rng() * w) | 0, sy = (rng() * h) | 0;
      const rw = 4 + ((rng() * 12) | 0), rh = 4 + ((rng() * 12) | 0);
      const dark = rng() > .3 ? .32 : -.24;
      for(let y = Math.max(0, sy - rh); y < Math.min(h, sy + rh); y++){
        for(let x = Math.max(0, sx - rw); x < Math.min(w, sx + rw); x++){
          const d = Math.hypot((x - sx) / rw, (y - sy) / rh);
          if(d < 1) field[y * w + x] = Math.max(0, Math.min(1, field[y * w + x] + dark * (1 - d)));
        }
      }
    }

    for(let y = 0; y < h; y++){
      for(let x = 0; x < w; x++){
        const raw = field[y * w + x] * 4;
        const b = BAYER4[y & 3][x & 3] / 16;
        const idx = Math.max(0, Math.min(4, Math.floor(raw + b - .25)));
        ctx.fillStyle = NEWS_TONES[idx];
        ctx.fillRect(x, y, 1, 1);
      }
    }

    const wires = 1 + ((rng() * 2) | 0);
    for(let i = 0; i < wires; i++){
      const y0 = (rng() * h) | 0, y1 = (rng() * h) | 0;
      plotPixelLine(ctx, 0, y0, w - 1, y1, 1, 'rgba(28,23,38,.55)');
    }
  }

  /* Crisp pixel-art unreadable printed text strips */
  function makeGibberishCanvas(widthPx, seed, bold = false){
    const lw = Math.max(6, Math.floor(widthPx / 2)), lh = 6;
    const cv = document.createElement('canvas');
    cv.width = lw; cv.height = lh;
    cv.className = 'np-gib';
    cv.style.width = (lw * 2) + 'px';
    cv.style.height = (lh * 2) + 'px';
    const ctx = cv.getContext('2d'), rng = seededRng(seed);
    const inkDark = bold ? '#191424' : '#2b2438', inkMid = bold ? '#383047' : '#52495e';
    let x = 0;
    while(x < lw - 2){
      const wLen = 3 + ((rng() * (bold ? 9 : 7)) | 0);
      const end = Math.min(lw, x + wLen);
      for(let px = x; px < end; px++){
        const r = rng();
        ctx.fillStyle = r > .28 ? inkDark : inkMid;
        ctx.fillRect(px, 2, 1, 2);
        if(r > .64) ctx.fillRect(px, 1, 1, 1);
        else if(r < .16) ctx.fillRect(px, 4, 1, 1);
        if(bold && r > .45) ctx.fillRect(px, 1, 1, 3);
      }
      x = end + 1 + ((rng() * 2) | 0);
    }
    return cv;
  }

  /* Precomputes the pure jagged stability-to-panic pixel polyline (no divisions, no bars) */
  function buildJaggedPoints(){
    const cx = 14, cy = 96, halfH = 90, N = 28;
    state.topPts = [{x:cx, y:cy, t:0}];
    state.botPts = [{x:cx, y:cy, t:0}];
    const rng = seededRng(90421);
    for(let i = 1; i <= N; i++){
      const t = i / N;
      const amp = t < .12 ? 0 : (1 + 11.2 * Math.pow(t, 1.55));
      const side = (i & 1) ? 1 : -1;
      const jitterT = (.72 + rng() * .38), jitterB = (.72 + rng() * .38);
      const tx = Math.max(2, Math.min(25, Math.round(cx + side * amp * jitterT)));
      const bx = Math.max(2, Math.min(25, Math.round(cx - side * amp * jitterB)));
      state.topPts.push({x:tx, y:Math.round(cy - t * halfH), t});
      state.botPts.push({x:bx, y:Math.round(cy + t * halfH), t});
    }
  }

  function panicToneAt(t){
    if(t < .22) return '#4cd97b';
    if(t < .44) return '#a3e635';
    if(t < .66) return '#f5c542';
    if(t < .84) return '#ff7b29';
    return t > .94 ? '#ff2e4c' : '#e8505b';
  }

  function sampleJaggedPoint(pts, t){
    if(t <= 0) return {x:pts[0].x, y:pts[0].y};
    if(t >= 1) return {x:pts[pts.length - 1].x, y:pts[pts.length - 1].y};
    for(let i = 1; i < pts.length; i++){
      if(pts[i].t >= t){
        const a = pts[i - 1], b = pts[i], u = (t - a.t) / Math.max(.0001, b.t - a.t);
        return {x:Math.round(a.x + (b.x - a.x) * u), y:Math.round(a.y + (b.y - a.y) * u)};
      }
    }
    const last = pts[pts.length - 1];
    return {x:last.x, y:last.y};
  }

  /* Canonical balance (+ = toward Black, - = toward White) -> local perspective (+ = up/opponent, - = down/you) */
  function getViewVal(){
    const S = getGameState();
    if(!S || !S.disinfo) return 0;
    return S.myColor === 'b' ? -S.disinfo.balance : S.disinfo.balance;
  }

  function getLineHeadScreenPos(viewVal){
    const cv = state.lineCanvas;
    if(!cv) return {x:window.innerWidth - 320, y:window.innerHeight / 2};
    const rc = cv.getBoundingClientRect();
    const t = Math.min(1, Math.abs(viewVal) / DISINFO_LIMIT);
    const pts = viewVal >= 0 ? state.topPts : state.botPts;
    const pt = sampleJaggedPoint(pts, t);
    return {
      x: rc.left + (pt.x / cv.width) * rc.width,
      y: rc.top + (pt.y / cv.height) * rc.height
    };
  }

  /* Panic pins the scale and disables newspaper input until the 2 panic turns finish */
  function isPanicLocked(){
    const S = getGameState();
    const p = S?.disinfo?.panic, a = S?.disinfo?.activePanic;
    if(!p || !a) return false;
    return Boolean((p.w || 0) > 0 || (p.b || 0) > 0 || a.w || a.b);
  }

  function canType(){
    const S = getGameState();
    return Boolean(S && S.gameStarted && !S.gameOver && S.myColor && S.playerColor !== S.myColor && !isPanicLocked());
  }

  function drawJaggedScaleLoop(){
    const cv = state.lineCanvas;
    if(!cv){ state.lineAnim = null; return; }
    const ctx = cv.getContext('2d');
    const target = getViewVal();
    state.displayVal += (target - state.displayVal) * .24;
    if(Math.abs(target - state.displayVal) < .02) state.displayVal = target;
    state.lineT += .08;

    ctx.clearRect(0, 0, cv.width, cv.height);

    /* Base jagged wire silhouette */
    const drawBase = pts => {
      for(let i = 1; i < pts.length; i++){
        const a = pts[i - 1], b = pts[i];
        const col = b.t > .82 ? '#4a2536' : b.t > .52 ? '#3d334c' : '#2e2942';
        plotPixelLine(ctx, a.x, a.y, b.x, b.y, 1, col);
      }
    };
    drawBase(state.topPts);
    drawBase(state.botPts);

    /* Neutral stability knot in center */
    ctx.fillStyle = '#3b7a57';
    ctx.fillRect(13, 95, 3, 3);
    ctx.fillStyle = '#7ef2a6';
    ctx.fillRect(14, 96, 1, 1);

    /* Active progress rendered directly along the same jagged polyline */
    const val = state.displayVal;
    const absProg = Math.min(1, Math.abs(val) / DISINFO_LIMIT);
    const locked = isPanicLocked();

    if(absProg > .005){
      const pts = val > 0 ? state.topPts : state.botPts;
      const shakeAmp = locked ? 1.4 : (absProg > .65 ? (absProg - .65) * 2.4 : 0);
      let headX = pts[0].x, headY = pts[0].y;

      for(let i = 1; i < pts.length; i++){
        const a = pts[i - 1], b = pts[i];
        if(a.t >= absProg) break;
        const frac = b.t <= absProg ? 1 : (absProg - a.t) / Math.max(.0001, b.t - a.t);
        const ex = Math.round(a.x + (b.x - a.x) * frac);
        const ey = Math.round(a.y + (b.y - a.y) * frac);
        const jitA = a.t > .45 && shakeAmp > 0 ? Math.round(Math.sin(state.lineT * 3.2 + i * 1.9) * shakeAmp) : 0;
        const jitB = b.t > .45 && shakeAmp > 0 ? Math.round(Math.sin(state.lineT * 3.2 + (i + 1) * 1.9) * shakeAmp) : 0;
        const ax = Math.max(1, Math.min(26, a.x + jitA));
        const bx = Math.max(1, Math.min(26, ex + jitB));
        const segT = Math.min(1, (a.t + b.t * frac) * .5 + absProg * .18);

        plotPixelLine(ctx, ax, a.y + 1, bx, ey + 1, 1, '#09070e');
        plotPixelLine(ctx, ax, a.y, bx, ey, 2, panicToneAt(segT));
        headX = bx; headY = ey;
      }

      /* Crisp pixel progress spark at the tip of the energized wire */
      const tipCol = locked && ((state.lineT * 4 | 0) & 1) ? '#ffe066' : panicToneAt(absProg);
      ctx.fillStyle = '#09070e';
      ctx.fillRect(headX - 2, headY - 1, 5, 3);
      ctx.fillRect(headX - 1, headY - 2, 3, 5);
      ctx.fillStyle = tipCol;
      ctx.fillRect(headX - 1, headY, 3, 1);
      ctx.fillRect(headX, headY - 1, 1, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(headX, headY, 1, 1);
    }

    state.lineAnim = requestAnimationFrame(drawJaggedScaleLoop);
  }

  function makeArtEl(wPx, hPx, seed){
    const wrap = document.createElement('div');
    wrap.className = 'np-art-wrap';
    wrap.style.height = hPx + 'px';
    const cv = document.createElement('canvas');
    cv.className = 'np-art-canvas';
    cv.width = Math.max(22, Math.round(wPx / 2));
    cv.height = Math.max(16, Math.round(hPx / 2));
    drawAbstractNewsArt(cv, seed);
    wrap.appendChild(cv);
    return wrap;
  }

  function makeTextBlock(lineCount, approxWidthPx, seedBase, candidates){
    const blk = document.createElement('div');
    blk.className = 'np-block';
    for(let i = 0; i < lineCount; i++){
      const line = document.createElement('div');
      line.className = 'np-line';
      line.dataset.w = approxWidthPx;
      line.dataset.s = seedBase + i * 37;
      blk.appendChild(line);
      candidates.push(line);
    }
    return blk;
  }

  function getBreakpointKey(){
    return window.innerWidth <= 768 ? 'sm' : window.innerWidth <= 1200 ? 'md' : 'lg';
  }

  /* Builds one of 8 broadsheet layout patterns with abstract pixel art & seamlessly blended hidden word */
  function buildNewspaperDOM(word, noWord){
    const paper = state.paperEl;
    if(!paper) return;
    paper.innerHTML = '';
    state.wordEl = null;
    state.lastBp = getBreakpointKey();

    const scaleFactor = window.innerWidth <= 768 ? .58 : window.innerWidth <= 1200 ? .8 : 1;
    const innerW = Math.round(252 * scaleFactor);
    const halfW = Math.round(120 * scaleFactor);
    const thirdW = Math.round(78 * scaleFactor);
    const seed = state.seed;
    const rng = seededRng(seed);
    const pat = state.patternIdx % 8;
    const lines = [];

    /* Schematic masthead */
    const mh = document.createElement('div');
    mh.className = 'np-masthead' + (pat % 2 ? ' double' : '');
    const mr = document.createElement('div');
    mr.className = 'np-mast-row';
    mr.appendChild(makeGibberishCanvas(Math.round(innerW * (pat % 3 === 0 ? .65 : .88)), seed + 11, true));
    if(pat % 3 === 0) mr.appendChild(makeGibberishCanvas(Math.round(innerW * .28), seed + 23, false));
    mh.appendChild(mr);
    const subRow = document.createElement('div');
    subRow.className = 'np-mast-row';
    subRow.appendChild(makeGibberishCanvas(Math.round(innerW * .42), seed + 31, false));
    subRow.appendChild(makeGibberishCanvas(Math.round(innerW * .48), seed + 43, false));
    mh.appendChild(subRow);
    paper.appendChild(mh);

    const hBig = Math.round(112 * scaleFactor);
    const hMed = Math.round(86 * scaleFactor);
    const hTall = Math.round(148 * scaleFactor);
    const hSmall = Math.round(68 * scaleFactor);
    const hWide = Math.round(92 * scaleFactor);

    if(pat === 0){
      paper.appendChild(makeArtEl(innerW, hBig, seed + 101));
      paper.appendChild(makeTextBlock(2, innerW, seed + 200, lines));
      const cols = document.createElement('div'); cols.className = 'np-cols';
      const c1 = document.createElement('div'); c1.className = 'np-col';
      const c2 = document.createElement('div'); c2.className = 'np-col';
      c1.appendChild(makeTextBlock(8, halfW, seed + 300, lines));
      c2.appendChild(makeTextBlock(8, halfW, seed + 400, lines));
      cols.append(c1, c2); paper.appendChild(cols);
    }else if(pat === 1){
      const cols = document.createElement('div'); cols.className = 'np-cols'; cols.style.flex = '0 0 auto';
      const c1 = document.createElement('div'); c1.className = 'np-col'; c1.style.flex = '1.05';
      const c2 = document.createElement('div'); c2.className = 'np-col'; c2.style.flex = '1';
      c1.appendChild(makeArtEl(halfW, hTall, seed + 102));
      c1.appendChild(makeTextBlock(2, halfW, seed + 210, lines));
      c2.appendChild(makeTextBlock(10, halfW, seed + 310, lines));
      cols.append(c1, c2); paper.appendChild(cols);
      const rule = document.createElement('div'); rule.className = 'np-rule thin'; paper.appendChild(rule);
      paper.appendChild(makeTextBlock(6, innerW, seed + 510, lines));
    }else if(pat === 2){
      paper.appendChild(makeTextBlock(3, innerW, seed + 220, lines));
      const cols = document.createElement('div'); cols.className = 'np-cols'; cols.style.flex = '0 0 auto';
      const c1 = document.createElement('div'); c1.className = 'np-col';
      const c2 = document.createElement('div'); c2.className = 'np-col';
      c1.appendChild(makeTextBlock(8, halfW, seed + 320, lines));
      c2.appendChild(makeArtEl(halfW, hTall - 16, seed + 103));
      cols.append(c1, c2); paper.appendChild(cols);
      paper.appendChild(makeTextBlock(5, innerW, seed + 520, lines));
    }else if(pat === 3){
      paper.appendChild(makeTextBlock(4, innerW, seed + 230, lines));
      const photos = document.createElement('div'); photos.className = 'np-cols'; photos.style.flex = '0 0 auto';
      const p1 = document.createElement('div'); p1.className = 'np-col'; p1.appendChild(makeArtEl(halfW, hMed, seed + 104));
      const p2 = document.createElement('div'); p2.className = 'np-col'; p2.appendChild(makeArtEl(halfW, hMed, seed + 105));
      photos.append(p1, p2); paper.appendChild(photos);
      const cols = document.createElement('div'); cols.className = 'np-cols';
      const c1 = document.createElement('div'); c1.className = 'np-col'; c1.appendChild(makeTextBlock(7, halfW, seed + 330, lines));
      const c2 = document.createElement('div'); c2.className = 'np-col'; c2.appendChild(makeTextBlock(7, halfW, seed + 430, lines));
      cols.append(c1, c2); paper.appendChild(cols);
    }else if(pat === 4){
      paper.appendChild(makeTextBlock(4, innerW, seed + 240, lines));
      const cols = document.createElement('div'); cols.className = 'np-cols'; cols.style.flex = '0 0 auto';
      const c1 = document.createElement('div'); c1.className = 'np-col'; c1.appendChild(makeTextBlock(5, halfW, seed + 340, lines));
      const c2 = document.createElement('div'); c2.className = 'np-col'; c2.appendChild(makeTextBlock(5, halfW, seed + 440, lines));
      cols.append(c1, c2); paper.appendChild(cols);
      paper.appendChild(makeArtEl(innerW, hWide, seed + 106));
      paper.appendChild(makeTextBlock(3, innerW, seed + 540, lines));
    }else if(pat === 5){
      const r1 = document.createElement('div'); r1.className = 'np-cols'; r1.style.flex = '0 0 auto';
      const a1 = document.createElement('div'); a1.className = 'np-col'; a1.style.flex = '.9'; a1.appendChild(makeArtEl(halfW, hSmall + 12, seed + 107));
      const a2 = document.createElement('div'); a2.className = 'np-col'; a2.style.flex = '1.15'; a2.appendChild(makeTextBlock(5, halfW, seed + 250, lines));
      r1.append(a1, a2); paper.appendChild(r1);
      paper.appendChild(makeTextBlock(5, innerW, seed + 350, lines));
      const r2 = document.createElement('div'); r2.className = 'np-cols'; r2.style.flex = '0 0 auto';
      const b1 = document.createElement('div'); b1.className = 'np-col'; b1.style.flex = '1.15'; b1.appendChild(makeTextBlock(5, halfW, seed + 450, lines));
      const b2 = document.createElement('div'); b2.className = 'np-col'; b2.style.flex = '.9'; b2.appendChild(makeArtEl(halfW, hSmall + 14, seed + 108));
      r2.append(b1, b2); paper.appendChild(r2);
    }else if(pat === 6){
      paper.appendChild(makeTextBlock(3, innerW, seed + 260, lines));
      const cols = document.createElement('div'); cols.className = 'np-cols';
      const c1 = document.createElement('div'); c1.className = 'np-col'; c1.appendChild(makeTextBlock(11, thirdW, seed + 360, lines));
      const c2 = document.createElement('div'); c2.className = 'np-col'; c2.style.flex = '1.25';
      c2.appendChild(makeArtEl(Math.round(thirdW * 1.25), hSmall + 10, seed + 109));
      c2.appendChild(makeTextBlock(6, Math.round(thirdW * 1.25), seed + 460, lines));
      const c3 = document.createElement('div'); c3.className = 'np-col'; c3.appendChild(makeTextBlock(11, thirdW, seed + 560, lines));
      cols.append(c1, c2, c3); paper.appendChild(cols);
      paper.appendChild(makeTextBlock(2, innerW, seed + 660, lines));
    }else{
      const top = document.createElement('div'); top.className = 'np-cols'; top.style.flex = '0 0 auto';
      const t1 = document.createElement('div'); t1.className = 'np-col'; t1.style.flex = '.75'; t1.appendChild(makeTextBlock(7, Math.round(innerW * .33), seed + 270, lines));
      const t2 = document.createElement('div'); t2.className = 'np-col'; t2.style.flex = '1.35'; t2.appendChild(makeArtEl(Math.round(innerW * .62), hTall - 24, seed + 110));
      top.append(t1, t2); paper.appendChild(top);
      paper.appendChild(makeTextBlock(9, innerW, seed + 370, lines));
    }

    const wordPxEst = Math.round((word.length * 8.5 + 8) * scaleFactor);
    let targetLine = null;
    if(!noWord && word){
      const eligible = lines.filter(el => (+el.dataset.w) >= Math.max(wordPxEst + 14, Math.round(108 * scaleFactor)));
      const pool = eligible.length ? eligible : lines;
      if(pool.length) targetLine = pool[(rng() * pool.length) | 0];
    }

    for(let i = 0; i < lines.length; i++){
      const ln = lines[i], w = +ln.dataset.w, s = +ln.dataset.s;
      if(ln === targetLine){
        ln.classList.add('has-word');
        const spare = Math.max(0, w - wordPxEst - 6);
        const leftW = spare > 16 ? Math.round(spare * (.12 + rng() * .74)) : 0;
        const rightW = Math.max(0, spare - leftW);
        if(leftW >= 10) ln.appendChild(makeGibberishCanvas(leftW, s + 1, false));
        const wSpan = document.createElement('span');
        wSpan.className = 'np-word';
        ln.appendChild(wSpan);
        state.wordEl = wSpan;
        if(rightW >= 10) ln.appendChild(makeGibberishCanvas(rightW, s + 9, false));
      }else{
        const fillW = Math.max(24, Math.round(w * (.78 + rng() * .22)));
        ln.appendChild(makeGibberishCanvas(fillW, s, false));
      }
    }
    renderNewspaperWord();
  }

  function renderNewspaperWord(){
    const wEl = state.wordEl;
    if(!wEl) return;
    const chars = [...state.word];
    wEl.innerHTML = chars.map((ch, i) => `<span class="${i < state.idx ? 'np-ch typed' : 'np-ch'}">${ch}</span>`).join('');
  }

  function pickNewNewspaper(animate = true){
    const locked = isPanicLocked();
    if(locked){
      state.word = '';
      state.idx = 0;
    }else{
      let next = state.word;
      for(let i = 0; i < 8 && next === state.word; i++){
        next = DISINFO_WORDS[(Math.random() * DISINFO_WORDS.length) | 0];
      }
      state.word = next;
      state.idx = 0;
    }
    state.seed = (Math.random() * 1e9) | 0;
    state.patternIdx = (state.patternIdx + 1 + ((Math.random() * 3) | 0)) % 8;
    buildNewspaperDOM(state.word, locked);
    if(state.paperEl){
      const p = state.paperEl;
      clearTimeout(p._st);
      clearTimeout(p._et);
      p.classList.remove('np-spawn', 'np-err');
      if(animate){
        void p.offsetWidth;
        p.classList.add('np-spawn');
        p._st = setTimeout(() => p.classList.remove('np-spawn'), 220);
      }
    }
  }

  function burstLineSparks(viewVal){
    const pos = getLineHeadScreenPos(viewVal);
    const absV = Math.min(DISINFO_LIMIT, Math.abs(viewVal));
    const cols = absV >= 8 ? ['#ff2e4c','#f5c542','#fff'] : ['#f5c542','#4cd97b','#fff'];
    for(let i = 0; i < 8; i++){
      const a = (6.283 / 8) * i + .25, dist = 14 + (i % 3) * 7;
      const px = document.createElement('div');
      px.className = 'fx-px';
      px.style.background = cols[i % cols.length];
      px.style.left = (pos.x - 2) + 'px';
      px.style.top = (pos.y - 2) + 'px';
      document.body.appendChild(px);
      px.animate([
        {transform:'translate(0,0)', opacity:1},
        {transform:`translate(${Math.round(Math.cos(a) * dist)}px,${Math.round(Math.sin(a) * dist)}px)`, opacity:0}
      ], {duration:280, easing:'ease-out', fill:'forwards'}).onfinish = () => px.remove();
    }
  }

  function launchNewspaperToScale(nextViewVal){
    const paper = state.paperEl;
    if(!paper) return;
    const pr = paper.getBoundingClientRect();
    const target = getLineHeadScreenPos(nextViewVal);
    const clone = paper.cloneNode(true);
    const origCvs = paper.querySelectorAll('canvas'), cloneCvs = clone.querySelectorAll('canvas');
    for(let i = 0; i < origCvs.length && i < cloneCvs.length; i++){
      cloneCvs[i].getContext('2d').drawImage(origCvs[i], 0, 0);
    }
    clone.id = '';
    clone.classList.remove('np-spawn', 'np-err');
    clone.classList.add('np-fly-clone');
    clone.style.left = pr.left + 'px';
    clone.style.top = pr.top + 'px';
    clone.style.width = pr.width + 'px';
    clone.style.height = pr.height + 'px';
    document.body.appendChild(clone);

    const dx = target.x - (pr.left + pr.width / 2);
    const dy = target.y - (pr.top + pr.height / 2);

    clone.animate([
      {transform:'translate(0,0) scale(1) rotate(0deg)', opacity:1},
      {transform:`translate(${Math.round(dx * .55)}px,${Math.round(dy * .45 - 18)}px) scale(.44) rotate(-14deg)`, opacity:.9},
      {transform:`translate(${Math.round(dx)}px,${Math.round(dy)}px) scale(.1) rotate(-26deg)`, opacity:.05}
    ], {duration:260, easing:'cubic-bezier(.25,.8,.25,1)', fill:'forwards'}).onfinish = () => {
      clone.remove();
      burstLineSparks(nextViewVal);
    };
  }

  function applyPush(byCol, isLocal){
    const S = getGameState();
    if(!S || !S.disinfo || isPanicLocked()) return;
    const delta = byCol === 'w' ? 1 : -1;
    S.disinfo.balance = Math.max(-DISINFO_LIMIT, Math.min(DISINFO_LIMIT, S.disinfo.balance + delta));
    const viewAfter = getViewVal();
    if(!isLocal) burstLineSparks(viewAfter);

    let panickedCol = null;
    if(S.disinfo.balance >= DISINFO_LIMIT) panickedCol = 'b';
    else if(S.disinfo.balance <= -DISINFO_LIMIT) panickedCol = 'w';

    if(panickedCol){
      /* Scale stays pinned at +/-10 on the panicking side until their 2 panic turns finish */
      S.disinfo.panic[panickedCol] = 2;
      if(state.api?.onPanic) state.api.onPanic(panickedCol);
    }
    state.api?.saveLocalState?.();
    render();
    state.api?.updateUI?.();
  }

  function processChar(rawKey){
    if(!canType() || !state.word) return false;
    if(rawKey.length !== 1) return false;

    const lower = rawKey.toLowerCase();
    let ch = null;
    if(/^[а-яё]$/.test(lower)) ch = lower.replace('ё', 'е');
    else if(EN_TO_RU[lower]) ch = EN_TO_RU[lower];
    else return false;

    const expected = state.word[state.idx].toLowerCase().replace('ё', 'е');

    if(ch === expected){
      state.idx++;
      renderNewspaperWord();
      if(state.idx >= state.word.length){
        const S = getGameState();
        const nextRaw = Math.max(-DISINFO_LIMIT, Math.min(DISINFO_LIMIT, S.disinfo.balance + (S.myColor === 'w' ? 1 : -1)));
        const nextView = S.myColor === 'b' ? -nextRaw : nextRaw;
        launchNewspaperToScale(nextView);
        applyPush(S.myColor, true);
        state.api?.sendNet?.({type:'disinfo_push', by:S.myColor});
        pickNewNewspaper(true);
      }
    }else{
      state.idx = 0;
      renderNewspaperWord();
      const p = state.paperEl;
      if(p){
        clearTimeout(p._st);
        clearTimeout(p._et);
        p.classList.remove('np-spawn', 'np-err');
        void p.offsetWidth;
        p.classList.add('np-err');
        p._et = setTimeout(() => p.classList.remove('np-err'), 250);
      }
    }
    return true;
  }

  function render(){
    if(!state.rootEl) return;
    const active = canType(), locked = isPanicLocked();
    state.rootEl.classList.toggle('active', active);
    state.rootEl.classList.toggle('locked', !active);
    if(locked && state.word){
      pickNewNewspaper(true);
    }else if(!locked && !state.word){
      pickNewNewspaper(true);
    }
  }

  function mountDOM(){
    if(state.mounted) return;
    state.mounted = true;

    if(!document.getElementById('disinfo-styles')){
      const st = document.createElement('style');
      st.id = 'disinfo-styles';
      st.textContent = DISINFO_CSS;
      document.head.appendChild(st);
    }

    const mobIn = document.createElement('input');
    mobIn.id = 'disinfo-mobile-input';
    mobIn.type = 'text';
    mobIn.autocomplete = 'off';
    mobIn.autocorrect = 'off';
    mobIn.autocapitalize = 'off';
    mobIn.spellcheck = false;
    mobIn.setAttribute('aria-hidden', 'true');
    document.body.appendChild(mobIn);
    state.mobileInput = mobIn;

    const root = document.createElement('div');
    root.id = 'disinfo-system';
    root.className = 'locked';
    root.innerHTML =
      '<div class="disinfo-title">ДЕЗИНФОРМАЦИЯ</div>' +
      '<div class="disinfo-body">' +
        '<canvas id="disinfo-line-canvas" width="28" height="192"></canvas>' +
        '<div class="disinfo-paper-stage">' +
          '<div class="disinfo-paper-stack-bg"></div>' +
          '<div class="disinfo-paper" id="disinfo-paper"></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);

    state.rootEl = root;
    state.lineCanvas = document.getElementById('disinfo-line-canvas');
    state.paperEl = document.getElementById('disinfo-paper');

    state.paperEl.addEventListener('click', () => {
      if(window.innerWidth <= 768 && canType()){
        mobIn.value = '';
        mobIn.focus();
      }
    });
    mobIn.addEventListener('input', () => {
      const v = mobIn.value;
      mobIn.value = '';
      if(!v || !canType()) return;
      for(const ch of v) processChar(ch);
    });
  }

  window.DisinfoSystem = {
    LIMIT: DISINFO_LIMIT,
    init(api){
      state.api = api;
      mountDOM();
      buildJaggedPoints();
      pickNewNewspaper(false);
      render();
      if(!state.lineAnim) drawJaggedScaleLoop();
    },
    isPanicLocked,
    canType,
    render,
    resetVisual(){
      state.displayVal = 0;
      pickNewNewspaper(false);
      render();
    },
    syncDisplay(){
      state.displayVal = getViewVal();
      render();
    },
    onRemotePush(byCol){
      applyPush(byCol, false);
    },
    handleKeyDown(e){
      if(e.ctrlKey || e.metaKey || e.altKey) return false;
      const activeEl = document.activeElement;
      if(activeEl?.tagName === 'INPUT' && activeEl.id !== 'disinfo-mobile-input') return false;
      if(!canType()) return false;
      if(e.repeat) return true;
      return processChar(e.key);
    },
    onResize(){
      if(!state.mounted) return;
      const bp = getBreakpointKey();
      if(bp !== state.lastBp){
        buildNewspaperDOM(state.word, isPanicLocked());
      }
    }
  };
})();