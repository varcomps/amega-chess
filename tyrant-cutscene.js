/**
 * tyrant-cutscene.js
 * Chess-native Pixel-Art Cutscene for the Iron Tyrant awakening.
 *
 * Art direction tailored strictly to this chessboard game:
 * - Fractured square stone tile (16x16) mounted INSIDE the target .square at z-index: 4
 *   strictly UNDER .piece (z-index: 10) — never draws on top of the King!
 * - Exact tile palette matching (light #c9c3b8 / dark #5e6773 / fog.light / fog.dark)
 *   for both the shattered flagstone slabs, seam cracks on 4 orthogonal neighbors, and flying chips.
 * - Exact integer pixel scaling locked to native sprite scale (--spr-size / naturalWidth).
 * - Chess-native Hitstop: flashes the Tyrant's 8 Queen-move axes (ranks, files, diagonals)
 *   rather than generic radial lines.
 * - Beveled pixel-art manga panels matching the game's .px-panel UI style + unidirectional JoJo "ゴ".
 *
 * Exposes window.TyrantCutscene.play(fx, ctx).
 */
(function () {
  'use strict';

  // Crisp pixel-art JoJo katakana "ゴ" in 3 integer sizes (zero dither holes)
  const GO_LARGE = [
    '.........##.#',
    '..........#.#',
    '.########....',
    '.#########...',
    '........##...',
    '........##...',
    '........##...',
    '........##...',
    '.#########...',
    '.#########...',
    '..#######....'
  ];

  const GO_MED = [
    '.......#.#',
    '........#.',
    '.######...',
    '.#######..',
    '......##..',
    '......##..',
    '.#######..',
    '.######...'
  ];

  const GO_SMALL = [
    '.....##',
    '.####..',
    '....#..',
    '....#..',
    '.####..'
  ];

  // 16x16 shattered SQUARE stone chess tile (1:1 pixel density with the 16x16 pieces).
  // Splits along orthogonal rank/file seams + diagonal corner fractures with a sunken square center.
  // '.' = untouched tile surface, 'H' = raised stone rim highlight, 'M' = tilted slab body,
  // 'S' = fracture wall shadow, 'D' = deep crack/sunken recess, 'G' = cooling impact fissure.
  const TILE_CRACK_16 = [
    '....H.DS...H....',
    '.HH.M.DS..HMH...',
    'HMMM..DS..MMMH..',
    '.M.DD.DS.DD.M...',
    '..SDDDDSDDDS.HH.',
    'HHSDDGDDGDDDSMMH',
    'M.SDDGGGGDDDS.M.',
    'DDSDGGDDGGDDSDD.',
    'SDDDGDDDDGDDDSDS',
    '.MSDDGGGGDDDS..H',
    'HMMSDDGDDGDDDSMM',
    '..SDDDDHSDDDS..H',
    '..SDD.DH.SDD.HM.',
    '.HMM..DH..SMMMH.',
    '..MH..DH...MMH..',
    '......DH........'
  ];

  // Fallback 16x16 King bitmap (used only if PNG isn't loaded yet)
  const FALLBACK_KING = [
    '.......##.......',
    '......#OO#......',
    '.....######.....',
    '......#OO#......',
    '....###OO###....',
    '...#OO#OO#OO#...',
    '...#OOOOOOOO#...',
    '....#OOOOOO#....',
    '.....#OOOO#.....',
    '.....#OOOO#.....',
    '....#OOOOOO#....',
    '....#OOOOOO#....',
    '...#OOOOOOOO#...',
    '..#OOOOOOOOOO#..',
    '..############..',
    '................'
  ];

  // Exact stone palettes matching f9 (3).html's chessboard CSS tokens
  const TILE_PALETTES = {
    light:     { hi: '#efeae0', mid: '#b0a99d', sh: '#706a61', pit: '#120f1a' },
    dark:      { hi: '#8b96a6', mid: '#4b535e', sh: '#2b303a', pit: '#0a0810' },
    fog_light: { hi: '#4b4569', mid: '#231f33', sh: '#151221', pit: '#07050c' },
    fog_dark:  { hi: '#3a3454', mid: '#181526', sh: '#0e0c17', pit: '#05040a' }
  };

  let activeCleanup = null;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /**
   * Snappy anime ease-out with subtle 1-beat overshoot for manga panel entrances.
   */
  function easeOutSnap(u) {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    const c1 = 1.15;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  }

  /**
   * Converts HSL (h: 0..360, s: 0..100, l: 0..100) to #rrggbb hex string.
   */
  function hslToHex(h, s, l) {
    s /= 100;
    l /= 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const toHex = x => Math.round(x * 255).toString(16).padStart(2, '0');
    return '#' + toHex(f(0)) + toHex(f(8)) + toHex(f(4));
  }

  /**
   * Detects the exact stone palette of a chessboard .square element.
   */
  function getTilePalette(sq) {
    if (!sq) return TILE_PALETTES.dark;
    const isFog = sq.classList.contains('fog');
    const isLight = sq.classList.contains('light');
    if (isFog) return isLight ? TILE_PALETTES.fog_light : TILE_PALETTES.fog_dark;
    return isLight ? TILE_PALETTES.light : TILE_PALETTES.dark;
  }

  /**
   * Safely finds a .square element by its board dataset (r, c), ignoring out-of-bounds.
   */
  function findSquare(boardEl, r, c) {
    if (!boardEl) return null;
    for (let i = 0; i < boardEl.children.length; i++) {
      const sq = boardEl.children[i];
      if (+sq.dataset.r === r && +sq.dataset.c === c) return sq;
    }
    return null;
  }

  /**
   * Builds a fallback 16x16 white+black sprite canvas matching the game's PNG format.
   */
  function buildFallbackSprite() {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const g = c.getContext('2d');
    for (let y = 0; y < 16; y++) {
      const row = FALLBACK_KING[y];
      for (let x = 0; x < 16; x++) {
        if (row[x] === '#') { g.fillStyle = '#000000'; g.fillRect(x, y, 1, 1); }
        else if (row[x] === 'O') { g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); }
      }
    }
    return c;
  }

  /**
   * Exact Canvas2D equivalent of the game's SVG feColorMatrix tint:
   * Maps white -> fillCol, black -> outlineCol, preserving crisp pixel alpha.
   * Optional `glintPos` sweeps a crisp 2px metallic diagonal sheen inside the sprite alpha.
   */
  function tintSprite(src, fillCol, outlineCol, glintPos) {
    const w = src.naturalWidth || src.width || 16;
    const h = src.naturalHeight || src.height || 16;

    const c1 = document.createElement('canvas');
    c1.width = w;
    c1.height = h;
    const g1 = c1.getContext('2d');
    g1.imageSmoothingEnabled = false;
    g1.drawImage(src, 0, 0, w, h);
    g1.globalCompositeOperation = 'multiply';
    g1.fillStyle = fillCol;
    g1.fillRect(0, 0, w, h);
    g1.globalCompositeOperation = 'destination-in';
    g1.drawImage(src, 0, 0, w, h);

    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const go = out.getContext('2d');
    go.imageSmoothingEnabled = false;
    go.drawImage(c1, 0, 0);

    if (outlineCol && outlineCol !== '#000000') {
      const c2 = document.createElement('canvas');
      c2.width = w;
      c2.height = h;
      const g2 = c2.getContext('2d');
      g2.imageSmoothingEnabled = false;
      g2.fillStyle = '#ffffff';
      g2.fillRect(0, 0, w, h);
      g2.globalCompositeOperation = 'difference';
      g2.drawImage(src, 0, 0, w, h);
      g2.globalCompositeOperation = 'multiply';
      g2.fillStyle = outlineCol;
      g2.fillRect(0, 0, w, h);
      g2.globalCompositeOperation = 'destination-in';
      g2.drawImage(src, 0, 0, w, h);

      go.globalCompositeOperation = 'lighter';
      go.drawImage(c2, 0, 0);
      go.globalCompositeOperation = 'destination-in';
      go.drawImage(src, 0, 0, w, h);
    }

    if (typeof glintPos === 'number') {
      go.globalCompositeOperation = 'source-atop';
      go.fillStyle = 'rgba(255, 255, 255, 0.42)';
      const band = Math.round(glintPos * (w + h + 6)) - h - 2;
      for (let y = 0; y < h; y++) {
        go.fillRect(band + y, y, 2, 1);
      }
      go.globalCompositeOperation = 'source-over';
    }

    return out;
  }

  /**
   * Solid monochrome pixel silhouette (for dark emergence & crisp hitstop impact frames).
   */
  function silhouetteSprite(src, color) {
    const w = src.naturalWidth || src.width || 16;
    const h = src.naturalHeight || src.height || 16;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0, w, h);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    return c;
  }

  /**
   * Draws an integer Bresenham pixel line (used strictly for the Tyrant's 8 chess move axes).
   */
  function pxLine(ctx, x0, y0, x1, y1, col, sz) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    ctx.fillStyle = col;
    for (let guard = 0; guard < 2000; guard++) {
      ctx.fillRect(x0, y0, sz, sz);
      if (x0 === x1 && y0 === y1) break;
      const e2 = err << 1;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  /**
   * Draws a crisp square-grid shockwave aligned strictly with the chessboard geometry.
   * Starts as a solid square frame and splits cleanly into 4 receding corner brackets.
   */
  function drawSquareShockwave(ctx, cx, cy, half, col, innerCol, thick, progress) {
    cx |= 0; cy |= 0; half |= 0;
    if (half < 2) return;
    const x0 = cx - half;
    const y0 = cy - half;
    const len = half * 2 + 1;
    const gap = progress > 0.35 ? Math.max(2, Math.round(len * ((progress - 0.35) * 1.1))) : 0;

    const strokeBox = (bx, by, bl, t, c, g) => {
      ctx.fillStyle = c;
      if (!g) {
        ctx.fillRect(bx, by, bl, t);
        ctx.fillRect(bx, by + bl - t, bl, t);
        ctx.fillRect(bx, by, t, bl);
        ctx.fillRect(bx + bl - t, by, t, bl);
      } else {
        const seg = Math.max(2, Math.floor((bl - g) / 2));
        if (seg <= 0) return;
        ctx.fillRect(bx, by, seg, t);
        ctx.fillRect(bx + bl - seg, by, seg, t);
        ctx.fillRect(bx, by + bl - t, seg, t);
        ctx.fillRect(bx + bl - seg, by + bl - t, seg, t);
        ctx.fillRect(bx, by, t, seg);
        ctx.fillRect(bx, by + bl - seg, t, seg);
        ctx.fillRect(bx + bl - t, by, t, seg);
        ctx.fillRect(bx + bl - t, by + bl - seg, t, seg);
      }
    };

    strokeBox(x0, y0, len, thick, col, gap);
    if (innerCol && half > 4 && progress < 0.72) {
      strokeBox(x0 + thick, y0 + thick, len - thick * 2, 1, innerCol, gap ? Math.max(2, gap - 2) : 0);
    }
  }

  /**
   * Draws 4 crisp corner brackets framing a chessboard square (anticipation target lock).
   */
  function drawTileBrackets(ctx, cx, cy, half, armLen, col) {
    cx |= 0; cy |= 0; half |= 0; armLen |= 0;
    if (half < 2 || armLen < 1) return;
    const x0 = cx - half;
    const y0 = cy - half;
    const x1 = cx + half;
    const y1 = cy + half;
    ctx.fillStyle = col;
    // Top-left
    ctx.fillRect(x0, y0, armLen, 1);
    ctx.fillRect(x0, y0, 1, armLen);
    // Top-right
    ctx.fillRect(x1 - armLen + 1, y0, armLen, 1);
    ctx.fillRect(x1, y0, 1, armLen);
    // Bottom-left
    ctx.fillRect(x0, y1, armLen, 1);
    ctx.fillRect(x0, y1 - armLen + 1, 1, armLen);
    // Bottom-right
    ctx.fillRect(x1 - armLen + 1, y1, armLen, 1);
    ctx.fillRect(x1, y1 - armLen + 1, 1, armLen);
  }

  /**
   * Paints the 16x16 fractured stone tile decal onto an in-square canvas (strictly UNDER .piece!).
   * Uses the exact palette of that square; cools central fissures and recedes cleanly at the end.
   */
  function renderCenterTileCrack(canvas, pal, heat, settle) {
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, 16, 16);
    if (settle >= 1) return;

    const glowCol = heat > 0.72
      ? '#fff6cc'
      : heat > 0.44
        ? '#f5c542'
        : heat > 0.20
          ? '#a855f7'
          : pal.pit;

    // Stepped outer-to-inner recede using Chebyshev (square!) distance
    const maxRing = Math.ceil((1 - settle) * 8);

    for (let r = 0; r < 16; r++) {
      const row = TILE_CRACK_16[r];
      for (let col = 0; col < 16; col++) {
        const ch = row[col];
        if (ch === '.') continue;
        if (settle > 0) {
          const ring = Math.max(Math.abs(col - 7.5), Math.abs(r - 7.5));
          if (ring > maxRing) continue;
        }
        if (ch === 'D') c.fillStyle = pal.pit;
        else if (ch === 'S') c.fillStyle = pal.sh;
        else if (ch === 'M') c.fillStyle = pal.mid;
        else if (ch === 'H') c.fillStyle = pal.hi;
        else if (ch === 'G') c.fillStyle = glowCol;
        c.fillRect(col, r, 1, 1);
      }
    }
  }

  /**
   * Paints a matching seam fracture stub along the touching edge of an adjacent orthogonal square.
   * `side` is the edge of the neighbor square that touches the center tile ('top'|'bottom'|'left'|'right').
   */
  function renderNeighborSeamCrack(canvas, pal, side, heat, settle) {
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, 16, 16);
    if (settle >= 0.65) return;

    const depth = settle > 0.25 ? 2 : 4;
    const tipCol = heat > 0.5 ? '#f5c542' : pal.pit;

    const put = (x, y, col) => {
      if (x >= 0 && x < 16 && y >= 0 && y < 16) {
        c.fillStyle = col;
        c.fillRect(x, y, 1, 1);
      }
    };

    if (side === 'bottom') {
      // Top neighbor's bottom edge (y = 15 going up)
      for (let i = 0; i < depth; i++) {
        put(6, 15 - i, i === 0 ? tipCol : pal.pit);
        put(7, 15 - i, pal.sh);
        if (i < depth - 1) put(5, 15 - i, pal.hi);
      }
      if (depth >= 3) { put(5, 14, pal.mid); put(8, 15, pal.hi); }
    } else if (side === 'top') {
      // Bottom neighbor's top edge (y = 0 going down)
      for (let i = 0; i < depth; i++) {
        put(6, i, i === 0 ? tipCol : pal.pit);
        put(7, i, pal.hi);
        if (i < depth - 1) put(5, i, pal.sh);
      }
      if (depth >= 3) { put(8, 1, pal.mid); put(5, 0, pal.sh); }
    } else if (side === 'right') {
      // Left neighbor's right edge (x = 15 going left)
      for (let i = 0; i < depth; i++) {
        put(15 - i, 7, i === 0 ? tipCol : pal.pit);
        put(15 - i, 8, pal.sh);
        if (i < depth - 1) put(15 - i, 6, pal.hi);
      }
      if (depth >= 3) { put(14, 9, pal.mid); put(15, 6, pal.hi); }
    } else if (side === 'left') {
      // Right neighbor's left edge (x = 0 going right)
      for (let i = 0; i < depth; i++) {
        put(i, 7, i === 0 ? tipCol : pal.pit);
        put(i, 8, pal.hi);
        if (i < depth - 1) put(i, 6, pal.sh);
      }
      if (depth >= 3) { put(1, 9, pal.mid); put(0, 6, pal.sh); }
    }
  }

  /**
   * Draws a compact 3-tone top-lit pixel stone-dust puff (using the impacted tile's palette!).
   */
  function drawPixelPuff(ctx, cx, cy, rad, pal) {
    cx |= 0; cy |= 0; rad |= 0;
    if (rad <= 0) return;
    if (rad === 1) {
      ctx.fillStyle = pal.hi;
      ctx.fillRect(cx, cy, 1, 1);
      return;
    }
    // Crisp chamfered pixel square-puff (matches blocky chessboard aesthetic!)
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        if (Math.abs(dx) === rad && Math.abs(dy) === rad) continue; // Chamfered corners only
        if (dy === rad) ctx.fillStyle = pal.sh;
        else if (dy === -rad || dx === -rad) ctx.fillStyle = pal.hi;
        else ctx.fillStyle = pal.mid;
        ctx.fillRect(cx + dx, cy + dy, 1, 1);
      }
    }
  }

  /**
   * Draws a crisp pixel-art JoJo "ゴ" bitmap with bold black outline and beveled magenta fill.
   */
  function drawPixelGo(ctx, bmp, ox, oy) {
    ox |= 0; oy |= 0;
    const h = bmp.length;
    const w = bmp[0].length;
    const isOn = (r, c) => r >= 0 && r < h && c >= 0 && c < w && bmp[r][c] === '#';

    ctx.fillStyle = '#090412';
    for (let r = -1; r <= h; r++) {
      for (let c = -1; c <= w; c++) {
        if (isOn(r, c)) continue;
        if (isOn(r - 1, c) || isOn(r + 1, c) || isOn(r, c - 1) || isOn(r, c + 1)) {
          ctx.fillRect(ox + c, oy + r, 1, 1);
        }
      }
    }
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        if (!isOn(r, c)) continue;
        const topEdge = !isOn(r - 1, c);
        const botEdge = !isOn(r + 1, c);
        ctx.fillStyle = topEdge ? '#f8c8ff' : botEdge ? '#86198f' : '#e879f9';
        ctx.fillRect(ox + c, oy + r, 1, 1);
      }
    }
  }

  /**
   * Draws a sharp 4-point pixel-art star flare.
   */
  function drawPixelStar(ctx, cx, cy, rad, coreCol, armCol) {
    cx |= 0; cy |= 0; rad |= 0;
    if (rad <= 0) return;
    ctx.fillStyle = armCol;
    ctx.fillRect(cx - rad, cy, rad * 2 + 1, 1);
    ctx.fillRect(cx, cy - rad, 1, rad * 2 + 1);
    if (rad >= 3) {
      const diag = Math.max(1, rad >> 1);
      for (let i = 1; i <= diag; i++) {
        ctx.fillRect(cx - i, cy - i, 1, 1);
        ctx.fillRect(cx + i, cy - i, 1, 1);
        ctx.fillRect(cx - i, cy + i, 1, 1);
        ctx.fillRect(cx + i, cy + i, 1, 1);
      }
      ctx.fillStyle = coreCol;
      ctx.fillRect(cx - 1, cy - 1, 3, 3);
    }
  }

  /**
   * Draws a manga panel framed with the game's exact .px-panel pixel bevel aesthetic.
   */
  function drawMangaPanel(ctx, x, y, w, h, hiCol, shCol, drawInterior) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    if (w < 10 || h < 10) return;

    // Hard stepped pixel shadow matching .px-panel
    ctx.fillStyle = '#07050c';
    ctx.fillRect(x + 3, y + 3, w, h);

    // Outer black outline
    ctx.fillStyle = '#07050c';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);

    // Beveled stone/accent rim (top-left bright, bottom-right shaded)
    ctx.fillStyle = hiCol;
    ctx.fillRect(x - 1, y - 1, w + 2, 1);
    ctx.fillRect(x - 1, y - 1, 1, h + 2);
    ctx.fillStyle = shCol;
    ctx.fillRect(x - 1, y + h, w + 2, 1);
    ctx.fillRect(x + w, y - 1, 1, h + 2);

    // Inner black keyline
    ctx.fillStyle = '#07050c';
    ctx.fillRect(x, y, w, h);

    const ix = x + 1, iy = y + 1, iw = w - 2, ih = h - 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ix, iy, iw, ih);
    ctx.clip();
    drawInterior(ctx, ix, iy, iw, ih);
    ctx.restore();
  }

  /**
   * Draws a pixel-art sprite at exact integer coordinates with an optional crisp offset shadow.
   */
  function drawSprite(ctx, spr, shadowSpr, cx, cy, dw, dh, shOff) {
    const x = Math.round(cx - dw / 2);
    const y = Math.round(cy - dh / 2);
    if (shadowSpr && shOff) {
      ctx.drawImage(shadowSpr, x + shOff, y + shOff, Math.round(dw), Math.round(dh));
    }
    ctx.drawImage(spr, x, y, Math.round(dw), Math.round(dh));
  }

  /**
   * Main entry point: plays the chess-native Iron Tyrant awakening cutscene.
   */
  function play(fx, ctx) {
    try {
      if (activeCleanup) activeCleanup();
      if (!fx || !ctx || !ctx.boardEl) return;

      const isBlack = fx.col === 'b';
      const targetSq = findSquare(ctx.boardEl, fx.r, fx.c) || ctx.getSquare?.(fx.r, fx.c);
      const liveImg = targetSq?.querySelector('img.gi');
      const targetPal = getTilePalette(targetSq);

      const baseSrc = (liveImg && liveImg.complete && liveImg.naturalWidth > 0)
        ? liveImg
        : buildFallbackSprite();

      // Exact integer pixel scale matching the game's board sprites (zero downsampling!)
      const nativeW = baseSrc.naturalWidth || baseSrc.width || 16;
      const cssSpr0 = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--spr-size')) || 32;
      const P = Math.max(2, Math.round(cssSpr0 / nativeW));

      // Bake all sprite variants ONCE via pure Canvas2D (24 smooth pearl-metallic frames + diagonal sheen)
      const bakeSprites = (src) => {
        const bodyCol = isBlack ? '#1e192e' : '#f8fafc';
        const outCol = isBlack ? '#9a92b8' : '#09070e';
        const steps = 24;
        const prism = [];
        for (let i = 0; i < steps; i++) {
          const hue = (44 + (i / steps) * 360) % 360;
          const fill = isBlack ? hslToHex(hue, 48, 28) : hslToHex(hue, 56, 78);
          const rim = isBlack ? hslToHex((hue + 20) % 360, 72, 74) : '#09070e';
          const glint = (i % 12) < 8 ? ((i % 12) / 7) : null;
          prism.push(tintSprite(src, fill, rim, glint));
        }
        return {
          w: src.naturalWidth || src.width || 16,
          h: src.naturalHeight || src.height || 16,
          normal: tintSprite(src, bodyCol, outCol, null),
          shadow: silhouetteSprite(src, '#07050c'),
          white: silhouetteSprite(src, '#ffffff'),
          gold: silhouetteSprite(src, '#f5c542'),
          prism
        };
      };

      let SPR = bakeSprites(baseSrc);

      if (baseSrc !== liveImg) {
        const loader = new Image();
        loader.onload = () => {
          if (!stopped && loader.naturalWidth > 0) SPR = bakeSprites(loader);
        };
        loader.src = liveImg?.getAttribute('src') || 'Sprites/Boardgames_Chess_Piece_King_Big.png';
      }

      // Fullscreen overlay canvas for manga panels, falling Tyrant, hitstop, sparks & chunks
      const cv = document.createElement('canvas');
      cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100050;image-rendering:pixelated;image-rendering:crisp-edges;';
      let vw = cv.width = Math.ceil(innerWidth / P);
      let vh = cv.height = Math.ceil(innerHeight / P);
      const g = cv.getContext('2d');
      g.imageSmoothingEnabled = false;
      document.body.appendChild(cv);

      let rafId = null;
      let stopped = false;

      // In-square fractured stone canvases (mounted at z-index: 4, STRICTLY UNDER .piece at z-index: 10!)
      const tileDecals = [];

      const setBoardKingVisible = (visible) => {
        const sq = findSquare(ctx.boardEl, fx.r, fx.c);
        const unit = sq?.querySelector('.piece');
        if (unit) unit.style.opacity = visible ? '' : '0';
      };

      // Hide DOM piece until Tyrant lands and settles
      setBoardKingVisible(false);

      /**
       * Mounts the 16x16 fractured tile canvas directly inside the target .square (z-index: 4),
       * plus seam cracks along the touching edges of the 4 orthogonal neighbor squares.
       */
      function mountTileFracture() {
        const makeDecal = (sq) => {
          const dc = document.createElement('canvas');
          dc.width = 16;
          dc.height = 16;
          dc.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;image-rendering:pixelated;image-rendering:crisp-edges;';
          sq.appendChild(dc);
          return dc;
        };

        const centerSq = findSquare(ctx.boardEl, fx.r, fx.c);
        if (centerSq) {
          tileDecals.push({
            kind: 'center',
            canvas: makeDecal(centerSq),
            pal: getTilePalette(centerSq)
          });

          // Screen-space visual orientation check (flipped board for black flips top/bottom neighbors)
          const centerRect = centerSq.getBoundingClientRect();
          const neighbors = [
            { r: fx.r - 1, c: fx.c },
            { r: fx.r + 1, c: fx.c },
            { r: fx.r, c: fx.c - 1 },
            { r: fx.r, c: fx.c + 1 }
          ];
          for (let i = 0; i < neighbors.length; i++) {
            const nSq = findSquare(ctx.boardEl, neighbors[i].r, neighbors[i].c);
            if (!nSq) continue;
            const nr = nSq.getBoundingClientRect();
            const dy = nr.top - centerRect.top;
            const dx = nr.left - centerRect.left;
            let side = null;
            if (Math.abs(dy) > Math.abs(dx)) side = dy < 0 ? 'bottom' : 'top';
            else side = dx < 0 ? 'right' : 'left';
            tileDecals.push({
              kind: 'neighbor',
              side,
              canvas: makeDecal(nSq),
              pal: getTilePalette(nSq)
            });
          }
        }
      }

      // Deterministic JoJo "ゴ" stream moving strictly right-upward from the King
      const jojoStream = [
        { rowFrac: 0.56, offset: 0.00, speed: 0.44, phase: 0.0, amp: 2.2 },
        { rowFrac: 0.26, offset: 0.20, speed: 0.47, phase: 1.5, amp: 1.8 },
        { rowFrac: 0.72, offset: 0.40, speed: 0.42, phase: 2.8, amp: 2.4 },
        { rowFrac: 0.40, offset: 0.60, speed: 0.46, phase: 4.1, amp: 2.0 },
        { rowFrac: 0.22, offset: 0.80, speed: 0.43, phase: 5.3, amp: 2.0 }
      ];

      // Rising golden-violet embers inside Panel 3
      const p3Embers = Array.from({ length: 16 }, (_, i) => ({
        rx: ((i * 37) % 100) / 100 - 0.5,
        ry: ((i * 53) % 100) / 100,
        spd: 0.35 + (i % 4) * 0.14,
        col: ['#f5c542', '#e879f9', '#93c5fd', '#ffffff'][i % 4]
      }));

      // Dynamic FX state
      const FX = {
        impactTriggered: false,
        handedOff: false,
        tx: vw >> 1,
        ty: vh >> 1,
        sqVirtual: SPR.w + 4,
        chunks: [],      // 16 real 4x4 pixel blocks of shattered Old King
        waves: [],       // Expanding square-grid shockwaves
        puffs: [],       // 8 corner-aligned blocky stone-dust puffs
        particles: []    // Exact-tile-colored stone masonry chips & gold sparks
      };

      // Tightly tuned director timeline (milliseconds)
      const T = {
        P1_IN: 140,
        P2_IN: 880,
        P3_IN: 1850,
        P3_RIFT: 2260,
        P3_EMERGE: 2380,
        CROUCH: 3120,
        LAUNCH: 3250,
        PANELS_GONE: 3500,
        LOCK_START: 3450,
        FALL_START: 3650,
        IMPACT: 3840,
        HITSTOP_END: 3940,
        HANDOFF: 4260,
        END: 5300
      };

      const t0 = performance.now();
      let lastNow = t0;

      const cleanup = () => {
        if (stopped) return;
        stopped = true;
        if (rafId) cancelAnimationFrame(rafId);
        cv.remove();
        for (let i = 0; i < tileDecals.length; i++) tileDecals[i].canvas.remove();
        tileDecals.length = 0;
        setBoardKingVisible(true);
        if (activeCleanup === cleanup) activeCleanup = null;
      };
      activeCleanup = cleanup;

      /**
       * Syncs target chessboard tile center & virtual size.
       */
      function syncTargetCoords() {
        const sq = findSquare(ctx.boardEl, fx.r, fx.c);
        if (!sq) return false;
        const r = sq.getBoundingClientRect();
        FX.tx = Math.round((r.left + r.width / 2) / P);
        FX.ty = Math.round((r.top + r.height / 2) / P);
        FX.sqVirtual = Math.max(SPR.w, Math.round(r.width / P));
        return true;
      }

      /**
       * Fires once when Hitstop releases (3940ms):
       * Mounts the fractured square stone tile UNDER the King, shatters the Old King into
       * 16 real 4x4 sprite blocks, launches square shockwaves, tile-colored stone chips & dust,
       * directional downward board kick, and Chebyshev square-ring tile lift.
       */
      function releaseImpactBurst() {
        FX.impactTriggered = true;
        syncTargetCoords();
        mountTileFracture();

        const cx = FX.tx;
        const cy = FX.ty;
        const halfSq = FX.sqVirtual >> 1;
        const baseFootY = cy + (SPR.h >> 1);
        const cw = SPR.w / 4;
        const ch = SPR.h / 4;

        // 1. Shatter Old King into 16 REAL 4x4 sprite pixel blocks
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            const ox = (c - 1.5) * cw;
            const oy = (r - 1.5) * ch;
            const dirX = (c - 1.5) + (Math.random() - 0.5) * 0.55;
            const dirY = (r - 1.7) + (Math.random() - 0.5) * 0.45;
            FX.chunks.push({
              sx: c * cw, sy: r * ch, sw: cw, sh: ch,
              x: cx + ox,
              y: cy + oy,
              vx: dirX * (34 + Math.random() * 28),
              vy: dirY * (24 + Math.random() * 20) - 46 - Math.random() * 34,
              floorY: baseFootY + Math.random() * 4,
              age: 0,
              maxAge: 0.62 + Math.random() * 0.24
            });
          }
        }

        // 2. Two crisp SQUARE-GRID shockwaves aligned with the chessboard tiles
        FX.waves.push(
          { half: halfSq, maxHalf: Math.round(FX.sqVirtual * 2.8), spd: 130, col: '#fff6cc', inner: '#f5c542', thick: 2, delay: 0 },
          { half: Math.round(halfSq * 0.8), maxHalf: Math.round(FX.sqVirtual * 3.6), spd: 112, col: '#e879f9', inner: '#56c2ff', thick: 1, delay: 0.045 }
        );

        // 3. 8 Chess-aligned pixel stone-dust puffs bursting along the 4 edges & 4 corners of the square
        const dirs8 = [
          [-1, -1], [0, -1], [1, -1],
          [-1,  0],          [1,  0],
          [-1,  1], [0,  1], [1,  1]
        ];
        for (let i = 0; i < dirs8.length; i++) {
          const [dx, dy] = dirs8[i];
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len, uy = dy / len;
          const spd = 24 + (i % 2) * 14 + Math.random() * 10;
          FX.puffs.push({
            x: cx + dx * (halfSq * 0.55),
            y: cy + dy * (halfSq * 0.55),
            vx: ux * spd,
            vy: uy * spd - 6,
            maxR: (i % 2 === 0 ? 3 : 4),
            age: 0,
            maxAge: 0.36 + Math.random() * 0.14
          });
        }

        // 4. Square stone masonry chips in the EXACT palette of the impacted chessboard square
        const stonePal = [targetPal.hi, targetPal.mid, targetPal.sh, targetPal.pit];
        for (let i = 0; i < 16; i++) {
          const ang = (Math.PI * 2 / 16) * i + (Math.random() - 0.5) * 0.3;
          const spd = 28 + Math.random() * 52;
          FX.particles.push({
            x: cx + (Math.random() - 0.5) * FX.sqVirtual * 0.7,
            y: cy + (Math.random() - 0.5) * FX.sqVirtual * 0.5,
            vx: Math.cos(ang) * spd,
            vy: -46 - Math.random() * 54,
            grav: 265, drag: 0.96,
            sz: i % 3 === 0 ? 2 : 1,
            col: stonePal[i % stonePal.length],
            life: 0.50 + Math.random() * 0.28,
            maxL: 0.78,
            floorY: cy + halfSq + Math.random() * 6
          });
        }

        // 5. Crisp sparks shooting strictly along the 8 Queen/Tyrant chess axes
        const sparkPal = ['#ffffff', '#fff6cc', '#f5c542', '#e879f9', '#7dd3fc'];
        for (let i = 0; i < 16; i++) {
          const [dx, dy] = dirs8[i % 8];
          const len = Math.hypot(dx, dy) || 1;
          const spd = (i < 8 ? 82 : 52) + Math.random() * 28;
          FX.particles.push({
            x: cx, y: cy,
            vx: (dx / len) * spd + (Math.random() - 0.5) * 10,
            vy: (dy / len) * spd - 12,
            grav: 140, drag: 0.95,
            sz: i < 8 ? 2 : 1,
            col: sparkPal[i % sparkPal.length],
            life: 0.32 + Math.random() * 0.22,
            maxL: 0.54,
            floorY: cy + halfSq + Math.random() * 10
          });
        }

        // 6. Directional downward board kick + damped recoil
        ctx.boardEl.animate([
          { transform: 'translate3d(0, 0, 0)' },
          { transform: 'translate3d(0, 11px, 0)', offset: 0.14 },
          { transform: 'translate3d(-3px, -5px, 0)', offset: 0.34 },
          { transform: 'translate3d(2px, 3px, 0)', offset: 0.56 },
          { transform: 'translate3d(-1px, -2px, 0)', offset: 0.76 },
          { transform: 'translate3d(0, 0, 0)' }
        ], { duration: 380, easing: 'steps(6, end)' });

        // 7. Square-ring Chebyshev tile shockwave across the chessboard
        for (let i = 0; i < ctx.boardEl.children.length; i++) {
          const cell = ctx.boardEl.children[i];
          const dr = Math.abs(+cell.dataset.r - fx.r);
          const dc = Math.abs(+cell.dataset.c - fx.c);
          const ring = Math.max(dr, dc);
          if (ring === 0 || ring > 6) continue;
          const lift = Math.max(3, 15 - ring * 2);
          cell.animate([
            { transform: 'translate3d(0, 0, 0)' },
            { transform: `translate3d(0, ${-lift}px, 0)`, offset: 0.35 },
            { transform: 'translate3d(0, 2px, 0)', offset: 0.75 },
            { transform: 'translate3d(0, 0, 0)' }
          ], { duration: 420, delay: ring * 58, easing: 'steps(5, end)' });
        }
      }

      /**
       * Main deterministic pixel-art render loop.
       */
      function frame(now) {
        if (stopped) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;
        const ms = now - t0;
        const sec = ms / 1000;

        if (ms >= T.END) return cleanup();

        const nw = Math.ceil(innerWidth / P);
        const nh = Math.ceil(innerHeight / P);
        if (nw !== vw || nh !== vh) {
          vw = cv.width = nw;
          vh = cv.height = nh;
          g.imageSmoothingEnabled = false;
        }

        g.clearRect(0, 0, vw, vh);
        syncTargetCoords();

        const prismIdx = Math.floor(ms / 133) % SPR.prism.length;
        const prismSpr = SPR.prism[prismIdx];
        const halfSq = FX.sqVirtual >> 1;
        const baseFootY = FX.ty + (SPR.h >> 1);

        // ============================================================
        // LAYER 1: OLD KING ON BOARD + SQUARE CHESS-TILE LOCK SHADOW
        // ============================================================
        if (ms < T.HITSTOP_END) {
          let jx = 0, jy = 0;
          if (ms >= 3540 && ms < T.IMPACT) {
            const tick = Math.floor(ms / 38) & 3;
            jx = tick === 0 ? -1 : tick === 2 ? 1 : 0;
            jy = tick === 1 ? 1 : 0;
          }
          // Square chessboard lock shadow + closing corner brackets on the exact target tile
          if (ms >= T.LOCK_START && ms < T.IMPACT) {
            const su = clamp01((ms - T.LOCK_START) / (T.IMPACT - T.LOCK_START));
            const shHalf = Math.max(2, Math.round(halfSq * 0.92 * su));
            g.fillStyle = 'rgba(8, 5, 16, 0.58)';
            g.fillRect(FX.tx - shHalf, FX.ty - shHalf, shHalf * 2 + 1, shHalf * 2 + 1);

            // Corner brackets closing smoothly onto the square's exact edges
            const brHalf = Math.round(halfSq * (1.45 - 0.45 * su));
            const brCol = (Math.floor(ms / 60) & 1) ? '#f5c542' : '#e879f9';
            drawTileBrackets(g, FX.tx, FX.ty, brHalf, Math.max(3, Math.round(halfSq * 0.45)), brCol);
          }
          drawSprite(g, SPR.normal, SPR.shadow, FX.tx + jx, FX.ty + jy, SPR.w, SPR.h, 1);
        }

        // ============================================================
        // LAYER 2: CLEAN CINEMA BACKDROP & LETTERBOX BARS
        // ============================================================
        let bgAlpha = 0;
        let barFrac = 0;
        if (ms < T.LAUNCH) {
          const u = clamp01(ms / 180);
          bgAlpha = u * 0.78;
          barFrac = u;
        } else if (ms < T.PANELS_GONE) {
          const u = 1 - clamp01((ms - T.LAUNCH) / (T.PANELS_GONE - T.LAUNCH));
          bgAlpha = u * 0.78;
          barFrac = u;
        }
        if (bgAlpha > 0.01) {
          g.fillStyle = `rgba(9, 7, 16, ${bgAlpha.toFixed(3)})`;
          g.fillRect(0, 0, vw, vh);
          const barH = Math.round(vh * 0.055 * barFrac);
          if (barH > 0) {
            g.fillStyle = '#07050c';
            g.fillRect(0, 0, vw, barH);
            g.fillRect(0, vh - barH, vw, barH);
            g.fillStyle = '#352f4d';
            g.fillRect(0, barH, vw, 1);
            g.fillRect(0, vh - barH - 1, vw, 1);
          }
        }

        // ============================================================
        // LAYER 3: 3 CHESS-NATIVE MANGA PANELS (Matching .px-panel bevels)
        // ============================================================
        if (ms >= T.P1_IN && ms < T.PANELS_GONE) {
          const exitU = clamp01((ms - 3290) / (T.PANELS_GONE - 3290));
          const exitEase = exitU * exitU * exitU;

          // --- PANEL 1: Upper-Left — Mortal King over dark chessboard stonework ---
          const p1W = Math.min(Math.round(vw * 0.48), SPR.w * 10);
          const p1H = Math.min(Math.round(vh * 0.22), Math.round(SPR.h * 3.4));
          const p1In = easeOutSnap(clamp01((ms - T.P1_IN) / 160));
          const p1TargetX = Math.round(vw * 0.05);
          const p1X = Math.round(-p1W - 8 + (p1TargetX + p1W + 8) * p1In - (vw * 0.68) * exitEase);
          const p1Y = Math.round(vh * 0.09);

          drawMangaPanel(g, p1X, p1Y, p1W, p1H, '#e8e3da', '#6e685f', (c, ix, iy, iw, ih) => {
            // Subtle scrolling dark chessboard masonry inside Panel 1
            const cell = Math.max(8, SPR.w >> 1);
            const drift = Math.floor(sec * 10) % (cell * 2);
            for (let row = 0; row * cell < ih + cell; row++) {
              for (let col = -2; col * cell < iw + cell * 2; col++) {
                c.fillStyle = ((row + col) & 1) === 0 ? '#1d192e' : '#131020';
                c.fillRect(ix + col * cell + drift, iy + row * cell, cell, cell);
              }
            }
            // Subtle darker vignette band around top/bottom
            c.fillStyle = 'rgba(9, 7, 16, 0.45)';
            c.fillRect(ix, iy, iw, 4);
            c.fillRect(ix, iy + ih - 4, iw, 4);

            const kScale = ih >= SPR.h * 2 + 8 ? 2 : 1;
            const kSz = SPR.w * kScale;
            drawSprite(c, SPR.normal, SPR.shadow, ix + (iw >> 1), iy + (ih >> 1), kSz, kSz, 2);
          });

          // --- PANEL 2: Middle-Right — JoJo Menacing Aura + Unidirectional Floating ゴ ---
          if (ms >= T.P2_IN) {
            const p2W = Math.min(Math.round(vw * 0.66), SPR.w * 13);
            const p2H = Math.min(Math.round(vh * 0.24), Math.round(SPR.h * 3.7));
            const p2In = easeOutSnap(clamp01((ms - T.P2_IN) / 160));
            const p2TargetX = vw - p2W - Math.round(vw * 0.05);
            const p2X = Math.round(vw + 8 - (vw + 8 - p2TargetX) * p2In + (vw * 0.75) * exitEase);
            const p2Y = Math.round(vh * 0.34);

            drawMangaPanel(g, p2X, p2Y, p2W, p2H, '#f5a8ff', '#701a75', (c, ix, iy, iw, ih) => {
              c.fillStyle = '#140622';
              c.fillRect(ix, iy, iw, ih);
              const kx = ix + Math.round(iw * 0.21);
              const ky = iy + (ih >> 1);
              c.fillStyle = '#290a42';
              c.fillRect(ix, iy, Math.round(iw * 0.42), ih);
              c.fillStyle = '#47126e';
              c.fillRect(kx - SPR.w, iy, SPR.w * 2, ih);

              const rise = Math.floor(sec * 42);
              for (let i = 0; i < 9; i++) {
                const fx0 = kx - SPR.w + 2 + ((i * 4) % (SPR.w * 2 - 2));
                const flen = 6 + (i % 3) * 4;
                const fy0 = iy + ih - ((rise + i * 19) % (ih + flen));
                c.fillStyle = i % 3 === 0 ? '#f8c8ff' : '#c026d3';
                c.fillRect(fx0, fy0, 1, flen);
              }

              const kScale = ih >= SPR.h * 2 + 8 ? 2 : 1;
              const kSz = SPR.w * kScale;
              const breath = (Math.floor(ms / 420) & 1) ? -1 : 0;
              drawSprite(c, SPR.normal, SPR.shadow, kx, ky + breath, kSz, kSz, 2);

              if (ms >= 1180 && ms < 1420) {
                const gu = (ms - 1180) / 240;
                const rad = gu < 0.5 ? Math.round(gu * 10) : Math.round((1 - gu) * 10);
                drawPixelStar(c, kx + Math.round(kSz * 0.12), ky - Math.round(kSz * 0.34), rad, '#ffffff', '#f5c542');
              }

              const localT = (ms - T.P2_IN) / 1000;
              const startX = kx + Math.round(kSz * 0.62);
              const travelX = Math.max(44, iw - (startX - ix) - 10);
              const travelY = -Math.round(ih * 0.20);

              for (let i = 0; i < jojoStream.length; i++) {
                const j = jojoStream[i];
                const raw = localT * j.speed - j.offset;
                if (raw < 0) continue;
                const u = raw % 1.04;
                if (u > 1) continue;

                const bmp = (u < 0.12 || u > 0.86)
                  ? GO_SMALL
                  : (u < 0.24 || u > 0.72)
                    ? GO_MED
                    : GO_LARGE;

                const bobY = Math.round(Math.sin(sec * 3.6 + j.phase) * j.amp);
                const gx = Math.round(startX + travelX * u);
                const gy = Math.round(iy + ih * j.rowFrac + travelY * u + bobY - (bmp.length >> 1));
                drawPixelGo(c, bmp, gx, gy);
              }
            });
          }

          // --- PANEL 3: Wide Bottom-Center — Tyrant Awakening & Upward Launch ---
          if (ms >= T.P3_IN) {
            const p3W = Math.min(Math.round(vw * 0.84), SPR.w * 16);
            const p3H = Math.min(Math.round(vh * 0.29), Math.round(SPR.h * 4.7));
            const p3In = easeOutSnap(clamp01((ms - T.P3_IN) / 170));
            const p3TargetY = vh - p3H - Math.round(vh * 0.08);
            const p3X = (vw - p3W) >> 1;
            const p3Y = Math.round(vh + 10 - (vh + 10 - p3TargetY) * p3In + (vh * 0.45) * exitEase);

            drawMangaPanel(g, p3X, p3Y, p3W, p3H, '#ffe48a', '#9c6e0e', (c, ix, iy, iw, ih) => {
              c.fillStyle = '#07040f';
              c.fillRect(ix, iy, iw, ih);

              const cy = iy + (ih >> 1);
              const standBaseX = ix + Math.round(iw * 0.60);

              if (ms >= T.P3_RIFT) {
                const ru = clamp01((ms - T.P3_RIFT) / 320);
                const halfW = Math.max(2, Math.round(SPR.w * 2.1 * ru));
                c.fillStyle = '#1b0b33';
                c.fillRect(standBaseX - halfW, iy, halfW * 2, ih);
                if (halfW > 6) {
                  c.fillStyle = '#331159';
                  c.fillRect(standBaseX - (halfW >> 1), iy, halfW, ih);
                }
                if (ms < T.P3_EMERGE + 85) {
                  c.fillStyle = '#f5c542';
                  c.fillRect(standBaseX - 1, iy, 2, ih);
                }
                for (let i = 0; i < p3Embers.length; i++) {
                  const em = p3Embers[i];
                  const ex = Math.round(standBaseX + em.rx * halfW * 1.7);
                  const ey = Math.round(iy + ih - (((sec * em.spd + em.ry) % 1) * ih));
                  c.fillStyle = em.col;
                  c.fillRect(ex, ey, 1, 2);
                }
              }

              if (ms >= T.P3_EMERGE) {
                const emU = clamp01((ms - T.P3_EMERGE) / 560);
                const emEase = 1 - Math.pow(1 - emU, 3);
                const standScale = ih >= SPR.h * 3 + 6 ? 3 : 2;
                const standSz = SPR.w * standScale;

                let crouchDx = 1, crouchDy = 1, crouchOffY = 0;
                if (ms >= T.CROUCH && ms < T.LAUNCH) {
                  crouchDx = 1.12;
                  crouchDy = 0.86;
                  crouchOffY = 3;
                }
                const launchU = clamp01((ms - T.LAUNCH) / 110);
                const launchY = Math.round(-launchU * launchU * (ih + standSz));

                const sx = Math.round(ix + iw * (0.48 + 0.12 * emEase));
                const sy = Math.round(cy + 4 - 5 * emEase) + crouchOffY + launchY;

                if (launchU > 0) {
                  const trailH = Math.min(ih, Math.round(standSz * 1.5));
                  c.fillStyle = '#e879f9';
                  c.fillRect(sx - 5, sy, 10, trailH);
                  c.fillStyle = '#ffffff';
                  c.fillRect(sx - 1, sy, 3, trailH);
                }

                const sprToDraw = emU < 0.25
                  ? SPR.shadow
                  : (emU < 0.36 && (Math.floor(ms / 45) & 1))
                    ? SPR.gold
                    : prismSpr;
                const drawW = launchU > 0 ? Math.round(standSz * 0.80) : Math.round(standSz * crouchDx);
                const drawH = launchU > 0 ? Math.round(standSz * 1.24) : Math.round(standSz * crouchDy);
                drawSprite(c, sprToDraw, emU > 0.30 ? SPR.shadow : null, sx, sy, drawW, drawH, 2);
              }

              const frontScale = ih >= SPR.h * 2 + 8 ? 2 : 1;
              const frontSz = SPR.w * frontScale;
              drawSprite(c, SPR.normal, SPR.shadow, ix + Math.round(iw * 0.34), cy + 4, frontSz, frontSz, 2);
            });
          }
        }

        // ============================================================
        // LAYER 4: VERTICAL SKY DROP ONTO THE CHESS TILE (3650ms..3840ms)
        // ============================================================
        if (ms >= T.FALL_START && ms < T.IMPACT) {
          const fu = clamp01((ms - T.FALL_START) / (T.IMPACT - T.FALL_START));
          const ease = fu * fu * fu;
          const startY = -SPR.h * 1.8;
          const curY = Math.round(startY + (FX.ty - startY) * ease);

          const beamHalf = Math.max(2, Math.round(SPR.w * 0.25));
          g.fillStyle = '#56c2ff';
          g.fillRect(FX.tx - beamHalf - 1, 0, 1, Math.max(0, curY));
          g.fillRect(FX.tx + beamHalf + 1, 0, 1, Math.max(0, curY));
          g.fillStyle = '#c77dff';
          g.fillRect(FX.tx - beamHalf, 0, beamHalf * 2 + 1, Math.max(0, curY));
          g.fillStyle = '#ffffff';
          g.fillRect(FX.tx - 1, 0, 2, Math.max(0, curY));

          for (let k = 3; k >= 1; k--) {
            const gu = clamp01(fu - k * 0.085);
            if (gu <= 0) continue;
            const gy = Math.round(startY + (FX.ty - startY) * (gu * gu * gu));
            const ghostSpr = SPR.prism[(prismIdx + k * 4) % SPR.prism.length];
            g.globalAlpha = 0.22 + (3 - k) * 0.16;
            drawSprite(g, ghostSpr, null, FX.tx, gy, SPR.w, Math.round(SPR.h * 1.2), 0);
          }
          g.globalAlpha = 1;

          drawSprite(g, prismSpr, SPR.shadow, FX.tx, curY, Math.round(SPR.w * 0.88), Math.round(SPR.h * 1.25), 1);
        }

        // ============================================================
        // LAYER 5: RELEASE HITSTOP -> IN-TILE CRACK (UNDER KING!), WAVES, SHATTER & DUST
        // ============================================================
        if (ms >= T.HITSTOP_END && !FX.impactTriggered) {
          releaseImpactBurst();
        }

        // Update the in-square fractured stone tile canvases (strictly z-index: 4, UNDER .piece!)
        if (FX.impactTriggered && tileDecals.length) {
          const age = (ms - T.HITSTOP_END) / (T.END - T.HITSTOP_END);
          const heat = clamp01(1 - age * 1.65);
          const settle = age > 0.74 ? clamp01((age - 0.74) / 0.26) : 0;
          for (let i = 0; i < tileDecals.length; i++) {
            const d = tileDecals[i];
            if (d.kind === 'center') renderCenterTileCrack(d.canvas, d.pal, heat, settle);
            else renderNeighborSeamCrack(d.canvas, d.pal, d.side, heat, settle);
          }
        }

        // Expanding SQUARE-GRID shockwaves
        for (let i = FX.waves.length - 1; i >= 0; i--) {
          const wv = FX.waves[i];
          if (wv.delay > 0) { wv.delay -= dt; continue; }
          wv.half += wv.spd * dt;
          if (wv.half >= wv.maxHalf) { FX.waves.splice(i, 1); continue; }
          const prog = wv.half / wv.maxHalf;
          drawSquareShockwave(g, FX.tx, FX.ty, Math.round(wv.half), wv.col, wv.inner, prog > 0.55 ? 1 : wv.thick, prog);
        }

        // Landing Squash -> Rebound -> Settle (strictly ABOVE the in-tile crack, then hands off to DOM .piece!)
        if (ms >= T.HITSTOP_END && !FX.handedOff) {
          const lu = clamp01((ms - T.HITSTOP_END) / (T.HANDOFF - T.HITSTOP_END));
          let sx = 1, sy = 1;
          if (lu < 0.28) {
            const k = lu / 0.28;
            sx = 1.32 - 0.38 * k;
            sy = 0.72 + 0.36 * k;
          } else if (lu < 0.65) {
            const k = (lu - 0.28) / 0.37;
            sx = 0.94 + 0.09 * k;
            sy = 1.08 - 0.11 * k;
          } else {
            const k = (lu - 0.65) / 0.35;
            sx = 1.03 - 0.03 * k;
            sy = 0.97 + 0.03 * k;
          }
          const dw = Math.round(SPR.w * sx);
          const dh = Math.round(SPR.h * sy);
          const spr = (ms - T.HITSTOP_END) < 55 ? SPR.white : prismSpr;
          drawSprite(g, spr, SPR.shadow, FX.tx, baseFootY - (dh >> 1), dw, dh, 1);

          if (ms >= T.HANDOFF) {
            FX.handedOff = true;
            setBoardKingVisible(true);
          }
        }

        // Blocky tile-colored stone dust puffs
        for (let i = FX.puffs.length - 1; i >= 0; i--) {
          const pf = FX.puffs[i];
          pf.age += dt;
          if (pf.age >= pf.maxAge) { FX.puffs.splice(i, 1); continue; }
          pf.x += pf.vx * dt;
          pf.y += pf.vy * dt;
          pf.vx *= 0.89;
          pf.vy = pf.vy * 0.90 - 3 * dt;
          const u = pf.age / pf.maxAge;
          const rad = u < 0.22
            ? Math.max(1, Math.round(pf.maxR * (u / 0.22)))
            : Math.round(pf.maxR * (1 - (u - 0.22) / 0.78));
          drawPixelPuff(g, pf.x, pf.y, rad, targetPal);
        }

        // 16 REAL 4x4 sprite-pixel chunks of shattered Old King
        for (let i = FX.chunks.length - 1; i >= 0; i--) {
          const ch = FX.chunks[i];
          ch.age += dt;
          if (ch.age >= ch.maxAge) { FX.chunks.splice(i, 1); continue; }
          ch.x += ch.vx * dt;
          ch.y += ch.vy * dt;
          ch.vy += 265 * dt;
          if (ch.y > ch.floorY && ch.vy > 0) {
            ch.y = ch.floorY;
            ch.vy *= -0.40;
            ch.vx *= 0.72;
          }
          const rem = ch.maxAge - ch.age;
          const scale = rem < 0.16 ? Math.max(0.4, rem / 0.16) : 1;
          const srcSpr = ch.age < 0.055 ? SPR.white : SPR.normal;
          g.drawImage(
            srcSpr,
            ch.sx, ch.sy, ch.sw, ch.sh,
            Math.round(ch.x), Math.round(ch.y),
            Math.max(1, Math.round(ch.sw * scale)),
            Math.max(1, Math.round(ch.sh * scale))
          );
        }

        // Exact tile-colored stone chips & Queen-axis sparks
        for (let i = FX.particles.length - 1; i >= 0; i--) {
          const pt = FX.particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += pt.grav * dt;
          pt.vx *= pt.drag;
          if (pt.y > pt.floorY && pt.vy > 0) {
            pt.y = pt.floorY;
            pt.vy *= -0.42;
            pt.vx *= 0.72;
          }
          pt.life -= dt;
          if (pt.life <= 0) { FX.particles.splice(i, 1); continue; }
          g.fillStyle = pt.col;
          const sz = pt.life < pt.maxL * 0.35 ? 1 : pt.sz;
          g.fillRect(Math.round(pt.x), Math.round(pt.y), sz, sz);
        }

        // Subtle rising prismatic aura motes around landed Tyrant
        if (ms >= 4120 && ms < 4980 && Math.random() < 0.42) {
          const cols = ['#f5c542', '#7dd3fc', '#e879f9', '#ffffff'];
          FX.particles.push({
            x: FX.tx + (Math.random() - 0.5) * SPR.w,
            y: baseFootY - 2,
            vx: (Math.random() - 0.5) * 6,
            vy: -(20 + Math.random() * 24),
            grav: 0, drag: 0.99, sz: 1,
            col: cols[(Math.random() * cols.length) | 0],
            life: 0.34 + Math.random() * 0.2, maxL: 0.54, floorY: 99999
          });
        }

        // ============================================================
        // LAYER 6: CHESS-NATIVE 2-FRAME HITSTOP (3840ms..3940ms)
        // Flashes the Tyrant's EXACT 8 Queen-move axes (ranks, files, diagonals)
        // + high-contrast chessboard tile flash!
        // ============================================================
        if (ms >= T.IMPACT && ms < T.HITSTOP_END) {
          const phaseA = ms < (T.IMPACT + 50);
          g.fillStyle = phaseA ? '#07050c' : '#160d24';
          g.fillRect(0, 0, vw, vh);

          const rayCol = phaseA ? '#ffffff' : '#f5c542';
          const maxD = Math.hypot(vw, vh);

          // The 8 exact chess axes unlocked by the Iron Tyrant (N, NE, E, SE, S, SW, W, NW)
          const queenAxes = [
            [ 1,  0], [-1,  0], [ 0,  1], [ 0, -1],
            [ 1,  1], [-1,  1], [ 1, -1], [-1, -1]
          ];
          for (let i = 0; i < queenAxes.length; i++) {
            const [dx, dy] = queenAxes[i];
            const isOrtho = (dx === 0 || dy === 0);
            const startOff = Math.round(halfSq * (phaseA ? 1.0 : 1.25));
            const len = Math.hypot(dx, dy);
            const ux = dx / len, uy = dy / len;
            pxLine(
              g,
              FX.tx + Math.round(ux * startOff),
              FX.ty + Math.round(uy * startOff),
              FX.tx + Math.round(ux * maxD),
              FX.ty + Math.round(uy * maxD),
              rayCol,
              isOrtho ? 2 : 1
            );
          }

          // Flash the impacted square + its 4 orthogonal or 4 diagonal neighbor squares!
          const stepTiles = phaseA
            ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
            : [[1, 1], [-1, 1], [1, -1], [-1, -1]];
          for (let i = 0; i < stepTiles.length; i++) {
            const sx = FX.tx + stepTiles[i][0] * FX.sqVirtual;
            const sy = FX.ty + stepTiles[i][1] * FX.sqVirtual;
            drawSquareShockwave(g, sx, sy, halfSq - 1, phaseA ? '#352f4d' : '#581c87', null, 1, 0);
          }

          // Crisp target-square flash box
          drawSquareShockwave(g, FX.tx, FX.ty, halfSq, rayCol, null, 2, 0);

          // Squashed Tyrant silhouette locked on the target tile
          const sil = phaseA ? SPR.white : SPR.gold;
          const dw = Math.round(SPR.w * 1.3);
          const dh = Math.round(SPR.h * 0.74);
          g.drawImage(sil, Math.round(FX.tx - dw / 2), Math.round(baseFootY - dh), dw, dh);
        }

        rafId = requestAnimationFrame(frame);
      }

      rafId = requestAnimationFrame(frame);
    } catch (err) {
      console.error('TyrantCutscene error:', err);
      if (activeCleanup) activeCleanup();
    }
  }

  window.TyrantCutscene = { play };
})();