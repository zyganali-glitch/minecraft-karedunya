/* =====================================================================
 * MİNECRAFT — Steve Boyama / Karakter Tasarım Sistemi (skin.js)
 * Oyuncu Steve'in kafasını (ön/üst/saç), gövdesini, kollarını,
 * bacaklarını ve ayakkabılarını piksel piksel boyayabilir!
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});

  const PALETTE = [
    '#3e2514', // koyu saç
    '#6b4123', // kahve saç
    '#d9a066', // sıcak ten
    '#f2c9a0', // açık ten
    '#8d5524', // koyu ten
    '#14a6a6', // klasik Steve tişörtü
    '#2f56b8', // klasik kot pantolon
    '#52565e', // ayakkabı gri
    '#e03131', // kırmızı
    '#ff922b', // turuncu
    '#ffd43b', // sarı
    '#40c057', // yeşil
    '#228be6', // mavi
    '#7950f2', // mor
    '#f783ac', // pembe
    '#ffffff', // beyaz
    '#212529', // siyah
    '#3cf0ff', // elmas cyan
  ];

  // Her parça 8x8 veya 8x12/4x12 yerine kolay ve temiz 8x8 piksel grid (yüz + üst + gövde + kol + bacak + bot)
  const PARTS = [
    { key: 'face', label: 'Yüz (Kafa)', w: 8, h: 8 },
    { key: 'hair', label: 'Saç / Arka', w: 8, h: 8 },
    { key: 'torso', label: 'Gövde (Tişört)', w: 8, h: 8 },
    { key: 'arm', label: 'Kollar', w: 4, h: 8 },
    { key: 'leg', label: 'Bacaklar (Pantolon)', w: 4, h: 8 },
  ];

  function createDefaultSkin() {
    const face = [];
    for (let y = 0; y < 8; y++) {
      const row = [];
      for (let x = 0; x < 8; x++) {
        if (y < 2 || (y === 2 && (x === 0 || x === 7))) row.push('#3e2514'); // saç
        else if (y === 4 && (x === 1 || x === 6)) row.push('#ffffff'); // göz akı
        else if (y === 4 && (x === 2 || x === 5)) row.push('#2f56b8'); // mavi göz
        else if (y === 5 && (x === 3 || x === 4)) row.push('#a87246'); // burun
        else if (y === 6 && x >= 2 && x <= 5) row.push('#6b3b24'); // gülümseme / sakal
        else row.push('#d9a066'); // ten
      }
      face.push(row);
    }
    const hair = [];
    for (let y = 0; y < 8; y++) {
      const row = [];
      for (let x = 0; x < 8; x++) row.push('#3e2514');
      hair.push(row);
    }
    const torso = [];
    for (let y = 0; y < 8; y++) {
      const row = [];
      for (let x = 0; x < 8; x++) {
        if (y === 0 && (x === 3 || x === 4)) row.push('#d9a066'); // yaka
        else if (y === 7) row.push('#2f56b8'); // alt geçiş
        else row.push('#14a6a6'); // klasik turkuaz Steve tişörtü
      }
      torso.push(row);
    }
    const arm = [];
    for (let y = 0; y < 8; y++) {
      const row = [];
      for (let x = 0; x < 4; x++) row.push(y < 3 ? '#14a6a6' : '#d9a066');
      arm.push(row);
    }
    const leg = [];
    for (let y = 0; y < 8; y++) {
      const row = [];
      for (let x = 0; x < 4; x++) row.push(y >= 6 ? '#52565e' : '#2f56b8');
      leg.push(row);
    }
    return {
      name: 'Steve',
      parts: { face, hair, torso, arm, leg },
    };
  }

  function cloneSkin(skin) {
    return JSON.parse(JSON.stringify(skin));
  }

  function getAverageColor(grid, fallback) {
    if (!grid || !grid.length) return fallback || '#14a6a6';
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        const hex = grid[y][x];
        if (!hex || hex.length < 7) continue;
        r += parseInt(hex.slice(1, 3), 16);
        g += parseInt(hex.slice(3, 5), 16);
        b += parseInt(hex.slice(5, 7), 16);
        n++;
      }
    }
    if (!n) return fallback || '#14a6a6';
    return '#' + [r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('');
  }

  // Skin gridinden özet renkler (3D render'da hızlı boyama için)
  function getSkinColors(skin) {
    const p = (skin && skin.parts) || createDefaultSkin().parts;
    return {
      hair: getAverageColor(p.hair, '#3e2514'),
      head: p.face?.[3]?.[3] || '#d9a066',
      shirt: p.torso?.[3]?.[3] || getAverageColor(p.torso, '#14a6a6'),
      arm: p.arm?.[5]?.[1] || '#d9a066',
      sleeve: p.arm?.[1]?.[1] || '#14a6a6',
      pants: p.leg?.[2]?.[1] || '#2f56b8',
      boots: p.leg?.[7]?.[1] || '#52565e',
    };
  }

  function randomPaletteColor(rng) {
    return PALETTE[Math.floor((rng ? rng() : Math.random()) * PALETTE.length)];
  }

  function randomizeSkin() {
    const skin = createDefaultSkin();
    const shirt = randomPaletteColor();
    const pants = randomPaletteColor();
    const boots = '#2b2d30';
    const hair = PALETTE[Math.floor(Math.random() * 5)];
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        skin.parts.hair[y][x] = hair;
        if (y < 2 || (y === 2 && (x === 0 || x === 7))) skin.parts.face[y][x] = hair;
        if (!(y === 0 && (x === 3 || x === 4))) skin.parts.torso[y][x] = shirt;
      }
      for (let x = 0; x < 4; x++) {
        if (y < 3) skin.parts.arm[y][x] = shirt;
        skin.parts.leg[y][x] = y >= 6 ? boots : pants;
      }
    }
    return skin;
  }

  function validateSkin(raw) {
    const def = createDefaultSkin();
    if (!raw || typeof raw !== 'object' || !raw.parts) return def;
    for (const part of PARTS) {
      const g = raw.parts[part.key];
      if (!Array.isArray(g) || g.length !== part.h) continue;
      let ok = true;
      for (let y = 0; y < part.h; y++) {
        if (!Array.isArray(g[y]) || g[y].length !== part.w) { ok = false; break; }
      }
      if (ok) def.parts[part.key] = g.map((r) => r.map((c) => (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c) ? c : '#d9a066')));
    }
    def.name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 16) : 'Steve';
    return def;
  }

  // Ön izleme için HTML canvas üzerine piksel-net 2D Steve çizer
  function drawStevePreview2D(canvas, skin, armor) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    const p = (skin && skin.parts) || createDefaultSkin().parts;
    const scale = Math.max(4, Math.floor(Math.min(w / 20, h / 34)));
    const ox = Math.floor((w - 16 * scale) / 2);
    const oy = Math.floor((h - 32 * scale) / 2);

    const drawGrid = (grid, gx, gy, flipX) => {
      for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < grid[y].length; x++) {
          ctx.fillStyle = grid[y][flipX ? grid[y].length - 1 - x : x];
          ctx.fillRect(ox + (gx + x) * scale, oy + (gy + y) * scale, scale, scale);
        }
      }
    };

    // Hafif gölge taban
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(ox + 2 * scale, oy + 31 * scale, 12 * scale, 2 * scale);

    drawGrid(p.face, 4, 0);
    drawGrid(p.torso, 4, 8);
    drawGrid(p.torso.slice(4), 4, 12); // alt gövde dolgunluk
    drawGrid(p.arm, 0, 8);
    drawGrid(p.arm, 0, 12);
    drawGrid(p.arm, 12, 8, true);
    drawGrid(p.arm, 12, 12, true);
    drawGrid(p.leg, 4, 16);
    drawGrid(p.leg, 4, 24);
    drawGrid(p.leg, 8, 16, true);
    drawGrid(p.leg, 8, 24, true);

    // Giyili zırh varsa hafif parıltılı katman göster
    if (armor && MC.getDef) {
      if (armor.head) {
        const d = MC.getDef(armor.head.id);
        ctx.fillStyle = (d?.color || '#dfe3e8') + 'aa';
        ctx.fillRect(ox + 4 * scale, oy, 8 * scale, 3 * scale);
      }
      if (armor.chest) {
        const d = MC.getDef(armor.chest.id);
        ctx.fillStyle = (d?.color || '#dfe3e8') + 'aa';
        ctx.fillRect(ox + 4 * scale, oy + 8 * scale, 8 * scale, 7 * scale);
      }
      if (armor.legs) {
        const d = MC.getDef(armor.legs.id);
        ctx.fillStyle = (d?.color || '#dfe3e8') + 'aa';
        ctx.fillRect(ox + 4 * scale, oy + 16 * scale, 8 * scale, 8 * scale);
      }
      if (armor.feet) {
        const d = MC.getDef(armor.feet.id);
        ctx.fillStyle = (d?.color || '#dfe3e8') + 'cc';
        ctx.fillRect(ox + 4 * scale, oy + 28 * scale, 8 * scale, 4 * scale);
      }
    }
  }

  MC.SKIN_PALETTE = PALETTE;
  MC.SKIN_PARTS = PARTS;
  MC.createDefaultSkin = createDefaultSkin;
  MC.cloneSkin = cloneSkin;
  MC.getSkinColors = getSkinColors;
  MC.randomizeSkin = randomizeSkin;
  MC.validateSkin = validateSkin;
  MC.drawStevePreview2D = drawStevePreview2D;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PALETTE, PARTS, createDefaultSkin, cloneSkin, getSkinColors, randomizeSkin, validateSkin };
  }
})(typeof window !== 'undefined' ? window : globalThis);
