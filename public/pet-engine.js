/**
 * Gemini Astral Neko Desktop Pet Engine v7 (pet-engine.js)
 * -----------------------------------------------------------------------------
 * Fixes & Upgrades in v7:
 * 1. Clean Bandage-Free & Tail-Behind-Back Final Cover State (`side_cover`):
 *    - Removed all white bandages and front-wrapped tail from `side_cover`.
 *    - Her starry cat tail stays naturally behind her back on the left side, while she presses
 *      her knees/thighs together and covers herself modestly with her crossed hands/arms and
 *      long flowing front starry hair locks (`state-side-cover.jpg`).
 * 2. 100% Aligned Footwear (`鞋子和袜子精准对脚，零重影脚`):
 *    - Dedicated native full-body illustrations for `side_cover_stockings` (`state-side-cover-stockings.jpg`),
 *      `side_cover_boots` (`state-side-cover-boots.jpg`), `stockings_only`, `boots_only`, `inner_with_stockings`.
 *    - Removed the misaligned inventory-icon overlay on bare feet.
 *    - Implemented `_getAlignedCompositeSprite()`: automatically detects the exact pixel bounding box
 *      of the bare legs/feet, erases the bare skin/toe pixels (preserving the blue-purple starry tail),
 *      and splices in the character's own clothed legs mapped 1:1 to her exact leg & foot coordinates!
 * 3. Fixed Rear-View Tail Anatomy & Smooth 3D Turn Animation (`转身与背影尾巴永远在身后`):
 *    - `state-undressed-back.jpg` now has the tail root attached on the back of her waist over the
 *      back skirt ruffles (never tucked between her legs to the front).
 *    - Turning uses a smooth 3D Y-axis horizontal rotation (`turnFlipProgress`) directly between her
 *      current clothed/undressed front state and her matching rear view, so the tail never jumps to the front.
 */

(function (global) {
  "use strict";

  const SPRITE_NATIVE_ITEMS = {
    idle: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true },
    wave: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true },
    eat: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true },
    walk_left: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true },
    walk_right: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true },
    sleep: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true },
    cry: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true },
    shy: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true },
    turn_side: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true },
    back_angry: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true },

    no_boots: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: false },
    no_sleeves: { hairclip: false, sleeves: false, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true },
    no_sleeves_bare: { hairclip: false, sleeves: false, overskirt: true, inner_dress: true, star_wrap: true, stockings: false, boots: false },
    no_sleeves_stockings: { hairclip: false, sleeves: false, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: false },
    no_sleeves_boots: { hairclip: false, sleeves: false, overskirt: true, inner_dress: true, star_wrap: true, stockings: false, boots: true },
    no_stockings: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: false, boots: false },
    outer_boots_only: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: false, boots: true },
    inner_with_stockings: { hairclip: true, sleeves: false, overskirt: false, inner_dress: true, star_wrap: true, stockings: true, boots: true },
    inner_stockings_only: { hairclip: true, sleeves: false, overskirt: false, inner_dress: true, star_wrap: true, stockings: true, boots: false },
    inner_boots_only: { hairclip: true, sleeves: false, overskirt: false, inner_dress: true, star_wrap: true, stockings: false, boots: true },
    inner_dress: { hairclip: true, sleeves: false, overskirt: false, inner_dress: true, star_wrap: true, stockings: false, boots: false },
    inner_drag_cry: { hairclip: true, sleeves: false, overskirt: false, inner_dress: true, star_wrap: true, stockings: false, boots: false },
    undressed_eat: { hairclip: true, sleeves: false, overskirt: false, inner_dress: true, star_wrap: true, stockings: false, boots: false },
    undressed_sleep: { hairclip: true, sleeves: false, overskirt: false, inner_dress: true, star_wrap: true, stockings: false, boots: false },
    undressed_back: { hairclip: true, sleeves: false, overskirt: false, inner_dress: true, star_wrap: true, stockings: false, boots: false, isBack: true },
    back_angry: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true, isBack: true },
    back_no_sleeves: { hairclip: false, sleeves: false, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true, isBack: true },
    back_star_wrap: { hairclip: false, sleeves: false, overskirt: false, inner_dress: false, star_wrap: true, stockings: false, boots: false, isBack: true },
    back_stockings_only: { hairclip: false, sleeves: false, overskirt: false, inner_dress: false, star_wrap: true, stockings: true, boots: false, isBack: true },
    back_boots_only: { hairclip: false, sleeves: false, overskirt: false, inner_dress: false, star_wrap: true, stockings: false, boots: true, isBack: true },
    back_stockings_boots: { hairclip: false, sleeves: false, overskirt: false, inner_dress: false, star_wrap: true, stockings: true, boots: true, isBack: true },
    back_side_cover: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: false, stockings: false, boots: false, isBack: true },
    back_side_cover_stockings: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: false, stockings: true, boots: false, isBack: true },
    back_side_cover_boots: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: false, stockings: false, boots: true, isBack: true },
    back_side_cover_stockings_boots: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: false, stockings: true, boots: true, isBack: true },
    back_hoodie: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true, isBack: true },

    base_wrapped: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: true, stockings: false, boots: false },
    wrapped_drag_cry: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: true, stockings: false, boots: false },
    stockings_only: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: true, stockings: true, boots: false },
    boots_only: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: true, stockings: false, boots: true },
    wrapped_stockings_boots: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: true, stockings: true, boots: true },

    side_cover: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: false, stockings: false, boots: false },
    side_cover_stockings: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: false, stockings: true, boots: false },
    side_cover_boots: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: false, stockings: false, boots: true },
    side_cover_stockings_boots: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: false, stockings: true, boots: true },
    side_cover_drag_cry: { hairclip: true, sleeves: false, overskirt: false, inner_dress: false, star_wrap: false, stockings: false, boots: false },
    star_hoodie: { hairclip: true, sleeves: true, overskirt: true, inner_dress: true, star_wrap: true, stockings: true, boots: true },
  };

  function createCleanSpriteCanvas(
    sourceImgOrCanvas,
    sx = 0,
    sy = 0,
    sw = 0,
    sh = 0,
    options = {}
  ) {
    const W = sw || sourceImgOrCanvas.naturalWidth || sourceImgOrCanvas.width;
    const H = sh || sourceImgOrCanvas.naturalHeight || sourceImgOrCanvas.height;

    const rawCanvas = document.createElement("canvas");
    rawCanvas.width = W;
    rawCanvas.height = H;
    const ctx = rawCanvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(sourceImgOrCanvas, sx, sy, W, H, 0, 0, W, H);

    const imgData = ctx.getImageData(0, 0, W, H);
    const data = imgData.data;
    const total = W * H;
    const bgMask = new Uint8Array(total);

    const isExteriorWhite = (idx) => {
      const p = idx * 4;
      if (data[p + 3] < 16) return true;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
      const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
      return minC >= 232 && maxC - minC <= 22;
    };

    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const pushIfBg = (x, y) => {
      const idx = y * W + x;
      if (bgMask[idx] !== 0) return;
      if (isExteriorWhite(idx)) {
        bgMask[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < W; x++) {
      pushIfBg(x, 0);
      pushIfBg(x, H - 1);
    }
    for (let y = 0; y < H; y++) {
      pushIfBg(0, y);
      pushIfBg(W - 1, y);
    }

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % W;
      const y = (idx / W) | 0;
      if (x > 0) pushIfBg(x - 1, y);
      if (x < W - 1) pushIfBg(x + 1, y);
      if (y > 0) pushIfBg(x, y - 1);
      if (y < H - 1) pushIfBg(x, y + 1);
    }

    if (options.isGarment) {
      if (options.clearInteriorWhite) {
        for (let y = 0; y < Math.floor(H * 0.48); y++) {
          for (let x = Math.floor(W * 0.25); x < Math.floor(W * 0.75); x++) {
            const idx = y * W + x;
            if (bgMask[idx]) continue;
            const p = idx * 4;
            if (data[p] >= 246 && data[p + 1] >= 246 && data[p + 2] >= 246) {
              bgMask[idx] = 1;
            }
          }
        }
      }
    } else {
      // 1. Clear enclosed pure-white gaps inside the curly tail loop & between lower legs (below v=0.72)
      for (let y = Math.floor(H * 0.72); y < H; y++) {
        for (let x = Math.floor(W * 0.16); x < Math.floor(W * 0.84); x++) {
          const idx = y * W + x;
          if (bgMask[idx]) continue;
          const p = idx * 4;
          if (data[p] >= 245 && data[p + 1] >= 245 && data[p + 2] >= 245) {
            bgMask[idx] = 1;
          }
        }
      }

      // 2. Remove enclosed pure-white background pockets trapped inside outer wavy hair curls & tail loop
      //    (strictly checks that the pocket is surrounded by dark/vibrant hair or tail pixels, so white clothes/ruffles/eyes are 100% preserved!)
      const visited = new Uint8Array(total);
      const compQueue = new Int32Array(total);
      const isPureWhiteBg = (idx) => {
        if (bgMask[idx]) return false;
        const p = idx * 4;
        return data[p] >= 246 && data[p + 1] >= 246 && data[p + 2] >= 246;
      };
      const isHairOrTailBorder = (idx) => {
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        // Starry navy/violet/magenta hair, tail, and dark anime line-art outlines
        return (
          (b > g + 10 && (b > 80 || r > 80)) ||
          (r < 130 && g < 130 && b < 165)
        );
      };

      for (let y = Math.floor(H * 0.18); y < Math.floor(H * 0.85); y++) {
        for (let x = Math.floor(W * 0.08); x < Math.floor(W * 0.92); x++) {
          const startIdx = y * W + x;
          if (visited[startIdx] || !isPureWhiteBg(startIdx)) continue;

          // Exclude central face/torso clothes core (`u: 0.35..0.65, v: 0.24..0.72`)
          if (x >= W * 0.35 && x <= W * 0.65 && y >= H * 0.24 && y <= H * 0.72) {
            continue;
          }

          let cHead = 0;
          let cTail = 0;
          visited[startIdx] = 1;
          compQueue[cTail++] = startIdx;

          let minCX = x;
          let maxCX = x;
          let minCY = y;
          let maxCY = y;
          let borderTotal = 0;
          let borderHair = 0;

          while (cHead < cTail) {
            const cur = compQueue[cHead++];
            const cx = cur % W;
            const cy = (cur / W) | 0;
            if (cx < minCX) minCX = cx;
            if (cx > maxCX) maxCX = cx;
            if (cy < minCY) minCY = cy;
            if (cy > maxCY) maxCY = cy;

            const neighbors = [
              cx > 0 ? cur - 1 : -1,
              cx < W - 1 ? cur + 1 : -1,
              cy > 0 ? cur - W : -1,
              cy < H - 1 ? cur + W : -1,
            ];
            for (let k = 0; k < 4; k++) {
              const nIdx = neighbors[k];
              if (nIdx < 0 || visited[nIdx]) continue;
              if (isPureWhiteBg(nIdx)) {
                visited[nIdx] = 1;
                compQueue[cTail++] = nIdx;
              } else if (!bgMask[nIdx]) {
                borderTotal++;
                if (isHairOrTailBorder(nIdx)) borderHair++;
              }
            }
          }

          // If component is a trapped background pocket surrounded mostly by hair/tail (and not inside sleeve cuffs)
          const outsideTorso = maxCX < W * 0.39 || minCX > W * 0.61 || minCY >= H * 0.68;
          if (
            cTail >= 18 &&
            outsideTorso &&
            borderTotal > 0 &&
            borderHair / borderTotal >= 0.52
          ) {
            // Flood-expand 2px into near-white anti-aliased fringes around this pocket
            let eHead = 0;
            let eTail = cTail;
            for (let i = 0; i < cTail; i++) {
              bgMask[compQueue[i]] = 1;
            }
            while (eHead < eTail) {
              const cur = compQueue[eHead++];
              const cx = cur % W;
              const cy = (cur / W) | 0;
              const nbs = [
                cx > 0 ? cur - 1 : -1,
                cx < W - 1 ? cur + 1 : -1,
                cy > 0 ? cur - W : -1,
                cy < H - 1 ? cur + W : -1,
              ];
              for (let k = 0; k < 4; k++) {
                const nIdx = nbs[k];
                if (nIdx >= 0 && !bgMask[nIdx] && isExteriorWhite(nIdx)) {
                  bgMask[nIdx] = 1;
                  compQueue[eTail++] = nIdx;
                }
              }
            }
          }
        }
      }
    }

    let minX = W;
    let minY = H;
    let maxX = 0;
    let maxY = 0;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const idx = y * W + x;
        const p = idx * 4;
        if (bgMask[idx] === 1) {
          data[p + 3] = 0;
          continue;
        }

        const touchesBg =
          (x > 0 && bgMask[idx - 1] === 1) ||
          (x < W - 1 && bgMask[idx + 1] === 1) ||
          (y > 0 && bgMask[idx - W] === 1) ||
          (y < H - 1 && bgMask[idx + W] === 1);

        if (touchesBg) {
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          if (luma > 215) {
            data[p + 3] = Math.round(Math.max(40, (252 - luma) * 5));
          } else {
            data[p + 3] = 235;
          }
        }

        if (data[p + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    if (maxX <= minX || maxY <= minY) {
      return { canvas: rawCanvas, width: W, height: H, aspect: W / H };
    }

    const pad = 6;
    const cropX = Math.max(0, minX - pad);
    const cropY = Math.max(0, minY - pad);
    const cropW = Math.min(W - cropX, maxX - minX + 1 + pad * 2);
    const cropH = Math.min(H - cropY, maxY - minY + 1 + pad * 2);

    const trimmed = document.createElement("canvas");
    trimmed.width = cropW;
    trimmed.height = cropH;
    const tCtx = trimmed.getContext("2d");
    tCtx.drawImage(rawCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

    return {
      canvas: trimmed,
      width: cropW,
      height: cropH,
      aspect: cropW / cropH,
    };
  }

  function loadHtmlImage(src) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = src;
    });
  }

  function drawGeminiStar(ctx, x, y, radius, rotation, color, glowColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.beginPath();
    const inner = radius * 0.26;
    for (let i = 0; i < 4; i++) {
      const a0 = (i * Math.PI) / 2;
      const a1 = a0 + Math.PI / 4;
      const ox = Math.cos(a0) * radius;
      const oy = Math.sin(a0) * radius;
      const ix = Math.cos(a1) * inner;
      const iy = Math.sin(a1) * inner;
      if (i === 0) ctx.moveTo(ox, oy);
      else ctx.lineTo(ox, oy);
      ctx.quadraticCurveTo(0, 0, ix, iy);
    }
    ctx.closePath();
    if (glowColor) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = radius * 0.9;
    }
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  class GeminiPetEngine {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.desktopMode = Boolean(options.desktopMode);
      this.onPartClick = options.onPartClick || (() => {});
      this.onPetStroke = options.onPetStroke || (() => {});
      this.onDragStateChange = options.onDragStateChange || (() => {});
      this.onWardrobeChange = options.onWardrobeChange || (() => {});
      this.onAutoPickup = options.onAutoPickup || (() => {});
      this.onStateLoaded = options.onStateLoaded || (() => {});
      this.onPositionChange = options.onPositionChange || (() => {});
      this.onContextMenu = options.onContextMenu || (() => {});

      this.sprites = new Map();
      this.compositeCache = new Map();
      this.loaded = false;

      // Active emotion & 3D Y-axis turn-flip state (keeps tail on her back during turns!)
      this.emotion = "idle";
      this.emotionTimer = 0;
      this.turnFlipTimer = 0;
      this.turnFlipDuration = 0.42;
      this.turnTargetEmotion = null;

      this.currentSpriteKey = "wave";
      this.prevSpriteKey = null;
      this.fadeAlpha = 1.0;

      // 7 Independently Wearable / Removable Standalone Garment Items + Hoodie Mode
      this.hoodieMode = false;
      this.clothingItems = {
        hairclip: {
          id: "hairclip",
          label: "👑 双子星饰",
          partName: "右侧星发饰区",
          targetU: 0.67,
          targetV: 0.21,
          slotOffset: -360,
          removed: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          rot: -0.18,
          heightRatio: 0.13,
          dragging: false,
          sprite: null,
          sheetCell: { u0: 0.70, v0: 0.54, u1: 0.98, v1: 0.97, clearInteriorWhite: false },
        },
        sleeves: {
          id: "sleeves",
          label: "👘 荷叶宽袖",
          partName: "双臂宽袖区",
          targetU: 0.50,
          targetV: 0.50,
          slotOffset: -265,
          removed: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          rot: -0.11,
          heightRatio: 0.20,
          dragging: false,
          sprite: null,
          sheetCell: { u0: 0.01, v0: 0.03, u1: 0.335, v1: 0.46, clearInteriorWhite: false },
        },
        overskirt: {
          id: "overskirt",
          label: "👗 星空外裙",
          partName: "胸腰外礼裙区",
          targetU: 0.50,
          targetV: 0.56,
          slotOffset: -170,
          removed: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          rot: 0.07,
          heightRatio: 0.24,
          dragging: false,
          sprite: null,
          sheetCell: { u0: 0.335, v0: 0.01, u1: 0.675, v1: 0.66, clearInteriorWhite: true },
        },
        inner_dress: {
          id: "inner_dress",
          label: "🥼 荷叶内衬",
          partName: "贴身内衬裙区",
          targetU: 0.50,
          targetV: 0.56,
          slotOffset: -75,
          removed: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          rot: -0.08,
          heightRatio: 0.22,
          dragging: false,
          sprite: null,
          sheetCell: { u0: 0.68, v0: 0.02, u1: 0.99, v1: 0.51, clearInteriorWhite: false },
        },
        star_wrap: {
          id: "star_wrap",
          label: "🌸 星纱裹衬",
          partName: "贴身星纱防线区",
          targetU: 0.50,
          targetV: 0.58,
          slotOffset: 125,
          removed: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          rot: 0.09,
          heightRatio: 0.20,
          dragging: false,
          sprite: null,
          standaloneUrl: "/assets/wardrobe-star-wrap.jpg",
        },
        stockings: {
          id: "stockings",
          label: "🧦 星纹长袜",
          partName: "大腿长袜区",
          targetU: 0.50,
          targetV: 0.77,
          slotOffset: 235,
          removed: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          rot: 0.12,
          heightRatio: 0.21,
          dragging: false,
          sprite: null,
          sheetCell: { u0: 0.04, v0: 0.51, u1: 0.30, v1: 0.99, clearInteriorWhite: false },
        },
        boots: {
          id: "boots",
          label: "👢 蝴蝶结靴",
          partName: "小腿短靴区",
          targetU: 0.50,
          targetV: 0.90,
          slotOffset: 340,
          removed: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          rot: -0.12,
          heightRatio: 0.18,
          dragging: false,
          sprite: null,
          sheetCell: { u0: 0.37, v0: 0.67, u1: 0.64, v1: 0.99, clearInteriorWhite: false },
        },
      };

      this.pendingClothingDragId = null;
      this.activeDraggingClothId = null;
      // In desktop pet mode, normal left-drag moves the pet across the desktop; Shift/Alt+drag or enabling dragPeelMode peels garments directly
      this.dragPeelMode = !this.desktopMode;

      this.hoveredPart = null;
      this.partReaction = {
        active: false,
        zone: null,
        label: "",
        u: 0.5,
        v: 0.5,
        radiusRatio: 0.14,
        offsetX: 0,
        offsetY: 0,
        timer: 0,
        maxTime: 0.65,
      };

      this.walkCycleTime = 0;

      this.x = 0;
      this.y = 0;
      this.vx = 0;
      this.vy = 0;
      this.scale = 1.0;
      this.groundY = 0;
      this.customGroundY =
        typeof options.initialY === "number" ? options.initialY : null;
      this.initialX =
        typeof options.initialX === "number" ? options.initialX : null;

      this.isDragging = false;
      this.dragOffsetX = 0;
      this.dragOffsetY = 0;
      this.lastPointerX = 0;
      this.lastPointerY = 0;
      this.pointerDownX = 0;
      this.pointerDownY = 0;
      this.dragMoved = false;
      this.strokeDistance = 0;
      this.squashX = 1.0;
      this.squashY = 1.0;

      this.lookTargetX = 0;
      this.lookTargetY = 0;
      this.lookX = 0;
      this.lookY = 0;

      this.speaking = false;
      this.speakTimer = 0;
      this.autoRoam = true;
      this.roamDir = 1;
      this.roamState = "idle";
      this.roamTimer = 4.0;

      // Autonomous clothing pickup AI (桌宠自己走过去捡拾地板衣物并穿回)
      this.autoPickupClothes = true;
      this.pickupCooldown = 5.5;
      this.pickupTargetId = null;
      this.pickupBendTimer = 0;

      this.ambientStars = [];
      this.particles = [];
      this._initAmbientStars();

      this.lastTime = performance.now();
      this._bindEvents();
    }

    _initAmbientStars() {
      const palette = [
        { fill: "#fde68a", glow: "#f59e0b" },
        { fill: "#bae6fd", glow: "#38bdf8" },
        { fill: "#e9d5ff", glow: "#a855f7" },
        { fill: "#fbcfe8", glow: "#ec4899" },
      ];
      for (let i = 0; i < 10; i++) {
        const c = palette[i % palette.length];
        this.ambientStars.push({
          angle: (i / 10) * Math.PI * 2,
          radiusX: 0.42 + (i % 3) * 0.08,
          radiusY: 0.38 + ((i + 1) % 3) * 0.07,
          speed: (0.32 + (i % 4) * 0.1) * (i % 2 === 0 ? 1 : -1),
          size: 7 + (i % 4) * 3.2,
          phase: i * 1.3,
          fill: c.fill,
          glow: c.glow,
        });
      }
    }

    async loadAllAssets(manifest = {}) {
      const baseSrc = manifest.wave || "/assets/gemini-pet.jpg";
      const baseImg = await loadHtmlImage(baseSrc);
      const waveSprite = createCleanSpriteCanvas(baseImg);
      this.sprites.set("wave", waveSprite);
      this.sprites.set("idle", waveSprite);

      this.loaded = true;
      this.currentSpriteKey = "idle";
      this.resize();
      this.spawnBurst(this.x, this.y - this.getDrawHeight() * 0.55, "star", 10);

      const wardrobeSheetUrl =
        manifest.wardrobe_sheet || "/assets/wardrobe-items-sheet.jpg";
      loadHtmlImage(wardrobeSheetUrl)
        .then((sheetImg) => {
          this._extractStandaloneGarmentsFromSheet(sheetImg);
        })
        .catch(() => {});

      const starWrapUrl =
        manifest.wardrobe_star_wrap || "/assets/wardrobe-star-wrap.jpg";
      loadHtmlImage(starWrapUrl)
        .then((wrapImg) => {
          this.clothingItems.star_wrap.sprite = createCleanSpriteCanvas(
            wrapImg,
            0,
            0,
            0,
            0,
            { isGarment: true }
          );
        })
        .catch(() => {});

      // Load all 26 dedicated full-body state illustrations
      const fullBodyStates = [
        { key: "idle", url: manifest.idle || "/assets/state-idle.jpg" },
        { key: "eat", url: manifest.eat || "/assets/state-eat.jpg" },
        { key: "sleep", url: manifest.sleep || "/assets/state-sleep.jpg" },
        { key: "walk_left", url: manifest.walk_left || "/assets/state-walk-left.jpg" },
        { key: "walk_right", url: manifest.walk_right || "/assets/state-walk-right.jpg" },
        { key: "cry", url: manifest.cry || "/assets/state-cry.jpg" },
        { key: "shy", url: manifest.shy || "/assets/state-shy.jpg" },
        { key: "turn_side", url: manifest.turn_side || "/assets/state-turn-side.jpg" },
        { key: "back_angry", url: manifest.back_angry || "/assets/state-back-angry.jpg" },
        { key: "no_boots", url: manifest.no_boots || "/assets/state-no-boots.jpg" },
        { key: "no_sleeves", url: manifest.no_sleeves || "/assets/state-no-sleeves.jpg" },
        { key: "no_sleeves_bare", url: manifest.no_sleeves_bare || "/assets/state-no-sleeves-bare.jpg" },
        { key: "no_sleeves_stockings", url: manifest.no_sleeves_stockings || "/assets/state-no-sleeves-stockings.jpg" },
        { key: "no_sleeves_boots", url: manifest.no_sleeves_boots || "/assets/state-no-sleeves-boots.jpg" },
        { key: "no_stockings", url: manifest.no_stockings || "/assets/state-no-stockings.jpg" },
        { key: "outer_boots_only", url: manifest.outer_boots_only || "/assets/state-outer-boots-only.jpg" },
        { key: "inner_with_stockings", url: manifest.inner_with_stockings || "/assets/state-inner-with-stockings.jpg" },
        { key: "inner_stockings_only", url: manifest.inner_stockings_only || "/assets/state-inner-stockings-only.jpg" },
        { key: "inner_boots_only", url: manifest.inner_boots_only || "/assets/state-inner-boots-only.jpg" },
        { key: "inner_dress", url: manifest.inner_dress || "/assets/state-inner-dress.jpg" },
        { key: "base_wrapped", url: manifest.base_wrapped || "/assets/state-base-wrapped.jpg" },
        { key: "stockings_only", url: manifest.stockings_only || "/assets/state-stockings-only.jpg" },
        { key: "boots_only", url: manifest.boots_only || "/assets/state-boots-only.jpg" },
        { key: "wrapped_stockings_boots", url: manifest.wrapped_stockings_boots || "/assets/state-wrapped-stockings-boots.jpg" },
        { key: "side_cover", url: manifest.side_cover || "/assets/state-side-cover.jpg" },
        { key: "side_cover_stockings", url: manifest.side_cover_stockings || "/assets/state-side-cover-stockings.jpg" },
        { key: "side_cover_boots", url: manifest.side_cover_boots || "/assets/state-side-cover-boots.jpg" },
        { key: "side_cover_stockings_boots", url: manifest.side_cover_stockings_boots || "/assets/state-side-cover-stockings-boots.jpg" },
        { key: "undressed_back", url: manifest.undressed_back || "/assets/state-undressed-back.jpg" },
        { key: "back_no_sleeves", url: manifest.back_no_sleeves || "/assets/state-back-no-sleeves.jpg" },
        { key: "back_star_wrap", url: manifest.back_star_wrap || "/assets/state-back-star-wrap.jpg" },
        { key: "back_stockings_only", url: manifest.back_stockings_only || "/assets/state-back-stockings-only.jpg" },
        { key: "back_boots_only", url: manifest.back_boots_only || "/assets/state-back-boots-only.jpg" },
        { key: "back_stockings_boots", url: manifest.back_stockings_boots || "/assets/state-back-stockings-boots.jpg" },
        { key: "back_side_cover", url: manifest.back_side_cover || "/assets/state-back-side-cover.jpg" },
        { key: "back_side_cover_stockings", url: manifest.back_side_cover_stockings || "/assets/state-back-side-cover-stockings.jpg" },
        { key: "back_side_cover_boots", url: manifest.back_side_cover_boots || "/assets/state-back-side-cover-boots.jpg" },
        { key: "back_side_cover_stockings_boots", url: manifest.back_side_cover_stockings_boots || "/assets/state-back-side-cover-stockings-boots.jpg" },
        { key: "back_hoodie", url: manifest.back_hoodie || "/assets/state-back-hoodie.jpg" },
        { key: "undressed_eat", url: manifest.undressed_eat || "/assets/state-undressed-eat.jpg" },
        { key: "undressed_sleep", url: manifest.undressed_sleep || "/assets/state-undressed-sleep.jpg" },
        { key: "star_hoodie", url: manifest.star_hoodie || "/assets/state-star-hoodie.jpg" },
      ];

      await Promise.allSettled(
        fullBodyStates.map(async ({ key, url }) => {
          const img = await loadHtmlImage(url);
          const sprite = createCleanSpriteCanvas(img);
          this.sprites.set(key, sprite);
          this.compositeCache.clear();
          this.onStateLoaded(key);
        })
      );
    }

    _extractStandaloneGarmentsFromSheet(sheetImg) {
      const W = sheetImg.naturalWidth || sheetImg.width;
      const H = sheetImg.naturalHeight || sheetImg.height;
      for (const item of Object.values(this.clothingItems)) {
        const cell = item.sheetCell;
        if (!cell) continue;
        const sx = Math.floor(W * cell.u0);
        const sy = Math.floor(H * cell.v0);
        const sw = Math.max(1, Math.floor(W * (cell.u1 - cell.u0)));
        const sh = Math.max(1, Math.floor(H * (cell.v1 - cell.v0)));
        item.sprite = createCleanSpriteCanvas(sheetImg, sx, sy, sw, sh, {
          isGarment: true,
          clearInteriorWhite: cell.clearInteriorWhite,
        });
      }
    }

    getRemovedClothingCount() {
      let c = 0;
      for (const item of Object.values(this.clothingItems)) {
        if (item.removed) c++;
      }
      return c;
    }

    getWardrobeState() {
      return {
        hoodieMode: this.hoodieMode,
        hairclip: this.clothingItems.hairclip.removed,
        sleeves: this.clothingItems.sleeves.removed,
        overskirt: this.clothingItems.overskirt.removed,
        inner_dress: this.clothingItems.inner_dress.removed,
        star_wrap: this.clothingItems.star_wrap.removed,
        stockings: this.clothingItems.stockings.removed,
        boots: this.clothingItems.boots.removed,
        removedCount: this.getRemovedClothingCount(),
        outfitBase: this._resolveOutfitBaseKey(),
      };
    }

    /**
     * Resolves which full-body base sprite best matches the current combination of 7 worn/removed items.
     */
    _resolveOutfitBaseKey() {
      if (this.hoodieMode && this.sprites.has("star_hoodie")) {
        return "star_hoodie";
      }
      const {
        hairclip,
        sleeves,
        overskirt,
        inner_dress,
        star_wrap,
        stockings,
        boots,
      } = this.clothingItems;

      // 1. Final cover state (`star_wrap` removed -> user's final white-hip-wrap & crossed-arms cover):
      if (star_wrap.removed) {
        if (!stockings.removed && !boots.removed && this.sprites.has("side_cover_stockings_boots")) {
          return "side_cover_stockings_boots";
        }
        if (!stockings.removed && boots.removed && this.sprites.has("side_cover_stockings")) {
          return "side_cover_stockings";
        }
        if (stockings.removed && !boots.removed && this.sprites.has("side_cover_boots")) {
          return "side_cover_boots";
        }
        return this.sprites.has("side_cover") ? "side_cover" : "base_wrapped";
      }

      // 2. Both outer dress and inner slip dress removed (wearing starry wrap):
      if (inner_dress.removed) {
        if (!stockings.removed && !boots.removed && this.sprites.has("wrapped_stockings_boots")) {
          return "wrapped_stockings_boots";
        }
        if (!stockings.removed && boots.removed && this.sprites.has("stockings_only")) {
          return "stockings_only";
        }
        if (stockings.removed && !boots.removed && this.sprites.has("boots_only")) {
          return "boots_only";
        }
        return this.sprites.has("base_wrapped") ? "base_wrapped" : "inner_dress";
      }

      // 3. Outer dark-navy dress removed (wearing white-and-lavender inner slip dress — 100% NATIVE for all 4 footwear combos!):
      if (overskirt.removed) {
        if (!stockings.removed && !boots.removed && this.sprites.has("inner_with_stockings")) {
          return "inner_with_stockings";
        }
        if (!stockings.removed && boots.removed && this.sprites.has("inner_stockings_only")) {
          return "inner_stockings_only";
        }
        if (stockings.removed && !boots.removed && this.sprites.has("inner_boots_only")) {
          return "inner_boots_only";
        }
        return this.sprites.has("inner_dress") ? "inner_dress" : "idle";
      }

      // 4. Outer dark-navy dress is worn (100% NATIVE for all 4 footwear combos × sleeved/sleeveless!):
      if (sleeves.removed || hairclip.removed) {
        if (stockings.removed && boots.removed && this.sprites.has("no_sleeves_bare")) {
          return "no_sleeves_bare";
        }
        if (!stockings.removed && boots.removed && this.sprites.has("no_sleeves_stockings")) {
          return "no_sleeves_stockings";
        }
        if (stockings.removed && !boots.removed && this.sprites.has("no_sleeves_boots")) {
          return "no_sleeves_boots";
        }
        return this.sprites.has("no_sleeves") ? "no_sleeves" : "idle";
      }
      if (stockings.removed && !boots.removed && this.sprites.has("outer_boots_only")) {
        return "outer_boots_only";
      }
      if (stockings.removed) {
        return this.sprites.has("no_stockings") ? "no_stockings" : "idle";
      }
      if (boots.removed) {
        return this.sprites.has("no_boots") ? "no_boots" : "idle";
      }
      return "idle";
    }

    toggleClothingItem(id, forceRemoved, dropX, dropY, meta = {}) {
      const item = this.clothingItems[id];
      if (!item) return;
      this.hoodieMode = false;

      const nextRemoved =
        typeof forceRemoved === "boolean" ? forceRemoved : !item.removed;
      item.removed = nextRemoved;

      // Reset autonomous pickup cooldown whenever the user manually removes/moves clothes
      if (!meta.autoPickedUp) {
        this.pickupTargetId = null;
        this.pickupBendTimer = 0;
        this.pickupCooldown = 5.5;
      }

      const placeAtSlot = (clothObj) => {
        const tx = Math.max(
          55,
          Math.min(this.viewW - 55, this.x + (clothObj.slotOffset || 140))
        );
        this._placePropOnFloor(clothObj, tx, this.groundY - 45);
      };

      // Smart Torso Layering Only (Upper torso layers peel outer dress & sleeves -> inner -> wrap, leaving stockings/boots 100% independent!)
      if (id === "star_wrap" && nextRemoved) {
        for (const upperId of ["overskirt", "sleeves", "inner_dress"]) {
          const dep = this.clothingItems[upperId];
          if (dep && !dep.removed) {
            dep.removed = true;
            placeAtSlot(dep);
          }
        }
      } else if (id === "inner_dress" && nextRemoved) {
        for (const upperId of ["overskirt", "sleeves"]) {
          const dep = this.clothingItems[upperId];
          if (dep && !dep.removed) {
            dep.removed = true;
            placeAtSlot(dep);
          }
        }
      } else if (id === "inner_dress" && !nextRemoved) {
        if (this.clothingItems.star_wrap.removed) {
          this.clothingItems.star_wrap.removed = false;
        }
      } else if (id === "overskirt" && !nextRemoved) {
        this.clothingItems.inner_dress.removed = false;
        this.clothingItems.star_wrap.removed = false;
      }

      if (nextRemoved) {
        const targetX =
          typeof dropX === "number"
            ? dropX
            : Math.max(
                55,
                Math.min(this.viewW - 55, this.x + (item.slotOffset || 140))
              );
        const targetY = typeof dropY === "number" ? dropY : this.groundY - 50;
        this._placePropOnFloor(item, targetX, targetY);
        this.vy = -175;
        this.squashX = 0.91;
        this.squashY = 1.09;
        this.triggerPartReaction(
          id,
          item.partName,
          item.targetU,
          item.targetV,
          targetX >= this.x ? -14 : 14,
          -8
        );
      } else {
        this.vy = -170;
        this.squashX = 1.07;
        this.squashY = 0.93;
        this.triggerPartReaction(
          id,
          item.partName,
          item.targetU,
          item.targetV,
          0,
          -6
        );
      }

      const baseKey = this._resolveOutfitBaseKey();
      if (this.emotion !== "back_angry") {
        this.emotion = baseKey;
        this.emotionTimer = 8.0;
      }
      this._setSpriteKey(this._resolveSpriteKeyForEmotion());
      this.spawnBurst(
        this.x,
        this.y - this.getDrawHeight() * 0.62,
        nextRemoved ? "heart" : "star",
        8
      );
      this.onWardrobeChange(id, nextRemoved, this.getWardrobeState(), meta);
    }

    _placePropOnFloor(item, px, py) {
      item.x = Math.max(55, Math.min(this.viewW - 55, px));
      item.y = Math.max(80, Math.min(this.groundY, py));
      item.vx = (px >= this.x ? 1 : -1) * 14;
      item.vy = -175;
    }

    wearAllClothes() {
      this.hoodieMode = false;
      for (const item of Object.values(this.clothingItems)) {
        item.removed = false;
        item.dragging = false;
      }
      this.vy = -190;
      this.squashX = 1.08;
      this.squashY = 0.92;
      this.setEmotion("wave", 4.0);
      this.spawnBurst(this.x, this.y - this.getDrawHeight() * 0.6, "star", 10);
      this.onWardrobeChange("all", false, this.getWardrobeState());
    }

    toggleHoodieOutfit() {
      this.hoodieMode = !this.hoodieMode;
      if (this.hoodieMode) {
        for (const item of Object.values(this.clothingItems)) {
          item.removed = false;
          item.dragging = false;
        }
        this.vy = -190;
        this.setEmotion("star_hoodie", 999);
        this.spawnBurst(this.x, this.y - this.getDrawHeight() * 0.6, "star", 10);
      } else {
        this.setEmotion("idle", 4.0);
      }
      this.onWardrobeChange("hoodie", this.hoodieMode, this.getWardrobeState());
    }

    /**
     * Smooth 3D Y-axis turn-flip into 180° rear view (tail stays on her back the entire time!)
     */
    turnAngryBack() {
      this.autoRoam = false;
      this.roamState = "idle";
      this.squashX = 0.88;
      this.squashY = 1.1;
      this.vy = -175;
      this.turnFlipTimer = this.turnFlipDuration;
      this.turnTargetEmotion = "back_angry";
      this.emotionTimer = 9999;
    }

    turnBackToFront(targetEmotion = "wave", durationSec = 4.0) {
      const curFlags = SPRITE_NATIVE_ITEMS[this.currentSpriteKey];
      if (
        this.emotion === "back_angry" ||
        (curFlags && curFlags.isBack)
      ) {
        this.squashX = 0.9;
        this.squashY = 1.09;
        this.vy = -165;
        this.turnFlipTimer = this.turnFlipDuration;
        this.turnTargetEmotion = targetEmotion;
        this.emotionTimer = durationSec;
      } else {
        this.setEmotion(targetEmotion, durationSec);
      }
    }

    dodgeFromPoke(fromPx) {
      const dir = fromPx < this.x ? 1 : -1;
      this.vx = dir * 215;
      this.vy = -195;
      this.squashX = 0.9;
      this.squashY = 1.1;
    }

    triggerPartReaction() {
      // Disabled per user request: no circular highlight or lens overlay on click
    }

    /**
     * Resolves the exact 180-degree rear-view sprite matching the current front clothing state.
     */
    _resolveBackSpriteKey() {
      if (this.hoodieMode && this.sprites.has("back_hoodie")) {
        return "back_hoodie";
      }
      const {
        hairclip,
        sleeves,
        overskirt,
        inner_dress,
        star_wrap,
        stockings,
        boots,
      } = this.clothingItems;

      // 1. All dresses & starry wrap removed (`side_cover` hair-veiled 180° rear view — 100% NATIVE for all 4 footwear combos!):
      if (star_wrap.removed) {
        if (!stockings.removed && !boots.removed && this.sprites.has("back_side_cover_stockings_boots")) {
          return "back_side_cover_stockings_boots";
        }
        if (!stockings.removed && boots.removed && this.sprites.has("back_side_cover_stockings")) {
          return "back_side_cover_stockings";
        }
        if (stockings.removed && !boots.removed && this.sprites.has("back_side_cover_boots")) {
          return "back_side_cover_boots";
        }
        if (this.sprites.has("back_side_cover")) {
          return "back_side_cover";
        }
      }

      // 2. Outer dress & inner slip dress removed (wearing `🌸 星纱裹衬` starry bandeau & bloomers):
      if (inner_dress.removed) {
        if (!stockings.removed && !boots.removed && this.sprites.has("back_stockings_boots")) {
          return "back_stockings_boots";
        }
        if (!stockings.removed && boots.removed && this.sprites.has("back_stockings_only")) {
          return "back_stockings_only";
        }
        if (stockings.removed && !boots.removed && this.sprites.has("back_boots_only")) {
          return "back_boots_only";
        }
        if (this.sprites.has("back_star_wrap")) {
          return "back_star_wrap";
        }
      }

      // 3. Outer dark-navy dress removed (wearing white-and-lavender inner ruffled slip dress):
      if (overskirt.removed && this.sprites.has("undressed_back")) {
        return "undressed_back";
      }

      // 4. Outer dark-navy dress is worn:
      if (
        (sleeves.removed || hairclip.removed) &&
        this.sprites.has("back_no_sleeves")
      ) {
        return "back_no_sleeves";
      }

      return this.sprites.has("back_angry") ? "back_angry" : "undressed_back";
    }

    _resolveSpriteKeyForEmotion() {
      const outfitBase = this._resolveOutfitBaseKey();
      const removedCount = this.getRemovedClothingCount();
      const isUndressed = removedCount > 0 || this.hoodieMode;
      const isTorsoUndressed =
        this.clothingItems.overskirt.removed ||
        this.clothingItems.inner_dress.removed ||
        this.clothingItems.star_wrap.removed;

      // 1. Being dragged in mid-air (keep clean outfit sprite without leg-kick poses!):
      if (this.isDragging && this.dragMoved) {
        if (isUndressed) {
          return outfitBase;
        }
        return this.sprites.has("cry") ? "cry" : "wave";
      }

      // 2. 180° Angry Back view (100% matched to every front outfit layer!):
      if (this.emotion === "back_angry") {
        return this._resolveBackSpriteKey();
      }

      // 3. Eating Star Cookie (`🍪 投喂星饼`):
      if (this.emotion === "eat") {
        if (isTorsoUndressed && this.sprites.has("undressed_eat")) {
          return "undressed_eat";
        }
        if (isUndressed) {
          return outfitBase;
        }
        return this.sprites.has("eat") ? "eat" : "wave";
      }

      // 4. Sleeping with Star Cushion (`💤 抱星睡觉`):
      if (this.emotion === "sleep") {
        if (isTorsoUndressed && this.sprites.has("undressed_sleep")) {
          return "undressed_sleep";
        }
        if (isUndressed) {
          return outfitBase;
        }
        return this.sprites.has("sleep") ? "sleep" : outfitBase;
      }

      // 5. Walking / Free Roaming / Autonomous Clothing Pickup:
      if (
        this.emotion === "walk" ||
        this.roamState === "walk"
      ) {
        const phase = Math.floor(this.walkCycleTime * 5.2) % 4;
        if (!isUndressed) {
          if (phase === 0 && this.sprites.has("walk_left")) return "walk_left";
          if (phase === 2 && this.sprites.has("walk_right")) return "walk_right";
          return "idle";
        }
        // Stay cleanly in current undressed outfitBase with bouncy walk physics (NO raised-leg pose!)
        return outfitBase;
      }

      // 6. Crying / Poked / Other emotions when undressed (stay in clean outfitBase without leg-kick!):
      if (isUndressed) {
        return outfitBase;
      }

      // 7. Fully clothed emotions:
      switch (this.emotion) {
        case "idle":
          return outfitBase;
        case "shy":
        case "love":
          return this.sprites.has("shy") ? "shy" : "wave";
        case "wave":
        case "happy":
        case "jump":
        case "cheer":
          return "wave";
        default:
          return this.sprites.has(this.emotion) ? this.emotion : outfitBase;
      }
    }

    _setSpriteKey(nextKey) {
      if (!nextKey || nextKey === this.currentSpriteKey) return;
      if (!this.sprites.has(nextKey)) return;
      this.prevSpriteKey = this.currentSpriteKey;
      this.currentSpriteKey = nextKey;
      this.fadeAlpha = 0.0;
    }

    /**
     * Returns a 100% foot-aligned composite sprite for `(spriteKey, wornStockings, wornBoots)`.
     * Instead of pasting wide-apart inventory icons on top of bare feet (which caused double feet /
     * misaligned boots), this measures the exact pixel bounding box of her legs in `spriteKey`,
     * erases her bare skin leg/foot pixels (preserving the blue-purple starry tail), and splices in
     * the character's own clothed legs from the matching same-pose character sprite!
     */
    _getAlignedCompositeSprite(spriteKey) {
      const baseSp = this.sprites.get(spriteKey) || this.sprites.get("wave");
      if (!baseSp || this.hoodieMode) return baseSp;

      const nativeFlags =
        SPRITE_NATIVE_ITEMS[spriteKey] || SPRITE_NATIVE_ITEMS.idle;
      const wantStockings = !this.clothingItems.stockings.removed;
      const wantBoots = !this.clothingItems.boots.removed;

      // If the native sprite already matches the desired stockings & boots state, return it directly!
      if (
        Boolean(nativeFlags.stockings) === wantStockings &&
        Boolean(nativeFlags.boots) === wantBoots
      ) {
        return baseSp;
      }

      const cacheKey = `${spriteKey}__st_${wantStockings ? 1 : 0}__bt_${wantBoots ? 1 : 0}`;
      if (this.compositeCache.has(cacheKey)) {
        return this.compositeCache.get(cacheKey);
      }

      // Pick the best character leg donor sprite with the exact same leg stance:
      let donorKey = null;
      let splitVRatio = 0.735;

      if (nativeFlags.isBack) {
        // Rear views (`back_angry`, `back_no_sleeves`, `undressed_back`, `back_star_wrap`, `back_side_cover`)
        // use exact 180-degree rear-view leg donors!
        if (wantStockings && wantBoots) {
          donorKey = this.sprites.has("back_stockings_boots")
            ? "back_stockings_boots"
            : "back_angry";
          splitVRatio = 0.725;
        } else if (wantStockings && !wantBoots) {
          donorKey = "back_stockings_only";
          splitVRatio = 0.725;
        } else if (!wantStockings && wantBoots) {
          donorKey = "back_boots_only";
          splitVRatio = 0.78;
        } else {
          donorKey = "back_star_wrap";
          splitVRatio = 0.725;
        }
      } else {
        // Front-standing action sprites (`undressed_eat`, `undressed_sleep`) use matching straight-leg donors right under the skirt hem (`v=0.72`)!
        if (wantStockings && wantBoots) {
          donorKey = "inner_with_stockings";
          splitVRatio = 0.72;
        } else if (wantStockings && !wantBoots) {
          donorKey = this.sprites.has("inner_stockings_only")
            ? "inner_stockings_only"
            : "stockings_only";
          splitVRatio = 0.72;
        } else if (!wantStockings && wantBoots) {
          donorKey = this.sprites.has("inner_boots_only")
            ? "inner_boots_only"
            : "boots_only";
          splitVRatio = 0.72;
        } else {
          donorKey = "inner_dress";
          splitVRatio = 0.72;
        }
      }

      const donorSp = donorKey ? this.sprites.get(donorKey) : null;
      if (!donorSp) return baseSp;

      const W = baseSp.width;
      const H = baseSp.height;
      const outCanvas = document.createElement("canvas");
      outCanvas.width = W;
      outCanvas.height = H;
      const ctx = outCanvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(baseSp.canvas, 0, 0);

      const baseImgData = ctx.getImageData(0, 0, W, H);
      const bData = baseImgData.data;

      const splitY = Math.floor(H * splitVRatio);
      const legSearchLeft = Math.floor(W * 0.37);
      const legSearchRight = Math.floor(W * 0.64);

      // Strictly preserve tail only outside the left leg boundary (`x < W * 0.39`) so left stocking/boot is NEVER vertically sliced!
      const isTailPixel = (r, g, b, x, width) => {
        if (x >= width * 0.39) return false;
        return b > r + 18 && b > g + 14;
      };

      // 1. Measure exact bounding box of the character's legs in baseSp below splitY, and erase them!
      let bMinX = W;
      let bMaxX = 0;
      let bMinY = H;
      let bMaxY = 0;

      for (let y = splitY; y < H; y++) {
        for (let x = legSearchLeft; x <= legSearchRight; x++) {
          const p = (y * W + x) * 4;
          if (bData[p + 3] < 30) continue;
          const r = bData[p];
          const g = bData[p + 1];
          const b = bData[p + 2];
          if (isTailPixel(r, g, b, x, W)) continue;

          if (x < bMinX) bMinX = x;
          if (x > bMaxX) bMaxX = x;
          if (y < bMinY) bMinY = y;
          if (y > bMaxY) bMaxY = y;

          // Erase original leg/bare-foot pixel so there is ZERO double-foot overlap!
          bData[p + 3] = 0;
        }
      }

      ctx.putImageData(baseImgData, 0, 0);

      if (bMaxX <= bMinX || bMaxY <= bMinY) {
        return baseSp;
      }

      // 2. Measure the clothed legs in donorSp below splitVRatio (excluding tail pixels on the left)
      const dW = donorSp.width;
      const dH = donorSp.height;
      const dCtx = donorSp.canvas.getContext("2d", { willReadFrequently: true });
      const dImgData = dCtx.getImageData(0, 0, dW, dH);
      const dData = dImgData.data;

      const dSplitY = Math.floor(dH * splitVRatio);
      const dSearchLeft = Math.floor(dW * 0.36);
      const dSearchRight = Math.floor(dW * 0.65);

      const legOnlyCanvas = document.createElement("canvas");
      legOnlyCanvas.width = dW;
      legOnlyCanvas.height = dH;
      const lCtx = legOnlyCanvas.getContext("2d");
      const lImgData = lCtx.createImageData(dW, dH);
      const lData = lImgData.data;

      let dMinX = dW;
      let dMaxX = 0;
      let dMinY = dH;
      let dMaxY = 0;

      for (let y = dSplitY; y < dH; y++) {
        for (let x = dSearchLeft; x <= dSearchRight; x++) {
          const p = (y * dW + x) * 4;
          if (dData[p + 3] < 30) continue;
          const r = dData[p];
          const g = dData[p + 1];
          const b = dData[p + 2];
          if (isTailPixel(r, g, b, x, dW)) continue;

          if (x < dMinX) dMinX = x;
          if (x > dMaxX) dMaxX = x;
          if (y < dMinY) dMinY = y;
          if (y > dMaxY) dMaxY = y;

          lData[p] = r;
          lData[p + 1] = g;
          lData[p + 2] = b;
          lData[p + 3] = dData[p + 3];
        }
      }

      if (dMaxX <= dMinX || dMaxY <= dMinY) {
        return baseSp;
      }

      lCtx.putImageData(lImgData, 0, 0);

      // 3. Draw the extracted clothed legs mapped 1:1 into baseSp's exact leg bounding box!
      const srcW = dMaxX - dMinX + 1;
      const srcH = dMaxY - dMinY + 1;
      const dstH = bMaxY - bMinY + 1;
      // Widen slightly (+6%) when putting boots onto bare legs so boot cuffs wrap naturally around the ankles
      const widthBoost = wantBoots ? 1.08 : 1.02;
      const dstW = (bMaxX - bMinX + 1) * widthBoost;
      const dstCenterX = (bMinX + bMaxX) * 0.5;
      const dstX = dstCenterX - dstW * 0.5;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        legOnlyCanvas,
        dMinX,
        dMinY,
        srcW,
        srcH,
        dstX,
        bMinY,
        dstW,
        dstH
      );
      ctx.restore();

      const result = {
        canvas: outCanvas,
        width: W,
        height: H,
        aspect: W / H,
      };
      this.compositeCache.set(cacheKey, result);
      return result;
    }

    getDrawHeight() {
      if (this.desktopMode) {
        return 295 * this.scale;
      }
      const collapsed = document.body.classList.contains("ui-collapsed");
      const maxAvail = collapsed ? this.viewH * 0.78 : this.viewH - 275;
      const baseH = Math.max(240, Math.min(maxAvail, 430));
      return baseH * this.scale;
    }

    getDrawWidth(spriteKey = this.currentSpriteKey) {
      const sp = this.sprites.get(spriteKey) || this.sprites.get("wave");
      const aspect = sp ? sp.aspect : 764 / 1024;
      return this.getDrawHeight() * aspect;
    }

    getDefaultDesktopPosition() {
      const drawH = this.getDrawHeight();
      return {
        x: Math.max(140, this.viewW - 210),
        y: Math.max(drawH + 20, this.viewH - 22),
      };
    }

    getGroundY() {
      if (this.desktopMode && typeof this.customGroundY === "number") {
        const minGround = Math.min(this.viewH - 12, Math.max(170, this.getDrawHeight() * 0.72));
        return Math.max(minGround, Math.min(this.viewH - 10, this.customGroundY));
      }
      if (this.desktopMode) {
        return this.getDefaultDesktopPosition().y;
      }
      const collapsed = document.body.classList.contains("ui-collapsed");
      return collapsed ? this.viewH - 24 : Math.max(290, this.viewH - 182);
    }

    setDesktopPosition(x, y, persist = true) {
      const minX = 85;
      const maxX = Math.max(minX, this.viewW - 85);
      const minY = Math.min(this.viewH - 12, Math.max(170, this.getDrawHeight() * 0.72));
      const maxY = Math.max(minY, this.viewH - 10);

      this.x = Math.max(minX, Math.min(maxX, x));
      this.customGroundY = Math.max(minY, Math.min(maxY, y));
      this.groundY = this.getGroundY();
      this.y = this.groundY;
      this.vx = 0;
      this.vy = 0;

      for (const item of Object.values(this.clothingItems)) {
        if (item.removed && !item.dragging) {
          item.y = this.groundY;
          item.vy = 0;
        }
      }
      if (persist) {
        this.onPositionChange(Math.round(this.x), Math.round(this.groundY));
      }
    }

    resetDesktopPosition() {
      const def = this.desktopMode
        ? this.getDefaultDesktopPosition()
        : { x: this.viewW * 0.5, y: this.getGroundY() };
      this.customGroundY = this.desktopMode ? def.y : null;
      this.setDesktopPosition(def.x, def.y, true);
      this.squashX = 1.08;
      this.squashY = 0.92;
      this.vy = -160;
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.dpr = dpr;
      this.canvas.width = Math.max(1, Math.round(rect.width * dpr));
      this.canvas.height = Math.max(1, Math.round(rect.height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.viewW = rect.width;
      this.viewH = rect.height;

      if (this.x === 0 && this.y === 0) {
        if (this.desktopMode) {
          const def = this.getDefaultDesktopPosition();
          const startX = typeof this.initialX === "number" ? this.initialX : def.x;
          const startY =
            typeof this.customGroundY === "number" ? this.customGroundY : def.y;
          this.customGroundY = startY;
          this.groundY = this.getGroundY();
          this.x = Math.max(85, Math.min(this.viewW - 85, startX));
          this.y = this.groundY;
        } else {
          this.groundY = this.getGroundY();
          this.x = this.viewW * 0.5;
          this.y = this.groundY;
        }
      } else {
        this.groundY = this.getGroundY();
        this.x = Math.max(85, Math.min(this.viewW - 85, this.x));
        this.y = Math.min(this.groundY, this.y);
      }
    }

    setEmotion(emotion, durationSec = 3.8) {
      this.turnFlipTimer = 0;
      this.turnTargetEmotion = null;
      this.emotion = emotion;
      this.emotionTimer = durationSec;
      if (emotion === "jump" && Math.abs(this.y - this.groundY) < 6) {
        this.vy = -410;
        this.squashX = 0.9;
        this.squashY = 1.12;
      } else if (
        emotion === "eat" ||
        emotion === "wave" ||
        emotion === "shy" ||
        emotion === "inner_dress" ||
        emotion === "base_wrapped" ||
        emotion === "side_cover"
      ) {
        this.squashX = 1.06;
        this.squashY = 0.94;
      }
      this._setSpriteKey(this._resolveSpriteKeyForEmotion());
    }

    setSpeaking(active, durationSec = 3.0) {
      this.speaking = active;
      this.speakTimer = active ? durationSec : 0;
    }

    spawnBurst(wx, wy, kind = "heart", count = 7) {
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
        const spd = 55 + Math.random() * 115;
        this.particles.push({
          x: wx + (Math.random() - 0.5) * 44,
          y: wy + (Math.random() - 0.5) * 30,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          size: 13 + Math.random() * 10,
          alpha: 1,
          rot: (Math.random() - 0.5) * 0.7,
          vrot: (Math.random() - 0.5) * 2.5,
          kind,
          life: 0,
          maxLife: 0.95 + Math.random() * 0.55,
        });
      }
    }

    hitTestClothingProp(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const order = [
        "boots",
        "stockings",
        "star_wrap",
        "inner_dress",
        "overskirt",
        "sleeves",
        "hairclip",
      ];
      for (const id of order) {
        const item = this.clothingItems[id];
        if (!item || !item.removed || !item.sprite) continue;
        if (Math.abs(px - item.x) < 54 && Math.abs(py - (item.y - 34)) < 54) {
          return item;
        }
      }
      return null;
    }

    _ensureSpriteHitGrid(sp) {
      if (!sp || sp.hitGrid) return sp && sp.hitGrid;
      const cols = 64;
      const rows = 86;
      const grid = new Uint8Array(cols * rows);
      try {
        const ctx = sp.canvas.getContext("2d", { willReadFrequently: true });
        const imgData = ctx.getImageData(0, 0, sp.width, sp.height).data;
        for (let r = 0; r < rows; r++) {
          const sy = Math.min(sp.height - 1, Math.floor(((r + 0.5) / rows) * sp.height));
          for (let c = 0; c < cols; c++) {
            const sx = Math.min(sp.width - 1, Math.floor(((c + 0.5) / cols) * sp.width));
            const alpha = imgData[(sy * sp.width + sx) * 4 + 3];
            if (alpha > 20) {
              grid[r * cols + c] = 1;
            }
          }
        }
      } catch {
        grid.fill(1);
      }
      sp.hitGrid = { cols, rows, grid };
      return sp.hitGrid;
    }

    _isOpaqueSpriteAt(u, v) {
      const sp = this._getAlignedCompositeSprite(this.currentSpriteKey);
      if (!sp) return true;
      const hg = this._ensureSpriteHitGrid(sp);
      if (!hg) return true;
      const cx = Math.floor(u * hg.cols);
      const cy = Math.floor(v * hg.rows);
      // Check a 1-cell (~4px) tolerance neighborhood so thin hair tips and cat ear edges are easy to click
      for (let dy = -1; dy <= 1; dy++) {
        const ry = cy + dy;
        if (ry < 0 || ry >= hg.rows) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const rx = cx + dx;
          if (rx < 0 || rx >= hg.cols) continue;
          if (hg.grid[ry * hg.cols + rx] === 1) return true;
        }
      }
      return false;
    }

    hitTest(clientX, clientY) {
      if (!this.loaded) return null;
      const rect = this.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;

      const drawW = this.getDrawWidth();
      const drawH = this.getDrawHeight();
      const left = this.x - drawW * 0.5;
      const top = this.y - drawH;

      const u = (px - left) / drawW;
      const v = (py - top) / drawH;
      if (u < 0.02 || u > 0.98 || v < 0.01 || v > 0.995) return null;
      if (!this._isOpaqueSpriteAt(u, v)) return null;

      let zone = "body";
      let partLabel = "✨ 星灵躯干";
      let clothId = null;

      if (v >= 0.13 && v <= 0.29 && u >= 0.58 && u <= 0.84) {
        zone = "hairclip";
        partLabel = this.clothingItems.hairclip.removed
          ? "🐾 右侧猫耳根"
          : "👑 双子星发饰 (可拖拽摘下)";
        if (!this.clothingItems.hairclip.removed) clothId = "hairclip";
      } else if (v < 0.25) {
        zone = "head";
        partLabel = u < 0.5 ? "🐾 左侧星空猫耳" : "🐾 右侧星空猫耳";
      } else if (v < 0.42 && u > 0.28 && u < 0.72) {
        zone = "face";
        partLabel = "😊 异色瞳与脸颊";
      } else if (v >= 0.41 && v <= 0.63 && (u < 0.37 || u > 0.63)) {
        zone = "hands";
        if (!this.clothingItems.sleeves.removed) {
          partLabel = "👘 荷叶宽袖 (向外拖拽脱下)";
          clothId = "sleeves";
        } else {
          partLabel = "💪 害羞裸露手臂";
        }
      } else if (v >= 0.42 && v <= 0.56 && u >= 0.37 && u <= 0.63) {
        zone = "chest";
        if (!this.clothingItems.overskirt.removed) {
          partLabel = "💓 胸口 / 👗 星空外裙 (触碰害羞·拖拽脱下)";
          clothId = "overskirt";
        } else if (!this.clothingItems.inner_dress.removed) {
          partLabel = "💓 胸口 / 🥼 荷叶内衬 (触碰护胸·拖拽脱下)";
          clothId = "inner_dress";
        } else if (!this.clothingItems.star_wrap.removed) {
          partLabel = "💓 胸口 / 🌸 星纱裹衬 (拖拽脱下进入最终双手护胸态)";
          clothId = "star_wrap";
        } else {
          partLabel = "💓 双手交叉护胸防走光区 (极度害羞!)";
        }
      } else if (v > 0.56 && v <= 0.70 && u >= 0.32 && u <= 0.68) {
        zone = "skirt";
        if (!this.clothingItems.overskirt.removed) {
          partLabel = "👗 星空外礼裙摆 (向外拖拽脱下)";
          clothId = "overskirt";
        } else if (!this.clothingItems.inner_dress.removed) {
          partLabel = "🥼 白紫荷叶内衬裙 (向外拖拽脱下)";
          clothId = "inner_dress";
        } else if (!this.clothingItems.star_wrap.removed) {
          partLabel = "🌸 星纱短衬 (向外拖拽脱下)";
          clothId = "star_wrap";
        } else {
          partLabel = "✨ 贴身防走光缠腰围布区";
        }
      } else if (v >= 0.58 && v <= 0.92 && u < 0.34) {
        zone = "tail";
        partLabel = "🐈 身后星空大尾巴 (敏感怕抓)";
      } else if (v > 0.70 && v <= 0.83) {
        zone = "stockings";
        if (!this.clothingItems.stockings.removed) {
          partLabel = "🧦 星纹过膝长袜 (向外拖拽脱下)";
          clothId = "stockings";
        } else {
          partLabel = "🦵 害羞夹拢大腿";
        }
      } else if (v > 0.83) {
        zone = "boots";
        if (!this.clothingItems.boots.removed) {
          partLabel = "👢 蝴蝶结短靴 (向外拖拽脱下)";
          clothId = "boots";
        } else if (!this.clothingItems.stockings.removed) {
          partLabel = "🧦 紫长袜脚尖 (拖拽脱下长袜)";
          clothId = "stockings";
        } else {
          partLabel = "🦶 怕痒光脚丫";
        }
      }

      return { u, v, px, py, zone, partLabel, clothId };
    }

    _bindEvents() {
      const el = this.canvas;

      const onContextMenu = (e) => {
        const hit = this.hitTest(e.clientX, e.clientY);
        const propHit = this.hitTestClothingProp(e.clientX, e.clientY);
        if (hit || propHit) {
          e.preventDefault();
          this.onContextMenu(e.clientX, e.clientY, hit || propHit);
        }
      };

      const onPointerDown = (e) => {
        if (typeof e.button === "number" && e.button !== 0) return;

        // Interrupt autonomous pickup if the user interacts with clothes or pet
        this.pickupTargetId = null;
        this.pickupBendTimer = 0;
        this.pickupCooldown = 5.5;

        const propItem = this.hitTestClothingProp(e.clientX, e.clientY);
        if (propItem) {
          el.setPointerCapture?.(e.pointerId);
          propItem.dragging = true;
          propItem.vx = 0;
          propItem.vy = 0;
          this.activeDraggingClothId = propItem.id;
          return;
        }

        const hit = this.hitTest(e.clientX, e.clientY);
        if (!hit) return;
        el.setPointerCapture?.(e.pointerId);
        this.isDragging = true;
        this.dragMoved = false;
        const allowDirectPeel = Boolean(this.dragPeelMode || e.shiftKey || e.altKey);
        this.pendingClothingDragId = allowDirectPeel ? hit.clothId : null;
        this.strokeDistance = 0;
        this.pointerDownX = hit.px;
        this.pointerDownY = hit.py;
        this.lastPointerX = hit.px;
        this.lastPointerY = hit.py;
        this.dragOffsetX = hit.px - this.x;
        this.dragOffsetY = hit.py - this.y;
        this.hitZoneOnDown = hit.zone;
        this.hitOnDown = hit;
        this.vx = 0;
        this.vy = 0;
      };

      const onPointerMove = (e) => {
        const rect = el.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;

        if (this.activeDraggingClothId) {
          const item = this.clothingItems[this.activeDraggingClothId];
          if (item && item.dragging) {
            item.x = Math.max(50, Math.min(this.viewW - 50, px));
            const maxFloorY = this.desktopMode ? this.viewH - 8 : this.groundY + 10;
            item.y = Math.max(80, Math.min(maxFloorY, py + 28));
            el.style.cursor = "grabbing";
            return;
          }
        }

        const drawH = this.getDrawHeight();
        const headCenterX = this.x;
        const headCenterY = this.y - drawH * 0.65;
        this.lookTargetX = Math.max(-1, Math.min(1, (px - headCenterX) / 220));
        this.lookTargetY = Math.max(-1, Math.min(1, (py - headCenterY) / 180));

        const overProp = this.hitTestClothingProp(e.clientX, e.clientY);
        const hoverHit = this.hitTest(e.clientX, e.clientY);
        this.hoveredPart = hoverHit;

        el.style.cursor = this.isDragging
          ? "grabbing"
          : overProp
            ? "grab"
            : hoverHit
              ? "pointer"
              : "default";

        if (!this.isDragging) return;

        const dx = px - this.lastPointerX;
        const dy = py - this.lastPointerY;
        this.lastPointerX = px;
        this.lastPointerY = py;

        const totalDistFromStart = Math.hypot(
          px - this.pointerDownX,
          py - this.pointerDownY
        );

        if (this.pendingClothingDragId && totalDistFromStart > 34) {
          const clothId = this.pendingClothingDragId;
          this.pendingClothingDragId = null;
          this.isDragging = false;
          this.dragMoved = true;

          this.toggleClothingItem(clothId, true, px, py + 28);
          const item = this.clothingItems[clothId];
          if (item) {
            item.dragging = true;
            this.activeDraggingClothId = clothId;
          }
          return;
        }

        if (
          !this.desktopMode &&
          this.hitZoneOnDown === "head" &&
          Math.abs(py - this.pointerDownY) < 42
        ) {
          this.strokeDistance += Math.hypot(dx, dy);
          if (this.strokeDistance > 62) {
            this.strokeDistance = 0;
            this.dragMoved = true;
            this.triggerPartReaction("head", "🐾 星空猫耳顺毛", 0.5, 0.16, dx * 1.4, -8);
            this.setEmotion("shy", 3.0);
            this.spawnBurst(px, py, "heart", 4);
            this.onPetStroke();
          }
          return;
        }

        if (totalDistFromStart > 10 && !this.pendingClothingDragId) {
          if (!this.dragMoved) {
            this.dragMoved = true;
            this._setSpriteKey(this._resolveSpriteKeyForEmotion());
            this.onDragStateChange(true, this.getWardrobeState());
          }
          this.vx = dx * 32;
          this.vy = dy * 28;
          this.x = Math.max(85, Math.min(this.viewW - 85, px - this.dragOffsetX));
          const maxDragY = this.desktopMode ? this.viewH - 10 : this.groundY + 12;
          this.y = Math.max(150, Math.min(maxDragY, py - this.dragOffsetY));
        }
      };

      const onPointerUp = (e) => {
        if (this.activeDraggingClothId) {
          const item = this.clothingItems[this.activeDraggingClothId];
          this.activeDraggingClothId = null;
          if (item) {
            item.dragging = false;
            el.releasePointerCapture?.(e.pointerId);
            const drawH = this.getDrawHeight();
            if (
              Math.abs(item.x - this.x) < 115 &&
              item.y > this.y - drawH * 0.98 &&
              item.y < this.y + 50
            ) {
              this.toggleClothingItem(item.id, false);
            }
          }
          return;
        }

        if (!this.isDragging) return;
        this.isDragging = false;
        this.pendingClothingDragId = null;
        el.releasePointerCapture?.(e.pointerId);

        if (this.dragMoved) {
          if (this.desktopMode) {
            const minGround = Math.min(
              this.viewH - 12,
              Math.max(170, this.getDrawHeight() * 0.72)
            );
            this.customGroundY = Math.max(
              minGround,
              Math.min(this.viewH - 10, this.y + 8)
            );
            this.groundY = this.getGroundY();
            this.vx = 0;
            this.vy = 0;
            for (const item of Object.values(this.clothingItems)) {
              if (item.removed && !item.dragging && item.y > this.groundY) {
                item.y = this.groundY;
              }
            }
            this.onPositionChange(Math.round(this.x), Math.round(this.groundY));
          }

          this.onDragStateChange(false, this.getWardrobeState());
          if (!this.desktopMode && Math.hypot(this.vx, this.vy) > 1200) {
            this.turnAngryBack();
          } else {
            this.setEmotion("idle", 2.5);
          }
          return;
        }

        const hit =
          this.hitTest(e.clientX, e.clientY) ||
          this.hitOnDown || {
            zone: this.hitZoneOnDown || "body",
            partLabel: "✨ 星灵躯干",
            u: 0.5,
            v: 0.5,
            px: this.pointerDownX,
            py: this.pointerDownY,
          };

        const recoilDir = hit.px < this.x ? 1 : -1;
        this.triggerPartReaction(
          hit.zone,
          hit.partLabel,
          hit.u,
          hit.v,
          recoilDir * 16,
          -12
        );
        this.onPartClick(hit.zone, hit.px, hit.py, hit, this.getWardrobeState());
      };

      el.addEventListener("contextmenu", onContextMenu);
      el.addEventListener("pointerdown", onPointerDown);
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("resize", () => this.resize());
    }

    start() {
      const loop = (now) => {
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.update(dt, now / 1000);
        this.render(now / 1000);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    update(dt) {
      if (!this.loaded) return;
      this.groundY = this.getGroundY();

      this.lookX += (this.lookTargetX - this.lookX) * Math.min(1, dt * 7);
      this.lookY += (this.lookTargetY - this.lookY) * Math.min(1, dt * 7);

      if (this.partReaction.active) {
        this.partReaction.timer += dt;
        if (this.partReaction.timer >= this.partReaction.maxTime) {
          this.partReaction.active = false;
        }
      }

      if (this.fadeAlpha < 1.0) {
        this.fadeAlpha = Math.min(1.0, this.fadeAlpha + dt * 7.5);
        if (this.fadeAlpha >= 1.0) {
          this.prevSpriteKey = null;
        }
      }

      // Smooth 3D Y-axis Turn-Flip (switches sprite at 90° midpoint so tail stays on her back!)
      if (this.turnFlipTimer > 0) {
        const prevHalf = this.turnFlipTimer > this.turnFlipDuration * 0.5;
        this.turnFlipTimer = Math.max(0, this.turnFlipTimer - dt);
        const nowHalf = this.turnFlipTimer > this.turnFlipDuration * 0.5;

        if (prevHalf && !nowHalf && this.turnTargetEmotion) {
          const nextEmo = this.turnTargetEmotion;
          this.turnTargetEmotion = null;
          this.emotion = nextEmo;
          this.currentSpriteKey = this._resolveSpriteKeyForEmotion();
          this.prevSpriteKey = null;
          this.fadeAlpha = 1.0;
          if (nextEmo === "back_angry") {
            this.spawnBurst(
              this.x + 42,
              this.y - this.getDrawHeight() * 0.78,
              "anger",
              4
            );
          }
        }
      }

      if (this.emotionTimer > 0 && this.turnFlipTimer <= 0) {
        this.emotionTimer -= dt;
        if (
          this.emotionTimer <= 0 &&
          this.emotion !== "sleep" &&
          this.emotion !== "walk" &&
          this.emotion !== "back_angry"
        ) {
          this.emotion = "idle";
        }
      }

      if (this.speakTimer > 0) {
        this.speakTimer -= dt;
        if (this.speakTimer <= 0) {
          this.speaking = false;
        }
      }

      if (this.emotion === "sleep" && Math.random() < dt * 1.4) {
        this.spawnBurst(
          this.x + 55,
          this.y - this.getDrawHeight() * 0.75,
          "zzz",
          1
        );
      } else if (
        (this.emotion === "cry" || this.emotion === "part_poke") &&
        Math.random() < dt * 2.0
      ) {
        this.spawnBurst(
          this.x,
          this.y - this.getDrawHeight() * 0.65,
          "tear",
          1
        );
      } else if (this.emotion === "back_angry" && Math.random() < dt * 1.3) {
        this.spawnBurst(
          this.x + 48,
          this.y - this.getDrawHeight() * 0.78,
          "anger",
          1
        );
      }

      for (const item of Object.values(this.clothingItems)) {
        if (!item.removed || item.dragging) continue;
        // Skip gravity while this garment is being lifted up by the pet during auto-pickup!
        if (this.pickupBendTimer > 0 && this.pickupTargetId === item.id) continue;
        if (item.y < this.groundY || item.vy < 0) {
          item.vy += 1100 * dt;
          item.x += item.vx * dt;
          item.y += item.vy * dt;
          item.vx *= 0.94;
          item.x = Math.max(55, Math.min(this.viewW - 55, item.x));
          if (item.y >= this.groundY) {
            item.y = this.groundY;
            item.vy = Math.abs(item.vy) > 90 ? -item.vy * 0.25 : 0;
          }
        }
      }

      if (!this.isDragging) {
        if (this.y < this.groundY || this.vy < 0) {
          this.vy += 1280 * dt;
          this.x += this.vx * dt;
          this.y += this.vy * dt;
          this.vx *= 0.95;
          this.x = Math.max(95, Math.min(this.viewW - 95, this.x));

          if (this.y >= this.groundY) {
            this.y = this.groundY;
            if (Math.abs(this.vy) > 130) {
              this.squashX = 1.13;
              this.squashY = 0.87;
              this.vy = -this.vy * 0.26;
            } else {
              this.vy = 0;
            }
          }
        } else {
          this.vx *= 0.85;
          const forcedWalk = this.emotion === "walk";
          const canAutoPickup =
            this.autoPickupClothes &&
            !this.activeDraggingClothId &&
            !this.hoodieMode &&
            this.emotion !== "sleep" &&
            this.emotion !== "back_angry" &&
            this.turnFlipTimer <= 0 &&
            this.getRemovedClothingCount() > 0;

          if (canAutoPickup && this.pickupBendTimer > 0) {
            // Bending down & lifting the dropped garment off the floor onto herself!
            this.roamState = "idle";
            this.pickupBendTimer -= dt;
            const targetItem = this.clothingItems[this.pickupTargetId];
            if (targetItem && targetItem.removed && !targetItem.dragging) {
              const liftY = this.y - this.getDrawHeight() * 0.45;
              targetItem.x += (this.x - targetItem.x) * Math.min(1, dt * 10);
              targetItem.y += (liftY - targetItem.y) * Math.min(1, dt * 10);
              targetItem.rot *= 0.86;
            }
            if (this.pickupBendTimer <= 0) {
              const pickedId = this.pickupTargetId;
              this.pickupTargetId = null;
              this.pickupBendTimer = 0;
              this.pickupCooldown = 2.6;
              if (
                pickedId &&
                this.clothingItems[pickedId] &&
                this.clothingItems[pickedId].removed &&
                !this.clothingItems[pickedId].dragging
              ) {
                const pickedLabel = this.clothingItems[pickedId].label;
                this.toggleClothingItem(pickedId, false, undefined, undefined, {
                  autoPickedUp: true,
                });
                this.onAutoPickup(pickedId, pickedLabel, this.getWardrobeState());
              }
            }
          } else if (canAutoPickup && this.pickupCooldown <= 0) {
            // Walk over to pick up dropped clothes in natural innermost-to-outermost order!
            const priorityOrder = [
              "star_wrap",
              "inner_dress",
              "overskirt",
              "sleeves",
              "stockings",
              "boots",
              "hairclip",
            ];
            let target =
              this.pickupTargetId &&
              this.clothingItems[this.pickupTargetId] &&
              this.clothingItems[this.pickupTargetId].removed &&
              !this.clothingItems[this.pickupTargetId].dragging
                ? this.clothingItems[this.pickupTargetId]
                : null;

            if (!target) {
              for (const pid of priorityOrder) {
                const cand = this.clothingItems[pid];
                if (cand && cand.removed && !cand.dragging) {
                  target = cand;
                  this.pickupTargetId = pid;
                  break;
                }
              }
            }

            if (target) {
              const dx = target.x - this.x;
              if (Math.abs(dx) <= 46) {
                // Reached garment! Crouch slightly to pick it up
                this.roamState = "idle";
                this.squashX = 1.12;
                this.squashY = 0.88;
                this.pickupBendTimer = 0.42;
              } else {
                this.roamState = "walk";
                this.roamDir = dx >= 0 ? 1 : -1;
                this.walkCycleTime += dt;
                const pickupWalkSpeed = 82;
                this.x += this.roamDir * pickupWalkSpeed * dt;
                this.x = Math.max(95, Math.min(this.viewW - 95, this.x));
              }
            }
          } else {
            if (canAutoPickup && this.pickupCooldown > 0) {
              this.pickupCooldown = Math.max(0, this.pickupCooldown - dt);
            }
            if (
              (this.autoRoam &&
                (this.emotion === "idle" ||
                  this.emotion === this._resolveOutfitBaseKey()) &&
                !this.speaking &&
                this.turnFlipTimer <= 0) ||
              forcedWalk
            ) {
              this.roamTimer -= dt;
              if (!forcedWalk && this.roamTimer <= 0) {
                if (this.roamState === "idle") {
                  this.roamState = "walk";
                  this.roamTimer = 2.6 + Math.random() * 2.8;
                  const margin = 150;
                  if (this.x < margin) this.roamDir = 1;
                  else if (this.x > this.viewW - margin) this.roamDir = -1;
                  else this.roamDir = Math.random() < 0.5 ? 1 : -1;
                } else {
                  this.roamState = "idle";
                  this.roamTimer = 3.8 + Math.random() * 4.2;
                  if (this.desktopMode) {
                    this.onPositionChange(Math.round(this.x), Math.round(this.groundY));
                  }
                }
              }

              if (this.roamState === "walk" || forcedWalk) {
                this.walkCycleTime += dt;
                const walkSpeed = this.getRemovedClothingCount() >= 3 ? 42 : 56;
                this.x += this.roamDir * walkSpeed * dt;
                if (this.x < 120) {
                  this.x = 120;
                  this.roamDir = 1;
                } else if (this.x > this.viewW - 120) {
                  this.x = this.viewW - 120;
                  this.roamDir = -1;
                }
              }
            } else {
              this.roamState = "idle";
            }
          }
        }
      }

      if (this.turnFlipTimer <= 0) {
        const desiredKey = this._resolveSpriteKeyForEmotion();
        if (desiredKey !== this.currentSpriteKey) {
          this._setSpriteKey(desiredKey);
        }
      }

      this.squashX += (1.0 - this.squashX) * Math.min(1, dt * 10);
      this.squashY += (1.0 - this.squashY) * Math.min(1, dt * 10);

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy -= 25 * dt;
        p.rot += p.vrot * dt;
        p.alpha = 1 - Math.pow(p.life / p.maxLife, 1.4);
      }

      for (const st of this.ambientStars) {
        st.angle += st.speed * dt;
      }
    }

    render(time) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.viewW, this.viewH);
      if (!this.loaded) return;

      const drawH = this.getDrawHeight();
      const drawW = this.getDrawWidth();
      const isAirborne = this.isDragging || this.y < this.groundY - 6;
      const isWalking =
        !isAirborne &&
        (this.roamState === "walk" || this.emotion === "walk");

      // 1. Ground Cosmic Shadow Disc
      const shadowScale = Math.max(
        0.35,
        1 - Math.max(0, this.groundY - this.y) / 320
      );
      ctx.save();
      ctx.translate(this.x, this.groundY - 4);
      ctx.scale(shadowScale * this.squashX, 0.26);
      const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, drawW * 0.44);
      grad.addColorStop(0, "rgba(139, 92, 246, 0.45)");
      grad.addColorStop(0.55, "rgba(56, 189, 248, 0.18)");
      grad.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, drawW * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. Back-layer orbiting Gemini 4-point stars
      this._renderAmbientStars(ctx, time, drawW, drawH, false);

      // 3. Whole-Sprite Rendering (with 100% foot-aligned leg compositing & 3D turn-flip)
      ctx.save();

      const removedCount = this.getRemovedClothingCount();
      const breath = Math.sin(time * 2.5);
      const breathScaleX = 1.0 - breath * 0.011;
      const breathScaleY = 1.0 + breath * 0.014;
      const speakBounce = this.speaking ? Math.abs(Math.sin(time * 11)) * 4.5 : 0;
      const walkBounce = isWalking
        ? Math.abs(Math.sin(this.walkCycleTime * 5.2 * Math.PI)) * 9.5
        : 0;
      const eatBounce =
        this.emotion === "eat" ? Math.abs(Math.sin(time * 8)) * 5 : 0;
      const shyTremble =
        this.emotion === "shy" ||
        this.emotion === "cry" ||
        this.emotion === "part_poke" ||
        removedCount >= 2
          ? Math.sin(time * 19) * (removedCount >= 5 ? 2.8 : 1.6)
          : 0;
      const angryHuff =
        this.emotion === "back_angry" ? Math.abs(Math.sin(time * 4.5)) * 3.5 : 0;

      // 3D Y-axis turn-flip scale factor (`1.0 -> 0.1 -> 1.0` during turning)
      let turnFlipScaleX = 1.0;
      if (this.turnFlipTimer > 0) {
        const p = 1.0 - this.turnFlipTimer / this.turnFlipDuration;
        turnFlipScaleX = Math.max(0.1, Math.abs(Math.cos(p * Math.PI)));
      }

      const wholeTilt = isAirborne
        ? Math.max(-0.18, Math.min(0.18, -this.vx * 0.00025))
        : isWalking
          ? Math.sin(this.walkCycleTime * 5.2 * Math.PI) * 0.034 * this.roamDir
          : this.emotion === "back_angry"
            ? Math.sin(time * 2.2) * 0.015
            : this.lookX * 0.022 + Math.sin(time * 1.4) * 0.008;

      ctx.translate(
        this.x + shyTremble,
        this.y - walkBounce - speakBounce - eatBounce - angryHuff
      );
      ctx.rotate(wholeTilt);
      ctx.scale(
        this.squashX * breathScaleX * turnFlipScaleX,
        this.squashY * breathScaleY
      );

      ctx.shadowColor = "rgba(168, 85, 247, 0.28)";
      ctx.shadowBlur = 18;

      if (this.prevSpriteKey && this.fadeAlpha < 1.0) {
        this._drawWholeSprite(ctx, this.prevSpriteKey, 1.0 - this.fadeAlpha);
      }
      this._drawWholeSprite(ctx, this.currentSpriteKey, this.fadeAlpha);

      if (this.partReaction.active) {
        this._renderLocalizedPartRecoil(ctx, this.currentSpriteKey);
      }

      ctx.restore();

      // 4. Part-Correspondence Snap Target Ring
      if (this.activeDraggingClothId) {
        this._renderPartSnapTarget(ctx, drawW, drawH, time);
      }

      // 5. Live Garment-Peeling Preview Tether
      if (this.isDragging && this.pendingClothingDragId) {
        this._renderGarmentPeelTether(ctx, drawW, drawH);
      }

      // 6. Draggable Removed Standalone Garment Props on the Desktop Floor
      this._renderRemovedClothingProps(ctx, drawH);

      // 7. Front-layer orbiting Gemini 4-point stars & interactive particles
      this._renderAmbientStars(ctx, time, drawW, drawH, true);
      this._renderParticles(ctx);
    }

    _drawWholeSprite(ctx, spriteKey, alpha) {
      const sp = this._getAlignedCompositeSprite(spriteKey);
      if (!sp || alpha <= 0.01) return;

      const targetH = this.getDrawHeight();
      const targetW = targetH * sp.aspect;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        sp.canvas,
        0,
        0,
        sp.width,
        sp.height,
        -targetW * 0.5,
        -targetH,
        targetW,
        targetH
      );
      ctx.restore();
    }

    _renderLocalizedPartRecoil(ctx, spriteKey) {
      const sp = this._getAlignedCompositeSprite(spriteKey);
      if (!sp) return;
      const pr = this.partReaction;
      const progress = pr.timer / pr.maxTime;
      const decay = Math.pow(1 - progress, 1.8);
      const wave = Math.cos(progress * Math.PI * 3.5);

      const targetH = this.getDrawHeight();
      const targetW = targetH * sp.aspect;
      const cx = (pr.u - 0.5) * targetW;
      const cy = (pr.v - 1.0) * targetH;
      const radius = targetH * pr.radiusRatio;

      const shiftX = pr.offsetX * decay * wave;
      const shiftY = pr.offsetY * decay * Math.abs(wave);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx + shiftX, cy + shiftY, radius, 0, Math.PI * 2);
      ctx.clip();

      ctx.translate(cx + shiftX, cy + shiftY);
      ctx.scale(1 + 0.06 * decay, 1 + 0.06 * decay);
      ctx.translate(-cx, -cy);

      ctx.drawImage(
        sp.canvas,
        0,
        0,
        sp.width,
        sp.height,
        -targetW * 0.5,
        -targetH,
        targetW,
        targetH
      );
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = decay * 0.85;
      ctx.strokeStyle = "rgba(244, 114, 182, 0.85)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(cx + shiftX, cy + shiftY, radius * 0.85, 0, Math.PI * 2);
      ctx.stroke();

      if (pr.label) {
        ctx.font = '700 11px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillStyle = "#fef08a";
        ctx.textAlign = "center";
        ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
        ctx.shadowBlur = 6;
        ctx.fillText(`✦ ${pr.label}`, cx + shiftX, cy + shiftY - radius * 0.9 - 4);
      }
      ctx.restore();
    }

    _renderPartSnapTarget(ctx, drawW, drawH, time) {
      const item = this.clothingItems[this.activeDraggingClothId];
      if (!item) return;
      const tx = this.x + (item.targetU - 0.5) * drawW;
      const ty = this.y - (1.0 - item.targetV) * drawH;
      const pulse = 1 + Math.sin(time * 8) * 0.08;

      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(item.x, item.y - 25);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.translate(tx, ty);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.strokeStyle = "rgba(250, 204, 21, 0.9)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 11px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = "#fef08a";
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
      ctx.shadowBlur = 6;
      ctx.fillText(`🎯 拖到此处穿回: ${item.partName}`, 0, -40);
      ctx.restore();
    }

    _renderGarmentPeelTether(ctx, drawW, drawH) {
      const item = this.clothingItems[this.pendingClothingDragId];
      if (!item) return;
      const dist = Math.hypot(
        this.lastPointerX - this.pointerDownX,
        this.lastPointerY - this.pointerDownY
      );
      if (dist < 6) return;

      const sx = this.x + (item.targetU - 0.5) * drawW;
      const sy = this.y - (1.0 - item.targetV) * drawH;

      ctx.save();
      ctx.strokeStyle = "rgba(244, 114, 182, 0.85)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(this.lastPointerX, this.lastPointerY);
      ctx.stroke();

      if (item.sprite) {
        const sp = item.sprite;
        const gh = drawH * item.heightRatio * 0.78;
        const gw = gh * (sp.width / sp.height);
        ctx.globalAlpha = Math.min(0.85, dist / 34);
        ctx.drawImage(
          sp.canvas,
          this.lastPointerX - gw * 0.5,
          this.lastPointerY - gh * 0.5,
          gw,
          gh
        );
      }
      ctx.restore();
    }

    _renderRemovedClothingProps(ctx, drawH) {
      for (const item of Object.values(this.clothingItems)) {
        if (!item.removed || !item.sprite) continue;
        const sp = item.sprite;
        const propH = drawH * item.heightRatio;
        const propW = Math.min(drawH * 0.32, propH * (sp.width / sp.height));

        ctx.save();
        ctx.translate(item.x, Math.min(this.groundY + 2, item.y + 2));
        ctx.scale(1, 0.25);
        const sGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, propW * 0.58);
        sGrad.addColorStop(0, "rgba(15, 23, 42, 0.65)");
        sGrad.addColorStop(0.6, "rgba(168, 85, 247, 0.25)");
        sGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.arc(0, 0, propW * 0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(item.dragging ? 0 : item.rot);
        ctx.shadowColor = item.dragging
          ? "rgba(250, 204, 21, 0.75)"
          : "rgba(168, 85, 247, 0.45)";
        ctx.shadowBlur = item.dragging ? 18 : 10;
        const scaleBoost = item.dragging ? 1.12 : 1.0;
        ctx.scale(scaleBoost, scaleBoost);
        ctx.drawImage(
          sp.canvas,
          0,
          0,
          sp.width,
          sp.height,
          -propW * 0.5,
          -propH,
          propW,
          propH
        );

        ctx.rotate(item.dragging ? 0 : -item.rot);
        ctx.font = '600 10px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillStyle = item.dragging
          ? "#fef08a"
          : "rgba(233, 213, 255, 0.94)";
        ctx.textAlign = "center";
        ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
        ctx.shadowBlur = 4;
        ctx.fillText(
          item.dragging
            ? `✨ 拖到 ${item.partName} 穿回`
            : `${item.label} · 拖回穿好`,
          0,
          -propH - 5
        );
        ctx.restore();
      }
    }

    _renderAmbientStars(ctx, time, drawW, drawH, frontPass) {
      const centerX = this.x;
      const centerY = this.y - drawH * 0.52;
      for (const st of this.ambientStars) {
        const z = Math.sin(st.angle);
        const isFront = z >= 0;
        if (isFront !== frontPass) continue;

        const sx = centerX + Math.cos(st.angle) * drawW * st.radiusX;
        const sy =
          centerY +
          Math.sin(st.angle * 0.7 + st.phase) * drawH * st.radiusY * 0.55;
        const pulse = 0.65 + 0.35 * Math.sin(time * 3.2 + st.phase);
        const r = st.size * (0.8 + z * 0.25) * pulse * this.scale;

        ctx.save();
        ctx.globalAlpha = 0.45 + 0.45 * pulse;
        drawGeminiStar(ctx, sx, sy, r, time * 0.8 + st.phase, st.fill, st.glow);
        ctx.restore();
      }
    }

    _renderParticles(ctx) {
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);

        if (p.kind === "star") {
          drawGeminiStar(ctx, 0, 0, p.size * 0.7, 0, "#fde68a", "#38bdf8");
        } else {
          ctx.font = `${Math.round(p.size)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const icon =
            p.kind === "heart"
              ? "💜"
              : p.kind === "fish"
                ? "🐟"
                : p.kind === "zzz"
                  ? "💤"
                  : p.kind === "tear"
                    ? "💧"
                    : p.kind === "anger"
                      ? "💢"
                      : p.kind === "paw"
                        ? "🐾"
                        : "✦";
          ctx.fillText(icon, 0, 0);
        }
        ctx.restore();
      }
    }
  }

  global.GeminiPetEngine = GeminiPetEngine;
})(window);
