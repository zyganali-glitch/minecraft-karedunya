/* =====================================================================
 * MİNECRAFT — Ana Oyun Döngüsü (±1024 = 2048x2048 Streaming Dünya!)
 * Sprint, 36-slot envanter, parçacıklar, 1. şahıs el/balta animasyonu,
 * 5 dk gece döngüsü, Creeper/Zombi/Örümcek/İskelet ve Netherie Portal.
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});

  const DAY_CYCLE_SEC = 300;
  const PLAYER_RADIUS = 0.3;
  const PLAYER_HEIGHT = 1.75;
  const EYE_HEIGHT = 1.58;
  const REACH = 5.5;
  const RENDER_DIST = 4; // 9x9 = 81 aktif chunk (~144x144 blok görünüm alanı!)

  function makeEmptySlots(n) { return new Array(n).fill(null); }

  class MinecraftGame {
    constructor(canvas, uiCallbacks) {
      this.canvas = canvas;
      this.ui = uiCallbacks || {};
      this.renderer = new MC.VoxelRenderer(canvas);

      this.worldMeta = null;
      this.overworld = null;
      this.netherie = null;
      this.activeDim = 'overworld';

      this.skin = MC.storage.loadSkin() || MC.createDefaultSkin();
      this.settings = MC.storage.loadSettings();
      MC.sound.muted = this.settings.muted;

      this.player = {
        x: 0.5, y: 16, z: 11.5,
        vx: 0, vy: 0, vz: 0,
        yaw: 0, pitch: -0.05,
        onGround: false,
        flying: false,
        sprinting: false,
        hp: 20, maxHp: 20,
        food: 20, maxFood: 20,
        walkPhase: 0,
        handSwing: 0,
        hurtCd: 0,
        portalCd: 0,
        stepAcc: 0,
        lastSpaceAt: 0,
        lastWAt: 0,
        selectedSlot: 0,
        slots: makeEmptySlots(36), // Gerçek Minecraft: 0..8 Hotbar + 9..35 Çanta!
        armor: { head: null, chest: null, legs: null, feet: null },
      };

      this.dayTime = 40;
      this.dayCount = 1;
      this.entities = [];
      this.arrows = [];
      this.particles = [];
      this.target = null;
      this.breakProgress = 0;
      this.breakKey = null;

      this.mode = 'menu';
      this.thirdPerson = false;
      this.keys = new Set();
      this.mouseLeft = false;
      this.dragging = false;
      this.lastMouse = { x: 0, y: 0 };
      this.pointerLocked = false;
      this.spawnTimer = 6;
      this.hungerTimer = 0;
      this.autosaveTimer = 0;
      this.lightCache = [];
      this.lightDirty = true;
      this.lightTimer = 0;
      this.clock = 0;
      this.mp = MC.MultiplayerManager ? new MC.MultiplayerManager(this) : null;

      this.loadMenuBackdrop();
      this.bindInput();
      this.startLoop();
    }

    get world() {
      return this.activeDim === 'netherie' ? this.netherie : this.overworld;
    }

    loadMenuBackdrop() {
      this.worldMeta = null;
      this.entities = [];
      this.dayTime = 45;
      this.mode = 'menu';
    }

    createWorld(config) {
      const id = 'w_' + Date.now();
      const seed = config.seed && config.seed.trim() ? config.seed.trim() : String(Math.floor(Math.random() * 999999));
      this.worldMeta = {
        id,
        name: (config.name && config.name.trim()) || 'Yeni Dünya',
        seed,
        gameMode: config.gameMode === 'creative' ? 'creative' : 'survival',
        difficulty: config.difficulty || 'normal',
        village: config.village !== false,
        spawnAtVillage: !!config.spawnAtVillage,
        nightCycleSec: DAY_CYCLE_SEC,
        createdAt: Date.now(),
      };
      this.overworld = MC.generateOverworld(seed, { village: this.worldMeta.village });
      this.netherie = MC.generateNetherie(seed);
      this.activeDim = 'overworld';

      // Hayatta Kalma modunda her zaman köyde doğma: rastgele biyom/konum seç!
      let sp = this.overworld.spawn;
      if (this.worldMeta.gameMode === 'survival' && !this.worldMeta.spawnAtVillage) {
        const sNum = MC.hashSeed(seed + '_spawn');
        for (let attempt = 0; attempt < 24; attempt++) {
          const rx = Math.round((((sNum + attempt * 9301) % 900) - 450));
          const rz = Math.round((((sNum + attempt * 49297 + 1234) % 900) - 450));
          if (Math.hypot(rx, rz) < 90) continue; // Köyden uzakta başla
          const sy = this.overworld.findSurfaceY(rx, rz);
          const ground = this.overworld.get(rx, sy, rz);
          if (ground !== MC.B.WATER && ground !== MC.B.LAVA && ground !== MC.B.AIR) {
            sp = { x: rx + 0.5, y: sy + 1.15, z: rz + 0.5 };
            break;
          }
        }
      }
      this.renderer.rebuildInitialChunks(this.overworld, sp.x, sp.z, 3);

      this.player = {
        x: sp.x, y: sp.y, z: sp.z,
        vx: 0, vy: 0, vz: 0,
        yaw: 0, pitch: -0.05,
        onGround: false, flying: false, sprinting: false,
        hp: 20, maxHp: 20, food: 20, maxFood: 20,
        xp: 0, level: 0,
        respawnPos: null,
        walkPhase: 0, handSwing: 0, hurtCd: 0, portalCd: 0, stepAcc: 0,
        lastSpaceAt: 0, lastWAt: 0, selectedSlot: 0,
        slots: makeEmptySlots(36),
        armor: { head: null, chest: null, legs: null, feet: null },
      };

      const bi = MC.blockItemId;
      const B = MC.B;
      if (this.worldMeta.gameMode === 'creative') {
        this.player.slots[0] = { id: bi(B.GRASS), count: 64 };
        this.player.slots[1] = { id: bi(B.PLANKS), count: 64 };
        this.player.slots[2] = { id: bi(B.CRAFTING_TABLE), count: 64 };
        this.player.slots[3] = { id: bi(B.CHEST), count: 64 };
        this.player.slots[4] = { id: bi(B.BARREL), count: 64 };
        this.player.slots[5] = { id: bi(B.KITCHEN), count: 64 };
        this.player.slots[6] = { id: bi(B.COMPUTER), count: 64 };
        this.player.slots[7] = { id: bi(B.OBSIDIAN), count: 64 };
        this.player.slots[8] = { id: 'flint_and_steel', count: 1 };
        this.player.slots[9] = { id: 'netherite_axe', count: 1 };
        this.player.slots[10] = { id: 'netherite_pickaxe', count: 1 };
        this.player.slots[11] = { id: bi(B.TORCH), count: 64 };
        this.player.slots[12] = { id: bi(B.SNOW), count: 64 };
        this.player.slots[13] = { id: bi(B.ICE), count: 64 };
        this.player.slots[14] = { id: bi(B.SANDSTONE), count: 64 };
      } else {
        this.player.slots[0] = { id: bi(B.LOG), count: 4 };
        this.player.slots[1] = { id: 'wood_axe', count: 1 };
        this.player.slots[2] = { id: 'wood_pickaxe', count: 1 };
        this.player.slots[3] = { id: 'apple', count: 5 };
        this.player.slots[4] = { id: bi(B.TORCH), count: 16 };
      }

      this.dayTime = 40;
      this.dayCount = 1;
      this.arrows = [];
      this.particles = [];
      this.entities = this.overworld.villagerSpawns.map((p) => MC.createEntity('villager', p.x + 0.5, p.y, p.z + 0.5));
      if (this.worldMeta?.village) {
        this.entities.push(MC.createEntity('iron_golem', 0, this.overworld.findSurfaceY(0, 4) + 1, 4));
        this.entities.push(MC.createEntity('iron_golem', 18, this.overworld.findSurfaceY(18, -14) + 1, -14));
        this.entities.push(MC.createEntity('sheep', -8, this.overworld.findSurfaceY(-8, 16) + 1, 16));
        this.entities.push(MC.createEntity('sheep', -6, this.overworld.findSurfaceY(-6, 18) + 1, 18));
        this.entities.push(MC.createEntity('cow', 9, this.overworld.findSurfaceY(9, 16) + 1, 16));
        this.entities.push(MC.createEntity('cow', 11, this.overworld.findSurfaceY(11, 14) + 1, 14));
      }
      this.mode = 'playing';
      this.saveCurrentWorld();
      this.ui.onEnterGame?.(this);
      const spBiome = this.world.getBiomeAt(sp.x, sp.z).name;
      this.toast(this.worldMeta.gameMode === 'creative'
        ? '✨ Yaratıcı Mod hazır! E tuşuna basıp TÜM eşyaları alabilirsin!'
        : `🌍 Doğduğun yer: ${spBiome} (X:${Math.floor(sp.x)} Z:${Math.floor(sp.z)}) — 4 Odunla (E) Çalışma Masası yap!`);
      this.requestLock();
    }

    loadWorld(record) {
      if (!record) return;
      this.worldMeta = {
        id: record.id, name: record.name, seed: record.seed,
        gameMode: record.gameMode || 'survival', difficulty: record.difficulty || 'normal',
        village: record.village !== false, nightCycleSec: DAY_CYCLE_SEC, createdAt: record.createdAt || Date.now(),
      };
      this.overworld = MC.generateOverworld(record.seed, { village: this.worldMeta.village });
      this.netherie = MC.generateNetherie(record.seed);

      if (record.deltas) {
        for (const k of Object.keys(record.deltas)) {
          const [dim, coords] = k.split(':');
          const [x, y, z] = coords.split(',').map(Number);
          const w = dim === 'netherie' ? this.netherie : this.overworld;
          w.deltas.set(`${x},${y},${z}`, record.deltas[k]);
        }
      }
      if (record.containers) {
        for (const k of Object.keys(record.containers)) {
          const dim = k.split(':')[0];
          const w = dim === 'netherie' ? this.netherie : this.overworld;
          w.containers[k] = record.containers[k];
        }
      }

      this.activeDim = record.activeDim === 'netherie' ? 'netherie' : 'overworld';
      if (record.player) {
        Object.assign(this.player, record.player);
        // Eski 27-slot kayıtlarını 36-slota sorunsuz yükselt
        if (!Array.isArray(this.player.slots) || this.player.slots.length < 36) {
          const next = makeEmptySlots(36);
          (this.player.slots || []).forEach((s, i) => { if (i < 36) next[i] = s; });
          this.player.slots = next;
        }
      }
      this.renderer.rebuildInitialChunks(this.world, this.player.x, this.player.z, 3);
      this.dayTime = typeof record.dayTime === 'number' ? record.dayTime : 40;
      this.dayCount = record.dayCount || 1;
      this.arrows = [];
      this.particles = [];
      this.entities = this.activeDim === 'overworld'
        ? this.overworld.villagerSpawns.map((p) => MC.createEntity('villager', p.x + 0.5, p.y, p.z + 0.5))
        : [];
      if (this.activeDim === 'overworld' && this.worldMeta.village) {
        this.entities.push(MC.createEntity('iron_golem', 0, this.overworld.findSurfaceY(0, 4) + 1, 4));
        this.entities.push(MC.createEntity('iron_golem', 18, this.overworld.findSurfaceY(18, -14) + 1, -14));
      }
      this.mode = 'playing';
      this.ui.onEnterGame?.(this);
      this.toast(`"${record.name}" yüklendi!`);
      if (!('ontouchstart' in window) && this.mp?.role === 'offline') this.requestLock();
    }

    saveCurrentWorld() {
      if (!this.worldMeta) return;
      const deltas = Object.assign({}, this.overworld.exportDeltas(), this.netherie ? this.netherie.exportDeltas() : {});
      const containers = Object.assign({}, this.overworld.containers, this.netherie ? this.netherie.containers : {});
      MC.storage.saveWorld({
        id: this.worldMeta.id, name: this.worldMeta.name, seed: this.worldMeta.seed,
        gameMode: this.worldMeta.gameMode, difficulty: this.worldMeta.difficulty,
        village: this.worldMeta.village, createdAt: this.worldMeta.createdAt,
        activeDim: this.activeDim, dayTime: this.dayTime, dayCount: this.dayCount,
        player: this.player, deltas, containers,
      });
    }

    setBlock(x, y, z, id) {
      const w = this.world;
      if (!w.inBounds(x, y, z)) return false;
      w.set(x, y, z, id);
      this.renderer.rebuildChunkAt(w, x, z);
      this.lightDirty = true;
      if (this.mp) this.mp.sendBlockChange(this.activeDim, x, y, z, id);
      return true;
    }

    teleportTo(x, z, label) {
      const tx = Math.max(this.world.minX + 4, Math.min(this.world.maxX - 4, Math.floor(x)));
      const tz = Math.max(this.world.minZ + 4, Math.min(this.world.maxZ - 4, Math.floor(z)));
      this.renderer.rebuildInitialChunks(this.world, tx, tz, 3);
      const ty = this.world.findSurfaceY(tx, tz) + 1.2;
      this.player.x = tx + 0.5;
      this.player.y = ty;
      this.player.z = tz + 0.5;
      this.player.vx = this.player.vy = this.player.vz = 0;
      const biome = this.world.getBiomeAt(tx, tz).name;
      this.toast(`🚀 ${label || 'Işınlandı'} (${tx}, ${Math.floor(ty)}, ${tz}) — ${biome}`);
    }

    spawnParticles(x, y, z, colorHex, count) {
      for (let i = 0; i < (count || 8); i++) {
        this.particles.push({
          x: x + 0.5 + (Math.random() - 0.5) * 0.5,
          y: y + 0.5 + (Math.random() - 0.5) * 0.5,
          z: z + 0.5 + (Math.random() - 0.5) * 0.5,
          vx: (Math.random() - 0.5) * 4.5,
          vy: 2 + Math.random() * 3.5,
          vz: (Math.random() - 0.5) * 4.5,
          size: 0.08 + Math.random() * 0.09,
          color: colorHex || '#b48a54',
          life: 0.4 + Math.random() * 0.35,
        });
      }
      if (this.particles.length > 90) this.particles.splice(0, this.particles.length - 90);
    }

    addXp(amount) {
      if (!amount || this.worldMeta?.gameMode === 'creative') return;
      this.player.xp = (this.player.xp || 0) + amount;
      const need = 10 + (this.player.level || 0) * 5;
      if (this.player.xp >= need) {
        this.player.xp -= need;
        this.player.level = (this.player.level || 0) + 1;
        MC.sound.craft();
        this.toast(`⭐ Seviye ${this.player.level} oldun!`);
      }
    }

    getArmorValue() {
      let total = 0;
      for (const k of ['head', 'chest', 'legs', 'feet']) {
        const slot = this.player.armor[k];
        if (slot) total += MC.getDef(slot.id)?.armor || 0;
      }
      return total;
    }

    getHeldItem() { return this.player.slots[this.player.selectedSlot] || null; }
    toast(msg) { this.ui.onToast?.(msg); }

    isNight() {
      if (this.activeDim === 'netherie') return false;
      return this.dayTime >= 175 && this.dayTime < 285;
    }

    getClockInfo() {
      const t = ((this.dayTime % DAY_CYCLE_SEC) + DAY_CYCLE_SEC) % DAY_CYCLE_SEC;
      const night = t >= 175 && t < 285;
      let remain = 0, phase = 'Gündüz';
      if (this.activeDim === 'netherie') { phase = 'Netherie'; }
      else if (night) { phase = 'GECE'; remain = Math.max(0, Math.ceil(285 - t)); }
      else if (t >= 150 && t < 175) { phase = 'Gün Batımı'; remain = Math.max(0, Math.ceil(175 - t)); }
      else if (t >= 285) { phase = 'Gün Doğumu'; remain = Math.max(0, Math.ceil(DAY_CYCLE_SEC - t)); }
      else { phase = 'Gündüz'; remain = Math.max(0, Math.ceil(175 - t)); }
      return {
        phase, night, remain,
        countdown: `${Math.floor(remain / 60)}:${String(remain % 60).padStart(2, '0')}`,
        dayCount: this.dayCount,
      };
    }

    setTimePreset(which) {
      if (which === 'day') this.dayTime = 45;
      else if (which === 'night') this.dayTime = 185;
      this.toast(which === 'night' ? 'Gece oldu! Creeper, Zombi, Örümcek ve İskelet çıkıyor!' : 'Sabah oldu!');
    }

    requestLock() {
      try {
        if (this.canvas.requestPointerLock && document.pointerLockElement !== this.canvas) {
          const p = this.canvas.requestPointerLock();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch {}
    }

    releaseLock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch {} }
    setMode(m) {
      this.mode = m;
      if (m !== 'playing') { this.mouseLeft = false; this.keys.clear(); this.releaseLock(); }
    }

    bindInput() {
      window.addEventListener('keydown', (e) => {
        if (this.mode !== 'playing') {
          if (e.code === 'Escape' && (this.mode === 'modal' || this.mode === 'paused')) this.ui.onCloseModal?.();
          return;
        }
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;

        if (e.code === 'KeyW' && !this.keys.has('KeyW')) {
          const now = performance.now();
          if (now - this.player.lastWAt < 280) this.player.sprinting = true;
          this.player.lastWAt = now;
        }
        if (e.code === 'Space') {
          e.preventDefault();
          if (this.worldMeta?.gameMode === 'creative') {
            const now = performance.now();
            if (now - this.player.lastSpaceAt < 280) {
              this.player.flying = !this.player.flying;
              this.toast(this.player.flying ? 'Uçuş Modu AÇIK (Space ↑, Shift ↓)' : 'Uçuş Modu KAPALI');
            }
            this.player.lastSpaceAt = now;
          }
        }
        this.keys.add(e.code);

        if (e.code.startsWith('Digit')) {
          const n = parseInt(e.code.slice(5), 10);
          if (n >= 1 && n <= 9) { this.player.selectedSlot = n - 1; this.ui.onHudUpdate?.(this); }
        }
        if (e.code === 'KeyE') { e.preventDefault(); this.ui.onOpenInventory?.(this); }
        else if (e.code === 'KeyT') this.ui.onOpenSkin?.(this);
        else if (e.code === 'KeyQ') {
          const cur = this.player.slots[this.player.selectedSlot];
          if (cur) {
            cur.count--;
            if (cur.count <= 0) this.player.slots[this.player.selectedSlot] = null;
            this.player.handSwing = 1;
            MC.sound.placeBlock();
            this.ui.onHudUpdate?.(this);
          }
        }
        else if (e.code === 'F5') {
          e.preventDefault();
          this.thirdPerson = !this.thirdPerson;
          this.toast(this.thirdPerson ? '3. Şahıs Kamera (Steve görünümü)' : '1. Şahıs Kamera');
        }
        else if (e.code === 'Escape') this.ui.onPause?.(this);
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
        if (e.code === 'KeyW') this.player.sprinting = false;
      });
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      this.canvas.addEventListener('mousedown', (e) => {
        if (this.mode !== 'playing') return;
        MC.sound.ensure();
        if (!this.pointerLocked) this.requestLock();
        if (e.button === 0) {
          this.mouseLeft = true;
          this.dragging = true;
          this.player.handSwing = 1;
          this.lastMouse = { x: e.clientX, y: e.clientY };
          if (!this.tryAttackMob() && this.worldMeta?.gameMode === 'creative' && this.target) {
            this.breakTargetBlock();
          }
        } else if (e.button === 2) {
          this.handleRightClick();
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) { this.mouseLeft = false; this.dragging = false; this.breakProgress = 0; }
      });

      window.addEventListener('mousemove', (e) => {
        if (this.mode !== 'playing') return;
        const sens = 0.0024 * (this.settings.sensitivity || 1);
        if (this.pointerLocked) {
          this.player.yaw -= e.movementX * sens;
          this.player.pitch = Math.max(-1.45, Math.min(1.45, this.player.pitch - e.movementY * sens));
        } else if (this.dragging) {
          const dx = e.clientX - this.lastMouse.x, dy = e.clientY - this.lastMouse.y;
          this.lastMouse = { x: e.clientX, y: e.clientY };
          this.player.yaw -= dx * sens * 1.6;
          this.player.pitch = Math.max(-1.45, Math.min(1.45, this.player.pitch - dy * sens * 1.6));
        }
      });

      this.canvas.addEventListener('wheel', (e) => {
        if (this.mode !== 'playing') return;
        this.player.selectedSlot = (this.player.selectedSlot + (e.deltaY > 0 ? 1 : -1) + 9) % 9;
        this.ui.onHudUpdate?.(this);
      }, { passive: true });

      document.addEventListener('pointerlockchange', () => {
        this.pointerLocked = document.pointerLockElement === this.canvas;
      });

      // Tablet / Mobil Dokunmatik Kamera (1 parmakla sürükleyip 360° bak!)
      let lookTouchId = null;
      let lastTouch = { x: 0, y: 0 };
      this.canvas.addEventListener('touchstart', (e) => {
        if (this.mode !== 'playing') return;
        MC.sound.ensure();
        if (lookTouchId === null && e.changedTouches.length) {
          const t = e.changedTouches[0];
          lookTouchId = t.identifier;
          lastTouch = { x: t.clientX, y: t.clientY };
        }
      }, { passive: true });
      this.canvas.addEventListener('touchmove', (e) => {
        if (this.mode !== 'playing' || lookTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === lookTouchId) {
            e.preventDefault();
            const dx = t.clientX - lastTouch.x;
            const dy = t.clientY - lastTouch.y;
            lastTouch = { x: t.clientX, y: t.clientY };
            const sens = 0.0055 * (this.settings.sensitivity || 1);
            this.player.yaw -= dx * sens;
            this.player.pitch = Math.max(-1.45, Math.min(1.45, this.player.pitch - dy * sens));
          }
        }
      }, { passive: false });
      const endLook = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === lookTouchId) lookTouchId = null;
        }
      };
      this.canvas.addEventListener('touchend', endLook, { passive: true });
      this.canvas.addEventListener('touchcancel', endLook, { passive: true });
    }

    getForwardVec() {
      const cy = Math.cos(this.player.yaw), sy = Math.sin(this.player.yaw);
      const cp = Math.cos(this.player.pitch), sp = Math.sin(this.player.pitch);
      return [-sy * cp, sp, -cy * cp];
    }

    hasLineOfSight(x1, y1, z1, x2, y2, z2) {
      const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
      const dist = Math.hypot(dx, dy, dz);
      const steps = Math.max(2, Math.ceil(dist / 0.4));
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (MC.isSolid(this.world.get(Math.floor(x1 + dx * t), Math.floor(y1 + dy * t), Math.floor(z1 + dz * t)))) {
          return false;
        }
      }
      return true;
    }

    raycastBlock() {
      const ox = this.player.x, oy = this.player.y + EYE_HEIGHT, oz = this.player.z;
      const [dx, dy, dz] = this.getForwardVec();
      let lastAir = null;
      for (let d = 0.2; d <= REACH; d += 0.05) {
        const bx = Math.floor(ox + dx * d), by = Math.floor(oy + dy * d), bz = Math.floor(oz + dz * d);
        const id = this.world.get(bx, by, bz);
        if (id !== MC.B.AIR && id !== MC.B.WATER && id !== MC.B.LAVA && id !== MC.B.PORTAL) {
          return { x: bx, y: by, z: bz, id, place: lastAir };
        }
        lastAir = { x: bx, y: by, z: bz };
      }
      return null;
    }

    tryAttackMob() {
      const [fx, fy, fz] = this.getForwardVec();
      const ex = this.player.x, ey = this.player.y + EYE_HEIGHT, ez = this.player.z;
      const held = this.getHeldItem();
      const dmg = (held && MC.getDef(held.id)?.damage) || 2;
      let best = null, bestDist = 3.8;
      for (const e of this.entities) {
        if (e.dead) continue;
        const dx = e.x - ex, dy = (e.y + 0.9) - ey, dz = e.z - ez;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > bestDist) continue;
        if ((dx * fx + dy * fy + dz * fz) / Math.max(0.01, dist) > 0.82) { best = e; bestDist = dist; }
      }
      if (!best) return false;
      best.hp -= dmg;
      best.hitFlash = 0.22;
      best.vx += fx * 4.2; best.vz += fz * 4.2; best.vy = 2.6;
      this.spawnParticles(best.x - 0.5, best.y + 0.6, best.z - 0.5, '#ef4444', 6);
      MC.sound.hitMob();
      if (best.hp <= 0) {
        best.dead = true;
        const def = MC.MOB_DEFS[best.type];
        if (best.type === 'iron_golem') {
          // Demir Golem ölünce: 8 Demir Külçesi + 1 Gül (Gelincik)!
          MC.addItem(this.player.slots, 'iron_ingot', 8, 64);
          MC.addItem(this.player.slots, MC.blockItemId(MC.B.FLOWER_RED), 1, 64);
          this.toast('🤖 Demir Golem yenildi! +8 Demir Külçesi ve +1 Gül!');
        } else if (def && def.drop) {
          MC.addItem(this.player.slots, def.drop, 1, 64);
          this.toast(`${def.name} yenildi! +1 ${MC.getName(def.drop)}`);
        } else {
          this.toast(`${def.name} yenildi!`);
        }
        if (best.type === 'zombie' && Math.random() < 0.35) MC.addItem(this.player.slots, 'raw_beef', 1, 64);
        this.addXp(def?.hostile ? 5 : 2);
        this.ui.onHudUpdate?.(this);
      } else if (best.type === 'iron_golem') {
        best.angryPlayer = true;
      } else if (best.type === 'villager') {
        // Köylüye vurunca yakındaki Demir Golem Steve'e kızar!
        for (const g of this.entities) {
          if (!g.dead && g.type === 'iron_golem' && Math.hypot(g.x - best.x, g.z - best.z) < 24) {
            g.angryPlayer = true;
          }
        }
      }
      return true;
    }

    breakTargetBlock() {
      const t = this.target;
      if (!t) return;
      const def = MC.BLOCK_DEFS[t.id];
      if (!def || def.hardness >= 999) return;
      this.spawnParticles(t.x, t.y, t.z, def.color || '#8b5e34', 10);
      if (this.worldMeta?.gameMode !== 'creative') {
        if (def.drop) {
          const itemKey = typeof def.drop === 'number' ? MC.blockItemId(def.drop) : def.drop;
          MC.addItem(this.player.slots, itemKey, 1, 64);
          if (String(t.id).match(/^(22|25|26|27|28)$/)) this.addXp(3);
          this.ui.onHudUpdate?.(this);
        }
        if ((t.id === MC.B.LEAVES || t.id === MC.B.SPRUCE_LEAVES) && Math.random() < 0.25) {
          MC.addItem(this.player.slots, 'apple', 1, 64);
          this.toast('Ağaçtan +1 Elma düştü!');
        }
      }
      this.setBlock(t.x, t.y, t.z, MC.B.AIR);
      this.breakProgress = 0;
      this.player.handSwing = 1;
      MC.sound.breakBlock();
    }

    handleRightClick() {
      const held = this.getHeldItem();
      const heldDef = held ? MC.getDef(held.id) : null;
      const bDef = this.target ? MC.BLOCK_DEFS[this.target.id] : null;

      // Ender İncisi fırlatıp ışınlanma!
      if (heldDef && heldDef.isPearl) {
        const [fx, fy, fz] = this.getForwardVec();
        const tx = Math.max(this.world.minX + 3, Math.min(this.world.maxX - 3, Math.floor(this.player.x + fx * 12)));
        const tz = Math.max(this.world.minZ + 3, Math.min(this.world.maxZ - 3, Math.floor(this.player.z + fz * 12)));
        const ty = this.world.findSurfaceY(tx, tz) + 1.15;
        this.spawnParticles(this.player.x - 0.5, this.player.y + 0.8, this.player.z - 0.5, '#c04dff', 12);
        this.player.x = tx + 0.5; this.player.y = ty; this.player.z = tz + 0.5;
        this.spawnParticles(tx, ty + 0.5, tz, '#14b8a6', 12);
        if (this.worldMeta?.gameMode !== 'creative') {
          held.count--;
          if (held.count <= 0) this.player.slots[this.player.selectedSlot] = null;
        }
        MC.sound.portal();
        this.toast('🔮 Ender İncisi ile ışınlandın!');
        this.ui.onHudUpdate?.(this);
        return;
      }

      if (heldDef && heldDef.food && !bDef?.interact) {
        if (this.worldMeta?.gameMode !== 'creative' && (this.player.hp < this.player.maxHp || this.player.food < this.player.maxFood)) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + (heldDef.heal || 3));
          this.player.food = Math.min(this.player.maxFood, this.player.food + heldDef.food);
          held.count--;
          if (held.count <= 0) this.player.slots[this.player.selectedSlot] = null;
          MC.sound.eat();
          this.toast(`${heldDef.name} yendi! (+${heldDef.heal} ♥)`);
          this.ui.onHudUpdate?.(this);
          return;
        }
      }

      if (!this.target) return;
      if (heldDef && heldDef.isLighter && this.target.id === MC.B.OBSIDIAN) {
        const res = MC.tryActivatePortalNear(this.world, this.target.x, this.target.y, this.target.z);
        if (res) {
          this.renderer.rebuildChunkAt(this.world, res.ox, res.oz);
          this.renderer.rebuildChunkAt(this.world, res.ox + 3, res.oz + 3);
          MC.sound.portal();
          this.toast('✨ Netherie Portalı açıldı! Mor enerjinin içine yürü!');
          return;
        }
        this.toast('En az 4×5 dikdörtgen Obsidyen çerçeve kurmalısın!');
        return;
      }

      if (bDef && bDef.interact) {
        if (bDef.interact === 'door') {
          this.toggleDoorAt(this.target.x, this.target.y, this.target.z);
        } else if (bDef.interact === 'bed') {
          this.useBedAt(this.target.x, this.target.y, this.target.z);
        } else if (bDef.interact === 'crafting') this.ui.onOpenCrafting?.(this);
        else if (bDef.interact === 'chest' || bDef.interact === 'barrel') {
          MC.sound.openBox();
          this.ui.onOpenContainer?.(this, bDef.interact, this.target.x, this.target.y, this.target.z);
        } else if (bDef.interact === 'kitchen') { MC.sound.openBox(); this.ui.onOpenKitchen?.(this); }
        else if (bDef.interact === 'computer') { MC.sound.beep(); this.ui.onOpenComputer?.(this); }
        return;
      }

      // Oyuncu blok koyarken kapı ise 2 blok yüksekliğinde yerleştir!
      if (heldDef && heldDef.isBlock && this.target.place) {
        const p = this.target.place;
        const overlaps =
          MC.isSolid(heldDef.blockId) &&
          p.x + 1 > this.player.x - PLAYER_RADIUS && p.x < this.player.x + PLAYER_RADIUS &&
          p.z + 1 > this.player.z - PLAYER_RADIUS && p.z < this.player.z + PLAYER_RADIUS &&
          p.y + 1 > this.player.y && p.y < this.player.y + PLAYER_HEIGHT;
        if (overlaps) return;
        this.setBlock(p.x, p.y, p.z, heldDef.blockId);
        if (heldDef.blockId === MC.B.DOOR_BLOCK && this.world.get(p.x, p.y + 1, p.z) === MC.B.AIR) {
          this.setBlock(p.x, p.y + 1, p.z, MC.B.DOOR_BLOCK);
        }
        this.player.handSwing = 1;
        if (this.worldMeta?.gameMode !== 'creative') {
          held.count--;
          if (held.count <= 0) this.player.slots[this.player.selectedSlot] = null;
        }
        MC.sound.placeBlock();
        this.ui.onHudUpdate?.(this);
      }
    }

    toggleDoorAt(x, y, z) {
      const cur = this.world.get(x, y, z);
      const next = cur === MC.B.DOOR_BLOCK ? MC.B.DOOR_OPEN : MC.B.DOOR_BLOCK;
      this.setBlock(x, y, z, next);
      const up = this.world.get(x, y + 1, z);
      if (up === MC.B.DOOR_BLOCK || up === MC.B.DOOR_OPEN) this.setBlock(x, y + 1, z, next);
      const down = this.world.get(x, y - 1, z);
      if (down === MC.B.DOOR_BLOCK || down === MC.B.DOOR_OPEN) this.setBlock(x, y - 1, z, next);
      MC.sound.openBox();
      this.toast(next === MC.B.DOOR_OPEN ? '🚪 Kapı açıldı' : '🚪 Kapı kapandı');
    }

    useBedAt(x, y, z) {
      this.player.respawnPos = { x: x + 0.5, y: y + 0.7, z: z + 0.5 };
      const t = ((this.dayTime % DAY_CYCLE_SEC) + DAY_CYCLE_SEC) % DAY_CYCLE_SEC;
      const canSleep = this.activeDim === 'overworld' && (t >= 150 && t < 290);
      if (!canSleep) {
        this.toast('🛏 Doğma noktan kaydedildi! Gece olunca uyuyabilirsin.');
        return;
      }
      const fade = document.getElementById('sleep-fade');
      if (fade) fade.classList.remove('hidden');
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 8);
      setTimeout(() => {
        this.dayTime = 40;
        this.dayCount++;
        if (fade) fade.classList.add('hidden');
        this.toast(`☀️ Günaydın Steve! Gün ${this.dayCount} başladı (canavarlar güneşten yandı!).`);
        this.ui.onHudUpdate?.(this);
        this.saveCurrentWorld();
      }, 1100);
    }

    switchDimension(targetDim) {
      this.activeDim = targetDim;
      if (!this.netherie) this.netherie = MC.generateNetherie(this.worldMeta?.seed || '123');
      const sp = this.world.spawn;
      this.player.x = sp.x; this.player.y = sp.y; this.player.z = sp.z;
      this.player.vx = this.player.vy = this.player.vz = 0;
      this.player.portalCd = 3.0;
      this.arrows = []; this.particles = [];
      this.entities = targetDim === 'overworld'
        ? this.overworld.villagerSpawns.map((p) => MC.createEntity('villager', p.x + 0.5, p.y, p.z + 0.5))
        : [];
      this.renderer.rebuildInitialChunks(this.world, sp.x, sp.z, 3);
      MC.sound.portal();
      this.toast(targetDim === 'netherie' ? '🔥 Netherie boyutuna geldin!' : '🌿 Ana dünyaya (Köy) döndün!');
      this.ui.onHudUpdate?.(this);
    }

    damagePlayer(amount, reason) {
      if (this.worldMeta?.gameMode === 'creative' || this.worldMeta?.difficulty === 'peaceful' || this.player.hurtCd > 0) return;
      const reduced = Math.max(1, Math.round(amount * (1 - Math.min(0.75, this.getArmorValue() * 0.038))));
      this.player.hp = Math.max(0, this.player.hp - reduced);
      this.player.hurtCd = 0.65;
      MC.sound.hurt();
      if (reason) this.toast(reason + ` (-${reduced} ♥)`);
      if (this.player.hp <= 0) { this.setMode('dead'); this.ui.onDeath?.(this); }
      this.ui.onHudUpdate?.(this);
    }

    respawn() {
      const sp = this.player.respawnPos || this.overworld.spawn;
      this.activeDim = 'overworld';
      this.renderer.rebuildInitialChunks(this.overworld, sp.x, sp.z, 3);
      this.player.x = sp.x; this.player.y = sp.y; this.player.z = sp.z;
      this.player.vx = this.player.vy = this.player.vz = 0;
      this.player.hp = this.player.maxHp; this.player.food = this.player.maxFood;
      this.player.hurtCd = 1.5;
      this.mode = 'playing';
      this.ui.onCloseModal?.();
      this.toast('Steve köyde yeniden doğdu!');
      this.requestLock();
    }

    collidesAt(x, y, z, r, h) {
      const minX = Math.floor(x - r), maxX = Math.floor(x + r);
      const minY = Math.floor(y), maxY = Math.floor(y + h - 0.01);
      const minZ = Math.floor(z - r), maxZ = Math.floor(z + r);
      for (let by = minY; by <= maxY; by++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          for (let bx = minX; bx <= maxX; bx++) {
            if (MC.isSolid(this.world.get(bx, by, bz))) return true;
          }
        }
      }
      return false;
    }

    updatePlayer(dt) {
      const p = this.player;
      p.hurtCd = Math.max(0, p.hurtCd - dt);
      p.portalCd = Math.max(0, p.portalCd - dt);
      p.handSwing = Math.max(0, p.handSwing - dt * 4.5);

      const moveF = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
      const moveR = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
      const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
      let wx = (-sy * moveF + cy * moveR), wz = (-cy * moveF - sy * moveR);
      const len = Math.hypot(wx, wz);
      if (len > 0) { wx /= len; wz /= len; }

      const isSprint = (this.keys.has('ControlLeft') || p.sprinting) && moveF > 0;
      const speed = p.flying ? (isSprint ? 18 : 11.5) : (isSprint ? 8.2 : this.keys.has('ShiftLeft') ? 3.2 : 5.4);
      p.vx = wx * speed; p.vz = wz * speed;

      if (p.flying) {
        p.vy = ((this.keys.has('Space') ? 1 : 0) - (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1 : 0)) * 8.0;
        p.onGround = false;
      } else {
        const feetBlock = this.world.get(Math.floor(p.x), Math.floor(p.y + 0.1), Math.floor(p.z));
        const inWater = feetBlock === MC.B.WATER;
        p.vy -= (inWater ? 8 : 24) * dt;
        if (this.keys.has('Space')) {
          if (p.onGround) { p.vy = 8.4; p.onGround = false; MC.sound.jump(); }
          else if (inWater) p.vy = 4.2;
        }
      }

      // Eksen bazlı AABB çarpışma + tırmanma derdi olmadan yumuşak 1 blok otomatik adım çıkma!
      const w = this.world;
      const nx = Math.max(w.minX + 2, Math.min(w.maxX - 2, p.x + p.vx * dt));
      if (!this.collidesAt(nx, p.y, p.z, PLAYER_RADIUS, PLAYER_HEIGHT)) {
        p.x = nx;
      } else if (p.onGround && !this.collidesAt(nx, p.y + 1.05, p.z, PLAYER_RADIUS, PLAYER_HEIGHT)) {
        p.x = nx; p.y += 1.02;
      }
      const nz = Math.max(w.minZ + 2, Math.min(w.maxZ - 2, p.z + p.vz * dt));
      if (!this.collidesAt(p.x, p.y, nz, PLAYER_RADIUS, PLAYER_HEIGHT)) {
        p.z = nz;
      } else if (p.onGround && !this.collidesAt(p.x, p.y + 1.05, nz, PLAYER_RADIUS, PLAYER_HEIGHT)) {
        p.z = nz; p.y += 1.02;
      }

      const ny = p.y + p.vy * dt;
      if (!this.collidesAt(p.x, ny, p.z, PLAYER_RADIUS, PLAYER_HEIGHT)) { p.y = ny; p.onGround = false; }
      else { if (p.vy < 0) p.onGround = true; p.vy = 0; }

      if (len > 0 && p.onGround) {
        p.walkPhase += dt * (isSprint ? 13 : 9.5);
        p.stepAcc += dt;
        if (p.stepAcc > (isSprint ? 0.26 : 0.36)) { MC.sound.step(); p.stepAcc = 0; }
      } else {
        p.walkPhase *= 0.85;
      }

      const bodyBlock = w.get(Math.floor(p.x), Math.floor(p.y + 0.8), Math.floor(p.z));
      if (bodyBlock === MC.B.PORTAL && p.portalCd <= 0) {
        this.switchDimension(this.activeDim === 'overworld' ? 'netherie' : 'overworld');
        return;
      }
      if (w.get(Math.floor(p.x), Math.floor(p.y + 0.15), Math.floor(p.z)) === MC.B.LAVA) this.damagePlayer(4, 'Lav!');

      if (this.worldMeta?.gameMode === 'survival' && this.worldMeta?.difficulty !== 'peaceful') {
        this.hungerTimer += dt;
        if (this.hungerTimer > 28) {
          this.hungerTimer = 0;
          if (p.food > 0) p.food--;
          else this.damagePlayer(1, 'Açlık!');
          this.ui.onHudUpdate?.(this);
        }
      }

      this.target = this.raycastBlock();
      if (this.mouseLeft && this.target && this.worldMeta?.gameMode !== 'creative') {
        const key = `${this.target.x},${this.target.y},${this.target.z}`;
        if (key !== this.breakKey) { this.breakKey = key; this.breakProgress = 0; }
        const bDef = MC.BLOCK_DEFS[this.target.id];
        if (bDef && bDef.hardness < 999) {
          const held = this.getHeldItem();
          const hDef = held ? MC.getDef(held.id) : null;
          const mult = hDef && hDef.tool && bDef.tool === hDef.tool ? hDef.speed || 2.5 : 1;
          this.breakProgress += (dt * mult) / bDef.hardness;
          if (p.handSwing <= 0.1) p.handSwing = 1;
          if (this.breakProgress >= 1) this.breakTargetBlock();
        }
      }
    }

    updateMobs(dt) {
      const p = this.player;
      const night = this.isNight();
      const peaceful = this.worldMeta?.difficulty === 'peaceful';

      if (!peaceful) {
        this.spawnTimer -= dt;
        const hostileCount = this.entities.filter((e) => !e.dead && MC.MOB_DEFS[e.type]?.hostile).length;
        const maxHostile = night || this.activeDim === 'netherie' ? 10 : 0;
        if (this.spawnTimer <= 0 && hostileCount < maxHostile) {
          this.spawnTimer = 6.5;
          const ang = Math.random() * Math.PI * 2;
          const dist = 12 + Math.random() * 11;
          const sx = Math.floor(p.x + Math.cos(ang) * dist);
          const sz = Math.floor(p.z + Math.sin(ang) * dist);
          const sy = this.world.findSurfaceY(sx, sz) + 1;
          const g = this.world.get(sx, sy - 1, sz);
          if (g !== MC.B.WATER && g !== MC.B.LAVA) {
            const types = ['creeper', 'zombie', 'spider', 'skeleton', 'enderman'];
            this.entities.push(MC.createEntity(types[Math.floor(Math.random() * types.length)], sx + 0.5, sy, sz + 0.5));
          }
        }
      }

      for (const e of this.entities) {
        if (e.dead) continue;
        const def = MC.MOB_DEFS[e.type];
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.attackCd = Math.max(0, e.attackCd - dt);
        e.swingTimer = Math.max(0, (e.swingTimer || 0) - dt);
        if (def.guardian) {
          let targetMob = null, bestD = 18;
          for (const m of this.entities) {
            if (m.dead || !MC.MOB_DEFS[m.type]?.hostile) continue;
            const d = Math.hypot(m.x - e.x, m.z - e.z);
            if (d < bestD) { bestD = d; targetMob = m; }
          }
          if (targetMob) {
            const mx = targetMob.x - e.x, mz = targetMob.z - e.z;
            e.yaw = Math.atan2(-mx, -mz);
            e.vx = (mx / Math.max(0.1, bestD)) * def.speed;
            e.vz = (mz / Math.max(0.1, bestD)) * def.speed;
            if (bestD < 2.1 && e.attackCd <= 0) {
              e.attackCd = 1.1; e.swingTimer = 0.35;
              targetMob.hp -= def.damage; targetMob.hitFlash = 0.25;
              targetMob.vy = 6.5; targetMob.vx += (mx / Math.max(0.1, bestD)) * 5; targetMob.vz += (mz / Math.max(0.1, bestD)) * 5;
              MC.sound.hitMob();
              this.spawnParticles(targetMob.x - 0.5, targetMob.y + 1, targetMob.z - 0.5, '#e5e7eb', 5);
              if (targetMob.hp <= 0) targetMob.dead = true;
            }
          } else {
            e.wanderTimer -= dt;
            if (e.wanderTimer <= 0) { e.wanderTimer = 3 + Math.random() * 4; e.wanderYaw = Math.random() * Math.PI * 2; }
            e.yaw = e.wanderYaw;
            e.vx = -Math.sin(e.wanderYaw) * def.speed * 0.4;
            e.vz = -Math.cos(e.wanderYaw) * def.speed * 0.4;
          }
        }
        // Sabah olunca TÜM gece canavarları güneş ışığında hızla yanıp ölür!
        if (def.burnDay && !night && this.activeDim === 'overworld') {
          e.hp -= dt * 11; e.hitFlash = 0.14;
          if (Math.random() < dt * 8) this.spawnParticles(e.x - 0.5, e.y + 0.8, e.z - 0.5, '#ff7b1c', 2);
          if (e.hp <= 0) {
            e.dead = true;
            this.spawnParticles(e.x - 0.5, e.y + 0.8, e.z - 0.5, '#d1d5db', 6);
            continue;
          }
        }
        const dx = p.x - e.x, dz = p.z - e.z;
        const dist = Math.hypot(dx, dz);
        if (def.guardian) {
          if (e.angryPlayer && !peaceful && dist < 18 && this.mode === 'playing') {
            e.yaw = Math.atan2(-dx, -dz);
            e.vx = (dx / Math.max(0.1, dist)) * def.speed;
            e.vz = (dz / Math.max(0.1, dist)) * def.speed;
            if (dist < 2.0 && e.attackCd <= 0) {
              e.attackCd = 1.25; e.swingTimer = 0.35;
              this.damagePlayer(6, '🤖 Demir Golem karşılık verdi!');
            }
          }
        } else if (def.hostile && !peaceful && dist < 24 && this.mode === 'playing') {
          e.yaw = Math.atan2(-dx, -dz);
          if (e.type === 'enderman') {
            // Göz teması veya hasar Enderman'i kızdırır!
            const [fx, fy, fz] = this.getForwardVec();
            const toEx = e.x - p.x, toEy = (e.y + 2.2) - (p.y + EYE_HEIGHT), toEz = e.z - p.z;
            const d3 = Math.max(0.1, Math.hypot(toEx, toEy, toEz));
            const staring = (toEx * fx + toEy * fy + toEz * fz) / d3 > 0.92 && dist < 18;
            if (staring || e.hitFlash > 0) e.angry = true;
            if (e.angry) {
              // Arada mor parçacıklarla Steve'in yanına ışınlanır!
              if (dist > 6 && Math.random() < dt * 0.85) {
                this.spawnParticles(e.x - 0.5, e.y + 1.0, e.z - 0.5, '#c04dff', 10);
                const tang = Math.random() * Math.PI * 2;
                const tx = p.x + Math.cos(tang) * 3.2;
                const tz = p.z + Math.sin(tang) * 3.2;
                e.x = tx; e.z = tz; e.y = this.world.findSurfaceY(tx, tz) + 1;
                this.spawnParticles(e.x - 0.5, e.y + 1.0, e.z - 0.5, '#c04dff', 10);
                MC.sound.portal();
              }
              e.vx = (dx / Math.max(0.1, dist)) * def.speed;
              e.vz = (dz / Math.max(0.1, dist)) * def.speed;
              if (dist < 1.6 && Math.abs(p.y - e.y) < 2.2 && e.attackCd <= 0) {
                e.attackCd = 1.25; this.damagePlayer(def.damage, 'Enderman saldırdı!');
              }
            } else {
              e.vx *= 0.85; e.vz *= 0.85;
              if (Math.random() < dt * 2.5) this.spawnParticles(e.x - 0.5, e.y + 1.2, e.z - 0.5, '#d966ff', 1);
            }
          } else if (e.type === 'creeper') {
            // Creeper SADECE Hayatta Kalma modunda VE bizi gerçekten GÖRÜNCE patlar!
            const canExplode = this.worldMeta?.gameMode === 'survival';
            const seesPlayer = canExplode && this.hasLineOfSight(e.x, e.y + 1.4, e.z, p.x, p.y + EYE_HEIGHT - 0.2, p.z);
            if (seesPlayer && dist < 2.8) {
              if (!e.hissed) { e.hissed = true; MC.sound.hiss(); }
              e.fuse += dt; e.vx = 0; e.vz = 0;
              if (e.fuse >= 1.45) { this.triggerCreeperExplosion(e); continue; }
            } else {
              e.fuse = Math.max(0, e.fuse - dt * 1.2);
              if (e.fuse <= 0) e.hissed = false;
              if (seesPlayer) {
                e.vx = (dx / Math.max(0.1, dist)) * def.speed;
                e.vz = (dz / Math.max(0.1, dist)) * def.speed;
              } else {
                e.vx *= 0.85; e.vz *= 0.85;
              }
            }
          } else if (def.ranged) {
            if (dist > 8.5) { e.vx = (dx / dist) * def.speed; e.vz = (dz / dist) * def.speed; }
            else {
              e.vx *= 0.8; e.vz *= 0.8;
              if (e.attackCd <= 0 && dist < 16) {
                e.attackCd = 2.2;
                const d = Math.max(0.1, Math.hypot(dx, p.y - e.y, dz));
                this.arrows.push(MC.createArrow(e.x, e.y + 1.35, e.z, (dx / d) * 11, ((p.y + 1 - (e.y + 1.35)) / d) * 11 + 1.1, (dz / d) * 11, true));
                MC.sound.shoot();
              }
            }
          } else {
            e.vx = (dx / Math.max(0.1, dist)) * def.speed; e.vz = (dz / Math.max(0.1, dist)) * def.speed;
            if (e.type === 'spider' && dist < 4.5 && Math.random() < dt * 1.5 && e.vy === 0) e.vy = 5.4;
            if (dist < 1.35 && Math.abs(p.y - e.y) < 1.6 && e.attackCd <= 0) {
              e.attackCd = 1.15; this.damagePlayer(def.damage, `${def.name} saldırdı!`);
            }
          }
        } else {
          e.wanderTimer -= dt;
          if (e.wanderTimer <= 0) { e.wanderTimer = 2 + Math.random() * 4; e.wanderYaw = Math.random() * Math.PI * 2; }
          e.yaw = e.wanderYaw;
          e.vx = -Math.sin(e.wanderYaw) * def.speed * 0.45;
          e.vz = -Math.cos(e.wanderYaw) * def.speed * 0.45;
        }
        e.vy -= 22 * dt;
        const nx = e.x + e.vx * dt, nz = e.z + e.vz * dt;
        if (!this.collidesAt(nx, e.y, e.z, 0.3, 1.5)) e.x = nx;
        else if (e.vy === 0 && !this.collidesAt(nx, e.y + 1.05, e.z, 0.3, 1.5)) e.vy = 6.5;
        if (!this.collidesAt(e.x, e.y, nz, 0.3, 1.5)) e.z = nz;
        else if (e.vy === 0 && !this.collidesAt(e.x, e.y + 1.05, nz, 0.3, 1.5)) e.vy = 6.5;
        const ny = e.y + e.vy * dt;
        if (!this.collidesAt(e.x, ny, e.z, 0.3, 1.5)) e.y = ny; else e.vy = 0;
        if (Math.hypot(e.vx, e.vz) > 0.25) e.walkPhase += dt * 7.5;
      }
      this.entities = this.entities.filter((e) => !e.dead && Math.hypot(e.x - p.x, e.z - p.z) < 64);

      for (let i = this.arrows.length - 1; i >= 0; i--) {
        const a = this.arrows[i];
        a.life -= dt; a.vy -= 9.5 * dt;
        a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
        if (a.life <= 0 || MC.isSolid(this.world.get(Math.floor(a.x), Math.floor(a.y), Math.floor(a.z)))) {
          this.arrows.splice(i, 1); continue;
        }
        if (a.fromMob && Math.hypot(a.x - p.x, a.z - p.z) < 0.55 && a.y > p.y && a.y < p.y + PLAYER_HEIGHT) {
          this.damagePlayer(3, 'İskelet oku!'); this.arrows.splice(i, 1);
        }
      }
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt; pt.vy -= 14 * dt;
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
    }

    triggerCreeperExplosion(e) {
      if (this.worldMeta?.gameMode !== 'survival') return;
      e.dead = true; MC.sound.explode();
      const bx = Math.floor(e.x), by = Math.floor(e.y), bz = Math.floor(e.z);
      this.spawnParticles(bx, by, bz, '#e5e7eb', 18);
      for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) {
        if (dx * dx + dy * dy + dz * dz > 5) continue;
        const id = this.world.get(bx + dx, by + dy, bz + dz);
        if (id === MC.B.AIR || id === MC.B.BEDROCK || id === MC.B.OBSIDIAN || id === MC.B.CHEST || id === MC.B.BARREL || id === MC.B.COMPUTER || id === MC.B.KITCHEN || id === MC.B.PORTAL) continue;
        this.setBlock(bx + dx, by + dy, bz + dz, MC.B.AIR);
      }
      const dist = Math.hypot(this.player.x - e.x, this.player.y - e.y, this.player.z - e.z);
      if (dist < 5.5) this.damagePlayer(Math.round((5.5 - dist) * 2.2), '💥 Creeper patladı!');
      else this.toast('💥 Yakında bir Creeper patladı!');
    }

    getSkyAndSun() {
      if (this.activeDim === 'netherie') return { sky: [0.32, 0.07, 0.06], sun: 0.45, fogStart: 14, fogEnd: 52 };
      const t = ((this.dayTime % DAY_CYCLE_SEC) + DAY_CYCLE_SEC) % DAY_CYCLE_SEC;
      // Gece: gerçekten karanlık (evlerin içi meşalesiz karanlık, meşale koyunca sıcak aydınlanır!)
      if (t >= 175 && t < 285) return { sky: [0.03, 0.04, 0.1], sun: 0.14, fogStart: 16, fogEnd: 54 };
      if (t >= 150 && t < 175) {
        const k = (t - 150) / 25;
        return { sky: [0.46 + 0.22 * (1 - k), 0.36 * (1 - k) + 0.1, 0.45 * (1 - k) + 0.14], sun: 0.85 - 0.65 * k, fogStart: 24, fogEnd: 66 };
      }
      // Madende (y < 11) ortam biraz daha loş olsun ki meşale koyma hissi harika olsun!
      if (this.player.y < 11) return { sky: [0.06, 0.07, 0.09], sun: 0.22, fogStart: 12, fogEnd: 38 };
      return { sky: [0.48, 0.74, 0.98], sun: 1.0, fogStart: 34, fogEnd: 78 };
    }

    startLoop() {
      this.lastFrame = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
        this.lastFrame = now;
        this.clock += dt;

        if (this.mode === 'playing') {
          this.dayTime += dt;
          if (this.dayTime >= DAY_CYCLE_SEC) { this.dayTime -= DAY_CYCLE_SEC; this.dayCount++; this.toast(`☀️ Gün ${this.dayCount} başladı!`); }
          this.updatePlayer(dt);
          this.updateMobs(dt);
          this.updateParticles(dt);
          if (this.mp) this.mp.tick(dt);
          // Yürüdükçe chunkları dinamik yükle (1000+ blok ileri!)
          this.renderer.ensureChunksAround(this.world, this.player.x, this.player.z, RENDER_DIST, 2);

          this.autosaveTimer += dt;
          if (this.autosaveTimer > 15) { this.autosaveTimer = 0; this.saveCurrentWorld(); }
          this.ui.onTickHud?.(this);
        }

        let eyeX, eyeY, eyeZ, yaw, pitch;
        if (this.mode === 'menu') {
          const ang = this.clock * 0.14;
          eyeX = Math.cos(ang) * 20; eyeZ = Math.sin(ang) * 20;
          eyeY = 21 + Math.sin(this.clock * 0.3) * 1.2;
          yaw = Math.atan2(eyeX, eyeZ); pitch = -0.26;
        } else if (this.thirdPerson) {
          const dist = 4.2;
          yaw = this.player.yaw; pitch = this.player.pitch;
          eyeX = this.player.x + Math.sin(yaw) * Math.cos(pitch) * dist;
          eyeY = this.player.y + EYE_HEIGHT - Math.sin(pitch) * dist;
          eyeZ = this.player.z + Math.cos(yaw) * Math.cos(pitch) * dist;
        } else {
          eyeX = this.player.x; eyeY = this.player.y + EYE_HEIGHT; eyeZ = this.player.z;
          yaw = this.player.yaw; pitch = this.player.pitch;
        }

        if (this.mode === 'menu' || !this.world) {
          // Ana menüde arka planda köy olmasın — sadece temiz atmosferik Minecraft ekranı!
          this.renderer.beginFrame(0, 60, 0, 0, 0, [0.1, 0.14, 0.18], 0.5, 40, 100, 72);
          requestAnimationFrame(tick);
          return;
        }

        // Dinamik meşale / ışık taşı / lav ışıklarını güncelle
        this.lightTimer += dt;
        if (this.lightDirty || this.lightTimer > 0.35) {
          this.lightDirty = false;
          this.lightTimer = 0;
          this.lightCache = this.world.getNearbyLights(eyeX, eyeY, eyeZ, 16);
        }
        const flicker = Math.sin(this.clock * 11.3) * 0.35 + Math.cos(this.clock * 7.1) * 0.2;
        this.renderer.setLights(this.lightCache, flicker);

        const env = this.getSkyAndSun();
        const fov = this.player.sprinting && this.mode === 'playing' ? 79 : 72;
        this.renderer.beginFrame(eyeX, eyeY, eyeZ, yaw, pitch, env.sky, env.sun, env.fogStart, env.fogEnd, fov);
        this.renderer.drawChunks('opaque');

        if (this.activeDim === 'overworld') {
          const ang = (this.dayTime / DAY_CYCLE_SEC) * Math.PI * 2;
          const nightFactor = this.isNight() ? 0.92 : 0;
          if (nightFactor > 0) this.renderer.drawStars(eyeX, eyeY, eyeZ, nightFactor);
          this.renderer.drawBox(eyeX + Math.cos(ang) * 90, eyeY + Math.sin(ang) * 90, eyeZ - 35, 7, 7, 7, 0, '#ffe066');
          this.renderer.drawBox(eyeX - Math.cos(ang) * 90, eyeY - Math.sin(ang) * 90, eyeZ - 35, 5.5, 5.5, 5.5, 0, '#e5ecff');
          this.renderer.drawClouds(eyeX, eyeZ, this.clock, env.sun);
        }

        for (const e of this.entities) MC.drawEntity3D(this.renderer, e, this.clock);
        if (this.mp) {
          for (const rp of this.mp.peers.values()) {
            if (rp.dim !== this.activeDim) continue;
            MC.drawSteve3D(this.renderer, rp.x, rp.y, rp.z, rp.yaw || 0, rp.walkPhase || 0, rp.skin || this.skin, rp.armor || null, rp.heldItemId || null);
          }
        }
        for (const a of this.arrows) this.renderer.drawBox(a.x, a.y, a.z, 0.08, 0.08, 0.48, Math.atan2(a.vx, a.vz), '#d9ccb2');
        for (const pt of this.particles) this.renderer.drawBox(pt.x, pt.y, pt.z, pt.size, pt.size, pt.size, 0, pt.color);

        if (this.mode === 'menu') {
          MC.drawSteve3D(this.renderer, 0.5, 15, 3.5, this.clock * 0.5, this.clock * 2, this.skin, null, 'diamond_axe');
        } else if (this.thirdPerson) {
          MC.drawSteve3D(this.renderer, this.player.x, this.player.y, this.player.z, this.player.yaw, this.player.walkPhase, this.skin, this.player.armor, this.getHeldItem()?.id);
        }

        this.renderer.drawChunks('trans');

        if (this.mode === 'playing' && this.target) {
          this.renderer.drawSelectionWire(this.target.x, this.target.y, this.target.z);
          this.renderer.drawBreakOverlay(this.target.x, this.target.y, this.target.z, this.breakProgress);
        }

        // Gerçek Minecraft 1. Şahıs El / Balta / Blok Animasyonu!
        if (this.mode === 'playing' && !this.thirdPerson) {
          this.renderer.drawFirstPersonHand(this.skin, this.getHeldItem()?.id, this.player.walkPhase, this.player.handSwing);
        }

        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  MC.DAY_CYCLE_SEC = DAY_CYCLE_SEC;
  MC.MinecraftGame = MinecraftGame;
})(typeof window !== 'undefined' ? window : globalThis);
