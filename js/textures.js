/* =====================================================================
 * MİNECRAFT — Prosedürel 16x16 Piksel Doku Atlası ve İkonlar (textures.js)
 * %100 çevrimdışı, Canvas 2D ile gerçek bloklu piksel sanat dokuları üretir.
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});
  const TILE = 16;
  const COLS = 16;
  const ROWS = 6;

  function hash(x, y, seed) {
    let n = (x * 374761393 + y * 668265263 + (seed || 0) * 1442695041) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function shade(hex, delta) {
    const [r, g, b] = hexToRgb(hex);
    const cl = (v) => Math.max(0, Math.min(255, Math.round(v + delta)));
    return `rgb(${cl(r)},${cl(g)},${cl(b)})`;
  }

  function fillNoise(ctx, ox, oy, baseHex, range, seed, alpha) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const d = (hash(x, y, seed) - 0.5) * range;
        ctx.fillStyle = shade(baseHex, d);
        if (alpha !== undefined) {
          const [r, g, b] = hexToRgb(baseHex);
          ctx.fillStyle = `rgba(${Math.max(0, Math.min(255, Math.round(r + d)))},${Math.max(0, Math.min(255, Math.round(g + d)))},${Math.max(0, Math.min(255, Math.round(b + d)))},${alpha})`;
        }
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }

  function rect(ctx, ox, oy, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x, oy + y, w, h);
  }

  function createAtlas() {
    const canvas = document.createElement('canvas');
    canvas.width = COLS * TILE;
    canvas.height = ROWS * TILE;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const T = MC.T;

    const pos = (id) => [(id % COLS) * TILE, Math.floor(id / COLS) * TILE];

    // 0: Grass Top
    {
      const [ox, oy] = pos(T.GRASS_TOP);
      fillNoise(ctx, ox, oy, '#5fb548', 42, 1);
      for (let i = 0; i < 18; i++) {
        rect(ctx, ox, oy, Math.floor(hash(i, 1, 10) * 16), Math.floor(hash(i, 2, 10) * 16), 1, 1, '#3e892c');
      }
    }
    // 1: Grass Side
    {
      const [ox, oy] = pos(T.GRASS_SIDE);
      fillNoise(ctx, ox, oy, '#7b5437', 34, 2);
      for (let x = 0; x < 16; x++) {
        const drop = 3 + Math.floor(hash(x, 0, 22) * 3);
        for (let y = 0; y < drop; y++) {
          rect(ctx, ox, oy, x, y, 1, 1, shade('#5fb548', (hash(x, y, 23) - 0.5) * 34));
        }
        rect(ctx, ox, oy, x, drop, 1, 1, '#438430');
      }
    }
    // 2: Dirt
    {
      const [ox, oy] = pos(T.DIRT);
      fillNoise(ctx, ox, oy, '#7b5437', 38, 3);
      for (let i = 0; i < 14; i++) {
        rect(ctx, ox, oy, Math.floor(hash(i, 3, 30) * 15), Math.floor(hash(i, 4, 30) * 15), 2, 1, '#5e3d25');
      }
    }
    // 3: Stone
    {
      const [ox, oy] = pos(T.STONE);
      fillNoise(ctx, ox, oy, '#82868b', 34, 4);
      for (let y = 0; y < 16; y += 3) rect(ctx, ox, oy, (y * 5) % 12, y, 4, 1, '#6f7378');
    }
    // 4: Cobblestone
    {
      const [ox, oy] = pos(T.COBBLESTONE);
      fillNoise(ctx, ox, oy, '#6b6f74', 32, 5);
      const stones = [[0,0,7,4],[8,0,7,5],[0,5,5,5],[6,6,9,4],[0,11,8,4],[9,11,6,4]];
      for (const [x, y, w, h] of stones) {
        rect(ctx, ox, oy, x, y, w, h, shade('#82868c', (hash(x, y, 55) - 0.5) * 28));
        rect(ctx, ox, oy, x, y, w, 1, '#9ca0a6');
        rect(ctx, ox, oy, x, y + h, w + 1, 1, '#494c50');
      }
    }
    // 5: Sand
    {
      const [ox, oy] = pos(T.SAND);
      fillNoise(ctx, ox, oy, '#e3d298', 28, 6);
      for (let i = 0; i < 12; i++) rect(ctx, ox, oy, Math.floor(hash(i, 1, 61) * 16), Math.floor(hash(i, 2, 61) * 16), 1, 1, '#ccb878');
    }
    // 6: Water
    {
      const [ox, oy] = pos(T.WATER);
      fillNoise(ctx, ox, oy, '#2d7fe6', 24, 7, 0.72);
      for (let i = 0; i < 6; i++) rect(ctx, ox, oy, (i * 4) % 14, i * 2 + 1, 4, 1, 'rgba(180,225,255,0.45)');
    }
    // 7: Log Side
    {
      const [ox, oy] = pos(T.LOG_SIDE);
      for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
          const ridge = (x % 3 === 0 ? -18 : 6) + (hash(x, y, 8) - 0.5) * 22;
          rect(ctx, ox, oy, x, y, 1, 1, shade('#6e4b2b', ridge));
        }
      }
    }
    // 8: Log Top
    {
      const [ox, oy] = pos(T.LOG_TOP);
      rect(ctx, ox, oy, 0, 0, 16, 16, '#5c3c20');
      rect(ctx, ox, oy, 2, 2, 12, 12, '#bc915e');
      rect(ctx, ox, oy, 4, 4, 8, 8, '#a07647');
      rect(ctx, ox, oy, 6, 6, 4, 4, '#bc915e');
      rect(ctx, ox, oy, 7, 7, 2, 2, '#7d5730');
    }
    // 9: Leaves
    {
      const [ox, oy] = pos(T.LEAVES);
      fillNoise(ctx, ox, oy, '#388728', 54, 9);
      for (let i = 0; i < 20; i++) {
        rect(ctx, ox, oy, Math.floor(hash(i, 5, 91) * 15), Math.floor(hash(i, 6, 91) * 15), 2, 1, '#255c19');
      }
    }
    // 10: Planks
    {
      const [ox, oy] = pos(T.PLANKS);
      fillNoise(ctx, ox, oy, '#b88d56', 24, 10);
      for (let y = 0; y < 16; y += 4) rect(ctx, ox, oy, 0, y, 16, 1, '#845f32');
      rect(ctx, ox, oy, 7, 1, 1, 3, '#845f32');
      rect(ctx, ox, oy, 13, 5, 1, 3, '#845f32');
      rect(ctx, ox, oy, 4, 9, 1, 3, '#845f32');
      rect(ctx, ox, oy, 10, 13, 1, 3, '#845f32');
    }
    // 11: Crafting Table Top (3x3 grid!)
    {
      const [ox, oy] = pos(T.CRAFT_TOP);
      fillNoise(ctx, ox, oy, '#a9743e', 24, 11);
      rect(ctx, ox, oy, 0, 0, 16, 2, '#69431f');
      rect(ctx, ox, oy, 0, 14, 16, 2, '#69431f');
      rect(ctx, ox, oy, 0, 0, 2, 16, '#69431f');
      rect(ctx, ox, oy, 14, 0, 2, 16, '#69431f');
      for (let i = 5; i <= 10; i += 4) {
        rect(ctx, ox, oy, i, 2, 1, 12, '#4c2f15');
        rect(ctx, ox, oy, 2, i, 12, 1, '#4c2f15');
      }
    }
    // 12: Crafting Side
    {
      const [ox, oy] = pos(T.CRAFT_SIDE);
      fillNoise(ctx, ox, oy, '#b88d56', 20, 12);
      rect(ctx, ox, oy, 0, 0, 16, 3, '#8a592b');
      rect(ctx, ox, oy, 0, 0, 2, 16, '#69431f');
      rect(ctx, ox, oy, 14, 0, 2, 16, '#69431f');
      // Testere ve çekiç simgesi
      rect(ctx, ox, oy, 4, 5, 2, 8, '#d4d7dc');
      rect(ctx, ox, oy, 3, 5, 4, 2, '#7d4e24');
      rect(ctx, ox, oy, 9, 6, 3, 2, '#8b9097');
      rect(ctx, ox, oy, 10, 8, 1, 5, '#6e4520');
    }
    // 13: Crafting Front
    {
      const [ox, oy] = pos(T.CRAFT_FRONT);
      fillNoise(ctx, ox, oy, '#b88d56', 20, 13);
      rect(ctx, ox, oy, 0, 0, 16, 3, '#8a592b');
      rect(ctx, ox, oy, 0, 0, 2, 16, '#69431f');
      rect(ctx, ox, oy, 14, 0, 2, 16, '#69431f');
      rect(ctx, ox, oy, 4, 6, 8, 7, '#69431f');
      rect(ctx, ox, oy, 5, 7, 2, 5, '#d4d7dc');
      rect(ctx, ox, oy, 9, 7, 2, 4, '#c73e2a');
    }
    // 14: Furnace Front
    {
      const [ox, oy] = pos(T.FURNACE_FRONT);
      fillNoise(ctx, ox, oy, '#75797e', 30, 14);
      rect(ctx, ox, oy, 3, 3, 10, 3, '#2d2f33');
      rect(ctx, ox, oy, 4, 9, 8, 5, '#2b2421');
      rect(ctx, ox, oy, 5, 11, 6, 2, '#ff7b1c');
      rect(ctx, ox, oy, 6, 12, 4, 1, '#ffd43b');
    }
    // 15: Furnace Side & 53: Top
    {
      const [ox, oy] = pos(T.FURNACE_SIDE);
      fillNoise(ctx, ox, oy, '#75797e', 28, 15);
      rect(ctx, ox, oy, 0, 0, 16, 2, '#575a5e');
      const [tx, ty] = pos(T.FURNACE_TOP);
      fillNoise(ctx, tx, ty, '#686b70', 24, 53);
      rect(ctx, tx, ty, 3, 3, 10, 10, '#4f5257');
    }
    // 16: Chest Front
    {
      const [ox, oy] = pos(T.CHEST_FRONT);
      fillNoise(ctx, ox, oy, '#b57d32', 20, 16);
      rect(ctx, ox, oy, 0, 0, 16, 2, '#4a3214');
      rect(ctx, ox, oy, 0, 14, 16, 2, '#4a3214');
      rect(ctx, ox, oy, 0, 0, 2, 16, '#4a3214');
      rect(ctx, ox, oy, 14, 0, 2, 16, '#4a3214');
      rect(ctx, ox, oy, 2, 6, 12, 1, '#4a3214');
      // Altın/demir kilit!
      rect(ctx, ox, oy, 6, 5, 4, 4, '#cfd3d8');
      rect(ctx, ox, oy, 7, 6, 2, 2, '#3d3f42');
    }
    // 17: Chest Side
    {
      const [ox, oy] = pos(T.CHEST_SIDE);
      fillNoise(ctx, ox, oy, '#a5702a', 20, 17);
      rect(ctx, ox, oy, 0, 0, 16, 2, '#4a3214');
      rect(ctx, ox, oy, 0, 14, 16, 2, '#4a3214');
      rect(ctx, ox, oy, 0, 0, 2, 16, '#4a3214');
      rect(ctx, ox, oy, 14, 0, 2, 16, '#4a3214');
      rect(ctx, ox, oy, 2, 6, 12, 1, '#4a3214');
    }
    // 18: Chest Top
    {
      const [ox, oy] = pos(T.CHEST_TOP);
      fillNoise(ctx, ox, oy, '#bc8638', 18, 18);
      rect(ctx, ox, oy, 0, 0, 16, 2, '#4a3214');
      rect(ctx, ox, oy, 0, 14, 16, 2, '#4a3214');
      rect(ctx, ox, oy, 0, 0, 2, 16, '#4a3214');
      rect(ctx, ox, oy, 14, 0, 2, 16, '#4a3214');
    }
    // 19: Barrel Side
    {
      const [ox, oy] = pos(T.BARREL_SIDE);
      for (let x = 0; x < 16; x++) {
        const edge = x % 4 === 0 ? -24 : 0;
        for (let y = 0; y < 16; y++) rect(ctx, ox, oy, x, y, 1, 1, shade('#8a5c2c', edge + (hash(x, y, 19) - 0.5) * 18));
      }
      rect(ctx, ox, oy, 0, 3, 16, 2, '#3d4147');
      rect(ctx, ox, oy, 0, 11, 16, 2, '#3d4147');
    }
    // 20: Barrel Top
    {
      const [ox, oy] = pos(T.BARREL_TOP);
      fillNoise(ctx, ox, oy, '#825528', 22, 20);
      rect(ctx, ox, oy, 1, 1, 14, 14, '#9a6835');
      rect(ctx, ox, oy, 0, 0, 16, 1, '#3d4147');
      rect(ctx, ox, oy, 0, 15, 16, 1, '#3d4147');
      rect(ctx, ox, oy, 0, 0, 1, 16, '#3d4147');
      rect(ctx, ox, oy, 15, 0, 1, 16, '#3d4147');
      rect(ctx, ox, oy, 6, 4, 2, 2, '#2d2f33'); // kapak kulpu
    }
    // 21: Kitchen Front (Mutfak!)
    {
      const [ox, oy] = pos(T.KITCHEN_FRONT);
      rect(ctx, ox, oy, 0, 0, 16, 3, '#e8edf2'); // mermer tezgah üst kenar
      rect(ctx, ox, oy, 0, 3, 16, 13, '#b8c1c9');
      rect(ctx, ox, oy, 1, 4, 14, 2, '#374151'); // kontrol şeridi
      rect(ctx, ox, oy, 2, 4, 2, 1, '#ef4444'); // kırmızı düğme
      rect(ctx, ox, oy, 5, 4, 2, 1, '#38bdf8');
      rect(ctx, ox, oy, 10, 4, 4, 1, '#ffd43b');
      // Fırın kapağı
      rect(ctx, ox, oy, 2, 7, 12, 7, '#1f2937');
      rect(ctx, ox, oy, 3, 8, 10, 4, '#384659');
      rect(ctx, ox, oy, 4, 9, 8, 2, '#ff8826'); // sıcak cam
      rect(ctx, ox, oy, 4, 7, 8, 1, '#e5e7eb'); // tutacak
    }
    // 22: Kitchen Top (Ocak gözleri & lavabo)
    {
      const [ox, oy] = pos(T.KITCHEN_TOP);
      fillNoise(ctx, ox, oy, '#edf2f7', 12, 22);
      rect(ctx, ox, oy, 1, 1, 7, 14, '#cbd5e1');
      rect(ctx, ox, oy, 2, 2, 2, 2, '#1f2937');
      rect(ctx, ox, oy, 5, 2, 2, 2, '#1f2937');
      rect(ctx, ox, oy, 2, 10, 2, 2, '#1f2937');
      rect(ctx, ox, oy, 5, 10, 2, 2, '#1f2937');
      rect(ctx, ox, oy, 10, 3, 4, 8, '#38bdf8'); // lavabo suyu
      rect(ctx, ox, oy, 11, 2, 2, 1, '#64748b'); // musluk
    }
    // 23: Kitchen Side
    {
      const [ox, oy] = pos(T.KITCHEN_SIDE);
      rect(ctx, ox, oy, 0, 0, 16, 3, '#e8edf2');
      fillNoise(ctx, ox, oy, '#cbd5e1', 12, 23);
      rect(ctx, ox, oy, 0, 0, 16, 3, '#e8edf2');
      rect(ctx, ox, oy, 0, 14, 16, 2, '#64748b');
    }
    // 24: Computer Front (Bilgisayar!)
    {
      const [ox, oy] = pos(T.PC_FRONT);
      rect(ctx, ox, oy, 0, 0, 16, 16, '#8b6238'); // masa kenarı
      // Ekran çerçevesi
      rect(ctx, ox, oy, 2, 1, 12, 9, '#1f2937');
      rect(ctx, ox, oy, 3, 2, 10, 7, '#0ea5e9'); // parlak mavi ekran!
      rect(ctx, ox, oy, 3, 7, 10, 2, '#22c55e'); // ekranda minik yeşil çimen!
      rect(ctx, ox, oy, 5, 4, 2, 2, '#ffd43b'); // minik güneş
      rect(ctx, ox, oy, 8, 5, 3, 2, '#ffffff'); // pencere UI
      // Stand & Klavye
      rect(ctx, ox, oy, 6, 10, 4, 2, '#374151');
      rect(ctx, ox, oy, 2, 12, 9, 3, '#d1d5db');
      for (let x = 3; x <= 9; x += 2) rect(ctx, ox, oy, x, 13, 1, 1, '#374151');
      // Fare & yeşil güç LED
      rect(ctx, ox, oy, 12, 13, 2, 2, '#e5e7eb');
      rect(ctx, ox, oy, 13, 9, 1, 1, '#22c55e');
    }
    // 25: Computer Side
    {
      const [ox, oy] = pos(T.PC_SIDE);
      rect(ctx, ox, oy, 0, 0, 16, 16, '#263241');
      rect(ctx, ox, oy, 2, 2, 12, 12, '#324255');
      rect(ctx, ox, oy, 4, 10, 8, 1, '#18222e');
      rect(ctx, ox, oy, 4, 12, 8, 1, '#18222e');
    }
    // 26: Computer Top
    {
      const [ox, oy] = pos(T.PC_TOP);
      rect(ctx, ox, oy, 0, 0, 16, 16, '#2c3a4b');
      rect(ctx, ox, oy, 3, 3, 10, 10, '#3a4c61');
      rect(ctx, ox, oy, 6, 6, 4, 4, '#22c55e');
    }
    // 27: Torch (transparent background)
    {
      const [ox, oy] = pos(T.TORCH);
      ctx.clearRect(ox, oy, 16, 16);
      rect(ctx, ox, oy, 7, 6, 2, 10, '#7c5328');
      rect(ctx, ox, oy, 6, 3, 4, 4, '#ff922b');
      rect(ctx, ox, oy, 7, 2, 2, 4, '#ffe066');
      rect(ctx, ox, oy, 7, 1, 2, 1, '#ffffff');
    }
    // 28: Glass
    {
      const [ox, oy] = pos(T.GLASS);
      ctx.clearRect(ox, oy, 16, 16);
      rect(ctx, ox, oy, 0, 0, 16, 16, 'rgba(180,235,250,0.32)');
      rect(ctx, ox, oy, 0, 0, 16, 1, '#d9f6ff');
      rect(ctx, ox, oy, 0, 15, 16, 1, '#84cfe6');
      rect(ctx, ox, oy, 0, 0, 1, 16, '#d9f6ff');
      rect(ctx, ox, oy, 15, 0, 1, 16, '#84cfe6');
      rect(ctx, ox, oy, 3, 3, 2, 1, '#ffffff');
      rect(ctx, ox, oy, 4, 4, 1, 1, '#ffffff');
      rect(ctx, ox, oy, 11, 11, 2, 1, '#ffffff');
    }
    // 29: Brick
    {
      const [ox, oy] = pos(T.BRICK);
      rect(ctx, ox, oy, 0, 0, 16, 16, '#c7bfb5');
      for (let row = 0; row < 4; row++) {
        const y = row * 4;
        const off = row % 2 === 0 ? 0 : 4;
        for (let bx = -4; bx < 16; bx += 8) {
          rect(ctx, ox, oy, Math.max(0, bx + off), y, Math.min(7, 16 - (bx + off)), 3, shade('#a34a39', (hash(bx, row, 29) - 0.5) * 28));
        }
      }
    }
    // 30: Obsidian
    {
      const [ox, oy] = pos(T.OBSIDIAN);
      fillNoise(ctx, ox, oy, '#1f1330', 22, 30);
      for (let i = 0; i < 16; i++) {
        const c = i % 3 === 0 ? '#5c318a' : '#3d215c';
        rect(ctx, ox, oy, Math.floor(hash(i, 1, 300) * 15), Math.floor(hash(i, 2, 300) * 15), 2, 2, c);
      }
    }
    // 31: Portal (swirled purple!)
    {
      const [ox, oy] = pos(T.PORTAL);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const dx = x - 7.5, dy = y - 7.5;
          const v = Math.sin(Math.sqrt(dx * dx + dy * dy) * 1.15 + Math.atan2(dy, dx));
          rect(ctx, ox, oy, x, y, 1, 1, v > 0.25 ? 'rgba(220,120,255,0.88)' : v > -0.2 ? 'rgba(155,48,255,0.82)' : 'rgba(92,15,175,0.82)');
        }
      }
    }
    // 32: Netherrack
    {
      const [ox, oy] = pos(T.NETHERRACK);
      fillNoise(ctx, ox, oy, '#752929', 42, 32);
      for (let i = 0; i < 18; i++) rect(ctx, ox, oy, Math.floor(hash(i, 1, 32) * 15), Math.floor(hash(i, 2, 32) * 15), 2, 1, '#4d1818');
    }
    // 33: Netherite Ore (Ancient Debris)
    {
      const [ox, oy] = pos(T.NETHER_ORE);
      fillNoise(ctx, ox, oy, '#5c413a', 30, 33);
      rect(ctx, ox, oy, 2, 2, 12, 12, '#3d2c28');
      rect(ctx, ox, oy, 3, 4, 10, 2, '#9e7f74');
      rect(ctx, ox, oy, 3, 9, 10, 2, '#c8a596');
      rect(ctx, ox, oy, 4, 6, 3, 3, '#6e524a');
      rect(ctx, ox, oy, 9, 6, 3, 3, '#6e524a');
    }
    // 34: Lava
    {
      const [ox, oy] = pos(T.LAVA);
      fillNoise(ctx, ox, oy, '#e85110', 48, 34);
      for (let i = 0; i < 18; i++) {
        rect(ctx, ox, oy, Math.floor(hash(i, 3, 34) * 14), Math.floor(hash(i, 4, 34) * 14), 2, 2, i % 2 === 0 ? '#ffae24' : '#ffea5c');
      }
    }
    // 35: Glowstone
    {
      const [ox, oy] = pos(T.GLOWSTONE);
      fillNoise(ctx, ox, oy, '#d6a43e', 38, 35);
      for (let i = 0; i < 20; i++) {
        rect(ctx, ox, oy, Math.floor(hash(i, 1, 35) * 14), Math.floor(hash(i, 2, 35) * 14), 2, 2, i % 2 === 0 ? '#fff3a1' : '#ffe066');
      }
    }
    // Helper for Ores
    const drawOre = (tileId, fleckColor, seed) => {
      const [ox, oy] = pos(tileId);
      fillNoise(ctx, ox, oy, '#82868b', 32, seed);
      const pts = [[3,3],[9,4],[5,9],[11,10],[7,6],[2,11]];
      for (const [x, y] of pts) {
        rect(ctx, ox, oy, x, y, 2, 2, fleckColor);
        rect(ctx, ox, oy, x, y, 1, 1, shade(fleckColor, 28));
      }
    };
    drawOre(T.COAL_ORE, '#232426', 36);
    drawOre(T.IRON_ORE, '#d9bfa2', 37);
    drawOre(T.GOLD_ORE, '#ffd43b', 38);
    drawOre(T.DIAMOND_ORE, '#3be8f5', 39);

    // 40: Bedrock
    {
      const [ox, oy] = pos(T.BEDROCK);
      fillNoise(ctx, ox, oy, '#38383b', 68, 40);
    }
    // 41: Path Top
    {
      const [ox, oy] = pos(T.PATH_TOP);
      fillNoise(ctx, ox, oy, '#c9af6d', 28, 41);
    }
    // 42-45: Wools
    fillNoise(ctx, ...pos(T.WOOL_WHITE), '#efefef', 18, 42);
    fillNoise(ctx, ...pos(T.WOOL_RED), '#c93832', 22, 43);
    fillNoise(ctx, ...pos(T.WOOL_BLUE), '#2e5ec4', 22, 44);
    fillNoise(ctx, ...pos(T.WOOL_GREEN), '#3d9941', 22, 45);
    // 46: Farmland
    {
      const [ox, oy] = pos(T.FARMLAND);
      fillNoise(ctx, ox, oy, '#5c3c21', 28, 46);
      for (let y = 2; y < 16; y += 4) rect(ctx, ox, oy, 0, y, 16, 1, '#3b2412');
    }
    // 47: Wheat (cross sprite)
    {
      const [ox, oy] = pos(T.WHEAT);
      ctx.clearRect(ox, oy, 16, 16);
      for (let x = 2; x <= 13; x += 3) {
        rect(ctx, ox, oy, x, 5, 1, 11, '#79a832');
        rect(ctx, ox, oy, x - 1, 3, 2, 4, '#e3c64b');
      }
    }
    // 48: Flower Red
    {
      const [ox, oy] = pos(T.FLOWER_RED);
      ctx.clearRect(ox, oy, 16, 16);
      rect(ctx, ox, oy, 7, 8, 2, 8, '#3a8c2d');
      rect(ctx, ox, oy, 5, 4, 6, 5, '#e03131');
      rect(ctx, ox, oy, 7, 6, 2, 2, '#3d1515');
    }
    // 49: Flower Yellow
    {
      const [ox, oy] = pos(T.FLOWER_YELLOW);
      ctx.clearRect(ox, oy, 16, 16);
      rect(ctx, ox, oy, 7, 8, 2, 8, '#3a8c2d');
      rect(ctx, ox, oy, 5, 4, 6, 5, '#ffd43b');
      rect(ctx, ox, oy, 7, 6, 2, 2, '#e67700');
    }
    // 50: Bookshelf
    {
      const [ox, oy] = pos(T.BOOKSHELF);
      fillNoise(ctx, ox, oy, '#a07542', 18, 50);
      rect(ctx, ox, oy, 1, 2, 14, 5, '#2b2016');
      rect(ctx, ox, oy, 1, 9, 14, 5, '#2b2016');
      const bookCols = ['#c93832', '#2e5ec4', '#3d9941', '#d9a426', '#7b41a8'];
      for (let i = 0; i < 6; i++) {
        rect(ctx, ox, oy, 2 + i * 2, 3, 2, 4, bookCols[i % bookCols.length]);
        rect(ctx, ox, oy, 2 + i * 2, 10, 2, 4, bookCols[(i + 2) % bookCols.length]);
      }
    }
    // 51: Roof
    {
      const [ox, oy] = pos(T.ROOF);
      fillNoise(ctx, ox, oy, '#944732', 26, 51);
      for (let y = 0; y < 16; y += 4) rect(ctx, ox, oy, 0, y, 16, 1, '#5e291c');
    }
    // 52: Door
    {
      const [ox, oy] = pos(T.DOOR);
      fillNoise(ctx, ox, oy, '#7a522a', 18, 52);
      rect(ctx, ox, oy, 2, 2, 5, 5, 'rgba(180,235,250,0.65)');
      rect(ctx, ox, oy, 9, 2, 5, 5, 'rgba(180,235,250,0.65)');
      rect(ctx, ox, oy, 11, 9, 2, 2, '#ffd43b');
    }
    // 54: Snow Top
    fillNoise(ctx, ...pos(T.SNOW_TOP), '#f1f7fc', 16, 54);
    // 55: Snow Grass Side
    {
      const [ox, oy] = pos(T.SNOW_GRASS_SIDE);
      fillNoise(ctx, ox, oy, '#7b5437', 34, 55);
      for (let x = 0; x < 16; x++) {
        const drop = 3 + Math.floor(hash(x, 0, 551) * 3);
        for (let y = 0; y < drop; y++) rect(ctx, ox, oy, x, y, 1, 1, shade('#eef6fb', (hash(x, y, 552) - 0.5) * 16));
      }
    }
    // 56: Ice
    {
      const [ox, oy] = pos(T.ICE);
      fillNoise(ctx, ox, oy, '#98d6fa', 24, 56, 0.78);
      rect(ctx, ox, oy, 2, 3, 5, 1, 'rgba(255,255,255,0.65)');
      rect(ctx, ox, oy, 8, 9, 5, 1, 'rgba(255,255,255,0.55)');
    }
    // 57: Sandstone Side
    {
      const [ox, oy] = pos(T.SANDSTONE_SIDE);
      fillNoise(ctx, ox, oy, '#d9c48a', 26, 57);
      rect(ctx, ox, oy, 0, 0, 16, 3, '#c8b073');
      rect(ctx, ox, oy, 0, 12, 16, 4, '#c2a86b');
    }
    // 58: Sandstone Top
    fillNoise(ctx, ...pos(T.SANDSTONE_TOP), '#e3d09c', 22, 58);
    // 59: Cactus Side
    {
      const [ox, oy] = pos(T.CACTUS_SIDE);
      for (let x = 0; x < 16; x++) {
        const stripe = x % 4 === 0 ? -24 : 6;
        for (let y = 0; y < 16; y++) rect(ctx, ox, oy, x, y, 1, 1, shade('#3d8534', stripe + (hash(x, y, 59) - 0.5) * 18));
      }
      for (let i = 0; i < 8; i++) rect(ctx, ox, oy, (i * 5) % 15, (i * 3 + 1) % 15, 1, 1, '#1e4219');
    }
    // 60: Cactus Top
    {
      const [ox, oy] = pos(T.CACTUS_TOP);
      fillNoise(ctx, ox, oy, '#4b9c3e', 24, 60);
      rect(ctx, ox, oy, 2, 2, 12, 12, '#3a7d34');
      rect(ctx, ox, oy, 6, 6, 4, 4, '#6bbd59');
    }
    // 61: Spruce Log Side
    {
      const [ox, oy] = pos(T.SPRUCE_LOG_SIDE);
      for (let x = 0; x < 16; x++) {
        const ridge = x % 3 === 0 ? -16 : 6;
        for (let y = 0; y < 16; y++) rect(ctx, ox, oy, x, y, 1, 1, shade('#4a311b', ridge + (hash(x, y, 61) - 0.5) * 18));
      }
    }
    // 62: Spruce Log Top
    {
      const [ox, oy] = pos(T.SPRUCE_LOG_TOP);
      rect(ctx, ox, oy, 0, 0, 16, 16, '#3b2412');
      rect(ctx, ox, oy, 2, 2, 12, 12, '#8a6540');
      rect(ctx, ox, oy, 5, 5, 6, 6, '#6b4d2e');
    }
    // 63: Spruce Leaves
    {
      const [ox, oy] = pos(T.SPRUCE_LEAVES);
      fillNoise(ctx, ox, oy, '#275938', 46, 63);
      for (let i = 0; i < 18; i++) rect(ctx, ox, oy, Math.floor(hash(i, 2, 631) * 15), Math.floor(hash(i, 4, 631) * 15), 2, 1, '#1a3d26');
    }
    // 64: Door Open (ince kenar menteşe görünümü, içinden geçilebilir!)
    {
      const [ox, oy] = pos(T.DOOR_OPEN);
      ctx.clearRect(ox, oy, 16, 16);
      rect(ctx, ox, oy, 0, 0, 3, 16, '#7a522a');
      rect(ctx, ox, oy, 1, 2, 1, 12, '#9c6e3b');
      rect(ctx, ox, oy, 2, 8, 1, 2, '#ffd43b');
      rect(ctx, ox, oy, 0, 0, 16, 1, 'rgba(92,60,30,0.65)');
      rect(ctx, ox, oy, 14, 0, 2, 16, 'rgba(92,60,30,0.35)');
    }
    // 65: Bed Top (Kırmızı yorgan + beyaz yastık!)
    {
      const [ox, oy] = pos(T.BED_TOP);
      fillNoise(ctx, ox, oy, '#c92a2a', 20, 65);
      // Yastık (üst taraf)
      rect(ctx, ox, oy, 1, 1, 14, 5, '#f8f9fa');
      rect(ctx, ox, oy, 1, 5, 14, 1, '#dee2e6');
      // Yorgan kenar çizgisi
      rect(ctx, ox, oy, 0, 6, 16, 2, '#f1f3f5');
      rect(ctx, ox, oy, 0, 14, 16, 2, '#7a522a');
    }
    // 66: Bed Side
    {
      const [ox, oy] = pos(T.BED_SIDE);
      ctx.clearRect(ox, oy, 16, 16);
      rect(ctx, ox, oy, 0, 6, 16, 4, '#c92a2a');
      rect(ctx, ox, oy, 0, 6, 4, 3, '#f8f9fa');
      rect(ctx, ox, oy, 0, 10, 16, 3, '#9c6e3b');
      rect(ctx, ox, oy, 0, 13, 3, 3, '#6b4724');
      rect(ctx, ox, oy, 13, 13, 3, 3, '#6b4724');
    }
    // 67: Bed Front
    {
      const [ox, oy] = pos(T.BED_FRONT);
      ctx.clearRect(ox, oy, 16, 16);
      rect(ctx, ox, oy, 0, 6, 16, 4, '#c92a2a');
      rect(ctx, ox, oy, 0, 10, 16, 3, '#9c6e3b');
      rect(ctx, ox, oy, 0, 13, 3, 3, '#6b4724');
      rect(ctx, ox, oy, 13, 13, 3, 3, '#6b4724');
    }
    // 68-69: Buzdolabı (Modern Çelik)
    {
      const [ox, oy] = pos(T.FRIDGE_FRONT);
      fillNoise(ctx, ox, oy, '#dce3ec', 14, 68);
      rect(ctx, ox, oy, 0, 0, 16, 1, '#94a3b8');
      rect(ctx, ox, oy, 7, 0, 2, 16, '#475569'); // çift kapak çizgisi
      rect(ctx, ox, oy, 5, 4, 1, 7, '#334155'); // sol kulp
      rect(ctx, ox, oy, 10, 4, 1, 7, '#334155'); // sağ kulp
      rect(ctx, ox, oy, 2, 5, 2, 4, '#1e293b'); // su sebili
      rect(ctx, ox, oy, 2, 6, 2, 1, '#38bdf8');
      fillNoise(ctx, ...pos(T.FRIDGE_SIDE), '#cbd5e1', 12, 69);
    }
    // 70-71: Modern Ocak / Fırın
    {
      const [ox, oy] = pos(T.OVEN_FRONT);
      fillNoise(ctx, ox, oy, '#cbd5e1', 14, 70);
      rect(ctx, ox, oy, 0, 0, 16, 2, '#1e293b');
      rect(ctx, ox, oy, 2, 3, 12, 2, '#0f172a');
      rect(ctx, ox, oy, 3, 3, 1, 1, '#ef4444');
      rect(ctx, ox, oy, 6, 3, 1, 1, '#38bdf8');
      rect(ctx, ox, oy, 10, 3, 3, 1, '#facc15');
      rect(ctx, ox, oy, 2, 6, 12, 8, '#1e293b');
      rect(ctx, ox, oy, 3, 7, 10, 5, '#334155');
      rect(ctx, ox, oy, 4, 9, 8, 2, '#fb923c');
      rect(ctx, ox, oy, 3, 6, 10, 1, '#e2e8f0');
      const [tx, ty] = pos(T.OVEN_TOP);
      rect(ctx, tx, ty, 0, 0, 16, 16, '#1e293b');
      rect(ctx, tx, ty, 2, 2, 5, 5, '#0f172a'); rect(ctx, tx, ty, 3, 3, 3, 3, '#ef4444');
      rect(ctx, tx, ty, 9, 2, 5, 5, '#0f172a'); rect(ctx, tx, ty, 10, 3, 3, 3, '#f97316');
      rect(ctx, tx, ty, 2, 9, 5, 5, '#0f172a'); rect(ctx, tx, ty, 3, 10, 3, 3, '#f97316');
      rect(ctx, tx, ty, 9, 9, 5, 5, '#0f172a'); rect(ctx, tx, ty, 10, 10, 3, 3, '#475569');
    }
    // 72-73: Modern Lavabo
    {
      const [ox, oy] = pos(T.SINK_TOP);
      fillNoise(ctx, ox, oy, '#f1f5f9', 10, 72);
      rect(ctx, ox, oy, 3, 3, 10, 10, '#cbd5e1');
      rect(ctx, ox, oy, 4, 4, 8, 8, '#38bdf8');
      rect(ctx, ox, oy, 7, 1, 2, 4, '#64748b');
      rect(ctx, ox, oy, 6, 2, 4, 1, '#94a3b8');
      const [fx, fy] = pos(T.SINK_FRONT);
      fillNoise(ctx, fx, fy, '#475569', 12, 73);
      rect(ctx, fx, fy, 0, 0, 16, 3, '#f8fafc');
      rect(ctx, fx, fy, 1, 4, 6, 10, '#334155');
      rect(ctx, fx, fy, 9, 4, 6, 10, '#334155');
      rect(ctx, fx, fy, 6, 6, 1, 3, '#cbd5e1');
      rect(ctx, fx, fy, 10, 6, 1, 3, '#cbd5e1');
    }
    // 74-75: Mutfak Tezgahı (Mermer + koyu dolap)
    {
      fillNoise(ctx, ...pos(T.COUNTER_TOP), '#f8fafc', 14, 74);
      const [ox, oy] = pos(T.COUNTER_FRONT);
      rect(ctx, ox, oy, 0, 0, 16, 3, '#f8fafc');
      rect(ctx, ox, oy, 0, 3, 16, 13, '#334155');
      rect(ctx, ox, oy, 1, 4, 6, 10, '#475569');
      rect(ctx, ox, oy, 9, 4, 6, 10, '#475569');
      rect(ctx, ox, oy, 2, 5, 4, 1, '#e2e8f0');
      rect(ctx, ox, oy, 10, 5, 4, 1, '#e2e8f0');
    }
    // 76-77: Modern Koltuk
    {
      fillNoise(ctx, ...pos(T.SOFA_TOP), '#4f6d8a', 18, 76);
      const [tx, ty] = pos(T.SOFA_TOP);
      rect(ctx, tx, ty, 0, 0, 16, 3, '#334c66');
      rect(ctx, tx, ty, 7, 3, 2, 13, '#334c66');
      const [fx, fy] = pos(T.SOFA_FRONT);
      ctx.clearRect(fx, fy, 16, 16);
      rect(ctx, fx, fy, 0, 6, 16, 7, '#4f6d8a');
      rect(ctx, fx, fy, 0, 13, 3, 3, '#5c3c22');
      rect(ctx, fx, fy, 13, 13, 3, 3, '#5c3c22');
      rect(ctx, fx, fy, 1, 7, 6, 4, '#6485a6');
      rect(ctx, fx, fy, 9, 7, 6, 4, '#6485a6');
    }
    // 78-79: Yemek Masası
    {
      fillNoise(ctx, ...pos(T.TABLE_TOP), '#c49a64', 20, 78);
      const [fx, fy] = pos(T.TABLE_SIDE);
      ctx.clearRect(fx, fy, 16, 16);
      rect(ctx, fx, fy, 0, 0, 16, 3, '#b48a54');
      rect(ctx, fx, fy, 1, 3, 2, 13, '#1f2937');
      rect(ctx, fx, fy, 13, 3, 2, 13, '#1f2937');
    }
    // 80-81: Modern TV
    {
      const [ox, oy] = pos(T.TV_FRONT);
      rect(ctx, ox, oy, 0, 0, 16, 16, '#1e293b');
      rect(ctx, ox, oy, 1, 1, 14, 9, '#0f172a');
      rect(ctx, ox, oy, 2, 2, 12, 7, '#0284c7');
      rect(ctx, ox, oy, 2, 6, 12, 3, '#16a34a');
      rect(ctx, ox, oy, 5, 3, 2, 2, '#facc15');
      rect(ctx, ox, oy, 0, 11, 16, 5, '#5c3c22');
      rect(ctx, ox, oy, 6, 10, 4, 1, '#64748b');
      rect(ctx, ox, oy, 13, 9, 1, 1, '#22c55e');
      fillNoise(ctx, ...pos(T.TV_SIDE), '#1e293b', 10, 81);
    }
    // 82-83: Modern Lamba
    {
      const [ox, oy] = pos(T.LAMP_SIDE);
      fillNoise(ctx, ox, oy, '#fef3c7', 16, 82);
      rect(ctx, ox, oy, 0, 0, 16, 2, '#92400e');
      rect(ctx, ox, oy, 0, 10, 16, 6, '#334155');
      rect(ctx, ox, oy, 6, 10, 4, 6, '#e2e8f0');
      fillNoise(ctx, ...pos(T.LAMP_TOP), '#fef08a', 20, 83);
    }

    return { canvas, cols: COLS, rows: ROWS, tileSize: TILE };
  }

  // Envanter / sıcak çubuk / tarif kitabı için keskin piksel ikon üretici
  const iconCache = {};
  let cachedAtlas = null;

  function ensureAtlas() {
    if (!cachedAtlas) cachedAtlas = createAtlas();
    return cachedAtlas;
  }

  function getItemIcon(itemId) {
    if (!itemId) return '';
    if (iconCache[itemId]) return iconCache[itemId];

    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    if (MC.isBlockItem(itemId)) {
      const bId = MC.getBlockIdFromItem(itemId);
      const atlas = ensureAtlas();
      const side = MC.getFaceTile(bId, 'front');
      const top = MC.getFaceTile(bId, 'top');
      const bDef = MC.BLOCK_DEFS[bId];
      if (bDef && (bDef.cross || bDef.portal)) {
        const sx = (side % COLS) * TILE;
        const sy = Math.floor(side / COLS) * TILE;
        ctx.drawImage(atlas.canvas, sx, sy, TILE, TILE, 2, 2, 28, 28);
      } else {
        // İzometrik mini küp görünümü
        const sx = (side % COLS) * TILE;
        const sy = Math.floor(side / COLS) * TILE;
        const tx = (top % COLS) * TILE;
        const ty = Math.floor(top / COLS) * TILE;
        // Sol/ön yüz
        ctx.drawImage(atlas.canvas, sx, sy, TILE, TILE, 4, 9, 20, 20);
        // Üst şerit derinliği
        ctx.save();
        ctx.filter = 'brightness(1.12)';
        ctx.drawImage(atlas.canvas, tx, ty, TILE, TILE, 7, 3, 20, 7);
        ctx.restore();
        // Sağ gölge yüzü
        ctx.save();
        ctx.filter = 'brightness(0.76)';
        ctx.drawImage(atlas.canvas, sx, sy, TILE, TILE, 24, 9, 5, 20);
        ctx.restore();
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(4.5, 9.5, 19, 19);
      }
    } else {
      const it = MC.ITEMS[itemId];
      const col = (it && it.color) || '#cccccc';
      const icon = (it && it.icon) || 'default';
      if (icon === 'axe') {
        ctx.fillStyle = '#7d5228';
        ctx.fillRect(14, 10, 4, 18);
        ctx.fillStyle = col;
        ctx.fillRect(8, 5, 14, 8);
        ctx.fillRect(6, 7, 4, 8);
        ctx.strokeStyle = '#111';
        ctx.strokeRect(8.5, 5.5, 13, 7);
      } else if (icon === 'pickaxe') {
        ctx.fillStyle = '#7d5228';
        ctx.fillRect(14, 10, 4, 18);
        ctx.fillStyle = col;
        ctx.fillRect(5, 5, 22, 5);
        ctx.fillRect(3, 8, 5, 4);
        ctx.fillRect(24, 8, 5, 4);
      } else if (icon === 'sword') {
        ctx.fillStyle = col;
        ctx.fillRect(18, 4, 6, 16);
        ctx.fillRect(14, 12, 6, 8);
        ctx.fillStyle = '#6e4520';
        ctx.fillRect(10, 18, 12, 3);
        ctx.fillRect(8, 22, 5, 6);
      } else if (icon === 'helmet') {
        ctx.fillStyle = col;
        ctx.fillRect(6, 6, 20, 14);
        ctx.clearRect(10, 14, 12, 7);
        ctx.strokeStyle = '#111';
        ctx.strokeRect(6.5, 6.5, 19, 13);
      } else if (icon === 'chestplate') {
        ctx.fillStyle = col;
        ctx.fillRect(5, 5, 22, 10);
        ctx.fillRect(9, 13, 14, 14);
        ctx.clearRect(12, 5, 8, 4);
      } else if (icon === 'leggings') {
        ctx.fillStyle = col;
        ctx.fillRect(8, 5, 16, 8);
        ctx.fillRect(8, 13, 6, 14);
        ctx.fillRect(18, 13, 6, 14);
      } else if (icon === 'boots') {
        ctx.fillStyle = col;
        ctx.fillRect(6, 14, 8, 12);
        ctx.fillRect(4, 21, 10, 5);
        ctx.fillRect(18, 14, 8, 12);
        ctx.fillRect(18, 21, 10, 5);
      } else if (icon === 'ingot') {
        ctx.fillStyle = col;
        ctx.fillRect(5, 12, 22, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(7, 13, 18, 3);
      } else if (icon === 'diamond') {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(16, 4);
        ctx.lineTo(27, 14);
        ctx.lineTo(16, 28);
        ctx.lineTo(5, 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(12, 9, 4, 4);
      } else if (icon === 'stick') {
        ctx.fillStyle = '#8b5e32';
        ctx.save(); ctx.translate(16, 16); ctx.rotate(-0.7);
        ctx.fillRect(-3, -12, 6, 24);
        ctx.restore();
      } else if (icon === 'flint') {
        ctx.fillStyle = '#cfd8dc';
        ctx.fillRect(12, 6, 12, 14);
        ctx.fillStyle = '#263238';
        ctx.fillRect(6, 14, 10, 10);
        ctx.fillStyle = '#ff922b';
        ctx.fillRect(11, 8, 4, 4);
      } else if (icon === 'apple') {
        ctx.fillStyle = '#3d9941'; ctx.fillRect(16, 3, 5, 4);
        ctx.fillStyle = '#e03131'; ctx.fillRect(7, 8, 18, 18);
        ctx.fillStyle = '#ff8787'; ctx.fillRect(10, 10, 4, 4);
      } else if (icon === 'bread') {
        ctx.fillStyle = '#d49a48'; ctx.fillRect(4, 11, 24, 12);
        ctx.fillStyle = '#f2c36b'; ctx.fillRect(7, 9, 18, 6);
      } else if (icon === 'meat') {
        ctx.fillStyle = col; ctx.fillRect(6, 8, 20, 16);
        ctx.fillStyle = '#f7dede'; ctx.fillRect(9, 12, 5, 5);
      } else if (icon === 'stew') {
        ctx.fillStyle = '#8a5c2c'; ctx.fillRect(5, 14, 22, 12);
        ctx.fillStyle = '#e88a2e'; ctx.fillRect(7, 11, 18, 6);
        ctx.fillStyle = '#ffd43b'; ctx.fillRect(10, 12, 3, 3);
      } else if (icon === 'coal' || icon === 'powder' || icon === 'scrap') {
        ctx.fillStyle = col; ctx.fillRect(8, 8, 16, 16);
        ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(10, 10, 5, 5);
      } else if (icon === 'bone') {
        ctx.fillStyle = '#f0ece1'; ctx.fillRect(7, 13, 18, 6);
        ctx.fillRect(5, 10, 5, 12); ctx.fillRect(22, 10, 5, 12);
      } else if (icon === 'pearl') {
        ctx.fillStyle = '#0f4f4c'; ctx.fillRect(7, 7, 18, 18);
        ctx.fillStyle = '#14b8a6'; ctx.fillRect(9, 9, 14, 14);
        ctx.fillStyle = '#5eead4'; ctx.fillRect(11, 10, 6, 6);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(12, 11, 2, 2);
      } else if (icon === 'wheat') {
        ctx.fillStyle = '#e3c64b';
        ctx.fillRect(8, 6, 4, 20); ctx.fillRect(14, 4, 4, 22); ctx.fillRect(20, 7, 4, 19);
      } else if (icon === 'arrow') {
        ctx.fillStyle = '#7d5228'; ctx.fillRect(6, 14, 18, 3);
        ctx.fillStyle = '#d9dee3'; ctx.fillRect(22, 12, 6, 7);
        ctx.fillStyle = '#f2f2f2'; ctx.fillRect(4, 11, 4, 9);
      } else {
        ctx.fillStyle = col; ctx.fillRect(8, 8, 16, 16);
      }
    }

    const url = c.toDataURL();
    iconCache[itemId] = url;
    return url;
  }

  MC.TEXTURE_ATLAS_INFO = { cols: COLS, rows: ROWS, tileSize: TILE };
  MC.createAtlas = createAtlas;
  MC.getItemIcon = getItemIcon;
})(typeof window !== 'undefined' ? window : globalThis);
