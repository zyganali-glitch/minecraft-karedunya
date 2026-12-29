/* =====================================================================
 * MİNECRAFT — Canavarlar, Köylüler, Steve Modeli ve Oklar (entities.js)
 * Gece çıkan canavarlar: Creeper, Zombi, Örümcek, İskelet.
 * Gündüz köyde dolaşan Köylüler ve boyanabilir Steve 3D modeli!
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});

  const MOB_DEFS = {
    creeper: { name: 'Creeper', hp: 16, speed: 2.35, damage: 10, color: '#3ea838', hostile: true, drop: 'gunpowder', burnDay: true },
    zombie: { name: 'Zombi', hp: 18, speed: 2.2, damage: 3, color: '#4c8046', hostile: true, drop: 'rotten_flesh', burnDay: true },
    spider: { name: 'Örümcek', hp: 14, speed: 3.1, damage: 2, color: '#2d2424', hostile: true, drop: 'string', burnDay: true },
    skeleton: { name: 'İskelet', hp: 16, speed: 2.1, damage: 3, color: '#dedbd0', hostile: true, drop: 'bone', burnDay: true, ranged: true },
    enderman: { name: 'Enderman', hp: 28, speed: 3.3, damage: 6, color: '#141118', hostile: true, drop: 'ender_pearl', burnDay: true, tall: true },
    villager: { name: 'Köylü', hp: 20, speed: 1.35, damage: 0, color: '#8f6239', hostile: false },
    iron_golem: { name: 'Demir Golem', hp: 80, speed: 1.85, damage: 10, color: '#d8dadf', hostile: false, guardian: true, drop: 'iron_ingot' },
    sheep: { name: 'Koyun', hp: 8, speed: 1.4, damage: 0, color: '#f3f4f6', hostile: false, passive: true, drop: 'b:31' },
    cow: { name: 'İnek', hp: 10, speed: 1.3, damage: 0, color: '#6b472a', hostile: false, passive: true, drop: 'raw_beef' },
  };

  function createEntity(type, x, y, z) {
    const def = MOB_DEFS[type];
    return {
      id: Math.random().toString(36).slice(2, 9),
      type,
      x, y, z,
      vx: 0, vy: 0, vz: 0,
      yaw: Math.random() * Math.PI * 2,
      hp: def.hp,
      maxHp: def.hp,
      walkPhase: Math.random() * 6,
      hitFlash: 0,
      attackCd: 0.8,
      wanderTimer: 1 + Math.random() * 3,
      wanderYaw: Math.random() * Math.PI * 2,
      fuse: 0, // Creeper patlama sayacı
      hissed: false,
      dead: false,
    };
  }

  function createArrow(x, y, z, vx, vy, vz, fromMob) {
    return { x, y, z, vx, vy, vz, life: 3.5, fromMob: !!fromMob };
  }

  // Boyanabilir Steve'in 3D eklemli modelini çizer (zırh + elde eşya dahil!)
  function drawSteve3D(renderer, x, y, z, yaw, walkPhase, skin, armor, heldItemId) {
    const c = MC.getSkinColors(skin);
    const swing = Math.sin(walkPhase) * 0.55;

    // Bacaklar
    renderer.drawBoxTilted(x, y + 0.72, z, -0.11, -0.36, 0, 0.2, 0.72, 0.2, yaw, swing, c.pants);
    renderer.drawBoxTilted(x, y + 0.72, z,  0.11, -0.36, 0, 0.2, 0.72, 0.2, yaw, -swing, c.pants);
    // Ayakkabılar
    renderer.drawBoxTilted(x, y + 0.72, z, -0.11, -0.66, 0.01, 0.21, 0.14, 0.22, yaw, swing, c.boots);
    renderer.drawBoxTilted(x, y + 0.72, z,  0.11, -0.66, 0.01, 0.21, 0.14, 0.22, yaw, -swing, c.boots);

    // Gövde (Tişört)
    renderer.drawBox(x, y + 1.06, z, 0.44, 0.68, 0.24, yaw, c.shirt);

    // Kollar
    renderer.drawBoxTilted(x, y + 1.36, z, -0.32, -0.28, 0, 0.18, 0.58, 0.18, yaw, -swing, c.arm);
    renderer.drawBoxTilted(x, y + 1.36, z,  0.32, -0.28, 0, 0.18, 0.58, 0.18, yaw, swing, c.arm);
    // Tişört kolları
    renderer.drawBoxTilted(x, y + 1.36, z, -0.32, -0.08, 0, 0.2, 0.22, 0.2, yaw, -swing, c.sleeve);
    renderer.drawBoxTilted(x, y + 1.36, z,  0.32, -0.08, 0, 0.2, 0.22, 0.2, yaw, swing, c.sleeve);

    // Kafa & Saç & Gözler (-Z ön yüz, +Z arka saç!)
    renderer.drawBox(x, y + 1.62, z, 0.44, 0.44, 0.44, yaw, c.head);
    renderer.drawBox(x, y + 1.81, z, 0.46, 0.12, 0.46, yaw, c.hair);
    renderer.drawBoxTilted(x, y + 1.62, z, 0, 0.0, 0.18, 0.46, 0.44, 0.12, yaw, 0, c.hair);
    // Gözler (-Z ön yüz)
    renderer.drawBoxTilted(x, y + 1.62, z, -0.1, 0.02, -0.23, 0.08, 0.06, 0.02, yaw, 0, '#2244aa');
    renderer.drawBoxTilted(x, y + 1.62, z,  0.1, 0.02, -0.23, 0.08, 0.06, 0.02, yaw, 0, '#2244aa');

    // Giyili Zırh Katmanı!
    if (armor && MC.getDef) {
      if (armor.head) renderer.drawBox(x, y + 1.68, z, 0.5, 0.34, 0.5, yaw, MC.getDef(armor.head.id)?.color || '#dfe3e8', 0.92);
      if (armor.chest) renderer.drawBox(x, y + 1.08, z, 0.5, 0.66, 0.3, yaw, MC.getDef(armor.chest.id)?.color || '#dfe3e8', 0.95);
      if (armor.legs) {
        renderer.drawBoxTilted(x, y + 0.72, z, -0.11, -0.26, 0, 0.24, 0.42, 0.24, yaw, swing, MC.getDef(armor.legs.id)?.color || '#dfe3e8');
        renderer.drawBoxTilted(x, y + 0.72, z,  0.11, -0.26, 0, 0.24, 0.42, 0.24, yaw, -swing, MC.getDef(armor.legs.id)?.color || '#dfe3e8');
      }
      if (armor.feet) {
        renderer.drawBoxTilted(x, y + 0.72, z, -0.11, -0.66, 0.01, 0.24, 0.17, 0.25, yaw, swing, MC.getDef(armor.feet.id)?.color || '#dfe3e8');
        renderer.drawBoxTilted(x, y + 0.72, z,  0.11, -0.66, 0.01, 0.24, 0.17, 0.25, yaw, -swing, MC.getDef(armor.feet.id)?.color || '#dfe3e8');
      }
    }

    // Elde tutulan balta / kılıç / blok
    if (heldItemId && MC.getDef) {
      const def = MC.getDef(heldItemId);
      if (def) {
        const col = def.color || '#ccc';
        renderer.drawBoxTilted(x, y + 1.36, z, 0.35, -0.45, -0.28, def.isBlock ? 0.28 : 0.1, def.isBlock ? 0.28 : 0.42, def.isBlock ? 0.28 : 0.1, yaw, swing - 0.5, col);
      }
    }
  }

  function drawEntity3D(renderer, e, time) {
    const flash = e.hitFlash > 0;
    const x = e.x, y = e.y, z = e.z;
    const yaw = e.yaw;
    const swing = Math.sin(e.walkPhase) * 0.5;

    if (e.type === 'creeper') {
      const swell = e.fuse > 0 ? 1 + e.fuse * 0.18 : 1;
      const whitePulse = e.fuse > 0 && Math.floor(time * 12) % 2 === 0;
      const bodyCol = flash ? '#ff4444' : whitePulse ? '#ffffff' : '#3ea838';
      const darkCol = flash ? '#aa2222' : whitePulse ? '#e8e8e8' : '#235e20';
      // 4 bacak
      renderer.drawBoxTilted(x, y + 0.45, z, -0.13, -0.22,  0.13, 0.18 * swell, 0.45, 0.18 * swell, yaw, swing, darkCol);
      renderer.drawBoxTilted(x, y + 0.45, z,  0.13, -0.22,  0.13, 0.18 * swell, 0.45, 0.18 * swell, yaw, -swing, darkCol);
      renderer.drawBoxTilted(x, y + 0.45, z, -0.13, -0.22, -0.13, 0.18 * swell, 0.45, 0.18 * swell, yaw, -swing, darkCol);
      renderer.drawBoxTilted(x, y + 0.45, z,  0.13, -0.22, -0.13, 0.18 * swell, 0.45, 0.18 * swell, yaw, swing, darkCol);
      // Gövde & Kafa
      renderer.drawBox(x, y + 0.85, z, 0.42 * swell, 0.78 * swell, 0.28 * swell, yaw, bodyCol);
      renderer.drawBox(x, y + 1.48, z, 0.48 * swell, 0.48 * swell, 0.48 * swell, yaw, bodyCol);
      // Klasik Creeper yüzü (-Z ön yüz)
      renderer.drawBoxTilted(x, y + 1.54, z, -0.11, 0, -0.25 * swell, 0.1, 0.1, 0.03, yaw, 0, '#111111');
      renderer.drawBoxTilted(x, y + 1.54, z,  0.11, 0, -0.25 * swell, 0.1, 0.1, 0.03, yaw, 0, '#111111');
      renderer.drawBoxTilted(x, y + 1.4, z, 0, 0, -0.25 * swell, 0.14, 0.16, 0.03, yaw, 0, '#111111');
    } else if (e.type === 'zombie') {
      const skin = flash ? '#ff5555' : '#588c4e';
      const shirt = flash ? '#ff7777' : '#2a8c99';
      const pants = flash ? '#dd4444' : '#3a4b8a';
      renderer.drawBoxTilted(x, y + 0.72, z, -0.11, -0.36, 0, 0.2, 0.72, 0.2, yaw, swing, pants);
      renderer.drawBoxTilted(x, y + 0.72, z,  0.11, -0.36, 0, 0.2, 0.72, 0.2, yaw, -swing, pants);
      renderer.drawBox(x, y + 1.06, z, 0.44, 0.68, 0.24, yaw, shirt);
      // İleri uzanmış zombi kolları
      renderer.drawBoxTilted(x, y + 1.32, z, -0.31, -0.05, -0.28, 0.18, 0.18, 0.56, yaw, 0, skin);
      renderer.drawBoxTilted(x, y + 1.32, z,  0.31, -0.05, -0.28, 0.18, 0.18, 0.56, yaw, 0, skin);
      renderer.drawBox(x, y + 1.62, z, 0.44, 0.44, 0.44, yaw, skin);
      renderer.drawBoxTilted(x, y + 1.64, z, -0.1, 0, -0.23, 0.08, 0.06, 0.02, yaw, 0, '#1a2e16');
      renderer.drawBoxTilted(x, y + 1.64, z,  0.1, 0, -0.23, 0.08, 0.06, 0.02, yaw, 0, '#1a2e16');
    } else if (e.type === 'spider') {
      const col = flash ? '#ff4444' : '#261f1f';
      const legCol = flash ? '#cc3333' : '#1b1515';
      renderer.drawBox(x, y + 0.45, z, 0.62, 0.38, 0.56, yaw, col);
      renderer.drawBoxTilted(x, y + 0.46, z, 0, 0, 0.5, 0.7, 0.44, 0.56, yaw, 0, col);
      renderer.drawBoxTilted(x, y + 0.48, z, 0, 0, -0.4, 0.46, 0.36, 0.42, yaw, 0, col);
      // Kırmızı parlayan gözler
      renderer.drawBoxTilted(x, y + 0.52, z, -0.11, 0, -0.62, 0.08, 0.07, 0.03, yaw, 0, '#ff1e1e');
      renderer.drawBoxTilted(x, y + 0.52, z,  0.11, 0, -0.62, 0.08, 0.07, 0.03, yaw, 0, '#ff1e1e');
      // 8 bacak (her iki tarafta 4)
      for (let i = 0; i < 4; i++) {
        const lz = -0.26 + i * 0.18;
        const off = Math.sin(e.walkPhase * 1.4 + i) * 0.14;
        renderer.drawBoxTilted(x, y + 0.34, z, -0.52, -0.14 + off * 0.25, lz, 0.48, 0.09, 0.09, yaw, off, legCol);
        renderer.drawBoxTilted(x, y + 0.34, z,  0.52, -0.14 - off * 0.25, lz, 0.48, 0.09, 0.09, yaw, -off, legCol);
      }
    } else if (e.type === 'skeleton') {
      const bone = flash ? '#ff6666' : '#e5e2d5';
      const rib = flash ? '#dd4444' : '#b7b3a4';
      renderer.drawBoxTilted(x, y + 0.72, z, -0.1, -0.36, 0, 0.1, 0.72, 0.1, yaw, swing, bone);
      renderer.drawBoxTilted(x, y + 0.72, z,  0.1, -0.36, 0, 0.1, 0.72, 0.1, yaw, -swing, bone);
      renderer.drawBox(x, y + 1.06, z, 0.38, 0.64, 0.18, yaw, rib);
      renderer.drawBoxTilted(x, y + 1.32, z, -0.26, -0.05, -0.2, 0.09, 0.09, 0.5, yaw, 0, bone);
      renderer.drawBoxTilted(x, y + 1.32, z,  0.26, -0.05, -0.26, 0.09, 0.09, 0.5, yaw, 0, bone);
      // Yay
      renderer.drawBoxTilted(x, y + 1.32, z, 0.28, 0, -0.52, 0.06, 0.54, 0.06, yaw, 0, '#7c5328');
      renderer.drawBox(x, y + 1.62, z, 0.42, 0.42, 0.42, yaw, bone);
      renderer.drawBoxTilted(x, y + 1.62, z, -0.1, 0.02, -0.22, 0.09, 0.08, 0.02, yaw, 0, '#1f1f1f');
      renderer.drawBoxTilted(x, y + 1.62, z,  0.1, 0.02, -0.22, 0.09, 0.08, 0.02, yaw, 0, '#1f1f1f');
    } else if (e.type === 'villager') {
      const robe = flash ? '#ff7777' : '#8a5d34';
      const skin = '#c99364';
      // Bacaklar & cübbe boşluksuz
      renderer.drawBoxTilted(x, y + 0.36, z, -0.11, -0.1, 0, 0.19, 0.52, 0.22, yaw, swing * 0.45, '#5c3c22');
      renderer.drawBoxTilted(x, y + 0.36, z,  0.11, -0.1, 0, 0.19, 0.52, 0.22, yaw, -swing * 0.45, '#5c3c22');
      renderer.drawBox(x, y + 0.9, z, 0.48, 0.78, 0.34, yaw, robe);
      // Katlanmış köylü kolları
      renderer.drawBoxTilted(x, y + 1.0, z, 0, 0, -0.22, 0.52, 0.2, 0.18, yaw, 0, '#744b27');
      renderer.drawBox(x, y + 1.54, z, 0.44, 0.52, 0.44, yaw, skin);
      // Köylü burnu & gözleri
      renderer.drawBoxTilted(x, y + 1.46, z, 0, 0, -0.26, 0.12, 0.2, 0.14, yaw, 0, '#b57f52');
      renderer.drawBoxTilted(x, y + 1.58, z, -0.1, 0, -0.23, 0.07, 0.06, 0.02, yaw, 0, '#2d7a2d');
      renderer.drawBoxTilted(x, y + 1.58, z,  0.1, 0, -0.23, 0.07, 0.06, 0.02, yaw, 0, '#2d7a2d');
    } else if (e.type === 'enderman') {
      const col = flash ? '#b84dff' : '#111014';
      const eyeCol = e.angry ? '#ff3bff' : '#d966ff';
      const jawOpen = e.angry ? 0.14 : 0;
      // Uzun ince siyah bacaklar
      renderer.drawBoxTilted(x, y + 1.25, z, -0.11, -0.62, 0, 0.1, 1.25, 0.1, yaw, swing * 0.9, col);
      renderer.drawBoxTilted(x, y + 1.25, z,  0.11, -0.62, 0, 0.1, 1.25, 0.1, yaw, -swing * 0.9, col);
      // İnce gövde
      renderer.drawBox(x, y + 1.65, z, 0.4, 0.72, 0.22, yaw, col);
      // Uzun sallanan kollar
      renderer.drawBoxTilted(x, y + 1.98, z, -0.28, -0.65, 0, 0.1, 1.32, 0.1, yaw, e.angry ? -0.9 : -swing * 0.9, col);
      renderer.drawBoxTilted(x, y + 1.98, z,  0.28, -0.65, 0, 0.1, 1.32, 0.1, yaw, e.angry ? -0.9 : swing * 0.9, col);
      // Kafa & parlayan mor gözler!
      renderer.drawBox(x, y + 2.24 + jawOpen, z, 0.46, 0.44, 0.46, yaw, col);
      renderer.drawBoxTilted(x, y + 2.24 + jawOpen, z, -0.12, 0.01, -0.24, 0.12, 0.06, 0.03, yaw, 0, eyeCol);
      renderer.drawBoxTilted(x, y + 2.24 + jawOpen, z,  0.12, 0.01, -0.24, 0.12, 0.06, 0.03, yaw, 0, eyeCol);
      if (e.angry) renderer.drawBox(x, y + 2.02, z, 0.4, 0.14, 0.4, yaw, '#220b2e');
    } else if (e.type === 'sheep') {
      const wool = flash ? '#ff7777' : '#f2f2f2';
      const face = flash ? '#ff9999' : '#d8c2a6';
      // 4 bacak
      renderer.drawBoxTilted(x, y + 0.25, z, -0.18, -0.12,  0.22, 0.14, 0.42, 0.14, yaw, swing * 0.6, face);
      renderer.drawBoxTilted(x, y + 0.25, z,  0.18, -0.12,  0.22, 0.14, 0.42, 0.14, yaw, -swing * 0.6, face);
      renderer.drawBoxTilted(x, y + 0.25, z, -0.18, -0.12, -0.22, 0.14, 0.42, 0.14, yaw, -swing * 0.6, face);
      renderer.drawBoxTilted(x, y + 0.25, z,  0.18, -0.12, -0.22, 0.14, 0.42, 0.14, yaw, swing * 0.6, face);
      // Yünlü gövde
      renderer.drawBox(x, y + 0.65, z, 0.56, 0.48, 0.82, yaw, wool);
      // Kafa
      renderer.drawBoxTilted(x, y + 0.82, z, 0, 0, -0.48, 0.34, 0.32, 0.36, yaw, 0, wool);
      renderer.drawBoxTilted(x, y + 0.78, z, 0, 0, -0.62, 0.28, 0.24, 0.14, yaw, 0, face);
      renderer.drawBoxTilted(x, y + 0.82, z, -0.09, 0.02, -0.7, 0.06, 0.05, 0.02, yaw, 0, '#1f2937');
      renderer.drawBoxTilted(x, y + 0.82, z,  0.09, 0.02, -0.7, 0.06, 0.05, 0.02, yaw, 0, '#1f2937');
    } else if (e.type === 'cow') {
      const hide = flash ? '#ff7777' : '#614026';
      const spot = flash ? '#ffaaaa' : '#e5e2dc';
      renderer.drawBoxTilted(x, y + 0.3, z, -0.2, -0.15,  0.26, 0.16, 0.5, 0.16, yaw, swing * 0.55, hide);
      renderer.drawBoxTilted(x, y + 0.3, z,  0.2, -0.15,  0.26, 0.16, 0.5, 0.16, yaw, -swing * 0.55, hide);
      renderer.drawBoxTilted(x, y + 0.3, z, -0.2, -0.15, -0.26, 0.16, 0.5, 0.16, yaw, -swing * 0.55, hide);
      renderer.drawBoxTilted(x, y + 0.3, z,  0.2, -0.15, -0.26, 0.16, 0.5, 0.16, yaw, swing * 0.55, hide);
      renderer.drawBox(x, y + 0.78, z, 0.62, 0.54, 0.96, yaw, hide);
      renderer.drawBoxTilted(x, y + 0.88, z, 0.12, 0.12, 0.12, 0.42, 0.24, 0.36, yaw, 0, spot);
      // İnek kafası + boynuzlar
      renderer.drawBoxTilted(x, y + 0.96, z, 0, 0, -0.56, 0.42, 0.4, 0.34, yaw, 0, hide);
      renderer.drawBoxTilted(x, y + 1.18, z, -0.22, 0, -0.54, 0.08, 0.14, 0.08, yaw, 0, '#d1d5db');
      renderer.drawBoxTilted(x, y + 1.18, z,  0.22, 0, -0.54, 0.08, 0.14, 0.08, yaw, 0, '#d1d5db');
      renderer.drawBoxTilted(x, y + 0.98, z, -0.11, 0.02, -0.74, 0.07, 0.06, 0.02, yaw, 0, '#111827');
      renderer.drawBoxTilted(x, y + 0.98, z,  0.11, 0.02, -0.74, 0.07, 0.06, 0.02, yaw, 0, '#111827');
    } else if (e.type === 'iron_golem') {
      const iron = flash ? '#ff9999' : '#dedfe3';
      const dark = flash ? '#dd6666' : '#a9aeb7';
      const vine = '#3b8c32';
      // Kalın demir bacaklar
      renderer.drawBoxTilted(x, y + 0.65, z, -0.22, -0.32, 0, 0.28, 0.85, 0.28, yaw, swing * 0.6, dark);
      renderer.drawBoxTilted(x, y + 0.65, z,  0.22, -0.32, 0, 0.28, 0.85, 0.28, yaw, -swing * 0.6, dark);
      // Geniş demir göğüs & sarmaşık detayı
      renderer.drawBox(x, y + 1.42, z, 0.92, 0.78, 0.56, yaw, iron);
      renderer.drawBox(x, y + 0.98, z, 0.6, 0.24, 0.36, yaw, dark);
      renderer.drawBoxTilted(x, y + 1.5, z, -0.25, 0.1, -0.29, 0.16, 0.34, 0.04, yaw, 0, vine);
      renderer.drawBoxTilted(x, y + 1.38, z, 0.3, -0.05, -0.29, 0.14, 0.14, 0.04, yaw, 0, '#e03131'); // gelincik
      // Çok uzun güçlü kollar!
      const armRot = e.swingTimer > 0 ? -1.1 : swing * 0.5;
      renderer.drawBoxTilted(x, y + 1.72, z, -0.62, -0.68, 0, 0.26, 1.38, 0.28, yaw, -armRot, iron);
      renderer.drawBoxTilted(x, y + 1.72, z,  0.62, -0.68, 0, 0.26, 1.38, 0.28, yaw, armRot, iron);
      // Kafa & klasik büyük golem burnu & kırmızı gözler
      renderer.drawBox(x, y + 2.08, z, 0.46, 0.52, 0.46, yaw, iron);
      renderer.drawBoxTilted(x, y + 1.98, z, 0, 0, -0.28, 0.14, 0.26, 0.16, yaw, 0, dark);
      renderer.drawBoxTilted(x, y + 2.12, z, -0.12, 0, -0.24, 0.08, 0.06, 0.03, yaw, 0, '#d9480f');
      renderer.drawBoxTilted(x, y + 2.12, z,  0.12, 0, -0.24, 0.08, 0.06, 0.03, yaw, 0, '#d9480f');
    }
  }

  MC.MOB_DEFS = MOB_DEFS;
  MC.createEntity = createEntity;
  MC.createArrow = createArrow;
  MC.drawSteve3D = drawSteve3D;
  MC.drawEntity3D = drawEntity3D;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MOB_DEFS, createEntity, createArrow };
  }
})(typeof window !== 'undefined' ? window : globalThis);
