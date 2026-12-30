/* =====================================================================
 * MİNECRAFT — Dev Streaming Chunk Dünyası (±1024 = 2048x2048 blok!)
 * İleri/geri/sağa/sola 1000+ blok keşif, 4 biyom (Ova, Orman, Çöl,
 * Karlı Dağlar), (0,y,0) merkezinde KÖY (Sandık, Fıçı, Mutfak,
 * Bilgisayar, Çalışma Masası, Tarla, Köylüler, Obsidyen Portal),
 * uzak bonus köyler ve ±1024 Netherie boyutu!
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});
  const B = MC.B;
  const bi = MC.blockItemId;

  const CHUNK_SIZE = 16;
  const WORLD_RADIUS = 1024; // Her yöne 1024 blok ileri (toplam 2048x2048!)

  function hashSeed(str) {
    if (typeof str === 'number') return str >>> 0;
    const s = String(str || 'steve-123');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function hash2(ix, iz, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function createNoise2D(seed) {
    const s = hashSeed(seed);
    const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = (t) => t * t * (3 - 2 * t);
    return (x, z) => {
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      const fx = smooth(x - ix);
      const fz = smooth(z - iz);
      const v00 = hash2(ix, iz, s);
      const v10 = hash2(ix + 1, iz, s);
      const v01 = hash2(ix, iz + 1, s);
      const v11 = hash2(ix + 1, iz + 1, s);
      return lerp(lerp(v00, v10, fx), lerp(v01, v11, fx), fz);
    };
  }

  function floorDiv(a, b) {
    return Math.floor(a / b);
  }

  function mod(a, b) {
    return ((a % b) + b) % b;
  }

  function buildObsidianPortalFrame(world, bx, by, bz, lit) {
    for (let dx = 0; dx < 4; dx++) {
      world.set(bx + dx, by, bz, B.OBSIDIAN);
      world.set(bx + dx, by + 4, bz, B.OBSIDIAN);
    }
    for (let dy = 1; dy <= 3; dy++) {
      world.set(bx, by + dy, bz, B.OBSIDIAN);
      world.set(bx + 3, by + dy, bz, B.OBSIDIAN);
      for (let dx = 1; dx <= 2; dx++) {
        world.set(bx + dx, by + dy, bz, lit ? B.PORTAL : B.AIR);
      }
    }
  }

  function tryActivatePortalNear(world, x, y, z) {
    const checkRect = (axis, ox, oy, oz) => {
      for (let dy = 0; dy < 5; dy++) {
        for (let ds = 0; ds < 4; ds++) {
          const px = axis === 'x' ? ox + ds : ox;
          const pz = axis === 'z' ? oz + ds : oz;
          const py = oy + dy;
          const isBorder = dy === 0 || dy === 4 || ds === 0 || ds === 3;
          const block = world.get(px, py, pz);
          if (isBorder) {
            if (block !== B.OBSIDIAN) return false;
          } else if (block !== B.AIR && block !== B.PORTAL) {
            return false;
          }
        }
      }
      for (let dy = 1; dy <= 3; dy++) {
        for (let ds = 1; ds <= 2; ds++) {
          const px = axis === 'x' ? ox + ds : ox;
          const pz = axis === 'z' ? oz + ds : oz;
          world.set(px, oy + dy, pz, B.PORTAL);
        }
      }
      return true;
    };
    for (const dy of [-4, -3, -2, -1, 0]) {
      for (const ds of [-3, -2, -1, 0]) {
        if (checkRect('x', x + ds, y + dy, z)) return { axis: 'x', ox: x + ds, oy: y + dy, oz: z };
        if (checkRect('z', x, y + dy, z + ds)) return { axis: 'z', ox: x, oy: y + dy, oz: z + ds };
      }
    }
    return null;
  }

  class ChunkWorld {
    constructor(dim, seed, options) {
      this.dim = dim; // 'overworld' | 'netherie'
      this.seed = String(seed || '123');
      this.seedNum = hashSeed(this.seed);
      this.opts = Object.assign({ village: true }, options || {});
      this.sy = dim === 'netherie' ? 40 : 48;
      this.minX = -WORLD_RADIUS;
      this.maxX = WORLD_RADIUS;
      this.minZ = -WORLD_RADIUS;
      this.maxZ = WORLD_RADIUS;
      // Geriye uyumluluk bilgisi
      this.sx = WORLD_RADIUS * 2;
      this.sz = WORLD_RADIUS * 2;

      this.n1 = createNoise2D(this.seed + (dim === 'netherie' ? '_nh1' : '_h1'));
      this.n2 = createNoise2D(this.seed + (dim === 'netherie' ? '_nh2' : '_h2'));
      this.nBiomeT = createNoise2D(this.seed + '_temp');
      this.nBiomeM = createNoise2D(this.seed + '_moist');
      this.nOre = createNoise2D(this.seed + '_ore');

      this.chunks = new Map(); // "cx,cz" -> Uint8Array
      this.deltas = new Map(); // "x,y,z" -> blockId
      this.containers = {}; // "dim:x,y,z" -> Array(18)
      this.villagerSpawns = [];
      this.portalPos = { x: 14, y: 15, z: -1 };
      this.minePos = { x: -16, y: 15, z: 0 };
      this.spawn = dim === 'netherie' ? { x: 0.5, y: 13.1, z: 1.5 } : { x: 0.5, y: 15.1, z: 11.5 };
      this.stats = { trees: 0, villageHouses: 3, chests: 5, barrels: 4, kitchens: 3, computers: 3, netherOre: 0, mineOres: 0, worldSize: '2048×2048 (±1024)' };
      this._suppressDelta = false;
      this._villageStamped = false;
    }

    chunkKey(cx, cz) { return `${cx},${cz}`; }

    inBounds(x, y, z) {
      return x >= this.minX && x < this.maxX && z >= this.minZ && z < this.maxZ && y >= 0 && y < this.sy;
    }

    getBiomeAt(x, z) {
      if (this.dim === 'netherie') return { id: 'netherie', name: 'Netherie' };
      if (Math.hypot(x, z) < 32 && this.opts.village) return { id: 'plains', name: 'Ova (Köy)' };
      const t = this.nBiomeT(x * 0.0045 + 11, z * 0.0045 - 7);
      const m = this.nBiomeM(x * 0.0045 - 19, z * 0.0045 + 23);
      if (t > 0.64) return { id: 'desert', name: 'Çöl' };
      if (t < 0.34) return { id: 'snow', name: 'Karlı Dağlar' };
      if (m > 0.52) return { id: 'forest', name: 'Orman' };
      return { id: 'plains', name: 'Ova' };
    }

    getRawHeight(x, z) {
      if (this.dim === 'netherie') {
        const d = Math.hypot(x, z);
        let h = 6 + this.n1(x * 0.075, z * 0.075) * 10 + this.n2(x * 0.17, z * 0.17) * 3;
        if (d < 12) {
          const blend = Math.max(0, Math.min(1, (12 - d) / 5));
          h = h * (1 - blend) + 12 * blend;
        }
        return Math.max(5, Math.min(20, Math.round(h)));
      }
      const biome = this.getBiomeAt(x, z).id;
      const distV = Math.hypot(x, z);
      // Yumuşak, tırmanma gerektirmeyen yürünebilir arazi!
      let h = 13 + this.n1(x * 0.018, z * 0.018) * 3.5 + this.n2(x * 0.045, z * 0.045) * 1.2;
      if (biome === 'snow') h += this.n1(x * 0.025 + 90, z * 0.025 + 90) * 5;
      else if (biome === 'desert') h = 13 + this.n1(x * 0.025, z * 0.025) * 2.5;
      if (this.opts.village && distV < 42) {
        const blend = Math.max(0, Math.min(1, (42 - distV) / 14));
        h = h * (1 - blend) + 14 * blend;
      }
      return Math.max(10, Math.min(26, Math.round(h)));
    }

    _localIdx(lx, y, lz) {
      return (y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
    }

    _setChunkRaw(buf, lx, y, lz, id) {
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 0 || y >= this.sy) return;
      buf[this._localIdx(lx, y, lz)] = id;
    }

    _getChunkRaw(buf, lx, y, lz) {
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 0 || y >= this.sy) return B.AIR;
      return buf[this._localIdx(lx, y, lz)];
    }

    _generateChunk(cx, cz) {
      const buf = new Uint8Array(CHUNK_SIZE * this.sy * CHUNK_SIZE);
      const x0 = cx * CHUNK_SIZE;
      const z0 = cz * CHUNK_SIZE;
      const s = this.seedNum;

      if (this.dim === 'netherie') {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
          for (let lx = 0; lx < CHUNK_SIZE; lx++) {
            const x = x0 + lx, z = z0 + lz;
            const topY = this.getRawHeight(x, z);
            const ceilY = Math.max(26, Math.min(this.sy - 3, Math.round(31 + this.n1(x * 0.1 + 50, z * 0.1 + 50) * 6)));
            this._setChunkRaw(buf, lx, 0, lz, B.BEDROCK);
            this._setChunkRaw(buf, lx, this.sy - 1, lz, B.BEDROCK);
            for (let y = 1; y <= topY; y++) {
              let b = B.NETHERRACK;
              if (y > 4 && hash2(x * 7 + y, z * 11 - y, s + 99) < 0.032) {
                b = B.NETHER_ORE;
                this.stats.netherOre++;
              }
              this._setChunkRaw(buf, lx, y, lz, b);
            }
            for (let y = topY + 1; y <= 8; y++) this._setChunkRaw(buf, lx, y, lz, B.LAVA);
            for (let y = ceilY; y < this.sy - 1; y++) {
              if (y === ceilY && hash2(x, z, s + 77) < 0.03) this._setChunkRaw(buf, lx, y, lz, B.GLOWSTONE);
              else this._setChunkRaw(buf, lx, y, lz, B.NETHERRACK);
            }
          }
        }
      } else {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
          for (let lx = 0; lx < CHUNK_SIZE; lx++) {
            const x = x0 + lx, z = z0 + lz;
            const biome = this.getBiomeAt(x, z).id;
            const topY = this.getRawHeight(x, z);
            this._setChunkRaw(buf, lx, 0, lz, B.BEDROCK);

            for (let y = 1; y < topY - 2; y++) {
              let block = B.STONE;
              const r = hash2(x * 3 + y, z * 5 - y, s + 31);
              if (y < 6 && r < 0.014) block = B.DIAMOND_ORE;
              else if (y < 9 && r < 0.025) block = B.GOLD_ORE;
              else if (y < 12 && r < 0.045) block = B.IRON_ORE;
              else if (r < 0.055 && this.nOre(x * 0.35 + y, z * 0.35) > 0.63) block = B.COAL_ORE;
              this._setChunkRaw(buf, lx, y, lz, block);
            }
            const sub = biome === 'desert' ? B.SANDSTONE : B.DIRT;
            for (let y = Math.max(1, topY - 2); y < topY; y++) this._setChunkRaw(buf, lx, y, lz, sub);

            const isWater = topY <= 11 && Math.hypot(x, z) > 22;
            if (isWater) {
              this._setChunkRaw(buf, lx, topY, lz, biome === 'snow' ? B.ICE : B.SAND);
              for (let y = topY + 1; y <= 11; y++) {
                this._setChunkRaw(buf, lx, y, lz, biome === 'snow' && y === 11 ? B.ICE : B.WATER);
              }
            } else {
              const topBlock = biome === 'desert' ? B.SAND : biome === 'snow' ? (topY > 21 ? B.SNOW : B.SNOW_GRASS) : B.GRASS;
              this._setChunkRaw(buf, lx, topY, lz, topBlock);
              if (biome === 'plains' && Math.hypot(x, z) > 20 && hash2(x, z, s + 55) < 0.045) {
                this._setChunkRaw(buf, lx, topY + 1, lz, hash2(x, z, s + 56) < 0.5 ? B.FLOWER_RED : B.FLOWER_YELLOW);
              }
            }
          }
        }

        // Chunk içi ağaç / kaktüs / ladin üretimi (kesilme olmadan!)
        const inSpawnVillage = this.opts.village && Math.abs(x0 + 8) < 28 && Math.abs(z0 + 8) < 28;
        if (!inSpawnVillage) {
          const treesPerChunk = 3;
          for (let i = 0; i < treesPerChunk; i++) {
            const lx = 2 + Math.floor(hash2(cx * 13 + i, cz * 17, s + 201) * (CHUNK_SIZE - 4));
            const lz = 2 + Math.floor(hash2(cx * 19, cz * 23 + i, s + 202) * (CHUNK_SIZE - 4));
            const gx = x0 + lx, gz = z0 + lz;
            const biome = this.getBiomeAt(gx, gz).id;
            const chance = biome === 'forest' ? 0.92 : biome === 'plains' ? 0.45 : biome === 'snow' ? 0.52 : 0.35;
            if (hash2(gx, gz, s + 203) > chance) continue;

            // Yüzeyi bul
            let sy = -1;
            for (let y = this.sy - 8; y >= 10; y--) {
              const b = this._getChunkRaw(buf, lx, y, lz);
              if (b === B.GRASS || b === B.SNOW_GRASS || b === B.SNOW || b === B.SAND) { sy = y; break; }
            }
            if (sy < 12) continue;

            if (biome === 'desert') {
              const ch = 2 + Math.floor(hash2(gx, gz, s + 204) * 3);
              for (let k = 1; k <= ch; k++) this._setChunkRaw(buf, lx, sy + k, lz, B.CACTUS);
            } else if (biome === 'snow') {
              const h = 5 + Math.floor(hash2(gx, gz, s + 205) * 3);
              for (let k = 1; k <= h; k++) this._setChunkRaw(buf, lx, sy + k, lz, B.SPRUCE_LOG);
              for (let dy = 0; dy <= 3; dy++) {
                const rad = dy === 3 ? 0 : dy === 2 ? 1 : 2;
                for (let dx = -rad; dx <= rad; dx++) {
                  for (let dz = -rad; dz <= rad; dz++) {
                    if (dx === 0 && dz === 0 && dy < 2) continue;
                    if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
                    if (this._getChunkRaw(buf, lx + dx, sy + h - 1 + dy, lz + dz) === B.AIR) {
                      this._setChunkRaw(buf, lx + dx, sy + h - 1 + dy, lz + dz, B.SPRUCE_LEAVES);
                    }
                  }
                }
              }
              this.stats.trees++;
            } else {
              const h = 4 + Math.floor(hash2(gx, gz, s + 206) * 3);
              for (let k = 1; k <= h; k++) this._setChunkRaw(buf, lx, sy + k, lz, B.LOG);
              for (let dy = -1; dy <= 2; dy++) {
                const rad = dy >= 2 ? 1 : 2;
                for (let dx = -rad; dx <= rad; dx++) {
                  for (let dz = -rad; dz <= rad; dz++) {
                    if (dy === 2 && Math.abs(dx) === 1 && Math.abs(dz) === 1) continue;
                    if (Math.abs(dx) === 2 && Math.abs(dz) === 2 && hash2(gx + dx, gz + dz, s + 207) > 0.4) continue;
                    if (this._getChunkRaw(buf, lx + dx, sy + h + dy, lz + dz) === B.AIR) {
                      this._setChunkRaw(buf, lx + dx, sy + h + dy, lz + dz, B.LEAVES);
                    }
                  }
                }
              }
              this.stats.trees++;
            }
          }
        }
      }

      // Kayıtlı / sonradan yapılan delta değişiklikleri uygula
      this.chunks.set(this.chunkKey(cx, cz), buf);
      this._applyChunkDeltas(cx, cz, buf);
      return buf;
    }

    _applyChunkDeltas(cx, cz, buf) {
      const x0 = cx * CHUNK_SIZE, z0 = cz * CHUNK_SIZE;
      const x1 = x0 + CHUNK_SIZE, z1 = z0 + CHUNK_SIZE;
      for (const [key, id] of this.deltas.entries()) {
        const parts = key.split(',');
        const x = Number(parts[0]), y = Number(parts[1]), z = Number(parts[2]);
        if (x >= x0 && x < x1 && z >= z0 && z < z1 && y >= 0 && y < this.sy) {
          this._setChunkRaw(buf, x - x0, y, z - z0, id);
        }
      }
    }

    getChunk(cx, cz) {
      const key = this.chunkKey(cx, cz);
      let buf = this.chunks.get(key);
      if (!buf) buf = this._generateChunk(cx, cz);
      return buf;
    }

    unloadFarChunks(centerX, centerZ, keepRadiusChunks) {
      const ccx = floorDiv(centerX, CHUNK_SIZE);
      const ccz = floorDiv(centerZ, CHUNK_SIZE);
      for (const key of this.chunks.keys()) {
        const [cx, cz] = key.split(',').map(Number);
        // Merkez köy ve maden chunklarını bellekte koru
        if (Math.abs(cx) <= 3 && Math.abs(cz) <= 1) continue;
        if (Math.abs(cx - ccx) > keepRadiusChunks || Math.abs(cz - ccz) > keepRadiusChunks) {
          this.chunks.delete(key);
        }
      }
    }

    get(x, y, z) {
      const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
      if (!this.inBounds(ix, iy, iz)) return B.AIR;
      const cx = floorDiv(ix, CHUNK_SIZE);
      const cz = floorDiv(iz, CHUNK_SIZE);
      const buf = this.getChunk(cx, cz);
      return this._getChunkRaw(buf, mod(ix, CHUNK_SIZE), iy, mod(iz, CHUNK_SIZE));
    }

    set(x, y, z, id) {
      const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
      if (!this.inBounds(ix, iy, iz)) return false;
      const cx = floorDiv(ix, CHUNK_SIZE);
      const cz = floorDiv(iz, CHUNK_SIZE);
      const buf = this.getChunk(cx, cz);
      this._setChunkRaw(buf, mod(ix, CHUNK_SIZE), iy, mod(iz, CHUNK_SIZE), id);
      if (!this._suppressDelta) {
        this.deltas.set(`${ix},${iy},${iz}`, id);
      }
      return true;
    }

    findSurfaceY(x, z) {
      const ix = Math.floor(x), iz = Math.floor(z);
      if (!this.inBounds(ix, 1, iz)) return 14;
      for (let y = this.sy - 2; y >= 1; y--) {
        const id = this.get(ix, y, iz);
        if (id !== B.AIR && id !== B.LEAVES && id !== B.SPRUCE_LEAVES && id !== B.TORCH && id !== B.FLOWER_RED && id !== B.FLOWER_YELLOW && id !== B.WHEAT) {
          return y;
        }
      }
      return 12;
    }

    containerKey(x, y, z) { return `${this.dim}:${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`; }
    getContainer(x, y, z) {
      const k = this.containerKey(x, y, z);
      if (!this.containers[k]) this.containers[k] = new Array(18).fill(null);
      return this.containers[k];
    }

    getNearbyLights(px, py, pz, maxCount) {
      const limit = maxCount || 16;
      const rad = 14;
      const found = [];
      const x0 = Math.floor(px - rad), x1 = Math.floor(px + rad);
      const y0 = Math.max(1, Math.floor(py - 9)), y1 = Math.min(this.sy - 2, Math.floor(py + 9));
      const z0 = Math.floor(pz - rad), z1 = Math.floor(pz + rad);
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          for (let x = x0; x <= x1; x++) {
            const id = this.get(x, y, z);
            if (id === B.TORCH || id === B.GLOWSTONE || id === B.PORTAL || id === B.LAMP_MODERN) {
              const d2 = (x + 0.5 - px) ** 2 + (y + 0.5 - py) ** 2 + (z + 0.5 - pz) ** 2;
              found.push({ x: x + 0.5, y: y + 0.5, z: z + 0.5, d2 });
            } else if (id === B.LAVA && (x + z) % 3 === 0) {
              const d2 = (x + 0.5 - px) ** 2 + (y + 0.5 - py) ** 2 + (z + 0.5 - pz) ** 2;
              found.push({ x: x + 0.5, y: y + 0.5, z: z + 0.5, d2 });
            }
          }
        }
      }
      if (found.length > limit) {
        found.sort((a, b) => a.d2 - b.d2);
        return found.slice(0, limit);
      }
      return found;
    }

    // Merkez Köy & Netherie dönüş portalını blok olarak inşa et
    stampCoreStructures() {
      if (this._villageStamped) return;
      this._villageStamped = true;
      this._suppressDelta = true;

      if (this.dim === 'netherie') {
        for (let x = -4; x <= 4; x++) {
          for (let z = -4; z <= 4; z++) {
            this.set(x, 12, z, B.NETHERRACK);
            for (let y = 13; y <= 19; y++) this.set(x, y, z, B.AIR);
          }
        }
        buildObsidianPortalFrame(this, -1, 13, -3, true);
        this.set(-3, 13, 0, B.GLOWSTONE);
        this.set(3, 13, 0, B.GLOWSTONE);
        this.set(4, 13, -2, B.NETHER_ORE);
        this.set(4, 13, -1, B.NETHER_ORE);
        this.set(-4, 13, 2, B.NETHER_ORE);
        this.stats.netherOre += 3;
        this.spawn = { x: 0.5, y: 13.1, z: 1.5 };
        this._suppressDelta = false;
        return;
      }

      if (!this.opts.village) {
        this._suppressDelta = false;
        this.spawn = { x: 0.5, y: this.findSurfaceY(0, 0) + 1.1, z: 0.5 };
        return;
      }

      const by = 14;
      const flat = (x0, z0, w, d) => {
        for (let x = x0; x < x0 + w; x++) {
          for (let z = z0; z < z0 + d; z++) {
            for (let y = by + 1; y < by + 14; y++) this.set(x, y, z, B.AIR);
            for (let y = by - 3; y < by; y++) this.set(x, y, z, B.DIRT);
            this.set(x, by, z, B.GRASS);
          }
        }
      };

      const house = (x0, y0, z0, w, d, h, opts) => {
        flat(x0 - 1, z0 - 1, w + 2, d + 2);
        for (let x = x0; x < x0 + w; x++) {
          for (let z = z0; z < z0 + d; z++) {
            this.set(x, y0, z, B.COBBLESTONE);
            for (let y = y0 + 1; y <= y0 + h; y++) this.set(x, y, z, B.AIR);
          }
        }
        for (let y = y0 + 1; y <= y0 + h; y++) {
          for (let x = x0; x < x0 + w; x++) {
            for (let z = z0; z < z0 + d; z++) {
              const onX = x === x0 || x === x0 + w - 1;
              const onZ = z === z0 || z === z0 + d - 1;
              if (!onX && !onZ) continue;
              if (onX && onZ) this.set(x, y, z, B.LOG);
              else if (y === y0 + 2 && (x === x0 + Math.floor(w / 2) || z === z0 + Math.floor(d / 2))) this.set(x, y, z, B.GLASS);
              else this.set(x, y, z, opts.brick ? B.BRICK : B.PLANKS);
            }
          }
        }
        const doorX = x0 + Math.floor(w / 2);
        const doorZ = opts.doorNorth ? z0 : z0 + d - 1;
        // Gerçek Minecraft 2 blok yüksekliğinde açılıp kapanan kapı!
        this.set(doorX, y0 + 1, doorZ, B.DOOR_BLOCK);
        this.set(doorX, y0 + 2, doorZ, B.DOOR_BLOCK);
        // Gece evler karanlık olsun! İçeriye meşale konmaz; oyuncu kendi meşalesini koyunca aydınlanır.
        for (let layer = 0; layer < 2; layer++) {
          for (let x = x0 - 1 + layer; x <= x0 + w - layer; x++) {
            for (let z = z0 - 1 + layer; z <= z0 + d - layer; z++) {
              this.set(x, y0 + h + 1 + layer, z, opts.roofBlock || B.ROOF);
            }
          }
        }
        if (opts.furnish) opts.furnish(this, x0, y0 + 1, z0);
      };

      flat(-24, -22, 52, 46);
      // Geniş köy yolları (büyük köy!)
      for (let x = -22; x <= 25; x++) for (let z = -1; z <= 1; z++) this.set(x, by, z, B.PATH);
      for (let z = -20; z <= 21; z++) for (let x = -1; x <= 1; x++) this.set(x, by, z, B.PATH);
      for (let x = -20; x <= 20; x++) {
        this.set(x, by, -12, B.PATH);
        this.set(x, by, 12, B.PATH);
      }
      // Kuyu
      for (let x = -1; x <= 1; x++) {
        for (let z = -1; z <= 1; z++) {
          const edge = x === -1 || x === 1 || z === -1 || z === 1;
          this.set(x, by, z, edge ? B.COBBLESTONE : B.WATER);
        }
      }
      this.set(-1, by + 1, -1, B.TORCH);
      this.set(1, by + 1, 1, B.TORCH);

      // Ev 1: Steve'in Köy Evi (Bilgisayar + Sandık + Çalışma Masası + Fıçı)
      house(-11, by, -10, 7, 7, 4, {
        brick: false, roofBlock: B.ROOF,
        furnish: (w, hx, hy, hz) => {
          w.set(hx + 1, hy, hz + 1, B.COMPUTER);
          w.set(hx + 2, hy, hz + 1, B.BOOKSHELF);
          w.set(hx + 5, hy, hz + 1, B.CHEST);
          w.set(hx + 5, hy, hz + 2, B.CRAFTING_TABLE);
          w.set(hx + 1, hy, hz + 5, B.BARREL);
          w.set(hx + 4, hy, hz + 4, B.BED_RED); // Kırmızı yatak!
          w.set(hx + 3, hy, hz + 1, B.TV_MODERN); // Modern TV
          w.set(hx + 3, hy, hz + 3, B.SOFA); // Modern koltuk
          w.set(hx + 1, hy, hz + 4, B.LAMP_MODERN); // Modern lamba
          const ch = w.getContainer(hx + 5, hy, hz + 1);
          ch[0] = { id: bi(B.LOG), count: 16 }; ch[1] = { id: 'wood_axe', count: 1 }; ch[2] = { id: 'apple', count: 8 };
          ch[3] = { id: 'coal', count: 12 }; ch[4] = { id: 'iron_ingot', count: 6 }; ch[5] = { id: 'bread', count: 6 };
          const br = w.getContainer(hx + 1, hy, hz + 5);
          br[0] = { id: bi(B.OBSIDIAN), count: 6 }; br[1] = { id: 'flint_and_steel', count: 1 }; br[2] = { id: 'wheat_item', count: 8 };
        },
      });

      // Ev 2: Modern Mutfak & Yemek Evi
      house(4, by, -10, 7, 7, 4, {
        brick: true, roofBlock: B.ROOF,
        furnish: (w, hx, hy, hz) => {
          w.set(hx + 1, hy, hz + 1, B.FRIDGE);
          w.set(hx + 2, hy, hz + 1, B.OVEN_MODERN);
          w.set(hx + 3, hy, hz + 1, B.SINK_MODERN);
          w.set(hx + 4, hy, hz + 1, B.COUNTER);
          w.set(hx + 3, hy, hz + 3, B.TABLE_MODERN);
          w.set(hx + 5, hy, hz + 1, B.BARREL);
          w.set(hx + 5, hy, hz + 2, B.BARREL);
          w.set(hx + 1, hy, hz + 4, B.CHEST);
          const ch = w.getContainer(hx + 1, hy, hz + 4);
          ch[0] = { id: 'raw_beef', count: 12 }; ch[1] = { id: 'bread', count: 10 }; ch[2] = { id: 'apple', count: 10 }; ch[3] = { id: 'stew', count: 3 };
        },
      });

      // Ev 3: Zırh & Teknoloji Atölyesi
      house(-11, by, 4, 7, 6, 4, {
        doorNorth: true, brick: true, roofBlock: B.PLANKS,
        furnish: (w, hx, hy, hz) => {
          w.set(hx + 1, hy, hz + 4, B.COMPUTER);
          w.set(hx + 3, hy, hz + 4, B.CRAFTING_TABLE);
          w.set(hx + 5, hy, hz + 4, B.CHEST);
          w.set(hx + 5, hy, hz + 3, B.FURNACE);
          const ch = w.getContainer(hx + 5, hy, hz + 4);
          ch[0] = { id: 'iron_helmet', count: 1 }; ch[1] = { id: 'iron_chestplate', count: 1 }; ch[2] = { id: 'iron_axe', count: 1 }; ch[3] = { id: 'diamond', count: 4 };
        },
      });

      // Ev 4: DEMİRCİ DÜKKANI (Blacksmith — taş duvar, lav ocağı, 2 fırın, zengin sandık!)
      house(14, by, -19, 8, 7, 4, {
        brick: false, roofBlock: B.COBBLESTONE,
        furnish: (w, hx, hy, hz) => {
          // Dış duvarları kırıktaşa çevir
          for (let y = hy; y < hy + 4; y++) {
            for (let x = hx; x < hx + 8; x++) {
              for (let z = hz; z < hz + 7; z++) {
                if ((x === hx || x === hx + 7 || z === hz || z === hz + 6) && w.get(x, y, z) === B.PLANKS) {
                  w.set(x, y, z, B.COBBLESTONE);
                }
              }
            }
          }
          // Lav ocağı (taş çevrili güvenli demirci ateşi!)
          w.set(hx + 1, hy, hz + 1, B.COBBLESTONE);
          w.set(hx + 2, hy, hz + 1, B.LAVA);
          w.set(hx + 3, hy, hz + 1, B.COBBLESTONE);
          w.set(hx + 1, hy + 1, hz + 1, B.COBBLESTONE);
          w.set(hx + 3, hy + 1, hz + 1, B.COBBLESTONE);
          // Fırınlar & Çalışma Masası & Demirci Sandığı
          w.set(hx + 5, hy, hz + 1, B.FURNACE);
          w.set(hx + 6, hy, hz + 1, B.FURNACE);
          w.set(hx + 6, hy, hz + 3, B.CRAFTING_TABLE);
          w.set(hx + 5, hy, hz + 5, B.CHEST);
          const ch = w.getContainer(hx + 5, hy, hz + 5);
          ch[0] = { id: 'iron_ingot', count: 14 };
          ch[1] = { id: 'diamond', count: 6 };
          ch[2] = { id: 'iron_sword', count: 1 };
          ch[3] = { id: 'iron_pickaxe', count: 1 };
          ch[4] = { id: 'iron_axe', count: 1 };
          ch[5] = { id: 'iron_chestplate', count: 1 };
          ch[6] = { id: 'gold_ingot', count: 8 };
          ch[7] = { id: bi(B.OBSIDIAN), count: 8 };
          w.stats.blacksmith = 1;
        },
      });

      // Ev 5: Köy Kütüphanesi (Kitaplıklar + Yemek Masası + Modern Lamba)
      house(-21, by, -19, 8, 7, 4, {
        brick: false, roofBlock: B.ROOF,
        furnish: (w, hx, hy, hz) => {
          for (let x = hx + 1; x <= hx + 6; x++) w.set(x, hy, hz + 1, B.BOOKSHELF);
          for (let x = hx + 1; x <= hx + 6; x++) w.set(x, hy + 1, hz + 1, B.BOOKSHELF);
          w.set(hx + 3, hy, hz + 4, B.TABLE_MODERN);
          w.set(hx + 4, hy, hz + 4, B.TABLE_MODERN);
          w.set(hx + 1, hy, hz + 5, B.LAMP_MODERN);
          w.set(hx + 6, hy, hz + 5, B.CHEST);
          const ch = w.getContainer(hx + 6, hy, hz + 5);
          ch[0] = { id: 'bread', count: 8 };
          ch[1] = { id: bi(B.TORCH), count: 16 };
        },
      });

      // Ev 6 & Ev 7: Ek Köylü Evleri (köy artık çok büyük ve dolu!)
      house(-21, by, 13, 6, 6, 4, {
        doorNorth: true, brick: false, roofBlock: B.ROOF,
        furnish: (w, hx, hy, hz) => {
          w.set(hx + 1, hy, hz + 4, B.BED_RED);
          w.set(hx + 4, hy, hz + 4, B.CHEST);
          w.set(hx + 2, hy, hz + 4, B.BARREL);
        },
      });
      house(14, by, 13, 7, 6, 4, {
        doorNorth: true, brick: true, roofBlock: B.PLANKS,
        furnish: (w, hx, hy, hz) => {
          w.set(hx + 1, hy, hz + 4, B.BED_RED);
          w.set(hx + 3, hy, hz + 4, B.SOFA);
          w.set(hx + 5, hy, hz + 4, B.FRIDGE);
          w.set(hx + 5, hy, hz + 3, B.LAMP_MODERN);
        },
      });
      this.stats.villageHouses = 7;

      // Tarla
      for (let x = 4; x < 11; x++) {
        for (let z = 4; z < 10; z++) {
          if (x === 7) this.set(x, by, z, B.WATER);
          else { this.set(x, by, z, B.FARMLAND); this.set(x, by + 1, z, B.WHEAT); }
        }
      }
      this.set(3, by + 1, 4, B.TORCH);
      this.set(11, by + 1, 9, B.TORCH);

      // Meydan Düz Zemin İstasyonları (Tırmanmadan hemen yerde kullanılabilir!)
      this.set(-3, by + 1, 2, B.CRAFTING_TABLE);
      this.set(-4, by + 1, 2, B.KITCHEN);
      this.set(-5, by + 1, 2, B.COMPUTER);
      this.set(2, by + 1, 2, B.CHEST);
      this.set(3, by + 1, 2, B.BARREL);
      this.set(4, by + 1, 2, B.BED_RED); // Hızlı gece uyuma için kırmızı yatak!
      const plazaChest = this.getContainer(2, by + 1, 2);
      plazaChest[0] = { id: bi(B.LOG), count: 12 };
      plazaChest[1] = { id: bi(B.TORCH), count: 24 };
      plazaChest[2] = { id: 'iron_pickaxe', count: 1 };
      plazaChest[3] = { id: 'apple', count: 6 };

      // ---------------- DOĞAL DELİK / MAĞARA ÇUKURLARI (Yapay ahşap giriş YOK!) ----------------
      const carveHole = (hx, hz, depth, rad) => {
        for (let d = 0; d < depth; d++) {
          const y = by - d;
          const cx = hx + Math.round(Math.sin(d * 0.7));
          const cz = hz + Math.round(Math.cos(d * 0.5));
          for (let dx = -rad; dx <= rad; dx++) {
            for (let dz = -rad; dz <= rad; dz++) {
              if (dx * dx + dz * dz <= rad * rad + (d % 2)) {
                this.set(cx + dx, y, cz + dz, B.AIR);
                // Delik duvarlarında doğal cevher açığa çıkar!
                if (d >= 3 && Math.abs(dx) === rad && dz === 0) {
                  const ore = d > 6 ? B.DIAMOND_ORE : d > 4 ? B.GOLD_ORE : d > 2 ? B.IRON_ORE : B.COAL_ORE;
                  this.set(cx + dx + Math.sign(dx), y, cz + dz, ore);
                  this.stats.mineOres++;
                }
              }
            }
          }
        }
      };
      // Köy çevresinde birkaç doğal delik / mağara açıklığı
      carveHole(-28, 0, 8, 2);
      carveHole(-31, 6, 7, 2);
      carveHole(28, 12, 8, 2);
      carveHole(5, -26, 7, 2);
      carveHole(-12, 26, 6, 1);
      // Yeraltında küçük doğal cevher boşluğu
      for (let x = -32; x <= -26; x++) {
        for (let z = -3; z <= 3; z++) {
          for (let y = 6; y <= 9; y++) this.set(x, y, z, B.AIR);
        }
      }
      this.set(-29, 7, -4, B.IRON_ORE); this.set(-30, 7, -4, B.COAL_ORE);
      this.set(-31, 7, 4, B.GOLD_ORE); this.set(-32, 7, 0, B.DIAMOND_ORE);
      this.stats.mineOres += 4;
      this.minePos = { x: -28, y: by + 1, z: 0 };

      // Obsidyen Portal (köy doğusunda!)
      const px = 13, pz = -1;
      for (let x = px - 1; x <= px + 4; x++) for (let z = pz - 2; z <= pz + 2; z++) this.set(x, by, z, B.COBBLESTONE);
      buildObsidianPortalFrame(this, px, by + 1, pz, false);
      this.set(px - 1, by + 1, pz + 1, B.TORCH);
      this.set(px + 4, by + 1, pz + 1, B.TORCH);
      this.set(px + 1, by + 1, pz + 2, B.CHEST);
      const portalChest = this.getContainer(px + 1, by + 1, pz + 2);
      portalChest[0] = { id: 'flint_and_steel', count: 1 };
      portalChest[1] = { id: bi(B.OBSIDIAN), count: 10 };
      this.portalPos = { x: px + 1, y: by + 1, z: pz };

      this.villagerSpawns = [
        { x: -4, y: by + 1, z: -2 },
        { x: 4, y: by + 1, z: -2 },
        { x: -3, y: by + 1, z: 5 },
        { x: 16, y: by + 1, z: -10 },
        { x: -16, y: by + 1, z: -10 },
        { x: 15, y: by + 1, z: 10 },
      ];
      this.spawn = { x: 0.5, y: by + 1.1, z: 11.5 };
      this._suppressDelta = false;
    }

    exportDeltas() {
      const out = {};
      for (const [k, v] of this.deltas.entries()) out[`${this.dim}:${k}`] = v;
      return out;
    }
  }

  function generateOverworld(seed, options) {
    const w = new ChunkWorld('overworld', seed, options);
    w.stampCoreStructures();
    return w;
  }

  function generateNetherie(seed) {
    const w = new ChunkWorld('netherie', seed);
    w.stampCoreStructures();
    return w;
  }

  MC.CHUNK_SIZE = CHUNK_SIZE;
  MC.WORLD_RADIUS = WORLD_RADIUS;
  MC.ChunkWorld = ChunkWorld;
  MC.generateOverworld = generateOverworld;
  MC.generateNetherie = generateNetherie;
  MC.buildObsidianPortalFrame = buildObsidianPortalFrame;
  MC.tryActivatePortalNear = tryActivatePortalNear;
  MC.hashSeed = hashSeed;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CHUNK_SIZE, WORLD_RADIUS, ChunkWorld, generateOverworld, generateNetherie, buildObsidianPortalFrame, tryActivatePortalNear, hashSeed };
  }
})(typeof window !== 'undefined' ? window : globalThis);
